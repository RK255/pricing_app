# Geo Pharma

A pharmaceutical knowledge graph platform for clinical decision support, integrating drug information from multiple regulatory sources and augmenting it with cross-border pricing data.

**Live demo:** [geopharma.app](https://geopharma.app)

## What It Does

Geo Pharma ingests, normalizes, and connects pharmaceutical data from multiple sources into a unified knowledge graph. The platform supports clinical decision support by providing structured access to drug information, indications, adverse events, and pricing — all in one place.

## Data Sources

- **RxNorm** — NLM drug nomenclature and clinical drug vocabulary
- **DailyMed** — FDA structured product labels (SPL) for prescription and OTC drugs
- **NDC Directory** — FDA National Drug Code registry
- **PubChem** — NIH chemical compound and substance data
- **NADAC** — CMS National Average Drug Acquisition Cost (US pricing)
- **Cost Plus Drugs** — Cash pricing benchmark (US)
- **Health Canada DPD** — Drug Product Database (Canadian pricing)
- **BC Pharmacare** — British Columbia formulary pricing
- **Ontario ODB** — Ontario Drug Benefit formulary
- **Nova Scotia Pharmacare** — Provincial formulary pricing
- **Mexico IMSS** — Mexican Institute of Social Security formulary

## Features

- **Drug Information Lookup** — Search by drug name, active ingredient, or NDC to retrieve structured product label data
- **Cross-Border Pricing** — Compare drug prices across US, Canada, and Mexico
- **Entity Resolution** — Fuzzy matching pipeline linking drugs across regulatory vocabularies (RxNorm, DIN, NDC) with 93-99% match rates
- **FDA Indications** — Structured indications data extracted from SPL labels
- **ATC Classification** — WHO Anatomical Therapeutic Chemical classification integration
- **Adverse Events** — Drug safety signal data
- **Bounty System** — Community-driven data quality and coverage initiatives

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Data Processing:** Python, pandas, fuzzy matching algorithms
- **Infrastructure:** AWS Amplify, DynamoDB, S3, Lambda
- **Knowledge Graph:** Entity resolution across RxNorm, DailyMed, NDC, and PubChem

### Prerequisites

- Node.js 18+
- npm

pricing/
├── amplify.yml                    # AWS Amplify build spec
├── frontend/
│   └── geo_pharma_app/           # React/Vite application
│       ├── src/
│       │   ├── app/components/    # Page components
│       │   ├── context/          # React context providers
│       │   ├── hooks/            # Custom hooks
│       │   ├── lib/              # Utilities and API clients
│       │   └── styles/           # Global styles
│       ├── public/data/          # Static data files
│       └── package.json
└── docs/                         # Documentation
