#!/usr/bin/env python3
"""Build set_id → entity_id index for package insert lookups"""

import redis
import json

r = redis.Redis(host='localhost', port=6379, db=0, decode_responses=True)

print("Building set_id index...")

# Get all enhanced_drugs
enhanced_drugs = r.hgetall("pharma:enhanced_drugs")
total = len(enhanced_drugs)
count = 0

for entity_id, data_json in enhanced_drugs.items():
    try:
        data = json.loads(data_json)
        set_id = data.get('set_id')
        if set_id:
            r.set(f"set_id:{set_id}", entity_id)
            count += 1
            if count % 10000 == 0:
                print(f"  Indexed {count}/{total} set_ids...")
    except Exception as e:
        print(f"Error processing {entity_id}: {e}")

print(f"\nDone! Created {count} set_id → entity_id mappings")

# Verify
test_set_id = "250c2428-c8b0-5156-697a-60cb8a45713c"
entity_id = r.get(f"set_id:{test_set_id}")
print(f"\nTest lookup:")
print(f"  set_id: {test_set_id}")
print(f"  → entity_id: {entity_id}")

if entity_id:
    sections = r.smembers(f"pharma:drug:{entity_id}:sections")
    print(f"  → {len(sections)} sections found")
