import { useEffect, useMemo, useState } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Drug {
  drug_name: string;
  tty: "SBD" | "SCD";
  atc_code: string | null;
  rxcui: number | null;
  us_price: number | null;
  ca_price: number | null;
  spread_percent: number | null;
  ca_cheaper: boolean;
  ndcs: string[];
  dins: string[];
  ingredient_name: string | null;
  us_product_name: string | null;
  ca_product_name: string | null;
  bc_price: number | null;
  ns_price: number | null;
  odb_price: number | null;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────
function median(arr: number[]): number {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// ─── Spread Histogram ─────────────────────────────────────────────────────────
function SpreadHistogram({ drugs }: { drugs: Drug[] }) {
  const [width, setWidth] = useState(600);
  const ref = useMemo(() => ({ current: null as HTMLDivElement | null }), []);

  useEffect(() => {
    if (!ref.current) return;
    const el = ref.current;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setWidth(entry.contentRect.width);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);

  const data = useMemo(() => {
    const bins = [
      { label: "<-80%", min: -Infinity, max: -80, color: "#f472b6" },
      { label: "-80 to -40%", min: -80, max: -40, color: "#f472b6" },
      { label: "-40 to 0%", min: -40, max: 0, color: "#a78bfa" },
      { label: "0 to +40%", min: 0, max: 40, color: "#22d3ee" },
      { label: "+40 to +80%", min: 40, max: 80, color: "#22d3ee" },
      { label: ">+80%", min: 80, max: Infinity, color: "#22d3ee" },
    ];
    const counts = bins.map((b) => ({
      ...b,
      count: drugs.filter((d) => {
        const s = d.spread_percent ?? 0;
        return s >= b.min && s < b.max;
      }).length,
    }));
    const max = Math.max(...counts.map((c) => c.count), 1);
    return { bins: counts, max };
  }, [drugs]);

  const h = 140;
  const pad = { t: 10, r: 10, b: 40, l: 10 };
  const chartW = Math.max(0, width - pad.l - pad.r);
  const barW = data.bins.length > 0 ? chartW / data.bins.length - 8 : 0;

  return (
    <div ref={(el) => ((ref as any).current = el)} className="w-full">
      <svg width={width} height={h}>
        {data.bins.map((b, i) => {
          const x = pad.l + i * (barW + 8) + 4;
          const bh = (b.count / data.max) * (h - pad.t - pad.b);
          const y = h - pad.b - bh;
          return (
            <g key={b.label}>
              <rect
                x={x}
                y={y}
                width={Math.max(4, barW)}
                height={bh}
                rx={4}
                fill={b.color}
                opacity={0.8}
              />
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                fontSize={10}
                fill="#fff"
              >
                {b.count}
              </text>
              <text
                x={x + barW / 2}
                y={h - 10}
                textAnchor="middle"
                fontSize={9}
                fill="#94a3b8"
              >
                {b.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ─── Drug Table ───────────────────────────────────────────────────────────────
type SortKey = "rank" | "name" | "tty" | "us" | "ca" | "spread";
type SortDir = "asc" | "desc";

interface DrugTableProps {
  drugs: Drug[];
  onSelect: (d: Drug) => void;
}

function DrugTable({ drugs, onSelect }: DrugTableProps) {
  const [search, setSearch] = useState("");
  const [ttyFilter, setTtyFilter] = useState<"SBD" | "SCD" | "all">("all");
  const [cheaperFilter, setCheaperFilter] = useState<"all" | "ca" | "us">("all");
  const [sortKey, setSortKey] = useState<SortKey>("spread");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(0);
  const rowsPerPage = 10;

  const filtered = useMemo(() => {
    return drugs.filter((d) => {
      const matchesSearch = (d.drug_name ?? "").toLowerCase().includes(search.toLowerCase());
      const matchesTty = ttyFilter === "all" || d.tty === ttyFilter;
      const matchesCheaper =
        cheaperFilter === "all" ||
        (cheaperFilter === "ca" && d.ca_cheaper) ||
        (cheaperFilter === "us" && !d.ca_cheaper);
      return matchesSearch && matchesTty && matchesCheaper;
    });
  }, [drugs, search, ttyFilter, cheaperFilter]);

  const sorted = useMemo(() => {
    const sorted = [...filtered].sort((a, b) => {
      let av: number | string = 0;
      let bv: number | string = 0;
      switch (sortKey) {
        case "name":
          av = a.drug_name;
          bv = b.drug_name;
          break;
        case "tty":
          av = a.tty;
          bv = b.tty;
          break;
        case "us":
          av = a.us_price ?? 0;
          bv = b.us_price ?? 0;
          break;
        case "ca":
          av = a.ca_price ?? 0;
          bv = b.ca_price ?? 0;
          break;
        case "spread":
          av = a.spread_percent ?? 0;
          bv = b.spread_percent ?? 0;
          break;
        default:
          av = a.spread_percent ?? 0;
          bv = b.spread_percent ?? 0;
      }
      if (typeof av === "string") {
        return sortDir === "asc"
          ? av.localeCompare(bv as string)
          : (bv as string).localeCompare(av);
      }
      return sortDir === "asc" ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });
    return sorted;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.ceil(sorted.length / rowsPerPage);
  const paginated = sorted.slice(page * rowsPerPage, (page + 1) * rowsPerPage);

  const COLUMNS: { key: SortKey; label: string }[] = [
    { key: "name", label: "Drug" },
    { key: "tty", label: "Type" },
    { key: "us", label: "US Price" },
    { key: "ca", label: "CA Price" },
    { key: "spread", label: "Spread %" },
  ];

  function handleSort(k: SortKey) {
    if (sortKey === k) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(k);
      setSortDir("desc");
    }
  }

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <input
          type="text"
          placeholder="Search drug name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[200px] px-3 py-2 rounded-xl text-sm text-white bg-white/10 border border-pink-500/30 shadow-[0_0_15px_rgba(236,72,153,0.25)] placeholder-white/40 focus:outline-none focus:border-pink-500/50"
        />

        <select
          value={ttyFilter}
          onChange={(e) => {
            setTtyFilter(e.target.value as "SBD" | "SCD" | "all");
            setPage(0);
          }}
          className="px-3 py-2 rounded-xl text-sm text-white bg-white/10 border border-white/20 focus:outline-none focus:border-cyan-400 cursor-pointer"
        >
          <option value="all">All Types</option>
          <option value="SBD">Brand (SBD)</option>
          <option value="SCD">Generic (SCD)</option>
        </select>

        <select
          value={cheaperFilter}
          onChange={(e) => {
            setCheaperFilter(e.target.value as "all" | "ca" | "us");
            setPage(0);
          }}
          className="px-3 py-2 rounded-xl text-sm text-white bg-white/10 border border-white/20 focus:outline-none focus:border-cyan-400 cursor-pointer"
        >
          <option value="all">All Countries</option>
          <option value="ca">Canada Cheaper</option>
          <option value="us">US Cheaper</option>
        </select>

        <span className="text-white/40 text-xs ml-auto">
          {filtered.length} of {drugs.length} drugs
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-white/5 border-b border-white/10">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  className="px-4 py-3 text-left font-medium text-white/50 select-none whitespace-nowrap transition-colors cursor-pointer hover:text-white/80"
                >
                  {col.label}
                  {sortKey === col.key && (
                    <span className="ml-1 text-cyan-400">
                      {sortDir === "asc" ? "↑" : "↓"}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginated.map((drug, i) => {
              const spread = drug.spread_percent ?? 0;
              const pos = spread >= 0;
              return (
                <tr
                  key={`${drug.rxcui ?? drug.drug_name}-${i}`}
                  onClick={() => onSelect(drug)}
                  className="border-b border-white/5 hover:bg-white/[0.06] cursor-pointer transition-colors group"
                >
                  <td className="px-4 py-3 text-white font-medium group-hover:text-cyan-300 transition-colors">
                    {drug.drug_name}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        drug.tty === "SBD"
                          ? "bg-pink-500/20 text-pink-300"
                          : "bg-cyan-500/20 text-cyan-300"
                      }`}
                    >
                      {drug.tty === "SBD" ? "Brand" : "Generic"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-white/80 font-mono text-xs">
                    {drug.us_price != null ? `$${drug.us_price.toFixed(4)}` : "—"}
                  </td>
                  <td className="px-4 py-3 text-white/80 font-mono text-xs">
                    {drug.ca_price != null ? `$${drug.ca_price.toFixed(4)}` : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`font-semibold ${pos ? "text-cyan-400" : "text-pink-400"}`}>
                      {pos ? "+" : ""}
                      {spread.toFixed(1)}%
                    </span>
                  </td>
                </tr>
              );
            })}
            {paginated.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-white/30 italic">
                  No drugs match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="px-4 py-1.5 rounded-lg text-sm border border-white/20 text-white/60 hover:text-white hover:border-cyan-400/50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            ← Prev
          </button>
          <span className="text-white/40 text-sm">
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page === totalPages - 1}
            className="px-4 py-1.5 rounded-lg text-sm border border-white/20 text-white/60 hover:text-white hover:border-cyan-400/50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Spread Analysis ─────────────────────────────────────────────────────────
function SpreadAnalysis({ drugs }: { drugs: Drug[] }) {
  const brands = drugs.filter((d) => d.tty === "SBD");
  const generics = drugs.filter((d) => d.tty === "SCD");

  const cards = [
    { label: "Brand Drugs", n: brands.length, med: median(brands.map((d) => d.spread_percent ?? 0)), note: "pCPA / PMPRB negotiated" },
    { label: "Generic Drugs", n: generics.length, med: median(generics.map((d) => d.spread_percent ?? 0)), note: "LCA / provincial formulary" },
    { label: "All Drugs", n: drugs.length, med: median(drugs.map((d) => d.spread_percent ?? 0)), note: "Overall dataset median" },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((c) => {
          const pos = c.med >= 0;
          return (
            <div key={c.label} className="bg-white/5 rounded-2xl p-5 border border-white/10">
              <div className="text-white/40 text-xs uppercase tracking-wider mb-2">{c.label}</div>
              <div className="text-3xl font-bold text-white mb-1">{c.n}</div>
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-white/40 text-xs">Median spread</span>
                <span className={`text-sm font-bold ${pos ? "text-cyan-400" : "text-pink-400"}`}>
                  {pos ? "+" : ""}
                  {c.med.toFixed(1)}%
                </span>
              </div>
              <div className="text-white/30 text-xs">{c.note}</div>
            </div>
          );
        })}
      </div>

      <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
        <h3 className="text-white font-semibold mb-1">Spread Distribution</h3>
        <p className="text-white/40 text-xs mb-4">
          Positive = US more expensive than Canada
        </p>
        <SpreadHistogram drugs={drugs} />
      </div>

      <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
        <h3 className="text-white font-semibold mb-5">Data Sources</h3>
        <div className="space-y-3 text-sm text-white/60 leading-relaxed">
          <p>
            <span className="text-cyan-300 font-medium">US prices</span> — NADAC (National Average Drug Acquisition Cost), published weekly by CMS.
          </p>
          <p>
            <span className="text-pink-300 font-medium">Canadian prices</span> — Provincial public drug program formulary prices (Ontario ODB / BC PharmaCare / Alberta).
          </p>
          <p>
            <span className="text-white/50 font-medium">Matching</span> — {drugs.length} drug pairs matched on ATC 5th level (same active ingredient, strength, and form).
          </p>
          <p>
            <span className="text-white/50 font-medium">Spread formula</span> — spread % = (US − CA) / CA × 100. Positive = US more expensive.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Drug Detail ──────────────────────────────────────────────────────────────
// ── Geo constants (manufacturer lookup) ───────────────────────────────────
const GEO_GRAPHQL  = 'https://testnet-api.geobrowser.io/graphql';
const NDC_TYPE_ID  = '285d054d3b524cd2bce119f2d796b259';
const DIN_TYPE_ID  = 'd3562354d6d044d298d2eac2f4db91ff';
const US_LABELER   = 'a1ddd4b931e743aa8a4bf3ae90dd89b5';
const CA_LABELER   = '6bcb4ebd7d334048be2750800b27cb14';
const NDC11_PROP   = '1d9b05ec0ad24423a71257f9ad2e5a26';

function DrugDetail({ drug }: { drug: Drug | null }) {
  const [mfrMap, setMfrMap]         = useState<Map<string, string | null>>(new Map());
  const [mfrLoading, setMfrLoading] = useState(false);

  const ndcs     = drug?.ndcs ?? [];
  const dins     = drug?.dins ?? [];
  const cacheKey = [...ndcs].sort().join(',') + '|' + [...dins].sort().join(',');

  useEffect(() => {
    if (!ndcs.length && !dins.length) { setMfrMap(new Map()); return; }
    let cancelled = false;
    setMfrLoading(true);

    const fetchMfr = async () => {
      const map = new Map<string, string | null>();
      try {
        if (ndcs.length > 0) {
          const inList = ndcs.map(c => `"${c}"`).join(', ');
          const r = await fetch(GEO_GRAPHQL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: `{ entities(filter: { typeIds: { anyEqualTo: "${NDC_TYPE_ID}" } values: { some: { propertyId: { is: "${NDC11_PROP}" } text: { in: [${inList}] } } } } first: 100) { valuesList { propertyId text } } }` }),
          });
          const { data } = await r.json();
          for (const ent of data?.entities ?? []) {
            let code: string | null = null, mfr: string | null = null;
            for (const v of ent.valuesList) {
              if (v.propertyId === NDC11_PROP) code = v.text;
              if (v.propertyId === US_LABELER)  mfr  = v.text;
            }
            if (code) map.set(code, mfr);
          }
        }
        if (dins.length > 0) {
          const inList = dins.map(c => `"${c}"`).join(', ');
          const r = await fetch(GEO_GRAPHQL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: `{ entities(filter: { typeIds: { anyEqualTo: "${DIN_TYPE_ID}" } name: { in: [${inList}] } } first: 100) { name valuesList { propertyId text } } }` }),
          });
          const { data } = await r.json();
          for (const ent of data?.entities ?? []) {
            const mfr = ent.valuesList.find((v: any) => v.propertyId === CA_LABELER)?.text ?? null;
            map.set(ent.name, mfr);
          }
        }
      } catch (e) {
        console.error('[DrugDetail mfr]', e);
      }
      if (!cancelled) { setMfrMap(map); setMfrLoading(false); }
    };

    fetchMfr();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  if (!drug) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-white/30 gap-3">
        <div className="text-5xl">🔬</div>
        <p className="text-sm">
          Select a drug from the{" "}
          <span className="text-cyan-400">Drug Table</span> tab to view details.
        </p>
      </div>
    );
  }

  const spread = drug.spread_percent ?? 0;
  const pos    = spread >= 0;
  const caRows = [
    { label: "BC PharmaCare", sublabel: "British Columbia", price: drug.bc_price },
    { label: "NS Formulary",  sublabel: "Nova Scotia",      price: drug.ns_price },
    { label: "Ontario ODB",   sublabel: "Drug Benefit",     price: drug.odb_price },
  ];
  const allPrices = [drug.us_price, drug.bc_price, drug.ns_price, drug.odb_price]
    .filter((p): p is number => p != null);
  const maxPrice = Math.max(...allPrices, 0.0001);

  return (
    <div className="space-y-6">

      {/* Header card */}
      <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
        <div className="flex flex-wrap items-start gap-4 mb-5">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold text-white leading-tight">{drug.drug_name}</h2>
            {drug.ingredient_name && (
              <p className="text-white/50 text-sm mt-0.5">
                Active ingredient: <span className="text-white/70">{drug.ingredient_name}</span>
              </p>
            )}
            <p className="text-white/40 text-sm mt-1 font-mono">
              {drug.atc_code && <span className="mr-4">{drug.atc_code}</span>}
              {drug.rxcui   && <span className="text-xs">RxCUI {drug.rxcui}</span>}
            </p>
          </div>
          <span className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-semibold border ${
            drug.tty === "SBD"
              ? "bg-pink-500/20 text-pink-300 border-pink-500/30"
              : "bg-cyan-500/20 text-cyan-300 border-cyan-500/30"
          }`}>
            {drug.tty === "SBD" ? "Brand Name" : "Generic"}
          </span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <div className="text-white/40 text-xs mb-1">Spread</div>
            <div className={`text-2xl font-bold ${pos ? "text-cyan-400" : "text-pink-400"}`}>
              {pos ? "+" : ""}{spread.toFixed(2)}%
            </div>
          </div>
          <div>
            <div className="text-white/40 text-xs mb-1">Cheaper In</div>
            <div className="text-white font-semibold">
              {drug.ca_cheaper ? "🍁 Canada" : "🇺🇸 United States"}
            </div>
          </div>
          <div>
            <div className="text-white/40 text-xs mb-1">Best CA Price</div>
            <div className="text-white font-semibold">
              {drug.ca_price != null ? `$${drug.ca_price.toFixed(4)} CAD` : "—"}
            </div>
          </div>
        </div>
      </div>

      {/* Per-unit prices */}
      <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
        <h3 className="text-white font-semibold mb-5">Per-Unit Prices — All Sources</h3>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-40 shrink-0">
              <div className="text-white/70 text-sm font-medium">🇺🇸 US NADAC</div>
              <div className="text-white/30 text-xs">Acquisition cost · USD</div>
            </div>
            <div className="flex-1 bg-white/10 rounded-full h-2.5">
              <div className="h-2.5 rounded-full bg-cyan-400 transition-all duration-700"
                style={{ width: `${drug.us_price != null ? (drug.us_price / maxPrice) * 100 : 0}%` }} />
            </div>
            <div className="text-cyan-400 font-mono text-sm w-24 text-right font-semibold">
              {drug.us_price != null ? `$${drug.us_price.toFixed(4)}` : "—"}
            </div>
          </div>
          <div className="border-t border-white/10" />
          {caRows.map(({ label, sublabel, price }) => (
            <div key={label} className="flex items-center gap-4">
              <div className="w-40 shrink-0">
                <div className="text-white/70 text-sm font-medium">🍁 {label}</div>
                <div className="text-white/30 text-xs">{sublabel} · CAD</div>
              </div>
              <div className="flex-1 bg-white/10 rounded-full h-2.5">
                <div className="h-2.5 rounded-full bg-pink-400 transition-all duration-700"
                  style={{ width: `${price != null ? (price / maxPrice) * 100 : 0}%` }} />
              </div>
              <div className="text-pink-400 font-mono text-sm w-24 text-right font-semibold">
                {price != null ? `$${price.toFixed(4)}` : <span className="text-white/25">—</span>}
              </div>
            </div>
          ))}
        </div>
        <p className="text-white/25 text-xs mt-4">
          US price in USD · Canadian prices in CAD · Bars proportional within each row.
        </p>
      </div>

      {/* NDC + DIN with inline manufacturer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white/5 rounded-2xl p-5 border border-white/10">
          <h3 className="text-white font-semibold mb-1">NDC Codes</h3>
          <p className="text-white/30 text-xs mb-3">National Drug Code · United States</p>
          {drug.us_product_name && (
            <p className="text-white/40 text-xs mb-3 italic">{drug.us_product_name}</p>
          )}
          {drug.ndcs.length > 0 ? (
            <div className="divide-y divide-white/5">
              {drug.ndcs.map(ndc => (
                <div key={ndc} className="flex items-center gap-3 py-1.5">
                  <span className="font-mono text-xs text-cyan-300 bg-cyan-400/10 border border-cyan-400/20 px-2 py-0.5 rounded-lg w-28 shrink-0 text-center">
                    {ndc}
                  </span>
                  <span className="text-white/50 text-xs truncate">
                    {mfrLoading
                      ? <span className="text-white/20 animate-pulse">loading…</span>
                      : (mfrMap.get(ndc) ?? <span className="text-white/20 italic">—</span>)
                    }
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-white/25 text-sm italic">No NDCs available</p>
          )}
        </div>

        <div className="bg-white/5 rounded-2xl p-5 border border-white/10">
          <h3 className="text-white font-semibold mb-1">DIN Codes</h3>
          <p className="text-white/30 text-xs mb-3">Drug Identification Number · Canada</p>
          {drug.ca_product_name && (
            <p className="text-white/40 text-xs mb-3 italic">{drug.ca_product_name}</p>
          )}
          {drug.dins.length > 0 ? (
            <div className="divide-y divide-white/5">
              {drug.dins.map(din => (
                <div key={din} className="flex items-center gap-3 py-1.5">
                  <span className="font-mono text-xs text-pink-300 bg-pink-400/10 border border-pink-400/20 px-2 py-0.5 rounded-lg w-24 shrink-0 text-center">
                    {din}
                  </span>
                  <span className="text-white/50 text-xs truncate">
                    {mfrLoading
                      ? <span className="text-white/20 animate-pulse">loading…</span>
                      : (mfrMap.get(din) ?? <span className="text-white/20 italic">—</span>)
                    }
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-white/25 text-sm italic">No DINs available</p>
          )}
        </div>
      </div>

      {/* Interpretation note */}
      <div className="bg-amber-500/10 rounded-2xl p-5 border border-amber-500/20">
        <h4 className="text-amber-300 font-semibold text-sm mb-2">⚠ Interpretation Note</h4>
        <p className="text-white/60 text-sm leading-relaxed">
          {drug.tty === "SBD"
            ? "Brand drug comparisons may be affected by generic availability. If a lower-cost generic exists in Canada, the provincial program often reimburses only the generic price."
            : "Generic price comparisons reflect pharmacy acquisition costs (NADAC) vs. provincial formulary prices. These closely approximate patient-level costs in public drug programs."}
        </p>
      </div>
    </div>
  );
}


export default function Methodology({ drugs: propDrugs }: { drugs?: Drug[] }) {
  const [activeTab, setActiveTab] = useState<MethodTab>("table");
  const [drugs, setDrugs] = useState<Drug[]>(propDrugs ?? []);
  const [loading, setLoading] = useState(!propDrugs);
  const [selectedDrug, setSelectedDrug] = useState<Drug | null>(null);

  useEffect(() => {
    if (propDrugs) {
      setDrugs(propDrugs);
      setLoading(false);
      return;
    }
    fetch("/data/manifest.json")
      .then((r) => r.json())
      .then((data: any) => {
        const raw = data.drugs || data;
        const mapped: Drug[] = raw.map((d: any) => ({
          drug_name:       d.name ?? "Unknown",
          tty:             d.tty ?? "SCD",
          atc_code:        d.ca?.atc ?? null,
          rxcui:           d.rxcui ? parseInt(d.rxcui) : null,
          us_price:        d.us?.nadac_price ?? null,
          ca_price:        d.ca?.best_price_cad ?? null,
          spread_percent:  d.spread_percent ?? null,
          ca_cheaper:      d.ca_cheaper ?? false,
          ndcs:            d.us?.ndcs ?? [],
          dins:            d.ca?.dins ?? [],
          ingredient_name: d.us?.ingredient_name ?? null,
          us_product_name: d.us?.product_name ?? null,
          ca_product_name: d.ca?.product_name ?? null,
          bc_price:        d.ca?.bc_price ?? null,
          ns_price:        d.ca?.ns_price ?? null,
          odb_price:       d.ca?.odb_price ?? null,
        }));
        setDrugs(mapped);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [propDrugs]);

  function handleSelectDrug(drug: Drug) {
    setSelectedDrug(drug);
    setActiveTab("detail");
  }

  const tabs: { key: MethodTab; label: string }[] = [
    { key: "table",    label: "Drug Table" },
    { key: "analysis", label: "Spread Analysis" },
    { key: "detail",   label: selectedDrug ? `Detail: ${selectedDrug.drug_name.split(" ")[0]}` : "Drug Detail" },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex items-center gap-3 text-white/50">
          <div className="w-5 h-5 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
          Loading drug data…
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-1 bg-white/5 rounded-2xl p-1 border border-white/10 w-fit">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-5 py-2 rounded-xl text-sm font-medium transition-all ${
              activeTab === t.key
                ? "bg-cyan-400/20 text-cyan-300 border border-cyan-400/30"
                : "text-white/40 hover:text-white/70"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab !== "detail" && (
        <div className="flex flex-wrap gap-5 text-sm">
          <span className="text-white/40">
            <span className="text-white/80 font-semibold">{drugs.length}</span> matched drugs
          </span>
          <span className="text-white/40">
            <span className="text-pink-300 font-semibold">{drugs.filter((d) => d.tty === "SBD").length}</span> brand
          </span>
          <span className="text-white/40">
            <span className="text-cyan-300 font-semibold">{drugs.filter((d) => d.tty === "SCD").length}</span> generic
          </span>
          <span className="text-white/40">
            <span className="text-white/70 font-semibold">{drugs.filter((d) => d.ca_cheaper).length}</span> CA cheaper
          </span>
        </div>
      )}

      {activeTab === "table"    && <DrugTable    drugs={drugs} onSelect={handleSelectDrug} />}
      {activeTab === "analysis" && <SpreadAnalysis drugs={drugs} />}
      {activeTab === "detail"   && <DrugDetail   drug={selectedDrug} />}
    </div>
  );
}
