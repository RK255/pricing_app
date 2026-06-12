// filters/build-ndc-index.ts
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __scriptDir = path.dirname(fileURLToPath(import.meta.url));
const blacklistPath = path.join(__scriptDir, '..', 'public', 'data', 'ingredient-blacklist.json');

const SPACE_ID  = 'e8173628fb65f0957475a58933040614';
const GEO_API   = 'https://testnet-api.geobrowser.io/graphql';
const PAGE_SIZE = 100;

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
  canadianDins: Record<string, any[]>;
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
            dins: relations(filter:{typeId:{in:["${RELATION_IDS.DINS}"]}}, first:10) {
              nodes { toEntity { id } }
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
      const hasDIN = (edge.node.dins?.nodes || []).length > 0;

      results.set(productId, {
        name: productName.charAt(0).toUpperCase() + productName.slice(1),
        hasNDC: false,
        hasSetId: false,
        hasDIN,
        type: productType,
        relatedRxcui,
      });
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
    if (!rxcui) continue;
    
    if (!usRxcuiToCanadian[rxcui]) {
      usRxcuiToCanadian[rxcui] = { cgdIds: [], cbdIds: [] };
    }
    
    if (entry.type === 'CGD') {
      usRxcuiToCanadian[rxcui].cgdIds.push(id);
    } else {
      usRxcuiToCanadian[rxcui].cbdIds.push(id);
    }
  }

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
    canadianDins: {},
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
  console.log(`    Blacklist:           ${blacklist.size} ingredients`);
  console.log(`    File size:           ${kb} KB`);
}

main().catch(err => {
  console.error('\n✗ Fatal:', err.message ?? err);
  process.exit(1);
});
