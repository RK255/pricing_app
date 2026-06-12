const GEO_API    = 'https://testnet-api.geobrowser.io/graphql';
const SPACE_ID   = 'e8173628fb65f0957475a58933040614';
const CACHE_KEY  = 'geo_pharma_ingredients_v6';
const CACHE_TTL  = 60 * 60 * 1000;

export interface Ingredient {
  id:   string;
  name: string;
  kind: 'IN' | 'PIN' | 'MIN';
  parentId?: string;
}

async function gql(query: string): Promise<any> {
  const r = await fetch(GEO_API, {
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
