import { motion } from "motion/react";
import { ArrowLeft, ChevronDown, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router";
import { useState } from "react";
import { Header } from "./Header";

const ontologyData = {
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
};

export function OntologyView() {
  const navigate = useNavigate();
  const [expandedLayers, setExpandedLayers] = useState<Set<number>>(new Set([0, 1, 2]));
  const [expandedEntities, setExpandedEntities] = useState<Set<string>>(new Set());

  const toggleLayer = (layer: number) => {
    const newExpanded = new Set(expandedLayers);
    if (newExpanded.has(layer)) newExpanded.delete(layer);
    else newExpanded.add(layer);
    setExpandedLayers(newExpanded);
  };

  const toggleEntity = (entityKey: string) => {
    const newExpanded = new Set(expandedEntities);
    if (newExpanded.has(entityKey)) newExpanded.delete(entityKey);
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

        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">{ontologyData.title}</h1>
          <p className="text-gray-400 text-sm">{ontologyData.subtitle}</p>
        </motion.div>

        <div className="space-y-4">
          {ontologyData.layers.map((layer, layerIdx) => (
            <motion.div
              key={layer.level}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: layerIdx * 0.1 }}
              className="bg-[#0a0a14] border border-gray-800 rounded-2xl overflow-hidden"
            >
              <button
                onClick={() => toggleLayer(layerIdx)}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-sm font-bold">
                    {layer.level}
                  </div>
                  <div className="text-left">
                    <h3 className="font-bold text-white">{layer.title}</h3>
                    <p className="text-sm text-gray-500">{layer.entityCount} entity types</p>
                  </div>
                </div>
                {expandedLayers.has(layerIdx) ? (
                  <ChevronDown className="w-5 h-5 text-gray-500" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-gray-500" />
                )}
              </button>

              {expandedLayers.has(layerIdx) && (
                <div className="border-t border-gray-800">
                  {layer.entities.map((entity, entityIdx) => {
                    const entityKey = `${layer.level}-${entityIdx}`;
                    const isExpanded = expandedEntities.has(entityKey);
                    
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
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-gray-500" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-gray-500" />
                          )}
                        </button>
                        
                        {isExpanded && (
                          <div className="px-6 pb-4 pt-2">
                            <div className="text-xs text-violet-400 font-semibold uppercase tracking-wider mb-2">Properties</div>
                            <div className="flex flex-wrap gap-2">
                              {entity.properties.map((prop, propIdx) => (
                                <span
                                  key={propIdx}
                                  className="px-2 py-1 bg-gray-800 text-gray-300 text-xs rounded border border-gray-700"
                                >
                                  {prop}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
