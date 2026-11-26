#!/usr/bin/env node
// ErgoDesign Pass 1 & Pass 3 Offline Search CLI
// Zero-dependency BM25 search across ~1,750+ curated design CSV records (ui-ux-pro-mcp, MIT)
// and 36 structured UX knowledge JSON bases (ux-mcp-server, MIT).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv } from './lib/csv.mjs';
import { BM25 } from './lib/bm25.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const CATALOG_DIR = path.join(DATA_DIR, 'catalog');
const UX_DIR = path.join(DATA_DIR, 'ux-knowledge');

const DOMAIN_FILES = {
  color: 'colors.csv',
  colors: 'colors.csv',
  typography: 'typography.csv',
  font: 'typography.csv',
  style: 'styles.csv',
  styles: 'styles.csv',
  product: 'products.csv',
  products: 'products.csv',
  chart: 'charts.csv',
  charts: 'charts.csv',
  icon: 'icons.csv',
  icons: 'icons.csv',
  landing: 'landing.csv',
  prompt: 'prompts.csv',
  prompts: 'prompts.csv',
  'ux-guideline': 'ux-guidelines.csv',
  guidelines: 'ux-guidelines.csv',
};

function printHelp() {
  console.log(`ErgoDesign Offline Search CLI (Zero-Dependency BM25)

Usage:
  node search-design.mjs "<query>" [--domain <name>] [--limit 5] [--json]
  node search-design.mjs --stack <stack> "<query>" [--limit 5] [--json]
  node search-design.mjs --platform <android|ios> "<query>" [--limit 5] [--json]
  node search-design.mjs --ux "<query>" [--limit 5] [--json]
  node search-design.mjs --ux-list [--json]
  node search-design.mjs --ux-read <topic> [--compact] [--json]
  node search-design.mjs --stats [--json]

Domains:
  all (default), color, typography, style, product, chart, icon, landing, prompt, ux-guideline

Stacks:
  react, nextjs, vue, nuxtjs, nuxt-ui, svelte, html-tailwind, shadcn,
  flutter, jetpack-compose, swiftui, react-native

Platforms:
  android, ios`);
}

function parseArgs(argv) {
  const opts = {
    queryParts: [],
    domain: null,
    stack: null,
    platform: null,
    uxSearch: false,
    uxList: false,
    uxRead: null,
    stats: false,
    compact: false,
    json: false,
    limit: 5,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--compact') opts.compact = true;
    else if (a === '--stats') opts.stats = true;
    else if (a === '--ux-list') opts.uxList = true;
    else if (a === '--ux') opts.uxSearch = true;
    else if (a === '--ux-read') opts.uxRead = argv[++i];
    else if (a === '--domain' || a === '-d') opts.domain = argv[++i]?.toLowerCase();
    else if (a === '--stack' || a === '-s') opts.stack = argv[++i]?.toLowerCase();
    else if (a === '--platform' || a === '-p') opts.platform = argv[++i]?.toLowerCase();
    else if (a === '--limit' || a === '-n') opts.limit = Math.max(1, Math.min(50, parseInt(argv[++i], 10) || 5));
    else if (!a.startsWith('-')) opts.queryParts.push(a);
  }
  opts.query = opts.queryParts.join(' ').trim();
  return opts;
}

function loadCsvDocs(filePath, sourceLabel) {
  if (!fs.existsSync(filePath)) return [];
  const rows = parseCsv(fs.readFileSync(filePath, 'utf8'));
  return rows.map((row, idx) => {
    const content = Object.values(row).filter(Boolean).join(' ');
    return { id: `${sourceLabel}#${idx + 1}`, source: sourceLabel, content, data: row };
  });
}

function listFiles(dir, ext) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith(ext)).sort();
}

function flattenJsonToDocs(topic, obj) {
  const docs = [];
  const title = obj.name || topic;
  const intro = obj.description || '';

  const walk = (node, trail) => {
    if (Array.isArray(node)) {
      node.forEach((item, idx) => {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          const itemTitle = item.name || item.title || item.pattern || item.principle || item.id || `#${idx + 1}`;
          const flat = JSON.stringify(item);
          docs.push({
            id: `${topic}:${trail}.${itemTitle}`,
            topic,
            topicName: title,
            section: `${trail} > ${itemTitle}`,
            content: `${title} ${intro} ${trail} ${itemTitle} ${flat}`,
            data: item,
          });
        } else {
          docs.push({
            id: `${topic}:${trail}#${idx}`,
            topic,
            topicName: title,
            section: trail,
            content: `${title} ${trail} ${String(item)}`,
            data: { value: item },
          });
        }
      });
    } else if (node && typeof node === 'object') {
      const entries = Object.entries(node).filter(([k]) => !['name', 'description', 'version', 'source'].includes(k));
      let hasNested = false;
      for (const [k, v] of entries) {
        if (v && typeof v === 'object') {
          hasNested = true;
          walk(v, trail ? `${trail}.${k}` : k);
        }
      }
      if (!hasNested && entries.length) {
        docs.push({
          id: `${topic}:${trail || 'root'}`,
          topic,
          topicName: title,
          section: trail || 'overview',
          content: `${title} ${intro} ${trail} ${JSON.stringify(node)}`,
          data: node,
        });
      }
    }
  };

  walk(obj, '');
  if (!docs.length) {
    docs.push({
      id: `${topic}:root`,
      topic,
      topicName: title,
      section: 'overview',
      content: `${title} ${intro} ${JSON.stringify(obj)}`,
      data: obj,
    });
  }
  return docs;
}

function showStats(asJson) {
  const catalog = {};
  let totalCatalogRows = 0;

  for (const f of listFiles(CATALOG_DIR, '.csv')) {
    const count = parseCsv(fs.readFileSync(path.join(CATALOG_DIR, f), 'utf8')).length;
    catalog[f] = count;
    totalCatalogRows += count;
  }
  const stacks = {};
  for (const f of listFiles(path.join(CATALOG_DIR, 'stacks'), '.csv')) {
    const count = parseCsv(fs.readFileSync(path.join(CATALOG_DIR, 'stacks', f), 'utf8')).length;
    stacks[f.replace(/\.csv$/, '')] = count;
    totalCatalogRows += count;
  }
  const platforms = {};
  for (const f of listFiles(path.join(CATALOG_DIR, 'platforms'), '.csv')) {
    const count = parseCsv(fs.readFileSync(path.join(CATALOG_DIR, 'platforms', f), 'utf8')).length;
    platforms[f.replace(/\.csv$/, '')] = count;
    totalCatalogRows += count;
  }
  const uxTopics = listFiles(UX_DIR, '.json').map(f => f.replace(/\.json$/, ''));

  const out = { total_catalog_rows: totalCatalogRows, ux_knowledge_topics: uxTopics.length, catalog, stacks, platforms };
  if (asJson) return console.log(JSON.stringify(out, null, 2));

  console.log(`ErgoDesign Offline Knowledge Base`);
  console.log(`- Curated Design Catalog: ${totalCatalogRows} rows across ${Object.keys(catalog).length} domains, ${Object.keys(stacks).length} stacks, ${Object.keys(platforms).length} platforms`);
  console.log(`- UX Knowledge Bases: ${uxTopics.length} structured JSON topics\n`);
  console.log('Domains:', Object.entries(catalog).map(([k, v]) => `${k.replace('.csv', '')}(${v})`).join(', '));
  console.log('Stacks:', Object.entries(stacks).map(([k, v]) => `${k}(${v})`).join(', '));
  console.log('Platforms:', Object.entries(platforms).map(([k, v]) => `${k}(${v})`).join(', '));
}

function listUxTopics(asJson) {
  const items = listFiles(UX_DIR, '.json').map(f => {
    const topic = f.replace(/\.json$/, '');
    const obj = JSON.parse(fs.readFileSync(path.join(UX_DIR, f), 'utf8'));
    return { topic, name: obj.name || topic, description: obj.description || '' };
  });
  if (asJson) return console.log(JSON.stringify(items, null, 2));
  console.log(`UX Knowledge Bases (${items.length}):\n`);
  for (const it of items) {
    console.log(`  - ${it.topic.padEnd(26)} ${it.name}${it.description ? ` — ${it.description}` : ''}`);
  }
}

function readUxTopic(topic, { compact, json }) {
  const clean = topic.replace(/\.json$/, '');
  const filePath = path.join(UX_DIR, `${clean}.json`);
  if (!fs.existsSync(filePath)) {
    const avail = listFiles(UX_DIR, '.json').map(f => f.replace(/\.json$/, '')).join(', ');
    console.error(`Unknown UX topic "${topic}". Available: ${avail}`);
    process.exit(1);
  }
  const obj = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (json || !compact) {
    console.log(JSON.stringify(obj, null, 2));
    return;
  }
  console.log(`# ${obj.name || clean}`);
  if (obj.description) console.log(`${obj.description}\n`);
  for (const [k, v] of Object.entries(obj)) {
    if (['name', 'description'].includes(k)) continue;
    if (Array.isArray(v)) {
      console.log(`## ${k} (${v.length})`);
      for (const entry of v.slice(0, 15)) {
        if (typeof entry === 'string') console.log(`  - ${entry}`);
        else if (entry && typeof entry === 'object') {
          const label = entry.name || entry.title || entry.pattern || entry.id || Object.values(entry)[0];
          const desc = entry.description || entry.summary || '';
          console.log(`  - ${label}${desc ? `: ${String(desc).slice(0, 160)}` : ''}`);
        }
      }
    } else if (v && typeof v === 'object') {
      console.log(`## ${k}`);
      console.log(`  Keys: ${Object.keys(v).join(', ')}`);
    }
  }
}

function formatCatalogResult(res, idx) {
  const { document, score } = res;
  const lines = [`[${idx + 1}] (${document.source} | score ${score})`];
  for (const [k, v] of Object.entries(document.data)) {
    if (!v || k === 'No' || k === 'STT') continue;
    const trimmed = v.length > 260 ? `${v.slice(0, 260)}…` : v;
    lines.push(`    ${k}: ${trimmed}`);
  }
  return lines.join('\n');
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) return printHelp();
  if (opts.stats) return showStats(opts.json);
  if (opts.uxList) return listUxTopics(opts.json);
  if (opts.uxRead) return readUxTopic(opts.uxRead, { compact: opts.compact, json: opts.json });

  if (!opts.query) {
    printHelp();
    process.exit(1);
  }

  // UX Knowledge Base BM25 search
  if (opts.uxSearch) {
    const docs = [];
    for (const f of listFiles(UX_DIR, '.json')) {
      const topic = f.replace(/\.json$/, '');
      const obj = JSON.parse(fs.readFileSync(path.join(UX_DIR, f), 'utf8'));
      docs.push(...flattenJsonToDocs(topic, obj));
    }
    const index = new BM25(docs);
    const hits = index.search(opts.query, { limit: opts.limit, expand: true });
    if (opts.json) {
      return console.log(
        JSON.stringify(
          hits.map(h => ({
            score: h.score,
            topic: h.document.topic,
            section: h.document.section,
            data: h.document.data,
          })),
          null,
          2
        )
      );
    }
    if (!hits.length) {
      console.log(`No UX knowledge matches for "${opts.query}". Run --ux-list to see all topics.`);
      return;
    }
    console.log(`UX Knowledge results for "${opts.query}" (${hits.length} shown):\n`);
    hits.forEach((h, i) => {
      console.log(`[${i + 1}] ${h.document.topic} :: ${h.document.section} (score ${h.score})`);
      const preview = JSON.stringify(h.document.data, null, 2);
      console.log(preview.length > 900 ? `${preview.slice(0, 900)}\n  ... (run --ux-read ${h.document.topic} for full entry)` : preview);
      console.log('');
    });
    return;
  }

  // Catalog CSV search (domain / stack / platform / unified)
  const docs = [];
  if (opts.stack) {
    const stackFile = path.join(CATALOG_DIR, 'stacks', `${opts.stack}.csv`);
    if (!fs.existsSync(stackFile)) {
      const avail = listFiles(path.join(CATALOG_DIR, 'stacks'), '.csv').map(f => f.replace('.csv', '')).join(', ');
      console.error(`Unknown stack "${opts.stack}". Available: ${avail}`);
      process.exit(1);
    }
    docs.push(...loadCsvDocs(stackFile, `stack:${opts.stack}`));
  } else if (opts.platform) {
    const platFile = path.join(CATALOG_DIR, 'platforms', `${opts.platform}.csv`);
    if (!fs.existsSync(platFile)) {
      const avail = listFiles(path.join(CATALOG_DIR, 'platforms'), '.csv').map(f => f.replace('.csv', '')).join(', ');
      console.error(`Unknown platform "${opts.platform}". Available: ${avail}`);
      process.exit(1);
    }
    docs.push(...loadCsvDocs(platFile, `platform:${opts.platform}`));
  } else if (opts.domain && opts.domain !== 'all') {
    const mapped = DOMAIN_FILES[opts.domain];
    if (!mapped) {
      console.error(`Unknown domain "${opts.domain}". Available: all, ${[...new Set(Object.keys(DOMAIN_FILES))].join(', ')}`);
      process.exit(1);
    }
    docs.push(...loadCsvDocs(path.join(CATALOG_DIR, mapped), opts.domain));
  } else {
    for (const f of listFiles(CATALOG_DIR, '.csv')) {
      docs.push(...loadCsvDocs(path.join(CATALOG_DIR, f), f.replace('.csv', '')));
    }
    for (const f of listFiles(path.join(CATALOG_DIR, 'stacks'), '.csv')) {
      docs.push(...loadCsvDocs(path.join(CATALOG_DIR, 'stacks', f), `stack:${f.replace('.csv', '')}`));
    }
    for (const f of listFiles(path.join(CATALOG_DIR, 'platforms'), '.csv')) {
      docs.push(...loadCsvDocs(path.join(CATALOG_DIR, 'platforms', f), `platform:${f.replace('.csv', '')}`));
    }
  }

  const index = new BM25(docs);
  const hits = index.search(opts.query, { limit: opts.limit, expand: true });
  if (opts.json) {
    return console.log(
      JSON.stringify(
        hits.map(h => ({ score: h.score, source: h.document.source, data: h.document.data })),
        null,
        2
      )
    );
  }
  if (!hits.length) {
    console.log(`No catalog matches for "${opts.query}".`);
    return;
  }
  console.log(`Catalog results for "${opts.query}" (${hits.length} of ${docs.length} docs):\n`);
  hits.forEach((h, i) => console.log(formatCatalogResult(h, i) + '\n'));
}

main();
