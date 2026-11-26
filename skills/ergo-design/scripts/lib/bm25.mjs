// Zero-dependency BM25 ranking engine + domain query expansion.
// Adapted from redf0x1/ui-ux-pro-mcp (MIT License).

export const DOMAIN_EXPANSIONS = {
  crypto: 'dashboard numbers metrics chart dark mode',
  fintech: 'pricing table trust security calculator data',
  modern: 'clean minimal bento gradient',
  ecommerce: 'gallery image search filter pricing plans reviews hero cart',
  healthcare: 'dashboard metrics table trust profile form clean medical',
  education: 'dashboard profile search gallery clean learning course',
  realestate: 'map location gallery image search filter property listing',
  travel: 'map location gallery image search filter reviews destination booking',
  saas: 'dashboard chart metrics pricing plans table modern analytics dark mode navigation accessibility',
  gaming: 'dark mode social profile feed gallery modern stream immersive',
  social: 'feed profile social gallery search modern community chat',
  news: 'feed search bento clean modern image article trending',
  portfolio: 'gallery image profile clean modern bento showcase creative',
  landing: 'hero cta testimonials pricing features section navigation header footer accessibility',
  dashboard: 'analytics chart metrics kpi dark mode theme panel sidebar navigation utility',
  admin: 'dashboard panel analytics metrics sidebar table',
  security: 'authentication password validation privacy alerts trust shield',
  analytics: 'dashboard chart metrics table data visualization report',
  onboarding: 'form profile clean modern step guide welcome',
  ios: 'hig human interface guidelines iphone ipad sf symbols cupertino swiftui mobile native',
  iphone: 'ios mobile hig human interface guidelines apple native cupertino sf symbols',
  cupertino: 'ios apple hig human interface guidelines sf symbols flutter react-native',
  android: 'material design m3 material you jetpack compose kotlin ui dynamic color tonal elevation',
  material: 'android material design m3 material you dynamic color tonal elevation',
  'material 3': 'android material design m3 material you jetpack compose dynamic color',
  m3: 'android material 3 material design material you dynamic color',
  'jetpack compose': 'android material m3 kotlin ui compose google design native',
  compose: 'android jetpack compose kotlin ui material m3 native',
  flutter: 'dart widget material cupertino mobile cross-platform',
  swiftui: 'ios apple hig swift native mobile',
};

export function expandQuery(query) {
  const lower = query.toLowerCase();
  const extra = [];
  const keys = Object.keys(DOMAIN_EXPANSIONS).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (key.includes(' ') ? lower.includes(key) : new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
      extra.push(DOMAIN_EXPANSIONS[key]);
    }
  }
  return extra.length ? `${query} ${extra.join(' ')}` : query;
}

export function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_-]+/gu, ' ')
    .split(/\s+/)
    .flatMap(tok => (tok.includes('-') ? [tok, ...tok.split('-')] : [tok]))
    .filter(tok => tok.length > 1);
}

export class BM25 {
  constructor(documents, { k1 = 1.5, b = 0.75 } = {}) {
    this.k1 = k1;
    this.b = b;
    this.documents = documents;
    this.tokenized = documents.map(d => tokenize(d.content));
    this.docFreq = new Map();
    let totalLen = 0;

    for (const tokens of this.tokenized) {
      totalLen += tokens.length;
      for (const term of new Set(tokens)) {
        this.docFreq.set(term, (this.docFreq.get(term) || 0) + 1);
      }
    }
    this.avgLen = this.tokenized.length ? Math.max(1, totalLen / this.tokenized.length) : 1;
  }

  idf(term) {
    const n = this.documents.length;
    const df = this.docFreq.get(term) || 0;
    return Math.log((n - df + 0.5) / (df + 0.5) + 1);
  }

  search(query, { limit = 5, expand = true } = {}) {
    const rawTokens = tokenize(query);
    const expandedTokens = expand ? tokenize(expandQuery(query)) : rawTokens;
    const originalSet = new Set(rawTokens);

    // Weight original query terms higher than expanded synonyms so exact intent stays on top
    const weightedTerms = new Map();
    for (const t of expandedTokens) {
      const w = originalSet.has(t) ? 1.0 : 0.35;
      weightedTerms.set(t, Math.max(weightedTerms.get(t) || 0, w));
    }

    const scored = [];
    for (let i = 0; i < this.documents.length; i++) {
      const docTokens = this.tokenized[i];
      if (!docTokens.length) continue;
      const tfMap = new Map();
      for (const tok of docTokens) tfMap.set(tok, (tfMap.get(tok) || 0) + 1);

      let score = 0;
      for (const [term, weight] of weightedTerms.entries()) {
        const tf = tfMap.get(term) || 0;
        if (tf === 0) continue;
        const idf = this.idf(term);
        const denom = tf + this.k1 * (1 - this.b + this.b * (docTokens.length / this.avgLen));
        score += weight * idf * ((tf * (this.k1 + 1)) / denom);
      }
      if (score > 0) {
        scored.push({ document: this.documents[i], score: Number(score.toFixed(4)) });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit);
  }
}
