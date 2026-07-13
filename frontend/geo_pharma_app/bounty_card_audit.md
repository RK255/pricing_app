# Bounty Cards Audit Report

**Date:** 2026-07-13
**File audited:** `src/app/components/BountyCards.tsx`
**Reference files:** `PathogenBountyPage.tsx` (live Geo bounty page), `OntologyView.tsx` (ontology reference)

---

## 1. Catalog of All Bounty Cards

### Card 1 — Indications Ontology
| Field | Details |
|-------|---------|
| Bounty ID | 1 |
| Title | Indications Ontology |
| Icon | CheckSquare |
| Description | ~200 chars, formal tone. Describes building "Indicated For" relationship structure at ingredient/product levels, populating for 10 drugs. |
| Why It Matters | ~200 chars, formal tone. Bridges Pharma and Disease States pillars. |
| What To Do | Prose paragraph (not bulleted). Describes ontology design, source identification, mapping, documentation. |
| Deliverables | Prose paragraph (not bulleted). Schema doc, 10 examples, contributor guide. |
| Claim This Bounty | YES — bountyUrl is set to a live curator link |
| Formal Syntax | Uses "Indicated For" (formal property name) |
| Badge | Allocated |
| Other | highPriority: true, bountyPage: "/fda-indications-bounty" |

### Card 2 — ATC Classification Mapping
| Field | Details |
|-------|---------|
| Bounty ID | 2 |
| Title | ATC Classification Mapping |
| Icon | Target |
| Description | ~200 chars, formal tone. Describes mapping WHO ATC codes to Pharma ingredients. |
| Why It Matters | ~200 chars, formal tone. |
| What To Do | Prose paragraph (not bulleted). |
| Deliverables | Prose paragraph (not bulleted). |
| Claim This Bounty | YES — bountyUrl is set to a live curator link |
| Formal Syntax | Uses "Classified As" (formal relationship name) |
| Badge | Allocated |
| Other | highPriority: true, bountyPage: "/atc-bounty" |

### Card 7 — Pathogen Coverage Mapping
| Field | Details |
|-------|---------|
| Bounty ID | 7 |
| Title | Pathogen Coverage Mapping |
| Icon | Activity |
| Description | ~200 chars, formal tone. Mentions "Treats" relational property. |
| Why It Matters | ~200 chars, formal tone. |
| What To Do | Prose paragraph (not bulleted). *Same content as PathogenBountyPage.tsx but rendered as prose, not as a bulleted list.* |
| Deliverables | Prose paragraph (not bulleted). *Same content as PathogenBountyPage.tsx but rendered as prose, not as a bulleted list.* |
| Claim This Bounty | YES — bountyUrl is set to a live curator link |
| Formal Syntax | Uses "Treats" (formal relational property) and "Pathogen" (formal entity type) |
| Badge | Allocated |
| Other | highPriority: true, bountyPage: "/antibiogram-bounty" |

### Card 3 — Adverse Event Ontology
| Field | Details |
|-------|---------|
| Bounty ID | 3 |
| Title | Adverse Event Ontology |
| Icon | AlertTriangle |
| Description | ~200 chars, formal tone. Mentions FDA FAERS data. |
| Why It Matters | ~200 chars, formal tone. |
| What To Do | Prose paragraph (not bulleted). |
| Deliverables | Prose paragraph (not bulleted). |
| Claim This Bounty | NO — bountyUrl is `""` (empty string) |
| Formal Syntax | None used in card text |
| Badge | Priority |
| Other | highPriority: true, bountyPage: "/adverse-events-bounty" |

### Card 4 — Supply Chain Ontology
| Field | Details |
|-------|---------|
| Bounty ID | 4 |
| Title | Supply Chain Ontology |
| Icon | Factory |
| Description | ~200 chars, formal tone. |
| Why It Matters | ~200 chars, formal tone. |
| What To Do | Prose paragraph (not bulleted). |
| Deliverables | Prose paragraph (not bulleted). |
| Claim This Bounty | NO — bountyUrl is `""` (empty string) |
| Formal Syntax | None used in card text |
| Badge | Coming Soon |
| Other | highPriority: NOT SET, bountyPage: "/supply-chain-bounty" |

### Card 5 — Oncology Treatment Regimens
| Field | Details |
|-------|---------|
| Bounty ID | 5 |
| Title | Oncology Treatment Regimens |
| Icon | Pill |
| Description | ~200 chars, formal tone. Mentions NCCN guidelines. |
| Why It Matters | ~200 chars, formal tone. |
| What To Do | Prose paragraph (not bulleted). |
| Deliverables | Prose paragraph (not bulleted). |
| Claim This Bounty | NO — bountyUrl is `""` (empty string) |
| Formal Syntax | None used in card text |
| Badge | Coming Soon |
| Other | highPriority: NOT SET, bountyPage: "/oncology-regimens-bounty" |

### Card 6 — Biosimilar Reference Product Mapping
| Field | Details |
|-------|---------|
| Bounty ID | 6 |
| Title | Biosimilar Reference Product Mapping |
| Icon | Dna |
| Description | ~200 chars, formal tone. Mentions Purple Book. |
| Why It Matters | ~200 chars, formal tone. |
| What To Do | Prose paragraph (not bulleted). |
| Deliverables | Prose paragraph (not bulleted). |
| Claim This Bounty | NO — bountyUrl is `""` (empty string) |
| Formal Syntax | None used in card text |
| Badge | Coming Soon |
| Other | highPriority: NOT SET, bountyPage: "/biosimilar-bounty" |

### Card 8 — Drug Development Pipeline
| Field | Details |
|-------|---------|
| Bounty ID | 8 |
| Title | Drug Development Pipeline |
| Icon | FlaskConical |
| Description | ~200 chars, formal tone. Mentions ClinicalTrials.gov. |
| Why It Matters | ~200 chars, formal tone. |
| What To Do | Prose paragraph (not bulleted). |
| Deliverables | Prose paragraph (not bulleted). |
| Claim This Bounty | NO — bountyUrl is `""` (empty string) |
| Formal Syntax | None used in card text |
| Badge | Coming Soon |
| Other | highPriority: NOT SET, bountyPage: "/drug-pipeline-bounty" |

### Card 9 — Clinical Trial Outcomes Data
| Field | Details |
|-------|---------|
| Bounty ID | 9 |
| Title | Clinical Trial Outcomes Data |
| Icon | TestTube |
| Description | ~250 chars, formal tone. Mentions endpoints, p-values, hazard ratios. |
| Why It Matters | ~300 chars (longest of all cards). Includes a quoted question: "What is the NNT for atorvastatin in primary prevention?" |
| What To Do | Prose paragraph (not bulleted). |
| Deliverables | Prose paragraph (not bulleted). |
| Claim This Bounty | NO — bountyUrl is `""` (empty string) |
| Formal Syntax | None used in card text |
| Badge | Coming Soon |
| Other | highPriority: NOT SET, bountyPage: "/clinical-trials-bounty" |

---

## 2. Inconsistencies Identified

### I1 — Missing Claim This Bounty Links (6 of 9 cards)
Cards 3 (Adverse Events), 4 (Supply Chain), 5 (Oncology), 6 (Biosimilars), 8 (Drug Pipeline), and 9 (Clinical Trials) all have `bountyUrl: ""`. In the expanded modal, they render a disabled "Claim This Bounty (Not Yet Live)" button. Only cards 1, 2, and 7 have live links.

**Proposal:** This is intentional — these bounties are not yet published on Geo's curator. However, the inconsistency is that card 3 (Adverse Events) has `highPriority: true` and a `bountyPage` set, making it clickable in the card grid with a "Priority" badge, yet the expanded view leads to a disabled Claim button. This creates a mixed experience.

### I2 — Adverse Event Ontology: Mixed State (highPriority + bountyPage + no bountyUrl)
Card 3 is the **only** card that simultaneously has `highPriority: true`, a `bountyPage` route, and an empty `bountyUrl`. This means:
- In the card grid: Clickable, shows "Priority" badge
- In the expanded modal: "View Bounty Page" button is active, but "Claim This Bounty" is disabled

Every other card falls into a clean category:
- **Live** (cards 1, 2, 7): highPriority, bountyPage, bountyUrl → "Allocated" badge
- **Coming Soon, no priority** (cards 4, 5, 6, 8, 9): no highPriority, bountyPage, no bountyUrl → "Coming Soon" badge

**Proposal:** Either give card 3 a live bountyUrl (promoting it to live status), or remove its highPriority flag (demoting it to coming-soon like the others). The mixed state is confusing.

### I3 — Card 4 (Supply Chain) Missing highPriority
Supply Chain Ontology is foundational infrastructure (manufacturer→brand→product→ingredient relationships, top 3 US manufacturers). This is analogous to the Indications and ATC bounties in terms of scope and importance. However, it lacks `highPriority: true`.

**Proposal:** Add `highPriority: true` to card 4 for consistency with other foundational ontology bounties.

### I4 — whatToDo and Deliverables Format: Prose vs. Bulleted Lists
In BountyCards.tsx, all 9 cards render whatToDo and deliverables as prose paragraphs via the `<Section>` component (which wraps content in a `<p>` tag). However, the dedicated **PathogenBountyPage.tsx** renders the same fields as bulleted lists using `<ul>` with `▸` bullets.

Looking at the trend: the PathogenBountyPage uses a richer, more scannable format. The cards in BountyCards.tsx are intentionally compact, so this is a reasonable design choice. But the inconsistency is that card 7's content (Pathogen) is structured as a dense paragraph in the card but a clean list on the detail page.

**Proposal:** This is a minor UX inconsistency. If the card expanded view is meant to be the primary reading experience, consider converting the expanded modal's Section component to support bulleted content for whatToDo and deliverables. Alternatively, keep the prose format in the card as-is and standardise the detail pages.

### I5 — Card 9 (Clinical Trials) Has Longer Content
Card 9's whyItMatters is ~300 characters (vs ~200 for all others) and includes a quoted question ("What is the NNT for atorvastatin in primary prevention?"). This makes it stand out visually in the card grid.

**Proposal:** Trim the whyItMatters to ~200 characters to match the tone and length of all other cards. Move the quoted question and comparative effectiveness framing to the dedicated bounty detail page.

### I6 — Formal Entity/Property Names Only in Live Bounties
Cards 1, 2, and 7 (the live bounties) explicitly reference formal ontology names:
- Card 1: "Indicated For" relationship structure
- Card 2: "Classified As" relationships
- Card 7: "Treats" relational property, "Pathogen" entities

Cards 3-6, 8, 9 (the planned bounties) do not reference formal entity/property names, even though they have defined ontology schema in OntologyView.tsx. For example:
- Card 3 (Adverse Events): Omits formal references like "HAS_ADVERSE_EVENT", "AdverseEvent", "OrganSystem"
- Card 4 (Supply Chain): Omits "MANUFACTURED_BY", "OWNS_BRAND", "PRODUCES_AT"
- Card 5 (Oncology): Omits "PART_OF_REGIMEN", "TreatmentRegimen"
- Card 6 (Biosimilars): Omits "BIOSIMILAR_TO"
- Card 8 (Drug Pipeline): Omits "Pipeline Status", "GRADUATES_TO"
- Card 9 (Clinical Trials): Omits "Trial Outcomes", "HAS_OUTCOME"

**Proposal:** Add formal entity/property name references to the descriptions of planned bounties for consistency. This helps contributors understand the ontology structure before clicking through. For example:
- Card 3: Add "Define HAS_ADVERSE_EVENT relationships from drugs to AdverseEvent entities with severity and frequency"
- Card 4: Add "Create MANUFACTURED_BY relationships linking products to Manufacturer entities"
- Card 8: Add "Define GRADUATES_TO relationship from investigational agents to existing IN entities"

### I7 — Badge Logic: "Allocated" Hardcoded by ID, Not by Data
The badge logic at lines 175-189 of BountyCards.tsx uses hardcoded IDs rather than checking a data field:

```typescript
{(bounty.id === 1 || bounty.id === 2 || bounty.id === 7) && (
  // Allocated badge
)}
{bounty.highPriority && bounty.bountyPage && bounty.id !== 1 && bounty.id !== 2 && bounty.id !== 7 && (
  // Priority badge
)}
```

This means:
- Adding a new live bounty requires updating the hardcoded ID list
- If card 1, 2, or 7 ever lose their live status, the badge would be wrong
- The "Allocated" vs "Priority" distinction is based on hardcoded IDs, not on a data property

**Proposal:** Add an `allocated` boolean field to the Bounty interface (alongside `highPriority`) and use that instead of hardcoded ID checks. This makes the system data-driven and extensible.

### I8 — Card Ordering: IDs Not Sequential
The cards are ordered [1, 2, 7, 3, 4, 5, 6, 8, 9] — not in numerical order. This groups live bounties (1, 2, 7) together, then the remaining planned bounties. This is a deliberate design choice, so not necessarily an inconsistency, but worth noting for anyone maintaining the array.

### I9 — OntologyView.tsx Has Additional Claim Button Logic
In OntologyView.tsx, the Pathogen Coverage section (id: "pathogen-coverage") at line 428 has its own `bountyUrl` and a "Claim This Bounty" button. Only the Pathogen section has this — all other ontology sections lack it. This is consistent with the fact that only Pathogen has a live curator bounty link.

---

## 3. Summary of Proposed Updates

| # | Issue | Severity | Proposed Fix |
|---|-------|----------|--------------|
| I1 | 6/9 cards missing Claim This Bounty links | Low | Await curator publication; no code change needed |
| I2 | Card 3 (Adverse Events) has mixed state (highPriority + no bountyUrl) | Medium | Either add live bountyUrl or remove highPriority |
| I3 | Card 4 (Supply Chain) missing highPriority | Low | Add `highPriority: true` to card 4 |
| I4 | whatToDo/deliverables prose vs. bulleted | Low | Standardise Section component to support both formats |
| I5 | Card 9 (Clinical Trials) whyItMatters is ~300 chars vs ~200 | Low | Trim to ~200 chars to match other cards |
| I6 | Planned bounties lack formal ontology name references | Medium | Add formal entity/property names to descriptions of cards 3, 4, 5, 6, 8, 9 |
| I7 | Badge logic uses hardcoded IDs instead of data fields | Medium | Add `allocated` field to Bounty interface and use it in badge logic |
| I8 | Non-sequential ID ordering in array | Note | Intentional — document as a comment in the array |
| I9 | Only Pathogen section in OntologyView has Claim button | Note | Intentional — only Pathogen has a live bounty |

---

## 4. Formal Syntax Reference (from PathogenBountyPage.tsx and OntologyView.tsx)

The Pathogen Coverage Mapping bounty uses the following formal Geo ontology syntax:

- **Treats** — relational property on Ingredient entities pointing to Pathogen entities (capitalized, not TREATS or treats)
- **Pathogen** — entity type for microbial species (capitalized, not PATH or pathogen)
- **IN** — shorthand for Ingredient entity type
- **WHO BPPL Priority** — property on Pathogen (enum: Critical, High, Medium)

Other bounties follow similar conventions in OntologyView.tsx:
- **Indicated For** / **FDA Indications** — relational property
- **Classified As** / **ATC Classifications** — relational property
- **HAS_ADVERSE_EVENT** — relationship type
- **MANUFACTURED_BY**, **OWNS_BRAND**, **PRODUCES_AT** — supply chain relationships
- **PART_OF_REGIMEN** — oncology relationship
- **BIOSIMILAR_TO** — biosimilar relationship
- **GRADUATES_TO** — pipeline relationship
- **HAS_OUTCOME** — trial outcomes relationship

---

## 5. Root Cause Assessment

The primary driver of inconsistency is the **phased rollout** of bounties:
- Phase 1 (live): Indications (1), ATC (2), Pathogen (7) — fully implemented with curator links, "Allocated" badges, formal syntax
- Phase 2 (draft): Adverse Events (3) — has a priority flag and bountyPage but no curator link
- Phase 3 (planned): Supply Chain (4), Oncology (5), Biosimilars (6), Drug Pipeline (8), Clinical Trials (9) — "Coming Soon" badges, no formal syntax, no live links

Each phase added progressively less content. The recommended fix is to adopt a data-driven approach (add fields like `allocated`, `liveUrl`, `formalEntityNames`) rather than hardcoded ID checks, so that promoting a bounty from Phase 3 → Phase 2 → Phase 1 doesn't require editing the rendering logic.