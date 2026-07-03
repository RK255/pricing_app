import { motion } from "motion/react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState, Fragment } from "react";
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
  },
  {
    id: "adverse-events",
    title: "Adverse Event Ontology",
    subtitle: "Adding adverse event profiles to drugs at both ingredient and product levels. New 'Adverse Events' property attaches to SBD and SCD entities, linking to AdverseEvent and OrganSystem entities with severity, frequency, MedDRA classification, and FAERS traceability.",
    attachmentPoint: "Layer 1 — Semantic Branded Drug (SBD) & Semantic Clinical Drug (SCD)",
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
            properties: ["Semantic clinical drugs", "SMILES", "Pmid", "Multiple ingredients", "Canadian Branded Drugs", "RxCUI", "Semantic branded drugs", "Inchikey", "Tags", "Topics", "Canadian Generic Drugs", "Precise ingredients", "Dose forms", "Brand names", "Brand packs", "NDCs", "Generic packs", "Adverse Events"],
            newProperties: ["Adverse Events"],
            note: "ATTACHMENT POINT — New 'Adverse Events' property added. AEs link to IN, SBD, and SCD via HAS_ADVERSE_EVENT."
          }
        ]
      },
      {
        level: 1,
        title: "Drug Products (Attachment Point)",
        entityCount: 2,
        isAttachmentPoint: true,
        entities: [
          {
            name: "Semantic Branded Drug (SBD)",
            propertyCount: 10,
            properties: ["Multiple ingredients", "Precise ingredients", "Tags", "RxCUI", "Brand packs", "Topics", "Ingredients", "Brand names", "NDCs", "Adverse Events"],
            newProperties: ["Adverse Events"],
            note: "ATTACHMENT POINT — New 'Adverse Events' property added. Product-level AE attachment where FAERS identifies specific brands."
          },
          {
            name: "Semantic Clinical Drug (SCD)",
            propertyCount: 5,
            properties: ["RxCUI", "Generic packs", "Multiple ingredients", "Precise ingredients", "Adverse Events"],
            newProperties: ["Adverse Events"],
            note: "ATTACHMENT POINT — New 'Adverse Events' property added. Product-level AE attachment for generic products."
          }
        ]
      },
      {
        title: "Adverse Events & Organ Systems",
        entityCount: 2,
        isNew: true,
        entities: [
          {
            name: "AdverseEvent (AE)",
            propertyCount: 8,
            properties: ["Name", "Severity", "Frequency", "FAERS Case ID", "MedDRA Code", "MedDRA Preferred Term", "Report Date", "FAERS Source Quarter"],
            note: "NEW ENTITY — Unique per drug+event pair (identified by {rxcui}:{meddra_code}). Linked via HAS_ADVERSE_EVENT from IN/SBD/SCD."
          },
          {
            name: "OrganSystem (OS)",
            propertyCount: 1,
            properties: ["Name"],
            note: "NEW ENTITY — Named using MedDRA System Organ Class (SOC) terminology. Linked from AE via AFFECTS_ORGAN_SYSTEM."
          }
        ]
      }
    ]
  },
  {
    id: "supply-chain",
    title: "Supply Chain Ontology",
    subtitle: "Mapping manufacturer → brand → product → ingredient relationships across the US pharmaceutical supply chain. New 'Manufacturer' property on NDC entities, with Manufacturer and Establishment entities linking to existing BN, SBD, and NDC entities via MANUFACTURED_BY, OWNS_BRAND, OPERATES_FACILITY, and PRODUCES_AT relations.",
    attachmentPoint: "Layer 2 — NDC",
    layers: [
      {
        level: 2,
        title: "Product Codes (Attachment Point)",
        entityCount: 1,
        isAttachmentPoint: true,
        entities: [
          {
            name: "NDC",
            propertyCount: 20,
            properties: ["Dosage Form Score", "Cost Plus Unit Price", "US Drug Application Approval Number", "US Drug Labeler", "US Drug Marketing Start Date", "NDC10", "Dosage Form Size", "Dosage Form Shape", "SPL Set ID", "NADAC Unit Price", "Dosage Form Imprint Code", "Dosage Form Color", "NDC11", "US Drug Approval Type", "FDA Drug Label Type", "Dosage Form Color Description", "Topics", "Tags", "Drug Marketing Status", "Manufacturer"],
            newProperties: ["Manufacturer"],
            note: "ATTACHMENT POINT — New 'Manufacturer' property added. Elevates flat US_DRUG_LABELER text into graph relationship. NDC links to Establishment via PRODUCES_AT."
          }
        ]
      },
      {
        title: "Manufacturers & Establishments",
        entityCount: 2,
        isNew: true,
        entities: [
          {
            name: "Manufacturer (MFR)",
            propertyCount: 2,
            properties: ["Name", "Manufacturer DUNS"],
            note: "NEW ENTITY — Corporate entity that owns drug brands and oversees production. Links to BN via OWNS_BRAND, to SBD via MANUFACTURED_BY, and to EST via OPERATES_FACILITY."
          },
          {
            name: "Establishment (EST)",
            propertyCount: 7,
            properties: ["Name", "FDA Establishment ID", "FEI Number", "Address", "City", "State", "Country"],
            note: "NEW ENTITY — FDA-registered manufacturing facility. Links from MFR via OPERATES_FACILITY and from NDC via PRODUCES_AT."
          }
        ]
      }
    ]
  },
  {
    id: "oncology-regimens",
    title: "Oncology Treatment Regimens",
    subtitle: "Grouping oncology drugs into multi-agent treatment protocols. New 'Part of Regimen' property attaches to IN entities, linking to TreatmentRegimen, RegimenComponent, and IndicationContext entities with dosing schedules, sequencing, and NCCN guideline categories.",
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
            properties: ["Semantic clinical drugs", "SMILES", "Pmid", "Multiple ingredients", "Canadian Branded Drugs", "RxCUI", "Semantic branded drugs", "Inchikey", "Tags", "Topics", "Canadian Generic Drugs", "Precise ingredients", "Dose forms", "Brand names", "Brand packs", "NDCs", "Generic packs", "Part of Regimen"],
            newProperties: ["Part of Regimen"],
            note: "ATTACHMENT POINT — New 'Part of Regimen' property added. IN links to TreatmentRegimen via PART_OF_REGIMEN."
          }
        ]
      },
      {
        title: "Treatment Regimens & Components",
        entityCount: 3,
        isNew: true,
        entities: [
          {
            name: "TreatmentRegimen",
            propertyCount: 2,
            properties: ["Name", "Regimen Code"],
            note: "NEW ENTITY — The protocol itself (e.g., R-CHOP, FOLFOX4, AC-T). Links to RegimenComponent via HAS_COMPONENT and to IndicationContext via REGIMEN_FOR_INDICATION."
          },
          {
            name: "RegimenComponent",
            propertyCount: 5,
            properties: ["Name", "Cycle Number", "Day of Cycle", "Dose", "Route"],
            note: "NEW ENTITY — A specific drug's role within a regimen, carrying dosing metadata. Links to IN via COMPONENT_FOR_INGREDIENT and to other components via SEQUENCED_AFTER."
          },
          {
            name: "IndicationContext",
            propertyCount: 3,
            properties: ["Name", "Line of Therapy", "NCCN Category"],
            note: "NEW ENTITY — The cancer type + line of therapy the regimen addresses (e.g., DLBCL 1st line). Linked from TreatmentRegimen via REGIMEN_FOR_INDICATION."
          }
        ]
      }
    ]
  },
  {
    id: "biosimilars",
    title: "Biosimilar Reference Product Mapping",
    subtitle: "Mapping FDA-approved biosimilars to their reference products with interchangeability status. New 'Biosimilar To' property attaches to SBD entities, linking to existing Precise Ingredient (PIN) entities extended with Purple Book metadata including approval dates, interchangeability status, and BLA pathway classification.",
    attachmentPoint: "Layer 1 — Semantic Branded Drug (SBD)",
    layers: [
      {
        level: 1,
        title: "Drug Products (Attachment Point)",
        entityCount: 1,
        isAttachmentPoint: true,
        entities: [
          {
            name: "Semantic Branded Drug (SBD)",
            propertyCount: 10,
            properties: ["Multiple ingredients", "Precise ingredients", "Tags", "RxCUI", "Brand packs", "Topics", "Ingredients", "Brand names", "NDCs", "Biosimilar To"],
            newProperties: ["Biosimilar To"],
            note: "ATTACHMENT POINT — New 'Biosimilar To' property added. SBD (biosimilar) links to SBD (reference) or IN via BIOSIMILAR_TO relation."
          }
        ]
      },
      {
        title: "Biosimilar Ingredients (Extended PIN)",
        entityCount: 1,
        isNew: true,
        entities: [
          {
            name: "Precise Ingredient (PIN) — Extended",
            propertyCount: 9,
            properties: ["Name", "RxCUI", "Biosimilar Approval Date", "Interchangeability Status", "Interchangeability Date", "Reference Product Name", "Purple Book ID", "BLA Application Type", "Inactive Ingredients"],
            newProperties: ["Biosimilar Approval Date", "Interchangeability Status", "Interchangeability Date", "Reference Product Name", "Purple Book ID", "BLA Application Type", "Inactive Ingredients"],
            note: "EXISTING ENTITY TYPE EXTENDED — No new entity types created. PIN already represents biosimilars in v11/v12 importer. Extended with BIOSIMILAR_TO, INTERCHANGEABLE_WITH, and SAME_REFERENCE_PRODUCT relations and 7 new Purple Book properties."
          }
        ]
      }
    ]
  },
  {
    id: "antibiogram-resistance",
    title: "Antibiogram Resistance Patterns",
    subtitle: "Mapping bacterial pathogens to their resistance profiles against antibiotic classes using CDC antibiogram data. New 'Resistance Profiles' property attaches to IN entities, linking to Pathogen, ResistanceProfile, AntibiogramReport, AntibioticClass, BreakpointStandard, and Geography entities with susceptibility percentages and CLSI breakpoints.",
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
            properties: ["Semantic clinical drugs", "SMILES", "Pmid", "Multiple ingredients", "Canadian Branded Drugs", "RxCUI", "Semantic branded drugs", "Inchikey", "Tags", "Topics", "Canadian Generic Drugs", "Precise ingredients", "Dose forms", "Brand names", "Brand packs", "NDCs", "Generic packs", "Resistance Profiles"],
            newProperties: ["Resistance Profiles"],
            note: "ATTACHMENT POINT — New 'Resistance Profiles' property added. Antibiotic IN entities link to AntibioticClass via BELONGS_TO_CLASS and are tested via ResistanceProfile's TESTED_AGAINST relation."
          }
        ]
      },
      {
        title: "Pathogens, Resistance Profiles & Standards",
        entityCount: 6,
        isNew: true,
        entities: [
          {
            name: "Pathogen",
            propertyCount: 5,
            properties: ["Name", "NCBI Taxonomy ID", "Pathogen Phenotype", "Mechanism of Resistance", "CDC AR Threat Level"],
            note: "NEW ENTITY — Bacterial species/phenotype (e.g., MRSA, CRE, VRE). Links to ResistanceProfile via HAS_RESISTANCE_PROFILE."
          },
          {
            name: "ResistanceProfile",
            propertyCount: 8,
            properties: ["Name", "Susceptibility Percent", "Resistance Percent", "Intermediate Percent", "Sample Size", "Report Year", "Isolate Source", "Data Source"],
            note: "NEW ENTITY — Single susceptibility data point: one pathogen + one antibiotic + one geography + one time period. Links to IN via TESTED_AGAINST, to Geography via REPORTED_IN_GEOGRAPHY, and to AntibiogramReport via PART_OF_REPORT."
          },
          {
            name: "AntibiogramReport",
            propertyCount: 4,
            properties: ["Name", "Report Year", "Data Source", "Source URL"],
            note: "NEW ENTITY — Container for a set of resistance profiles from a single source/report period (e.g., CDC NHSN AR Report 2022)."
          },
          {
            name: "AntibioticClass",
            propertyCount: 1,
            properties: ["Name"],
            note: "NEW ENTITY — Class-level grouping for antibiotics (e.g., Glycopeptides, Carbapenems). Maps to ATC J01 hierarchy. Links to BreakpointStandard via HAS_BREAKPOINT."
          },
          {
            name: "BreakpointStandard",
            propertyCount: 7,
            properties: ["Name", "Organization", "Breakpoint Version", "S Breakpoint MIC", "I Breakpoint MIC", "R Breakpoint MIC", "Breakpoint Type"],
            note: "NEW ENTITY — CLSI or EUCAST interpretive criteria (e.g., CLSI M100 32nd Edition). Defines S/I/R thresholds for antibiotic-pathogen pairs."
          },
          {
            name: "Geography",
            propertyCount: 4,
            properties: ["Name", "Facility Type", "Geographic Level", "State Code"],
            note: "NEW ENTITY — Geographic context entity (national, state, facility-level). Enables spatial stratification of resistance data."
          }
        ]
      }
    ]
  },
  {
    id: "drug-pipeline",
    title: "Drug Development Pipeline",
    subtitle: "Creating entities for drugs in clinical development. New 'Pipeline Status' property attaches to IN entities via GRADUATES_TO, linking to InvestigationalDrug, ClinicalTrial, DrugTarget, and Sponsor entities with trial metadata, molecular targets, and mechanism of action from ClinicalTrials.gov.",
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
            properties: ["Semantic clinical drugs", "SMILES", "Pmid", "Multiple ingredients", "Canadian Branded Drugs", "RxCUI", "Semantic branded drugs", "Inchikey", "Tags", "Topics", "Canadian Generic Drugs", "Precise ingredients", "Dose forms", "Brand names", "Brand packs", "NDCs", "Generic packs", "Pipeline Status"],
            newProperties: ["Pipeline Status"],
            note: "ATTACHMENT POINT — New 'Pipeline Status' property added. Approved investigational agents link to existing IN entities via GRADUATES_TO relation."
          }
        ]
      },
      {
        title: "Pipeline Entities",
        entityCount: 4,
        isNew: true,
        entities: [
          {
            name: "InvestigationalDrug (IDG)",
            propertyCount: 8,
            properties: ["Name", "Mechanism of Action", "Pipeline Status", "Therapeutic Area", "Highest Phase Reached", "Molecular Formula", "RxCUI", "SMILES"],
            note: "NEW ENTITY — Drug candidate in clinical development (Phase 1-3 or recently approved). Links to DrugTarget via TARGETS, to IN via GRADUATES_TO (for approved agents)."
          },
          {
            name: "ClinicalTrial (CT)",
            propertyCount: 9,
            properties: ["Name", "NCT ID", "Trial Phase", "Trial Status", "Start Date", "End Date", "Enrollment Count", "Trial Title", "Study Type"],
            note: "NEW ENTITY — Registered clinical trial from ClinicalTrials.gov. Links to InvestigationalDrug via INVESTIGATES, to Sponsor via SPONSORED_BY, and to Disease via TRIAL_FOR_INDICATION."
          },
          {
            name: "DrugTarget (DGT)",
            propertyCount: 3,
            properties: ["Name", "Target Symbol", "Target Family"],
            note: "NEW ENTITY — Molecular target (e.g., KRAS G12C, Factor XI, TYK2). Target Symbol uses HGNC gene symbol convention."
          },
          {
            name: "Sponsor (SP)",
            propertyCount: 3,
            properties: ["Name", "Sponsor Type", "Sponsor Class"],
            note: "NEW ENTITY — Organization sponsoring a clinical trial (Industry, Academic, Government). Links to InvestigationalDrug via HAS_PIPELINE_AGENT."
          }
        ]
      }
    ]
  },
  {
    id: "trial-outcomes",
    title: "Clinical Trial Outcomes Data",
    subtitle: "Structured storage for clinical trial results. New 'Trial Outcomes' property attaches to SBD entities, linking to TrialOutcome, Endpoint, and StatisticalResult entities with p-values, hazard ratios, confidence intervals, and sample sizes from published landmark trials.",
    attachmentPoint: "Layer 1 — Semantic Branded Drug (SBD)",
    layers: [
      {
        level: 1,
        title: "Drug Products (Attachment Point)",
        entityCount: 1,
        isAttachmentPoint: true,
        entities: [
          {
            name: "Semantic Branded Drug (SBD)",
            propertyCount: 10,
            properties: ["Multiple ingredients", "Precise ingredients", "Tags", "RxCUI", "Brand packs", "Topics", "Ingredients", "Brand names", "NDCs", "Trial Outcomes"],
            newProperties: ["Trial Outcomes"],
            note: "ATTACHMENT POINT — New 'Trial Outcomes' property added. SBD and IN entities link to TrialOutcome via HAS_OUTCOME relation."
          }
        ]
      },
      {
        title: "Trial Outcomes & Statistical Results",
        entityCount: 3,
        isNew: true,
        entities: [
          {
            name: "TrialOutcome",
            propertyCount: 4,
            properties: ["Name", "NCT ID", "Trial Phase", "Trial Status"],
            note: "NEW ENTITY — Results entity for a completed clinical trial (e.g., EMPA-REG OUTCOME). Links to Endpoint via MEASURED_ENDPOINT and to comparator via COMPARED_AGAINST."
          },
          {
            name: "Endpoint",
            propertyCount: 2,
            properties: ["Name", "Endpoint Type"],
            note: "NEW ENTITY — A measured outcome definition (e.g., Overall Survival, 3-Point MACE). Endpoint Type: primary, secondary, exploratory, or safety."
          },
          {
            name: "StatisticalResult",
            propertyCount: 16,
            properties: ["Name", "P-Value", "Hazard Ratio", "Confidence Interval Lower", "Confidence Interval Upper", "Confidence Interval Level", "Sample Size Treatment", "Sample Size Control", "Median Survival Treatment", "Median Survival Control", "NNT", "Publication DOI", "Treatment Arm Description", "Comparator Arm Description", "Result Direction", "Statistical Significance"],
            note: "NEW ENTITY — Single quantitative result (one metric for one endpoint in one arm comparison). Links to Endpoint via STATISTICAL_RESULT_OF. Reuses existing PMID property for PubMed linkage."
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
    if (newExpanded.has(entityKey)) newExpanded.delete(entityKey);
    else newExpanded.add(entityKey);
    setExpandedEntities(newExpanded);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-100 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 right-1/3 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 left-1/3 w-[500px] h-[500px] bg-violet-500/5 rounded-full blur-3xl" />
      </div>

      <Header />

      <div className="relative max-w-5xl mx-auto px-4 py-8">
        <div className="space-y-8">
          {ontologySections.map((section, sectionIdx) => (
            <Fragment key={section.id}>
              {/* "Expansions" group label before bounty 3 (section index 3) */}
              {sectionIdx === 3 && (
                <div className="pt-6">
                  <h2 className="text-2xl font-bold text-violet-300 uppercase tracking-wider">Expansions</h2>
                  <div className="mt-2 h-px bg-gradient-to-r from-violet-500/40 to-transparent" />
                </div>
              )}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: sectionIdx * 0.1 }}
              >
              <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{section.title}</h1>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">{section.subtitle}</p>
                {section.attachmentPoint && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-mono">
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
                      className={`bg-gray-50 dark:bg-[#0a0a14] border rounded-2xl overflow-hidden shadow-lg shadow-black/10 dark:shadow-black/20 ${
                        layer.isAttachmentPoint
                          ? "border-pink-500/30 shadow-[0_0_15px_rgba(236,72,153,0.25)]"
                          : layer.isNew
                          ? "border-amber-500/30"
                          : "border-gray-200 dark:border-gray-800"
                      }`}
                    >
                      <button
                        onClick={() => toggleLayer(layerKey)}
                        className="w-full px-6 py-4 flex items-center justify-between hover:bg-white dark:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-20 text-center px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
                            layer.isNew
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                              : layerColors[layer.level ?? 0]
                          }`}>
                            {layer.isNew ? "NEW" : `Layer ${layer.level}`}
                          </div>
                          <div className="text-left">
                            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{layer.title}</h3>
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
                        <div className="border-t border-gray-200 dark:border-gray-800">
                          {layer.entities.map((entity, entityIdx) => {
                            const entityKey = `${section.id}-${layerIdx}-${entityIdx}`;
                            const isEntityExpanded = expandedEntities.has(entityKey);

                            return (
                              <div key={entityKey} className="border-b border-gray-200 dark:border-gray-800 last:border-b-0">
                                <button
                                  onClick={() => toggleEntity(entityKey)}
                                  className="w-full px-6 py-3 flex items-center justify-between hover:bg-white dark:bg-white/5 transition-colors bg-gray-50 dark:bg-[#05050f]/50"
                                >
                                  <div className="flex items-center gap-3">
                                    <span className="font-semibold text-gray-900 dark:text-white">{entity.name}</span>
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
                                          : "bg-gray-800/50 text-gray-600 dark:text-gray-400"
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
                                            className={`px-2 py-1 text-xs rounded-full border ${
                                              isNew
                                                ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/30 font-semibold"
                                                : "bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-800"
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
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
