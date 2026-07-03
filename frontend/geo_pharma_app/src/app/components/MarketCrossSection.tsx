import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Header } from "./Header";
import { ChevronLeft } from "lucide-react";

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
  cheapest_country: "US" | "CA" | "MX";
  ndcs: string[];
  dins: string[];
  ingredient_name: string | null;
  us_product_name: string | null;
  ca_product_name: string | null;
  bc_price: number | null;
  ns_price: number | null;
  odb_price: number | null;
  // Mexican prices (all in USD)
  mx_profeco_price: number | null;
  mx_semar_price: number | null;
  mx_inprfm_price: number | null;
  mx_cheapest_source: "PROFECO" | "SEMAR" | "INPRFM" | null;
  mx_cheapest_price: number | null;
  mx_match_type: "direct" | "sbd_to_generic_scd" | null;
}

// Color helpers for 3-country comparison
function countryColor(d: Drug): string {
  if (d.cheapest_country === "MX") return "#f59e0b"; // amber/orange
  if (d.cheapest_country === "CA") return "#f43f5e"; // rose (CA cheaper)
  return "#22d3ee"; // cyan (US cheaper)
}

function countryLabel(d: Drug): string {
  if (d.cheapest_country === "MX") return "MX cheaper";
  if (d.cheapest_country === "CA") return "CA cheaper";
  return "US cheaper";
}

function countryTextColor(d: Drug): string {
  if (d.cheapest_country === "MX") return "text-amber-400";
  if (d.cheapest_country === "CA") return "text-rose-400";
  return "text-cyan-400";
}

function countryBgColor(d: Drug): string {
  if (d.cheapest_country === "MX") return "bg-amber-500/10 border-amber-500/30";
  if (d.cheapest_country === "CA") return "bg-rose-500/10 border-rose-500/30";
  return "bg-cyan-500/10 border-cyan-500/30";
}

interface DrugTableProps {
  drugs: Drug[];
  onSelect: (d: Drug) => void;
}

// ─── SpreadChart ──────────────────────────────────────────────────────────────
function SpreadChart({ drugs, onSelect }: DrugTableProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip]       = useState<{ drug: Drug; x: number; y: number } | null>(null);
  const [typeFilter, setTypeFilter] = useState<"ALL" | "SBD" | "SCD">("ALL");

  const W = 860, H = 420;
  const ML = 65, MR = 30, MT = 24, MB = 58;
  const IW = W - ML - MR;
  const IH = H - MT - MB;

  const valid = drugs.filter(
    (d) => d.spread_percent !== null && d.us_price !== null && d.us_price > 0
  );

  const displayed = typeFilter === "ALL"
    ? valid
    : valid.filter((d) => d.tty === typeFilter);

  const negMin = Math.min(...valid.map((d) => d.spread_percent!), -1);
  const posMax = Math.max(...valid.map((d) => d.spread_percent!), 1);
  const priceMin = Math.min(...valid.map((d) => d.us_price!));
  const priceMax = Math.max(...valid.map((d) => d.us_price!));

  const zeroX = IW / 2;
  const xScale = (s: number): number => {
    if (s <= 0) {
      return ((s - negMin) / (0 - negMin)) * (IW / 2);
    } else {
      return (IW / 2) + (Math.log10(1 + s) / Math.log10(1 + posMax)) * (IW / 2);
    }
  };

  const yScale = (p: number) =>
    IH -
    ((Math.log10(p) - Math.log10(priceMin)) /
      (Math.log10(priceMax) - Math.log10(priceMin))) *
      IH;

  const avgSpread = displayed.length
    ? displayed.reduce((s, d) => s + d.spread_percent!, 0) / displayed.length
    : null;

  const avgX = avgSpread !== null ? xScale(avgSpread) : null;

  const leftTicks  = [-75, -50, -25].filter((t) => t >= negMin - 5);
  const rightTicks = [50, 100, 200, 400, 800].filter((t) => t <= posMax * 1.1);

  const handleMouseMove = (e: React.MouseEvent<SVGCircleElement>, drug: Drug) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTooltip({ drug, x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={containerRef}
      className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-4 relative overflow-x-auto shadow-lg shadow-black/10 dark:shadow-black/20"
    >
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <p className="text-xs text-gray-500">
          Left = CA/MX cheaper · Right = US cheaper · Y = US unit price (log) · Click a point for details
        </p>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as any)}
          className="bg-gray-50 dark:bg-[#05050f] border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-1.5 text-xs text-gray-900 dark:text-white focus:border-violet-500 focus:outline-none"
        >
          <option value="ALL">All Drugs ({valid.length})</option>
          <option value="SBD">Brand only ({valid.filter((d) => d.tty === "SBD").length})</option>
          <option value="SCD">Generic only ({valid.filter((d) => d.tty === "SCD").length})</option>
        </select>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ minWidth: 560 }}>
        <g transform={`translate(${ML},${MT})`}>
          <rect x={0}     y={0} width={zeroX}      height={IH} fill="rgba(244,63,94,0.04)"  />
          <rect x={zeroX} y={0} width={IW - zeroX} height={IH} fill="rgba(34,211,238,0.04)" />

          {[...leftTicks, ...rightTicks].map((t) => (
            <line
              key={t}
              x1={xScale(t)} y1={0}
              x2={xScale(t)} y2={IH}
              stroke="rgba(255,255,255,0.05)"
              strokeWidth={1}
            />
          ))}

          <line
            x1={zeroX} y1={0}
            x2={zeroX} y2={IH}
            stroke="rgba(255,255,255,0.2)"
            strokeWidth={1}
            strokeDasharray="4 3"
          />

          {avgX !== null && (
            <g>
              <line
                x1={avgX} y1={0}
                x2={avgX} y2={IH}
                stroke="#a78bfa"
                strokeWidth={1.5}
                strokeDasharray="6 3"
              />
              <rect
                x={avgX - 30} y={-MT + 2}
                width={60} height={16}
                rx={4}
                fill="rgba(139,92,246,0.25)"
              />
              <text
                x={avgX} y={-MT + 12}
                textAnchor="middle"
                fontSize={9}
                fill="#a78bfa"
              >
                avg {avgSpread! > 0 ? "+" : ""}{avgSpread!.toFixed(1)}%
              </text>
            </g>
          )}

          {displayed.map((d, i) => {
            const cx    = xScale(d.spread_percent!);
            const cy    = yScale(d.us_price!);
            const isHot = tooltip?.drug === d;
            const color = countryColor(d);
            return (
              <circle
                key={i}
                cx={cx} cy={cy}
                r={isHot ? 7 : 5}
                fill={color}
                fillOpacity={isHot ? 1 : 0.75}
                stroke={isHot ? "white" : color}
                strokeWidth={isHot ? 1.5 : 0.5}
                strokeOpacity={0.4}
                className="cursor-pointer transition-all duration-75"
                onMouseMove={(e) => handleMouseMove(e, d)}
                onMouseLeave={() => setTooltip(null)}
                onClick={() => onSelect(d)}
              />
            );
          })}

          <line x1={0} y1={IH} x2={IW} y2={IH} stroke="rgba(255,255,255,0.15)" />
          {[...leftTicks, 0, ...rightTicks].map((t) => (
            <g key={t} transform={`translate(${xScale(t)},${IH})`}>
              <line y2={5} stroke="rgba(255,255,255,0.2)" />
              <text
                y={17}
                textAnchor="middle"
                fontSize={9}
                fill={t === 0 ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.3)"}
                fontWeight={t === 0 ? "600" : "400"}
              >
                {t > 0 ? `+${t}%` : `${t}%`}
              </text>
            </g>
          ))}

          <line x1={0} y1={0} x2={0} y2={IH} stroke="rgba(255,255,255,0.15)" />
          {[0.001, 0.01, 0.1, 1, 10, 100]
            .filter((t) => t >= priceMin * 0.5 && t <= priceMax * 2)
            .map((t) => (
              <g key={t} transform={`translate(0,${yScale(t)})`}>
                <line x2={-5} stroke="rgba(255,255,255,0.2)" />
                <text
                  x={-8}
                  textAnchor="end"
                  fontSize={9}
                  fill="rgba(255,255,255,0.3)"
                  dominantBaseline="middle"
                >
                  ${t < 1 ? t.toFixed(3) : t}
                </text>
              </g>
            ))}

          <text x={zeroX / 2} y={IH + 46} textAnchor="middle" fontSize={11} fill="rgba(244,63,94,0.7)">
            ← CA/MX cheaper
          </text>
          <text x={zeroX + (IW - zeroX) / 2} y={IH + 46} textAnchor="middle" fontSize={11} fill="rgba(34,211,238,0.7)">
            US cheaper →
          </text>

          <text
            transform={`translate(-52,${IH / 2}) rotate(-90)`}
            textAnchor="middle"
            fontSize={10}
            fill="rgba(255,255,255,0.2)"
          >
            US Price / unit (log)
          </text>
        </g>
      </svg>

      {tooltip && (
        <div
          className="absolute z-20 pointer-events-none bg-gray-100 dark:bg-[#0c0c1e] border border-gray-200 dark:border-gray-800 rounded-2xl p-3 shadow-xl shadow-black/10 dark:shadow-black/30 text-xs"
          style={{
            left: tooltip.x + 14,
            top:  tooltip.y - 10,
            minWidth: 200,
            transform: tooltip.x > 620 ? "translateX(-110%)" : undefined,
          }}
        >
          <div className="font-semibold text-gray-900 dark:text-white text-sm mb-2 leading-tight">
            {tooltip.drug.drug_name}
          </div>
          <div className="flex justify-between gap-4 text-gray-600 dark:text-gray-400 mb-1">
            <span>🇺🇸 US (NADAC)</span>
            <span className="text-gray-900 dark:text-white font-mono">${tooltip.drug.us_price?.toFixed(4)}</span>
          </div>
          <div className="flex justify-between gap-4 text-gray-600 dark:text-gray-400 mb-1">
            <span>🇨🇦 CA Best</span>
            <span className="text-gray-900 dark:text-white font-mono">${tooltip.drug.ca_price?.toFixed(4)}</span>
          </div>
          {tooltip.drug.mx_cheapest_price !== null && (
            <div className="flex justify-between gap-4 text-gray-600 dark:text-gray-400 mb-2">
              <span>🇲🇽 MX Best ({tooltip.drug.mx_cheapest_source})</span>
              <span className="text-gray-900 dark:text-white font-mono">${tooltip.drug.mx_cheapest_price?.toFixed(4)}</span>
            </div>
          )}
          <div className={`font-bold text-sm ${countryTextColor(tooltip.drug)}`}>
            {tooltip.drug.spread_percent! > 0 ? "+" : ""}{tooltip.drug.spread_percent?.toFixed(1)}%
            <span className="text-xs font-normal ml-1 text-gray-500">
              ({countryLabel(tooltip.drug)})
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-gray-200 dark:border-gray-800">
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${
              tooltip.drug.tty === "SBD"
                ? "bg-pink-500/20 text-pink-300"
                : "bg-cyan-500/20 text-cyan-300"
            }`}>
              {tooltip.drug.tty}
            </span>
            <span className="text-gray-600 text-[10px]">Click to view details</span>
          </div>
        </div>
      )}

      <div className="flex gap-4 mt-3 text-xs text-gray-500 flex-wrap items-center">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
          CA cheaper ({valid.filter((d) => d.cheapest_country === "CA").length})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
          MX cheaper ({valid.filter((d) => d.cheapest_country === "MX").length})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-cyan-400 inline-block" />
          US cheaper ({valid.filter((d) => d.cheapest_country === "US").length})
        </span>
        <span className="flex items-center gap-1.5 ml-2">
          <span className="inline-block w-5 border-t border-dashed border-violet-400" />
          <span className="text-violet-400">avg spread</span>
        </span>
        <span className="ml-auto text-gray-600 text-[10px]">
          Note: left axis is linear (max −99%), right axis is log scale
        </span>
      </div>
    </div>
  );
}

// ─── DrugTable ────────────────────────────────────────────────────────────────
function DrugTable({ drugs, onSelect }: DrugTableProps) {
  const [search,    setSearch]    = useState("");
  const [ttyFilter, setTtyFilter] = useState<"ALL" | "SBD" | "SCD">("ALL");
  const [sortKey,   setSortKey]   = useState<"name" | "spread" | "us_price" | "ca_price" | "mx_price">("spread");
  const [sortDir,   setSortDir]   = useState<"asc" | "desc">("desc");

  const filtered = useMemo(() => {
    const rows = drugs.filter((d) => {
      const matchesSearch = !search || d.drug_name.toLowerCase().includes(search.toLowerCase());
      const matchesTty    = ttyFilter === "ALL" || d.tty === ttyFilter;
      return matchesSearch && matchesTty;
    });

    rows.sort((a, b) => {
      if (sortKey === "name") {
        return sortDir === "asc"
          ? a.drug_name.localeCompare(b.drug_name)
          : b.drug_name.localeCompare(a.drug_name);
      }
      const vals: Record<string, [number, number]> = {
        spread:   [a.spread_percent ?? -Infinity, b.spread_percent ?? -Infinity],
        us_price: [a.us_price       ?? -Infinity, b.us_price       ?? -Infinity],
        ca_price: [a.ca_price       ?? -Infinity, b.ca_price       ?? -Infinity],
        mx_price: [a.mx_cheapest_price ?? -Infinity, b.mx_cheapest_price ?? -Infinity],
      };
      const [av, bv] = vals[sortKey];
      return sortDir === "asc" ? av - bv : bv - av;
    });

    return rows;
  }, [drugs, search, ttyFilter, sortKey, sortDir]);

  const toggleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("desc"); }
  };
  const arrow = (key: typeof sortKey) =>
    sortKey === key ? (sortDir === "asc" ? " ↑" : " ↓") : "";

  return (
    <div className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-lg shadow-black/10 dark:shadow-black/20">
      <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex flex-wrap gap-4 items-center">
        <input
          type="text"
          placeholder="Search drug name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-gray-50 dark:bg-[#05050f] border border-pink-500/30 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-600 shadow-[0_0_15px_rgba(236,72,153,0.25)] focus:border-pink-500/50 focus:outline-none flex-1 min-w-[200px]"
        />
        <select
          value={ttyFilter}
          onChange={(e) => setTtyFilter(e.target.value as any)}
          className="bg-gray-50 dark:bg-[#05050f] border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-white focus:border-violet-500 focus:outline-none"
        >
          <option value="ALL">All Types</option>
          <option value="SBD">Brand (SBD)</option>
          <option value="SCD">Generic (SCD)</option>
        </select>
        <span className="text-sm text-gray-500">
          {filtered.length} of {drugs.length} drugs
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="max-h-[560px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-gray-50 dark:bg-[#05050f] text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th
                  className="text-left p-3 font-medium cursor-pointer hover:text-gray-900 dark:hover:text-white select-none"
                  onClick={() => toggleSort("name")}
                >
                  Drug{arrow("name")}
                </th>
                <th className="text-left p-3 font-medium">Type</th>
                <th
                  className="text-right p-3 font-medium cursor-pointer hover:text-gray-900 dark:hover:text-white select-none"
                  onClick={() => toggleSort("us_price")}
                >
                  US Price{arrow("us_price")}
                </th>
                <th
                  className="text-right p-3 font-medium cursor-pointer hover:text-gray-900 dark:hover:text-white select-none"
                  onClick={() => toggleSort("ca_price")}
                >
                  CA Price{arrow("ca_price")}
                </th>
                <th
                  className="text-right p-3 font-medium cursor-pointer hover:text-gray-900 dark:hover:text-white select-none"
                  onClick={() => toggleSort("mx_price")}
                >
                  MX Price{arrow("mx_price")}
                </th>
                <th
                  className="text-right p-3 font-medium cursor-pointer hover:text-gray-900 dark:hover:text-white select-none"
                  onClick={() => toggleSort("spread")}
                >
                  Spread{arrow("spread")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {filtered.map((d, i) => (
                <tr
                  key={i}
                  className="hover:bg-white dark:bg-white/5 transition-colors cursor-pointer"
                  onClick={() => onSelect(d)}
                >
                  <td className="p-3 text-gray-900 dark:text-white">{d.drug_name}</td>
                  <td className="p-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        d.tty === "SBD"
                          ? "bg-pink-500/20 text-pink-300"
                          : "bg-cyan-500/20 text-cyan-300"
                      }`}
                    >
                      {d.tty}
                    </span>
                  </td>
                  <td className="p-3 text-right text-gray-700 dark:text-gray-300 font-mono text-xs">
                    {d.us_price ? `$${d.us_price.toFixed(4)}` : "—"}
                  </td>
                  <td className="p-3 text-right text-gray-700 dark:text-gray-300 font-mono text-xs">
                    {d.ca_price ? `$${d.ca_price.toFixed(4)}` : "—"}
                  </td>
                  <td className="p-3 text-right text-gray-700 dark:text-gray-300 font-mono text-xs">
                    {d.mx_cheapest_price ? `$${d.mx_cheapest_price.toFixed(4)}` : "—"}
                  </td>
                  <td className="p-3 text-right">
                    {d.spread_percent !== null ? (
                      <span className={countryTextColor(d)}>
                        {d.spread_percent > 0 ? "+" : ""}
                        {d.spread_percent.toFixed(1)}%
                      </span>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── DrugDetail ───────────────────────────────────────────────────────────────
function DrugDetail({ drug, onBack }: { drug: Drug; onBack: () => void }) {
  return (
    <div className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-lg shadow-black/10 dark:shadow-black/20">
      <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-center gap-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-violet-400 hover:text-violet-300 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
          Back
        </button>
      </div>

      <div className="p-6 space-y-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">{drug.drug_name}</h2>
          <span
            className={`text-xs px-2 py-0.5 rounded-full ${
              drug.tty === "SBD"
                ? "bg-pink-500/20 text-pink-300"
                : "bg-cyan-500/20 text-cyan-300"
            }`}
          >
            {drug.tty}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 dark:bg-[#05050f] rounded-2xl p-4 border border-gray-200 dark:border-gray-800">
            <div className="text-sm text-gray-500 mb-1">🇺🇸 US Price (NADAC)</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white font-mono">
              {drug.us_price ? `$${drug.us_price.toFixed(4)}` : "N/A"}
            </div>
          </div>
          <div className="bg-gray-50 dark:bg-[#05050f] rounded-2xl p-4 border border-gray-200 dark:border-gray-800">
            <div className="text-sm text-gray-500 mb-1">🇨🇦 CA Price (Best USD)</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white font-mono">
              {drug.ca_price ? `$${drug.ca_price.toFixed(4)}` : "N/A"}
            </div>
          </div>
          <div className="bg-gray-50 dark:bg-[#05050f] rounded-2xl p-4 border border-gray-200 dark:border-gray-800">
            <div className="text-sm text-gray-500 mb-1">🇲🇽 MX Price (Cheapest USD)</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white font-mono">
              {drug.mx_cheapest_price ? `$${drug.mx_cheapest_price.toFixed(4)}` : "N/A"}
            </div>
            {drug.mx_cheapest_source && (
              <div className="text-xs text-amber-400 mt-1">
                via {drug.mx_cheapest_source}
                {drug.mx_match_type === "sbd_to_generic_scd" && (
                  <span className="text-gray-500 ml-1">(generic equiv.)</span>
                )}
              </div>
            )}
          </div>
        </div>

        {(drug.bc_price || drug.ns_price || drug.odb_price) && (
          <div>
            <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">🇨🇦 Canadian Sources</div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "BC PharmaCare", value: drug.bc_price },
                { label: "Nova Scotia",   value: drug.ns_price },
                { label: "Ontario ODB",   value: drug.odb_price },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 dark:bg-[#05050f] rounded-2xl p-3 border border-gray-200 dark:border-gray-800">
                  <div className="text-xs text-gray-500 mb-1">{label}</div>
                  <div className="text-lg font-semibold text-gray-900 dark:text-white font-mono">
                    {value ? `$${value.toFixed(4)}` : "—"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(drug.mx_profeco_price || drug.mx_semar_price || drug.mx_inprfm_price) && (
          <div>
            <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">🇲🇽 Mexican Sources</div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "PROFECO (Retail)",          value: drug.mx_profeco_price, type: "Retail/consumer" },
                { label: "SEMAR (Military)",           value: drug.mx_semar_price,   type: "Institutional" },
                { label: "INPRFM (Psychiatric Inst.)", value: drug.mx_inprfm_price,  type: "Institutional" },
              ].map(({ label, value, type }) => (
                <div key={label} className="bg-gray-50 dark:bg-[#05050f] rounded-2xl p-3 border border-gray-200 dark:border-gray-800">
                  <div className="text-xs text-gray-500 mb-1">{label}</div>
                  <div className="text-lg font-semibold text-gray-900 dark:text-white font-mono">
                    {value ? `$${value.toFixed(4)}` : "—"}
                  </div>
                  <div className="text-[10px] text-gray-600 mt-0.5">{type}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {drug.spread_percent !== null && (
          <div className={`p-4 rounded-2xl border ${countryBgColor(drug)}`}>
            <div className="text-sm text-gray-700 dark:text-gray-300 mb-1">Price Spread (US vs Cheapest Non-US)</div>
            <div className={`text-3xl font-bold font-mono ${countryTextColor(drug)}`}>
              {drug.spread_percent > 0 ? "+" : ""}{drug.spread_percent.toFixed(1)}%
            </div>
            <div className="text-sm text-gray-500 mt-1">
              {drug.cheapest_country === "US" ? "US is cheapest"
                : drug.cheapest_country === "CA" ? "Canada is cheapest"
                : "Mexico is cheapest"}
            </div>
          </div>
        )}

        {/* Cheapest Source Badge — shows the single cheapest source across all 6 sources */}
        {(() => {
          const allSources: { label: string; price: number | null; country: string }[] = [
            { label: "🇺🇸 US NADAC",          price: drug.us_price,       country: "US" },
            { label: "🇨🇦 Ontario ODB",       price: drug.odb_price,      country: "CA" },
            { label: "🇨🇦 BC PharmaCare",     price: drug.bc_price,       country: "CA" },
            { label: "🇨🇦 Nova Scotia",       price: drug.ns_price,       country: "CA" },
            { label: "🇲🇽 PROFECO (Retail)",  price: drug.mx_profeco_price, country: "MX" },
            { label: "🇲🇽 SEMAR (Military)",   price: drug.mx_semar_price,   country: "MX" },
            { label: "🇲🇽 INPRFM",            price: drug.mx_inprfm_price,  country: "MX" },
          ].filter((s) => s.price !== null && s.price > 0);
          if (allSources.length < 2) return null;
          const cheapest = allSources.reduce((min, s) => s.price! < min.price! ? s : min);
          const badgeColor = cheapest.country === "MX" ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
            : cheapest.country === "CA" ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
            : "bg-cyan-500/20 text-cyan-300 border-cyan-500/40";
          return (
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-sm text-gray-500">Cheapest source:</span>
              <span className={`text-sm font-bold px-3 py-1 rounded-full border ${badgeColor}`}>
                {cheapest.label} — ${cheapest.price!.toFixed(4)}
              </span>
            </div>
          );
        })()}

        {(drug.us_product_name || drug.ca_product_name) && (
          <div className="space-y-2">
            {drug.us_product_name && (
              <div className="text-sm">
                <span className="text-gray-500">US Product: </span>
                <span className="text-gray-700 dark:text-gray-300">{drug.us_product_name}</span>
              </div>
            )}
            {drug.ca_product_name && (
              <div className="text-sm">
                <span className="text-gray-500">CA Product: </span>
                <span className="text-gray-700 dark:text-gray-300">{drug.ca_product_name}</span>
              </div>
            )}
          </div>
        )}

        <div className="space-y-3">
          {drug.ndcs.length > 0 && (
            <div>
              <div className="text-sm text-gray-500 mb-1">NDC Codes ({drug.ndcs.length})</div>
              <div className="flex flex-wrap gap-1">
                {drug.ndcs.slice(0, 8).map((ndc, i) => (
                  <span key={i} className="text-xs px-2 py-1 bg-gray-800 text-gray-700 dark:text-gray-300 rounded font-mono">
                    {ndc}
                  </span>
                ))}
                {drug.ndcs.length > 8 && (
                  <span className="text-xs px-2 py-1 text-gray-500">+{drug.ndcs.length - 8} more</span>
                )}
              </div>
            </div>
          )}
          {drug.dins.length > 0 && (
            <div>
              <div className="text-sm text-gray-500 mb-1">DIN Codes ({drug.dins.length})</div>
              <div className="flex flex-wrap gap-1">
                {drug.dins.slice(0, 8).map((din, i) => (
                  <span key={i} className="text-xs px-2 py-1 bg-gray-800 text-gray-700 dark:text-gray-300 rounded font-mono">
                    {din}
                  </span>
                ))}
                {drug.dins.length > 8 && (
                  <span className="text-xs px-2 py-1 text-gray-500">+{drug.dins.length - 8} more</span>
                )}
              </div>
            </div>
          )}
        </div>

        {drug.atc_code && (
          <div className="text-sm">
            <span className="text-gray-500">ATC Code: </span>
            <span className="text-gray-700 dark:text-gray-300 font-mono">{drug.atc_code}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function MarketCrossSectionContent() {
  const [view,         setView]         = useState<"chart" | "table">("chart");
  const [drugs,        setDrugs]        = useState<Drug[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [selectedDrug, setSelectedDrug] = useState<Drug | null>(null);
  const [error,        setError]        = useState<string | null>(null);

  useEffect(() => {
    fetch("/data/manifest.json")
      .then((r) => r.json())
      .then((data: any) => {
        const raw = data.drugs ?? data;
        const mapped: Drug[] = raw.map((d: any) => ({
          drug_name:       d.name               ?? "Unknown",
          tty:             d.tty                ?? "SCD",
          atc_code:        d.ca?.atc            ?? null,
          rxcui:           d.rxcui ? parseInt(d.rxcui) : null,
          us_price:        d.us?.nadac_price     ?? null,
          ca_price:        d.ca?.best_price_usd  ?? null,
          spread_percent:  d.spread_percent      ?? null,
          ca_cheaper:      d.ca_cheaper          ?? false,
          cheapest_country: d.cheapest_country   ?? "US",
          ndcs:            d.us?.ndcs            ?? [],
          dins:            d.ca?.dins            ?? [],
          ingredient_name: d.us?.ingredient_name ?? null,
          us_product_name: d.us?.product_name    ?? null,
          ca_product_name: d.ca?.product_name    ?? null,
          bc_price:        d.ca?.bc_price        ?? null,
          ns_price:        d.ca?.ns_price        ?? null,
          odb_price:       d.ca?.odb_price       ?? null,
          mx_profeco_price:  d.mx_profeco_price  ?? null,
          mx_semar_price:    d.mx_semar_price    ?? null,
          mx_inprfm_price:   d.mx_inprfm_price   ?? null,
          mx_cheapest_source: d.mx_cheapest_source ?? null,
          mx_cheapest_price:  d.mx_cheapest_price ?? null,
          mx_match_type:      d.mx_match_type    ?? null,
        }));
        setDrugs(mapped);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const avg = (arr: number[]) =>
      arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    const allSpreads     = drugs.filter((d) => d.spread_percent !== null).map((d) => d.spread_percent!);
    const brandSpreads   = drugs.filter((d) => d.tty === "SBD" && d.spread_percent !== null).map((d) => d.spread_percent!);
    const genericSpreads = drugs.filter((d) => d.tty === "SCD" && d.spread_percent !== null).map((d) => d.spread_percent!);

    return {
      brand:      drugs.filter((d) => d.tty === "SBD").length,
      generic:    drugs.filter((d) => d.tty === "SCD").length,
      avgAll:     avg(allSpreads),
      avgBrand:   avg(brandSpreads),
      avgGeneric: avg(genericSpreads),
    };
  }, [drugs]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex items-center gap-3 text-gray-600 dark:text-white/50">
          <div className="w-5 h-5 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
          Loading market data…
        </div>
      </div>
    );
  }

  const fmtSpread = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
  const spreadColor = (v: number) => (v < 0 ? "text-rose-400" : "text-cyan-400");

  return (
    <div className="text-gray-900 dark:text-gray-100 relative">
      <div className="relative max-w-6xl mx-auto px-0 py-0">
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">Market Index</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">Cross-border pharmaceutical pricing analysis — US 🇺🇸 · Canada 🇨🇦 · Mexico 🇲🇽</p>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
          <StatCard label="Brand (SBD)"         value={stats.brand}      color="text-pink-400"  />
          <StatCard label="Generic (SCD)"       value={stats.generic}    color="text-cyan-400"  />
          <StatCard label="Avg Spread (All)"    value={fmtSpread(stats.avgAll)}     color={spreadColor(stats.avgAll)}     />
          <StatCard label="Avg Spread (Brands)"   value={fmtSpread(stats.avgBrand)}   color={spreadColor(stats.avgBrand)}   />
          <StatCard label="Avg Spread (Generic)" value={fmtSpread(stats.avgGeneric)} color={spreadColor(stats.avgGeneric)} />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
              {selectedDrug ? (
                <DrugDetail drug={selectedDrug} onBack={() => setSelectedDrug(null)} />
              ) : (
                <>
                  <div className="flex gap-2">
                    {(["chart", "table"] as const).map((v) => (
                      <button
                        key={v}
                        onClick={() => setView(v)}
                        className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                          view === v
                            ? "bg-violet-500/20 text-violet-300 border border-violet-500/30"
                            : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                        }`}
                      >
                        {v === "chart" ? "📊 Chart" : "📋 Table"}
                      </button>
                    ))}
                  </div>

                  {/* Color Legend */}
                  <div className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-3 flex items-center gap-4 text-xs text-gray-600 dark:text-gray-400 flex-wrap shadow-lg shadow-black/10 dark:shadow-black/20">
                    <span className="text-gray-500 font-medium">Color Legend:</span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
                      <span className="text-rose-400">CA cheaper</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
                      <span className="text-amber-400">MX cheaper</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-cyan-400 inline-block" />
                      <span className="text-cyan-400">US cheaper</span>
                    </span>
                    <span className="text-gray-600 ml-auto">
                      Spread = (cheapest non-US − US) / US × 100
                    </span>
                  </div>

                  {view === "chart"
                    ? <SpreadChart drugs={drugs} onSelect={setSelectedDrug} />
                    : <DrugTable   drugs={drugs} onSelect={setSelectedDrug} />
                  }
                </>
              )}
            </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

// Full-page wrapper for standalone /explorer route (backward compatibility)
export default function MarketCrossSection() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-100 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-violet-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-3xl" />
      </div>
      <Header />
      <div className="relative max-w-6xl mx-auto px-4 py-8">
        <MarketCrossSectionContent />
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  color = "text-gray-900 dark:text-white",
}: {
  label: string;
  value: number | string;
  color?: string;
}) {
  return (
    <div className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-lg shadow-black/10 dark:shadow-black/20">
      <div className={`text-2xl font-bold truncate ${color}`}>{value}</div>
      <div className="text-sm text-gray-500 mt-1 leading-tight">{label}</div>
    </div>
  );
}
