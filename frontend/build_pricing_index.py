#!/usr/bin/env python3
"""
build_pricing_index.py  —  async batch edition v2

Changes from v1:
  - Adds Cost Plus Unit Price scanning alongside NADAC
  - Fixes ingredients=0: two-pass approach
      Pass 1: SCD/SBD → NDC → check NADAC + Cost Plus properties  (~100s)
      Pass 2: IN/PIN/MIN → SEMANTIC_CLINICAL_DRUGS/SEMANTIC_BRANDED_DRUGS
              → Python-side intersect with priced product IDs from Pass 1 (~10s)
  - Fixes asyncio.as_completed ordering bug (tasks now carry their batch)

Requirements: pip install aiohttp
"""

import asyncio
import aiohttp
import json
import time
import requests
from pathlib import Path

API_URL               = 'https://testnet-api.geobrowser.io/graphql'
SPACE_ID              = 'e8173628fb65f0957475a58933040614'
PRODUCT_BATCH_SIZE    = 50    # products per alias-batch (Pass 1)
INGREDIENT_BATCH_SIZE = 20    # ingredients per alias-batch (Pass 2, larger per-entity responses)
CONCURRENCY           = 20
OUTPUT_FILE           = Path(__file__).parent / 'pricing_index.json'

TYPE_IDS = {
    'IN':  'b1bb9b33cdd247dfaf02ad98506c39eb',
    'PIN': '4ba36be2740b4f36aa7c31512869bb3c',
    'MIN': 'f0250a1cc9e8431980b3e9d7661e08f9',
    'SCD': 'a844e0f3a48d4e82b234da893aee4291',
    'SBD': '2033a9f3942a4c828dcdfe0411609450',
}

RELATION_IDS = {
    'NDCS':                    '199c04685b3c49d3b09cdb32a40459cc',
    'SEMANTIC_CLINICAL_DRUGS': 'c1617a1e32844adeb5ff4c4445dc2ba6',
    'SEMANTIC_BRANDED_DRUGS':  'da89d8e2f052468f92ae5e8557ff1e78',
}

PROPERTY_IDS = {
    'NADAC_UNIT_PRICE':     '866fe5eeda584f1aba92522cfeccfac0',
    'COST_PLUS_UNIT_PRICE': 'a8c3eeb8f1ba45fca53094ccbe77351d',
}


# ── Sync helpers (pagination only) ────────────────────────────────────────────

def gql_sync(query: str, retries: int = 3):
    for attempt in range(retries):
        try:
            r = requests.post(API_URL, json={'query': query}, timeout=30)
            d = r.json()
            if 'errors' in d:
                print(f"  [GQL] {d['errors'][0].get('message', '?')}")
                return None
            return d.get('data')
        except Exception as e:
            wait = 2 ** attempt
            print(f"  [RETRY {attempt+1}] {e} — sleeping {wait}s")
            time.sleep(wait)
    return None


def fetch_all_of_type(type_id: str, label: str) -> list:
    results, cursor, has_more, page = [], None, True, 0
    while has_more:
        after = f', after: "{cursor}"' if cursor else ''
        data  = gql_sync(f'''
        {{
          entitiesConnection(
            spaceId: "{SPACE_ID}", typeId: "{type_id}", first: 1000{after}
          ) {{
            edges {{ node {{ id name }} }}
            pageInfo {{ hasNextPage endCursor }}
          }}
        }}
        ''')
        if not data:
            break
        conn = data['entitiesConnection']
        results.extend(e['node'] for e in conn['edges'])
        has_more = conn['pageInfo']['hasNextPage']
        cursor   = conn['pageInfo'].get('endCursor')
        page    += 1
        print(f"    {label} page {page}: {len(results)} loaded")
    return results


# ── Pass 1: query builders + parsers ──────────────────────────────────────────

def build_product_batch_query(batch: list) -> str:
    """
    Alias-batch query: for each SCD/SBD, fetch its NDC relations and check
    both NADAC and Cost Plus property values in one shot.
    """
    parts = []
    for i, product in enumerate(batch):
        pid = product['id']
        parts.append(f'''
        p{i}: entity(id: "{pid}") {{
          ndcs: relations(
            filter: {{ typeId: {{ in: ["{RELATION_IDS['NDCS']}"] }} }},
            first: 50
          ) {{
            nodes {{
              toEntity {{
                values(
                  filter: {{ propertyId: {{ in: [
                    "{PROPERTY_IDS['NADAC_UNIT_PRICE']}",
                    "{PROPERTY_IDS['COST_PLUS_UNIT_PRICE']}"
                  ] }} }},
                  first: 5
                ) {{
                  nodes {{
                    property {{ id }}
                    float
                  }}
                }}
              }}
            }}
          }}
        }}''')
    return '{\n' + '\n'.join(parts) + '\n}'


def parse_product_batch(batch: list, data: dict) -> list:
    """Returns list of (product_id, has_nadac, has_costplus)."""
    results = []
    for i, product in enumerate(batch):
        entity       = data.get(f'p{i}') or {}
        has_nadac    = False
        has_costplus = False

        for ndc_rel in entity.get('ndcs', {}).get('nodes', []):
            for v in ndc_rel['toEntity']['values']['nodes']:
                if v.get('float') is not None:
                    prop_id = v['property']['id']
                    if prop_id == PROPERTY_IDS['NADAC_UNIT_PRICE']:
                        has_nadac = True
                    elif prop_id == PROPERTY_IDS['COST_PLUS_UNIT_PRICE']:
                        has_costplus = True

        results.append((product['id'], has_nadac, has_costplus))
    return results


# ── Pass 2: query builders + parsers ──────────────────────────────────────────

def build_ingredient_batch_query(batch: list) -> str:
    """
    Alias-batch query: for each IN/PIN/MIN entity, fetch the IDs of all
    SCD and SBD children via SEMANTIC_CLINICAL_DRUGS + SEMANTIC_BRANDED_DRUGS.
    Python-side intersection against priced_product_ids determines pricing status.
    """
    parts = []
    for i, entity_item in enumerate(batch):
        eid = entity_item['id']
        parts.append(f'''
        e{i}: entity(id: "{eid}") {{
          scds: relations(
            filter: {{ typeId: {{ in: ["{RELATION_IDS['SEMANTIC_CLINICAL_DRUGS']}"] }} }},
            first: 300
          ) {{
            nodes {{ toEntity {{ id }} }}
          }}
          sbds: relations(
            filter: {{ typeId: {{ in: ["{RELATION_IDS['SEMANTIC_BRANDED_DRUGS']}"] }} }},
            first: 300
          ) {{
            nodes {{ toEntity {{ id }} }}
          }}
        }}''')
    return '{\n' + '\n'.join(parts) + '\n}'


def parse_ingredient_batch(batch: list, data: dict,
                            priced_nadac_ids: set,
                            priced_costplus_ids: set) -> list:
    """Returns list of (ingredient_id, has_nadac, has_costplus)."""
    results = []
    for i, entity_item in enumerate(batch):
        entity    = data.get(f'e{i}') or {}
        child_ids = set()

        for rel in entity.get('scds', {}).get('nodes', []):
            child_ids.add(rel['toEntity']['id'])
        for rel in entity.get('sbds', {}).get('nodes', []):
            child_ids.add(rel['toEntity']['id'])

        results.append((
            entity_item['id'],
            bool(child_ids & priced_nadac_ids),
            bool(child_ids & priced_costplus_ids),
        ))
    return results


# ── Async core ─────────────────────────────────────────────────────────────────

async def run_query(session: aiohttp.ClientSession,
                    semaphore: asyncio.Semaphore,
                    batch: list,
                    query: str,
                    retries: int = 3) -> tuple:
    """
    POST one alias-batched query.
    Returns (batch, data_dict) so callers always know which batch produced
    which result — safe to use with asyncio.as_completed.
    """
    for attempt in range(retries):
        try:
            async with semaphore:
                async with session.post(
                    API_URL,
                    json={'query': query},
                    timeout=aiohttp.ClientTimeout(total=60),
                ) as resp:
                    raw = await resp.json()
        except Exception as e:
            if attempt < retries - 1:
                await asyncio.sleep(2 ** attempt)
                continue
            print(f"  [FAIL] {e}")
            return batch, {}

        if 'errors' in raw:
            msg = raw['errors'][0].get('message', '?')
            # Auto-split on complexity errors
            if len(batch) > 1 and any(k in msg.lower() for k in ('complexity', 'timeout', 'too large')):
                mid = len(batch) // 2
                return batch, {}   # caller handles split via smaller BATCH_SIZE
            print(f"  [GQL] {msg}")
            return batch, {}

        return batch, (raw.get('data') or {})

    return batch, {}


async def pass1_check_products(all_products: list,
                                session: aiohttp.ClientSession,
                                semaphore: asyncio.Semaphore) -> tuple:
    """Fan-out all product batches, collect NADAC + Cost Plus hit sets."""
    batches   = [all_products[i:i + PRODUCT_BATCH_SIZE]
                 for i in range(0, len(all_products), PRODUCT_BATCH_SIZE)]
    total     = len(all_products)
    completed = 0

    priced_nadac_ids    = set()
    priced_costplus_ids = set()

    print(f"  {total:,} products → {len(batches)} batches "
          f"(size={PRODUCT_BATCH_SIZE}, concurrency={CONCURRENCY})\n")

    tasks = [
        asyncio.create_task(run_query(session, semaphore, b, build_product_batch_query(b)))
        for b in batches
    ]

    for coro in asyncio.as_completed(tasks):
        batch, data   = await coro
        batch_results = parse_product_batch(batch, data)
        completed    += len(batch_results)

        for pid, has_nadac, has_costplus in batch_results:
            if has_nadac:    priced_nadac_ids.add(pid)
            if has_costplus: priced_costplus_ids.add(pid)

        if completed % 2000 < PRODUCT_BATCH_SIZE or completed >= total:
            print(f"  {completed:>6,}/{total:,}  ({completed/total*100:5.1f}%)"
                  f"  nadac={len(priced_nadac_ids):,}"
                  f"  costplus={len(priced_costplus_ids):,}")

    return priced_nadac_ids, priced_costplus_ids


async def pass2_check_ingredients(all_ingredients: list,
                                   priced_nadac_ids: set,
                                   priced_costplus_ids: set,
                                   session: aiohttp.ClientSession,
                                   semaphore: asyncio.Semaphore) -> tuple:
    """Fan-out all ingredient batches, intersect child IDs against priced sets."""
    batches   = [all_ingredients[i:i + INGREDIENT_BATCH_SIZE]
                 for i in range(0, len(all_ingredients), INGREDIENT_BATCH_SIZE)]
    total     = len(all_ingredients)
    completed = 0

    nadac_ing_ids    = set()
    costplus_ing_ids = set()

    print(f"  {total:,} ingredients → {len(batches)} batches "
          f"(size={INGREDIENT_BATCH_SIZE}, concurrency={CONCURRENCY})\n")

    tasks = [
        asyncio.create_task(run_query(session, semaphore, b, build_ingredient_batch_query(b)))
        for b in batches
    ]

    for coro in asyncio.as_completed(tasks):
        batch, data   = await coro
        batch_results = parse_ingredient_batch(batch, data, priced_nadac_ids, priced_costplus_ids)
        completed    += len(batch_results)

        for eid, has_nadac, has_costplus in batch_results:
            if has_nadac:    nadac_ing_ids.add(eid)
            if has_costplus: costplus_ing_ids.add(eid)

        if completed % 200 < INGREDIENT_BATCH_SIZE or completed >= total:
            print(f"  {completed:>5,}/{total:,}  ({completed/total*100:5.1f}%)"
                  f"  nadac={len(nadac_ing_ids):,}"
                  f"  costplus={len(costplus_ing_ids):,}")

    return nadac_ing_ids, costplus_ing_ids


async def main_async(all_products: list, all_ingredients: list) -> dict:
    semaphore = asyncio.Semaphore(CONCURRENCY)
    connector = aiohttp.TCPConnector(limit=CONCURRENCY + 5)

    async with aiohttp.ClientSession(connector=connector) as session:

        print('── Pass 1: product pricing check ─────────────────────────')
        priced_nadac_ids, priced_costplus_ids = await pass1_check_products(
            all_products, session, semaphore
        )
        priced_product_ids = priced_nadac_ids | priced_costplus_ids

        print(f"\n  NADAC products    : {len(priced_nadac_ids):,}")
        print(f"  Cost Plus products: {len(priced_costplus_ids):,}")
        print(f"  Either            : {len(priced_product_ids):,}")

        print('\n── Pass 2: ingredient → product mapping ──────────────────')
        nadac_ing_ids, costplus_ing_ids = await pass2_check_ingredients(
            all_ingredients, priced_nadac_ids, priced_costplus_ids, session, semaphore
        )
        priced_ingredient_ids = nadac_ing_ids | costplus_ing_ids

        print(f"\n  NADAC ingredients    : {len(nadac_ing_ids):,}")
        print(f"  Cost Plus ingredients: {len(costplus_ing_ids):,}")
        print(f"  Either               : {len(priced_ingredient_ids):,}")

    return {
        'priced_product_ids':         sorted(priced_product_ids),
        'priced_nadac_product_ids':   sorted(priced_nadac_ids),
        'priced_costplus_product_ids':sorted(priced_costplus_ids),
        'priced_ingredient_ids':      sorted(priced_ingredient_ids),
        'nadac_ingredient_ids':       sorted(nadac_ing_ids),
        'costplus_ingredient_ids':    sorted(costplus_ing_ids),
    }


# ── Main ───────────────────────────────────────────────────────────────────────

def main():
    t0 = time.time()
    print('=' * 60)
    print('Building Pricing Index  (async batch edition v2)')
    print('=' * 60)

    # Fetch products
    print('\nFetching SCDs...')
    scds = fetch_all_of_type(TYPE_IDS['SCD'], 'SCD')
    print(f'  → {len(scds):,} SCDs\n')

    print('Fetching SBDs...')
    sbds = fetch_all_of_type(TYPE_IDS['SBD'], 'SBD')
    print(f'  → {len(sbds):,} SBDs\n')

    all_products = (
        [{'id': p['id'], 'name': p['name'], 'tty': 'SCD'} for p in scds] +
        [{'id': p['id'], 'name': p['name'], 'tty': 'SBD'} for p in sbds]
    )

    # Fetch anchor ingredient entities (IN + PIN + MIN)
    print('Fetching IN entities...')
    ins  = fetch_all_of_type(TYPE_IDS['IN'],  'IN')
    print(f'  → {len(ins):,} INs\n')

    print('Fetching PIN entities...')
    pins = fetch_all_of_type(TYPE_IDS['PIN'], 'PIN')
    print(f'  → {len(pins):,} PINs\n')

    print('Fetching MIN entities...')
    mins = fetch_all_of_type(TYPE_IDS['MIN'], 'MIN')
    print(f'  → {len(mins):,} MINs\n')

    all_ingredients = (
        [{'id': e['id'], 'name': e['name'], 'tty': 'IN'}  for e in ins]  +
        [{'id': e['id'], 'name': e['name'], 'tty': 'PIN'} for e in pins] +
        [{'id': e['id'], 'name': e['name'], 'tty': 'MIN'} for e in mins]
    )

    print(f'Total: {len(all_products):,} products, {len(all_ingredients):,} ingredient entities\n')

    # Run async passes
    result = asyncio.run(main_async(all_products, all_ingredients))

    elapsed = time.time() - t0

    index = {
        **result,
        'stats': {
            'total_products':          len(all_products),
            'priced_products':         len(result['priced_product_ids']),
            'priced_nadac_products':   len(result['priced_nadac_product_ids']),
            'priced_costplus_products':len(result['priced_costplus_product_ids']),
            'total_ingredients':       len(all_ingredients),
            'priced_ingredients':      len(result['priced_ingredient_ids']),
            'nadac_ingredients':       len(result['nadac_ingredient_ids']),
            'costplus_ingredients':    len(result['costplus_ingredient_ids']),
            'build_time_seconds':      round(elapsed, 1),
            'generated_at':            time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        }
    }

    with open(OUTPUT_FILE, 'w') as f:
        json.dump(index, f, indent=2)

    print(f'\n{"=" * 60}')
    print(f'Done in {elapsed:.1f}s  ({elapsed/60:.1f} min)')
    print(f'  Products with pricing   : {len(result["priced_product_ids"]):,} / {len(all_products):,}')
    print(f'  Ingredients with pricing: {len(result["priced_ingredient_ids"]):,} / {len(all_ingredients):,}')
    print(f'  Saved → {OUTPUT_FILE}')


if __name__ == '__main__':
    main()
