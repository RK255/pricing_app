#!/usr/bin/env python3
"""
Find redundant PINs (salt forms with parent IN that has products)
and dead-end ingredients (no connected products) for blacklist expansion.

Methodology:
1. Load NDC index → valid product entity IDs (SCD/SBD with Set IDs + Canadian CGD/CBD with DINs)
2. Query Geo for all IN/MIN/PIN entities with their relations
3. BFS: find ingredients connected (directly or transitively through other ingredients) to valid products
4. Dead-end ingredients = not connected to any valid product
5. For dead-end PINs, strip salt suffixes to find parent INs with products → redundant PINs
6. Cross-reference against existing blacklist
7. Output JSON file

Run from repo root:
  python3 filters/find-redundant-ingredients.py
"""

import json
import os
import sys
import time
from collections import defaultdict

try:
    import requests
except ImportError:
    print("ERROR: 'requests' module not found. Install with: pip install requests")
    sys.exit(1)

GEO_API = 'https://testnet-api.geobrowser.io/graphql'
SPACE_ID = 'e8173628fb65f0957475a58933040614'

# Ingredient type IDs
IN_TYPE_ID = 'b1bb9b33cdd247dfaf02ad98506c39eb'
MIN_TYPE_ID = 'f0250a1cc9e8431980b3e9d7661e08f9'
PIN_TYPE_ID = '4ba36be2740b4f36aa7c31512869bb3c'

PAGE_SIZE = 200
RELATION_LIMIT = 200  # max relations to fetch per entity
API_DELAY = 0.05  # delay between API calls (seconds)

# Salt suffixes to strip for PIN → IN matching
# Sorted by length descending to match longer compound suffixes first
SALT_SUFFIXES = sorted(set([
    'hydrochloride', 'hydrobromide', 'sulfate', 'sulfonate', 'sodium',
    'potassium', 'calcium', 'magnesium', 'mesylate', 'maleate', 'fumarate',
    'tartrate', 'citrate', 'acetate', 'propionate', 'butyrate', 'valerate',
    'stearate', 'palmitate', 'oleate', 'laurate', 'myristate', 'caprate',
    'caprylate', 'caproate', 'formate', 'oxalate', 'malonate', 'succinate',
    'glutarate', 'adipate', 'pimelate', 'suberate', 'azelate', 'sebacate',
    'undecanoate', 'tridecanoate', 'pentadecanoate', 'heptadecanoate',
    'elaidate', 'vaccenate', 'linoleate', 'linolenate', 'arachidate',
    'behenate', 'lignocerate', 'cerotate', 'montanate', 'melissate',
    'isobutyrate', 'isovalerate', 'isocaproate',
    'monohydrate', 'dihydrate', 'trihydrate', 'anhydrous',
    'usp', 'bp', 'ph eur',
    # Additional common salt forms not in the original list
    'phosphate', 'nitrate', 'bromide', 'chloride', 'iodide', 'hydrate',
    'hydrochloride monohydrate', 'hydrochloride dihydrate',
    'besylate', 'tosylate', 'napsylate', 'camphorsulfonate',
    'esylate', 'edisylate', 'napadisylate', 'camsylate',
    'benzathine', 'procaine', 'choline', 'ethanolamine',
    'pamoate', 'polygalacturonate', 'subcarbonate', 'carbonate',
    'bicarbonate', 'hydroxide', 'oxide', 'sulfide',
]), key=len, reverse=True)


def gql(query, retries=3):
    """Execute a GraphQL query with retry logic."""
    for attempt in range(retries):
        try:
            r = requests.post(GEO_API, json={'query': query}, timeout=60)
            r.raise_for_status()
            data = r.json()
            if 'errors' in data:
                err_msg = data['errors'][0].get('message', 'GraphQL error')
                if attempt < retries - 1:
                    print(f'\n  API error (attempt {attempt+1}/{retries}): {err_msg}, retrying...')
                    time.sleep(2)
                    continue
                raise Exception(err_msg)
            return data['data']
        except requests.exceptions.RequestException as e:
            if attempt < retries - 1:
                print(f'\n  Network error (attempt {attempt+1}/{retries}): {e}, retrying...')
                time.sleep(2)
                continue
            raise
    raise Exception('Max retries exceeded')


def fetch_all_ingredients():
    """Fetch all IN/MIN/PIN entities with their relations."""
    all_ingredients = {}  # entity_id → {id, name, type, relations: [entity_id, ...]}

    type_map = [
        (IN_TYPE_ID, 'IN'),
        (MIN_TYPE_ID, 'MIN'),
        (PIN_TYPE_ID, 'PIN'),
    ]

    for type_id, type_label in type_map:
        cursor = None
        page = 0

        while True:
            after = f', after: "{cursor}"' if cursor else ''
            query = f"""{{
                entitiesConnection(spaceId: "{SPACE_ID}", typeId: "{type_id}", first: {PAGE_SIZE}{after}) {{
                    edges {{
                        node {{
                            id
                            name
                            rels: relations(first: {RELATION_LIMIT}) {{
                                nodes {{ toEntity {{ id }} }}
                            }}
                        }}
                    }}
                    pageInfo {{ hasNextPage endCursor }}
                }}
            }}"""

            data = gql(query)
            conn = data['entitiesConnection']

            for edge in conn['edges']:
                node = edge['node']
                rel_ids = []
                for rel in (node.get('rels') or {}).get('nodes', []):
                    to_id = rel.get('toEntity', {}).get('id')
                    if to_id:
                        rel_ids.append(to_id)

                all_ingredients[node['id']] = {
                    'id': node['id'],
                    'name': node['name'],
                    'type': type_label,
                    'relations': rel_ids,
                }

            page += 1
            count = len(all_ingredients)
            print(f'\r  {type_label}: page {page} — {count} total ingredients    ', end='', flush=True)

            if not conn['pageInfo']['hasNextPage']:
                break
            cursor = conn['pageInfo'].get('endCursor')
            time.sleep(API_DELAY)

        print()

    return all_ingredients


def strip_salt_suffix(name):
    """Strip salt suffix from PIN name to guess parent IN name.
    Returns the stripped name or None if no suffix matched."""
    lower = name.lower().strip()

    # Try stripping each suffix (longer ones first due to sorting)
    for suffix in SALT_SUFFIXES:
        if lower.endswith(' ' + suffix):
            stripped = lower[: -(len(suffix) + 1)].strip()
            if stripped:
                return stripped

    # Also try stripping common salt patterns by suffix
    words = lower.split()
    if len(words) > 1:
        last_word = words[-1]
        # Common salt endings
        if last_word.endswith('ate') or last_word.endswith('ide') or last_word.endswith('ium'):
            # But avoid stripping words that are part of the drug name
            # Only strip if the remaining name has more than one word or is a known pattern
            return ' '.join(words[:-1])

    return None


def main():
    # Paths (absolute)
    base_dir = '/mnt/fast_raid/server_projects/Geo/graph_workshop/scripts/production/pricing/frontend/geo_pharma_app'
    ndc_index_path = os.path.join(base_dir, 'public', 'product-ndc-index.json')
    blacklist_path = os.path.join(base_dir, 'public', 'data', 'ingredient-blacklist.json')
    output_path = os.path.join(base_dir, 'filters', 'blacklist-candidates-v2.json')

    # Step 1: Load NDC index
    print('=' * 70)
    print('  Find Redundant PINs & Dead-End Ingredients for Blacklist Expansion')
    print('=' * 70)

    print('\nStep 1: Loading NDC index...')
    with open(ndc_index_path) as f:
        ndc_index = json.load(f)

    valid_product_ids = set(ndc_index.get('products', {}).keys())
    us_count = len(valid_product_ids)
    print(f'  US products (SCD/SBD with Set ID): {us_count}')

    # Also include Canadian products
    canadian_products = ndc_index.get('canadianProducts', {})
    valid_product_ids.update(canadian_products.keys())
    print(f'  Canadian products (CGD/CBD with DIN): {len(canadian_products)}')
    print(f'  Total valid products: {len(valid_product_ids)}')

    # Step 2: Load existing blacklist
    print('\nStep 2: Loading existing blacklist...')
    with open(blacklist_path) as f:
        existing_blacklist = json.load(f)
    existing_set = set(s.lower().strip() for s in existing_blacklist)
    print(f'  Existing blacklist: {len(existing_set)} entries')

    # Step 3: Fetch all IN/MIN/PIN entities with relations
    print('\nStep 3: Fetching all IN/MIN/PIN entities from Geo API...')
    all_ingredients = fetch_all_ingredients()
    print(f'  Total ingredients fetched: {len(all_ingredients)}')

    # Count by type
    type_counts = defaultdict(int)
    for ing in all_ingredients.values():
        type_counts[ing['type']] += 1
    for t, c in sorted(type_counts.items()):
        print(f'    {t}: {c}')

    # Step 4: BFS to find ingredients connected to valid products
    print('\nStep 4: Finding ingredients connected to valid products (BFS)...')

    # First pass: find ingredients directly connected to valid products
    connected = set()
    for ing_id, ing in all_ingredients.items():
        for rel_id in ing['relations']:
            if rel_id in valid_product_ids:
                connected.add(ing_id)
                break

    directly_connected = len(connected)
    print(f'  Directly connected to valid products: {directly_connected}')

    # BFS: find ingredients connected through other ingredients
    round_num = 0
    while True:
        round_num += 1
        new_connections = set()
        for ing_id, ing in all_ingredients.items():
            if ing_id in connected:
                continue
            for rel_id in ing['relations']:
                if rel_id in connected:
                    new_connections.add(ing_id)
                    break

        if not new_connections:
            break

        connected.update(new_connections)
        print(f'  BFS round {round_num}: +{len(new_connections)} (total connected: {len(connected)})')

    print(f'  Total connected (after {round_num} BFS rounds): {len(connected)}')

    # Step 5: Identify dead-end ingredients
    dead_end_ids = set(all_ingredients.keys()) - connected
    print(f'\nStep 5: Identifying dead-end ingredients...')
    print(f'  Dead-end ingredients: {len(dead_end_ids)}')

    # Categorize dead-ends by type
    dead_ends_by_type = defaultdict(list)
    for ing_id in dead_end_ids:
        ing = all_ingredients[ing_id]
        dead_ends_by_type[ing['type']].append(ing)

    for t in ['IN', 'MIN', 'PIN']:
        ings = dead_ends_by_type.get(t, [])
        print(f'    {t}: {len(ings)}')

    # Step 6: For dead-end PINs, find parent INs with products
    print('\nStep 6: Checking dead-end PINs for parent INs with products...')

    # Build name → set of connected ingredient IDs map (for parent IN lookup)
    # Names of ingredients that ARE connected to products
    names_with_products = defaultdict(list)  # name_lower → list of entity IDs
    for ing_id in connected:
        ing = all_ingredients[ing_id]
        names_with_products[ing['name'].lower().strip()].append(ing_id)

    # Count products per ingredient name (for redundant PIN report)
    name_to_product_count = defaultdict(int)
    for ing_id in connected:
        ing = all_ingredients[ing_id]
        count = sum(1 for rel_id in ing['relations'] if rel_id in valid_product_ids)
        name_to_product_count[ing['name'].lower().strip()] += count

    redundant_pins = []
    true_dead_end_pins = []

    for ing_id in dead_end_ids:
        ing = all_ingredients[ing_id]
        if ing['type'] != 'PIN':
            continue

        parent_name = strip_salt_suffix(ing['name'])
        if parent_name and parent_name in names_with_products:
            redundant_pins.append({
                'name': ing['name'],
                'entity_id': ing['id'],
                'parent_in': parent_name,
                'parent_in_has_products': True,
                'product_count_via_parent': name_to_product_count.get(parent_name, 0),
            })
        else:
            true_dead_end_pins.append({
                'name': ing['name'],
                'entity_id': ing['id'],
                'type': 'PIN',
                'reason': 'no connected products',
            })

    print(f'  Redundant PINs (parent IN has products): {len(redundant_pins)}')
    print(f'  True dead-end PINs (no parent IN with products): {len(true_dead_end_pins)}')

    # Dead-end INs and MINs
    dead_end_ins = []
    dead_end_mins = []
    for ing_id in dead_end_ids:
        ing = all_ingredients[ing_id]
        if ing['type'] == 'IN':
            dead_end_ins.append({
                'name': ing['name'],
                'entity_id': ing['id'],
                'type': 'IN',
                'reason': 'no connected products',
            })
        elif ing['type'] == 'MIN':
            dead_end_mins.append({
                'name': ing['name'],
                'entity_id': ing['id'],
                'type': 'MIN',
                'reason': 'no connected products',
            })

    print(f'  Dead-end INs: {len(dead_end_ins)}')
    print(f'  Dead-end MINs: {len(dead_end_mins)}')

    # Step 7: Cross-reference against existing blacklist
    print('\nStep 7: Cross-referencing against existing blacklist...')

    all_dead_end_ingredients = redundant_pins + true_dead_end_pins + dead_end_ins + dead_end_mins
    all_names = [d['name'].lower().strip() for d in all_dead_end_ingredients]
    unique_names = sorted(set(all_names))

    already_blacklisted = [n for n in unique_names if n in existing_set]
    new_candidates = [n for n in unique_names if n not in existing_set]

    print(f'  Unique dead-end ingredient names: {len(unique_names)}')
    print(f'  Already blacklisted: {len(already_blacklisted)}')
    print(f'  NEW candidates: {len(new_candidates)}')

    # Step 8: Output JSON file
    print(f'\nStep 8: Writing output to {output_path}...')

    # Sort entries
    redundant_pins.sort(key=lambda x: x['name'].lower())
    dead_end_ingredients = sorted(
        true_dead_end_pins + dead_end_ins + dead_end_mins,
        key=lambda x: x['name'].lower()
    )

    output = {
        'generated_at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        'summary': {
            'total_ingredients_scanned': len(all_ingredients),
            'ingredients_with_products': len(connected),
            'dead_end_pins': len(true_dead_end_pins) + len(redundant_pins),
            'redundant_pins': len(redundant_pins),
            'dead_end_ins': len(dead_end_ins),
            'dead_end_mins': len(dead_end_mins),
            'already_blacklisted': len(already_blacklisted),
            'new_candidates': len(new_candidates),
        },
        'redundant_pins': redundant_pins,
        'dead_end_ingredients': dead_end_ingredients,
        'new_blacklist_names': new_candidates,
    }

    with open(output_path, 'w') as f:
        json.dump(output, f, indent=2)

    file_size = os.path.getsize(output_path)
    print(f'  File size: {file_size / 1024:.1f} KB')

    # Final report
    print('\n' + '=' * 70)
    print('  FINAL REPORT')
    print('=' * 70)
    print(f'  Total ingredients scanned:         {len(all_ingredients)}')
    print(f'  Ingredients with products:         {len(connected)}')
    print(f'  Dead-end PINs (total):             {len(true_dead_end_pins) + len(redundant_pins)}')
    print(f'    - Redundant PINs (parent IN ok): {len(redundant_pins)}')
    print(f'    - True dead-end PINs:            {len(true_dead_end_pins)}')
    print(f'  Dead-end INs:                      {len(dead_end_ins)}')
    print(f'  Dead-end MINs:                     {len(dead_end_mins)}')
    print(f'  Already blacklisted (skipped):     {len(already_blacklisted)}')
    print(f'  NEW candidates for blacklist:      {len(new_candidates)}')
    print('=' * 70)

    # Sample redundant PINs (first 20)
    print(f'\n--- Sample Redundant PINs (first 20 of {len(redundant_pins)}) ---')
    for p in redundant_pins[:20]:
        print(f'  {p["name"]} → parent: {p["parent_in"]} ({p["product_count_via_parent"]} products)')

    # Sample dead-end ingredients (first 20)
    print(f'\n--- Sample Dead-End Ingredients (first 20 of {len(dead_end_ingredients)}) ---')
    for d in dead_end_ingredients[:20]:
        print(f'  [{d["type"]}] {d["name"]}')

    print(f'\n✅ Output written to: {output_path}')
    print('\nNext steps:')
    print('  1. Review the output file')
    print('  2. Merge new_blacklist_names into public/data/ingredient-blacklist.json')
    print('  3. Rebuild NDC index: npx tsx filters/build-ndc-index.ts public/product-ndc-index.json')
    print('  4. Rebuild the app: npm run build')


if __name__ == '__main__':
    main()
