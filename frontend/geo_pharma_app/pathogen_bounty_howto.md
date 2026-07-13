# Pathogen Coverage Mapping — How-To Guide

> A step-by-step contributor guide for the Pathogen Coverage Mapping bounty.
> This guide defines the ontology structure and the 3 authoritative sources.
> **The contributor does the actual drug-to-pathogen coverage research.**

---

## Overview

This bounty adds microbiological context to the Pharma space. You will create a new Pathogen entity type, link existing antibiotic Ingredients to the organisms they treat via a Treats Pathogens relational property, and document resistant variants as standalone entities. The absence of a Treats Pathogens edge from a drug to a resistant variant IS the resistance information — the graph encodes coverage gaps structurally.

This guide tells you exactly what to build and which sources to consult. It does NOT tell you which drugs treat which bugs — that is your job as the contributor. You will research each antibiotic's coverage in DailyMed package insert Microbiology sections and record your findings.

---

## The 3 Source References

The bounty uses exactly 3 authoritative sources. Every Pathogen property and Treats Pathogens edge must trace back to one of these.

### Source 1: NCBI Taxonomy

- URL: https://www.ncbi.nlm.nih.gov/taxonomy
- Provides: canonical organism names for the Name property
- How to use: search the organism name, use the canonical binomial nomenclature that NCBI returns
- Example: search "Staphylococcus aureus" → confirms the formal name is Staphylococcus aureus
- When to use: every time you create a Pathogen entity — the Name property must match NCBI's canonical name for base species, or use the full formal clinical name for resistant variants (e.g., "Methicillin-resistant Staphylococcus aureus"), with the base species name confirmed via NCBI

### Source 2: WHO BPPL 2024

- URL: https://iris.who.int/server/api/core/bitstreams/1a41ef7e-dd24-4ce6-a9a6-1573562e7f37/content
- Provides: WHO BPPL Priority classification (Critical, High, Medium)
- How to use: look up the organism in the WHO Bacterial Priority Pathogens List (BPPL) 2024, assign the priority tier listed
- Inclusion rule: resistant variants must be WHO Critical or High priority AND represent a coverage gap for at least one of the 5 antibiotics in scope
- Minimum 5 resistant variants to include: MRSA, VRE, ESBL E. coli, CRE, DR N. gonorrhoeae
- When to use: every time you populate the WHO BPPL Priority property on a Pathogen entity

### Source 3: CARD — Comprehensive Antibiotic Resistance Database

- URL: https://card.mcmaster.ca
- Provides: molecular resistance mechanisms for the Resistance Mechanism property
- How to use: search the organism or resistance gene in CARD, use the documented mechanism string
- Example: search "MRSA" → mecA / PBP2a; search "VRE" → vanA; search "CRE" → KPC
- When to use: every time you populate the Resistance Mechanism property on a resistant variant Pathogen entity. For base species with no resistance mechanism, use "—".

---

## What We Define vs What the Contributor Does

This bounty spec defines the ontology structure and the sources. The contributor does the research. Be clear on the boundary.

### WE DEFINE (the spec / this guide)

- Pathogen entity type with exactly 4 properties: Name, Alias, Resistance Mechanism, WHO BPPL Priority
- Treats Pathogens relational property on Ingredient (and Multiple Ingredients) → Pathogen
- The 5 antibiotics in scope: Amoxicillin (RxCUI 723), Azithromycin (RxCUI 151398), Ciprofloxacin (RxCUI 82122), Doxycycline (RxCUI 36440), Sulfamethoxazole-Trimethoprim (RxCUI 81234)
- Inclusion rule: at least 5 resistant variants from WHO Critical/High priority
- The 3 source references (NCBI Taxonomy, WHO BPPL 2024, CARD)

### CONTRIBUTOR FIGURES OUT (your research work)

- Which pathogens each antibiotic treats — research the DailyMed Microbiology section for each of the 5 antibiotics
- How to cite coverage claims — record the DailyMed set ID for each label you consult
- Which resistant variants to include beyond the minimum 5 — any WHO Critical or High priority organism that represents a coverage gap for at least one of the 5 antibiotics
- Exact resistance mechanism strings from CARD — search CARD and use the documented mechanism
- Exact Alias values for each pathogen — the clinical shorthand (MRSA, VRE, CRE, S. pneumoniae, etc.)
- Source attribution for each Treats Pathogens edge — the DailyMed set ID that establishes the coverage claim

---

## The 5 Antibiotics in Scope

Only these 5 oral antibiotics are in scope. All are verified in the Top 300 prescribed substances.

| # | Ingredient | RxCUI | Drug Class |
|---|---|---|---|
| 1 | Amoxicillin | 723 | Penicillin (aminopenicillin) |
| 2 | Azithromycin | 151398 | Macrolide |
| 3 | Ciprofloxacin | 82122 | Fluoroquinolone |
| 4 | Doxycycline | 36440 | Tetracycline |
| 5 | Sulfamethoxazole-Trimethoprim | 81234 | Folate antagonist combination |

Do not add TREATS edges from any other Ingredient. Do not create new antibiotic entities.

---

## Geo Demo Setup — Step by Step

### Step 1: Create the Pathogen entity type

Create a new Pathogen entity type with exactly 4 properties:

| Property | Type | Required | Source | Notes |
|---|---|---|---|---|
| Name | string | Yes | NCBI Taxonomy | Canonical binomial nomenclature for base species; full formal clinical name for resistant variants |
| Alias | string | Yes | Clinical convention | Reuse Geo's existing Alias property. Abbreviation or shorthand (MRSA, VRE, CRE, S. pneumoniae, etc.) |
| Resistance Mechanism | string | Yes | CARD | Molecular mechanism for resistant variants; "—" for base species |
| WHO BPPL Priority | enum | Yes | WHO BPPL 2024 | One of: Critical, High, Medium, —. Base species use "—". |

Do NOT add any other properties. No "Common Name" — use Alias. No "Parent Pathogen". No "Is Variant" boolean.

### Step 2: Add the Treats Pathogens relational property

Add a Treats Pathogens relational property:

| Attribute | Value |
|---|---|
| Source entity | Ingredient, Multiple Ingredients |
| Target entity | Pathogen |
| Cardinality | One-to-many (one Ingredient Treats Pathogens many Pathogens) |
| Source attribution | Required — each edge must cite the DailyMed set ID that establishes the coverage claim |
| Direction | Ingredient → Treats Pathogens → Pathogen |

Add this property to both the Ingredient entity type and the Multiple Ingredients entity type (for combination products like Sulfamethoxazole-Trimethoprim).

### Step 3: Research the 5 antibiotics' coverage in DailyMed

For each of the 5 antibiotics, look up the FDA package insert on DailyMed (https://dailymed.nlm.nih.gov) and read the Microbiology section. The Microbiology section lists organisms with demonstrated in vitro and clinical efficacy.

For each covered organism:
1. Confirm the canonical name via NCBI Taxonomy (Source 1)
2. Create a Pathogen entity with all 4 properties populated
3. Create a Treats Pathogens edge from the antibiotic Ingredient to that Pathogen entity
4. Record the DailyMed set ID as source attribution on the edge

Note: DailyMed is the source for coverage claims (which organisms a drug treats). NCBI Taxonomy, WHO BPPL 2024, and CARD are the 3 sources for Pathogen entity properties. The DailyMed set ID is the citation on each Treats Pathogens edge.

### Step 4: Create standalone Pathogen entities for resistant variants

For each resistant variant that is WHO Critical or High priority (Source 2) AND represents a coverage gap for at least one of the 5 antibiotics:

1. Create a standalone Pathogen entity with the full formal clinical name as the Name
2. Set the Alias to the clinical shorthand (MRSA, VRE, CRE, ESBL E. coli, DR N. gonorrhoeae)
3. Set the Resistance Mechanism from CARD (Source 3)
4. Set the WHO BPPL Priority from WHO BPPL 2024 (Source 2)

Do NOT create a Treats Pathogens edge from antibiotics that do not cover the variant. The absence of the edge IS the resistance information. If an antibiotic does cover a resistant variant (e.g., SMX-TMP covers MRSA), then DO create a Treats Pathogens edge from that antibiotic.

Minimum 5 resistant variants: MRSA, VRE, ESBL E. coli, CRE, DR N. gonorrhoeae. Include additional WHO Critical/High priority organisms as you find them in your coverage research.

### Step 5: Cite DailyMed set IDs as source attribution

Every Treats Pathogens edge must cite the DailyMed set ID (SPL Set ID) for the specific label version you consulted. Record:

- The DailyMed set ID
- The label section (Microbiology)
- The ingredient name and RxCUI
- The date accessed

Example citation format:
```
Source: DailyMed SPL Set ID: <set-id>
Section: Microbiology
Ingredient: Amoxicillin (RxCUI 723)
Accessed: 2026-07-12
```

---

## The 2-Sheet CSV Format

The deliverable is a 2-sheet CSV (two CSV files, one per entity type).

### Sheet 1: Ingredient

Columns: Name, RxCUI, Treats Pathogens

| Name | RxCUI | Treats Pathogens |
|---|---|---|
| Amoxicillin | 723 | Streptococcus pneumoniae, Streptococcus pyogenes, ... |
| Azithromycin | 151398 | Streptococcus pneumoniae, Mycoplasma pneumoniae, ... |
| Ciprofloxacin | 82122 | Escherichia coli, Pseudomonas aeruginosa, ... |
| Doxycycline | 36440 | Chlamydia trachomatis, Rickettsia rickettsii, ... |
| Sulfamethoxazole-Trimethoprim | 81234 | Staphylococcus aureus (methicillin-resistant), ... |

- The Treats Pathogens column contains comma-separated Pathogen Name values
- You fill this in based on your DailyMed research — do not copy values from anywhere except your own research
- Use the exact Pathogen Name values from Sheet 2

### Sheet 2: Pathogen

Columns: Name, Alias, Resistance Mechanism, WHO BPPL Priority

| Name | Alias | Resistance Mechanism | WHO BPPL Priority |
|---|---|---|---|
| Staphylococcus aureus | S. aureus | — | — |
| Methicillin-resistant Staphylococcus aureus | MRSA | mecA / PBP2a | High |
| Enterococcus faecium | E. faecium | — | — |
| Vancomycin-resistant Enterococcus faecium | VRE | vanA | High |
| Escherichia coli | E. coli | — | — |
| Escherichia coli (ESBL-producing) | ESBL E. coli | ESBL (TEM, SHV, CTX-M) | Critical |
| Klebsiella pneumoniae (carbapenem-resistant) | CRE | KPC | Critical |
| Neisseria gonorrhoeae (drug-resistant) | DR N. gonorrhoeae | penA mutations / mosaic PBP | Critical |

- Name: from NCBI Taxonomy (base species) or full formal clinical name (resistant variants)
- Alias: the clinical shorthand (MRSA, VRE, CRE, S. pneumoniae, etc.)
- Resistance Mechanism: from CARD, or "—" for base species
- WHO BPPL Priority: from WHO BPPL 2024 — Critical, High, Medium, or "—"

The Geo importer matches relation columns by Name (case-insensitive). The Treats Pathogens values in Sheet 1 must exactly match the Name values in Sheet 2.

---

## Acceptance Criteria

1. Pathogen entity type created with exactly 4 properties: Name, Alias, Resistance Mechanism, WHO BPPL Priority. No additional properties.
2. Treats Pathogens relational property created on Ingredient and Multiple Ingredients, pointing to Pathogen, one-to-many, with required source attribution.
3. All 5 antibiotics mapped with Treats Pathogens edges to their covered organisms.
4. At least 5 resistant variants created as standalone Pathogen entities (MRSA, VRE, ESBL E. coli, CRE, DR N. gonorrhoeae), each with WHO BPPL Priority of Critical or High.
5. Resistant variants that an antibiotic does NOT cover have NO Treats Pathogens edge from that antibiotic — the absence of the edge is the resistance information.
6. Every Pathogen Name confirmed against NCBI Taxonomy.
7. Every Resistance Mechanism sourced from CARD.
8. Every WHO BPPL Priority sourced from WHO BPPL 2024.
9. Every Treats Pathogens edge cites a DailyMed set ID as source attribution.
10. 2-sheet CSV deliverable produced with the format above.

---

## Quick Reference

| What | Source | URL |
|---|---|---|
| Pathogen Name | NCBI Taxonomy | https://www.ncbi.nlm.nih.gov/taxonomy |
| WHO BPPL Priority | WHO BPPL 2024 | https://iris.who.int/server/api/core/bitstreams/1a41ef7e-dd24-4ce6-a9a6-1573562e7f37/content |
| Resistance Mechanism | CARD | https://card.mcmaster.ca |
| Coverage claims (Treats Pathogens edges) | DailyMed | https://dailymed.nlm.nih.gov |

3 sources define Pathogen properties. DailyMed provides the coverage claims cited on each Treats Pathogens edge.
