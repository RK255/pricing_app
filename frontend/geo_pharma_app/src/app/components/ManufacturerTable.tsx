import React, { useEffect, useState } from 'react';

const GEO_GRAPHQL = 'https://testnet-api.geobrowser.io/graphql';
const NDC_TYPE_ID  = '285d054d3b524cd2bce119f2d796b259';
const DIN_TYPE_ID  = 'd3562354d6d044d298d2eac2f4db91ff';
const US_LABELER   = 'a1ddd4b931e743aa8a4bf3ae90dd89b5';
const CA_LABELER   = '6bcb4ebd7d334048be2750800b27cb14';
const NDC11_PROP   = '1d9b05ec0ad24423a71257f9ad2e5a26';

interface GeoValue {
  propertyId: string;
  text: string | null;
}

interface GeoEntity {
  id: string;
  name: string;
  valuesList: GeoValue[];
}

export interface ManufacturerRow {
  type: 'NDC' | 'DIN';
  code: string;
  manufacturer: string | null;
  found: boolean;
}

interface Props {
  ndcs: string[];
  dins: string[];
}

function getProp(vals: GeoValue[], propId: string): string | null {
  return vals.find(v => v.propertyId === propId)?.text ?? null;
}

async function geoQuery(query: string): Promise<GeoEntity[]> {
  const res = await fetch(GEO_GRAPHQL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data?.entities ?? [];
}

function toInList(codes: string[]): string {
  return codes.map(c => `"${c}"`).join(', ');
}

export function ManufacturerTable({ ndcs, dins }: Props) {
  const [rows, setRows]       = useState<ManufacturerRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  const cacheKey = [...ndcs].sort().join(',') + '|' + [...dins].sort().join(',');

  useEffect(() => {
    if (!ndcs.length && !dins.length) { setRows([]); return; }

    let cancelled = false;

    const fetchAll = async () => {
      setLoading(true);
      setError(null);
      const results: ManufacturerRow[] = [];

      try {
        if (ndcs.length > 0) {
          const entities = await geoQuery(`{
            entities(
              filter: {
                typeIds: { anyEqualTo: "${NDC_TYPE_ID}" }
                values: { some: {
                  propertyId: { is: "${NDC11_PROP}" }
                  text: { in: [${toInList(ndcs)}] }
                }}
              }
              first: 100
            ) {
              id name
              valuesList { propertyId text }
            }
          }`);

          const found = new Map<string, string | null>();
          for (const ent of entities) {
            for (const v of ent.valuesList) {
              if (v.propertyId === NDC11_PROP && v.text) {
                found.set(v.text, getProp(ent.valuesList, US_LABELER));
              }
            }
          }

          for (const code of ndcs) {
            results.push({
              type: 'NDC',
              code,
              manufacturer: found.get(code) ?? null,
              found: found.has(code),
            });
          }
        }

        if (dins.length > 0) {
          const entities = await geoQuery(`{
            entities(
              filter: {
                typeIds: { anyEqualTo: "${DIN_TYPE_ID}" }
                name: { in: [${toInList(dins)}] }
              }
              first: 100
            ) {
              id name
              valuesList { propertyId text }
            }
          }`);

          const found = new Map<string, string | null>();
          for (const ent of entities) {
            found.set(ent.name, getProp(ent.valuesList, CA_LABELER));
          }

          for (const code of dins) {
            results.push({
              type: 'DIN',
              code,
              manufacturer: found.get(code) ?? null,
              found: found.has(code),
            });
          }
        }

        if (!cancelled) setRows(results);
      } catch (err: any) {
        if (!cancelled) setError(err?.message ?? 'Failed to fetch from Geo');
        console.error('[ManufacturerTable]', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchAll();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  if (!ndcs.length && !dins.length) return null;

  // Group by manufacturer
  const grouped = new Map<string, { type: 'NDC' | 'DIN'; codes: string[] }[]>();
  for (const row of rows) {
    const key = row.manufacturer ?? '__unknown__';
    if (!grouped.has(key)) grouped.set(key, []);
    const entry = grouped.get(key)!;
    const existing = entry.find(e => e.type === row.type);
    if (existing) existing.codes.push(row.code);
    else entry.push({ type: row.type, codes: [row.code] });
  }

  return (
    <div className="mt-6">
      <div className="flex items-center gap-2 mb-3">
        <h3 className="text-sm font-semibold text-gray-600 dark:text-slate-400 uppercase tracking-wider">
          Manufacturers
        </h3>
        <span className="text-xs text-gray-500 dark:text-slate-600 font-mono">via Geo Network</span>
        {loading && (
          <span className="text-xs text-blue-600 dark:text-blue-400 animate-pulse ml-1">fetching…</span>
        )}
      </div>

      {error && (
        <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-800/40 rounded px-3 py-2">
          {error}
        </div>
      )}

      {!loading && !error && rows.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-slate-700/60">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-100 dark:bg-slate-800/60 text-left text-gray-600 dark:text-slate-400 text-xs uppercase tracking-wide">
                <th className="px-4 py-2.5 font-medium">Manufacturer</th>
                <th className="px-4 py-2.5 font-medium">NDC Codes</th>
                <th className="px-4 py-2.5 font-medium">DIN Codes</th>
              </tr>
            </thead>
            <tbody>
              {[...grouped.entries()].map(([mfr, entries], i) => {
                const ndcEntry = entries.find(e => e.type === 'NDC');
                const dinEntry = entries.find(e => e.type === 'DIN');
                return (
                  <tr
                    key={i}
                    className="border-t border-gray-200 dark:border-slate-700/40 hover:bg-gray-50 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-slate-200">
                      {mfr === '__unknown__'
                        ? <span className="text-gray-400 dark:text-slate-600 italic text-xs">not in Geo index</span>
                        : mfr
                      }
                    </td>
                    <td className="px-4 py-3">
                      {ndcEntry
                        ? <div className="flex flex-wrap gap-1">
                            {ndcEntry.codes.map(c => (
                              <span key={c} className="font-mono text-xs bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-800/30">
                                {c}
                              </span>
                            ))}
                          </div>
                        : <span className="text-gray-300 dark:text-slate-700">—</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      {dinEntry
                        ? <div className="flex flex-wrap gap-1">
                            {dinEntry.codes.map(c => (
                              <span key={c} className="font-mono text-xs bg-rose-50 text-rose-700 dark:bg-red-900/40 dark:text-red-300 px-1.5 py-0.5 rounded border border-rose-200 dark:border-red-800/30">
                                {c}
                              </span>
                            ))}
                          </div>
                        : <span className="text-gray-300 dark:text-slate-700">—</span>
                      }
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && rows.length === 0 && (
        <div className="text-sm text-gray-400 dark:text-slate-600 italic">No manufacturer data available.</div>
      )}
    </div>
  );
}
