// filters/build-ndc-index.ts
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __scriptDir = path.dirname(fileURLToPath(import.meta.url));
const blacklistPath = path.join(__scriptDir, '..', 'public', 'data', 'ingredient-blacklist.json');

const SPACE_ID  = 'e8173628fb65f0957475a58933040614';
const GEO_API   = 'https://testnet-api.geobrowser.io/graphql';
const PAGE_SIZE = 100;

// Path to canadian_enriched.csv (relative to repo root: pricing/data/Canada/)
const CANADIAN_ENRICHED_CSV = path.join(__scriptDir, '..', '..', '..', 'data', 'Canada', 'canadian_enriched.csv');
// Path to matches_v13.2.csv (DIN -> rxcui linkage)
const CANADIAN_MATCHES_CSV  = path.join(__scriptDir, '..', '..', '..', 'data', 'Canada', 'matches_v13.2.csv');

// Type IDs
const TYPE_IDS = {
  SCD: 'a844e0f3a48d4e82b234da893aee4291',
  SBD: '2033a9f3942a4c828dcdfe0411609450',
  CGD: '4db10155f8ff42ac8f0cc9f3a73a7b3f',
  CBD: 'b4ec40d4a58d4a7eb6438e749d313aac',
} as const;

// Relation IDs
const RELATION_IDS = {
  NDCS: '199c04685b3c49d3b09cdb32a40459cc',
  DINS: '333ca631ed2c408a95f1530e32d2cd5e',
} as const;

// Property IDs
const PROP_IDS = {
  SPL_SET_ID: '97ad7e68cb4547b281655b9666958b45',
  RXCUI: 'e6c50e227460442cab646a48f235459a',
  RELATED_RXCUI: '88e887d0951240aa8eb2fb4a61d7d8bd',
} as const;

interface ProductEntry {
  name: string;
  hasNDC: boolean;
  hasDIN: boolean;
  hasSetId: boolean;
  type: 'SCD' | 'SBD' | 'CGD' | 'CBD';
  rxcui?: string;
  relatedRxcui?: string;
  dins?: string[];  // DIN numbers (for Canadian products)
}

interface CanadianDinEntry {
  name: string;
  type: 'CGD' | 'CBD';
  relatedRxcui?: string;
}

interface NDCIndex {
  generatedAt: string;
  totalProducts: number;
  productsWithNDC: number;
  productsWithSetId: number;
  productsWithDIN: number;
  productsWithEither: number;
  products: Record<string, ProductEntry>;
  ingredientBlacklist: string[];
  usRxcuiToCanadian: Record<string, { cgdIds: string[]; cbdIds: string[] }>;
  canadianProducts: Record<string, ProductEntry>;
  canadianDins: Record<string, CanadianDinEntry>;
}

async function gql(query: string): Promise<any> {
  const r = await fetch(GEO_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${r.statusText}`);
  const j = await r.json();
  if (j.errors) throw new Error(JSON.stringify(j.errors));
  return j.data;
}

// Load blacklist from file
function loadBlacklist(): Set<string> {
  try {
    const data = JSON.parse(fs.readFileSync(blacklistPath, 'utf-8'));
    const blacklist = new Set(data.map((s: string) => s.toLowerCase()));
    console.log(`Loaded blacklist: ${blacklist.size} ingredients`);
    return blacklist;
  } catch (e) {
    console.warn('No blacklist found, proceeding without');
    return new Set();
  }
}

// Parse CSV row handling quoted fields with commas
function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { current += '"'; i++; }
        else inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ',') { fields.push(current); current = ''; }
      else current += ch;
    }
  }
  fields.push(current);
  return fields;
}

// Load canadian_enriched.csv → Map<din, {name, type, relatedRxcui?}>
// Also loads matches_v13.2.csv to build rxcui→[dins] mapping
function loadCanadianDinsFromCsv(): {
  enriched: Map<string, { name: string; type: string; brand?: string }>;
  rxcuiToDins: Map<string, string[]>;
} {
  const enriched = new Map<string, { name: string; type: string; brand?: string }>();
  const rxcuiToDins = new Map<string, string[]>();

  // 1. Load canadian_enriched.csv
  try {
    const content = fs.readFileSync(CANADIAN_ENRICHED_CSV, 'utf-8');
    const lines = content.split('\n').filter(l => l.trim());
    if (lines.length < 2) throw new Error('CSV has no data rows');
    const headers = parseCsvLine(lines[0]);
    const dinIdx = headers.indexOf('din');
    const typeIdx = headers.indexOf('type');
    const canonicalIdx = headers.indexOf('canonical');
    const brandIdx = headers.indexOf('brand_name');

    if (dinIdx === -1) throw new Error('canadian_enriched.csv missing "din" column');

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const din = (cols[dinIdx] || '').trim();
      if (!din) continue;
      enriched.set(din, {
        name: (cols[canonicalIdx] || '').trim(),
        type: (cols[typeIdx] || '').trim(),
        brand: (cols[brandIdx] || '').trim() || undefined,
      });
    }
    console.log(`  Loaded ${enriched.size} DINs from canadian_enriched.csv`);
  } catch (e: any) {
    console.warn(`  Could not load canadian_enriched.csv: ${e.message}`);
  }

  // 2. Load matches_v13.2.csv for rxcui→[dins] mapping
  try {
    const content = fs.readFileSync(CANADIAN_MATCHES_CSV, 'utf-8');
    const lines = content.split('\n').filter(l => l.trim());
    if (lines.length < 2) throw new Error('matches CSV has no data rows');
    const headers = parseCsvLine(lines[0]);
    const dinIdx = headers.indexOf('din');
    const rxcuiIdx = headers.indexOf('rxcui');

    if (dinIdx === -1 || rxcuiIdx === -1) throw new Error('matches CSV missing din/rxcui columns');

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const din = (cols[dinIdx] || '').trim();
      const rxcui = (cols[rxcuiIdx] || '').trim();
      if (!din || !rxcui) continue;
      if (!rxcuiToDins.has(rxcui)) rxcuiToDins.set(rxcui, []);
      rxcuiToDins.get(rxcui)!.push(din);
    }
    console.log(`  Loaded ${rxcuiToDins.size} rxcui→DIN mappings from matches_v13.2.csv`);
  } catch (e: any) {
    console.warn(`  Could not load matches_v13.2.csv: ${e.message}`);
  }

  return { enriched, rxcuiToDins };
}

// Scan US products with Set IDs and RXCUI
async function scanUSProducts(
  typeId: string,
  label: string,
  productType: 'SCD' | 'SBD',
): Promise<Map<string, ProductEntry>> {
  const results = new Map<string, ProductEntry>();
  let cursor: string | null = null;
  let page = 0;

  while (true) {
    const after = cursor ? `, after: "${cursor}"` : '';
    const data = await gql(`{
      entitiesConnection(spaceId:"${SPACE_ID}", typeId:"${typeId}", first:${PAGE_SIZE}${after}) {
        edges {
          node {
            id
            name
            rxcui: values(first:1, filter:{propertyId:{in:["${PROP_IDS.RXCUI}"]}}) {
              nodes { text }
            }
            ndcs: relations(filter:{typeId:{in:["${RELATION_IDS.NDCS}"]}}, first:50) {
              nodes {
                toEntity {
                  id
                  setId: values(first:5, filter:{propertyId:{in:["${PROP_IDS.SPL_SET_ID}"]}}) {
                    nodes { text }
                  }
                }
              }
            }
          }
        }
        pageInfo { hasNextPage endCursor }
      }
    }`);

    const conn = data?.entitiesConnection;
    if (!conn) throw new Error(`No entitiesConnection (page ${page}, ${label})`);

    for (const edge of conn.edges) {
      const productId = edge.node.id;
      const productName = edge.node.name;
      const rxcui = edge.node.rxcui?.nodes?.[0]?.text;
      const ndcNodes = edge.node.ndcs?.nodes || [];
      const hasNDC = ndcNodes.length > 0;
      
      const hasSetId = ndcNodes.some((n: any) => {
        const values = n.toEntity?.setId?.nodes || [];
        return values.some((v: any) => v.text && v.text.trim() !== '');
      });

      results.set(productId, {
        name: productName.charAt(0).toUpperCase() + productName.slice(1),
        hasNDC,
        hasSetId,
        hasDIN: false,
        type: productType,
        rxcui,
      });
    }

    page++;
    const withSetId = [...results.values()].filter(r => r.hasSetId).length;
    process.stdout.write(`\r  ${label}: page ${page}, ${results.size} scanned, ${withSetId} with Set ID    `);
    if (!conn.pageInfo.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
    await new Promise(r => setTimeout(r, 100));
  }

  const withSetId = [...results.values()].filter(r => r.hasSetId).length;
  console.log(`\r  ${label}: ${results.size} total, ${withSetId} have Set ID (${page} pages)`);
  return results;
}

// Scan Canadian products with RELATED_RXCUI
async function scanCanadianProducts(
  typeId: string,
  label: string,
  productType: 'CGD' | 'CBD',
): Promise<Map<string, ProductEntry>> {
  const results = new Map<string, ProductEntry>();
  let cursor: string | null = null;
  let page = 0;

  while (true) {
    const after = cursor ? `, after: "${cursor}"` : '';
    const data = await gql(`{
      entitiesConnection(spaceId:"${SPACE_ID}", typeId:"${typeId}", first:${PAGE_SIZE}${after}) {
        edges {
          node {
            id
            name
            relatedRxcui: values(first:1, filter:{propertyId:{in:["${PROP_IDS.RELATED_RXCUI}"]}}) {
              nodes { text }
            }
            dins: relations(filter:{typeId:{in:["${RELATION_IDS.DINS}"]}}, first:50) {
              nodes {
                toEntity {
                  id
                  name
                }
              }
            }
          }
        }
        pageInfo { hasNextPage endCursor }
      }
    }`);

    const conn = data?.entitiesConnection;
    if (!conn) throw new Error(`No entitiesConnection (page ${page}, ${label})`);

    for (const edge of conn.edges) {
      const productId = edge.node.id;
      const productName = edge.node.name;
      const relatedRxcui = edge.node.relatedRxcui?.nodes?.[0]?.text;
      const dinNodes = edge.node.dins?.nodes || [];
      const hasDIN = dinNodes.length > 0;

      // Extract actual DIN numbers — DIN entity name IS the DIN number string
      const dinNumbers = dinNodes
        .map((n: any) => n.toEntity?.name)
        .filter((name: any) => name && String(name).trim() !== '');

      results.set(productId, {
        name: productName.charAt(0).toUpperCase() + productName.slice(1),
        hasNDC: false,
        hasSetId: false,
        hasDIN,
        type: productType,
        relatedRxcui,
        dins: dinNumbers,
      } as any);
    }

    page++;
    const withDIN = [...results.values()].filter(r => r.hasDIN).length;
    process.stdout.write(`\r  ${label}: page ${page}, ${results.size} scanned, ${withDIN} with DIN    `);
    if (!conn.pageInfo.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
    await new Promise(r => setTimeout(r, 100));
  }

  const withDIN = [...results.values()].filter(r => r.hasDIN).length;
  console.log(`\r  ${label}: ${results.size} total, ${withDIN} have DIN (${page} pages)`);
  return results;
}

async function main() {
  const outputPath = process.argv[2];
  if (!outputPath) {
    console.error('Usage: tsx filters/build-ndc-index.ts <output.json>');
    process.exit(1);
  }

  console.log(`Building NDC/DIN index with RXCUI tethering → ${outputPath}\n`);

  // Load blacklist first
  const blacklist = loadBlacklist();

  const usProducts = new Map<string, ProductEntry>();
  const canadianProducts = new Map<string, ProductEntry>();

  // Scan US products
  console.log('Scanning US products (SCD/SBD)...');
  for (const [label, typeId, productType] of [
    ['SCD', TYPE_IDS.SCD, 'SCD'],
    ['SBD', TYPE_IDS.SBD, 'SBD']
  ] as const) {
    const results = await scanUSProducts(typeId, label, productType);
    for (const [id, data] of results) {
      usProducts.set(id, data);
    }
  }

  // Scan Canadian products
  console.log('\nScanning Canadian products (CGD/CBD)...');
  for (const [label, typeId, productType] of [
    ['CGD', TYPE_IDS.CGD, 'CGD'],
    ['CBD', TYPE_IDS.CBD, 'CBD']
  ] as const) {
    const results = await scanCanadianProducts(typeId, label, productType);
    for (const [id, data] of results) {
      canadianProducts.set(id, data);
    }
  }

  // Build US products index (only with Set ID)
  const totalScanned = usProducts.size;
  let withNDC = 0, withSetId = 0;
  const products: Record<string, ProductEntry> = {};

  for (const [id, entry] of usProducts) {
    if (!entry.hasSetId) continue;
    products[id] = entry;
    if (entry.hasNDC) withNDC++;
    withSetId++;
  }

  // Build Canadian products record (only those with DIN)
  const canadianProductsRecord: Record<string, ProductEntry> = {};
  let withDIN = 0;
  for (const [id, entry] of canadianProducts) {
    if (!entry.hasDIN) continue;
    canadianProductsRecord[id] = entry;
    withDIN++;
  }

  // Build RXCUI -> Canadian mapping
  const usRxcuiToCanadian: Record<string, { cgdIds: string[]; cbdIds: string[] }> = {};
  
  for (const [id, entry] of canadianProducts) {
    const rxcui = entry.relatedRxcui;
    if (!rxcui || rxcui === 'null') continue;
    
    if (!usRxcuiToCanadian[rxcui]) {
      usRxcuiToCanadian[rxcui] = { cgdIds: [], cbdIds: [] };
    }
    
    if (entry.type === 'CGD') {
      usRxcuiToCanadian[rxcui].cgdIds.push(id);
    } else {
      usRxcuiToCanadian[rxcui].cbdIds.push(id);
    }
  }

  // ── Build canadianDins from GraphQL DIN entity names + CSV fallback ──────
  // The canadianDins field maps DIN number → {name, type, relatedRxcui}
  console.log('\nLoading Canadian DIN data from CSV...');
  const { enriched, rxcuiToDins } = loadCanadianDinsFromCsv();

  const canadianDins: Record<string, CanadianDinEntry> = {};
  let dinFromGql = 0, dinFromCsv = 0;

  // 1. Extract DINs directly from GraphQL response (DIN entity names)
  for (const [, entry] of canadianProducts) {
    const dinNumbers = (entry as any).dins as string[] | undefined;
    if (!dinNumbers || dinNumbers.length === 0) continue;
    for (const din of dinNumbers) {
      const dinStr = String(din).trim();
      if (!dinStr) continue;
      if (!canadianDins[dinStr]) {
        canadianDins[dinStr] = {
          name: entry.name,
          type: entry.type as 'CGD' | 'CBD',
          relatedRxcui: entry.relatedRxcui && entry.relatedRxcui !== 'null' ? entry.relatedRxcui : undefined,
        };
        dinFromGql++;
      }
    }
  }

  // 2. Fallback: use CSV linkage for products where GraphQL didn't return DIN names
  //    Chain: canadianProduct.relatedRxcui → matches_v13.2.csv → din → canadian_enriched.csv
  for (const [, entry] of canadianProducts) {
    const rxcui = entry.relatedRxcui;
    if (!rxcui || rxcui === 'null') continue;
    const csvDins = rxcuiToDins.get(rxcui);
    if (!csvDins) continue;
    for (const din of csvDins) {
      if (canadianDins[din]) continue;  // already populated from GraphQL
      const enrichedEntry = enriched.get(din);
      canadianDins[din] = {
        name: enrichedEntry?.name || entry.name,
        type: entry.type as 'CGD' | 'CBD',
        relatedRxcui: rxcui,
      };
      dinFromCsv++;
    }
  }

  // 3. Also add DINs from canadian_enriched.csv that have no GraphQL product
  //    but DO have a match in matches_v13.2.csv (ensures full DIN coverage)
  for (const [rxcui, dins] of rxcuiToDins) {
    for (const din of dins) {
      if (canadianDins[din]) continue;
      const enrichedEntry = enriched.get(din);
      if (!enrichedEntry) continue;
      canadianDins[din] = {
        name: enrichedEntry.name,
        type: enrichedEntry.type.startsWith('cSBD') ? 'CBD' : 'CGD',
        relatedRxcui: rxcui,
      };
    }
  }

  console.log(`  canadianDins populated: ${Object.keys(canadianDins).length} total (${dinFromGql} from GraphQL, ${dinFromCsv} from CSV fallback)`);

  const index: NDCIndex = {
    generatedAt: new Date().toISOString(),
    totalProducts: totalScanned,
    productsWithNDC: withNDC,
    productsWithSetId: withSetId,
    productsWithDIN: withDIN,
    productsWithEither: withSetId + withDIN,
    products,
    ingredientBlacklist: Array.from(blacklist),
    usRxcuiToCanadian,
    canadianProducts: canadianProductsRecord,
    canadianDins,
  };

  fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(index));

  const kb = (fs.statSync(outputPath).size / 1024).toFixed(1);
  console.log('\n─────────────────────────────────');
  console.log('✅  Done');
  console.log(`    US products scanned: ${totalScanned.toLocaleString()}`);
  console.log(`    With Set ID:         ${withSetId.toLocaleString()}`);
  console.log(`    Canadian products:     ${canadianProducts.size.toLocaleString()}`);
  console.log(`    With DIN:            ${withDIN.toLocaleString()}`);
  console.log(`    RXCUI mappings:      ${Object.keys(usRxcuiToCanadian).length}`);
  console.log(`    Canadian DINs:      ${Object.keys(canadianDins).length}`);
  console.log(`    Blacklist:           ${blacklist.size} ingredients`);
  console.log(`    File size:           ${kb} KB`);
}

main().catch(err => {
  console.error('\n✗ Fatal:', err.message ?? err);
  process.exit(1);
});
