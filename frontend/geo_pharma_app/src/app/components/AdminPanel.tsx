import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Header } from "./Header";
import { useAdminSession } from "./ProtectedAdmin";
import { AlertCircle, RefreshCw, Database, Flag, GitBranch, ListChecks, LogOut } from "lucide-react";

// ════════════════════════════════════════════════════════════════════════════
// TypeScript Interfaces — mirror /data/completeness_stats.json shape
// ════════════════════════════════════════════════════════════════════════════

interface CrossCountrySummary {
  us_entities: number;
  us_ndcs: number;
  canada_rows: number;
  mexico_records: number;
  rxcui_bridges_us_ca: number;
  rxcui_bridges_mx_us: number;
  high_confidence_mx_pct: number;
}

interface USAEntityCounts {
  ingredient_IN: number;
  clinical_drug_SCD: number;
  branded_drug_SBD: number;
  packaged_clinical_PIN: number;
  manufactured_item_MIN: number;
  brand_name_BN: number;
  dose_form_DF: number;
  total_entities: number;
}

interface USAProductIndex {
  declared_total_products: number;
  products_with_ndc: number;
  products_with_set_id: number;
  products_with_din: number;
  products_with_either: number;
  scd_count: number;
  sbd_count: number;
  unlinked_products: number;
}

interface USACrossRefs {
  canadian_products: number;
  us_rxcui_to_canadian_mappings: number;
  canadian_dins: number;
  ingredient_blacklist: number;
}

interface USAStats {
  source_file: string;
  source_size_mb: number;
  entities: USAEntityCounts;
  ndc_records: number;
  unique_ndcs: number;
  unique_set_ids: number;
  product_index: USAProductIndex;
  cross_refs: USACrossRefs;
  orphan_ingredients: number;
}

interface CanadaCoverage {
  din_pct: number;
  matching_key_pct: number;
  atc_pct: number;
  atc_missing_rows: number;
  biosimilar_count: number;
  biosimilar_pct: number;
  has_price_data: boolean;
}

interface CanadaStats {
  source_file: string;
  source_size_mb: number;
  total_rows: number;
  columns: number;
  coverage: CanadaCoverage;
  type_breakdown: Record<string, number>;
  notes: string[];
}

interface MexicoSource {
  name: "SEMAR" | "INPRFM" | "ISSSTE" | "PROFECO";
  file: string;
  records: number;
  size: string;
  has_prices: boolean;
  date_range: string;
}

interface MexicoSourceMatch {
  source: "SEMAR" | "INPRFM" | "PROFECO";
  total_records: number;
  matched: number;
  match_rate_pct: number;
  high_conf: number;
  medium: number;
  low: number;
}

interface MexicoRxCUIMatching {
  total_matches: number;
  high_confidence: number;
  medium_confidence: number;
  low_confidence: number;
  high_confidence_pct: number;
  scd_matched: number;
  sbd_matched: number;
  by_source: MexicoSourceMatch[];
}

interface MexicoIngredientCache {
  unique_ingredients_queried: number;
  ingredients_with_scd: number;
  ingredients_with_sbd: number;
  total_scds_cached: number;
  total_sbds_cached: number;
  spanish_english_map_entries: number;
}

interface MexicoStats {
  total_records: number;
  total_size_gb: number;
  sources: MexicoSource[];
  rxcui_matching: MexicoRxCUIMatching;
  ingredient_cache: MexicoIngredientCache;
}

interface BridgeStats {
  mappings: number;
  source_total: number;
  target_total: number;
  coverage_pct: number;
  unmapped: number;
}

interface CrossCountryStats {
  us_to_canada: BridgeStats;
  mexico_to_us: BridgeStats;
  mexico_to_canada: {
    direct_linkage: boolean;
    hops_required: number;
  };
}

interface Gap {
  id: number;
  severity: "critical" | "high" | "medium" | "low";
  region: "USA" | "Canada" | "Mexico" | "Cross-source";
  text: string;
}

interface CompletenessStats {
  generated_at: string;
  source_brief: string;
  summary: CrossCountrySummary;
  usa: USAStats;
  canada: CanadaStats;
  mexico: MexicoStats;
  cross_country: CrossCountryStats;
  gaps: Gap[];
}

type TabKey = "usa" | "canada" | "mexico" | "cross";

// ════════════════════════════════════════════════════════════════════════════
// Helpers
// ════════════════════════════════════════════════════════════════════════════

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return n.toLocaleString("en-US");
  return n.toString();
}

const TABS: { key: TabKey; label: string; flag: string; color: string }[] = [
  { key: "usa", label: "USA", flag: "🇺🇸", color: "text-cyan-400" },
  { key: "canada", label: "Canada", flag: "🇨🇦", color: "text-rose-400" },
  { key: "mexico", label: "Mexico", flag: "🇲🇽", color: "text-amber-400" },
  { key: "cross", label: "Cross-Country", flag: "🌍", color: "text-green-400" },
];

const SEVERITY_STYLES: Record<Gap["severity"], string> = {
  critical: "bg-red-500/15 text-red-400",
  high: "bg-orange-500/15 text-orange-400",
  medium: "bg-yellow-500/15 text-yellow-400",
  low: "bg-gray-500/15 text-gray-400",
};

const REGION_STYLES: Record<Gap["region"], string> = {
  USA: "text-cyan-400",
  Canada: "text-rose-400",
  Mexico: "text-amber-400",
  "Cross-source": "text-green-400",
};

// Standard card class (mirrors designTokens.standardCard)
const CARD = "bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-lg shadow-black/10 dark:shadow-black/20";
const CARD_WIDE = "bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-lg shadow-black/10 dark:shadow-black/20";

// ════════════════════════════════════════════════════════════════════════════
// StatCard — single stat cell
// ════════════════════════════════════════════════════════════════════════════

interface StatCardProps {
  flag?: string;
  label: string;
  value: React.ReactNode;
  sublabel?: string;
  color?: string; // text color class for the big value
  bar?: { pct: number; bg: string }; // optional progress bar
  alert?: boolean; // red-tinted card for gaps
  wide?: boolean; // span 2 grid cells on lg+
}

function StatCard({ flag, label, value, sublabel, color = "text-white", bar, alert, wide }: StatCardProps) {
  const alertCls = alert ? " border-red-500/40 dark:border-red-500/30 bg-red-50/40 dark:bg-red-950/20" : "";
  return (
    <div className={`${wide ? "lg:col-span-2 " : ""}${CARD}${alertCls}`}>
      <div className="flex items-center gap-2 mb-2">
        {flag && <span className="text-lg leading-none">{flag}</span>}
        <span className="text-xs text-gray-500 uppercase tracking-wider">{label}</span>
      </div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      {sublabel && <div className="text-xs text-gray-500 mt-1">{sublabel}</div>}
      {bar && (
        <div className="mt-2 h-1.5 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
          <div className={`h-full ${bar.bg} rounded-full transition-all`} style={{ width: `${bar.pct}%` }} />
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// StatCardGrid — responsive grid of StatCards
// ════════════════════════════════════════════════════════════════════════════

function StatCardGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">{children}</div>;
}

// ════════════════════════════════════════════════════════════════════════════
// Loading skeleton
// ════════════════════════════════════════════════════════════════════════════

function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className={CARD}>
          <div className="flex items-center gap-2 mb-2">
            <div className="h-4 w-4 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
            <div className="h-3 w-24 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
          </div>
          <div className="h-7 w-20 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
          <div className="h-3 w-32 bg-gray-200 dark:bg-gray-800 rounded animate-pulse mt-2" />
        </div>
      ))}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// Error card with retry
// ════════════════════════════════════════════════════════════════════════════

function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className={`${CARD_WIDE} max-w-lg mx-auto text-center`}>
      <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-3" />
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Failed to load stats</h3>
      <p className="text-sm text-gray-500 mb-4 font-mono break-all">{message}</p>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-white hover:bg-gray-200 dark:hover:bg-white/20 transition-colors"
      >
        <RefreshCw className="w-4 h-4" />
        Retry
      </button>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// SummaryBand — 4 always-visible headline cards
// ════════════════════════════════════════════════════════════════════════════

function SummaryBand({ summary }: { summary: CrossCountrySummary }) {
  const stats = [
    { label: "US Entities", value: fmt(summary.us_entities), sub: "across 7 types", flag: "🇺🇸", color: "text-cyan-400" },
    { label: "US NDCs", value: fmt(summary.us_ndcs), sub: "unique NDC records", flag: "🇺🇸", color: "text-cyan-400" },
    { label: "Canada Rows", value: fmt(summary.canada_rows), sub: "DIN-tagged products", flag: "🇨🇦", color: "text-rose-400" },
    { label: "Mexico Records", value: fmt(summary.mexico_records), sub: "across 4 sources", flag: "🇲🇽", color: "text-amber-400" },
    { label: "US↔CA Bridges", value: fmt(summary.rxcui_bridges_us_ca), sub: "rxcui mappings", flag: "🔗", color: "text-green-400" },
    { label: "MX→US Bridges", value: fmt(summary.rxcui_bridges_mx_us), sub: "rxcui matches", flag: "🔗", color: "text-green-400" },
    { label: "MX High-Conf", value: `${summary.high_confidence_mx_pct.toFixed(1)}%`, sub: "of rxcui matches", flag: "✅", color: "text-green-400" },
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4 mb-6">
      {stats.map((s) => (
        <div key={s.label} className={CARD}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg leading-none">{s.flag}</span>
            <span className="text-xs text-gray-500 uppercase tracking-wider">{s.label}</span>
          </div>
          <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
          <div className="text-xs text-gray-500 mt-1">{s.sub}</div>
        </div>
      ))}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// CountryTabBar
// ════════════════════════════════════════════════════════════════════════════

function CountryTabBar({ active, onChange }: { active: TabKey; onChange: (t: TabKey) => void }) {
  return (
    <div className="flex flex-wrap gap-2 mb-6">
      {TABS.map((t) => {
        const isActive = active === t.key;
        return (
          <button
            key={t.key}
            onClick={() => onChange(t.key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              isActive
                ? "bg-gray-100 dark:bg-white/10 text-white"
                : "text-gray-500 hover:text-white hover:bg-gray-100/50 dark:hover:bg-white/5"
            }`}
          >
            <span className="mr-1.5">{t.flag}</span>
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// USATab
// ════════════════════════════════════════════════════════════════════════════

function USATab({ data }: { data: USAStats }) {
  const e = data.entities;
  const pi = data.product_index;
  const xr = data.cross_refs;
  const ndcPct = pi.declared_total_products > 0 ? (pi.products_with_ndc / pi.declared_total_products) * 100 : 0;
  const orphanPct = e.ingredient_IN > 0 ? ((e.ingredient_IN - data.orphan_ingredients) / e.ingredient_IN) * 100 : 100;
  const entityRows = [
    { code: "IN", count: e.ingredient_IN, color: "text-cyan-400" },
    { code: "SCD", count: e.clinical_drug_SCD, color: "text-cyan-400" },
    { code: "SBD", count: e.branded_drug_SBD, color: "text-cyan-400" },
    { code: "PIN", count: e.packaged_clinical_PIN, color: "text-cyan-400" },
    { code: "MIN", count: e.manufactured_item_MIN, color: "text-cyan-400" },
    { code: "BN", count: e.brand_name_BN, color: "text-cyan-400" },
    { code: "DF", count: e.dose_form_DF, color: "text-cyan-400" },
  ];
  return (
    <StatCardGrid>
      <StatCard flag="🇺🇸" label="Total Entities" value={fmt(e.total_entities)} sublabel="IN+SCD+SBD+PIN+MIN+BN+DF" color="text-cyan-400" />
      <StatCard flag="💊" label="NDC Records" value={fmt(data.ndc_records)} sublabel={`${fmt(data.unique_ndcs)} unique NDCs`} color="text-cyan-400" />
      <StatCard flag="📋" label="Unique SetIds" value={fmt(data.unique_set_ids)} sublabel="SPL label submissions" color="text-cyan-400" />
      <StatCard flag="🔗" label="Products w/ NDC" value={fmt(pi.products_with_ndc)} sublabel={`of ${fmt(pi.declared_total_products)} declared`} color="text-cyan-400" bar={{ pct: ndcPct, bg: "bg-cyan-500" }} />
      <StatCard flag="⚠️" label="Unlinked Products" value={fmt(pi.unlinked_products)} sublabel="Gap #1 — no NDC/SetId" color="text-red-400" alert />
      <StatCard flag="🔢" label="SCD / SBD Split" value={`${fmt(pi.scd_count)} / ${fmt(pi.sbd_count)}`} sublabel={`${(pi.scd_count / (pi.scd_count + pi.sbd_count) * 100).toFixed(1)}% / ${(pi.sbd_count / (pi.scd_count + pi.sbd_count) * 100).toFixed(1)}%`} color="text-cyan-400" />
      <StatCard flag="🇨🇦" label="Canadian Products" value={fmt(xr.canadian_products)} sublabel="in product index cross-ref" color="text-cyan-400" />
      <StatCard flag="🔗" label="US→CA Mappings" value={fmt(xr.us_rxcui_to_canadian_mappings)} sublabel="rxcui bridges" color="text-cyan-400" />
      <StatCard flag="✅" label="canadianDins" value={fmt(xr.canadian_dins)} sublabel="DINs from canadian_enriched.csv" color="text-green-400" />
      <StatCard flag="✅" label="Orphan Ingredients" value={fmt(data.orphan_ingredients)} sublabel="all IN have ≥1 connection" color="text-green-400" bar={{ pct: orphanPct, bg: "bg-green-500" }} />
      <StatCard flag="📁" label="Source File" value={`${data.source_size_mb.toFixed(1)} MB`} sublabel={data.source_file} color="text-cyan-400" />
      <div className={`${CARD} lg:col-span-2`}>
        <div className="flex items-center gap-2 mb-3">
          <Database className="w-4 h-4 text-cyan-400" />
          <span className="text-xs text-gray-500 uppercase tracking-wider">Entity Breakdown</span>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2">
          {entityRows.map((r) => (
            <div key={r.code} className="flex items-center justify-between text-sm">
              <span className="text-gray-700 dark:text-gray-300 font-mono">{r.code}</span>
              <span className={`font-bold ${r.color}`}>{fmt(r.count)}</span>
            </div>
          ))}
        </div>
      </div>
    </StatCardGrid>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// CanadaTab
// ════════════════════════════════════════════════════════════════════════════

function CanadaTab({ data }: { data: CanadaStats }) {
  const c = data.coverage;
  const types = Object.entries(data.type_breakdown);
  return (
    <StatCardGrid>
      <StatCard flag="🇨🇦" label="Total Rows" value={fmt(data.total_rows)} sublabel={data.source_file} color="text-rose-400" />
      <StatCard flag="🏷️" label="DIN Coverage" value={`${c.din_pct.toFixed(1)}%`} sublabel={`${fmt(data.total_rows)} / ${fmt(data.total_rows)}`} color="text-rose-400" bar={{ pct: c.din_pct, bg: "bg-rose-500" }} />
      <StatCard flag="🧬" label="ATC Coverage" value={`${c.atc_pct.toFixed(1)}%`} sublabel={`${c.atc_missing_rows} rows missing`} color="text-rose-400" bar={{ pct: c.atc_pct, bg: "bg-rose-500" }} />
      <StatCard flag="🔑" label="matching_key" value={`${c.matching_key_pct.toFixed(1)}%`} sublabel="all rows keyed" color="text-rose-400" bar={{ pct: c.matching_key_pct, bg: "bg-rose-500" }} />
      <StatCard flag="💉" label="Biosimilars" value={fmt(c.biosimilar_count)} sublabel={`${c.biosimilar_pct.toFixed(1)}% of rows`} color="text-rose-400" bar={{ pct: c.biosimilar_pct, bg: "bg-rose-500" }} />
      <StatCard flag="⚠️" label="Price Data" value="❌ No" sublabel="Gap #9 — metadata only" color="text-red-400" alert />
      <StatCard flag="📊" label="Columns" value={data.columns.toString()} sublabel="bilingual EN/FR fields" color="text-rose-400" />
      <StatCard flag="📁" label="Source Size" value={`${data.source_size_mb.toFixed(2)} MB`} sublabel="CSV" color="text-rose-400" />
      <div className={`${CARD} lg:col-span-2`}>
        <div className="flex items-center gap-2 mb-3">
          <Database className="w-4 h-4 text-rose-400" />
          <span className="text-xs text-gray-500 uppercase tracking-wider">Type Breakdown</span>
        </div>
        <div className="space-y-2">
          {types.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-6 gap-y-2">
              {types.map(([code, count]) => (
                <div key={code} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700 dark:text-gray-300 font-mono">{code}</span>
                  <span className="font-bold text-rose-400">{fmt(count)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-500">TBD — cSBD/cPIN counts unknown</p>
          )}
        </div>
      </div>
    </StatCardGrid>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// MexicoTab
// ════════════════════════════════════════════════════════════════════════════

function MexicoTab({ data }: { data: MexicoStats }) {
  const r = data.rxcui_matching;
  const ic = data.ingredient_cache;
  const scdPctOfMatches = r.total_matches > 0 ? (r.scd_matched / r.total_matches) * 100 : 0;
  const ingScdPct = ic.unique_ingredients_queried > 0 ? (ic.ingredients_with_scd / ic.unique_ingredients_queried) * 100 : 0;
  const profecoMatch = r.by_source.find((s) => s.source === "PROFECO");
  const profecoHighConf = profecoMatch ? profecoMatch.high_conf : 0;
  // Price basis label per source (explanatory — not in JSON)
  // PROFECO = retail consumer prices, quoted per package (e.g. "Caja con 10 Tabletas").
  // SEMAR/INPRFM = institutional procurement prices, quoted per unit (the unit_price field).
  // ISSSTE = catalog only, no pricing.
  const priceBasis: Record<string, string> = {
    PROFECO: "Retail / per-package",
    SEMAR: "Institutional / per-unit",
    INPRFM: "Institutional / per-unit",
    ISSSTE: "N/A (catalog only)",
  };
  return (
    <div className="space-y-6">
      {/* Headline cards */}
      <StatCardGrid>
        <StatCard flag="🇲🇽" label="Total Records" value={fmt(data.total_records)} sublabel="4 sources (SEMAR, INPRFM, ISSSTE, PROFECO)" color="text-amber-400" />
        <StatCard flag="💾" label="Total Size" value={`${data.total_size_gb.toFixed(2)} GB`} sublabel="PROFECO dominates (6.05 GB)" color="text-amber-400" />
        <StatCard flag="🔗" label="RxCUI Matches" value={fmt(r.total_matches)} sublabel={`${r.high_confidence_pct.toFixed(1)}% high confidence`} color="text-amber-400" />
        <StatCard flag="⚠️" label="SBD Matched" value={fmt(r.sbd_matched)} sublabel="Gap #13 — see explanation below" color="text-red-400" alert />
      </StatCardGrid>

      {/* Source table with price basis column */}
      <div className={CARD_WIDE}>
        <div className="flex items-center gap-2 mb-3">
          <Database className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wider">Source Files</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-gray-500 border-b border-gray-200 dark:border-gray-800">
                <th className="py-2 pr-4 font-medium">Source</th>
                <th className="py-2 pr-4 font-medium">Records</th>
                <th className="py-2 pr-4 font-medium">Size</th>
                <th className="py-2 pr-4 font-medium">Prices</th>
                <th className="py-2 pr-4 font-medium">Price Basis</th>
                <th className="py-2 font-medium">Date Range</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {data.sources.map((s) => (
                <tr key={s.name} className="hover:bg-gray-100/50 dark:hover:bg-white/5 transition-colors">
                  <td className="py-2.5 pr-4 font-medium text-amber-400">{s.name}</td>
                  <td className="py-2.5 pr-4 text-gray-700 dark:text-gray-300 font-mono">{fmt(s.records)}</td>
                  <td className="py-2.5 pr-4 text-gray-700 dark:text-gray-300 font-mono">{s.size}</td>
                  <td className="py-2.5 pr-4">
                    {s.has_prices ? (
                      <span className="text-green-400 text-xs">Yes</span>
                    ) : (
                      <span className="text-red-400 text-xs">No (Gap #10)</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-gray-500">{priceBasis[s.name] ?? "—"}</td>
                  <td className="py-2.5 text-gray-500 text-xs">{s.date_range}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Price basis explanation */}
      <div className={CARD_WIDE}>
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wider">Price Basis Note</h3>
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
          <strong className="text-amber-400">PROFECO</strong> reports retail/consumer prices quoted <span className="text-red-400 font-medium">per package</span> (e.g. &ldquo;Caja con 10 Tabletas&rdquo;) — the price is for the whole box, not a single unit.
          {" "}<strong className="text-amber-400">SEMAR</strong> and <strong className="text-amber-400">INPRFM</strong> report institutional procurement prices quoted <span className="text-green-400 font-medium">per unit</span> (the <code className="text-amber-400">unit_price</code> field) — these are directly comparable to US NADAC per-unit prices.
          {" "}<strong className="text-amber-400">ISSSTE</strong> is a catalog with no pricing data at all.
          {" "}Cross-country comparisons against US NADAC (per-unit) are valid for SEMAR/INPRFM but <span className="text-red-400 font-medium">systematically inflated for PROFECO</span> until package sizes are parsed and divided out.
        </p>
      </div>

      {/* RxCUI matching cards (data-driven) */}
      <StatCardGrid>
        <StatCard label="High Confidence" value={fmt(r.high_confidence)} sublabel={`${r.high_confidence_pct.toFixed(1)}% of matches`} color="text-amber-400" bar={{ pct: r.high_confidence_pct, bg: "bg-amber-500" }} />
        <StatCard label="Medium Confidence" value={fmt(r.medium_confidence)} sublabel={`${(r.medium_confidence / r.total_matches * 100).toFixed(1)}%`} color="text-amber-400" bar={{ pct: r.medium_confidence / r.total_matches * 100, bg: "bg-amber-500" }} />
        <StatCard label="Low Confidence" value={fmt(r.low_confidence)} sublabel={`${(r.low_confidence / r.total_matches * 100).toFixed(1)}%`} color="text-amber-400" bar={{ pct: r.low_confidence / r.total_matches * 100, bg: "bg-amber-500" }} />
        <StatCard label="SCD Matched" value={fmt(r.scd_matched)} sublabel={`vs ${fmt(r.sbd_matched)} SBD`} color="text-amber-400" bar={{ pct: scdPctOfMatches, bg: "bg-amber-500" }} />
        <StatCard label="Ingredients w/ SCD" value={fmt(ic.ingredients_with_scd)} sublabel={`of ${fmt(ic.unique_ingredients_queried)} queried (${ingScdPct.toFixed(1)}%)`} color="text-amber-400" bar={{ pct: ingScdPct, bg: "bg-amber-500" }} />
        <StatCard label="ES→EN Map Entries" value={fmt(ic.spanish_english_map_entries)} sublabel={`for ${fmt(ic.unique_ingredients_queried)} ingredients`} color="text-amber-400" />
        <StatCard label="PROFECO High-Conf" value={fmt(profecoHighConf)} sublabel="Gap #12 — weakest source" color="text-red-400" alert />
        <StatCard label="ISSSTE Prices" value="❌ No" sublabel="Gap #10 — catalog only" color="text-red-400" alert />
      </StatCardGrid>

      {/* SCD vs SBD match breakdown with explanation */}
      <div className={CARD_WIDE}>
        <div className="flex items-center gap-2 mb-3">
          <AlertCircle className="w-4 h-4 text-red-400" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wider">SCD vs SBD Match Breakdown</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="rounded-lg bg-gray-100 dark:bg-white/5 p-3">
            <div className="text-2xl font-bold text-amber-400">{fmt(r.scd_matched)}</div>
            <div className="text-xs text-gray-500 mt-1">SCD matched (generic / clinical drugs)</div>
          </div>
          <div className="rounded-lg bg-gray-100 dark:bg-white/5 p-3">
            <div className="text-2xl font-bold text-red-400">{fmt(r.sbd_matched)}</div>
            <div className="text-xs text-gray-500 mt-1">SBD matched (branded drugs)</div>
          </div>
          <div className="rounded-lg bg-gray-100 dark:bg-white/5 p-3">
            <div className="text-2xl font-bold text-amber-400">{fmt(ic.total_scds_cached)}</div>
            <div className="text-xs text-gray-500 mt-1">SCDs cached (vs {fmt(ic.total_sbds_cached)} SBDs cached)</div>
          </div>
        </div>
        <div className="space-y-2 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
          <p>
            <strong className="text-amber-400">Why SBD matching is near-zero:</strong>{" "}
            Mexican sources (SEMAR, INPRFM, ISSSTE, PROFECO) contain only generic names — no brand names at all.
            SBDs in the Geo API are named by brand (e.g. &ldquo;Lipitor 20 MG Oral Tablet&rdquo;), but the SBD query searches by ingredient-name prefix, which does not match brand-name SBD entities.
            Mexican brands do not match US brands, so SBD matching is structurally impossible for almost all records.
          </p>
          <p>
            <strong className="text-amber-400">The single SBD match:</strong>{" "}
            PROFECO record &ldquo;Silka Medic&rdquo; (salicylic acid) → SBD &ldquo;salicylic acid [DHS Salicylic Acid] 3 %&rdquo; — this worked only because the SBD name happens to start with the ingredient name.
          </p>
          <p>
            <strong className="text-amber-400">Workaround:</strong>{" "}
            The manifest builder maps SBD drugs to their SCD equivalent&rsquo;s Mexican prices via <code className="text-amber-400">mx_match_type: &quot;sbd_to_generic_scd&quot;</code> (31 drugs matched this way).
          </p>
        </div>
      </div>

      {/* Per-source match breakdown table */}
      <div className={CARD_WIDE}>
        <div className="flex items-center gap-2 mb-3">
          <GitBranch className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wider">Per-Source Match Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-gray-500 border-b border-gray-200 dark:border-gray-800">
                <th className="py-2 pr-4 font-medium">Source</th>
                <th className="py-2 pr-4 font-medium">Total Records</th>
                <th className="py-2 pr-4 font-medium">Matched</th>
                <th className="py-2 pr-4 font-medium">Match Rate</th>
                <th className="py-2 pr-4 font-medium">High Conf</th>
                <th className="py-2 pr-4 font-medium">Medium</th>
                <th className="py-2 font-medium">Low</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {r.by_source.map((s) => (
                <tr key={s.source} className="hover:bg-gray-100/50 dark:hover:bg-white/5 transition-colors">
                  <td className="py-2.5 pr-4 font-medium text-amber-400">{s.source}</td>
                  <td className="py-2.5 pr-4 text-gray-700 dark:text-gray-300 font-mono">{fmt(s.total_records)}</td>
                  <td className="py-2.5 pr-4 text-gray-700 dark:text-gray-300 font-mono">{fmt(s.matched)}</td>
                  <td className="py-2.5 pr-4 text-gray-700 dark:text-gray-300 font-mono">{s.match_rate_pct.toFixed(1)}%</td>
                  <td className={`py-2.5 pr-4 font-mono ${s.high_conf === 0 ? "text-red-400" : "text-green-400"}`}>{fmt(s.high_conf)}</td>
                  <td className="py-2.5 pr-4 text-gray-700 dark:text-gray-300 font-mono">{fmt(s.medium)}</td>
                  <td className="py-2.5 text-gray-700 dark:text-gray-300 font-mono">{fmt(s.low)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// CrossCountryTab — bridge cards + gap list
// ════════════════════════════════════════════════════════════════════════════

function CrossCountryTab({ data, gaps }: { data: CrossCountryStats; gaps: Gap[] }) {
  const usCa = data.us_to_canada;
  const mxUs = data.mexico_to_us;
  const mxCa = data.mexico_to_canada;
  const regions: Gap["region"][] = ["USA", "Canada", "Mexico", "Cross-source"];
  const regionGaps = (region: Gap["region"]) => gaps.filter((g) => g.region === region);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-3">
          <GitBranch className="w-4 h-4 text-green-400" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wider">Bridge Statistics</h3>
        </div>
        <StatCardGrid>
          <StatCard flag="🇺🇸🇨🇦" label="US→CA rxcui" value={fmt(usCa.mappings)} sublabel={`${usCa.coverage_pct.toFixed(1)}% of ${fmt(usCa.source_total)} US IN · ${(usCa.mappings / usCa.target_total * 100).toFixed(1)}% of ${fmt(usCa.target_total)} CA`} color="text-green-400" bar={{ pct: usCa.coverage_pct, bg: "bg-green-500" }} />
          <StatCard flag="🇲🇽🇺🇸" label="MX→US rxcui" value={fmt(mxUs.mappings)} sublabel={`${fmt(mxUs.source_total)} ingredients queried`} color="text-green-400" bar={{ pct: mxUs.coverage_pct, bg: "bg-green-500" }} />
          <StatCard flag="⚠️" label="MX→CA Direct" value={mxCa.direct_linkage ? "Yes" : "❌ None"} sublabel={`Gap #19 — ${mxCa.hops_required}-hop via US rxcui`} color={mxCa.direct_linkage ? "text-green-400" : "text-red-400"} alert={!mxCa.direct_linkage} />
          <StatCard flag="✅" label="MX High-Conf" value="60.0%" sublabel="1,888 / 3,147 matches" color="text-green-400" bar={{ pct: 60, bg: "bg-green-500" }} />
        </StatCardGrid>
      </div>

      <div className={CARD_WIDE}>
        <div className="flex items-center gap-2 mb-4">
          <ListChecks className="w-4 h-4 text-green-400" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wider">Data Completeness Gaps ({gaps.length})</h3>
        </div>
        <div className="space-y-6">
          {regions.map((region) => {
            const items = regionGaps(region);
            if (items.length === 0) return null;
            return (
              <div key={region}>
                <h4 className={`text-xs font-semibold uppercase tracking-wider mb-2 sticky top-0 bg-gray-50/90 dark:bg-[#0a0a14]/90 backdrop-blur py-1 ${REGION_STYLES[region]}`}>
                  {region} ({items.length})
                </h4>
                <div className="space-y-2">
                  {items.map((g) => (
                    <GapRow key={g.id} gap={g} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function GapRow({ gap }: { gap: Gap }) {
  return (
    <div className="flex items-start gap-3 py-2 px-3 rounded-lg hover:bg-gray-100/50 dark:hover:bg-white/5 transition-colors">
      <span className="text-xs text-gray-500 font-mono shrink-0 mt-0.5">#{gap.id}</span>
      <span className={`rounded-full text-xs font-medium px-2 py-0.5 shrink-0 ${SEVERITY_STYLES[gap.severity]}`}>
        {gap.severity}
      </span>
      <span className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">{gap.text}</span>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// AdminPanel — top-level route element
// ════════════════════════════════════════════════════════════════════════════

export default function AdminPanel() {
  const [stats, setStats] = useState<CompletenessStats | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("usa");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const { logout } = useAdminSession();

  useEffect(() => {
    let cancelled = false;
    setStats(null);
    setLoadError(null);
    fetch("/api/admin/stats", { credentials: "include" })
      .then((r) => {
        if (r.status === 401) {
          // Session expired or invalid — the protected route wrapper should
          // normally prevent this, but defense-in-depth: force re-login.
          window.location.href = "/admin/login";
          throw new Error("Session expired");
        }
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<CompletenessStats>;
      })
      .then((d) => {
        if (!cancelled) setStats(d);
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = () => setReloadKey((k) => k + 1);

  return (
    <div className="min-h-screen bg-white dark:bg-[#05050f]">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Admin header */}
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white">Admin Panel</h1>
            <p className="text-sm text-gray-500 mt-1">
              Data-completeness statistics across USA, Canada, and Mexico pipelines.
              {stats && (
                <span className="ml-2 font-mono text-xs">Last updated: {stats.generated_at}</span>
              )}
            </p>
          </div>
          <button
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-white border border-gray-200 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>

        {/* Body */}
        {loadError ? (
          <ErrorCard message={loadError} onRetry={retry} />
        ) : !stats ? (
          <LoadingSkeleton />
        ) : (
          <>
            <SummaryBand summary={stats.summary} />
            <CountryTabBar active={activeTab} onChange={setActiveTab} />
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === "usa" && <USATab data={stats.usa} />}
                {activeTab === "canada" && <CanadaTab data={stats.canada} />}
                {activeTab === "mexico" && <MexicoTab data={stats.mexico} />}
                {activeTab === "cross" && <CrossCountryTab data={stats.cross_country} gaps={stats.gaps} />}
              </motion.div>
            </AnimatePresence>

            {/* Footer */}
            <div className="mt-10 pt-6 border-t border-gray-200 dark:border-gray-800 text-xs text-gray-500">
              <Flag className="inline w-3 h-3 mr-1" />
              Read-only dashboard · Source: <span className="font-mono">{stats.source_brief}</span>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
