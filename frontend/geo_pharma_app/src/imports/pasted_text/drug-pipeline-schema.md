Bounty 4: Oncology Treatment Regimens

Description
Group oncology drugs into multi-agent treatment protocols. Map 10 widely-used regimens (e.g., R-CHOP, FOLFOX, AC-T) with their component products, dosing sequences, and line-of-therapy indications using NCCN guidelines and published protocols.

Why it matters
Oncology treats with combinations, not single drugs. The space currently has individual agents but no visibility into how they combine into curative regimens. This connects products into clinically meaningful treatment patterns.

What to do
Identify 10 standard regimens from authoritative guidelines, map each component product already in the space, create "Part of Regimen" relationships, and document dosing schedules and indication context.

Deliverables
10 complete regimen subgraphs showing component products and their relationships, guideline source documentation, and schema for additional regimen mapping.
Bounty 5: Biosimilar Reference Product Mapping

Description
Group all FDA-approved biosimilars by their reference product. For each biosimilar, capture inactive ingredients, interchangeability status, and approved indications. Build the substitution and equivalence relationships in the graph.

Why it matters
Biosimilars are interchangeable but not identical. Pharmacists need to know substitution eligibility. Clinicians need to see which reference products have biosimilar competition. Currently the space treats biosimilars as unrelated products.

What to do
Identify all FDA-listed biosimilars, map to reference products using Purple Book data, extract inactive ingredients from labels, flag interchangeability status, and create "Biosimilar To" relationships.

Deliverables
Complete biosimilar-reference product mappings for all US-approved biosimilars, interchangeability flags, inactive ingredient lists, and relationship schema for future biosimilar approvals.
Bounty 6: Antibiogram Resistance Patterns

Description
Develop an ontology for antimicrobial resistance data. Map bacterial pathogens to their resistance profiles against antibiotic classes using CDC antibiogram data, creating queryable patterns of which drugs work against which bugs in which contexts.

Why it matters
Prescribing antibiotics blindly drives resistance. Local antibiograms guide empiric therapy, but this data is trapped in hospital reports or not aggregated. The space needs bug-drug-resistance relationships to support intelligent prescribing.

What to do
Design the resistance ontology (bug → drug → susceptibility/resistance → geography/time), identify CDC NHSN antibiogram data sources, map top 10 resistant pathogens (MRSA, CRE, VRE) against relevant antibiotic classes, and validate geographic stratification.

Deliverables
Resistance ontology schema, susceptibility/resistance mappings for priority pathogens, CDC data integration pattern, and queryable geographic resistance profiles.
Bounty 7: Drug Development Pipeline

Description
Create entities for drugs in clinical development. Map Phase 1-3 candidates from ClinicalTrials.gov and company pipelines, linking investigational agents to their targets, indications being pursued, and trial status.

Why it matters
The space captures approved drugs but misses what's coming. Pipeline visibility enables forecasting, competitive intelligence, and early awareness of mechanism classes. Today's Phase 3 is tomorrow's approved product.

What to do
Design pipeline entity schema (phase, sponsor, target, indication), extract Phase 2-3 candidates from ClinicalTrials.gov and FDA pipelines, create relationships to targets and disease states, and establish update cadence for status changes.

Deliverables
Pipeline ontology schema, 50+ investigational drug entries with trial status, ClinicalTrials.gov integration pattern, and documentation for maintaining currency as trials progress or fail.
Bounty 8: ATC Classification Mapping

Description
Map the WHO Anatomical Therapeutic Chemical classification to the Pharma space. Assign all 5 ATC levels (anatomical group, therapeutic subgroup, pharmacological subgroup, chemical subgroup, chemical substance) to the top 10 ingredients/products.

Why it matters
ATC is the global standard for drug categorization. It enables cross-walking to international datasets, understanding therapeutic class relationships, and querying by mechanism rather than just ingredient name. Currently the space lacks this hierarchical classification.

What to do
Identify ATC codes for top 10 ingredients from WHOCC or FDA mappings, create all 5 level entities in the graph, establish "Classified As" relationships, and validate that the hierarchy supports queries like "Show all ACE inhibitors" (pharmacological level) or "All cardiovascular drugs" (anatomical level).

Deliverables
Complete ATC hierarchy for 10 high-volume drugs with all 5 levels populated, relationship schema linking ingredients to classification nodes, and pattern for scaling to full ingredient set.
Bounty 9: Clinical Trial Outcomes Data

Description
Design storage for structured clinical trial results. Capture endpoints, p-values, confidence intervals, hazard ratios, and sample sizes from published trials, linking outcomes to specific drugs and indications.

Why it matters
Trial registration data (ClinicalTrials.gov) is just metadata. The actual evidence—did the drug work, how well, in how many patients—lives in publications. Without structured outcome data, the space cannot answer "What is the NNT for atorvastatin in primary prevention?" or compare efficacy across drugs.

What to do
Design outcomes ontology (trial → drug → endpoint → result → metric), identify extraction methodology from PubMed and FDA reviews, populate 10 landmark trials with full result sets including primary/secondary endpoints and safety data, and validate query patterns for comparative effectiveness questions.

Deliverables
Trial outcomes ontology schema, 10 complete trial result sets with quantitative outcomes, extraction methodology documentation, and demonstrated queryability for evidence-based comparisons.
