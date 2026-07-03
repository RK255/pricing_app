import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";
import { CheckSquare, AlertTriangle, Factory, Pill, Dna, Bug, FlaskConical, Target, TestTube, X, ChevronRight } from "lucide-react";
import { useNavigate, useLocation } from "react-router";
import { Header } from "./Header";

interface Bounty {
  id: number;
  title: string;
  icon: typeof CheckSquare;
  description: string;
  whyItMatters: string;
  whatToDo: string;
  deliverables: string;
  highPriority?: boolean;
  bountyPage?: string;
  bountyUrl?: string;
}

const bounties: Bounty[] = [
  {
    id: 1,
    title: "Indications Ontology",
    icon: CheckSquare,
    description: 'Build the schema for linking drugs to what they treat. Create the "Indicated For" relationship structure at both ingredient and product levels, then populate it for 10 high-volume drugs to prove the pattern.',
    whyItMatters: 'Without indication data, the 16,000 products in the space are just shells. Users cannot answer "What treats hypertension?" or traverse from disease to therapy options. This bridges the Pharma and Disease States pillars.',
    whatToDo: "Design the ontology (entity types, relationships, properties), identify authoritative data sources, map indications for the top 10 prescribed drugs, and document the pattern for scaling.",
    deliverables: "Formal schema document, 10 fully-populated drug examples with source attribution, and a contributor guide for extending to the full dataset.",
    highPriority: true,
    bountyPage: "/fda-indications-bounty",
    bountyUrl: "https://curator.geobrowser.io/bounty/19f11bc6f1a62ac434936af814d1f8b5/e4f219c39b2d4fb8a7ec74f2fa283639?spaces=19f11bc6f1a62ac434936af814d1f8b5",
  },
  {
    id: 2,
    title: "ATC Classification Mapping",
    icon: Target,
    description: "Map WHO ATC classification codes to existing Pharma ingredients to enable hierarchical drug class queries and cross-walks to international datasets. Assign all 5 ATC levels to the top 10 ingredients.",
    whyItMatters: "ATC is the global standard for drug categorization. It enables cross-walking to international datasets and querying by mechanism rather than just ingredient name. Currently the space lacks this hierarchical classification.",
    whatToDo: "Identify ATC codes for top 10 ingredients from WHOCC, create all 5 level entities, establish 'Classified As' relationships, and validate hierarchy queries like 'Show all ACE inhibitors'.",
    deliverables: "Complete ATC hierarchy for 10 high-volume drugs with all 5 levels populated, relationship schema, and pattern for scaling.",
    highPriority: true,
    bountyPage: "/atc-bounty",
    bountyUrl: "https://curator.geobrowser.io/bounty/19f11bc6f1a62ac434936af814d1f8b5/3a5443a2d62f4b09918ff06f0013dc0f?spaces=19f11bc6f1a62ac434936af814d1f8b5",
  },
  {
    id: 3,
    title: "Adverse Event Ontology",
    icon: AlertTriangle,
    description: "Build the schema for capturing drug side effects. Define how adverse events attach to drugs, express severity and frequency, and link to affected organ systems. Populate a representative sample from FDA FAERS data.",
    whyItMatters: 'Every drug has risks. Currently there is no systematic way to query safety profiles or compare adverse events across drug classes. This enables questions like "Which statins have the lowest muscle pain rates?"',
    whatToDo: "Design AE entities and relationships (drug → AE → severity → organ system), identify FAERS extraction methodology, create a sample set of ~20 adverse events across 5 drugs, and validate query patterns.",
    deliverables: "AE ontology schema, sample dataset demonstrating all relationship types, data source documentation, and validation that the structure supports meaningful safety queries.",
    highPriority: true,
    bountyPage: "/adverse-events-bounty",
    bountyUrl: "",
  },
  {
    id: 4,
    title: "Supply Chain Ontology",
    icon: Factory,
    description: "Build the schema for mapping manufacturer → brand → product → ingredient relationships. Construct complete subgraphs for the top 3 US manufacturers by revenue to establish the pattern.",
    whyItMatters: "Drugs do not appear from nowhere. Supply chain visibility enables shortage tracking, recall management, and market analysis. Currently the 16,000 products exist as disconnected entities with no manufacturer context.",
    whatToDo: "Define the supply chain hierarchy, identify top 3 manufacturers, build complete relationship chains for each, validate against FDA establishment data, and document the extension pattern.",
    deliverables: "Supply chain ontology schema, three complete manufacturer subgraphs with full relationship chains, source documentation, and pattern guide for additional manufacturers.",
    bountyPage: "/supply-chain-bounty",
    bountyUrl: "",
  },
  {
    id: 5,
    title: "Oncology Treatment Regimens",
    icon: Pill,
    description: "Group oncology drugs into multi-agent treatment protocols. Map 10 widely-used regimens (e.g., R-CHOP, FOLFOX, AC-T) with their component products, dosing sequences, and line-of-therapy indications using NCCN guidelines and published protocols.",
    whyItMatters: "Oncology treats with combinations, not single drugs. The space currently has individual agents but no visibility into how they combine into curative regimens. This connects products into clinically meaningful treatment patterns.",
    whatToDo: "Identify 10 standard regimens from authoritative guidelines, map each component product already in the space, create 'Part of Regimen' relationships, and document dosing schedules and indication context.",
    deliverables: "10 complete regimen subgraphs showing component products and their relationships, guideline source documentation, and schema for additional regimen mapping.",
    bountyPage: "/oncology-regimens-bounty",
    bountyUrl: "",
  },
  {
    id: 6,
    title: "Biosimilar Reference Product Mapping",
    icon: Dna,
    description: "Group all FDA-approved biosimilars by their reference product. For each biosimilar, capture inactive ingredients, interchangeability status, and approved indications. Build the substitution and equivalence relationships in the graph.",
    whyItMatters: "Biosimilars are interchangeable but not identical. Pharmacists need to know substitution eligibility. Clinicians need to see which reference products have biosimilar competition. Currently the space treats biosimilars as unrelated products.",
    whatToDo: "Identify all FDA-listed biosimilars, map to reference products using Purple Book data, extract inactive ingredients from labels, flag interchangeability status, and create 'Biosimilar To' relationships.",
    deliverables: "Complete biosimilar-reference product mappings for all US-approved biosimilars, interchangeability flags, inactive ingredient lists, and relationship schema for future biosimilar approvals.",
    bountyPage: "/biosimilar-bounty",
    bountyUrl: "",
  },
  {
    id: 7,
    title: "Antibiogram Resistance Patterns",
    icon: Bug,
    description: "Develop an ontology for antimicrobial resistance data. Map bacterial pathogens to their resistance profiles against antibiotic classes using CDC antibiogram data, creating queryable patterns of which drugs work against which bugs in which contexts.",
    whyItMatters: "Prescribing antibiotics blindly drives resistance. Local antibiograms guide empiric therapy, but this data is trapped in hospital reports or not aggregated. The space needs bug-drug-resistance relationships to support intelligent prescribing.",
    whatToDo: "Design the resistance ontology (bug → drug → susceptibility/resistance → geography/time), identify CDC NHSN antibiogram data sources, map top 10 resistant pathogens (MRSA, CRE, VRE) against relevant antibiotic classes, and validate geographic stratification.",
    deliverables: "Resistance ontology schema, susceptibility/resistance mappings for priority pathogens, CDC data integration pattern, and queryable geographic resistance profiles.",
    bountyPage: "/antibiogram-bounty",
    bountyUrl: "",
  },
  {
    id: 8,
    title: "Drug Development Pipeline",
    icon: FlaskConical,
    description: "Create entities for drugs in clinical development. Map Phase 1-3 candidates from ClinicalTrials.gov and company pipelines, linking investigational agents to their targets, indications being pursued, and trial status.",
    whyItMatters: "The space captures approved drugs but misses what's coming. Pipeline visibility enables forecasting, competitive intelligence, and early awareness of mechanism classes. Today's Phase 3 is tomorrow's approved product.",
    whatToDo: "Design pipeline entity schema (phase, sponsor, target, indication), extract Phase 2-3 candidates from ClinicalTrials.gov and FDA pipelines, create relationships to targets and disease states, and establish update cadence for status changes.",
    deliverables: "Pipeline ontology schema, 50+ investigational drug entries with trial status, ClinicalTrials.gov integration pattern, and documentation for maintaining currency as trials progress or fail.",
    bountyPage: "/drug-pipeline-bounty",
    bountyUrl: "",
  },
  {
    id: 9,
    title: "Clinical Trial Outcomes Data",
    icon: TestTube,
    description: "Design storage for structured clinical trial results. Capture endpoints, p-values, confidence intervals, hazard ratios, and sample sizes from published trials, linking outcomes to specific drugs and indications.",
    whyItMatters: 'Trial registration data (ClinicalTrials.gov) is just metadata. The actual evidence—did the drug work, how well, in how many patients—lives in publications. Without structured outcome data, the space cannot answer "What is the NNT for atorvastatin in primary prevention?" or compare efficacy across drugs.',
    whatToDo: "Design outcomes ontology (trial → drug → endpoint → result → metric), identify extraction methodology from PubMed and FDA reviews, populate 10 landmark trials with full result sets including primary/secondary endpoints and safety data, and validate query patterns for comparative effectiveness questions.",
    deliverables: "Trial outcomes ontology schema, 10 complete trial result sets with quantitative outcomes, extraction methodology documentation, and demonstrated queryability for evidence-based comparisons.",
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
                {bounty.id === 2 && (
                  <span className="px-2 py-1 bg-cyan-500/20 text-cyan-300 text-xs font-medium rounded-full uppercase">
                    Allocated
                  </span>
                )}
                {bounty.highPriority && bounty.bountyPage && bounty.id !== 2 && (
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
                        <Section title="What To Do" content={bounty.whatToDo} />
                        <Section title="Deliverables" content={bounty.deliverables} />
                        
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

function Section({ title, content }: { title: string; content: string }) {
  return (
    <div className="border-l-2 border-violet-500/30 pl-4">
      <h4 className="text-xs font-semibold text-violet-400 uppercase tracking-wider mb-2">{title}</h4>
      <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{content}</p>
    </div>
  );
}
