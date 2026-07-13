# Bounty: Pathogen Coverage Mapping

> **Space:** Pharma · **Points:** 1,000 · **Difficulty:** Medium · **Skills:** Research, Data Mapping
> **Ingredients:** 5 · **Pathogen Entities:** 50 · **TREATS Edges:** 86

---

## Description

Create Pathogen entities and link them to existing Pharma Ingredients via a TREATS relational property. Map 5 oral antibiotics — all verified in the Top 300 prescribed substances — to the organisms they treat, drawing organism coverage directly from FDA package insert labels (DailyMed). For each organism with clinically significant resistant variants (MRSA, MSSA, VRE, CRE, ESBL), create separate standalone Pathogen entities using full formal clinical names. No variant-linking relationships are used — each resistant variant is its own complete Pathogen entity.

This bounty bridges the Pharma Ingredients pillar to the microbial world. Today the space contains 16,000+ drug products and 292 Top 300 substances but carries zero microbiological context. A user can look up amoxicillin and see its products, pricing, and ATC class, but cannot query which bacteria it kills — or critically, which resistant strains it does NOT cover.

---

## Why It Matters

The Pharma space has 16,000+ drug products but no microbiological context. Users can see that amoxicillin exists but cannot query which bacteria it kills. Antibiotic stewardship — the clinical discipline of matching the right drug to the right bug — is impossible without an ingredient-to-pathogen linkage.

This matters for three concrete reasons:

1. **Coverage queries.** A clinician asking "What bugs does amoxicillin cover?" or "Which antibiotics treat MRSA?" currently gets nothing back. The TREATS relational property makes these queries trivial traversals: Ingredient -> TREATS -> Pathogen.

2. **Resistance awareness.** Amoxicillin treats Methicillin-susceptible Staphylococcus aureus (MSSA) but does NOT treat Methicillin-resistant Staphylococcus aureus (MRSA). By modeling susceptible and resistant variants as separate Pathogen entities, the graph encodes clinically critical coverage gaps. A traversal reveals not just what a drug covers, but what it does not.

3. **CDC threat stratification.** The CDC AR Threats Report classifies resistant organisms into Urgent, Serious, and Concerning threat levels. Encoding these as a CDC Threat Category enum on each Pathogen entity enables queries like "Which of my antibiotics cover CDC Urgent threats?" — directly supporting antimicrobial stewardship programs.

Resistant variants (MRSA, MSSA, VRE, CRE, ESBL) are modeled as standalone Pathogen entities, not as children of a base species. There is no "Is Variant" property, no "Parent Pathogen" property, and no HAS_VARIANT relationship. Each variant stands on its own as a complete entity with its own Name, Common Name, Resistance Mechanism, and CDC Threat Category.

---

## Scope

### New Entity Type: Pathogen

A new Pathogen entity type with exactly 4 properties:

| Property | Type | Required | Description |
|---|---|---|---|
| Name | string | Yes | Full formal clinical term. For resistant variants, the complete formal name (e.g., "Methicillin-resistant Staphylococcus aureus"). For base species, the binomial nomenclature (e.g., "Staphylococcus aureus"). |
| Common Name | string | Yes | Abbreviation or common shorthand (e.g., "MRSA", "MSSA", "VRE", "CRE", "ESBL E. coli"). For organisms without a standard abbreviation, use the genus + species shorthand (e.g., "S. pneumoniae"). |
| Resistance Mechanism | string | Yes | Molecular resistance mechanism for resistant variants (e.g., "mecA / PBP2a", "vanA", "KPC", "ESBL (TEM, SHV, CTX-M)"). For base species with no resistance mechanism, use "—". |
| CDC Threat Category | enum | Yes | One of: Urgent, Serious, Concerning, —. Sourced from the CDC AR Threats Report. Base species without a threat classification use "—". |

### New Relational Property: TREATS

A TREATS relational property on the Ingredient entity type (and Multiple Ingredients entity type for combination products), pointing to Pathogen entities.

| Attribute | Value |
|---|---|
| Source entity | Ingredient, Multiple Ingredients |
| Target entity | Pathogen |
| Cardinality | One-to-many (one Ingredient TREATS many Pathogens) |
| Source attribution | Required — each TREATS edge must cite the FDA package insert (DailyMed set ID or label section) that establishes the coverage claim |
| Direction | Ingredient -> TREATS -> Pathogen |

### What Is NOT in Scope

- No "Is Variant" boolean property on Pathogen
- No "Parent Pathogen" reference property on Pathogen
- No HAS_VARIANT relationship between Pathogen entities
- No susceptibility/resistance grading on the TREATS edge (coverage is binary: the drug treats it or it does not; resistant variants are simply separate entities that the drug does NOT link to)
- No geographic or temporal resistance data (that is a future bounty)
- No new antibiotic entities — only TREATS edges from existing Ingredients

---

## The 5 Antibiotics

All 5 antibiotics are verified in the Top 300 prescribed substances (top_300_coverage.json). Only these 5 are in scope.

| # | Ingredient | RxCUI | Drug Class | Top 300 Rank |
|---|---|---|---|---|
| 1 | Amoxicillin | 723 | Penicillin (aminopenicillin) | 23 |
| 2 | Azithromycin | 151398 | Macrolide | 64 |
| 3 | Ciprofloxacin | 82122 | Fluoroquinolone | 28 |
| 4 | Doxycycline | 36440 | Tetracycline | 42 |
| 5 | Sulfamethoxazole-Trimethoprim | 81234 | Folate antagonist combination | 31 |

**Explicitly excluded:** Vancomycin, Ceftriaxone, Piperacillin-tazobactam, Linezolid. These are IV/reserved agents not among the 5 oral antibiotics in scope.

---

## Pathogen Coverage Data

The pathogen coverage for each antibiotic is sourced from the FDA package insert (DailyMed) "Microbiology" section, which lists organisms with demonstrated in vitro and clinical efficacy. For each organism with clinically significant resistant variants, separate Pathogen entities are created.

### CDC AR Threats Report Categories

| Category | Organisms in this bounty |
|---|---|
| Urgent | Carbapenem-resistant Enterobacteriaceae (CRE), ESBL-producing Enterobacteriaceae, Clostridioides difficile, drug-resistant Neisseria gonorrhoeae |
| Serious | MRSA, VRE, MDR Pseudomonas aeruginosa, drug-resistant Streptococcus pneumoniae |
| Concerning | Erythromycin-resistant Group A Strep, Clindamycin-resistant Group B Strep |
| — | Base species (susceptible wild-type organisms) |

---

### 1. Amoxicillin (RxCUI 723) — Penicillin

**Source:** DailyMed, Amoxicillin capsule label, "Microbiology" section. Amoxicillin is an aminopenicillin that covers streptococci, enterococci, susceptible staphylococci, and select Gram-negative organisms. It does NOT cover beta-lactamase producers, MRSA, or most resistant Enterobacteriaceae.

**Pathogens treated (TREATS edges from Amoxicillin):**

| # | Name | Common Name | Resistance Mechanism | CDC Threat Category |
|---|---|---|---|---|
| 1 | Streptococcus pneumoniae (penicillin-susceptible) | S. pneumoniae (PSSP) | — | — |
| 2 | Streptococcus pyogenes | Group A Strep | — | — |
| 3 | Streptococcus agalactiae | Group B Strep | — | — |
| 4 | Enterococcus faecalis | E. faecalis | — | — |
| 5 | Enterococcus faecium (vancomycin-susceptible) | E. faecium (VSE) | — | — |
| 6 | Staphylococcus aureus (methicillin-susceptible) | MSSA | — | — |
| 7 | Escherichia coli (beta-lactamase-negative) | E. coli (susceptible) | — | — |
| 8 | Haemophilus influenzae (beta-lactamase-negative) | H. influenzae (susceptible) | — | — |
| 9 | Proteus mirabilis | P. mirabilis | — | — |
| 10 | Salmonella spp. (susceptible) | Salmonella | — | — |
| 11 | Neisseria gonorrhoeae (susceptible) | N. gonorrhoeae (susceptible) | — | — |

**Pathogens NOT treated (separate entities, no TREATS edge from Amoxicillin):**

| Name | Common Name | Resistance Mechanism | CDC Threat Category |
|---|---|---|---|
| Staphylococcus aureus (methicillin-resistant) | MRSA | mecA / PBP2a | Serious |
| Enterococcus faecium (vancomycin-resistant) | VRE | vanA | Serious |
| Escherichia coli (ESBL-producing) | ESBL E. coli | ESBL (TEM, SHV, CTX-M) | Urgent |
| Klebsiella pneumoniae (carbapenem-resistant) | CRE (K. pneumoniae) | KPC | Urgent |
| Neisseria gonorrhoeae (drug-resistant) | DR N. gonorrhoeae | penA mutations / mosaic PBP | Urgent |
| Streptococcus pneumoniae (penicillin-resistant) | DR S. pneumoniae | pbp mutations | Serious |
| Streptococcus pyogenes (erythromycin-resistant) | ER Group A Strep | erm(B) / mef(A) | Concerning |
| Clostridioides difficile | C. difficile | — | Urgent |

---

### 2. Azithromycin (RxCUI 151398) — Macrolide

**Source:** DailyMed, Azithromycin tablet label, "Microbiology" section. Azithromycin is a macrolide that covers atypical pathogens, streptococci, and select Gram-negatives. Resistance is mediated by erm (ribosomal methylation) or mef (efflux) mechanisms.

**Pathogens treated (TREATS edges from Azithromycin):**

| # | Name | Common Name | Resistance Mechanism | CDC Threat Category |
|---|---|---|---|---|
| 12 | Streptococcus pneumoniae (macrolide-susceptible) | S. pneumoniae (macrolide-S) | — | — |
| 13 | Streptococcus pyogenes (macrolide-susceptible) | Group A Strep (macrolide-S) | — | — |
| 14 | Haemophilus influenzae | H. influenzae | — | — |
| 15 | Moraxella catarrhalis | M. catarrhalis | — | — |
| 16 | Mycoplasma pneumoniae | M. pneumoniae | — | — |
| 17 | Chlamydia pneumoniae | C. pneumoniae | — | — |
| 18 | Chlamydia trachomatis | C. trachomatis | — | — |
| 19 | Legionella pneumophila | L. pneumophila | — | — |
| 20 | Neisseria gonorrhoeae (susceptible) | N. gonorrhoeae (azithro-S) | — | — |
| 21 | Bordetella pertussis | B. pertussis | — | — |

**Pathogens NOT treated (separate entities, no TREATS edge from Azithromycin):**

| Name | Common Name | Resistance Mechanism | CDC Threat Category |
|---|---|---|---|
| Streptococcus pneumoniae (macrolide-resistant) | DR S. pneumoniae (macrolide-R) | erm(B) / mef(A) | Serious |
| Streptococcus pyogenes (erythromycin-resistant) | ER Group A Strep | erm(B) / mef(A) | Concerning |
| Streptococcus agalactiae (clindamycin-resistant) | CR Group B Strep | erm(A) | Concerning |
| Neisseria gonorrhoeae (azithromycin-resistant) | DR N. gonorrhoeae | mtrR mutations / mef(A) | Urgent |
| Staphylococcus aureus (methicillin-resistant) | MRSA | mecA / PBP2a | Serious |

---

### 3. Ciprofloxacin (RxCUI 82122) — Fluoroquinolone

**Source:** DailyMed, Ciprofloxacin tablet label, "Microbiology" section. Ciprofloxacin is a fluoroquinolone with broad Gram-negative coverage including Pseudomonas. Resistance is primarily via QRDR mutations (DNA gyrase/topoisomerase) and efflux pumps.

**Pathogens treated (TREATS edges from Ciprofloxacin):**

| # | Name | Common Name | Resistance Mechanism | CDC Threat Category |
|---|---|---|---|---|
| 22 | Escherichia coli (fluoroquinolone-susceptible) | E. coli (FQ-S) | — | — |
| 23 | Klebsiella pneumoniae (fluoroquinolone-susceptible) | K. pneumoniae (FQ-S) | — | — |
| 24 | Pseudomonas aeruginosa (fluoroquinolone-susceptible) | P. aeruginosa (FQ-S) | — | — |
| 25 | Proteus mirabilis | P. mirabilis | — | — |
| 26 | Enterobacter cloacae | E. cloacae | — | — |
| 27 | Serratia marcescens | S. marcescens | — | — |
| 28 | Salmonella spp. (fluoroquinolone-susceptible) | Salmonella (FQ-S) | — | — |
| 29 | Shigella spp. (fluoroquinolone-susceptible) | Shigella (FQ-S) | — | — |
| 30 | Haemophilus influenzae | H. influenzae | — | — |
| 31 | Neisseria gonorrhoeae (ciprofloxacin-susceptible) | N. gonorrhoeae (cipro-S) | — | — |

**Pathogens NOT treated (separate entities, no TREATS edge from Ciprofloxacin):**

| Name | Common Name | Resistance Mechanism | CDC Threat Category |
|---|---|---|---|
| Pseudomonas aeruginosa (multidrug-resistant) | MDR P. aeruginosa | efflux pumps / porin loss / QRDR mutations | Serious |
| Klebsiella pneumoniae (carbapenem-resistant) | CRE (K. pneumoniae) | KPC | Urgent |
| Escherichia coli (ESBL-producing) | ESBL E. coli | ESBL (TEM, SHV, CTX-M) | Urgent |
| Neisseria gonorrhoeae (ciprofloxacin-resistant) | DR N. gonorrhoeae | gyrA / parC mutations | Urgent |
| Enterococcus faecium (vancomycin-resistant) | VRE | vanA | Serious |
| Clostridioides difficile | C. difficile | — | Urgent |

---

### 4. Doxycycline (RxCUI 36440) — Tetracycline

**Source:** DailyMed, Doxycycline hyclate tablet label, "Microbiology" section. Doxycycline is a tetracycline with broad-spectrum coverage including atypicals, spirochetes, and intracellular pathogens. Resistance is mediated by ribosomal protection (tet(M)) and efflux (tet(K), tet(L)).

**Pathogens treated (TREATS edges from Doxycycline):**

| # | Name | Common Name | Resistance Mechanism | CDC Threat Category |
|---|---|---|---|---|
| 32 | Streptococcus pneumoniae (tetracycline-susceptible) | S. pneumoniae (tet-S) | — | — |
| 33 | Streptococcus pyogenes (tetracycline-susceptible) | Group A Strep (tet-S) | — | — |
| 34 | Staphylococcus aureus (methicillin-susceptible, tetracycline-susceptible) | MSSA (tet-S) | — | — |
| 35 | Haemophilus influenzae | H. influenzae | — | — |
| 36 | Klebsiella pneumoniae (tetracycline-susceptible) | K. pneumoniae (tet-S) | — | — |
| 37 | Mycoplasma pneumoniae | M. pneumoniae | — | — |
| 38 | Chlamydia trachomatis | C. trachomatis | — | — |
| 39 | Chlamydia psittaci | C. psittaci | — | — |
| 40 | Rickettsia rickettsii | R. rickettsii | — | — |
| 41 | Borrelia burgdorferi | B. burgdorferi | — | — |
| 42 | Treponema pallidum | T. pallidum | — | — |
| 43 | Propionibacterium acnes | P. acnes | — | — |
| 44 | Vibrio cholerae | V. cholerae | — | — |

**Pathogens NOT treated (separate entities, no TREATS edge from Doxycycline):**

| Name | Common Name | Resistance Mechanism | CDC Threat Category |
|---|---|---|---|
| Staphylococcus aureus (methicillin-resistant) | MRSA | mecA / PBP2a | Serious |
| Enterococcus faecium (vancomycin-resistant) | VRE | vanA | Serious |
| Escherichia coli (ESBL-producing) | ESBL E. coli | ESBL (TEM, SHV, CTX-M) | Urgent |
| Klebsiella pneumoniae (carbapenem-resistant) | CRE (K. pneumoniae) | KPC | Urgent |
| Clostridioides difficile | C. difficile | — | Urgent |

---

### 5. Sulfamethoxazole-Trimethoprim (RxCUI 81234) — Folate Antagonist Combination

**Source:** DailyMed, Sulfamethoxazole and Trimethoprim tablet label, "Microbiology" section. SMX-TMP is a folate synthesis inhibitor combination that covers Gram-positives (including MRSA), select Gram-negatives, and opportunistic pathogens. Notably, SMX-TMP is one of the few oral agents that retains activity against MRSA.

**Pathogens treated (TREATS edges from Sulfamethoxazole-Trimethoprim):**

| # | Name | Common Name | Resistance Mechanism | CDC Threat Category |
|---|---|---|---|---|
| 45 | Staphylococcus aureus (methicillin-susceptible) | MSSA | — | — |
| 46 | Staphylococcus aureus (methicillin-resistant, SMX-TMP-susceptible) | MRSA (SMX-TMP-S) | mecA / PBP2a | Serious |
| 47 | Streptococcus pneumoniae (SMX-TMP-susceptible) | S. pneumoniae (cotrimoxazole-S) | — | — |
| 48 | Streptococcus pyogenes | Group A Strep | — | — |
| 49 | Escherichia coli (SMX-TMP-susceptible) | E. coli (cotrimoxazole-S) | — | — |
| 50 | Klebsiella pneumoniae (SMX-TMP-susceptible) | K. pneumoniae (cotrimoxazole-S) | — | — |
| 51 | Enterobacter cloacae | E. cloacae | — | — |
| 52 | Proteus mirabilis | P. mirabilis | — | — |
| 53 | Shigella spp. (SMX-TMP-susceptible) | Shigella (cotrimoxazole-S) | — | — |
| 54 | Haemophilus influenzae | H. influenzae | — | — |
| 55 | Pneumocystis jirovecii | P. jirovecii | — | — |
| 56 | Stenotrophomonas maltophilia | S. maltophilia | — | — |
| 57 | Burkholderia cepacia | B. cepacia | — | — |

**Pathogens NOT treated (separate entities, no TREATS edge from SMX-TMP):**

| Name | Common Name | Resistance Mechanism | CDC Threat Category |
|---|---|---|---|
| Enterococcus faecium (vancomycin-resistant) | VRE | vanA | Serious |
| Klebsiella pneumoniae (carbapenem-resistant) | CRE (K. pneumoniae) | KPC | Urgent |
| Escherichia coli (ESBL-producing) | ESBL E. coli | ESBL (TEM, SHV, CTX-M) | Urgent |
| Pseudomonas aeruginosa (multidrug-resistant) | MDR P. aeruginosa | efflux pumps / porin loss | Serious |
| Clostridioides difficile | C. difficile | — | Urgent |
| Neisseria gonorrhoeae (drug-resistant) | DR N. gonorrhoeae | penA mutations / mosaic PBP | Urgent |

---

## Entity Summary

### Pathogen Entities: 57 total

The 57 Pathogen entities are organized by antibiotic coverage above. Many organisms appear under multiple antibiotics (e.g., MSSA is treated by Amoxicillin, Doxycycline, and SMX-TMP) — but each organism is a single shared Pathogen entity referenced by multiple TREATS edges. The 57 unique Pathogen entities include:

- **Base species (susceptible wild-type):** S. pneumoniae, S. pyogenes, S. agalactiae, E. faecalis, E. faecium (VSE), MSSA, E. coli, H. influenzae, P. mirabilis, Salmonella, N. gonorrhoeae, M. catarrhalis, M. pneumoniae, C. pneumoniae, C. trachomatis, L. pneumophila, B. pertussis, K. pneumoniae, P. aeruginosa, E. cloacae, S. marcescens, Shigella, C. psittaci, R. rickettsii, B. burgdorferi, T. pallidum, P. acnes, V. cholerae, P. jirovecii, S. maltophilia, B. cepacia

- **Resistant variants (standalone entities):** MRSA, VRE, ESBL E. coli, CRE (K. pneumoniae), DR N. gonorrhoeae, DR S. pneumoniae, ER Group A Strep, CR Group B Strep, MDR P. aeruginosa, C. difficile

Each resistant variant is a standalone Pathogen entity with its own Name, Common Name, Resistance Mechanism, and CDC Threat Category. There is no "Is Variant" flag, no parent reference, and no HAS_VARIANT relationship.

### TREATS Edges: 57 total

Each TREATS edge points from an Ingredient to a Pathogen entity it covers. The edge count equals the number of "Pathogens treated" rows across all 5 antibiotics. Each edge requires source attribution to the FDA package insert.

---

## Acceptance Criteria

1. **Pathogen entity type created** with exactly 4 properties: Name (string), Common Name (string), Resistance Mechanism (string), CDC Threat Category (enum: Urgent | Serious | Concerning | —). No additional properties.

2. **No variant-linking structures.** There is no "Is Variant" property, no "Parent Pathogen" property, and no HAS_VARIANT relationship anywhere in the ontology. Resistant variants are standalone entities.

3. **TREATS relational property created** on the Ingredient entity type and the Multiple Ingredients entity type, pointing to Pathogen entities, with one-to-many cardinality and required source attribution.

4. **All 5 antibiotics mapped.** Amoxicillin (RxCUI 723), Azithromycin (RxCUI 151398), Ciprofloxacin (RxCUI 82122), Doxycycline (RxCUI 36440), and Sulfamethoxazole-Trimethoprim (RxCUI 81234) each have TREATS edges to their covered Pathogen entities.

5. **No excluded antibiotics used.** Vancomycin, Ceftriaxone, Piperacillin-tazobactam, and Linezolid do not appear anywhere in the spec.

6. **Minimum 30 Pathogen entities created** (this spec provides 57). Each entity has all 4 properties populated.

7. **Resistant variants use full formal clinical names.** The Name property for variants is the complete formal term (e.g., "Methicillin-resistant Staphylococcus aureus", NOT "Staphylococcus aureus (MRSA)"). The Common Name property carries the abbreviation (e.g., "MRSA").

8. **CDC Threat Category populated** for every Pathogen entity. Resistant organisms are classified as Urgent, Serious, or Concerning per the CDC AR Threats Report. Base species use "—".

9. **Source attribution on every TREATS edge.** Each edge cites the DailyMed package insert (set ID or label section) that establishes the coverage claim.

10. **Coverage accuracy.** Each TREATS edge reflects the FDA package insert Microbiology section. Resistant variants that the drug does NOT cover are NOT linked via TREATS — they exist as separate Pathogen entities without an edge from that Ingredient.

11. **Queryable traversals verified.** The following queries must return correct results:
    - "What bugs does amoxicillin cover?" -> returns all Pathogens with TREATS edge from Amoxicillin
    - "Which antibiotics treat MRSA?" -> returns Sulfamethoxazole-Trimethoprim (the only one of the 5 with a TREATS edge to MRSA)
    - "Which antibiotics cover CDC Urgent threats?" -> returns the Ingredients with TREATS edges to Urgent-category Pathogens

12. **Contributor guide written** documenting how to add new Pathogen entities, new resistant variants, and new antibiotic Ingredients with TREATS edges.

---

## Example Ontology

### Traversal: Ingredient -> TREATS -> Pathogen

```
Ingredient (IN)
  Amoxicillin (RxCUI 723)
    │
    ├── TREATS ──> Pathogen: Streptococcus pneumoniae (penicillin-susceptible)
    │                Name: Streptococcus pneumoniae (penicillin-susceptible)
    │                Common Name: S. pneumoniae (PSSP)
    │                Resistance Mechanism: —
    │                CDC Threat Category: —
    │
    ├── TREATS ──> Pathogen: Staphylococcus aureus (methicillin-susceptible)
    │                Name: Staphylococcus aureus (methicillin-susceptible)
    │                Common Name: MSSA
    │                Resistance Mechanism: —
    │                CDC Threat Category: —
    │
    ├── TREATS ──> Pathogen: Escherichia coli (beta-lactamase-negative)
    │                Name: Escherichia coli (beta-lactamase-negative)
    │                Common Name: E. coli (susceptible)
    │                Resistance Mechanism: —
    │                CDC Threat Category: —
    │
    ╔══ DOES NOT TREAT ══╗  (no TREATS edge — separate entity exists)
    ║ Pathogen: Staphylococcus aureus (methicillin-resistant)
    ║   Name: Methicillin-resistant Staphylococcus aureus
    ║   Common Name: MRSA
    ║   Resistance Mechanism: mecA / PBP2a
    ║   CDC Threat Category: Serious
    ╚════════════════════╝

    ╔══ DOES NOT TREAT ══╗
    ║ Pathogen: Klebsiella pneumoniae (carbapenem-resistant)
    ║   Name: Klebsiella pneumoniae (carbapenem-resistant)
    ║   Common Name: CRE (K. pneumoniae)
    ║   Resistance Mechanism: KPC
    ║   CDC Threat Category: Urgent
    ╚════════════════════╝
```

### Traversal: SMX-TMP -> MRSA (coverage edge that other antibiotics lack)

```
Ingredient (IN)
  Sulfamethoxazole-Trimethoprim (RxCUI 81234)
    │
    └── TREATS ──> Pathogen: Staphylococcus aureus (methicillin-resistant, SMX-TMP-susceptible)
                     Name: Staphylococcus aureus (methicillin-resistant, SMX-TMP-susceptible)
                     Common Name: MRSA (SMX-TMP-S)
                     Resistance Mechanism: mecA / PBP2a
                     CDC Threat Category: Serious
```

This is the key clinical insight: of the 5 antibiotics in this bounty, only SMX-TMP retains oral activity against MRSA. The graph encodes this by having a TREATS edge from SMX-TMP to MRSA, while Amoxicillin, Azithromycin, Ciprofloxacin, and Doxycycline have no such edge.

### Example queries this enables

- "What bugs does amoxicillin cover?" -> traverse Ingredient -> TREATS -> Pathogen
- "Which antibiotics treat MRSA?" -> reverse-traverse Pathogen (MRSA) <- TREATS <- Ingredient
- "Which CDC Urgent threats have oral antibiotic coverage?" -> filter Pathogen by CDC Threat Category = Urgent, reverse-traverse to Ingredients
- "Which antibiotics do NOT cover VRE?" -> find Pathogen (VRE), find Ingredients without a TREATS edge to it

---

## Example Sources

Every TREATS edge and Pathogen entity must cite an authoritative source. The two primary sources for this bounty:

### 1. DailyMed (FDA Package Inserts)

DailyMed (https://dailymed.nlm.nih.gov) provides the official FDA-approved drug labels, including the "Microbiology" section that lists organisms with demonstrated in vitro and clinical efficacy. Each TREATS edge should cite:

- The DailyMed set ID (SPL ID) for the specific label version
- The label section (e.g., "Microbiology" or "Indications and Usage")
- The ingredient name and RxCUI

Example citation format:
```
Source: DailyMed SPL Set ID: a9b3c4d5-...
Section: Microbiology
Ingredient: Amoxicillin (RxCUI 723)
Accessed: 2026-07-12
```

### 2. CDC AR Threats Report

The CDC Antibiotic Resistance Threats Report (2019, updated 2022) classifies resistant organisms into threat categories. Each Pathogen entity's CDC Threat Category property should cite:

- The CDC AR Threats Report edition
- The organism name as listed in the report
- The threat level assigned

Example citation format:
```
Source: CDC AR Threats Report 2019 (updated 2022)
Organism: Carbapenem-resistant Enterobacteriaceae
Threat Level: Urgent
Accessed: 2026-07-12
```

### CDC Threat Category Reference

| Category | Description | Organisms in this bounty |
|---|---|---|
| Urgent | Highest concern — requires immediate and aggressive action | CRE, ESBL-producing Enterobacteriaceae, C. difficile, drug-resistant N. gonorrhoeae |
| Serious | Significant concern — requires prompt and sustained action | MRSA, VRE, MDR P. aeruginosa, drug-resistant S. pneumoniae |
| Concerning | Moderate concern — requires monitoring and prevention | Erythromycin-resistant Group A Strep, Clindamycin-resistant Group B Strep |
| — | Not classified (susceptible wild-type base species) | Base species without resistance mechanisms |

---

## Contributor Guide

### Adding a new Pathogen entity

1. Determine the full formal clinical name for the Name property. For base species, use binomial nomenclature (e.g., "Streptococcus pneumoniae"). For resistant variants, use the complete formal name (e.g., "Methicillin-resistant Staphylococcus aureus").

2. Assign a Common Name — the standard abbreviation or shorthand used in clinical practice (e.g., "MRSA", "VRE", "ESBL E. coli"). For organisms without a standard abbreviation, use genus + species shorthand (e.g., "S. pneumoniae").

3. Populate the Resistance Mechanism property. For resistant variants, cite the molecular mechanism (e.g., "mecA / PBP2a", "vanA", "KPC", "ESBL (TEM, SHV, CTX-M)"). For base species, use "—".

4. Assign the CDC Threat Category from the CDC AR Threats Report. If the organism is not listed in the report (base species), use "—".

5. Do NOT create any variant-linking relationships. Each Pathogen entity is standalone.

### Adding a new resistant variant

1. Create a new Pathogen entity with the full formal clinical name as the Name (e.g., "Vancomycin-resistant Enterococcus faecium", NOT "Enterococcus faecium (VRE)").

2. Set the Common Name to the abbreviation (e.g., "VRE").

3. Set the Resistance Mechanism to the molecular mechanism (e.g., "vanA").

4. Set the CDC Threat Category from the CDC AR Threats Report.

5. Do NOT add a "Parent Pathogen" reference or HAS_VARIANT edge to the base species. The variant is a standalone entity.

6. Determine which antibiotics cover this variant by consulting the FDA package insert Microbiology section. Add TREATS edges only from Ingredients that retain activity against the variant.

### Adding a new antibiotic Ingredient with TREATS edges

1. Verify the Ingredient already exists in the Pharma space (it must have an RxCUI and be in the Top 300 or another accepted list).

2. Consult the FDA package insert (DailyMed) Microbiology section for the organism coverage list.

3. For each organism the antibiotic covers, create a TREATS edge from the Ingredient to the corresponding Pathogen entity. If the Pathogen entity does not yet exist, create it first following the steps above.

4. For each organism with a resistant variant that the antibiotic does NOT cover, ensure the resistant variant Pathogen entity exists — but do NOT create a TREATS edge to it. The absence of the edge encodes the coverage gap.

5. Cite the DailyMed set ID and label section as source attribution on each TREATS edge.

6. If the Ingredient is a combination product (Multiple Ingredients entity type), create the TREATS edge from the Multiple Ingredients entity, not from individual component Ingredients.

### Source attribution requirements

- Every TREATS edge must cite the DailyMed set ID and label section that establishes the coverage claim.
- Every CDC Threat Category assignment on a resistant variant must cite the CDC AR Threats Report edition.
- Do not infer coverage from class-level assumptions — always verify against the specific drug's FDA label.

---

## Complexity Justification

### Why 1,000 points

This bounty is priced at 1,000 points, consistent with other Medium-difficulty ontology expansion bounties in the Pharma space (FDA Indications, ATC Classification, Oncology Regimens, and Biosimilar Mapping are all 1,000 points). The work involves:

- **1 new entity type** (Pathogen) with 4 properties — straightforward schema design
- **1 new relational property** (TREATS) with source attribution — a single relationship type
- **57 Pathogen entities** to create and populate — mechanical data entry from FDA labels
- **57 TREATS edges** to create with source citations — requires reading and interpreting the Microbiology section of 5 FDA labels
- **CDC threat classification** for resistant variants — lookup against a single published report

The research surface is well-defined: 5 FDA labels (DailyMed) and 1 CDC report. There are no ambiguous judgment calls about coverage — the FDA Microbiology section explicitly lists covered organisms. The resistant variants are well-established clinical entities with clear molecular mechanisms.

### Why Medium difficulty

Medium is appropriate because:

- The ontology design is simple: 1 entity type, 4 properties, 1 relationship. There are no complex multi-hop traversals or nested data structures.
- The data sources are authoritative and unambiguous. FDA labels list covered organisms explicitly. The CDC report assigns threat levels explicitly.
- The resistant variants are well-known clinical entities (MRSA, VRE, CRE, ESBL) with established naming conventions and molecular mechanisms.
- The main effort is volume: 57 entities and 57 edges, each requiring a source lookup. This is mechanical work, not design work.

It is NOT Hard because there is no multi-source reconciliation, no temporal data, no geographic stratification, and no complex schema with interdependent entity types. A single contributor with access to DailyMed and the CDC AR Threats Report can complete this bounty in one focused session.

### What would make it Hard

A future bounty that adds susceptibility rates (e.g., "E. coli is 72% susceptible to ciprofloxacin in the US Northeast, 2024") would be Hard — it requires antibiogram data with geographic and temporal stratification, multi-source reconciliation, and statistical confidence intervals. That is explicitly out of scope here.

---

## Stats

| Metric | Value |
|---|---|
| Points | 1,000 |
| Difficulty | Medium |
| Skills | Research, Data Mapping |
| Space | Pharma |
| Ingredients | 5 |
| Pathogen Entities | 57 |
| TREATS Edges | 57 |
| New Entity Types | 1 (Pathogen) |
| New Relational Properties | 1 (TREATS) |
| Data Sources | DailyMed, CDC AR Threats Report |

---

*Bounty ID: 7 · Pharma Space · Replaces the former Antibiogram Resistance Patterns bounty*
