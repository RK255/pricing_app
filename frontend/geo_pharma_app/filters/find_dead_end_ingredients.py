#!/usr/bin/env python3
"""
Find ingredient entities (IN, MIN, PIN) with no SCD/SBD product relations.
Run from repo root: python3 filters/find_dead_end_ingredients.py
"""

import json, os, sys
import requests

GEO_API  = 'https://testnet-api.geobrowser.io/graphql'
SPACE_ID = 'e8173628fb65f0957475a58933040614'

SCD_ID = 'c1617a1e32844adeb5ff4c4445dc2ba6'
SBD_ID = 'da89d8e2f052468f92ae5e8557ff1e78'

TYPES = [
    {'id': 'b1bb9b33cdd247dfaf02ad98506c39eb', 'label': 'IN'},
    {'id': 'f0250a1cc9e8431980b3e9d7661e08f9', 'label': 'MIN'},
    {'id': '4ba36be2740b4f36aa7c31512869bb3c', 'label': 'PIN'},
]

def gql(query):
    r = requests.post(GEO_API, json={'query': query}, timeout=30)
    r.raise_for_status()
    data = r.json()
    if 'errors' in data:
        raise Exception(data['errors'][0].get('message', 'GraphQL error'))
    return data['data']

def find_dead_ends(type_id, label):
    dead_ends = []
    cursor    = None
    more      = True
    page      = 0
    total     = 0

    while more:
        after = f', after: "{cursor}"' if cursor else ''
        query = f"""{{
            entitiesConnection(spaceId: "{SPACE_ID}", typeId: "{type_id}", first: 200{after}) {{
                edges {{
                    node {{
                        id
                        name
                        relations(
                            filter: {{ typeId: {{ in: ["{SCD_ID}", "{SBD_ID}"] }} }}
                            first: 1
                        ) {{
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
            total += 1
            node = edge['node']
            has_products = len((node.get('relations') or {}).get('nodes') or []) > 0
            if not has_products:
                dead_ends.append(node['name'].lower().strip())

        more   = conn['pageInfo']['hasNextPage']
        cursor = conn['pageInfo'].get('endCursor')
        page  += 1
        print(f'\r  {label}: page {page} — {len(dead_ends)}/{total} dead ends   ',
              end='', flush=True)

    print()
    return dead_ends

def main():
    blacklist_path = os.path.join('public', 'data', 'ingredient-blacklist.json')
    existing = []
    try:
        with open(blacklist_path) as f:
            existing = json.load(f)
        print(f'Existing blacklist: {len(existing)} entries\n')
    except FileNotFoundError:
        print('No existing blacklist found.\n')

    existing_set = {s.lower() for s in existing}

    print('Scanning for dead-end ingredients (no SCD/SBD products)...\n')

    results = {}
    for t in TYPES:
        results[t['label']] = find_dead_ends(t['id'], t['label'])

    # Per-type report
    for t in TYPES:
        label        = t['label']
        new_for_type = sorted(n for n in results[label] if n not in existing_set)
        print(f'\n{"=" * 55}')
        print(f'{label} DEAD ENDS — new candidates: {len(new_for_type)}')
        print('=' * 55)
        for n in new_for_type:
            print(f'  "{n}"')

    # Combined
    all_new = sorted({
        name
        for label_results in results.values()
        for name in label_results
        if name not in existing_set
    })

    print(f'\n{"=" * 55}')
    print(f'TOTAL NEW DEAD-END CANDIDATES: {len(all_new)}')
    print('=' * 55)

    out_path = os.path.join('public', 'data', 'ingredient-deadends-candidates.json')
    with open(out_path, 'w') as f:
        json.dump(all_new, f, indent=2)

    print(f'\n✅  Written to {out_path}')
    print('Review, then merge into ingredient-blacklist.json and rerun:')
    print('  npx tsx filters/build-ndc-index.ts public/product-ndc-index.json\n')

if __name__ == '__main__':
    main()
