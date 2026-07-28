import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { loadIngredients } from "../lib/ingredients";
import type { Ingredient } from "../lib/ingredients";
import { buildIngredientTree } from "../lib/ingredients";
import { GEO_GRAPHQL_URL } from "../lib/geoConfig";
import { SideDrawer } from "./SideDrawer";
import { NAV_LINKS } from "./shared/navLinks";
import { ThemeToggle } from "./shared/ThemeToggle";

const geoLogo = new URL("../../imports/geo_logo.svg", import.meta.url).href;

// Product type for index products
interface Product {
  id: string;
  name: string;
  type: 'SCD' | 'SBD' | 'CGD' | 'CBD';
  ingredientId?: string; // Optional: link to parent ingredient if known
}

// Combined search result type
type SearchResult = 
  | { kind: 'ingredient'; data: Ingredient; depth?: number }
  | { kind: 'product'; data: Product };

export function LandingPage() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [ingredients,  setIngredients]  = useState<Ingredient[]>([]);
  const [products,     setProducts]     = useState<Product[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [query,        setQuery]        = useState("");
  const [suggestions,  setSuggestions]  = useState<SearchResult[]>([]);
  const [activeIdx,    setActiveIdx]    = useState(-1);
  const [focused,      setFocused]      = useState(false);
  const [menuOpen,     setMenuOpen]     = useState(false);
  const [blacklist,    setBlacklist]    = useState<Set<string>>(new Set());

  // Load blacklist first
  useEffect(() => {
    fetch('/data/ingredient-blacklist.json')
      .then(r => r.json())
      .then((list: string[]) => {
        const blacklistSet = new Set(list.map(s => s.toLowerCase()));
        setBlacklist(blacklistSet);
        console.log('Loaded ingredient blacklist:', list.length, 'entries');
      })
      .catch(() => console.warn('No ingredient-blacklist.json found, proceeding without blacklist'));
  }, []);

  // Load ingredients and products
  useEffect(() => {
    console.log('Starting to load ingredients...');
    
    loadIngredients()
      .then(rawIngredients => {
        // Filter out blacklisted ingredients
        const filtered = blacklist.size > 0
          ? rawIngredients.filter(ing => {
              const isBlacklisted = blacklist.has(ing.name.toLowerCase());
              if (isBlacklisted) {
                console.log('Filtering out blacklisted ingredient:', ing.name);
              }
              return !isBlacklisted;
            })
          : rawIngredients;
        
        console.log(`Loaded ${rawIngredients.length} ingredients, ${filtered.length} after blacklist filter`);
        setIngredients(filtered);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load ingredients:', err);
        setLoading(false);
      });
    
    loadProductsFromIndex()
      .then(prods => {
        console.log(`Loaded ${prods.length} products`);
        setProducts(prods);
      })
      .catch(err => console.error('Failed to load products:', err));
  }, [blacklist]); // Re-run when blacklist loads

  // Load products from the NDC/DIN index
  async function loadProductsFromIndex(): Promise<Product[]> {
    try {
      // Load from local file — avoids S3 CORS issues and ensures fresh index.
      // Old URL (broken): https://geopharma-data-west.s3.us-west-2.amazonaws.com/product-index.json
      const response = await fetch('/product-ndc-index.json');
      if (!response.ok) return [];
      const index = await response.json();
      
      return Object.entries(index.products || {}).map(([id, entry]: [string, any]) => ({
        id,
        name: entry.name,
        type: entry.type,
      })).sort((a, b) => a.name.localeCompare(b.name));
    } catch (err) {
      console.error('Failed to load products:', err);
      return [];
    }
  }

  // Filter both ingredients and products based on query
  useEffect(() => {
    if (!query.trim()) { setSuggestions([]); return; }
    const q = query.toLowerCase();
    
    // Helper to score matches (startsWith = 0, includes = 1, no match = infinity)
    const score = (name: string) => {
      const lower = name.toLowerCase();
      if (lower.startsWith(q)) return 0;
      if (lower.includes(q)) return 1;
      return Infinity;
    };
    
    // Build hierarchical ingredient tree, then filter
    const tree = buildIngredientTree(ingredients);
    const ingResults: SearchResult[] = [];

    for (const node of tree) {
      const parentScore = score(node.name);

      if (node.isParent) {
        // Score children
        const childResults = node.children
          .map(child => ({ child, score: score(child.name) }))
          .filter(x => x.score < Infinity)
          .sort((a, b) => {
            if (a.score !== b.score) return a.score - b.score;
            return a.child.name.localeCompare(b.child.name);
          });

        if (parentScore < Infinity) {
          // Parent matches — include it (depth 0)
          ingResults.push({ kind: 'ingredient', data: { id: node.entityId, name: node.name, kind: node.type }, depth: 0 });
          // Include all matching children right after (depth 1)
          for (const { child } of childResults) {
            ingResults.push({ kind: 'ingredient', data: { id: child.entityId, name: child.name, kind: child.type }, depth: 1 });
          }
        } else if (childResults.length > 0) {
          // Parent doesn't match but children do — include parent first, then children
          ingResults.push({ kind: 'ingredient', data: { id: node.entityId, name: node.name, kind: node.type }, depth: 0 });
          for (const { child } of childResults) {
            ingResults.push({ kind: 'ingredient', data: { id: child.entityId, name: child.name, kind: child.type }, depth: 1 });
          }
        }
      } else {
        // Flat node
        if (parentScore < Infinity) {
          ingResults.push({ kind: 'ingredient', data: { id: node.entityId, name: node.name, kind: node.type }, depth: 0 });
        }
      }
    }

    // Sort ingredient results by score (startsWith first), then by name
    ingResults.sort((a, b) => {
      const sa = score(a.data.name);
      const sb = score(b.data.name);
      if (sa !== sb) return sa - sb;
      return a.data.name.localeCompare(b.data.name);
    });

    const ingMatches = ingResults.slice(0, 20);
    
    // Get products that match, sorted by startsWith first  
    const prodMatches = products
      .map(p => ({ item: p, score: score(p.name) }))
      .filter(x => x.score < Infinity)
      .sort((a, b) => {
        if (a.score !== b.score) return a.score - b.score;
        return a.item.name.localeCompare(b.item.name);
      })
      .slice(0, 20)
      .map(x => ({ kind: 'product' as const, data: x.item }));
    
    setSuggestions([...ingMatches, ...prodMatches]);
    setActiveIdx(-1);
  }, [query, ingredients, products]);

  const handleSelect = (result: SearchResult) => {
    if (result.kind === 'ingredient') {
      navigate("/drug-info", { state: { ingredient: result.data } });
    } else {
      navigateToProduct(result.data);
    }
  };

  const navigateToProduct = async (product: Product) => {
    console.log('Looking up ingredient for product:', product.id);
  
    try {
      const r = await fetch(GEO_GRAPHQL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `{
            entity(id: "${product.id}") {
              backlinks(filter: { typeId: { in: ["c1617a1e32844adeb5ff4c4445dc2ba6", "da89d8e2f052468f92ae5e8557ff1e78"] } }, first: 10) {
                nodes { fromEntity { id name } }
              }
            }
          }`
        })
      });
      const { data } = await r.json();
      const node = data?.entity?.backlinks?.nodes?.[0]?.fromEntity;
    
      if (node?.id) {
        const ingredient = ingredients.find(i => i.id === node.id) ?? {
          id: node.id,
          name: node.name.charAt(0).toUpperCase() + node.name.slice(1),
          kind: 'IN' as const,
        };
        console.log('Found ingredient:', ingredient);
        navigate("/drug-info", { 
          state: { 
            ingredient,
            product: { id: product.id, name: product.name, type: product.type }
          } 
        });
        return;
      }
    
      console.log('Ingredient not found, navigating with product only');
      navigate("/drug-info", { 
        state: { product: { id: product.id, name: product.name, type: product.type } }
      });
    } catch (err) {
      console.error('Failed to look up ingredient:', err);
      navigate("/drug-info", { 
        state: { product: { id: product.id, name: product.name, type: product.type } }
      });
    }
  };

  const handleKey = (e: { key: string }) => {
    if      (e.key === "ArrowDown") setActiveIdx(i => Math.min(i + 1, suggestions.length - 1));
    else if (e.key === "ArrowUp")   setActiveIdx(i => Math.max(i - 1, -1));
    else if (e.key === "Enter") {
      if (activeIdx >= 0 && suggestions[activeIdx]) handleSelect(suggestions[activeIdx]);
      else if (suggestions.length === 1) handleSelect(suggestions[0]);
    }
    else if (e.key === "Escape") { setQuery(""); setSuggestions([]); }
  };

  const showDrop = focused && suggestions.length > 0;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] flex flex-col items-center justify-center px-4 relative overflow-hidden">

      {/* ── Theme toggle (upper-right) ──────────────────────────────────── */}
      <div className="fixed top-5 right-5 z-50">
        <ThemeToggle />
      </div>

      {/* ── Hamburger button ─────────────────────────────────────────────── */}
      <button
        onClick={() => setMenuOpen(v => !v)}
        aria-label="Toggle menu"
        className="fixed top-5 left-5 z-50 w-10 h-10 flex flex-col items-center justify-center gap-[5px] rounded-lg bg-white dark:bg-white/5 hover:bg-gray-100 dark:bg-white/10 border border-pink-500/30 shadow-[0_0_15px_rgba(236,72,153,0.25)] transition-colors"
      >
        <motion.span
          animate={menuOpen ? { rotate: 45, y: 6 } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.2 }}
          className="block w-5 bg-white/70 origin-center"
          style={{ height: 1.5 }}
        />
        <motion.span
          animate={menuOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.15 }}
          className="block w-5 bg-white/70 origin-center"
          style={{ height: 1.5 }}
        />
        <motion.span
          animate={menuOpen ? { rotate: -45, y: -6 } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.2 }}
          className="block w-5 bg-white/70 origin-center"
          style={{ height: 1.5 }}
        />
      </button>

      {/* ── Side drawer (shared component) ───────────────────────────────── */}
      <SideDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />

      {/* ── Ambient glow ─────────────────────────────────────────────────── */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
          w-[700px] h-[500px] bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
          w-[350px] h-[250px] bg-purple-500/8 rounded-full blur-2xl" />
      </div>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <div className="relative w-full max-w-2xl flex flex-col items-center gap-10">

        {/* Logo + title */}
        <motion.div
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center gap-4"
        >
          <img
            src={geoLogo}
            alt="Geo"
            className="w-16 h-16 drop-shadow-lg cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => navigate("/")}
          />
          <div className="text-center">
            <h1 className="text-5xl font-bold text-gray-900 dark:text-white tracking-tight leading-tight">
              Pharma Space Explorer
            </h1>
            <p className="text-gray-600 dark:text-white/35 text-sm mt-2 font-light tracking-wide">
              Cross-border drug information · powered by Geo Network
            </p>
          </div>
        </motion.div>

        {/* Search bar */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15 }}
          className="relative w-full"
        >
          <div className={`flex items-center gap-3 px-5 py-4 rounded-2xl border transition-all
            bg-white dark:bg-white/[0.03] border-pink-500/30 shadow-[0_0_15px_rgba(236,72,153,0.25)]`}
          >
            <svg className="w-5 h-5 text-gray-600 dark:text-white/25 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 160)}
              onKeyDown={handleKey}
              placeholder={!loading ? "Search ingredients, products, or combinations…" : "Loading…"}
              className="flex-1 bg-transparent text-gray-900 dark:text-white placeholder:text-gray-600 dark:text-white/25
                outline-none text-base"
              autoFocus
            />
            {query && (
              <button
                onClick={() => { setQuery(""); setSuggestions([]); inputRef.current?.focus(); }}
                className="text-gray-600 dark:text-white/25 hover:text-gray-600 dark:text-white/60 transition-colors text-sm leading-none"
              >✕</button>
            )}
          </div>

          {/* Suggestions dropdown */}
          <AnimatePresence>
            {showDrop && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.12 }}
                className="absolute top-full left-0 right-0 mt-2 z-50
                  bg-gray-100 dark:bg-[#0c0c1e] border border-gray-200 dark:border-white/10 rounded-2xl overflow-hidden shadow-2xl
                  max-h-96 overflow-y-auto"
              >
                {loading && !suggestions.length ? (
                  <div className="px-5 py-4 text-gray-600 dark:text-white/40 text-sm">Loading…</div>
                ) : suggestions.length === 0 ? (
                  <div className="px-5 py-4 text-gray-600 dark:text-white/40 text-sm">No results found</div>
                ) : (
                  <>
                    {/* Section header if we have ingredients */}
                    {suggestions.some(s => s.kind === 'ingredient') && (
                      <div className="px-5 py-2 text-xs text-gray-600 dark:text-white/30 uppercase tracking-wider border-b border-gray-200 dark:border-white/5">
                        Ingredients
                      </div>
                    )}
                    {suggestions.filter(s => s.kind === 'ingredient').map((result, i) => {
                      const ing = result.data as Ingredient;
                      const depth = (result as any).depth ?? 0;
                      const isChild = depth > 0;
                      return (
                        <button
                          key={ing.id}
                          onMouseDown={() => handleSelect(result)}
                          style={isChild ? { paddingLeft: '3rem' } : undefined}
                          className={`w-full flex items-center gap-4 px-5 py-3.5
                            text-left transition-colors
                            ${i === activeIdx ? "bg-white/8" : "hover:bg-white dark:bg-white/5"}
                            border-b border-gray-200 dark:border-white/5`}
                        >
                          {isChild && (
                            <span className="shrink-0 text-gray-600 dark:text-white/20 text-xs">└</span>
                          )}
                          <span className={`shrink-0 text-xs font-mono px-1.5 py-0.5 rounded border ${
                            ing.kind === 'IN'  ? 'bg-violet-500/15 text-violet-300 border-violet-500/20' :
                            ing.kind === 'PIN' ? 'bg-pink-500/15 text-pink-300 border-pink-500/20' :
                                                 'bg-cyan-500/15 text-cyan-300 border-cyan-500/20'
                          }`}>
                            {ing.kind}
                          </span>
                          <span className={`text-sm font-medium capitalize flex-1 ${
                            isChild ? 'text-gray-600 dark:text-white/60' : 'text-gray-900 dark:text-white'
                          }`}>
                            {ing.name}
                          </span>
                          <span className="text-gray-600 dark:text-white/20 text-xs shrink-0">
                            View pricing →
                          </span>
                        </button>
                      );
                    })}
                    
                    {/* Section header if we have products */}
                    {suggestions.some(s => s.kind === 'product') && (
                      <div className="px-5 py-2 text-xs text-gray-600 dark:text-white/30 uppercase tracking-wider border-b border-gray-200 dark:border-white/5">
                        Products
                      </div>
                    )}
                    {suggestions.filter(s => s.kind === 'product').map((result, i) => {
                      const prod = result.data as Product;
                      const actualIndex = suggestions.findIndex(s => s.kind === 'ingredient') + i;
                      return (
                        <button
                          key={prod.id}
                          onMouseDown={() => handleSelect(result)}
                          className={`w-full flex items-center gap-4 px-5 py-3.5
                            text-left transition-colors
                            ${actualIndex === activeIdx ? "bg-white/8" : "hover:bg-white dark:bg-white/5"}
                            border-b border-gray-200 dark:border-white/5`}
                        >
                          <span className="shrink-0 text-xs font-mono px-1.5 py-0.5 rounded border bg-amber-500/15 text-amber-300 border-amber-500/20">
                            {prod.type}
                          </span>
                          <span className="text-gray-900 dark:text-white text-sm font-medium capitalize flex-1">
                            {prod.name}
                          </span>
                          <span className="text-gray-600 dark:text-white/20 text-xs shrink-0">
                            View product →
                          </span>
                        </button>
                      );
                    })}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

      </div>
    </div>
  );
}
