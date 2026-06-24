import { motion } from "motion/react";
import { ArrowLeft, ChevronDown, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router";
import { useState } from "react";
import { Header } from "./Header";

interface Entity {
  name: string;
  propertyCount: number;
  properties: string[];
  newProperties?: string[];
  note?: string;
}

interface Layer {
  level?: number;
  title: string;
  entityCount: number;
  entities: Entity[];
  isAttachmentPoint?: boolean;
  isNew?: boolean;
}

interface OntologySection {
  id: string;
  title: string;
  subtitle: string;
  attachmentPoint?: string;
  layers: Layer[];
}

const ontologySections: OntologySection[] = [
  {
    id: "rxnorm",
    title: "RxNorm Drug Product Ontology",
    subtitle: "Drug product database curated and designed using the RxNorm database from the US National Institutes of Medicine.",
    layers: [
      {
        level: 0,
        title: "Active Ingredients",
        entityCount: 3,
        entities: [
          {
            name: "Ingredient",
            propertyCount: 17,
            properties: ["Semantic clinical drugs", "SMILES", "Pmid", "Multiple ingredients", "Canadian Branded Drugs", "RxCUI", "Semantic branded drugs", "Inchikey", "Tags", "Topics", "Canadian Generic Drugs", "Precise ingredients", "Dose forms", "Brand names", "Brand packs", "NDCs", "Generic packs"]
          },
          {
            name: "Multiple Ingredient",
            propertyCount: 13,
            properties: ["Semantic branded drugs", "Canadian Generic Drugs", "Canadian Branded Drugs", "Semantic clinical drugs", "Topics", "Multiple ingredients", "Tags", "RxCUI", "Pmid", "Ingredients", "Dose forms", "Brand names", "Precise ingredients"]
          },
          {
            name: "Precise Ingredient",
            propertyCount: 13,
            properties: ["Pmid", "Precise ingredient", "Canadian Generic Drugs", "Dose forms", "Tags", "Multiple ingredients", "Semantic clinical drugs", "Ingredients", "Topics", "Semantic branded drugs", "Canadian Branded Drugs", "Brand names", "RxCUI"]
          }
        ]
      },
      {
        level: 1,
        title: "Drug Products",
        entityCount: 4,
        entities: [
          {
            name: "Canadian Branded Drug",
            propertyCount: 2,
            properties: ["DINs", "Related RxCUI"]
          },
          {
            name: "Canadian Generic Drug",
            propertyCount: 2,
            properties: ["Related RxCUI", "DINs"]
          },
          {
            name: "Semantic Branded Drug",
            propertyCount: 9,
            properties: ["Multiple ingredients", "Precise ingredients", "Tags", "RxCUI", "Brand packs", "Topics", "Ingredients", "Brand names", "NDCs"]
          },
          {
            name: "Semantic Clinical Drug",
            propertyCount: 4,
            properties: ["RxCUI", "Generic packs", "Multiple ingredients", "Precise ingredients"]
          }
        ]
      },
      {
        level: 2,
        title: "Product Codes",
        entityCount: 4,
        entities: [
          {
            name: "DIN",
            propertyCount: 5,
            properties: ["Canadian Drug Labeler", "ATC Code", "BC Pharmacare Unit Price", "Ontario ODB Unit Price", "Nova Scotia Unit Price"]
          },
          {
            name: "Generic Pack",
            propertyCount: 4,
            properties: ["RxCUI", "NDCs", "Semantic clinical drugs", "Dose forms"]
          },
          {
            name: "NDC",
            propertyCount: 19,
            properties: ["Dosage Form Score", "Cost Plus Unit Price", "US Drug Application Approval Number", "US Drug Labeler", "US Drug Marketing Start Date", "NDC10", "Dosage Form Size", "Dosage Form Shape", "SPL Set ID", "NADAC Unit Price", "Dosage Form Imprint Code", "Dosage Form Color", "NDC11", "US Drug Approval Type", "FDA Drug Label Type", "Dosage Form Color Description", "Topics", "Tags", "Drug Marketing Status"]
          },
          {
            name: "Brand Pack",
            propertyCount: 5,
            properties: ["Dose forms", "RxCUI", "Brand names"]
          }
        ]
      }
    ]
  },
  {
    id: "fda-indications",
    title: "FDA Indications Ontology Expansion",
    subtitle: "Adding FDA-approved indications to Semantic Branded Drugs (SBD) at the product level. New 'FDA Indications' property attaches to SBD entities, linking to new FDA Indication entities with ICD10 codes.",
    attachmentPoint: "Layer 1 — Semantic Branded Drug (SBD)",
    layers: [
      {
        level: 0,
        title: "Active Ingredients (Unchanged)",
        entityCount: 1,
        entities: [
          {
            name: "Ingredient (IN)",
            propertyCount: 17,
            properties: ["Semantic clinical drugs", "SMILES", "Pmid", "Multiple ingredients", "Canadian Branded Drugs", "RxCUI", "Semantic branded drugs", "Inchikey", "Tags", "Topics", "Canadian Generic Drugs", "Precise ingredients", "Dose forms", "Brand names", "Brand packs", "NDCs", "Generic packs"],
            note: "No direct attachment — unchanged"
          }
        ]
      },
      {
        level: 1,
        title: "Drug Products (Attachment Point)",
        entityCount: 1,
        isAttachmentPoint: true,
        entities: [
          {
            name: "Semantic Branded Drug (SBD)",
            propertyCount: 10,
            properties: ["Multiple ingredients", "Precise ingredients", "Tags", "RxCUI", "Brand packs", "Topics", "Ingredients", "Brand names", "NDCs", "FDA Indications"],
            newProperties: ["FDA Indications"],
            note: "ATTACHMENT POINT — New 'FDA Indications' property added"
          }
        ]
      },
      {
        title: "FDA Indications",
        entityCount: 1,
        isNew: true,
        entities: [
          {
            name: "FDA Indication",
            propertyCount: 2,
            properties: ["ICD10 Code", "Indication Name"],
            note: "NEW ENTITY — Created by this bounty"
          }
        ]
      }
    ]
  },
  {
    id: "atc-classification",
    title: "ATC Classification Ontology Expansion",
    subtitle: "Adding WHO ATC classification codes to Ingredients at the ingredient level. New 'ATC Classification' property attaches to IN entities, linking to 5-level ATC hierarchy entities.",
    attachmentPoint: "Layer 0 — Ingredient (IN)",
    layers: [
      {
        level: 0,
        title: "Active Ingredients (Attachment Point)",
        entityCount: 1,
        isAttachmentPoint: true,
        entities: [
          {
            name: "Ingredient (IN)",
            propertyCount: 18,
            properties: ["Semantic clinical drugs", "SMILES", "Pmid", "Multiple ingredients", "Canadian Branded Drugs", "RxCUI", "Semantic branded drugs", "Inchikey", "Tags", "Topics", "Canadian Generic Drugs", "Precise ingredients", "Dose forms", "Brand names", "Brand packs", "NDCs", "Generic packs", "ATC Classifications"],
            newProperties: ["ATC Classifications"],
            note: "ATTACHMENT POINT — New 'ATC Classifications' property added"
          }
        ]
      },
      {
        title: "ATC Classification",
        entityCount: 5,
        isNew: true,
        entities: [
          {
            name: "ATC Level 1 — Anatomical",
            propertyCount: 2,
            properties: ["ATC Code", "Level Name"],
            note: "NEW ENTITY — e.g., C (Cardiovascular System)"
          },
          {
            name: "ATC Level 2 — Therapeutic",
            propertyCount: 3,
            properties: ["ATC Code", "Level Name", "Parent L1"],
            note: "NEW ENTITY — e.g., C09 (ACE inhibitors)"
          },
          {
            name: "ATC Level 3 — Pharmacological",
            propertyCount: 3,
            properties: ["ATC Code", "Level Name", "Parent L2"],
            note: "NEW ENTITY — e.g., C09A (ACE inhibitors, plain)"
          },
          {
            name: "ATC Level 4 — Chemical",
            propertyCount: 3,
            properties: ["ATC Code", "Level Name", "Parent L3"],
            note: "NEW ENTITY — e.g., C09AA (ACE inhibitors, plain)"
          },
          {
            name: "ATC Level 5 — Substance",
            propertyCount: 3,
            properties: ["ATC Code", "Level Name", "Parent L4"],
            note: "NEW ENTITY — e.g., C09AA02 (Enalapril)"
          }
        ]
      }
    ]
  }
];

const layerColors: Record<number, string> = {
  0: "bg-pink-500/20 text-pink-300 border border-pink-500/30",
  1: "bg-violet-500/20 text-violet-300 border border-violet-500/30",
  2: "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30",
};

export function OntologyView() {
  const navigate = useNavigate();
  const [expandedLayers, setExpandedLayers] = useState<Set<string>>(new Set());
  const [expandedEntities, setExpandedEntities] = useState<Set<string>>(new Set());

  const toggleLayer = (key: string) => {
    const newExpanded = new Set(expandedLayers);
    if (newExpanded.has(key)) newExpanded.delete(key);
    else newExpanded.add(key);
    setExpandedLayers(newExpanded);
  };

  const toggleEntity = (entityKey: string) => {
    const newExpanded = new Set(expandedEntities);
    if (newExpanded.has(entityKey)) newExpanded.delete(key);
    else newExpanded.add(entityKey);
    setExpandedEntities(newExpanded);
  };

  return (
    <div className="min-h-screen bg-[#05050f] text-gray-100 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 right-1/3 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 left-1/3 w-[500px] h-[500px] bg-violet-500/5 rounded-full blur-3xl" />
      </div>

      <Header />

      <div className="relative max-w-5xl mx-auto px-4 py-8">
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate("/")}
          className="mb-6 flex items-center gap-2 text-violet-400 hover:text-violet-300 transition-colors text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Explorer
        </motion.button>

        <div className="space-y-12">
          {ontologySections.map((section, sectionIdx) => (
            <motion.div
              key={section.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: sectionIdx * 0.1 }}
            >
              <div className="mb-6">
                <h1 className="text-3xl font-bold text-white mb-2">{section.title}</h1>
                <p className="text-gray-400 text-sm mb-2">{section.subtitle}</p>
                {section.attachmentPoint && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-mono">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    Attachment Point: {section.attachmentPoint}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {section.layers.map((layer, layerIdx) => {
                  const layerKey = `${section.id}-${layerIdx}`;
                  const isLayerExpanded = expandedLayers.has(layerKey);

                  return (
                    <div
                      key={layerKey}
                      className={`bg-[#0a0a14] border rounded-2xl overflow-hidden ${
                        layer.isAttachmentPoint
                          ? "border-cyan-500/40 shadow-[0_0_20px_rgba(34,211,238,0.1)]"
                          : layer.isNew
                          ? "border-amber-500/30"
                          : "border-gray-800"
                      }`}
                    >
                      <button
                        onClick={() => toggleLayer(layerKey)}
                        className="w-full px-6 py-4 flex items-center justify-between hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                            layer.isNew
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                              : layerColors[layer.level ?? 0]
                          }`}>
                            {layer.isNew ? "NEW" : `Layer ${layer.level}`}
                          </div>
                          <div className="text-left">
                            <h3 className="font-bold text-white">{layer.title}</h3>
                            <p className="text-sm text-gray-500">{layer.entityCount} entity types</p>
                          </div>
                        </div>
                        {isLayerExpanded ? (
                          <ChevronDown className="w-5 h-5 text-gray-500" />
                        ) : (
                          <ChevronRight className="w-5 h-5 text-gray-500" />
                        )}
                      </button>

                      {isLayerExpanded && (
                        <div className="border-t border-gray-800">
                          {layer.entities.map((entity, entityIdx) => {
                            const entityKey = `${section.id}-${layerIdx}-${entityIdx}`;
                            const isEntityExpanded = expandedEntities.has(entityKey);

                            return (
                              <div key={entityKey} className="border-b border-gray-800 last:border-b-0">
                                <button
                                  onClick={() => toggleEntity(entityKey)}
                                  className="w-full px-6 py-3 flex items-center justify-between hover:bg-white/5 transition-colors bg-[#05050f]/50"
                                >
                                  <div className="flex items-center gap-3">
                                    <span className="font-semibold text-white">{entity.name}</span>
                                    <span className="text-xs text-gray-500">{entity.propertyCount} properties</span>
                                  </div>
                                  {isEntityExpanded ? (
                                    <ChevronDown className="w-4 h-4 text-gray-500" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4 text-gray-500" />
                                  )}
                                </button>

                                {isEntityExpanded && (
                                  <div className="px-6 pb-4 pt-2">
                                    {entity.note && (
                                      <div className={`text-xs mb-3 px-3 py-2 rounded-lg ${
                                        entity.note.includes("ATTACHMENT POINT")
                                          ? "bg-cyan-500/10 text-cyan-300 border border-cyan-500/20"
                                          : entity.note.includes("NEW")
                                          ? "bg-amber-500/10 text-amber-300 border border-amber-500/20"
                                          : "bg-gray-800/50 text-gray-400"
                                      }`}>
                                        {entity.note}
                                      </div>
                                    )}
                                    <div className="text-xs text-violet-400 font-semibold uppercase tracking-wider mb-2">Properties</div>
                                    <div className="flex flex-wrap gap-2">
                                      {entity.properties.map((prop, propIdx) => {
                                        const isNew = entity.newProperties?.includes(prop);
                                        return (
                                          <span
                                            key={propIdx}
                                            className={`px-2 py-1 text-xs rounded border ${
                                              isNew
                                                ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/30 font-semibold"
                                                : "bg-gray-800 text-gray-300 border-gray-700"
                                            }`}
                                          >
                                            {prop}{isNew && " ✨"}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
