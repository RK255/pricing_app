// filters/find-blacklist-candidates.ts
// Run with: npx tsx filters/find-blacklist-candidates.ts

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const GEO_API  = 'https://testnet-api.geobrowser.io/graphql';
const SPACE_ID = 'e8173628fb65f0957475a58933040614';

const TYPE_IDS = [
  'b1bb9b33cdd247dfaf02ad98506c39eb', // IN
  'f0250a1cc9e8431980b3e9d7661e08f9', // MIN
  '4ba36be2740b4f36aa7c31512869bb3c', // PIN
];

// ── OTC / noise heuristics ────────────────────────────────────────────────────
const OTC_PATTERNS: RegExp[] = [
  /^vitamin\b/i,
  /\bvitamin [a-z0-9]/i,
  /^mineral\b/i,
  /\bextract$/i,
  /^zinc\b/i,
  /^calcium\b/i,
  /^magnesium\b/i,
  /^iron\b/i,
  /^selenium\b/i,
  /^chromium\b/i,
  /^manganese\b/i,
  /^potassium\b/i,
  /^sodium\b/i,
  /^copper\b/i,
  /^iodine\b/i,
  /^fluoride\b/i,
  /^biotin\b/i,
  /^niacin\b/i,
  /^thiamine\b/i,
  /^riboflavin\b/i,
  /^folate\b/i,
  /^folic acid\b/i,
  /^pantothenic acid\b/i,
  /^cobalamin\b/i,
  /^retinol\b/i,
  /^cholecalciferol\b/i,  // vitamin D3
  /^ergocalciferol\b/i,   // vitamin D2
  /^tocopherol/i,         // vitamin E
  /^ascorbic acid\b/i,    // vitamin C
  /^pyridoxine\b/i,       // vitamin B6
  /\boil\b/i,
  /\bbark\b/i,
  /\bleaf\b/i,
  /\broot\b/i,
  /\bseed\b/i,
  /\bhusk\b/i,
  /\bpollen\b/i,
  /\bherb\b/i,
  /\bflower\b/i,
  /\bberry\b/i,
  /\bgland\b/i,
  /\btissue\b/i,
  /\bwhole\b/i,
  /\bhomeopathic\b/i,
];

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

async function fetchAllIngredients(): Promise<Array<{ id: string; name: string }>> {
  const all: Array<{ id: string; name: string }> = [];
  const seen = new Set<string>();

  for (const typeId of TYPE_IDS) {
    let cursor: string | null = null;
    let more = true;
    let page = 0;

    while (more) {
      const after = cursor ? `, after: "${cursor}"` : '';
      const d = await gql(`{
        entitiesConnection(spaceId:"${SPACE_ID}", typeId:"${typeId}", first:1000${after}) {
          edges { node { id name } }
          pageInfo { hasNextPage endCursor }
        }
      }`);
      const conn = d.entitiesConnection;
      for (const edge of conn.edges) {
        if (!seen.has(edge.node.id)) {
          seen.add(edge.node.id);
          all.push(edge.node);
        }
      }
      more   = conn.pageInfo.hasNextPage;
      cursor = conn.pageInfo.endCursor ?? null;
      process.stdout.write(`\r  typeId ${typeId.slice(0, 8)}… page ${++page}   `);
    }
    console.log();
  }

  return all;
}

async function main() {
  // Load existing blacklist so we don't re-report already-listed entries
  const blacklistPath = join('public', 'data', 'ingredient-blacklist.json');
  let existing: string[] = [];
  try {
    existing = JSON.parse(readFileSync(blacklistPath, 'utf8'));
    console.log(`Existing blacklist: ${existing.length} entries`);
  } catch {
    console.log('No existing blacklist found, starting fresh.');
  }
  const existingSet = new Set(existing.map(s => s.toLowerCase()));

  console.log('\nFetching all ingredients from Geo API…');
  const ingredients = await fetchAllIngredients();
  console.log(`\nTotal ingredients fetched: ${ingredients.length}`);

  // ── Categorise ────────────────────────────────────────────────────────────
  const extractCandidates: string[] = [];
  const otcCandidates:     string[] = [];
  const numericStart:      string[] = [];   // names starting with digit (like 3-iodo…)

  for (const ing of ingredients) {
    const lower = ing.name.toLowerCase().trim();
    if (existingSet.has(lower)) continue;           // already blacklisted

    if (/^\d/.test(lower)) {
      numericStart.push(lower);
      continue;
    }
    if (/\bextract$/.test(lower)) {
      extractCandidates.push(lower);
      continue;
    }
    if (OTC_PATTERNS.some(p => p.test(lower))) {
      otcCandidates.push(lower);
    }
  }

  // ── Report ────────────────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════════════════');
  console.log(`STARTS WITH NUMBER (${numericStart.length})`);
  console.log('═══════════════════════════════════════════════════════');
  numericStart.sort().forEach(n => console.log(`  "${n}"`));

  console.log('\n═══════════════════════════════════════════════════════');
  console.log(`ENDS IN "EXTRACT" (${extractCandidates.length})`);
  console.log('═══════════════════════════════════════════════════════');
  extractCandidates.sort().forEach(n => console.log(`  "${n}"`));

  console.log('\n═══════════════════════════════════════════════════════');
  console.log(`OTC / SUPPLEMENT HEURISTICS (${otcCandidates.length})`);
  console.log('═══════════════════════════════════════════════════════');
  otcCandidates.sort().forEach(n => console.log(`  "${n}"`));

  // ── Write candidate file ──────────────────────────────────────────────────
  const allCandidates = [...new Set([...numericStart, ...extractCandidates, ...otcCandidates])].sort();
  const outPath = join('public', 'data', 'ingredient-blacklist-candidates.json');
  writeFileSync(outPath, JSON.stringify(allCandidates, null, 2));

  console.log('\n═══════════════════════════════════════════════════════');
  console.log(`✅  ${allCandidates.length} new candidates written to:`);
  console.log(`    ${outPath}`);
  console.log('Review the file, then copy wanted entries into ingredient-blacklist.json');
  console.log('and re-run the index builder.');
}

main().catch(err => { console.error(err); process.exit(1); });
