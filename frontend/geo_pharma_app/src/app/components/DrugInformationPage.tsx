import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router';
import { Header } from './Header';
import { buildIngredientTree } from '../lib/ingredients';
import type { IngredientNode } from '../lib/ingredients';
import { CurrencySelector } from './shared/CurrencySelector';
import DOMPurify from 'dompurify';

// ── Constants ─────────────────────────────────────────────────────────────────
const SPACE_ID       = 'e8173628fb65f0957475a58933040614';
const GEO_API        = 'https://testnet-api.geobrowser.io/graphql';
const PKG_API = import.meta.env.VITE_PKG_API || 'https://552lhvyd6l.execute-api.us-west-2.amazonaws.com/default/geopharma-api/drug';
const DISPENSING_FEE = 5.00;

// ── Currency conversion (matches Top300Coverage.tsx exactly) ─────────────────
const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  CAD: "C$",
  MXN: "MX$",
};

// Fallback rates — same as Top300Coverage.tsx convertPrice() defaults
const FALLBACK_RATES = {
  USD_to_CAD: 1.37,
  USD_to_MXN: 17.5,
  CAD_to_USD: 1 / 1.37,
  MXN_to_USD: 1 / 17.5,
  as_of: "fallback",
};

function getExchangeRates(data: CoverageData | null) {
  return data?.summary?.exchange_rates ?? FALLBACK_RATES;
}

/** Convert a USD price to the display currency */
function convertFromUsd(priceUsd: number | null | undefined, toCurrency: "USD" | "CAD" | "MXN", rates: any): number | null {
  if (priceUsd === null || priceUsd === undefined) return null;
  if (toCurrency === "USD") return priceUsd;
  if (toCurrency === "CAD") return priceUsd * (rates?.USD_to_CAD ?? FALLBACK_RATES.USD_to_CAD);
  if (toCurrency === "MXN") return priceUsd * (rates?.USD_to_MXN ?? FALLBACK_RATES.USD_to_MXN);
  return priceUsd;
}

/** Convert a CAD price to the display currency (via USD) */
function convertFromCad(priceCad: number | null | undefined, toCurrency: "USD" | "CAD" | "MXN", rates: any): number | null {
  if (priceCad === null || priceCad === undefined) return null;
  if (toCurrency === "CAD") return priceCad;
  const usd = priceCad * (rates?.CAD_to_USD ?? FALLBACK_RATES.CAD_to_USD);
  if (toCurrency === "USD") return usd;
  if (toCurrency === "MXN") return usd * (rates?.USD_to_MXN ?? FALLBACK_RATES.USD_to_MXN);
  return priceCad;
}

/** Convert an MXN price to the display currency (via USD) */
function convertFromMxn(priceMxn: number | null | undefined, toCurrency: "USD" | "CAD" | "MXN", rates: any): number | null {
  if (priceMxn === null || priceMxn === undefined) return null;
  if (toCurrency === "MXN") return priceMxn;
  const usd = priceMxn * (rates?.MXN_to_USD ?? FALLBACK_RATES.MXN_to_USD);
  if (toCurrency === "USD") return usd;
  if (toCurrency === "CAD") return usd * (rates?.USD_to_CAD ?? FALLBACK_RATES.USD_to_CAD);
  return priceMxn;
}

function fmtPriceCurrency(p: number | null | undefined, currency: "USD" | "CAD" | "MXN"): string {
  if (p === null || p === undefined) return "—";
  const sym = CURRENCY_SYMBOLS[currency] || "$";
  if (p < 0.01) return `${sym}${p.toFixed(4)}`;
  if (p < 1) return `${sym}${p.toFixed(3)}`;
  return `${sym}${p.toFixed(2)}`;
}

const RELATION_IDS = {
  SCD: 'c1617a1e32844adeb5ff4c4445dc2ba6',
  SBD: 'da89d8e2f052468f92ae5e8557ff1e78',
};

const PROP = {
  NADAC:      '866fe5eeda584f1aba92522cfeccfac0',
  COSTPLUS:   'a8c3eeb8f1ba45fca53094ccbe77351d',
  SPL_SET:    '97ad7e68cb4547b281655b9666958b45',
  US_LABELER: 'a1ddd4b931e743aa8a4bf3ae90dd89b5',
  RXCUI:      'e6c50e227460442cab646a48f235459a',
};

const IN_TYPE_ID = 'b1bb9b33cdd247dfaf02ad98506c39eb';

const CAN_TYPE_IDS = {
  CGD: '4db10155f8ff42ac8f0cc9f3a73a7b3f',
  CBD: 'b4ec40d4a58d4a7eb6438e749d313aac',
  DIN: 'd3562354d6d044d298d2eac2f4db91ff',
} as const;

const CAN_RELATION_IDS = {
  GENERIC_DRUGS:   'd1ce9514f0444f3c8e88d867758afb60',
  BRANDED_DRUGS:   '70ad75646de54413bac22df8183379d5',
  DINS: '333ca631ed2c408a95f1530e32d2cd5e',
} as const;

const CAN_PROP = {
  RELATED_RXCUI: '88e887d0951240aa8eb2fb4a61d7d8bd',
  CA_LABELER:    '6bcb4ebd7d334048be2750800b27cb14',
} as const;

const CAN_PRICE_PROP_IDS = {
  ODB: '0a16db51be7e4e05aa4d691fe219a5e6',  // Ontario ODB
  BC:  '22a9fba0fe754866afc0c61281d1f1ce',  // BC PharmaCare
  NS:  '4ebc10d73d154f478d2893b1283db337',  // Nova Scotia
} as const;

// ── Types ─────────────────────────────────────────────────────────────────────
interface Ingredient { 
  id: string; 
  name: string; 
  kind: 'IN' | 'PIN' | 'MIN'; 
}

interface Product { 
  id: string; 
  name: string; 
  type: 'SCD' | 'SBD'; 
}

interface IndexProduct {
  id: string;
  name: string;
  type: 'SCD' | 'SBD';
  rxcui?: string;
}

type UnifiedSearchResult =
  | { kind: 'ingredient'; data: Ingredient; depth: number }
  | { kind: 'product'; data: IndexProduct };

interface NdcRow { 
  id: string; 
  name: string; 
  nadac: number | null; 
  costplus: number | null; 
  setId: string | null;
  manufacturer: string | null;
}

interface DinRow {
  id: string;
  name: string;
  manufacturer: string | null;
  provincialPrices: {
    bc: number | null;
    ontario: number | null;
    novaScotia: number | null;
  };
}

interface PkgSubsection {
  number: string;
  title: string;
  anchor: string;
}

interface PkgSection {
  section_title?: string;
  title?: string;
  section_content?: string;
  content?: string;
  section_index?: number;
  subsections?: PkgSubsection[];
}

interface NDCIndexEntry {
  name: string;
  hasNDC: boolean;
  hasDIN: boolean;
  hasSetId: boolean;
  type: 'SCD' | 'SBD';
  rxcui?: string;
}

interface NDCIndex {
  generatedAt: string;
  totalProducts: number;
  productsWithNDC: number;
  productsWithDIN: number;
  productsWithSetId: number;
  productsWithEither: number;
  products: Record<string, NDCIndexEntry>;
  activeIngredients: string[];
  ingredientBlacklist: string[];
  totalActiveIngredients: number;
}

interface DinPriceEntry {
  source: 'Ontario ODB' | 'BC PharmaCare' | 'Nova Scotia';
  unitPrice: number;
}

interface DinData {
  id: string;
  dinNumber: string;
  labeler?: string;
  prices: DinPriceEntry[];
}

export interface CaPriceOption {
  source: string;
  unitPrice: number;
  total: number;
}

interface CoverageProduct {
  rxcui: string;
  name: string;
  tty: string;
  price_usd: number;
  price_mxn?: number;
  price_cad?: number;
  currency?: string;
  source?: string;
  from_manifest?: boolean;
}

interface CoverageSubstance {
  substance_name: string;
  ingredient_rxcuis: string[];
  products: {
    us: CoverageProduct[];
    ca: CoverageProduct[];
    mx: CoverageProduct[];
  };
}

interface CoverageData {
  version: string;
  substances: CoverageSubstance[];
  summary: {
    exchange_rates?: {
      USD_to_CAD: number;
      USD_to_MXN: number;
      CAD_to_USD: number;
      MXN_to_USD: number;
      as_of: string;
    };
  };
}

// ── GraphQL helper ────────────────────────────────────────────────────────────
async function gql(query: string): Promise<any> {
  const r = await fetch(GEO_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${r.statusText}`);
  const j = await r.json();
  if (j.errors) throw new Error(j.errors[0]?.message ?? 'GraphQL error');
  return j.data;
}

// ── Fetchers ──────────────────────────────────────────────────────────────────
async function loadIngredients(): Promise<Ingredient[]> {
  let whitelist: Set<string> | null = null;
  let blacklist: Set<string> = new Set();
  
  try {
    const index = await loadNDCIndex();
    if (index?.activeIngredients?.length > 0) {
      whitelist = new Set(index.activeIngredients);
      console.log(`[DEBUG] Using whitelist: ${index.activeIngredients.length} ingredients`);
      console.log(`[DEBUG] First 5 whitelist IDs:`, index.activeIngredients.slice(0, 5));
    }
    if (index?.ingredientBlacklist?.length > 0) {
      blacklist = new Set(index.ingredientBlacklist.map((s: string) => s.toLowerCase()));
      console.log(`[DEBUG] Loaded blacklist:`, Array.from(blacklist));
    } else {
      console.log(`[DEBUG] No blacklist in index`);
    }
  } catch (e) {
    console.warn('[DEBUG] Could not load index:', e);
  }
  
  const all: Ingredient[] = [];
  const seen = new Set<string>();
  let blacklistedCount = 0;
  let skippedByWhitelist = 0;
  
  const typeIds = [
    { id: 'b1bb9b33cdd247dfaf02ad98506c39eb', kind: 'IN' as const },
    { id: 'f0250a1cc9e8431980b3e9d7661e08f9', kind: 'MIN' as const },
    { id: '4ba36be2740b4f36aa7c31512869bb3c', kind: 'PIN' as const },
  ];
  
  for (const type of typeIds) {
    let cursor: string | null = null;
    let more = true;
    
    while (more) {
      const after = cursor ? `, after: "${cursor}"` : '';
      const d = await gql(`{
        entitiesConnection(spaceId:"${SPACE_ID}", typeId:"${type.id}", first:1000${after}) {
          edges { node { id name } }
          pageInfo { hasNextPage endCursor }
        }
      }`);
      
      const conn = d.entitiesConnection;
      for (const edge of conn.edges) {
        if (seen.has(edge.node.id)) continue;
        seen.add(edge.node.id);
        
        const ingName = edge.node.name;
        const ingNameLower = ingName.toLowerCase();
        
        // DEBUG: Check if this ingredient matches blacklist
        if (blacklist.has(ingNameLower)) {
          console.log(`[DEBUG] BLACKLISTED: "${ingName}" (lowercase: "${ingNameLower}")`);
          blacklistedCount++;
          continue;
        }
        
        // Check whitelist if available
        if (whitelist && !whitelist.has(edge.node.id)) {
          skippedByWhitelist++;
          continue;
        }
        
        all.push({ 
          id: edge.node.id, 
          name: ingName, 
          kind: type.kind 
        });
      }
      
      more = conn.pageInfo.hasNextPage;
      cursor = conn.pageInfo.endCursor ?? null;
    }
  }
  
  console.log(`[DEBUG] Total from Geo: ${seen.size}, Blacklisted: ${blacklistedCount}, Skipped by whitelist: ${skippedByWhitelist}, Final: ${all.length}`);
  
  return all
    .map(e => ({ ...e, name: e.name.charAt(0).toUpperCase() + e.name.slice(1) }))
    .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
}

async function loadProducts(ingredientId: string): Promise<Product[]> {
  const d = await gql(`{
    entity(id:"${ingredientId}") {
      scds: relations(filter:{typeId:{in:["${RELATION_IDS.SCD}"]}}, first:300) {
        nodes { toEntity { id name } }
      }
      sbds: relations(filter:{typeId:{in:["${RELATION_IDS.SBD}"]}}, first:300) {
        nodes { toEntity { id name } }
      }
    }
  }`);
  
  if (!d?.entity) return [];
  
  const seen = new Set<string>();
  const list: Product[] = [];
  
  (d.entity.scds?.nodes ?? []).forEach((n: any) => {
    if (!seen.has(n.toEntity.id)) {
      seen.add(n.toEntity.id);
      list.push({ id: n.toEntity.id, name: n.toEntity.name, type: 'SCD' });
    }
  });
  
  (d.entity.sbds?.nodes ?? []).forEach((n: any) => {
    if (!seen.has(n.toEntity.id)) {
      seen.add(n.toEntity.id);
      list.push({ id: n.toEntity.id, name: n.toEntity.name, type: 'SBD' });
    }
  });
  
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

async function loadNdcs(productId: string): Promise<NdcRow[]> {
  const NDC_RELATION_ID = '199c04685b3c49d3b09cdb32a40459cc';
  const ndcEntities: Array<{id: string, name: string}> = [];
  let cursor: string | null = null;
  let more = true;

  while (more) {
    const after = cursor ? `, after: "${cursor}"` : '';
    const d = await gql(`{
      entity(id:"${productId}") {
        relations(filter:{typeId:{in:["${NDC_RELATION_ID}"]}}, first:200${after}) {
          nodes { toEntity { id name } }
          pageInfo { hasNextPage endCursor }
        }
      }
    }`);

    if (!d?.entity) break;
    const rels = d.entity.relations;
    for (const node of rels.nodes ?? []) {
      ndcEntities.push(node.toEntity);
    }
    more = rels.pageInfo?.hasNextPage ?? false;
    cursor = rels.pageInfo?.endCursor ?? null;
  }

  if (ndcEntities.length === 0) return [];

  return Promise.all(ndcEntities.map(async (entity) => {
    try {
      const v = await gql(`{
        entity(id:"${entity.id}") {
          values(first:50, filter:{propertyId:{in:["${PROP.NADAC}","${PROP.COSTPLUS}","${PROP.SPL_SET}","${PROP.US_LABELER}"]}}) {
            nodes { property { id } float text }
          }
        }
      }`);
      const nodes = v?.entity?.values?.nodes ?? [];
      return {
        id:           entity.id,
        name:         entity.name,
        nadac:        nodes.find((n: any) => n.property.id === PROP.NADAC)?.float    ?? null,
        costplus:     nodes.find((n: any) => n.property.id === PROP.COSTPLUS)?.float ?? null,
        setId:        nodes.find((n: any) => n.property.id === PROP.SPL_SET)?.text   ?? null,
        manufacturer: nodes.find((n: any) => n.property.id === PROP.US_LABELER)?.text ?? null,
      } as NdcRow;
    } catch (e) {
      console.error('Error loading NDC:', entity.id, e);
      return { id: entity.id, name: entity.name, nadac: null, costplus: null, setId: null, manufacturer: null };
    }
  }));
}

const GET_DIN_ENTITY = `
  query GetDinEntity($id: String!, $spaceId: String!) {
    entity(id: $id, spaceId: $spaceId) {
      id
      name
      properties {
        propertyId
        value {
          ... on TextValue { text }
          ... on NumberValue { number }
        }
      }
    }
  }
`;

async function loadDins(productId: string): Promise<DinData[]> {
  // Step 1: Get RXCUI of the US product
  const rxcui = await loadProductRxcui(productId);
  console.log('[loadDins] rxcui:', rxcui);
  if (!rxcui) return [];

  // Step 2: Scan all CGD/CBD entities, filter client-side by RELATED_RXCUI
  const canadianProductIds: string[] = [];

  for (const typeId of [CAN_TYPE_IDS.CGD, CAN_TYPE_IDS.CBD]) {
    let cursor: string | null = null;
    let more = true;

    while (more) {
      const after = cursor ? `, after: "${cursor}"` : '';
      const d = await gql(`{
        entitiesConnection(spaceId:"${SPACE_ID}", typeId:"${typeId}", first:200${after}) {
          edges {
            node {
              id
              values(filter:{propertyId:{in:["${CAN_PROP.RELATED_RXCUI}"]}}) {
                nodes { text }
              }
            }
          }
          pageInfo { hasNextPage endCursor }
        }
      }`);

      const conn = d?.entitiesConnection;
      if (!conn) break;

      for (const edge of conn.edges) {
        const entityRxcui = edge.node.values?.nodes?.[0]?.text;
        if (entityRxcui === rxcui) {
          canadianProductIds.push(edge.node.id);
        }
      }

      more = conn.pageInfo?.hasNextPage ?? false;
      cursor = conn.pageInfo?.endCursor ?? null;
    }
  }

  console.log('[loadDins] Canadian products matching rxcui:', canadianProductIds.length);
  if (canadianProductIds.length === 0) return [];

  // Step 3: Get DIN entity IDs from DINS relations
  const dinEntityIds: string[] = [];
  for (const cpId of canadianProductIds) {
    const r = await gql(`{
      entity(id:"${cpId}") {
        dins: relations(filter:{typeId:{in:["${CAN_RELATION_IDS.DINS}"]}}, first:100) {
          nodes { toEntity { id } }
        }
      }
    }`);
    for (const n of r?.entity?.dins?.nodes ?? []) {
      dinEntityIds.push(n.toEntity.id);
    }
  }

  console.log('[loadDins] DIN entity IDs:', dinEntityIds.length);
  if (dinEntityIds.length === 0) return [];

  // Step 4: Fetch each DIN entity with pricing properties
  const results: DinData[] = [];
  await Promise.all(dinEntityIds.map(async (dinId) => {
    try {
      const r = await gql(`{
        entity(id:"${dinId}") {
          id
          name
          values(filter:{propertyId:{in:["${CAN_PROP.CA_LABELER}","${CAN_PRICE_PROP_IDS.ODB}","${CAN_PRICE_PROP_IDS.BC}","${CAN_PRICE_PROP_IDS.NS}"]}}) {
            nodes { property { id } float text }
          }
        }
      }`);
      const entity = r?.entity;
      if (!entity) return;

      const nodes: any[] = entity.values?.nodes ?? [];
      console.log(`[loadDins] DIN ${entity.name}: ${nodes.length} value nodes`);

      const getFloat = (propId: string): number | null => {
        const n = nodes.find((n: any) => n.property.id === propId);
        if (!n) return null;
        if (n.float != null) return n.float;
        if (n.text) { const v = parseFloat(n.text); return isNaN(v) ? null : v; }
        return null;
      };

      const prices: DinPriceEntry[] = [];
      const odb = getFloat(CAN_PRICE_PROP_IDS.ODB);
      if (odb != null) prices.push({ source: 'Ontario ODB', unitPrice: odb });
      const bc = getFloat(CAN_PRICE_PROP_IDS.BC);
      if (bc != null) prices.push({ source: 'BC PharmaCare', unitPrice: bc });
      const ns = getFloat(CAN_PRICE_PROP_IDS.NS);
      if (ns != null) prices.push({ source: 'Nova Scotia', unitPrice: ns });

      results.push({
        id: entity.id,
        dinNumber: entity.name ?? dinId,
        labeler: nodes.find((n: any) => n.property.id === CAN_PROP.CA_LABELER)?.text ?? undefined,
        prices,
      });
    } catch (e) {
      console.warn('[loadDins] failed for', dinId, e);
    }
  }));

  console.log('[loadDins] results:', results.length, 'DINs');
  return results;
}

async function loadPackage(setId: string): Promise<any | null> {
  try {
    const r = await fetch(`${PKG_API}/${setId}`);
    if (r.ok) return r.json();
  } catch (e) {
    console.warn('Failed to load package:', e);
  }
  return null;
}

async function loadNDCIndex(): Promise<NDCIndex | null> {
  try {
    // Load from local file — avoids S3 CORS issues and ensures fresh index.
    // The file is served from public/ (dev) or dist/ (production via systemd).
    // Old URL (broken — CORS + stale 2026-06-12, no blacklist/whitelist):
    //   https://geopharma-data-west.s3.us-west-2.amazonaws.com/product-index.json
    const r = await fetch('/product-ndc-index.json');
    if (!r.ok) return null;
    return r.json();
  } catch {
    return null;
  }
}

// Load coverage data (top_300_coverage.json) for MX pricing
let _coverageData: CoverageData | null | undefined;
async function loadCoverageData(): Promise<CoverageData | null> {
  if (_coverageData !== undefined) return _coverageData;
  try {
    const r = await fetch('/data/top_300_coverage.json');
    if (!r.ok) return null;
    _coverageData = (await r.json()) as CoverageData;
    return _coverageData;
  } catch {
    _coverageData = null;
    return null;
  }
}

async function loadProductRxcui(productId: string): Promise<string | null> {
  try {
    const d = await gql(`{
      entity(id:"${productId}") {
        values(filter:{propertyId:{in:["${PROP.RXCUI}"]}}) {
          nodes { text }
        }
      }
    }`);
    return d?.entity?.values?.nodes?.[0]?.text ?? null;
  } catch {
    return null;
  }
}

// Find the parent ingredient(s) for a product by querying backlinks.
// Returns ingredient objects (id + name + assumed kind 'IN').
async function findParentIngredients(productId: string): Promise<Ingredient[]> {
  try {
    const d = await gql(`{
      entity(id:"${productId}") {
        backlinks(filter:{typeId:{in:["${RELATION_IDS.SCD}","${RELATION_IDS.SBD}"]}}, first:20) {
          nodes { fromEntity { id name } }
        }
      }
    }`);
    const nodes = d?.entity?.backlinks?.nodes ?? [];
    return nodes.map((n: any) => ({
      id: n.fromEntity.id,
      name: n.fromEntity.name.charAt(0).toUpperCase() + n.fromEntity.name.slice(1),
      kind: 'IN' as const,
    }));
  } catch {
    return [];
  }
}
// ── Hooks ─────────────────────────────────────────────────────────────────────
function useClickOutside(ref: React.RefObject<HTMLElement | null>, handler: () => void) {
  useEffect(() => {
    const listener = (event: MouseEvent | TouchEvent) => {
      if (!ref.current || ref.current.contains(event.target as Node)) return;
      handler();
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
}

// ── Sub-components ────────────────────────────────────────────────────────────
interface PriceCardProps {
  flag: string;
  label: string;
  countryTag: string;          // "US", "CA", "MX"
  value: number | null;        // total in native currency (see valueCurrency)
  unit?: number | null;        // unit price in native currency
  qty?: number;
  badge?: string;
  accent: string;              // accent color (hex or rgba)
  allPrices?: CaPriceOption[];
  nativePrice?: number | null; // price in native currency
  nativeCurrency?: string;     // "MXN", "CAD", etc.
  nativeLabel?: string;        // "MX$3.00" pre-formatted
  displayCurrency?: "USD" | "CAD" | "MXN";  // currency to display prices in
  exchangeRates?: { USD_to_CAD: number; USD_to_MXN: number; CAD_to_USD: number; MXN_to_USD: number; as_of: string };
  valueCurrency?: "USD" | "CAD" | "MXN";  // native currency of value/unit (default USD)
}

function PriceCard({ flag, label, countryTag, value, unit, qty, badge, accent, allPrices, nativePrice, nativeCurrency, nativeLabel, displayCurrency = "USD", exchangeRates, valueCurrency = "USD" }: PriceCardProps) {
  const [expanded, setExpanded] = useState(false);

  // Determine the native currency of this card's price
  const cardNativeCurrency: "USD" | "CAD" | "MXN" = valueCurrency;

  // Convert a price from the card's native currency to the display currency
  const convertToDisplay = (price: number | null | undefined): number | null => {
    if (price === null || price === undefined) return null;
    if (valueCurrency === "USD") return convertFromUsd(price, displayCurrency, exchangeRates);
    if (valueCurrency === "CAD") return convertFromCad(price, displayCurrency, exchangeRates);
    if (valueCurrency === "MXN") return convertFromMxn(price, displayCurrency, exchangeRates);
    return price;
  };

  const displayTotal = convertToDisplay(value);
  const displayUnit = convertToDisplay(unit);
  const dispSym = CURRENCY_SYMBOLS[displayCurrency] || "$";

  // Show native price as secondary label when display currency differs from native
  const showNativeSecondary = displayCurrency !== cardNativeCurrency && nativePrice != null && nativePrice > 0;

  return (
    <div
      className="rounded-2xl p-1.5 min-h-36 flex flex-col bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 shadow-lg shadow-black/10 dark:shadow-black/20 transition-all duration-200 hover:border-violet-500/30"
      style={{ borderLeft: `2px solid ${accent}` }}
    >
      {/* Header: flag + label + country dot */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-[11px] font-medium text-gray-600 dark:text-gray-400 leading-tight">
          <span className="text-xs">{flag}</span>
          <span>{label}</span>
        </div>
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ background: accent }}
          title={countryTag}
        />
      </div>

      {value != null ? (
        <>
          {/* Total price in display currency */}
          <div className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-tight">
            {fmtPriceCurrency(displayTotal, displayCurrency)}
            <span className="text-[10px] text-gray-500 font-normal ml-1">{displayCurrency}</span>
          </div>

          {/* Unit breakdown */}
          {unit != null && qty != null && (
            <div className="text-[11px] text-gray-500 leading-tight">
              {fmtPriceCurrency(displayUnit, displayCurrency)}/unit × {qty} + {fmtPriceCurrency(convertFromUsd(DISPENSING_FEE, displayCurrency, exchangeRates), displayCurrency)} fee
            </div>
          )}

          {/* Native currency display — show when display currency differs from card's native currency */}
          {showNativeSecondary && (
            <div className="text-[11px] text-gray-500 leading-tight">
              {fmtPriceCurrency(nativePrice, cardNativeCurrency)} {cardNativeCurrency} native
            </div>
          )}
          {/* Keep original nativeLabel for Mexico when display is USD (backward compat) */}
          {!showNativeSecondary && nativeLabel && (
            <div className="text-[11px] text-gray-500 leading-tight">
              {nativeLabel}
              {nativeCurrency && nativeCurrency !== 'USD' && ` ${nativeCurrency}`}
            </div>
          )}

          {/* Badge (e.g. source name) */}
          {badge && (
            <div className="text-[10px] text-gray-600 leading-tight">{badge}</div>
          )}

          {/* Expandable multi-source comparison (Canada) */}
          {allPrices && allPrices.length > 1 && (
            <button
              onClick={() => setExpanded(e => !e)}
              className="mt-0 flex items-center gap-1 text-[11px] self-start hover:opacity-80 transition-opacity text-gray-600 dark:text-gray-400"
            >
              {expanded ? 'Hide' : `Compare all ${allPrices.length} sources`}
              <span className="text-[9px]">{expanded ? '▲' : '▼'}</span>
            </button>
          )}

          {expanded && allPrices && (
            <div className="mt-0.5 pt-1 space-y-0.5 border-t border-gray-200 dark:border-gray-800">
              {allPrices.map((p, i) => {
                const convertedTotal = convertFromCad(p.total, displayCurrency, exchangeRates);
                const convertedUnitPrice = convertFromCad(p.unitPrice, displayCurrency, exchangeRates);
                return (
                <div key={p.source} className="flex justify-between items-start text-[11px]">
                  <span className={i === 0 ? 'text-gray-700 dark:text-gray-300' : 'text-gray-500'}>
                    {p.source}
                    {i === 0 && (
                      <span
                        className="ml-1 text-[9px] rounded px-1"
                        style={{ background: `${accent}20`, color: accent }}
                      >
                        best
                      </span>
                    )}
                  </span>
                  <div className="text-right">
                    <div className={i === 0 ? 'text-gray-700 dark:text-gray-300 font-semibold' : 'text-gray-500'}>
                      {fmtPriceCurrency(convertedTotal, displayCurrency)}
                    </div>
                    <div className="text-gray-600">{fmtPriceCurrency(convertedUnitPrice, displayCurrency)}/unit</div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="text-gray-600 text-xs leading-tight">Not Available</div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function DrugInformationPage() {
  const location = useLocation();
  
  // ── State ───────────────────────────────────────────────────────────────────
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [ingLoading, setIngLoading] = useState(true);
  const [allProducts, setAllProducts] = useState<IndexProduct[]>([]);
  const [prodLoading, setProdLoading] = useState(false);

  // Unified search
  const [unifiedSearch, setUnifiedSearch] = useState('');
  const [showUnifiedDrop, setShowUnifiedDrop] = useState(false);
  const [activeSearchIdx, setActiveSearchIdx] = useState(-1);

  // Selection state
  const [selIng, setSelIng] = useState<Ingredient | null>(null);
  const [selProd, setSelProd] = useState<Product | null>(null);
  
  // Products for selected ingredient (from Geo)
  const [products, setProducts] = useState<Product[]>([]);
  
  const [qty, setQty] = useState(30);
  const [ndcs, setNdcs] = useState<NdcRow[]>([]);
  const [dins, setDins] = useState<DinData[]>([]);
  const [pkgData, setPkgData] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [sideDrawerOpen, setSideDrawerOpen] = useState(false);
  
  const [activeSection, setActiveSection] = useState(0);
  const [showProvenance, setShowProvenance] = useState(false);
  
  const [ndcIndex, setNdcIndex] = useState<NDCIndex | null>(null);
  const [indexLoading, setIndexLoading] = useState(true);
  const [coverageData, setCoverageData] = useState<CoverageData | null>(null);
  const [displayCurrency, setDisplayCurrency] = useState<"USD" | "CAD" | "MXN">("USD");
  
  const unifiedDropRef = useRef<HTMLDivElement>(null);
  const hasConsumedState = useRef(false);

  const caRealPrices = useMemo<CaPriceOption[] | null>(() => {
  if (!dins || dins.length === 0) return null;

  const bySource = new Map<string, number>();
    for (const din of dins) {
      for (const pe of (din.prices ?? [])) {
        const existing = bySource.get(pe.source);
        if (existing === undefined || pe.unitPrice < existing) {
          bySource.set(pe.source, pe.unitPrice);
        }
      }
    }

    if (bySource.size === 0) return null;

    return Array.from(bySource.entries())
      .map(([source, unitPrice]) => ({
        source,
        unitPrice,
        total: unitPrice * qty + DISPENSING_FEE,
      }))
    .  sort((a, b) => a.total - b.total);
  }, [dins, qty]);

  // ── Click outside handlers ───────────────────────────────────────────────────
  useClickOutside(unifiedDropRef, () => setShowUnifiedDrop(false));

  // ── Effects ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    setIndexLoading(true);
    loadNDCIndex()
      .then(idx => {
        setNdcIndex(idx);
        // Build product search index from NDC index
        if (idx?.products) {
          const prods: IndexProduct[] = Object.entries(idx.products).map(([id, entry]) => ({
            id,
            name: entry.name,
            type: entry.type,
            rxcui: entry.rxcui,
          }));
          prods.sort((a, b) => a.name.localeCompare(b.name));
          setAllProducts(prods);
          console.log(`[DrugInfo] Loaded ${prods.length} products from NDC index`);
        }
      })
      .finally(() => setIndexLoading(false));
    // Also load coverage data for MX pricing
    loadCoverageData().then(setCoverageData);
  }, []);

  useEffect(() => {
    setIngLoading(true);
    loadIngredients()
      .then(data => { setIngredients(data); })
      .catch(err => console.error('Failed to load ingredients:', err))
      .finally(() => setIngLoading(false));
  }, []);

  // Handle deep-linking from Landing Page (via location.state)
  useEffect(() => {
    if (hasConsumedState.current) return;
    const state = location.state as any;
    const ing = state?.ingredient;
    const prod = state?.product;

    console.log('[DrugInfo] Received state:', state);

    if (ing?.id && ing?.name) {
      hasConsumedState.current = true;
      setSelIng(ing);
      if (prod?.id && prod?.name) {
        (window as any).__pendingProduct = prod;
      }
      window.history.replaceState({}, document.title);
    } else if (prod?.id && prod?.name) {
      // Product-only deep link — find parent ingredient via backlinks
      hasConsumedState.current = true;
      (window as any).__pendingProduct = prod;
      findParentIngredients(prod.id).then(parents => {
        if (parents.length > 0) {
          console.log('[DrugInfo] Found parent ingredient for product:', parents[0]);
          setSelIng(parents[0]);
        } else {
          // No parent found — set product directly
          setSelProd({ id: prod.id, name: prod.name, type: prod.type ?? 'SCD' });
          delete (window as any).__pendingProduct;
        }
      });
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  useEffect(() => {
  if (!selIng) {
    setProducts([]);
    setSelProd(null);
    return;
  }
  setProdLoading(true);
  setSelProd(null);
  setNdcs([]);
  setDins([]);
  setPkgData(null);
  loadProducts(selIng.id)
    .then(data => {
      setProducts(data);
      
      // Auto-select pending product from landing page search
      const pendingProd = (window as any).__pendingProduct;
      console.log('Checking for pending product:', pendingProd);
      console.log('Available products:', data.map((p: Product) => p.id));
      if (pendingProd && data.find((p: Product) => p.id === pendingProd.id)) {
        console.log('Found pending product, selecting:', pendingProd);
        setSelProd(pendingProd);
        delete (window as any).__pendingProduct;
      } else if (pendingProd) {
        console.log('Pending product NOT found in data');
      }
    })
    .catch(err => console.error('Failed to load products:', err))
    .finally(() => setProdLoading(false));
  }, [selIng]);

  useEffect(() => {
    if (!selProd) { 
      setNdcs([]); 
      setDins([]);
      setPkgData(null); 
      return; 
    }
    setLoading(true);
    setNdcs([]); 
    setDins([]);
    setPkgData(null); 
    setActiveSection(0);
    
    Promise.all([
      loadNdcs(selProd.id),
      loadDins(selProd.id)
    ]).then(async ([ndcRows, dinRows]) => {
      console.log('NDCs:', ndcRows.length, 'DINs:', dinRows.length);
      
      const seenNdc = new Set<string>();
      const uniqueNdcs = ndcRows.filter(r => { 
        if (seenNdc.has(r.id)) return false; 
        seenNdc.add(r.id); 
        return true; 
      });
      setNdcs(uniqueNdcs);
      
      const seenDin = new Set<string>();
      const uniqueDins = dinRows.filter(r => {
        if (seenDin.has(r.id)) return false;
        seenDin.add(r.id);
        return true;
      });
      setDins(uniqueDins);
      
      const withSetId = uniqueNdcs.filter(r => r.setId);
      if (withSetId.length) {
        const pkg = await loadPackage(withSetId[0].setId!);
        setPkgData(pkg);
      }
    }).catch(err => console.error('Failed to load:', err))
    .finally(() => setLoading(false));
  }, [selProd]);

  // ── Derived (search & product filtering) ────────────────────────────────────
  
  // Build the hierarchical tree from the full ingredient list
  const ingredientTree = useMemo(() => {
    return buildIngredientTree(ingredients as Array<{ id: string; name: string; kind: 'IN' | 'MIN' | 'PIN' }>);
  }, [ingredients]);

  // Unified search results: ingredients (hierarchical) + products
  const unifiedSearchResults = useMemo<UnifiedSearchResult[]>(() => {
    if (!unifiedSearch.trim()) return [];
    const q = unifiedSearch.toLowerCase();

    // Score helper: startsWith = 0, includes = 1, no match = Infinity
    const score = (name: string) => {
      const lower = name.toLowerCase();
      if (lower.startsWith(q)) return 0;
      if (lower.includes(q)) return 1;
      return Infinity;
    };

    // ── Ingredient results with hierarchical nesting ──
    const ingResults: UnifiedSearchResult[] = [];
    for (const node of ingredientTree) {
      const parentScore = score(node.name);

      if (node.isParent) {
        const childResults = node.children
          .map(child => ({ child, score: score(child.name) }))
          .filter(x => x.score < Infinity)
          .sort((a, b) => {
            if (a.score !== b.score) return a.score - b.score;
            return a.child.name.localeCompare(b.child.name);
          });

        if (parentScore < Infinity) {
          ingResults.push({ kind: 'ingredient', data: { id: node.entityId, name: node.name, kind: node.type }, depth: 0 });
          for (const { child } of childResults) {
            ingResults.push({ kind: 'ingredient', data: { id: child.entityId, name: child.name, kind: child.type }, depth: 1 });
          }
        } else if (childResults.length > 0) {
          ingResults.push({ kind: 'ingredient', data: { id: node.entityId, name: node.name, kind: node.type }, depth: 0 });
          for (const { child } of childResults) {
            ingResults.push({ kind: 'ingredient', data: { id: child.entityId, name: child.name, kind: child.type }, depth: 1 });
          }
        }
      } else {
        if (parentScore < Infinity) {
          ingResults.push({ kind: 'ingredient', data: { id: node.entityId, name: node.name, kind: node.type }, depth: 0 });
        }
      }
    }

    // Sort ingredient results by score then name
    ingResults.sort((a, b) => {
      const sa = score(a.data.name);
      const sb = score(b.data.name);
      if (sa !== sb) return sa - sb;
      return a.data.name.localeCompare(b.data.name);
    });

    // ── Product results ──
    const prodResults: UnifiedSearchResult[] = allProducts
      .map(p => ({ item: p, score: score(p.name) }))
      .filter(x => x.score < Infinity)
      .sort((a, b) => {
        if (a.score !== b.score) return a.score - b.score;
        return a.item.name.localeCompare(b.item.name);
      })
      .slice(0, 10)
      .map(x => ({ kind: 'product' as const, data: x.item }));

    // Limit ingredients to 10 as well
    const ingLimited = ingResults.slice(0, 10);

    return [...ingLimited, ...prodResults];
  }, [unifiedSearch, ingredientTree, allProducts]);

  const filteredProducts = useMemo(() => {
    if (!ndcIndex) return products;
    return products.filter(p => {
      const entry = ndcIndex.products[p.id];
      if (!entry) return false;
      return entry.hasSetId || entry.hasDIN;
    });
  }, [products, ndcIndex]);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleClearSelection = useCallback(() => {
    setSelIng(null);
    setSelProd(null);
    setUnifiedSearch('');
    setProducts([]);
    setNdcs([]);
    setDins([]);
    setPkgData(null);
  }, []);

  // Select ingredient from search results
  const handleIngredientSelect = useCallback((ing: Ingredient) => {
    setSelIng(ing);
    setSelProd(null);
    setUnifiedSearch('');
    setShowUnifiedDrop(false);
  }, []);

  // Select product from search results — find parent ingredient via backlinks
  const handleProductSearchSelect = useCallback((prod: IndexProduct) => {
    setShowUnifiedDrop(false);
    setUnifiedSearch('');
    // Find parent ingredient
    findParentIngredients(prod.id).then(parents => {
      if (parents.length > 0) {
        setSelIng(parents[0]);
        // Store as pending product to auto-select when products load
        (window as any).__pendingProduct = { id: prod.id, name: prod.name, type: prod.type };
      } else {
        // No parent found — load product directly
        setSelProd({ id: prod.id, name: prod.name, type: prod.type });
      }
    });
  }, []);

  // Click ingredient in breadcrumb — go up to product list
  const handleBreadcrumbIngClick = useCallback(() => {
    setSelProd(null);
    setNdcs([]);
    setDins([]);
    setPkgData(null);
  }, []);

  // Select product from the product list/cards
  const handleProductCardSelect = useCallback((productId: string) => {
    const product = filteredProducts.find(p => p.id === productId);
    if (product) {
      setSelProd(product);
    }
  }, [filteredProducts]);

  // Keyboard navigation for unified search
  const handleSearchKey = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSearchIdx(i => Math.min(i + 1, unifiedSearchResults.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSearchIdx(i => Math.max(i - 1, -1));
    } else if (e.key === 'Enter') {
      if (activeSearchIdx >= 0 && unifiedSearchResults[activeSearchIdx]) {
        const result = unifiedSearchResults[activeSearchIdx];
        if (result.kind === 'ingredient') {
          handleIngredientSelect(result.data);
        } else {
          handleProductSearchSelect(result.data);
        }
      }
    } else if (e.key === 'Escape') {
      setShowUnifiedDrop(false);
    }
  }, [activeSearchIdx, unifiedSearchResults, handleIngredientSelect, handleProductSearchSelect]);

  const pricedNdcs = useMemo(() => ndcs.filter(n => n.nadac !== null), [ndcs]);
  const bestNadac = useMemo(() => pricedNdcs.length ? Math.min(...pricedNdcs.map(n => n.nadac!)) : null, [pricedNdcs]);
  const cpNdcs = useMemo(() => ndcs.filter(n => n.costplus !== null), [ndcs]);
  const bestCostplus = useMemo(() => cpNdcs.length ? Math.min(...cpNdcs.map(n => n.costplus!)) : null, [cpNdcs]);
  const bestNdc = useMemo(() => pricedNdcs.length ? pricedNdcs.reduce((a, b) => a.nadac! < b.nadac! ? a : b) : null, [pricedNdcs]);

  // Mexico pricing — look up the selected product's rxcui in coverage data
  const mxPriceData = useMemo<{ unitUsd: number; unitMxn: number; source: string } | null>(() => {
    if (!coverageData || !selProd) return null;
    const rxcui = ndcIndex?.products?.[selProd.id]?.rxcui;
    if (!rxcui) return null;
    for (const sub of coverageData.substances) {
      const mxProds = sub.products.mx;
      const match = mxProds.find(p => p.rxcui === rxcui);
      if (match && match.price_usd > 0) {
        return {
          unitUsd: match.price_usd,
          unitMxn: match.price_mxn ?? 0,
          source: match.source ?? 'MX',
        };
      }
    }
    return null;
  }, [coverageData, selProd, ndcIndex]);

  const sections = useMemo(() => {
    if (!pkgData?.sections) return [];
    return pkgData.sections;
  }, [pkgData]);

  const curSec = sections[activeSection];
  const curContent = curSec?.section_content || curSec?.content || '';

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-100">
      <Header />

      <div className="max-w-[1400px] mx-auto px-4 py-4">
        {/* Page header — matches Top 300 Coverage header style */}
        <div className="mb-6 px-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Drug Information</h1>
        </div>

        {/* Unified Search Box */}
        <div className="relative mb-4" ref={unifiedDropRef}>
          <div className="relative">
            <div className="flex items-center gap-3 px-5 py-4 rounded-2xl border border-pink-500/30 bg-white dark:bg-white/[0.03] shadow-[0_0_15px_rgba(236,72,153,0.25)] transition-all">
              <svg className="w-5 h-5 text-gray-600 dark:text-white/25 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={unifiedSearch}
                onChange={e => { setUnifiedSearch(e.target.value); setShowUnifiedDrop(true); setActiveSearchIdx(-1); }}
                onFocus={() => setShowUnifiedDrop(true)}
                onKeyDown={handleSearchKey}
                placeholder={ingLoading || indexLoading ? "Loading..." : "Search drugs by name or ingredient..."}
                className="flex-1 bg-transparent text-gray-900 dark:text-white placeholder:text-gray-600 dark:text-white/25 outline-none text-sm"
              />
              {unifiedSearch && (
                <button
                  onClick={() => { setUnifiedSearch(''); setShowUnifiedDrop(false); }}
                  className="text-gray-600 dark:text-white/25 hover:text-gray-600 dark:text-white/60 transition-colors text-sm"
                >✕</button>
              )}
            </div>
          </div>

          {/* Autocomplete Dropdown */}
          {showUnifiedDrop && unifiedSearch.trim() && (
            <div className="absolute z-50 w-full mt-1 bg-gray-100 dark:bg-[#0c0c1e] border border-gray-200 dark:border-gray-800 rounded-2xl shadow-xl shadow-black/10 dark:shadow-black/30 max-h-96 overflow-y-auto">
              {unifiedSearchResults.length === 0 ? (
                <div className="px-5 py-4 text-gray-500 text-sm">
                  {ingLoading ? 'Loading ingredients...' : 'No results found'}
                </div>
              ) : (
                <>
                  {/* Ingredients section */}
                  {unifiedSearchResults.some(r => r.kind === 'ingredient') && (
                    <div className="px-5 py-2 text-xs text-gray-500 uppercase tracking-wider border-b border-gray-200 dark:border-gray-800/50 sticky top-0 bg-gray-100 dark:bg-[#0c0c1e]">
                      Ingredients
                    </div>
                  )}
                  {unifiedSearchResults.map((result, i) => {
                    if (result.kind !== 'ingredient') return null;
                    const ing = result.data;
                    const depth = result.depth;
                    const isChild = depth > 0;
                    const kindBadge = ing.kind === 'IN'
                      ? 'bg-violet-500/15 text-violet-300 border-violet-500/20'
                      : ing.kind === 'PIN'
                        ? 'bg-pink-500/15 text-pink-300 border-pink-500/20'
                        : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/20';

                    return (
                      <button
                        key={`ing-${ing.id}-${i}`}
                        onMouseDown={() => handleIngredientSelect(ing)}
                        className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-colors border-b border-gray-200 dark:border-gray-800/50
                          ${i === activeSearchIdx ? 'bg-white/8' : 'hover:bg-white dark:bg-white/5'}`}
                        style={isChild ? { paddingLeft: '3.5rem' } : undefined}
                      >
                        {isChild && <span className="shrink-0 text-gray-600 dark:text-white/20 text-xs">└</span>}
                        <span className={`shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded border ${kindBadge}`}>
                          {ing.kind}
                        </span>
                        <span className={`text-sm font-medium capitalize flex-1 ${isChild ? 'text-gray-600 dark:text-white/60' : 'text-gray-900 dark:text-white'}`}>
                          {ing.name}
                        </span>
                        <span className="text-gray-600 dark:text-white/20 text-xs shrink-0">View products →</span>
                      </button>
                    );
                  })}

                  {/* Products section */}
                  {unifiedSearchResults.some(r => r.kind === 'product') && (
                    <div className="px-5 py-2 text-xs text-gray-500 uppercase tracking-wider border-b border-gray-200 dark:border-gray-800/50 sticky top-0 bg-gray-100 dark:bg-[#0c0c1e]">
                      Products
                    </div>
                  )}
                  {unifiedSearchResults.map((result, i) => {
                    if (result.kind !== 'product') return null;
                    const prod = result.data;
                    const actualIdx = unifiedSearchResults.findIndex(r => r.kind === 'product') + unifiedSearchResults.indexOf(result) - unifiedSearchResults.findIndex(r => r.kind === 'product');
                    const badgeClass = prod.type === 'SCD'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/20'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20';
                    const badgeLabel = prod.type === 'SCD' ? 'Generic' : 'Brand';

                    return (
                      <button
                        key={`prod-${prod.id}-${i}`}
                        onMouseDown={() => handleProductSearchSelect(prod)}
                        className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-colors border-b border-gray-200 dark:border-gray-800/50
                          ${i === activeSearchIdx ? 'bg-white/8' : 'hover:bg-white dark:bg-white/5'}`}
                      >
                        <span className={`shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded border ${badgeClass}`}>
                          {badgeLabel}
                        </span>
                        <span className="text-gray-900 dark:text-white text-sm font-medium flex-1">
                          {prod.name}
                        </span>
                        <span className="text-gray-600 dark:text-white/20 text-xs shrink-0">View details →</span>
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          )}
        </div>

        {/* Breadcrumb Navigation */}
        {selIng && (
          <div className="flex items-center gap-2 mb-4 text-sm">
            <button
              onClick={handleClearSelection}
              className="text-gray-500 hover:text-violet-400 transition-colors"
            >
              Drug Information
            </button>
            <span className="text-gray-600">›</span>
            <button
              onClick={handleBreadcrumbIngClick}
              className={`transition-colors capitalize ${selProd ? 'text-violet-400 hover:text-violet-300' : 'text-gray-900 dark:text-white'}`}
            >
              {selIng.name}
            </button>
            {selProd && (
              <>
                <span className="text-gray-600">›</span>
                <span className="text-gray-600 dark:text-white/80 truncate max-w-[400px]">{selProd.name}</span>
              </>
            )}
            <button
              onClick={handleClearSelection}
              className="ml-auto text-gray-500 hover:text-gray-700 dark:text-gray-300 text-xs"
            >
              ✕ Clear
            </button>
          </div>
        )}

        {/* Product List (when ingredient selected, no product selected) */}
        {selIng && !selProd && (
          <div>
            {prodLoading ? (
              <div className="py-20 text-center text-gray-500">
                <div className="animate-pulse">Loading products...</div>
              </div>
            ) : filteredProducts.length > 0 ? (
              <>
                <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-3">
                  Select a product ({filteredProducts.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProducts.map(p => {
                    const indexEntry = ndcIndex?.products[p.id];
                    const isSCD = p.type === 'SCD';
                    const badgeClass = isSCD
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/20'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20';
                    const badgeLabel = isSCD ? 'Generic (SCD)' : 'Brand (SBD)';

                    return (
                      <button
                        key={p.id}
                        onClick={() => handleProductCardSelect(p.id)}
                        className="text-left p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#0a0a14] hover:border-violet-500/30 hover:bg-violet-500/5 transition-all group shadow-lg shadow-black/10 dark:shadow-black/20"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <span className="text-sm text-gray-600 dark:text-white/90 font-medium leading-snug flex-1">
                            {p.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${badgeClass}`}>
                            {badgeLabel}
                          </span>
                          {indexEntry && (
                            <span className="text-[10px] text-gray-500">
                              {indexEntry.hasNDC ? '🇺🇸 NDC' : ''}
                              {indexEntry.hasNDC && indexEntry.hasDIN ? ' · ' : ''}
                              {indexEntry.hasDIN ? '🇨🇦 DIN' : ''}
                            </span>
                          )}
                          <span className="text-violet-400/0 group-hover:text-violet-400 text-xs ml-auto transition-colors">
                            →
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-gray-600 border border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
                <p className="text-sm">No products with NDC/DIN data found for this ingredient</p>
              </div>
            )}
          </div>
        )}

        {/* Main Content — Product Details */}
        {selProd && (
          <div className="space-y-4">
            {/* Pricing Toggle — compact, translucent with magenta backlight glow */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSideDrawerOpen(!sideDrawerOpen)}
                className="inline-flex items-center gap-2 py-1.5 px-4 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white bg-transparent hover:bg-white dark:bg-white/[0.03] border border-pink-500/20 rounded-full shadow-[0_0_15px_rgba(236,72,153,0.25)] transition-all"
              >
                <svg
                  className={`w-4 h-4 text-pink-400/80 transition-transform duration-200 ${sideDrawerOpen ? 'rotate-90' : ''}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
                <span>Pricing</span>
                {!sideDrawerOpen && (bestNadac !== null || bestCostplus !== null || caRealPrices || mxPriceData) && (
                  <span className="text-gray-500 ml-1 font-normal text-xs">
                    · from ${(bestNadac ?? bestCostplus ?? mxPriceData?.unitUsd ?? 0).toFixed(2)}/unit
                  </span>
                )}
              </button>
            </div>

            {/* Collapsible Pricing Panel — all 6 elements on one level */}
            {sideDrawerOpen && (
              <div className="space-y-2">
                {/* Quantity Input + Currency Converter — inside the collapsible panel */}
                <div className="flex items-center gap-3 pb-1 flex-wrap">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-gray-500">Quantity</label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={qty}
                      onChange={e => setQty(Math.max(1, Math.min(1000, parseInt(e.target.value) || 1)))}
                      className="w-20 bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-lg px-2 py-1 text-sm text-gray-900 dark:text-white focus:border-gray-600 focus:outline-none"
                    />
                    <span className="text-xs text-gray-600">units · calculates total cost</span>
                  </div>
                  {/* Currency converter — same style as Top300Coverage */}
                  <div className="flex items-center gap-2 ml-auto">
                    <span className="text-xs text-gray-500">Currency:</span>
                    <CurrencySelector value={displayCurrency} onChange={setDisplayCurrency} />
                  </div>
                </div>

                {/* 6-element same-level layout: 2x2 pricing grid + NDC/DIN side by side */}
                <div className="flex flex-col xl:flex-row gap-2 items-stretch">
                  {/* 2x2 Pricing Cards Grid — left block, ~1/3 width */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 xl:flex-[1] xl:min-w-0 auto-rows-fr">
                    {/* US: NADAC */}
                    <PriceCard
                      flag="🇺🇸"
                      label="CMS NADAC"
                      countryTag="US"
                      accent="#60a5fa"
                      badge="National Avg"
                      value={bestNadac !== null ? bestNadac * qty + DISPENSING_FEE : null}
                      unit={bestNadac}
                      qty={qty}
                      displayCurrency={displayCurrency}
                      exchangeRates={getExchangeRates(coverageData)}
                      valueCurrency="USD"
                    />
                    {/* US: Cost Plus Drugs */}
                    <PriceCard
                      flag="🇺🇸"
                      label="Cost Plus Drugs"
                      countryTag="US"
                      accent="#60a5fa"
                      value={bestCostplus !== null ? bestCostplus * qty + DISPENSING_FEE : null}
                      unit={bestCostplus}
                      qty={qty}
                      displayCurrency={displayCurrency}
                      exchangeRates={getExchangeRates(coverageData)}
                      valueCurrency="USD"
                    />
                    {/* Canada */}
                    <PriceCard
                      flag="🇨🇦"
                      label="Canadian Pricing"
                      countryTag="CA"
                      accent="#f87171"
                      badge={caRealPrices ? caRealPrices[0].source : undefined}
                      value={caRealPrices ? caRealPrices[0].total : null}
                      unit={caRealPrices ? caRealPrices[0].unitPrice : undefined}
                      qty={qty}
                      allPrices={caRealPrices ?? undefined}
                      displayCurrency={displayCurrency}
                      exchangeRates={getExchangeRates(coverageData)}
                      valueCurrency="CAD"
                    />
                    {/* Mexico — always show, even when no MX pricing data */}
                    <PriceCard
                      flag="🇲🇽"
                      label="Mexico Pricing"
                      countryTag="MX"
                      accent="#34d399"
                      badge={mxPriceData?.source}
                      value={mxPriceData ? mxPriceData.unitUsd * qty + DISPENSING_FEE : null}
                      unit={mxPriceData ? mxPriceData.unitUsd : null}
                      qty={qty}
                      nativePrice={mxPriceData?.unitMxn}
                      nativeCurrency="MXN"
                      nativeLabel={mxPriceData ? `MX$${mxPriceData.unitMxn.toFixed(2)}/unit native` : undefined}
                      displayCurrency={displayCurrency}
                      exchangeRates={getExchangeRates(coverageData)}
                      valueCurrency="USD"
                    />
                  </div>

                  {/* NDC + DIN Tables — right block, side by side, ~2/3 width — always show both */}
                  <div className="flex gap-2 xl:flex-[2] xl:min-w-0">
                    {/* NDC Table — half of the right block */}
                    <div className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden flex-1 xl:min-w-0 max-h-56 shadow-lg shadow-black/10 dark:shadow-black/20 flex flex-col">
                      <div className="px-2 py-1.5 border-b border-gray-200 dark:border-gray-800 bg-gray-900/30 shrink-0">
                        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                          🇺🇸 NDCs ({ndcs.length})
                        </h3>
                      </div>
                      <div className="max-h-44 overflow-y-auto flex-1">
                        {ndcs.length > 0 ? (
                          <table className="w-full text-xs">
                            <thead className="bg-gray-900/20 text-gray-500">
                              <tr>
                                <th className="text-left px-2 py-1">NDC</th>
                                <th className="text-left px-2 py-1">Mfr</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                              {ndcs.map((ndc, idx) => (
                                <tr key={ndc.id} className={idx % 2 === 0 ? 'bg-gray-50 dark:bg-[#0a0a14]' : 'bg-gray-900/10'}>
                                  <td className="px-2 py-1.5 text-gray-700 dark:text-gray-300 font-mono text-[10px]">{ndc.name}</td>
                                  <td className="px-2 py-1.5 text-gray-600 dark:text-gray-400 text-[10px] whitespace-normal break-words">
                                    {ndc.manufacturer || '—'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <div className="flex items-center justify-center h-full p-4 text-xs text-gray-600">No data available</div>
                        )}
                      </div>
                    </div>

                    {/* DIN Table — half of the right block */}
                    <div className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden flex-1 xl:min-w-0 max-h-56 shadow-lg shadow-black/10 dark:shadow-black/20 flex flex-col">
                      <div className="px-2 py-1.5 border-b border-gray-200 dark:border-gray-800 bg-gray-900/30 shrink-0">
                        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                          🇨🇦 DINs ({dins.length})
                        </h3>
                      </div>
                      <div className="max-h-44 overflow-y-auto flex-1">
                        {dins.length > 0 ? (
                          <table className="w-full text-xs">
                            <thead className="bg-gray-900/20 text-gray-500">
                              <tr>
                                <th className="text-left px-2 py-1">DIN</th>
                                <th className="text-left px-2 py-1">Mfr</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                              {dins.map((din, idx) => (
                                <tr key={din.id} className={idx % 2 === 0 ? 'bg-gray-50 dark:bg-[#0a0a14]' : 'bg-gray-900/10'}>
                                  <td className="px-2 py-1.5 text-gray-700 dark:text-gray-300 font-mono text-[10px]">{din.dinNumber}</td>
                                  <td className="px-2 py-1.5 text-gray-600 dark:text-gray-400 text-[10px] whitespace-normal break-words">
                                    {din.labeler || '—'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <div className="flex items-center justify-center h-full p-4 text-xs text-gray-600">No data available</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Provenance Toggle */}
                {bestNdc?.setId && (
                  <button
                    onClick={() => setShowProvenance(!showProvenance)}
                    className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-300 transition-colors py-1"
                  >
                    {showProvenance ? '− Hide' : '+ Show'} Provenance & Identifiers
                  </button>
                )}

                {showProvenance && bestNdc?.setId && (
                  <div className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-4 space-y-2 shadow-lg shadow-black/10 dark:shadow-black/20">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Set ID</span>
                      <span className="text-gray-700 dark:text-gray-300 font-mono text-xs">{bestNdc.setId}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">NDC</span>
                      <span className="text-gray-700 dark:text-gray-300 font-mono text-xs">{bestNdc.name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Product</span>
                      <span className="text-gray-700 dark:text-gray-300 text-xs text-right">{selProd.name}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Package Insert */}
            <div>
              {pkgData ? (
                <div className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden h-[750px] flex shadow-lg shadow-black/10 dark:shadow-black/20">
                  {/* Sections List */}
                  <div className="w-1/3 border-r border-gray-200 dark:border-gray-800 overflow-y-auto">
                    <div className="p-3 border-b border-gray-200 dark:border-gray-800 bg-gray-900/30">
                      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        {sections.length} Sections
                      </h3>
                    </div>
                    <div className="divide-y divide-gray-800">
                      {sections.map((sec: PkgSection, idx: number) => (
                        <div key={idx}>
                          <button
                            onClick={() => setActiveSection(idx)}
                            className={`w-full text-left px-3 py-2 text-xs transition-colors ${
                              activeSection === idx
                                ? 'bg-violet-500/10 text-violet-300 border-l-2 border-violet-500'
                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                            }`}
                          >
                            {sec.section_title || sec.title || `Section ${idx + 1}`}
                          </button>
                          {sec.subsections && sec.subsections.length > 0 && (
                            <div className="ml-3 border-l border-gray-700 dark:border-gray-700">
                              {sec.subsections.map((sub: PkgSubsection, subIdx: number) => (
                                <button
                                  key={subIdx}
                                  onClick={() => {
                                    setActiveSection(idx);
                                    setTimeout(() => {
                                      const el = document.getElementById(sub.anchor);
                                      if (el) {
                                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                      }
                                    }, 150);
                                  }}
                                  className="w-full text-left px-2 py-1.5 text-xs text-gray-500 dark:text-gray-500 hover:bg-gray-800 hover:text-gray-300 transition-colors"
                                >
                                  {sub.number} {sub.title}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Content Viewer */}
                  <div className="w-2/3 flex flex-col">
                    <div className="p-3 border-b border-gray-200 dark:border-gray-800 bg-gray-900/30 flex justify-between items-center">
                      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 truncate">
                        {curSec?.section_title || curSec?.title || 'Section Content'}
                      </h3>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4">
                      <div className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed spl-content">
                        {curContent
                          ? <div
                              dangerouslySetInnerHTML={{
                                __html: DOMPurify.sanitize(curContent)
                              }}
                            />
                          : <p className="text-gray-500 dark:text-gray-400">No content available for this section.</p>}
                      </div>
                    </div>
                  </div>
                </div>
              ) : loading ? (
                <div className="h-[400px] flex items-center justify-center text-gray-500">
                  <div className="animate-pulse">Loading package insert...</div>
                </div>
              ) : (
                <div className="h-[400px] flex flex-col items-center justify-center text-gray-600 border border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
                  <svg
                    className="w-12 h-12 mb-3 opacity-50"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <p className="text-sm">
                    No package insert available for this product
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty State — no ingredient selected */}
        {!selIng && !loading && (
          <div className="text-center py-20 text-gray-600">
            <svg className="w-12 h-12 mx-auto mb-4 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <p className="text-sm">Search for a drug or ingredient above to get started</p>
          </div>
        )}
      </div>
    </div>
  );
}
