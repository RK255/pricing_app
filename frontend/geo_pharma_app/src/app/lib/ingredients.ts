import { GEO_GRAPHQL_URL, SPACE_ID } from './geoConfig';

// Bumped v6 -> v7 to invalidate localStorage cache entries that were fetched
// from the old endpoint (testnet-api.geobrowser.io). Without this, users would
// see stale cached data until the 1hr TTL expired.
const CACHE_KEY  = 'geo_pharma_ingredients_v7';
const CACHE_TTL  = 60 * 60 * 1000;

export interface Ingredient {
  id:   string;
  name: string;
  kind: 'IN' | 'PIN' | 'MIN';
  parentId?: string;
}

async function gql(query: string): Promise<any> {
  const r = await fetch(GEO_GRAPHQL_URL, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ query }),
  });
  const j = await r.json();
  if (j.errors) throw new Error(j.errors[0]?.message ?? 'GraphQL error');
  return j.data;
}

async function fetchAllIngredients(): Promise<Ingredient[]> {
  const all: Ingredient[] = [];
  const seen = new Set<string>();
  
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
        all.push({ 
          id: edge.node.id, 
          name: edge.node.name.charAt(0).toUpperCase() + edge.node.name.slice(1), 
          kind: type.kind 
        });
      }
      
      more = conn.pageInfo.hasNextPage;
      cursor = conn.pageInfo.endCursor ?? null;
    }
  }
  
  return all.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
}

export async function loadIngredients(): Promise<Ingredient[]> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const { data, ts } = JSON.parse(raw);
      if (Date.now() - ts < CACHE_TTL) return data as Ingredient[];
    }
  } catch {}

  const data = await fetchAllIngredients();

  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data, ts: Date.now() }));
  } catch {}

  return data;
}

export function clearIngredientsCache() {
  try { localStorage.removeItem(CACHE_KEY); } catch {}
}

// ── Hierarchical ingredient tree ─────────────────────────────────────────────
// Groups PINs and biosimilars under their parent IN.

export const SALT_SUFFIXES: readonly string[] = [
  'hydrochloride', 'hydrobromide', 'sulfate', 'sulfonate', 'sodium', 'potassium',
  'calcium', 'magnesium', 'mesylate', 'maleate', 'fumarate', 'tartrate', 'citrate',
  'acetate', 'propionate', 'butyrate', 'valerate', 'stearate', 'palmitate', 'oleate',
  'laurate', 'myristate', 'caprate', 'caprylate', 'caproate', 'formate', 'oxalate',
  'malonate', 'succinate', 'glutarate', 'adipate', 'pimelate', 'suberate', 'azelate',
  'sebacate', 'undecanoate', 'tridecanoate', 'pentadecanoate', 'heptadecanoate',
  'elaidate', 'vaccenate', 'linoleate', 'linolenate', 'arachidate', 'behenate',
  'lignocerate', 'cerotate', 'montanate', 'melissate', 'isobutyrate', 'isovalerate',
  'isocaproate', 'monohydrate', 'dihydrate', 'trihydrate', 'anhydrous', 'liposomal',
  'polistirex', 'tebutate', 'cypionate', 'enanthate', 'decanoate', 'undecylate',
  'benzathine', 'procaine', 'penicillin g procaine', 'penicillin g benzathine',
] as const;

export interface IngredientNode {
  name:     string;
  entityId: string;
  type:     'IN' | 'MIN' | 'PIN';
  children: IngredientNode[];
  isParent: boolean;
}

/**
 * Given a flat list of ingredients, build a tree where PINs/biosimilars
 * are nested under their parent IN when one exists in the list.
 *
 * Rules:
 * 1. For each PIN, strip known salt/ester suffixes and check if the
 *    resulting stem matches an IN name in the list.
 * 2. For biosimilars (name matches `parent-xxxx` where xxxx is 4+ lowercase
 *    letters), extract the prefix and check for a matching IN.
 * 3. MINs stay at top level (no parent).
 * 4. INs with no children remain flat top-level nodes.
 */
export function buildIngredientTree(ingredients: Ingredient[]): IngredientNode[] {
  // Map IN names (lowercase) → Ingredient for fast lookup
  const inByName = new Map<string, Ingredient>();
  for (const ing of ingredients) {
    if (ing.kind === 'IN') {
      inByName.set(ing.name.toLowerCase(), ing);
    }
  }

  // Initialize all as flat nodes
  const nodeMap = new Map<string, IngredientNode>();
  const topLevel: IngredientNode[] = [];

  for (const ing of ingredients) {
    const node: IngredientNode = {
      name:     ing.name,
      entityId: ing.id,
      type:     ing.kind,
      children: [],
      isParent: false,
    };
    nodeMap.set(ing.id, node);
    topLevel.push(node);
  }

  // Try to find a parent IN for each PIN / biosimilar
  for (const ing of ingredients) {
    if (ing.kind === 'PIN') {
      const parentName = findParentINName(ing.name, inByName);
      if (parentName) {
        const parentIng = inByName.get(parentName)!;
        const parentNode = nodeMap.get(parentIng.id)!;
        const childNode  = nodeMap.get(ing.id)!;

        parentNode.children.push(childNode);
        parentNode.isParent = true;

        // Remove child from top level
        const idx = topLevel.indexOf(childNode);
        if (idx >= 0) topLevel.splice(idx, 1);
      }
    }
  }

  // Sort top-level by name, children by name
  topLevel.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  for (const node of topLevel) {
    if (node.children.length > 0) {
      node.children.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    }
  }

  return topLevel;
}

/**
 * Given a PIN/biosimilar name, try to find the parent IN name.
 * Returns the lowercase parent IN name if found, or null.
 */
function findParentINName(
  pinName: string,
  inByName: Map<string, Ingredient>,
): string | null {
  const lower = pinName.toLowerCase();

  // ── Biosimilar pattern: `parent-xxxx` where xxxx is 4+ lowercase letters ──
  const hyphenIdx = lower.lastIndexOf('-');
  if (hyphenIdx > 0) {
    const prefix = lower.substring(0, hyphenIdx);
    const suffix = lower.substring(hyphenIdx + 1);
    // Only match biosimilar convention (4+ lowercase letters after hyphen)
    if (suffix.length >= 4 && /^[a-z]+$/.test(suffix)) {
      if (inByName.has(prefix)) {
        return prefix;
      }
    }
  }

  // ── Salt/ester suffix stripping ──
  // Try stripping each known suffix (longest first for correctness)
  const sortedSuffixes = [...SALT_SUFFIXES].sort((a, b) => b.length - a.length);
  for (const suffix of sortedSuffixes) {
    // Match " <suffix>" at end of name (with leading space)
    const pattern = ' ' + suffix;
    if (lower.endsWith(pattern)) {
      const stem = lower.substring(0, lower.length - pattern.length);
      if (stem.length > 0 && inByName.has(stem)) {
        return stem;
      }
    }
    // Also match " <suffix> <something>" — try stripping suffix and everything after
    // e.g. "doxorubicin hydrochloride liposomal" → strip "liposomal" → "doxorubicin hydrochloride"
    // → strip "hydrochloride" → "doxorubicin"
    // We handle this by iterating: first strip one suffix, then try the result as a PIN
  }

  // ── Multi-suffix stripping (e.g. "doxorubicin hydrochloride liposomal") ──
  // Try progressively stripping suffixes from the end
  let current = lower;
  for (let pass = 0; pass < 3; pass++) {
    let stripped = false;
    for (const suffix of sortedSuffixes) {
      const pattern = ' ' + suffix;
      if (current.endsWith(pattern)) {
        const stem = current.substring(0, current.length - pattern.length);
        if (stem.length > 0) {
          // Check if the stem itself is an IN
          if (inByName.has(stem)) {
            return stem;
          }
          // Or check if the stem is a PIN we already found a parent for
          // (handled by the progressive stripping)
          current = stem;
          stripped = true;
          break;
        }
      }
    }
    if (!stripped) break;
  }

  return null;
}

