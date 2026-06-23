#!/usr/bin/env python3
"""
build_exact_rxcui_index.py

Build index using exact rxcui matches (US rxcui = CA rxcui).
This ensures identical drug, strength, form, and route.
"""
import json, csv
from pathlib import Path
from collections import defaultdict

BASE = Path("/mnt/fast_raid/server_projects/Geo/graph_workshop")
CA_FILE = BASE / "scripts/production/geo-ingestor/canada/data_to_publish/canada_rxnorm_v2.jsonl"
NDC_MAP = BASE / "data/raw_data/ndc_to_rxcui.json"
OUT = BASE / "data/raw_data/exact_rxcui_index.csv"

# Load Canadian products with exact rxcui
print("Loading Canadian products...")
ca_products = {}
with open(CA_FILE) as f:
    for line in f:
        rec = json.loads(line)
        rxcui = rec.get("rxcui")
        if rxcui:
            ca_products[rxcui] = {
                "name": rec.get("rx_name"),
                "display_name": rec.get("display_name"),
                "dins": [d["din"] for d in rec.get("dins", [])],
                "parent_rxcui": rec.get("parent_rxcui"),
            }

print(f"  {len(ca_products)} CA products with rxcui")

# Load US pricing
print("Loading US pricing...")
us_pricing = json.load(open(BASE / "scripts/production/pricing/data/US/nadac_pricing_report.json"))["pricing"]
ndc_to_price = {p["ndc11"]: p for p in us_pricing}

# Load rxcui to NDC mapping
rxcui_to_ndcs = {}
for rxcui, entries in json.load(open(NDC_MAP))["rxcui_to_ndc_entries"].items():
    rxcui_to_ndcs[rxcui] = [e["ndc11_no_hyphens"] for e in entries if e.get("ndc11_no_hyphens")]

# Load Canadian provincial pricing
print("Loading Canadian pricing...")
bc = {r["din"]: r for r in json.load(open(BASE / "scripts/production/pricing/data/Canada/bc_pharmacare/bc_pharmacare_plan_i_pricing.json"))["records"] if r.get("effective_price")}
ns = {r["din"]: r for r in json.load(open(BASE / "scripts/production/pricing/data/Canada/nova_scotia_data/nova_scotia_pharmacare.json"))["records"] if r.get("effective_price")}
odb = {r["din"]: r for r in json.load(open(BASE / "scripts/production/pricing/data/Canada/ontario_odb/ontario_odb_formulary.json"))["records"] if r.get("individual_price")}

# Match and build pairs
print("Building exact matches...")
pairs = []
for rxcui, ca_prod in ca_products.items():
    if rxcui not in rxcui_to_ndcs:
        continue
    
    # Get US pricing
    us_ndcs = rxcui_to_ndcs[rxcui]
    us_prices = []
    for ndc in us_ndcs:
        if ndc in ndc_to_price:
            us_prices.append(ndc_to_price[ndc]["unit_price"])
    
    if not us_prices:
        continue
    
    us_best = min(us_prices)
    
    # Get Canadian pricing
    ca_prices = []
    for din in ca_prod["dins"]:
        if din in bc:
            ca_prices.append(("BC", bc[din]["effective_price"]))
        if din in ns:
            ca_prices.append(("NS", ns[din]["effective_price"]))
        if din in odb:
            ca_prices.append(("ODB", odb[din]["individual_price"]))
    
    if not ca_prices:
        continue
    
    ca_best = min(ca_prices, key=lambda x: x[1])
    sources = "+".join(sorted(set(s for s, _ in ca_prices)))
    
    pairs.append({
        "rxcui": rxcui,
        "name": ca_prod["name"],
        "parent_rxcui": ca_prod["parent_rxcui"],
        "us_price": us_best,
        "ca_price": ca_best[1],
        "ca_source": ca_best[0],
        "all_sources": sources,
        "dins": ca_prod["dins"],
        "ndcs": us_ndcs[:3],
    })

print(f"  {len(pairs)} exact matches with pricing on both sides")

# Deduplicate by parent and select top 100
pairs.sort(key=lambda x: x["us_price"])  # Sort by US price ascending

selected = []
seen_parents = set()
for p in pairs:
    if p["parent_rxcui"] not in seen_parents:
        selected.append(p)
        seen_parents.add(p["parent_rxcui"])

print(f"  {len(selected)} unique ingredients")

# Write
with open(OUT, "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["rank", "drug", "rxcui", "us_price", "ca_price", "ca_source", "sources", "ndcs", "dins"])
    for i, p in enumerate(selected[:100], 1):
        writer.writerow([
            i, p["name"], p["rxcui"],
            f"{p['us_price']:.4f}", f"{p['ca_price']:.4f}",
            p["ca_source"], p["all_sources"],
            "|".join(p["ndcs"]), "|".join(p["dins"][:5])
        ])

print(f"\nOutput: {OUT}")
print(f"\nSample (first 5):")
for p in selected[:5]:
    print(f"  {p['name'][:40]:<40} US:${p['us_price']:.4f} CA:${p['ca_price']:.4f}")
