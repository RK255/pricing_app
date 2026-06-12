import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router';
import { Header } from './Header';

// ── Constants ─────────────────────────────────────────────────────────────────
const SPACE_ID       = 'e8173628fb65f0957475a58933040614';
const GEO_API        = 'https://testnet-api.geobrowser.io/graphql';
const PKG_API = 'https://552lhvyd6l.execute-api.us-west-2.amazonaws.com/default/geopharma-api/drug';
const DISPENSING_FEE = 5.00;

const RELATION_IDS = {
  SCD: 'c1617a1e32844adeb5ff4c4445dc2ba6',
  SBD: 'da89d8e2f052468f92ae5e8557ff1e78',
};

const PROP = {
  NADAC:      '866fe5eeda584f1aba92522cfeccfac0',
  COSTPLUS:   'a8c3eeb8f1ba45fca53094ccbe77351d',
  SPL_SET:    '97ad7e68cb4547b281655b9666958b45',
  US_LABELER: 'a1ddd4b931e743aa8a4bf3ae90dd89b5',
  RXCUI:      'e6c50e227460442cab646a48f235459a',
};

const IN_TYPE_ID = 'b1bb9b33cdd247dfaf02ad98506c39eb';

const CAN_TYPE_IDS = {
  CGD: '4db10155f8ff42ac8f0cc9f3a73a7b3f',
  CBD: 'b4ec40d4a58d4a7eb6438e749d313aac',
  DIN: 'd3562354d6d044d298d2eac2f4db91ff',
} as const;

const CAN_RELATION_IDS = {
  GENERIC_DRUGS:   'd1ce9514f0444f3c8e88d867758afb60',
  BRANDED_DRUGS:   '70ad75646de54413bac22df8183379d5',
  DINS: '333ca631ed2c408a95f1530e32d2cd5e',
} as const;

const CAN_PROP = {
  RELATED_RXCUI: '88e887d0951240aa8eb2fb4a61d7d8bd',
  CA_LABELER:    '6bcb4ebd7d334048be2750800b27cb14',
} as const;

const CAN_PRICE_PROP_IDS = {
  ODB: '0a16db51be7e4e05aa4d691fe219a5e6',  // Ontario ODB
  BC:  '22a9fba0fe754866afc0c61281d1f1ce',  // BC PharmaCare
  NS:  '4ebc10d73d154f478d2893b1283db337',  // Nova Scotia
} as const;

// ── Types ─────────────────────────────────────────────────────────────────────
interface Ingredient { 
  id: string; 
  name: string; 
  kind: 'IN' | 'PIN' | 'MIN'; 
}

interface Product { 
  id: string; 
  name: string; 
  type: 'SCD' | 'SBD'; 
}

interface NdcRow { 
  id: string; 
  name: string; 
  nadac: number | null; 
  costplus: number | null; 
  setId: string | null;
  manufacturer: string | null;
}

interface DinRow {
  id: string;
  name: string;
  manufacturer: string | null;
  provincialPrices: {
    bc: number | null;
    ontario: number | null;
    novaScotia: number | null;
  };
}

interface PkgSection { 
  section_title?: string; 
  title?: string; 
  section_content?: string; 
  content?: string; 
  section_index?: number; 
}

interface NDCIndexEntry {
  hasNDC: boolean;
  hasDIN: boolean;
  hasSetId: boolean;
}

interface NDCIndex {
  generatedAt: string;
  totalProducts: number;
  productsWithNDC: number;
  productsWithDIN: number;
  productsWithSetId: number;
  productsWithEither: number;
  products: Record<string, NDCIndexEntry>;
  activeIngredients: string[];
  ingredientBlacklist: string[];
  totalActiveIngredients: number;
}

interface DinPriceEntry {
  source: 'Ontario ODB' | 'BC PharmaCare' | 'Nova Scotia';
  unitPrice: number;
}

interface DinData {
  id: string;
  dinNumber: string;
  labeler?: string;
  prices: DinPriceEntry[];
}

export interface CaPriceOption {
  source: string;
  unitPrice: number;
  total: number;
}
// ── GraphQL helper ────────────────────────────────────────────────────────────
async function gql(query: string): Promise<any> {
  const r = await fetch(GEO_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${r.statusText}`);
  const j = await r.json();
  if (j.errors) throw new Error(j.errors[0]?.message ?? 'GraphQL error');
  return j.data;
}

// ── Fetchers ──────────────────────────────────────────────────────────────────
async function loadIngredients(): Promise<Ingredient[]> {
  let whitelist: Set<string> | null = null;
  let blacklist: Set<string> = new Set();
  
  try {
    const index = await loadNDCIndex();
    if (index?.activeIngredients?.length > 0) {
      whitelist = new Set(index.activeIngredients);
      console.log(`[DEBUG] Using whitelist: ${index.activeIngredients.length} ingredients`);
      console.log(`[DEBUG] First 5 whitelist IDs:`, index.activeIngredients.slice(0, 5));
    }
    if (index?.ingredientBlacklist?.length > 0) {
      blacklist = new Set(index.ingredientBlacklist.map((s: string) => s.toLowerCase()));
      console.log(`[DEBUG] Loaded blacklist:`, Array.from(blacklist));
    } else {
      console.log(`[DEBUG] No blacklist in index`);
    }
  } catch (e) {
    console.warn('[DEBUG] Could not load index:', e);
  }
  
  const all: Ingredient[] = [];
  const seen = new Set<string>();
  let blacklistedCount = 0;
  let skippedByWhitelist = 0;
  
  const typeIds = [
    { id: 'b1bb9b33cdd247dfaf02ad98506c39eb', kind: 'IN' as const },
    { id: 'f0250a1cc9e8431980b3e9d7661e08f9', kind: 'MIN' as const },
    { id: '4ba36be2740b4f36aa7c31512869bb3c', kind: 'PIN' as const },
  ];
  
  for (const type of typeIds) {
    let cursor: string | null = null;
    let more = true;
    
    while (more) {
      const after = cursor ? `, after: "${cursor}"` : '';
      const d = await gql(`{
        entitiesConnection(spaceId:"${SPACE_ID}", typeId:"${type.id}", first:1000${after}) {
          edges { node { id name } }
          pageInfo { hasNextPage endCursor }
        }
      }`);
      
      const conn = d.entitiesConnection;
      for (const edge of conn.edges) {
        if (seen.has(edge.node.id)) continue;
        seen.add(edge.node.id);
        
        const ingName = edge.node.name;
        const ingNameLower = ingName.toLowerCase();
        
        // DEBUG: Check if this ingredient matches blacklist
        if (blacklist.has(ingNameLower)) {
          console.log(`[DEBUG] BLACKLISTED: "${ingName}" (lowercase: "${ingNameLower}")`);
          blacklistedCount++;
          continue;
        }
        
        // Check whitelist if available
        if (whitelist && !whitelist.has(edge.node.id)) {
          skippedByWhitelist++;
          continue;
        }
        
        all.push({ 
          id: edge.node.id, 
          name: ingName, 
          kind: type.kind 
        });
      }
      
      more = conn.pageInfo.hasNextPage;
      cursor = conn.pageInfo.endCursor ?? null;
    }
  }
  
  console.log(`[DEBUG] Total from Geo: ${seen.size}, Blacklisted: ${blacklistedCount}, Skipped by whitelist: ${skippedByWhitelist}, Final: ${all.length}`);
  
  return all
    .map(e => ({ ...e, name: e.name.charAt(0).toUpperCase() + e.name.slice(1) }))
    .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
}

async function loadProducts(ingredientId: string): Promise<Product[]> {
  const d = await gql(`{
    entity(id:"${ingredientId}") {
      scds: relations(filter:{typeId:{in:["${RELATION_IDS.SCD}"]}}, first:300) {
        nodes { toEntity { id name } }
      }
      sbds: relations(filter:{typeId:{in:["${RELATION_IDS.SBD}"]}}, first:300) {
        nodes { toEntity { id name } }
      }
    }
  }`);
  
  if (!d?.entity) return [];
  
  const seen = new Set<string>();
  const list: Product[] = [];
  
  (d.entity.scds?.nodes ?? []).forEach((n: any) => {
    if (!seen.has(n.toEntity.id)) {
      seen.add(n.toEntity.id);
      list.push({ id: n.toEntity.id, name: n.toEntity.name, type: 'SCD' });
    }
  });
  
  (d.entity.sbds?.nodes ?? []).forEach((n: any) => {
    if (!seen.has(n.toEntity.id)) {
      seen.add(n.toEntity.id);
      list.push({ id: n.toEntity.id, name: n.toEntity.name, type: 'SBD' });
    }
  });
  
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

async function loadNdcs(productId: string): Promise<NdcRow[]> {
  const NDC_RELATION_ID = '199c04685b3c49d3b09cdb32a40459cc';
  const ndcEntities: Array<{id: string, name: string}> = [];
  let cursor: string | null = null;
  let more = true;

  while (more) {
    const after = cursor ? `, after: "${cursor}"` : '';
    const d = await gql(`{
      entity(id:"${productId}") {
        relations(filter:{typeId:{in:["${NDC_RELATION_ID}"]}}, first:200${after}) {
          nodes { toEntity { id name } }
          pageInfo { hasNextPage endCursor }
        }
      }
    }`);

    if (!d?.entity) break;
    const rels = d.entity.relations;
    for (const node of rels.nodes ?? []) {
      ndcEntities.push(node.toEntity);
    }
    more = rels.pageInfo?.hasNextPage ?? false;
    cursor = rels.pageInfo?.endCursor ?? null;
  }

  if (ndcEntities.length === 0) return [];

  return Promise.all(ndcEntities.map(async (entity) => {
    try {
      const v = await gql(`{
        entity(id:"${entity.id}") {
          values(first:50, filter:{propertyId:{in:["${PROP.NADAC}","${PROP.COSTPLUS}","${PROP.SPL_SET}","${PROP.US_LABELER}"]}}) {
            nodes { property { id } float text }
          }
        }
      }`);
      const nodes = v?.entity?.values?.nodes ?? [];
      return {
        id:           entity.id,
        name:         entity.name,
        nadac:        nodes.find((n: any) => n.property.id === PROP.NADAC)?.float    ?? null,
        costplus:     nodes.find((n: any) => n.property.id === PROP.COSTPLUS)?.float ?? null,
        setId:        nodes.find((n: any) => n.property.id === PROP.SPL_SET)?.text   ?? null,
        manufacturer: nodes.find((n: any) => n.property.id === PROP.US_LABELER)?.text ?? null,
      } as NdcRow;
    } catch (e) {
      console.error('Error loading NDC:', entity.id, e);
      return { id: entity.id, name: entity.name, nadac: null, costplus: null, setId: null, manufacturer: null };
    }
  }));
}

const GET_DIN_ENTITY = `
  query GetDinEntity($id: String!, $spaceId: String!) {
    entity(id: $id, spaceId: $spaceId) {
      id
      name
      properties {
        propertyId
        value {
          ... on TextValue { text }
          ... on NumberValue { number }
        }
      }
    }
  }
`;

async function loadDins(productId: string): Promise<DinData[]> {
  // Step 1: Get RXCUI of the US product
  const rxcui = await loadProductRxcui(productId);
  console.log('[loadDins] rxcui:', rxcui);
  if (!rxcui) return [];

  // Step 2: Scan all CGD/CBD entities, filter client-side by RELATED_RXCUI
  const canadianProductIds: string[] = [];

  for (const typeId of [CAN_TYPE_IDS.CGD, CAN_TYPE_IDS.CBD]) {
    let cursor: string | null = null;
    let more = true;

    while (more) {
      const after = cursor ? `, after: "${cursor}"` : '';
      const d = await gql(`{
        entitiesConnection(spaceId:"${SPACE_ID}", typeId:"${typeId}", first:200${after}) {
          edges {
            node {
              id
              values(filter:{propertyId:{in:["${CAN_PROP.RELATED_RXCUI}"]}}) {
                nodes { text }
              }
            }
          }
          pageInfo { hasNextPage endCursor }
        }
      }`);

      const conn = d?.entitiesConnection;
      if (!conn) break;

      for (const edge of conn.edges) {
        const entityRxcui = edge.node.values?.nodes?.[0]?.text;
        if (entityRxcui === rxcui) {
          canadianProductIds.push(edge.node.id);
        }
      }

      more = conn.pageInfo?.hasNextPage ?? false;
      cursor = conn.pageInfo?.endCursor ?? null;
    }
  }

  console.log('[loadDins] Canadian products matching rxcui:', canadianProductIds.length);
  if (canadianProductIds.length === 0) return [];

  // Step 3: Get DIN entity IDs from DINS relations
  const dinEntityIds: string[] = [];
  for (const cpId of canadianProductIds) {
    const r = await gql(`{
      entity(id:"${cpId}") {
        dins: relations(filter:{typeId:{in:["${CAN_RELATION_IDS.DINS}"]}}, first:100) {
          nodes { toEntity { id } }
        }
      }
    }`);
    for (const n of r?.entity?.dins?.nodes ?? []) {
      dinEntityIds.push(n.toEntity.id);
    }
  }

  console.log('[loadDins] DIN entity IDs:', dinEntityIds.length);
  if (dinEntityIds.length === 0) return [];

  // Step 4: Fetch each DIN entity with pricing properties
  const results: DinData[] = [];
  await Promise.all(dinEntityIds.map(async (dinId) => {
    try {
      const r = await gql(`{
        entity(id:"${dinId}") {
          id
          name
          values(filter:{propertyId:{in:["${CAN_PROP.CA_LABELER}","${CAN_PRICE_PROP_IDS.ODB}","${CAN_PRICE_PROP_IDS.BC}","${CAN_PRICE_PROP_IDS.NS}"]}}) {
            nodes { property { id } float text }
          }
        }
      }`);
      const entity = r?.entity;
      if (!entity) return;

      const nodes: any[] = entity.values?.nodes ?? [];
      console.log(`[loadDins] DIN ${entity.name}: ${nodes.length} value nodes`);

      const getFloat = (propId: string): number | null => {
        const n = nodes.find((n: any) => n.property.id === propId);
        if (!n) return null;
        if (n.float != null) return n.float;
        if (n.text) { const v = parseFloat(n.text); return isNaN(v) ? null : v; }
        return null;
      };

      const prices: DinPriceEntry[] = [];
      const odb = getFloat(CAN_PRICE_PROP_IDS.ODB);
      if (odb != null) prices.push({ source: 'Ontario ODB', unitPrice: odb });
      const bc = getFloat(CAN_PRICE_PROP_IDS.BC);
      if (bc != null) prices.push({ source: 'BC PharmaCare', unitPrice: bc });
      const ns = getFloat(CAN_PRICE_PROP_IDS.NS);
      if (ns != null) prices.push({ source: 'Nova Scotia', unitPrice: ns });

      results.push({
        id: entity.id,
        dinNumber: entity.name ?? dinId,
        labeler: nodes.find((n: any) => n.property.id === CAN_PROP.CA_LABELER)?.text ?? undefined,
        prices,
      });
    } catch (e) {
      console.warn('[loadDins] failed for', dinId, e);
    }
  }));

  console.log('[loadDins] results:', results.length, 'DINs');
  return results;
}

async function loadPackage(setId: string): Promise<any | null> {
  try {
    const r = await fetch(`${PKG_API}/${setId}`);
    if (r.ok) return r.json();
  } catch (e) {
    console.warn('Failed to load package:', e);
  }
  return null;
}

async function loadNDCIndex(): Promise<NDCIndex | null> {
  try {
    const r = await fetch('https://geopharma-data-west.s3.us-west-2.amazonaws.com/product-index.json');
    if (!r.ok) return null;
    return r.json();
  } catch {
    return null;
  }
}

async function loadProductRxcui(productId: string): Promise<string | null> {
  try {
    const d = await gql(`{
      entity(id:"${productId}") {
        values(filter:{propertyId:{in:["${PROP.RXCUI}"]}}) {
          nodes { text }
        }
      }
    }`);
    return d?.entity?.values?.nodes?.[0]?.text ?? null;
  } catch {
    return null;
  }
}
// ── Hooks ─────────────────────────────────────────────────────────────────────
function useClickOutside(ref: React.RefObject<HTMLElement>, handler: () => void) {
  useEffect(() => {
    const listener = (event: MouseEvent | TouchEvent) => {
      if (!ref.current || ref.current.contains(event.target as Node)) return;
      handler();
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
}

// ── Sub-components ────────────────────────────────────────────────────────────
interface PriceCardProps {
  flag: string;
  label: string;
  value: number | null;
  unit?: number | null;
  qty?: number;
  badge?: string;
  badgeBg?: string;
  badgeFg?: string;
  border?: string;
  fg?: string;
  allPrices?: CaPriceOption[];
}

function PriceCard({ flag, label, value, unit, qty, badge, badgeBg, badgeFg, border, fg, allPrices }: PriceCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="rounded-xl p-4 flex flex-col gap-1"
      style={{ border: `1px solid ${border ?? 'rgba(255,255,255,0.1)'}`, background: 'rgba(255,255,255,0.03)' }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-300">
          <span>{flag}</span>
          <span>{label}</span>
        </div>
        {badge && (
          <span
            className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
            style={{ background: badgeBg, color: badgeFg }}
          >
            {badge}
          </span>
        )}
      </div>

      {value != null ? (
        <>
          <div className="text-2xl font-bold mt-1" style={{ color: fg ?? 'white' }}>
            ${value.toFixed(2)}
          </div>

          {unit != null && qty != null && (
            <div className="text-xs text-gray-500">
              ${unit.toFixed(4)} × {qty} units + ${DISPENSING_FEE.toFixed(2)} fee
            </div>
          )}

          {allPrices && allPrices.length > 1 && (
            <button
              onClick={() => setExpanded(e => !e)}
              className="mt-1 flex items-center gap-1 text-xs self-start hover:opacity-80 transition-opacity"
              style={{ color: fg ?? '#60a5fa' }}
            >
              {expanded ? 'Hide' : `Compare all ${allPrices.length} sources`}
              <span className="text-[10px]">{expanded ? '▲' : '▼'}</span>
            </button>
          )}

          {expanded && allPrices && (
            <div
              className="mt-1 pt-2 space-y-1.5"
              style={{ borderTop: `1px solid ${border ?? 'rgba(255,255,255,0.1)'}` }}
            >
              {allPrices.map((p, i) => (
                <div key={p.source} className="flex justify-between items-start text-xs">
                  <span style={i === 0 ? { color: fg } : { color: '#6b7280' }}>
                    {p.source}
                    {i === 0 && (
                      <span
                        className="ml-1 text-[9px] rounded px-1"
                        style={{ background: badgeBg ?? 'rgba(255,255,255,0.08)', color: fg }}
                      >
                        best
                      </span>
                    )}
                  </span>
                  <div className="text-right">
                    <div style={i === 0 ? { color: fg, fontWeight: 600 } : { color: '#9ca3af' }}>
                      ${p.total.toFixed(2)}
                    </div>
                    <div className="text-gray-600">${p.unitPrice.toFixed(4)}/unit</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="text-gray-600 text-sm mt-1">Not Available</div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function DrugInformationPage() {
  const location = useLocation();
  
  // ── State ───────────────────────────────────────────────────────────────────
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [ingLoading, setIngLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selIng, setSelIng] = useState<Ingredient | null>(null);
  const [ingVisibleCount, setIngVisibleCount] = useState(60);
  const [showDrop, setShowDrop] = useState(false);
  
  const [products, setProducts] = useState<Product[]>([]);
  const [prodLoading, setProdLoading] = useState(false);
  const [selProd, setSelProd] = useState<Product | null>(null);
  const [showProdDrop, setShowProdDrop] = useState(false);
  
  const [qty, setQty] = useState(30);
  const [ndcs, setNdcs] = useState<NdcRow[]>([]);
  const [dins, setDins] = useState<DinData[]>([]);
  const [pkgData, setPkgData] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [sideDrawerOpen, setSideDrawerOpen] = useState(false);
  
  const [activeSection, setActiveSection] = useState(0);
  const [showProvenance, setShowProvenance] = useState(false);
  
  const [ndcIndex, setNdcIndex] = useState<NDCIndex | null>(null);
  const [indexLoading, setIndexLoading] = useState(true);
  
  const dropRef = useRef<HTMLDivElement>(null);
  const prodDropRef = useRef<HTMLDivElement>(null);
  const hasConsumedState = useRef(false);

  const caRealPrices = useMemo<CaPriceOption[] | null>(() => {
  if (!dins || dins.length === 0) return null;

  const bySource = new Map<string, number>();
    for (const din of dins) {
      for (const pe of (din.prices ?? [])) {
        const existing = bySource.get(pe.source);
        if (existing === undefined || pe.unitPrice < existing) {
          bySource.set(pe.source, pe.unitPrice);
        }
      }
    }

    if (bySource.size === 0) return null;

    return Array.from(bySource.entries())
      .map(([source, unitPrice]) => ({
        source,
        unitPrice,
        total: unitPrice * qty + DISPENSING_FEE,
      }))
    .  sort((a, b) => a.total - b.total);
  }, [dins, qty]);

  // ── Click outside handlers ───────────────────────────────────────────────────
  useClickOutside(dropRef, () => setShowDrop(false));
  useClickOutside(prodDropRef, () => setShowProdDrop(false));

  // ── Effects ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    setIndexLoading(true);
    loadNDCIndex()
      .then(idx => {
        setNdcIndex(idx);
      })
      .finally(() => setIndexLoading(false));
  }, []);

  useEffect(() => {
    setIngLoading(true);
    loadIngredients()
      .then(data => { setIngredients(data); })
      .catch(err => console.error('Failed to load ingredients:', err))
      .finally(() => setIngLoading(false));
  }, []);

  useEffect(() => {
    if (hasConsumedState.current) return;
    const state = location.state as any;
    const ing = state?.ingredient;
    const prod = state?.product;
 
    console.log('Received state:', state);
    console.log('Ingredient:', ing);
    console.log('Product:', prod);
 
    if (ing?.id && ing?.name) {
      hasConsumedState.current = true;
      setSelIng(ing);
      setSearch(ing.name);
    
      // If product is also provided, store it for auto-selection
      if (prod?.id && prod?.name) {
        // Store product in a ref or state that will be applied after products load
        (window as any).__pendingProduct = prod;
      }
    
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  useEffect(() => {
  if (!selIng) {
    setProducts([]);
    setSelProd(null);
    return;
  }
  setProdLoading(true);
  setSelProd(null);
  setNdcs([]);
  setDins([]);
  setPkgData(null);
  loadProducts(selIng.id)
    .then(data => {
      setProducts(data);
      
      // Auto-select pending product from landing page search
      const pendingProd = (window as any).__pendingProduct;
      console.log('Checking for pending product:', pendingProd);
      console.log('Available products:', data.map((p: Product) => p.id));
      if (pendingProd && data.find((p: Product) => p.id === pendingProd.id)) {
        console.log('Found pending product, selecting:', pendingProd);
        setSelProd(pendingProd);
        delete (window as any).__pendingProduct;
      } else if (pendingProd) {
        console.log('Pending product NOT found in data');
      }
    })
    .catch(err => console.error('Failed to load products:', err))
    .finally(() => setProdLoading(false));
  }, [selIng]);

  useEffect(() => {
    if (!selProd) { 
      setNdcs([]); 
      setDins([]);
      setPkgData(null); 
      return; 
    }
    setLoading(true);
    setNdcs([]); 
    setDins([]);
    setPkgData(null); 
    setActiveSection(0);
    
    Promise.all([
      loadNdcs(selProd.id),
      loadDins(selProd.id)
    ]).then(async ([ndcRows, dinRows]) => {
      console.log('NDCs:', ndcRows.length, 'DINs:', dinRows.length);
      
      const seenNdc = new Set<string>();
      const uniqueNdcs = ndcRows.filter(r => { 
        if (seenNdc.has(r.id)) return false; 
        seenNdc.add(r.id); 
        return true; 
      });
      setNdcs(uniqueNdcs);
      
      const seenDin = new Set<string>();
      const uniqueDins = dinRows.filter(r => {
        if (seenDin.has(r.id)) return false;
        seenDin.add(r.id);
        return true;
      });
      setDins(uniqueDins);
      
      const withSetId = uniqueNdcs.filter(r => r.setId);
      if (withSetId.length) {
        const pkg = await loadPackage(withSetId[0].setId!);
        setPkgData(pkg);
      }
    }).catch(err => console.error('Failed to load:', err))
    .finally(() => setLoading(false));
  }, [selProd]);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleClearIngredient = useCallback(() => {
    setSelIng(null);
    setSearch('');
    setProducts([]);
    setSelProd(null);
    setNdcs([]);
    setDins([]);
    setPkgData(null);
  }, []);

  const handleIngredientSelect = useCallback((ing: Ingredient) => {
    setSelIng(ing);
    setSearch(ing.name);
    setShowDrop(false);
  }, []);

  // ── Derived ─────────────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    if (!search.length) return ingredients;
    return ingredients.filter(i => 
      i.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [ingredients, search]);

  const filteredProducts = useMemo(() => {
    if (!ndcIndex) return products;
    return products.filter(p => {
      const entry = ndcIndex.products[p.id];
      if (!entry) return false;
      return entry.hasSetId || entry.hasDIN;
    });
  }, [products, ndcIndex]);

  const handleProductSelect = useCallback((productId: string) => {
    const product = filteredProducts.find(p => p.id === productId);
    setSelProd(product ?? null);
  }, [filteredProducts]);

  const pricedNdcs = useMemo(() => ndcs.filter(n => n.nadac !== null), [ndcs]);
  const bestNadac = useMemo(() => pricedNdcs.length ? Math.min(...pricedNdcs.map(n => n.nadac!)) : null, [pricedNdcs]);
  const cpNdcs = useMemo(() => ndcs.filter(n => n.costplus !== null), [ndcs]);
  const bestCostplus = useMemo(() => cpNdcs.length ? Math.min(...cpNdcs.map(n => n.costplus!)) : null, [cpNdcs]);
  const bestNdc = useMemo(() => pricedNdcs.length ? pricedNdcs.reduce((a, b) => a.nadac! < b.nadac! ? a : b) : null, [pricedNdcs]);

  const sections = useMemo(() => {
    if (!pkgData?.sections) return [];
    return [...pkgData.sections].sort((a: PkgSection, b: PkgSection) => 
      (a.section_index ?? 999) - (b.section_index ?? 999)
    );
  }, [pkgData]);

  const curSec = sections[activeSection];
  const curContent = curSec?.section_content || curSec?.content || '';

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#05050f] text-gray-100">
      <Header />
      
      <div className="max-w-[1400px] mx-auto px-2 py-4">
        {/* Header */}
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-white">Drug Information</h1>
          <p className="text-gray-400 text-sm">
            Search ingredients · Compare pricing · View package inserts
          </p>
        </div>

        {/* Controls Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          {/* Ingredient */}
          <div className="relative" ref={dropRef}>
            <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">
              Ingredient
            </label>
            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={e => { setSearch(e.target.value); setIngVisibleCount(60); }}
                onFocus={() => { setShowDrop(true); setIngVisibleCount(60); }}
                placeholder={ingLoading ? "Loading..." : "Search ingredients..."}
                className="w-full bg-[#0a0a14] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none"
              />
              {selIng && (
                <button 
                  onClick={handleClearIngredient}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 text-xs"
                >
                  ✕
                </button>
              )}
            </div>

            {showDrop && filtered.length > 0 && (
              <div 
                className="absolute z-50 w-full mt-1 bg-[#0a0a14] border border-gray-700 rounded-lg shadow-xl max-h-60 overflow-y-auto"
                onScroll={e => {
                  const el = e.currentTarget;
                  if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) {
                    setIngVisibleCount(c => Math.min(c + 60, filtered.length));
                  }
                }}
              >
                {filtered.slice(0, ingVisibleCount).map(ing => (
                  <button
                    key={ing.id}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      handleIngredientSelect(ing);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-800 flex items-center gap-2"
                  >
                    <span className="text-gray-200">{ing.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>  

          {/* Product */}
          <div className="relative" ref={prodDropRef}>
            <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">
              Product
            </label>
            <div className="relative">
              <input
                type="text"
                value={selProd?.name ?? ''}
                onClick={() => setShowProdDrop(!showProdDrop)}
                readOnly
                placeholder={!selIng ? 'Select ingredient first...' : prodLoading ? 'Loading...' : filteredProducts.length === 0 ? 'No products with NDC/DIN' : 'Select product...'}
                className="w-full bg-[#0a0a14] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none cursor-pointer"
              />
              {selProd && (
                <button 
                  onClick={() => { setSelProd(null); setNdcs([]); setDins([]); setPkgData(null); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 text-xs"
                >
                  ✕
                </button>
              )}
            </div>
            {showProdDrop && filteredProducts.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-[#0a0a14] border border-gray-700 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                {filteredProducts.map(p => (
                  <button
                    key={p.id}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      handleProductSelect(p.id);
                      setShowProdDrop(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-800 flex items-center gap-2"
                  >
                    <span className="text-gray-200">{p.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Qty */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">
              Quantity
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              value={qty}
              onChange={e => setQty(Math.max(1, Math.min(1000, parseInt(e.target.value) || 1)))}
              className="w-full bg-[#0a0a14] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Main Content */}
        {selProd && (
          <div className={`grid gap-6 transition-all duration-300 ${sideDrawerOpen ? 'grid-cols-1 lg:grid-cols-[300px_1fr]' : 'grid-cols-1'}`}>
            {/* Left Column: Collapsible Drawer */}
            {sideDrawerOpen && (
              <div className="space-y-4">
                {/* Collapse Button */}
                <button
                  onClick={() => setSideDrawerOpen(false)}
                  className="w-full py-2 px-4 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-sm text-gray-300 flex items-center justify-center gap-2 transition-colors"
                >
                  <span>←</span> Hide Pricing & Codes
                </button>

                {/* Price Cards */}
                <div className="grid grid-cols-1 gap-3">
                  <PriceCard
                    flag="🇺🇸"
                    label="CMS NADAC"
                    badge="NATIONAL AVG"
                    badgeBg="rgba(16,185,129,0.15)"
                    badgeFg="#34d399"
                    border="rgba(16,185,129,0.3)"
                    fg="#34d399"
                    value={bestNadac !== null ? bestNadac * qty + DISPENSING_FEE : null}
                    unit={bestNadac}
                    qty={qty}
                  />
                  <PriceCard
                    flag="🇺🇸"
                    label="Cost Plus Drugs"
                    border="rgba(59,130,246,0.3)"
                    fg="#60a5fa"
                    value={bestCostplus !== null ? bestCostplus * qty + DISPENSING_FEE : null}
                    unit={bestCostplus}
                    qty={qty}
                  />
                  <PriceCard
                    flag="🇨🇦"
                    label="Canadian Pricing"
                    badge={caRealPrices ? caRealPrices[0].source : undefined}
                    badgeBg="rgba(220,38,38,0.15)"
                    badgeFg="#f87171"
                    border="rgba(220,38,38,0.3)"
                    fg="#f87171"
                    value={caRealPrices ? caRealPrices[0].total : null}
                    unit={caRealPrices ? caRealPrices[0].unitPrice : undefined}
                    qty={qty}
                    allPrices={caRealPrices ?? undefined}
                  />
              </div>
                {/* NDC Table */}
                {ndcs.length > 0 && (
                  <div className="bg-[#0a0a14] border border-gray-700 rounded-lg overflow-hidden">
                    <div className="px-3 py-2 border-b border-gray-700 bg-gray-800/50">
                      <h3 className="text-xs font-semibold text-gray-300 uppercase">
                        🇺🇸 NDCs ({ndcs.length})
                      </h3>
                    </div>
                    <div className="max-h-48 overflow-y-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-gray-800/30 text-gray-500">
                          <tr>
                            <th className="text-left px-3 py-1">NDC</th>
                            <th className="text-left px-3 py-1">Manufacturer</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800">
                          {ndcs.map((ndc, idx) => (
                            <tr key={ndc.id} className={idx % 2 === 0 ? 'bg-[#0a0a14]' : 'bg-gray-900/20'}>
                              <td className="px-3 py-1.5 text-gray-300 font-mono">{ndc.name}</td>
                              <td className="px-3 py-1.5 text-gray-400 truncate max-w-[150px]">
                                {ndc.manufacturer || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* DIN Table */}
                {dins.length > 0 && (
                  <div className="bg-[#0a0a14] border border-gray-700 rounded-lg overflow-hidden">
                    <div className="px-3 py-2 border-b border-gray-700 bg-gray-800/50">
                      <h3 className="text-xs font-semibold text-gray-300 uppercase">
                        🇨🇦 DINs ({dins.length})
                      </h3>
                    </div>
                    <div className="max-h-48 overflow-y-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-gray-800/30 text-gray-500">
                          <tr>
                            <th className="text-left px-3 py-1">DIN</th>
                            <th className="text-left px-3 py-1">Manufacturer</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800">
                          {dins.map((din, idx) => (
                            <tr key={din.id} className={idx % 2 === 0 ? 'bg-[#0a0a14]' : 'bg-gray-900/20'}>
                              <td className="px-3 py-1.5 text-gray-300 font-mono">{din.dinNumber}</td>
                              <td className="px-3 py-1.5 text-gray-400 truncate max-w-[150px]">
                                {din.labeler || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Provenance Toggle */}
                {bestNdc?.setId && (
                  <button
                    onClick={() => setShowProvenance(!showProvenance)}
                    className="w-full py-2 px-4 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-sm text-gray-300 transition-colors"
                  >
                    {showProvenance ? 'Hide' : 'Show'} Provenance & Identifiers
                  </button>
                )}

                {showProvenance && bestNdc?.setId && (
                  <div className="bg-[#0a0a14] border border-gray-700 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Set ID</span>
                      <span className="text-gray-300 font-mono text-xs">{bestNdc.setId}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">NDC</span>
                      <span className="text-gray-300 font-mono text-xs">{bestNdc.name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Product</span>
                      <span className="text-gray-300 text-xs text-right">{selProd.name}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Right Column: Package Insert */}
            <div className={sideDrawerOpen ? 'lg:mt-8' : 'col-span-full'}>
              {/* Show toggle button when drawer is closed */}
              {!sideDrawerOpen && (
                <button
                  onClick={() => setSideDrawerOpen(true)}
                  className="mb-4 py-2 px-4 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-sm text-gray-300 flex items-center gap-2"
                >
                  <span>→</span> Show Pricing & Codes
                </button>
              )}
              
              {pkgData ? (
                <div className="bg-[#0a0a14] border border-gray-700 rounded-lg overflow-hidden h-[750px] flex">
                  {/* Sections List */}
                  <div className="w-1/3 border-r border-gray-700 overflow-y-auto">
                    <div className="p-3 border-b border-gray-700 bg-gray-800/50">
                      <h3 className="text-sm font-semibold text-gray-300">
                        {sections.length} Sections
                      </h3>
                    </div>
                    <div className="divide-y divide-gray-800">
                      {sections.map((sec: PkgSection, idx: number) => (
                        <button
                          key={idx}
                          onClick={() => setActiveSection(idx)}
                          className={`w-full text-left px-3 py-2 text-xs transition-colors ${
                            activeSection === idx 
                              ? 'bg-violet-500/10 text-violet-300 border-l-2 border-violet-500' 
                              : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                          }`}
                        >
                          {sec.section_title || sec.title || `Section ${idx + 1}`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Content Viewer */}
                  <div className="w-2/3 flex flex-col">
                    <div className="p-3 border-b border-gray-700 bg-gray-800/50 flex justify-between items-center">
                      <h3 className="text-sm font-semibold text-gray-300 truncate">
                        {curSec?.section_title || curSec?.title || 'Section Content'}
                      </h3>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4">
                      <pre className="text-xs text-gray-300 whitespace-pre-wrap font-mono leading-relaxed">
                        {curContent || 'No content available for this section.'}
                      </pre>
                    </div>
                  </div>
                </div>
              ) : loading ? (
                <div className="h-[400px] flex items-center justify-center text-gray-500">
                  <div className="animate-pulse">Loading package insert...</div>
                </div>
              ) : (
                <div className="h-[400px] flex flex-col items-center justify-center text-gray-600 border border-dashed border-gray-700 rounded-lg">
                  <svg 
                    className="w-12 h-12 mb-3 opacity-50" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={1} 
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" 
                    />
                  </svg>
                  <p className="text-sm">
                    Select a product with a Set ID to view package insert
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!selProd && !loading && (
          <div className="text-center py-20 text-gray-600">
            <p>Select an ingredient and product to view pricing and package information</p>
          </div>
        )}
      </div>
    </div>
  );
}
