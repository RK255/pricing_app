// filters/find-disconnected-ingredients.ts
import fs from 'fs';

const SPACE_ID = 'e8173628fb65f0957475a58933040614';
const GEO_API = 'https://testnet-api.geobrowser.io/graphql';
const PAGE_SIZE = 100;

// Product Type IDs
const SCD_TYPE_ID = 'a844e0f3a48d4e82b234da893aee4291';
const SBD_TYPE_ID = '2033a9f3942a4c828dcdfe0411609450';
const BPCK_TYPE_ID = '78adf4017a5745e5a024771ae123d77b';
const GPCK_TYPE_ID = 'c71ac4f342354c1d82da3ccfae274786';

// Ingredient Type IDs
const IN_TYPE_ID = 'b1bb9b33cdd247dfaf02ad98506c39eb';
const MIN_TYPE_ID = 'f0250a1cc9e8431980b3e9d7661e08f9';
const PIN_TYPE_ID = '4ba36be2740b4f36aa7c31512869bb3c';

const NDCS_RELATION_ID = '199c04685b3c49d3b09cdb32a40459cc';
const BLACKLIST_PATH = 'public/data/ingredient-blacklist.json';

async function gqlQuery(query: string) {
  const res = await fetch(GEO_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) {
    throw new Error('HTTP ' + res.status + ': ' + await res.text());
  }
  const json = await res.json();
  if (json.errors) {
    throw new Error('GraphQL errors: ' + JSON.stringify(json.errors, null, 2));
  }
  return json.data;
}

// Step 1: Get all products (SCD/SBD/BPCK/GPCK) with NDC check AND full relations
async function getProductsAndRelations() {
  const ndcProductIds = new Set<string>();
  const allRelations = new Map<string, Array<string>>();
  let total = 0;

  const productTypes = [
    { id: SCD_TYPE_ID, name: 'SCD' },
    { id: SBD_TYPE_ID, name: 'SBD' },
    { id: BPCK_TYPE_ID, name: 'BPCK' },
    { id: GPCK_TYPE_ID, name: 'GPCK' },
  ];

  for (const ptype of productTypes) {
    console.log('  Scanning ' + ptype.name + ' products...');
    let after: string | null = null;
    let page = 0;

    while (true) {
      const afterClause = after ? ', after: "' + after + '"' : '';
      const query = '{ entitiesConnection(spaceId: "' + SPACE_ID + '", typeId: "' + ptype.id + '", first: ' + PAGE_SIZE + afterClause + ') { edges { node { id name ndcs: relations(filter: { typeId: { in: ["' + NDCS_RELATION_ID + '"] } }, first: 5) { nodes { toEntity { id } } } allRels: relations(first: 50) { nodes { toEntity { id } } } } } pageInfo { hasNextPage endCursor } } }';

      const data = await gqlQuery(query);
      const conn = data.entitiesConnection;
      const edges = conn.edges;

      for (const edge of edges) {
        total++;
        const node = edge.node;

        const ndcNodes = node.ndcs?.nodes ?? [];
        if (ndcNodes.length > 0) {
          ndcProductIds.add(node.id);
        }

        const relNodes = node.allRels?.nodes ?? [];
        const rels: Array<string> = [];
        for (const rel of relNodes) {
          if (rel.toEntity && rel.toEntity.id) {
            rels.push(rel.toEntity.id);
          }
        }
        allRelations.set(node.id, rels);
      }

      page++;
      if (page % 20 === 0 || !conn.pageInfo.hasNextPage) {
        console.log('    ' + ptype.name + ' page ' + page + ': ' + ndcProductIds.size + ' with NDCs, ' + allRelations.size + ' total products');
      }

      if (!conn.pageInfo.hasNextPage) break;
      after = conn.pageInfo.endCursor;
    }
  }

  console.log('Found ' + ndcProductIds.size + ' products with NDCs (out of ' + total + ' total)');
  return { ndcProductIds, allRelations, total };
}

// Step 2: Get all ingredients with ALL their relations
async function getIngredientsWithRelations(ndcProductIds: Set<string>, allRelations: Map<string, Array<string>>) {
  const allIngredients = new Map<string, { id: string; name: string; typeName: string }>();
  const directlyConnected = new Set<string>();

  const ingredientTypes = [
    { id: IN_TYPE_ID, name: 'IN' },
    { id: MIN_TYPE_ID, name: 'MIN' },
    { id: PIN_TYPE_ID, name: 'PIN' },
  ];

  for (const itype of ingredientTypes) {
    console.log('\n  Fetching ' + itype.name + ' entities with ALL relations...');
    let after: string | null = null;
    let page = 0;

    while (true) {
      const afterClause = after ? ', after: "' + after + '"' : '';
      const query = '{ entitiesConnection(spaceId: "' + SPACE_ID + '", typeId: "' + itype.id + '", first: ' + PAGE_SIZE + afterClause + ') { edges { node { id name rels: relations(first: 50) { nodes { toEntity { id } } } } } pageInfo { hasNextPage endCursor } } }';

      const data = await gqlQuery(query);
      const conn = data.entitiesConnection;
      const edges = conn.edges;

      for (const edge of edges) {
        const node = edge.node;
        allIngredients.set(node.id, { id: node.id, name: node.name, typeName: itype.name });

        const relNodes = node.rels?.nodes ?? [];
        const rels: Array<string> = [];
        let hasDirectNDC = false;

        for (const rel of relNodes) {
          const toEntity = rel.toEntity;
          if (toEntity && toEntity.id) {
            rels.push(toEntity.id);
            if (ndcProductIds.has(toEntity.id)) {
              hasDirectNDC = true;
            }
          }
        }

        allRelations.set(node.id, rels);
        if (hasDirectNDC) {
          directlyConnected.add(node.id);
        }
      }

      page++;
      if (page % 5 === 0 || !conn.pageInfo.hasNextPage) {
        console.log('    ' + itype.name + ' page ' + page + ': ' + allIngredients.size + ' ingredients, ' + directlyConnected.size + ' directly connected');
      }

      if (!conn.pageInfo.hasNextPage) break;
      after = conn.pageInfo.endCursor;
    }
  }

  console.log('\nFound ' + allIngredients.size + ' total ingredients');
  console.log(directlyConnected.size + ' directly connected to NDC products');
  return { allIngredients, directlyConnected };
}

// Step 3: BFS through unified graph (products AND ingredients)
function findTransitivelyConnected(
  allRelations: Map<string, Array<string>>,
  ndcProductIds: Set<string>
) {
  const connected = new Set<string>(ndcProductIds);

  console.log('\n  BFS Round 0 (NDC products): ' + connected.size + ' connected');

  let round = 0;
  let changed = true;

  while (changed) {
    changed = false;
    round++;

    for (const [entityId, rels] of allRelations) {
      if (connected.has(entityId)) continue;

      for (const toId of rels) {
        if (connected.has(toId)) {
          connected.add(entityId);
          changed = true;
          break;
        }
      }
    }

    if (changed) {
      console.log('  BFS Round ' + round + ': ' + connected.size + ' connected');
    }
  }

  console.log('Transitive closure complete: ' + connected.size + ' connected (after ' + round + ' rounds)');
  return { connected, rounds: round };
}

function loadExistingBlacklist(): Set<string> {
  if (fs.existsSync(BLACKLIST_PATH)) {
    try {
      const existing = JSON.parse(fs.readFileSync(BLACKLIST_PATH, 'utf-8'));
      const set = new Set(existing.map((s: string) => s.toLowerCase().trim()));
      console.log('Loaded existing blacklist: ' + set.size + ' entries from ' + BLACKLIST_PATH);
      return set;
    } catch (e) {
      console.warn('  Warning: Could not parse existing blacklist: ' + e);
    }
  } else {
    console.log('  No existing blacklist found at ' + BLACKLIST_PATH);
  }
  return new Set();
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const merge = args.includes('--merge');
  const outputIdx = args.indexOf('--output');
  const outputPath = outputIdx >= 0 ? args[outputIdx + 1] : 'disconnected-ingredients.json';

  console.log('='.repeat(70));
  console.log('  Find Disconnected Ingredients (IN/MIN/PIN not linked to NDC products)');
  console.log('  Supports multi-hop: IN->SCD->GPCK->NDC, IN->MIN->SCD->NDC, etc.');
  console.log('='.repeat(70));
  console.log('  Space: ' + SPACE_ID);
  console.log('  API:   ' + GEO_API);
  console.log('  Mode:  ' + (dryRun ? 'DRY RUN' : merge ? 'MERGE' : 'OUTPUT FILE'));
  console.log('');

  console.log('Loading existing blacklist...');
  const existingBlacklist = loadExistingBlacklist();

  console.log('\nStep 1: Fetching ALL products (SCD/SBD/BPCK/GPCK) with NDCs and relations...');
  const { ndcProductIds, allRelations, total: totalProducts } = await getProductsAndRelations();

  console.log('\nStep 2: Fetching all IN/MIN/PIN entities with ALL relations...');
  const { allIngredients, directlyConnected } = await getIngredientsWithRelations(ndcProductIds, allRelations);

  console.log('\nStep 3: BFS through unified graph (products + ingredients)...');
  const { connected: allConnectedIds, rounds } = findTransitivelyConnected(allRelations, ndcProductIds);

  console.log('\nStep 4: Identifying disconnected ingredients...');
  const disconnected: Array<{ id: string; name: string; typeName: string }> = [];
  for (const [id, ing] of allIngredients) {
    if (!allConnectedIds.has(id)) {
      disconnected.push(ing);
    }
  }

  const byType: Record<string, number> = {};
  for (const ing of disconnected) {
    byType[ing.typeName] = (byType[ing.typeName] ?? 0) + 1;
  }

  console.log('\n' + '-'.repeat(70));
  console.log('  RESULTS');
  console.log('-'.repeat(70));
  console.log('  Total products scanned:              ' + totalProducts);
  console.log('  Products with NDCs:                  ' + ndcProductIds.size);
  console.log('  Total ingredients (IN/MIN/PIN):       ' + allIngredients.size);
  console.log('  Directly connected to NDC products:  ' + directlyConnected.size);
  console.log('  Connected (incl. multi-hop):         ' + allConnectedIds.size + ' (after ' + rounds + ' BFS rounds)');
  console.log('  DISCONNECTED (blacklist candidates): ' + disconnected.length);
  console.log('-'.repeat(70));
  console.log('  Disconnected breakdown by type:');
  for (const [type, count] of Object.entries(byType)) {
    console.log('    ' + type + ': ' + count);
  }
  console.log('-'.repeat(70));

  console.log('\nSample disconnected ingredients (first 50):');
  console.log('-'.repeat(70));
  for (const ing of disconnected.slice(0, 50)) {
    console.log('  [' + ing.typeName + '] ' + ing.name + '  (' + ing.id + ')');
  }
  if (disconnected.length > 50) {
    console.log('  ... and ' + (disconnected.length - 50) + ' more');
  }
  console.log('');

  const disconnectedNames = disconnected
    .map(ing => ing.name.toLowerCase().trim())
    .filter(name => name.length > 0);

  const uniqueNames = [...new Set(disconnectedNames)];
  const newCandidates = uniqueNames.filter(n => !existingBlacklist.has(n));
  const alreadyBlacklisted = uniqueNames.filter(n => existingBlacklist.has(n));

  console.log('Unique blacklist name candidates:     ' + uniqueNames.length);
  console.log('Already in existing blacklist:         ' + alreadyBlacklisted.length);
  console.log('NEW candidates (not yet blacklisted):  ' + newCandidates.length + '\n');

  if (alreadyBlacklisted.length > 0 && alreadyBlacklisted.length <= 30) {
    console.log('Already blacklisted (will be skipped):');
    for (const name of alreadyBlacklisted) {
      console.log('  (skip) ' + name);
    }
    console.log('');
  }

  if (dryRun) {
    console.log('[DRY RUN] Not writing any files.');
    console.log('Would ' + (merge ? 'merge' : 'write') + ' ' + newCandidates.length + ' NEW ingredient names.');
    console.log('(' + alreadyBlacklisted.length + ' already in blacklist would be skipped)');
    return;
  }

  if (merge) {
    let existing: string[] = [];
    if (fs.existsSync(BLACKLIST_PATH)) {
      existing = JSON.parse(fs.readFileSync(BLACKLIST_PATH, 'utf-8'));
    }
    const existingSet = new Set(existing.map(s => s.toLowerCase().trim()));
    const newEntries = newCandidates.filter(n => !existingSet.has(n));
    const merged = [...new Set([...existing, ...newCandidates])].sort();
    fs.writeFileSync(BLACKLIST_PATH, JSON.stringify(merged, null, 2) + '\n');
    console.log('Merged into ' + BLACKLIST_PATH);
    console.log('  Previous blacklist size: ' + existing.length);
    console.log('  New blacklist size:      ' + merged.length);
    console.log('  New entries added:       ' + newEntries.length);
    if (newEntries.length > 0 && newEntries.length <= 50) {
      console.log('  New entries:');
      for (const name of newEntries) {
        console.log('    + ' + name);
      }
    }
  } else {
    const output = {
      generatedAt: new Date().toISOString(),
      summary: {
        totalProductsScanned: totalProducts,
        productsWithNDCs: ndcProductIds.size,
        totalIngredients: allIngredients.size,
        directlyConnected: directlyConnected.size,
        transitivelyConnected: allConnectedIds.size,
        bfsRounds: rounds,
        disconnected: disconnected.length,
        uniqueBlacklistNames: uniqueNames.length,
        alreadyBlacklisted: alreadyBlacklisted.length,
        newCandidates: newCandidates.length,
        breakdownByType: byType,
      },
      ingredients: disconnected.map(ing => ({
        id: ing.id,
        name: ing.name,
        type: ing.typeName,
      })),
      blacklistNames: uniqueNames,
      newCandidates: newCandidates,
      alreadyBlacklisted: alreadyBlacklisted,
    };
    fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
    console.log('Wrote ' + disconnected.length + ' disconnected ingredients to ' + outputPath);
    console.log('  Blacklist-format names: ' + uniqueNames.length);
    console.log('  NEW candidates:         ' + newCandidates.length);
  }

  console.log('\nNext steps:');
  console.log('  1. Review the disconnected ingredients list');
  console.log('  2. Re-run with --merge to add new candidates to ingredient-blacklist.json');
  console.log('  3. Run: npm run build:ndc-index');
  console.log('  4. Run: npm run build');
  console.log('  5. Run: sudo systemctl restart pharma-frontend.service');
}

main().catch(err => {
  console.error('FATAL:', err);
  process.exit(1);
});
