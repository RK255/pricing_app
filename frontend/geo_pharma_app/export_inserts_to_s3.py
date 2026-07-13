#!/usr/bin/env python3
"""
export_inserts_to_s3.py
Exports all package inserts from local Redis (via FastAPI server) to S3
as individual JSON files for CloudFront serving.

Usage:
    python export_inserts_to_s3.py [--dry-run] [--limit N]
"""
import os
import sys
import json
import time
import argparse
import concurrent.futures
import requests
import boto3
from redis import Redis

# ─── Config ───────────────────────────────────────────────────────────
REDIS_HOST     = 'localhost'
REDIS_PORT     = 6379
API_BASE       = 'http://localhost:8003'          # local FastAPI server
API_ENDPOINT   = '/drug/{set_id}'                  # adjust if different
S3_BUCKET      = 'geopharma-data-west'
S3_PREFIX      = 'inserts'
S3_REGION      = 'us-west-2'
MAX_WORKERS    = 20
REQUEST_TIMEOUT = 30
CACHE_CONTROL  = 'public, max-age=86400'           # 24h at edge
# ──────────────────────────────────────────────────────────────────────

def get_all_set_ids():
    """Scan Redis for all set_id:* keys and extract the setId values."""
    r = Redis(host=REDIS_HOST, port=REDIS_PORT, decode_responses=True)
    set_ids = []
    cursor = 0
    while True:
        cursor, keys = r.scan(cursor=cursor, match='set_id:*', count=2000)
        set_ids.extend(k.replace('set_id:', '') for k in keys)
        if cursor == 0:
            break
    return sorted(set_ids)

def fetch_insert(set_id):
    """Fetch a single formatted insert from the local FastAPI server."""
    url = f"{API_BASE}{API_ENDPOINT}".replace('{set_id}', set_id)
    resp = requests.get(url, timeout=REQUEST_TIMEOUT)
    resp.raise_for_status()
    return resp.json()

def upload_to_s3(s3, set_id, data):
    """Upload a single insert JSON to S3."""
    s3.put_object(
        Bucket=S3_BUCKET,
        Key=f"{S3_PREFIX}/{set_id}.json",
        Body=json.dumps(data, ensure_ascii=False).encode('utf-8'),
        ContentType='application/json',
        CacheControl=CACHE_CONTROL,
    )

def process_one(s3, set_id, dry_run=False):
    """Fetch + upload a single insert. Returns (set_id, success, error_or_None)."""
    try:
        data = fetch_insert(set_id)
        if not dry_run:
            upload_to_s3(s3, set_id, data)
        return set_id, True, None
    except Exception as e:
        return set_id, False, str(e)

def main():
    parser = argparse.ArgumentParser(description='Export Redis inserts to S3')
    parser.add_argument('--dry-run', action='store_true', help='Fetch only, no S3 upload')
    parser.add_argument('--limit', type=int, default=None, help='Only process N inserts (for testing)')
    args = parser.parse_args()

    print("Scanning Redis for setIds...")
    set_ids = get_all_set_ids()
    print(f"Found {len(set_ids):,} setIds")

    if args.limit:
        set_ids = set_ids[:args.limit]
        print(f"Limited to {len(set_ids)} for testing")

    s3 = boto3.client('s3', region_name=S3_REGION)
    success, failed = 0, []
    start = time.time()

    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        futures = {
            executor.submit(process_one, s3, sid, args.dry_run): sid
            for sid in set_ids
        }
        for i, future in enumerate(concurrent.futures.as_completed(futures), 1):
            sid, ok, err = future.result()
            if ok:
                success += 1
            else:
                failed.append((sid, err))
            if i % 1000 == 0:
                elapsed = time.time() - start
                rate = i / elapsed
                eta = (len(set_ids) - i) / rate
                print(f"  {i:,}/{len(set_ids):,} | {success:,} ok | {len(failed)} fail | "
                      f"{rate:.0f}/s | ETA {eta/60:.1f}m")

    elapsed = time.time() - start
    print(f"\n{'='*60}")
    print(f"Done in {elapsed/60:.1f} minutes")
    print(f"  Success: {success:,}")
    print(f"  Failed:  {len(failed)}")
    print(f"  Rate:    {len(set_ids)/elapsed:.0f} inserts/sec")

    if failed:
        with open('failed_inserts.json', 'w') as f:
            json.dump(failed, f, indent=2)
        print(f"  Failed setIds written to failed_inserts.json")

if __name__ == '__main__':
    main()
