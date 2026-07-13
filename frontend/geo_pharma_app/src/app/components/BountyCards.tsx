import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";
import { CheckSquare, AlertTriangle, Factory, Pill, Dna, Activity, FlaskConical, Target, TestTube, X, ChevronRight } from "lucide-react";
import { useNavigate, useLocation } from "react-router";
import { Header } from "./Header";

interface Bounty {
  id: number;
  title: string;
  icon: typeof CheckSquare;
  description: string;
  whyItMatters: string;
  whatToDo: string[];
  deliverables: string[];
  highPriority?: boolean;
  allocated?: boolean;
  bountyPage?: string;
  bountyUrl?: string;
}

// Cards are ordered to group live (allocated) bounties first, then priority, then planned.
const bounties: Bounty[] = [
  {
    id: 1,
    title: "Indications Ontology",
    icon: CheckSquare,
    description: 'Build the schema for linking drugs to what they treat. Create the "Indicated For" relationship structure at both ingredient and product levels, then populate it for 10 high-volume drugs to prove the pattern.',
    whyItMatters: 'Without indication data, the 16,000 products in the space are just shells. Users cannot answer "What treats hypertension?" or traverse from disease to therapy options. This bridges the Pharma and Disease States pillars.',
    whatToDo: [
      "Design the ontology: entity types, relationships, and properties for Indicated For",
      "Identify authoritative data sources for FDA-approved indications",
      "Map indications for the top 10 prescribed drugs using the Indicated For relationship",
      "Document the pattern for scaling to the full dataset",
    ],
    deliverables: [
      "Formal schema document for the Indicated For relationship",
      "10 fully-populated drug examples with source attribution",
      "Contributor guide for extending to the full dataset",
    ],
    highPriority: true,
    allocated: true,
    bountyPage: "/fda-indications-bounty",
    bountyUrl: "https://curator.geobrowser.io/bounty/19f11bc6f1a62ac434936af814d1f8b5/e4f219c39b2d4fb8a7ec74f2fa283639?spaces=19f11bc6f1a62ac434936af814d1f8b5",
  },
  {
    id: 2,
    title: "ATC Classification Mapping",
    icon: Target,
    description: "Map WHO ATC classification codes to existing Pharma ingredients to enable hierarchical drug class queries and cross-walks to international datasets. Assign all 5 ATC levels to the top 10 ingredients.",
    whyItMatters: "ATC is the global standard for drug categorization. It enables cross-walking to international datasets and querying by mechanism rather than just ingredient name. Currently the space lacks this hierarchical classification.",
    whatToDo: [
      "Identify ATC codes for the top 10 ingredients from WHOCC",
      "Create all 5 ATC level entities (Anatomical through Substance)",
      "Establish Classified As relationships linking ingredients to ATC entities",
      "Validate hierarchy queries like 'Show all ACE inhibitors'",
    ],
    deliverables: [
      "Complete ATC hierarchy for 10 high-volume drugs with all 5 levels populated",
      "Classified As relationship schema documented",
      "Pattern guide for scaling to additional ingredients",
    ],
    highPriority: true,
    allocated: true,
    bountyPage: "/atc-bounty",
    bountyUrl: "https://curator.geobrowser.io/bounty/19f11bc6f1a62ac434936af814d1f8b5/3a5443a2d62f4b09918ff06f0013dc0f?spaces=19f11bc6f1a62ac434936af814d1f8b5",
  },
  {
    id: 7,
    title: "Pathogen Coverage Mapping",
    icon: Activity,
    description: "Create Pathogen entities and link them to Ingredients via a Treats relational property. Map 5 antibiotics to the bugs they treat, with resistant variants as separate entities.",
    whyItMatters: "The Pharma space has 16,000+ drug products but no microbiological context. Users can see amoxicillin exists but cannot query which bacteria it kills. This bounty bridges Ingredients to the microbial world.",
    whatToDo: [
      "Create Pathogen entity type with 4 properties: Name, Alias, Resistance Mechanism, WHO BPPL Priority",
      "Add Treats relational property on Ingredients pointing to Pathogen entities",
      "Map 5 oral antibiotics to their pathogen coverage per FDA package insert labels",
      "Create all 14 WHO BPPL 2024 priority pathogens as standalone entities using full formal clinical names from NCBI Taxonomy",
      "Add Description to each Pathogen entity sourced from authoritative reference (CDC, WHO, NCBI) with URL cited",
      "Document ontology expansion in Pharma and produce one-page guide",
    ],
    deliverables: [
      "Pathogen entities (all 14 WHO BPPL 2024 priority pathogens + base species)",
      "5 Ingredients with Treats relationships to covered Pathogens",
      "Source attribution on each Treats edge citing DailyMed set ID",
      "Description sourcing methodology documented",
      "Contributor guide",
    ],
    highPriority: true,
    allocated: true,
    bountyPage: "/antibiogram-bounty",
    bountyUrl: "https://curator.geobrowser.io/bounty/19f11bc6f1a62ac434936af814d1f8b5/7fce355f7c0d4a8589f135bc150c7f90",
  },
  {
    id: 3,
    title: "Adverse Event Ontology",
    icon: AlertTriangle,
    description: "Build the schema for capturing drug side effects. Define AdverseEvent entities linked via Has Adverse Event relationships, express severity and frequency, and link to OrganSystem entities. Populate a representative sample from FDA FAERS data.",
    whyItMatters: 'Every drug has risks. Currently there is no systematic way to query safety profiles or compare adverse events across drug classes. This enables questions like "Which statins have the lowest muscle pain rates?"',
    whatToDo: [
      "Design AdverseEvent entities with severity, frequency, and MedDRA classification",
      "Define Has Adverse Event relationships from drugs to AdverseEvent entities",
      "Link AdverseEvent entities to OrganSystem entities via Affects Organ System",
      "Identify FAERS extraction methodology for adverse event data",
      "Create a sample set of ~20 adverse events across 5 drugs",
      "Validate query patterns for safety profile comparisons",
    ],
    deliverables: [
      "AdverseEvent ontology schema with all relationship types",
      "Sample dataset of ~20 adverse events across 5 drugs",
      "Data source documentation for FAERS extraction",
      "Validation that the structure supports meaningful safety queries",
    ],
    highPriority: true,
    bountyPage: "/adverse-events-bounty",
    bountyUrl: "",
  },
  {
    id: 4,
    title: "Supply Chain Ontology",
    icon: Factory,
    description: "Build the schema for mapping manufacturer → brand → product → ingredient relationships. Create Manufactured By, Owns Brand, and Produces At relationships linking NDC, Manufacturer, and Establishment entities. Construct complete subgraphs for the top 3 US manufacturers by revenue.",
    whyItMatters: "Drugs do not appear from nowhere. Supply chain visibility enables shortage tracking, recall management, and market analysis. Currently the 16,000 products exist as disconnected entities with no manufacturer context.",
    whatToDo: [
      "Define the supply chain hierarchy with Manufacturer and Establishment entity types",
      "Create Manufactured By, Owns Brand, and Produces At relationships",
      "Identify the top 3 US manufacturers by revenue",
      "Build complete relationship chains for each manufacturer",
      "Validate against FDA establishment registration data",
      "Document the extension pattern for additional manufacturers",
    ],
    deliverables: [
      "Supply chain ontology schema with all relationship types",
      "Three complete manufacturer subgraphs with full relationship chains",
      "Source documentation from FDA establishment data",
      "Pattern guide for adding additional manufacturers",
    ],
    highPriority: true,
    bountyPage: "/supply-chain-bounty",
    bountyUrl: "",
  },
  {
    id: 5,
    title: "Oncology Treatment Regimens",
    icon: Pill,
    description: "Group oncology drugs into multi-agent treatment protocols. Map 10 widely-used regimens (e.g., R-CHOP, FOLFOX, AC-T) with their component products, dosing sequences, and line-of-therapy indications using NCCN guidelines and published protocols.",
    whyItMatters: "Oncology treats with combinations, not single drugs. The space currently has individual agents but no visibility into how they combine into curative regimens. This connects products into clinically meaningful treatment patterns.",
    whatToDo: [
      "Identify 10 standard regimens from authoritative NCCN guidelines",
      "Map each component product already in the space to its regimen",
      "Create Part of Regimen relationships linking Ingredients to TreatmentRegimen entities",
      "Document dosing schedules and indication context for each regimen",
      "Define RegimenComponent and IndicationContext entity types",
    ],
    deliverables: [
      "10 complete regimen subgraphs showing component products and relationships",
      "Guideline source documentation for each regimen",
      "Schema for additional regimen mapping",
    ],
    bountyPage: "/oncology-regimens-bounty",
    bountyUrl: "",
  },
  {
    id: 6,
    title: "Biosimilar Reference Product Mapping",
    icon: Dna,
    description: "Group all FDA-approved biosimilars by their reference product. For each biosimilar, capture inactive ingredients, interchangeability status, and approved indications. Build the Biosimilar To relationships in the graph using Purple Book data.",
    whyItMatters: "Biosimilars are interchangeable but not identical. Pharmacists need to know substitution eligibility. Clinicians need to see which reference products have biosimilar competition. Currently the space treats biosimilars as unrelated products.",
    whatToDo: [
      "Identify all FDA-listed biosimilars from the Purple Book",
      "Map each biosimilar to its reference product using Biosimilar To relationships",
      "Extract inactive ingredients from FDA package insert labels",
      "Flag interchangeability status for each biosimilar",
      "Create Biosimilar To relationships linking SBD entities to reference products",
    ],
    deliverables: [
      "Complete biosimilar-reference product mappings for all US-approved biosimilars",
      "Interchangeability flags for each biosimilar",
      "Inactive ingredient lists extracted from labels",
      "Relationship schema for future biosimilar approvals",
    ],
    bountyPage: "/biosimilar-bounty",
    bountyUrl: "",
  },
  {
    id: 8,
    title: "Drug Development Pipeline",
    icon: FlaskConical,
    description: "Create entities for drugs in clinical development. Map Phase 1-3 candidates from ClinicalTrials.gov and company pipelines, linking investigational agents to their targets, indications being pursued, and trial status. Define Graduates To relationships for agents that later receive approval.",
    whyItMatters: "The space captures approved drugs but misses what's coming. Pipeline visibility enables forecasting, competitive intelligence, and early awareness of mechanism classes. Today's Phase 3 is tomorrow's approved product.",
    whatToDo: [
      "Design pipeline entity schema with Phase, Sponsor, Target, and Indication properties",
      "Extract Phase 2-3 candidates from ClinicalTrials.gov and FDA pipelines",
      "Create InvestigationalDrug, ClinicalTrial, DrugTarget, and Sponsor entities",
      "Link investigational agents to targets and disease states",
      "Define Graduates To relationships for agents that receive approval",
      "Establish update cadence for status changes as trials progress",
    ],
    deliverables: [
      "Pipeline ontology schema with all entity types",
      "50+ investigational drug entries with trial status",
      "ClinicalTrials.gov integration pattern documented",
      "Documentation for maintaining currency as trials progress or fail",
    ],
    bountyPage: "/drug-pipeline-bounty",
    bountyUrl: "",
  },
  {
    id: 9,
    title: "Clinical Trial Outcomes Data",
    icon: TestTube,
    description: "Design storage for structured clinical trial results. Capture endpoints, p-values, confidence intervals, hazard ratios, and sample sizes from published trials, linking outcomes to specific drugs and indications via Has Outcome relationships.",
    whyItMatters: "Trial registration data is just metadata. The actual evidence — did the drug work, how well, in how many patients — lives in publications. Without structured outcome data, the space cannot support comparative effectiveness queries across drugs.",
    whatToDo: [
      "Design outcomes ontology with TrialOutcome, Endpoint, and StatisticalResult entities",
      "Define Has Outcome relationships linking drugs to TrialOutcome entities",
      "Identify extraction methodology from PubMed and FDA reviews",
      "Populate 10 landmark trials with full result sets including primary and secondary endpoints",
      "Validate query patterns for comparative effectiveness questions",
    ],
    deliverables: [
      "Trial outcomes ontology schema with all entity types",
      "10 complete trial result sets with quantitative outcomes",
      "Extraction methodology documentation",
      "Demonstrated queryability for evidence-based comparisons",
    ],
    bountyPage: "/clinical-trials-bounty",
    bountyUrl: "",
  },
];

export function BountyCards() {
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedId, setExpandedId] = useState<number | null>(
    location.state?.expandedBountyId ?? null
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-100 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-violet-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-3xl" />
      </div>

      <Header />

      <div className="relative max-w-6xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Community Bounties</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">Contribute to the Pharma Space ecosystem and earn rewards</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bounties.map((bounty, i) => (
            <motion.div
              key={bounty.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => bounty.bountyPage ? setExpandedId(expandedId === bounty.id ? null : bounty.id) : null}
              className={`bg-gray-50 dark:bg-[#0a0a14] border rounded-2xl p-6 transition-all shadow-lg shadow-black/10 dark:shadow-black/20 ${
                bounty.bountyPage
                  ? "cursor-pointer hover:border-pink-500/30 hover:shadow-xl hover:shadow-black/10 dark:shadow-black/30"
                  : "cursor-not-allowed opacity-40 grayscale"
              } ${
                bounty.highPriority ? "border-l-4 border-l-pink-500 border-gray-200 dark:border-gray-800" : "border-gray-200 dark:border-gray-800"
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="bg-gradient-to-br from-violet-500 to-pink-500 rounded-xl p-3 shadow-lg shadow-violet-500/10">
                    <bounty.icon className="w-5 h-5 text-gray-900 dark:text-white" />
                  </div>
                  <h3 className="font-semibold text-gray-900 dark:text-white leading-tight text-xl">{bounty.title}</h3>
                </div>
                {bounty.allocated && (
                  <span className="px-2 py-1 bg-cyan-500/20 text-cyan-300 text-xs font-medium rounded-full uppercase">
                    Allocated
                  </span>
                )}
                {!bounty.allocated && bounty.highPriority && bounty.bountyPage && (
                  <span className="px-2 py-1 bg-pink-500/20 text-pink-300 text-xs font-medium rounded-full uppercase">
                    Priority
                  </span>
                )}
                {!bounty.bountyPage && (
                  <span className="px-2 py-1 bg-gray-500/20 text-gray-600 dark:text-gray-400 text-xs font-medium rounded-full uppercase whitespace-nowrap">
                    Coming Soon
                  </span>
                )}
              </div>


              <p className="text-sm text-gray-700 dark:text-gray-300 mb-4 line-clamp-3">{bounty.description}</p>

              <div className="flex items-center text-xs font-medium">
                {bounty.bountyPage ? (
                  <>
                    <span className="text-violet-400">Click to {expandedId === bounty.id ? "collapse" : "expand"}</span>
                    <ChevronRight className={`w-4 h-4 ml-1 transition-transform ${expandedId === bounty.id ? "rotate-90" : ""}`} />
                  </>
                ) : (
                  <span className="text-gray-500">Coming Soon</span>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        <AnimatePresence>
          {expandedId && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40"
                onClick={() => setExpandedId(null)}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="fixed inset-4 md:inset-20 lg:inset-32 bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl z-50 overflow-hidden flex flex-col shadow-xl shadow-black/10 dark:shadow-black/30"
              >
                {(() => {
                  const bounty = bounties.find(b => b.id === expandedId)!;
                  return (
                    <>
                      <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-start justify-between bg-gradient-to-r from-violet-500/5 to-transparent">
                        <div className="flex items-center gap-4">
                          <div className="bg-gradient-to-br from-violet-500 to-pink-500 rounded-xl p-3 shadow-lg">
                            <bounty.icon className="w-6 h-6 text-gray-900 dark:text-white" />
                          </div>
                          <div>
                            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">{bounty.title}</h2>
                            {bounty.highPriority && (
                              <span className="inline-block mt-1 px-2 py-0.5 bg-pink-500/20 text-pink-300 text-xs font-medium rounded-full uppercase">
                                High Priority Bounty
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => setExpandedId(null)}
                          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                        >
                          <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                        </button>
                      </div>
                      
                      <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        <Section title="Description" content={bounty.description} />
                        <Section title="Why It Matters" content={bounty.whyItMatters} />
                        <Section title="What To Do" list={bounty.whatToDo} />
                        <Section title="Deliverables" list={bounty.deliverables} />
                        
                        <div className="pt-4 border-t border-gray-200 dark:border-gray-800 space-y-3">
                          {bounty.bountyPage && (
                            <button
                              onClick={() => navigate(bounty.bountyPage!, { state: { expandedBountyId: bounty.id } })}
                              className="w-full py-3 bg-gradient-to-r from-cyan-500 to-violet-500 hover:from-cyan-400 hover:to-violet-400 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                            >
                              View Bounty Page
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          )}
                          {bounty.bountyUrl ? (
                            <a
                              href={bounty.bountyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-3 bg-violet-500 hover:bg-violet-600 text-white rounded-lg font-medium transition-colors text-center block"
                            >
                              Claim This Bounty
                            </a>
                          ) : (
                            <button
                              disabled
                              className="w-full py-3 bg-gray-700 text-gray-600 dark:text-gray-400 rounded-lg font-medium cursor-not-allowed opacity-50"
                            >
                              Claim This Bounty (Not Yet Live)
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  );
                })()}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Section({ title, content, list }: { title: string; content?: string; list?: string[] }) {
  return (
    <div className="border-l-2 border-violet-500/30 pl-4">
      <h4 className="text-xs font-semibold text-violet-400 uppercase tracking-wider mb-2">{title}</h4>
      {list ? (
        <ul className="space-y-2">
          {list.map((item, idx) => (
            <li key={idx} className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed flex items-start gap-2">
              <span className="text-violet-400 mt-0.5 flex-shrink-0">▸</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{content}</p>
      )}
    </div>
  );
}
