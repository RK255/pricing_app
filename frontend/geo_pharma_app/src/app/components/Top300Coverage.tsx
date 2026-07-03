import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Header } from "./Header";
import { MarketCrossSectionContent } from "./MarketCrossSection";
import { CurrencySelector } from "./shared/CurrencySelector";
import { CountryBadge } from "./shared/CountryBadge";
import {
  ChevronDown,
  ChevronUp,
  Check,
  X,
  ArrowUpDown,
  Search,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Product {
  rxcui: string;
  name: string;
  tty: string;
  price_usd: number;
  source: string;
  price_mxn?: number;
  price_cad?: number;
  currency?: string;
  from_manifest?: boolean;
  all_prices_cad?: { odb: number | null; bc: number | null; ns: number | null };
}

interface CoverageInfo {
  has_data: boolean;
  product_count: number;
  price_range_usd: [number, number] | null;
  status?: "covered" | "uncovered" | "not_applicable";
  gap_reason?: string;
}

interface Substance {
  rank: number;
  substance_name: string;
  prescription_count: number;
  ingredient_rxcuis: string[];
  is_combination: boolean;
  products: {
    us: Product[];
    ca: Product[];
    mx: Product[];
  };
  coverage: {
    us: CoverageInfo;
    ca: CoverageInfo;
    mx: CoverageInfo;
  };
  cheapest_country: string | null;
  covered_countries: number;
  total_products: number;
}

interface CoverageData {
  version: string;
  description: string;
  summary: {
    total_substances: number;
    addressable_total: number;
    excluded_otc: string[];
    ca_known_gaps: string[];
    ca_addressable_total: number;
    coverage_stats: {
      us: { covered: number; total: number; percent: number };
      ca: { covered: number; total: number; percent: number };
      mx: { covered: number; total: number; percent: number };
      all_three: number;
      no_coverage: number;
    };
    unresolved_substances: any[];
    top_mx_gaps: { rank: number; name: string; rx_count: number }[];
    top_mx_cheapest: {
      rank: number;
      name: string;
      rx_count: number;
      mx_price: number;
      us_price: number | null;
    }[];
    top_mx_most_expensive_vs_us: {
      rank: number;
      name: string;
      rx_count: number;
      mx_price: number;
      us_price: number;
      ratio: number;
    }[];
    exchange_rate_usd_mxn: number;
    exchange_rates?: {
      USD_to_CAD: number;
      USD_to_MXN: number;
      CAD_to_USD: number;
      MXN_to_USD: number;
      as_of: string;
    };
  };
  substances: Substance[];
}

type SortKey = "rank" | "best_price" | "coverage" | "gaps";
type FilterKey = "all" | "us" | "ca" | "mx" | "gaps";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  CAD: "C$",
  MXN: "MX$",
};

function fmtPrice(p: number | null | undefined, currency: string = "USD"): string {
  if (p === null || p === undefined) return "—";
  const sym = CURRENCY_SYMBOLS[currency] || "$";
  if (p < 0.01) return `${sym}${p.toFixed(4)}`;
  if (p < 1) return `${sym}${p.toFixed(3)}`;
  return `${sym}${p.toFixed(2)}`;
}

function convertPrice(priceUsd: number | null | undefined, toCurrency: string, exchangeRates: any): number | null {
  if (priceUsd === null || priceUsd === undefined) return null;
  if (toCurrency === "USD") return priceUsd;
  if (toCurrency === "CAD") return priceUsd * (exchangeRates?.USD_to_CAD ?? 1.37);
  if (toCurrency === "MXN") return priceUsd * (exchangeRates?.USD_to_MXN ?? 17.5);
  return priceUsd;
}

function fmtRxCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toString();
}

function coverageBadge(cov: CoverageInfo, country: string): React.ReactNode {
  if (cov.status === "not_applicable") {
    return (
      <span className="inline-flex items-center gap-1 text-gray-500 text-xs" title={cov.gap_reason || "Not applicable"}>
        <span className="text-gray-600">N/A</span>
      </span>
    );
  }
  if (!cov.has_data) {
    return (
      <span className="inline-flex items-center gap-1 text-red-400 text-xs">
        <X className="w-3.5 h-3.5" />
        <span className="text-gray-600">0</span>
      </span>
    );
  }
  const color =
    country === "us" ? "text-cyan-400" : country === "ca" ? "text-rose-400" : "text-amber-400";
  return (
    <span className={`inline-flex items-center gap-1 ${color} text-xs`}>
      <Check className="w-3.5 h-3.5" />
      <span className="font-medium">{cov.product_count}</span>
    </span>
  );
}

function coverageBg(cov: CoverageInfo): string {
  if (cov.status === "not_applicable") return "bg-gray-500/5";
  if (!cov.has_data) return "bg-red-500/5";
  return "bg-green-500/5";
}

// ─── Dynamic cheapest-country / best-price helpers ──────────────────────────

/**
 * Filter products by tty (SCD/SBD/all). All three countries (US, CA, MX) now
 * have tty fields on their products, so the filter applies uniformly.
 * If a product has no tty (empty/undefined), it passes through regardless —
 * this is a safety net for any legacy data that might lack the field.
 */
function filterByType(prods: Product[], country: "us" | "ca" | "mx", productTypeFilter: "all" | "SCD" | "SBD"): Product[] {
  if (productTypeFilter === "all") return prods;
  return prods.filter((p) => {
    if (!p.tty) return true; // safety net: products without tty pass through
    return p.tty === productTypeFilter || p.tty.startsWith(productTypeFilter);
  });
}

/**
 * Compute the cheapest country for a substance given the current filters.
 * Returns "US" | "CA" | "MX" | null.
 */
function getCheapestCountry(
  substance: Substance,
  productTypeFilter: "all" | "SCD" | "SBD",
  displayCurrency: "USD" | "CAD" | "MXN",
  exchangeRates: any
): string | null {
  const candidates: { country: string; price: number }[] = [];

  (["us", "ca", "mx"] as const).forEach((key) => {
    const prods = filterByType(substance.products[key], key, productTypeFilter);
    let minUsd: number | null = null;
    for (const p of prods) {
      if (p.price_usd == null || p.price_usd <= 0) continue;
      if (minUsd === null || p.price_usd < minUsd) minUsd = p.price_usd;
    }
    if (minUsd !== null) {
      const converted = convertPrice(minUsd, displayCurrency, exchangeRates);
      if (converted !== null) candidates.push({ country: key.toUpperCase(), price: converted });
    }
  });

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.price - b.price);
  return candidates[0].country;
}

/**
 * Compute the best (cheapest) unit price for a substance across all countries,
 * given the current SBD/SCD filter and currency. Returns price in display
 * currency, or null.
 */
function getBestPrice(
  substance: Substance,
  productTypeFilter: "all" | "SCD" | "SBD",
  displayCurrency: "USD" | "CAD" | "MXN",
  exchangeRates: any
): number | null {
  let minUsd: number | null = null;

  (["us", "ca", "mx"] as const).forEach((key) => {
    const prods = filterByType(substance.products[key], key, productTypeFilter);
    for (const p of prods) {
      if (p.price_usd == null || p.price_usd <= 0) continue;
      if (minUsd === null || p.price_usd < minUsd) minUsd = p.price_usd;
    }
  });

  if (minUsd === null) return null;
  return convertPrice(minUsd, displayCurrency, exchangeRates);
}

function cheapestBadge(country: string | null): React.ReactNode {
  if (!country) return <span className="text-gray-600 text-xs">—</span>;
  const countryMap: Record<string, "US" | "CA" | "MX"> = { US: "US", CA: "CA", MX: "MX" };
  const mapped = countryMap[country];
  if (!mapped) return <span className="text-gray-600 text-xs">{country}</span>;
  return <CountryBadge country={mapped} />;
}

// ─── Product List (expanded row) ─────────────────────────────────────────────

function ProductList({ substance, displayCurrency = "USD", exchangeRates, productTypeFilter = "all" }: {
  substance: Substance;
  displayCurrency?: "USD" | "CAD" | "MXN";
  exchangeRates?: { USD_to_CAD: number; USD_to_MXN: number; CAD_to_USD: number; MXN_to_USD: number; as_of: string };
  productTypeFilter?: "all" | "SCD" | "SBD";
}) {
  const countries = [
    { key: "us" as const, label: "🇺🇸 United States", color: "text-cyan-400" },
    { key: "ca" as const, label: "🇨🇦 Canada", color: "text-rose-400" },
    { key: "mx" as const, label: "🇲🇽 Mexico", color: "text-amber-400" },
  ];

  // Helper to convert a USD price to the display currency
  const toDisplay = (priceUsd: number | null | undefined): number | null => {
    return convertPrice(priceUsd, displayCurrency, exchangeRates);
  };

  // Format a source label for display
  const fmtSource = (source: string, fromManifest?: boolean): string => {
    if (!source || source === "matches_v13.2") return fromManifest ? "manifest" : "";
    return source;
  };

  // Apply product type filter (SBD/SCD) to all products (US, CA, MX).
  const filterProducts = (country: "us" | "ca" | "mx", prods: Product[]): Product[] => {
    if (productTypeFilter === "all") return prods;
    return prods.filter((p) => {
      if (!p.tty) return true; // safety net: products without tty pass through
      return p.tty === productTypeFilter || (p.tty && p.tty.startsWith(productTypeFilter));
    });
  };

  return (
    <div className="bg-gray-50 dark:bg-[#05050f] rounded-2xl p-4 border border-gray-200 dark:border-gray-800/50 shadow-lg shadow-black/10 dark:shadow-black/20">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {countries.map(({ key, label, color }) => {
          const allProducts = substance.products[key];
          const products = filterProducts(key, allProducts);
          const cov = substance.coverage[key];
          // Show filtered count when a filter is active (all countries)
          const countLabel = (productTypeFilter !== "all")
            ? `${products.length}/${allProducts.length} products`
            : cov.has_data ? `${cov.product_count} products` : "No data";
          return (
            <div key={key} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-sm font-medium ${color}`}>{label}</span>
                <span className="text-xs text-gray-500">
                  {countLabel}
                </span>
              </div>
              {cov.has_data && cov.price_range_usd && (
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Range: {fmtPrice(toDisplay(cov.price_range_usd[0]), displayCurrency)} – {fmtPrice(toDisplay(cov.price_range_usd[1]), displayCurrency)}
                </div>
              )}
              {key === "ca" && cov.status === "not_applicable" && (
                <div className="text-xs text-gray-600 italic py-2" title={cov.gap_reason}>
                  Not marketed in Canada
                  {cov.gap_reason && (
                    <div className="text-[10px] text-gray-700 mt-0.5">{cov.gap_reason}</div>
                  )}
                </div>
              )}
              {products.length > 0 ? (
                <div className="space-y-1 max-h-64 overflow-y-auto">
                  {products.map((p, i) => {
                    const nativePrice = key === "ca" ? p.price_cad : key === "mx" ? p.price_mxn : p.price_usd;
                    const nativeCur = key === "ca" ? "CAD" : key === "mx" ? "MXN" : "USD";
                    const showNative = nativePrice != null && nativePrice > 0 && displayCurrency !== nativeCur;
                    return (
                    <div
                      key={`${p.rxcui}-${i}`}
                      className="flex items-start justify-between gap-2 text-xs bg-gray-50 dark:bg-[#0a0a14] rounded-lg px-2 py-1.5 border border-gray-200 dark:border-gray-800/30"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="text-gray-700 dark:text-gray-300 truncate" title={p.name}>
                          {p.name}
                        </div>
                        <div className="text-gray-600 text-[10px] mt-0.5">
                          {p.tty}{fmtSource(p.source, p.from_manifest) ? ` · ${fmtSource(p.source, p.from_manifest)}` : ""}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className={`font-mono ${color}`}>{fmtPrice(toDisplay(p.price_usd), displayCurrency)}</div>
                        {showNative && (
                          <div className="text-[10px] text-gray-600 mt-0.5">
                            {fmtPrice(nativePrice, nativeCur)} native
                          </div>
                        )}
                        {p.all_prices_cad && displayCurrency !== "CAD" && (
                          <div className="text-[10px] text-gray-600 mt-0.5">
                            ODB: {fmtPrice(p.all_prices_cad.odb, "CAD")}
                          </div>
                        )}
                      </div>
                    </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs text-gray-600 italic py-2">No products found</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Ingredient RxCUIs */}
      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-800/30 flex items-center gap-2 text-xs text-gray-500">
        <span>Ingredient RxCUIs:</span>
        {substance.ingredient_rxcuis.length > 0 ? (
          substance.ingredient_rxcuis.map((r, i) => (
            <span key={i} className="font-mono text-violet-400 bg-violet-500/10 px-1.5 py-0.5 rounded-full">
              {r}
            </span>
          ))
        ) : (
          <span className="text-red-400">unresolved</span>
        )}
        {substance.is_combination && (
          <span className="ml-auto text-amber-400 text-[10px]">combination product</span>
        )}
      </div>
    </div>
  );
}

// ─── Summary Stats Bar ───────────────────────────────────────────────────────

function StatBar({ data }: { data: CoverageData }) {
  const s = data.summary.coverage_stats;
  const stats = [
    { label: "US Coverage", covered: s.us.covered, total: s.us.total, percent: s.us.percent, color: "text-cyan-400", bg: "bg-cyan-500", flag: "🇺🇸" },
    { label: "CA Coverage", covered: s.ca.covered, total: s.ca.total, percent: s.ca.percent, color: "text-rose-400", bg: "bg-rose-500", flag: "🇨🇦" },
    { label: "MX Coverage", covered: s.mx.covered, total: s.mx.total, percent: s.mx.percent, color: "text-amber-400", bg: "bg-amber-500", flag: "🇲🇽" },
    { label: "All 3 Countries", covered: s.all_three, total: s.us.total, percent: (s.all_three / s.us.total) * 100, color: "text-green-400", bg: "bg-green-500", flag: "🌍" },
    { label: "No Coverage", covered: s.no_coverage, total: s.us.total, percent: (s.no_coverage / s.us.total) * 100, color: "text-red-400", bg: "bg-red-500", flag: "⚠️" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
      {stats.map((stat) => (
        <div key={stat.label} className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-lg shadow-black/10 dark:shadow-black/20">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">{stat.flag}</span>
            <span className="text-xs text-gray-500">{stat.label}</span>
          </div>
          <div className={`text-2xl font-bold ${stat.color}`}>
            {stat.covered}/{stat.total}
          </div>
          <div className="mt-2 h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div
              className={`h-full ${stat.bg} rounded-full transition-all`}
              style={{ width: `${stat.percent}%` }}
            />
          </div>
          <div className="text-xs text-gray-500 mt-1">{stat.percent.toFixed(1)}%</div>
        </div>
      ))}
    </div>
  );
}

// ─── Highlights Panel ─────────────────────────────────────────────────────────

function HighlightsPanel({ data }: { data: CoverageData }) {
  const [open, setOpen] = useState(false);
  const s = data.summary;

  return (
    <div className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl mb-6 shadow-lg shadow-black/10 dark:shadow-black/20">
      <button
        onClick={() => setOpen(!open)}
        className="w-full px-6 py-4 flex items-center justify-between text-left"
      >
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">📊 Coverage Highlights & Analysis</h3>
        {open ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-6 space-y-6">
              {/* MX Gaps */}
              <div>
                <h4 className="text-sm font-medium text-red-400 mb-3">
                  Top 10 MX Coverage Gaps (by prescription volume)
                </h4>
                <div className="space-y-1">
                  {s.top_mx_gaps.map((g) => (
                    <div key={g.rank} className="flex items-center justify-between text-xs">
                      <span className="text-gray-700 dark:text-gray-300">
                        #{g.rank} {g.name}
                      </span>
                      <span className="text-gray-500 font-mono">{fmtRxCount(g.rx_count)} Rx</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* MX Cheapest */}
              <div>
                <h4 className="text-sm font-medium text-amber-400 mb-3">
                  Top 10 Substances Where MX is Cheapest
                </h4>
                <div className="space-y-1">
                  {s.top_mx_cheapest.map((c) => (
                    <div key={c.rank} className="flex items-center justify-between text-xs">
                      <span className="text-gray-700 dark:text-gray-300">
                        #{c.rank} {c.name}
                      </span>
                      <span className="text-gray-500 font-mono">
                        MX {fmtPrice(c.mx_price, "USD")}
                        {c.us_price !== null && ` vs US ${fmtPrice(c.us_price, "USD")}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* MX Most Expensive vs US */}
              <div>
                <h4 className="text-sm font-medium text-orange-400 mb-3">
                  Top 10: MX Most Expensive vs US (ratio)
                </h4>
                <div className="space-y-1">
                  {s.top_mx_most_expensive_vs_us.map((m) => (
                    <div key={m.rank} className="flex items-center justify-between text-xs">
                      <span className="text-gray-700 dark:text-gray-300">
                        #{m.rank} {m.name}
                      </span>
                      <span className="text-gray-500 font-mono">
                        MX {fmtPrice(m.mx_price, "USD")} / US {fmtPrice(m.us_price, "USD")} = {m.ratio}×
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Methodology */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
                <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">Methodology</h4>
                <div className="text-xs text-gray-500 leading-relaxed space-y-3">
                  <p>
                    The Top 300 most-prescribed substances (by US prescription volume) are filtered to
                    remove OTC/supplement items that are not addressable prescription drugs. The
                    following 8 substances are excluded: lactobacillus acidophilus, riboflavin,
                    senna/docusate, vitamin E, calcium, polyethylene glycol 3350 with electrolytes,
                    magnesium salts, and sodium salts. This leaves {data.summary.addressable_total}{" "}
                    addressable substances.
                  </p>
                  <p>
                    The Canadian denominator is further reduced by {data.summary.ca_known_gaps.length}{" "}
                    known market gaps — substances that are not marketed in Canada (e.g., glipizide,
                    benzonatate, hydrocodone/APAP, phentermine, and others). These are documented in
                    analyze_top_300_coverage_v3.py. They still appear in the matrix but are marked as
                    "N/A" for Canada rather than counting as uncovered gaps. The Canadian addressable
                    total is {data.summary.ca_addressable_total} substances.
                  </p>
                  <p>
                    Coverage percentages are calculated against the addressable totals, not the raw
                    300. CA coverage % = CA covered / (addressable_total - CA known gaps). US and MX
                    coverage % = covered / addressable_total. Each substance is resolved to RxNorm
                    ingredient RxCUI(s) and matched to products via ingredient RxCUI to the dashboard
                    manifest (US NADAC + Canada provincial formularies) and the Mexican RxCUI matches
                    file (PROFECO/SEMAR/INPRFM). Mexican prices are converted from MXN to USD using
                    the exchange rate {data.summary.exchange_rate_usd_mxn} MXN/USD. A substance is
                    "covered" if at least one product with a price exists in that country's dataset.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function Top300Coverage() {
  const [data, setData] = useState<CoverageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"coverage" | "market">("coverage");
  const [displayCurrency, setDisplayCurrency] = useState<"USD" | "CAD" | "MXN">("USD");
  const [productTypeFilter, setProductTypeFilter] = useState<"all" | "SCD" | "SBD">("all");

  useEffect(() => {
    fetch(`/data/top_300_coverage.json?t=${Date.now()}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d: CoverageData) => {
        setData(d);
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  // Filter + sort
  const filteredSubstances = useMemo(() => {
    if (!data) return [];
    let result = [...data.substances];

    // Filter
    switch (filter) {
      case "us":
        result = result.filter((s) => s.coverage.us.has_data);
        break;
      case "ca":
        result = result.filter((s) => s.coverage.ca.has_data && s.coverage.ca.status !== "not_applicable");
        break;
      case "mx":
        result = result.filter((s) => s.coverage.mx.has_data);
        break;
      case "gaps":
        result = result.filter(
          (s) => !s.coverage.us.has_data || (!s.coverage.ca.has_data && s.coverage.ca.status !== "not_applicable") || !s.coverage.mx.has_data
        );
        break;
      default:
        break;
    }

    // Search
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter((s) => s.substance_name.toLowerCase().includes(q));
    }

    // Sort
    switch (sortKey) {
      case "rank":
        result.sort((a, b) => a.rank - b.rank);
        break;
      case "best_price": {
        const er = data.summary.exchange_rates;
        const priceOf = (s: Substance): number => {
          const p = getBestPrice(s, productTypeFilter, displayCurrency, er);
          return p === null ? Infinity : p;
        };
        result.sort((a, b) => priceOf(a) - priceOf(b));
        break;
      }
      case "coverage":
        result.sort((a, b) => b.covered_countries - a.covered_countries || b.total_products - a.total_products);
        break;
      case "gaps":
        result.sort((a, b) => a.covered_countries - b.covered_countries || b.prescription_count - a.prescription_count);
        break;
    }

    return result;
  }, [data, filter, search, sortKey, productTypeFilter, displayCurrency]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#05050f]">
        <Header />
        <div className="max-w-6xl mx-auto px-4 py-20">
          <div className="text-center">
            <div className="inline-block w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-gray-600 dark:text-gray-400">Loading Top 300 coverage data...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#05050f]">
        <Header />
        <div className="max-w-6xl mx-auto px-4 py-20">
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 shadow-lg shadow-black/10 dark:shadow-black/20">
            <h3 className="text-red-400 font-semibold mb-2">Error loading data</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">{error}</p>
            <p className="text-gray-500 text-xs mt-2">
              Make sure the coverage matrix is available at /data/top_300_coverage.json
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const filterButtons: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "All", count: data.substances.length },
    { key: "us", label: "🇺🇸 US Covered", count: data.summary.coverage_stats.us.covered },
    { key: "ca", label: "🇨🇦 CA Covered", count: data.summary.coverage_stats.ca.covered },
    { key: "mx", label: "🇲🇽 MX Covered", count: data.summary.coverage_stats.mx.covered },
    {
      key: "gaps",
      label: "Coverage Gaps",
      count: data.substances.length - data.summary.coverage_stats.all_three,
    },
  ];

  const sortButtons: { key: SortKey; label: string }[] = [
    { key: "rank", label: "Rank" },
    { key: "best_price", label: "Best Price" },
    { key: "coverage", label: "Most Covered" },
    { key: "gaps", label: "Least Covered" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f]">
      <Header />
      <div className="relative max-w-7xl mx-auto px-4 py-8">
        {/* Title */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Top 300 Substances Coverage Analysis</h1>
          <p className="text-gray-600 dark:text-gray-400">
            A cross-border pharmaceutical price comparison tool analyzing addressable prescription drugs across US 🇺🇸, Canadian 🇨🇦, and Mexican 🇲🇽 product markets.
          </p>
        </div>

        {/* Tab buttons */}
        <div className="flex gap-2 mb-6 bg-gray-50 dark:bg-[#0a0a14] p-1 rounded-2xl border border-gray-200 dark:border-gray-800 w-fit shadow-lg shadow-black/10 dark:shadow-black/20">
          {([["coverage", "Coverage Analysis"], ["market", "Market Cross-Section"]] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === key
                  ? "bg-violet-500 text-white"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab === "market" ? (
          <MarketCrossSectionContent />
        ) : (
          <>
        {/* Summary Stats */}
        <StatBar data={data} />

        {/* Highlights */}
        <HighlightsPanel data={data} />

        {/* Controls */}
        <div className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-4 mb-4 shadow-lg shadow-black/10 dark:shadow-black/20">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            {/* Filter buttons */}
            <div className="flex gap-1 bg-gray-50 dark:bg-[#05050f] p-1 rounded-2xl border border-gray-200 dark:border-gray-800">
              {filterButtons.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    filter === f.key
                      ? "bg-violet-500 text-white"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  {f.label} <span className="opacity-60">({f.count})</span>
                </button>
              ))}
            </div>

            {/* Sort buttons */}
            <div className="flex items-center gap-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-gray-600" />
              <div className="flex gap-1 bg-gray-50 dark:bg-[#05050f] p-1 rounded-2xl border border-gray-200 dark:border-gray-800">
                {sortButtons.map((s) => (
                  <button
                    key={s.key}
                    onClick={() => setSortKey(s.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      sortKey === s.key
                        ? "bg-violet-500/20 text-violet-300 border border-violet-500/30"
                        : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
              <input
                type="text"
                placeholder="Search substance..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-gray-50 dark:bg-[#05050f] border border-pink-500/30 rounded-lg pl-10 pr-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-600 shadow-[0_0_15px_rgba(236,72,153,0.25)] focus:border-pink-500/50 focus:outline-none"
              />
            </div>

            {/* Currency selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">Currency:</span>
              <CurrencySelector value={displayCurrency} onChange={setDisplayCurrency} />
            </div>

            {/* Product type filter (SBD/SCD — US & CA only) */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">Type:</span>
              <select
                value={productTypeFilter}
                onChange={(e) => setProductTypeFilter(e.target.value as "all" | "SCD" | "SBD")}
                className="bg-gray-50 dark:bg-[#05050f] border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-violet-500 focus:outline-none cursor-pointer"
              >
                <option value="all">All Products</option>
                <option value="SCD">Generic (SCD)</option>
                <option value="SBD">Brand (SBD)</option>
              </select>
            </div>
          </div>

          {/* Result count */}
          <div className="text-xs text-gray-500">
            Showing {filteredSubstances.length} of {data.substances.length} substances
          </div>
        </div>

        {/* Table */}
        <div className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-lg shadow-black/10 dark:shadow-black/20">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 text-xs uppercase tracking-wider">
                  <th className="px-3 py-3 text-left font-medium w-16">Rank</th>
                  <th className="px-3 py-3 text-left font-medium">Substance Name</th>
                  <th className="px-3 py-3 text-right font-medium w-28">Best Price</th>
                  <th className="px-3 py-3 text-center font-medium w-20">🇺🇸 US</th>
                  <th className="px-3 py-3 text-center font-medium w-20">🇨🇦 CA</th>
                  <th className="px-3 py-3 text-center font-medium w-20">🇲🇽 MX</th>
                  <th className="px-3 py-3 text-center font-medium w-28">Cheapest</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubstances.map((s, idx) => (
                  <>
                    <tr
                      key={s.rank}
                      onClick={() => setExpandedRow(expandedRow === s.rank ? null : s.rank)}
                      className={`border-b border-gray-200 dark:border-gray-800/50 cursor-pointer transition-colors hover:bg-violet-500/5 ${
                        expandedRow === s.rank ? "bg-violet-500/5" : ""
                      } ${idx % 2 === 0 ? "bg-gray-50 dark:bg-white/[0.01]" : ""}`}
                    >
                      <td className="px-3 py-2.5 text-gray-500 font-mono text-xs">{s.rank}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-gray-900 dark:text-white font-medium">{s.substance_name}</span>
                          {s.is_combination && (
                            <span className="text-[10px] text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-full">
                              combo
                            </span>
                          )}
                          {expandedRow === s.rank ? (
                            <ChevronUp className="w-3.5 h-3.5 text-gray-600" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-gray-600" />
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right text-gray-600 dark:text-gray-400 font-mono text-xs">
                        {fmtPrice(
                          getBestPrice(s, productTypeFilter, displayCurrency, data.summary.exchange_rates),
                          displayCurrency
                        )}
                      </td>
                      <td className={`px-3 py-2.5 text-center ${coverageBg(s.coverage.us)}`}>
                        {coverageBadge(s.coverage.us, "us")}
                      </td>
                      <td className={`px-3 py-2.5 text-center ${coverageBg(s.coverage.ca)}`}>
                        {coverageBadge(s.coverage.ca, "ca")}
                      </td>
                      <td className={`px-3 py-2.5 text-center ${coverageBg(s.coverage.mx)}`}>
                        {coverageBadge(s.coverage.mx, "mx")}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {cheapestBadge(getCheapestCountry(s, productTypeFilter, displayCurrency, data.summary.exchange_rates))}
                      </td>
                    </tr>
                    {expandedRow === s.rank && (
                      <tr key={`${s.rank}-expanded`}>
                        <td colSpan={7} className="px-3 py-3">
                          <ProductList substance={s} displayCurrency={displayCurrency} exchangeRates={data.summary.exchange_rates} productTypeFilter={productTypeFilter} />
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>

          {filteredSubstances.length === 0 && (
            <div className="py-16 text-center text-gray-500 text-sm">
              No substances match the current filter.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 text-xs text-gray-600 flex items-center justify-between flex-wrap gap-2">
          <div>
            Coverage matrix version: {data.version} · Exchange rates (as of {data.summary.exchange_rates?.as_of || "N/A"}):{" "}
            1 USD = {data.summary.exchange_rates?.USD_to_CAD || "1.37"} CAD = {data.summary.exchange_rates?.USD_to_MXN || data.summary.exchange_rate_usd_mxn} MXN
          </div>
          <div>
            <span className="text-green-400">●</span> Covered{" "}
            <span className="text-red-400 ml-2">●</span> Gap{" "}
            <span className="text-amber-400 ml-2">●</span> MX cheapest{" "}
            <span className="text-cyan-400 ml-2">●</span> US cheapest{" "}
            <span className="text-rose-400 ml-2">●</span> CA cheapest
          </div>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
