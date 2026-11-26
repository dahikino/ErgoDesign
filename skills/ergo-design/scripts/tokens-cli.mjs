#!/usr/bin/env node
// ErgoDesign Pass 1 Token & DESIGN.md Contract CLI (Zero Dependencies)
// Subcommands: contrast, palette, typescale, lint, diff

import fs from 'node:fs';
import {
  parseColor,
  contrastRatio,
  srgbToOklch,
  formatOklch,
  rgbToHex,
  generateAccessiblePalette,
} from './lib/color.mjs';

const CANONICAL_SECTIONS = [
  'Overview',
  'Colors',
  'Typography',
  'Layout',
  'Elevation & Depth',
  'Shapes',
  'Components',
  "Do's and Don'ts",
];

function printHelp() {
  console.log(`ErgoDesign Token & DESIGN.md Contract CLI

Usage:
  node tokens-cli.mjs contrast <fg> <bg> [--level AA|AAA] [--large] [--json]
  node tokens-cli.mjs palette <baseColor> [--css] [--json]
  node tokens-cli.mjs typescale [--base 16] [--ratio 1.2] [--steps 5] [--css] [--json]
  node tokens-cli.mjs lint <DESIGN.md> [--json]
  node tokens-cli.mjs diff <old-DESIGN.md> <new-DESIGN.md> [--json]

Supported color formats: #hex, rgb(), rgba(), hsl(), oklch(L C H), CSS named colors.`);
}

// Lightweight zero-dep YAML frontmatter parser for DESIGN.md contracts
function parseInlineObject(str) {
  const inner = str.trim().slice(1, -1).trim();
  const obj = {};
  if (!inner) return obj;
  for (const part of inner.split(',')) {
    const idx = part.indexOf(':');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = unquote(part.slice(idx + 1).trim());
    obj[k] = v;
  }
  return obj;
}

function unquote(val) {
  const s = val.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s.startsWith('{') && s.endsWith('}')) return parseInlineObject(s);
  return s;
}

function parseDesignMd(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!fmMatch) {
    return { frontmatter: null, body: raw, headings: extractHeadings(raw) };
  }
  const yamlText = fmMatch[1];
  const body = fmMatch[2];
  const root = {};
  const stack = [{ indent: -1, obj: root }];

  for (const rawLine of yamlText.split(/\r?\n/)) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;
    const indent = rawLine.match(/^ */)[0].length;
    const trimmed = rawLine.trim();
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    const rest = trimmed.slice(colonIdx + 1).trim();

    while (stack.length > 1 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }
    const parent = stack[stack.length - 1].obj;

    if (!rest) {
      parent[key] = {};
      stack.push({ indent, obj: parent[key] });
    } else {
      parent[key] = unquote(rest);
    }
  }

  return { frontmatter: root, body, headings: extractHeadings(body) };
}

function extractHeadings(markdown) {
  const headings = [];
  let inFence = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^```/.test(line.trim())) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^(#{1,2})\s+(.+?)\s*$/);
    if (m) headings.push({ level: m[1].length, text: m[2].trim() });
  }
  return headings;
}

function flattenObject(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj || {})) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flattenObject(v, full, out);
    else out[full] = v;
  }
  return out;
}

function getByPath(obj, dotPath) {
  return dotPath.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), obj);
}

function cmdContrast(args, flags) {
  const [fg, bg] = args;
  if (!fg || !bg) {
    console.error('Usage: tokens-cli.mjs contrast <fg> <bg> [--level AA|AAA] [--large]');
    process.exit(1);
  }
  const fgRgb = parseColor(fg);
  const bgRgb = parseColor(bg);
  if (!fgRgb || !bgRgb) {
    console.error(`Invalid color(s): fg="${fg}" bg="${bg}"`);
    process.exit(1);
  }
  const ratio = contrastRatio(fgRgb, bgRgb);
  const level = (flags.level || 'AA').toUpperCase();
  const large = Boolean(flags.large);
  const required = level === 'AAA' ? (large ? 4.5 : 7.0) : large ? 3.0 : 4.5;
  const fgOk = srgbToOklch(fgRgb[0], fgRgb[1], fgRgb[2]);
  const bgOk = srgbToOklch(bgRgb[0], bgRgb[1], bgRgb[2]);

  const result = {
    foreground: { input: fg, hex: rgbToHex(fgRgb[0], fgRgb[1], fgRgb[2]), oklch: formatOklch(fgOk.L, fgOk.C, fgOk.H) },
    background: { input: bg, hex: rgbToHex(bgRgb[0], bgRgb[1], bgRgb[2]), oklch: formatOklch(bgOk.L, bgOk.C, bgOk.H) },
    contrast_ratio: Number(ratio.toFixed(2)),
    formatted: `${ratio.toFixed(2)}:1`,
    wcag: {
      aa_normal_4_5: ratio >= 4.5,
      aa_large_or_ui_3_0: ratio >= 3.0,
      aaa_normal_7_0: ratio >= 7.0,
      aaa_large_4_5: ratio >= 4.5,
    },
    target: { level, large_text: large, required, pass: ratio >= required },
  };

  if (flags.json) return console.log(JSON.stringify(result, null, 2));
  console.log(`Contrast: ${result.formatted} (${result.target.pass ? 'PASS' : 'FAIL'} WCAG ${level}${large ? ' Large' : ''}, needs >= ${required}:1)`);
  console.log(`  FG: ${result.foreground.hex}  ${result.foreground.oklch}`);
  console.log(`  BG: ${result.background.hex}  ${result.background.oklch}`);
  console.log(`  AA Normal (4.5:1): ${result.wcag.aa_normal_4_5 ? 'PASS' : 'FAIL'} | AA Large / UI (3.0:1): ${result.wcag.aa_large_or_ui_3_0 ? 'PASS' : 'FAIL'} | AAA (7.0:1): ${result.wcag.aaa_normal_7_0 ? 'PASS' : 'FAIL'}`);
  if (!result.target.pass) process.exit(1);
}

function cmdPalette(args, flags) {
  const [base] = args;
  if (!base) {
    console.error('Usage: tokens-cli.mjs palette <baseColor> [--css] [--json]');
    process.exit(1);
  }
  const pal = generateAccessiblePalette(base);
  if (flags.css) {
    const l = pal.semantic_tokens.light;
    const d = pal.semantic_tokens.dark;
    const emitBlock = (selector, t, scheme) => [
      `${selector} {`,
      `  color-scheme: ${scheme};`,
      `  --surface-base: ${t['surface-base']};`,
      `  --surface-raised: ${t['surface-raised']};`,
      `  --surface-sunken: ${t['surface-sunken']};`,
      `  --text-primary: ${t['text-primary']};`,
      `  --text-secondary: ${t['text-secondary']};`,
      `  --border-subtle: ${t['border-subtle']};`,
      `  --border-strong: ${t['border-strong']};`,
      `  --accent-bg: ${t['accent-bg']};`,
      `  --accent-fg: ${t['accent-fg']};`,
      `  --focus-ring: ${t['focus-ring']};`,
      ...['success', 'warning', 'danger', 'info'].flatMap(k => [
        `  --${k}-bg: ${t[k].bg};`,
        `  --${k}-fg: ${t[k].fg};`,
        `  --${k}-border: ${t[k].border};`,
      ]),
      `}`,
    ].join('\n');
    console.log(emitBlock(':root', l, 'light') + '\n\n' + emitBlock(':root[data-theme="dark"]', d, 'dark'));
    return;
  }
  console.log(JSON.stringify(pal, null, 2));
}

function cmdTypescale(flags) {
  const base = parseFloat(flags.base || '16');
  const ratio = parseFloat(flags.ratio || '1.2');
  const steps = parseInt(flags.steps || '5', 10);
  const names = { 1.067: 'Minor Second', 1.125: 'Major Second', 1.2: 'Minor Third', 1.25: 'Major Third', 1.333: 'Perfect Fourth' };

  const sizes = {};
  for (let i = -2; i <= steps; i++) {
    const px = base * Math.pow(ratio, i);
    const rem = px / 16;
    const lh = px < 15 ? 1.45 : px < 20 ? 1.55 : px < 28 ? 1.35 : 1.2;
    const key = i === -2 ? 'xs' : i === -1 ? 'sm' : i === 0 ? 'base' : i === 1 ? 'lg' : i === 2 ? 'xl' : `${i - 1}xl`;
    sizes[key] = { px: `${px.toFixed(1)}px`, rem: `${rem.toFixed(3)}rem`, line_height: lh };
  }

  if (flags.css) {
    console.log(':root {');
    for (const [k, v] of Object.entries(sizes)) {
      console.log(`  --text-${k}: ${v.rem}; /* ${v.px}, lh ${v.line_height} */`);
    }
    console.log('  --font-numeric: tabular-nums;');
    console.log('}');
    return;
  }
  console.log(JSON.stringify({ base_px: base, ratio, ratio_name: names[ratio] || 'Custom', sizes }, null, 2));
}

function cmdLint(args, flags) {
  const [filePath] = args;
  if (!filePath || !fs.existsSync(filePath)) {
    console.error(`DESIGN.md file not found: ${filePath || '(missing path)'}`);
    process.exit(1);
  }
  const { frontmatter, headings } = parseDesignMd(filePath);
  const errors = [];
  const warnings = [];
  const contrastChecks = [];

  if (!frontmatter) {
    errors.push({ rule: 'frontmatter-missing', message: 'Missing YAML frontmatter block (--- ... ---).' });
  } else {
    for (const req of ['version', 'name', 'description', 'colors', 'typography', 'spacing', 'rounded', 'components']) {
      if (frontmatter[req] === undefined) {
        errors.push({ rule: 'frontmatter-field', message: `Missing required frontmatter key "${req}".` });
      }
    }

    // Check {token.reference} integrity
    const flat = flattenObject(frontmatter);
    for (const [k, v] of Object.entries(flat)) {
      if (typeof v !== 'string') continue;
      const matches = [...v.matchAll(/\{([a-zA-Z0-9_.-]+)\}/g)];
      for (const m of matches) {
        const ref = m[1];
        if (getByPath(frontmatter, ref) === undefined) {
          errors.push({ rule: 'broken-token-ref', message: `Token "${k}" references missing path "{${ref}}".` });
        }
      }
    }

    // Contrast verification for light & dark themes
    const themes = [];
    if (frontmatter.colors?.light) themes.push(['light', frontmatter.colors.light]);
    if (frontmatter.colors?.dark) themes.push(['dark', frontmatter.colors.dark]);
    if (!themes.length && frontmatter.colors) {
      warnings.push({ rule: 'missing-dual-theme', message: 'colors should define both "light" and "dark" theme maps.' });
      themes.push(['default', frontmatter.colors]);
    } else if (themes.length === 1) {
      warnings.push({ rule: 'missing-dual-theme', message: `Only "${themes[0][0]}" theme defined under colors; add both light and dark.` });
    }

    const checkPair = (theme, label, fgKey, bgKey, minRatio, palette) => {
      const fg = palette[fgKey];
      const bg = palette[bgKey];
      if (!fg || !bg) return;
      const r = contrastRatio(fg, bg);
      if (r === null) {
        errors.push({ rule: 'invalid-color', message: `[${theme}] Could not parse color pair ${fgKey} (${fg}) / ${bgKey} (${bg}).` });
        return;
      }
      const pass = r >= minRatio;
      contrastChecks.push({ theme, pair: label, fg, bg, ratio: Number(r.toFixed(2)), required: minRatio, pass });
      if (!pass) {
        errors.push({
          rule: 'wcag-contrast',
          message: `[${theme}] ${label} (${fg} on ${bg}) is ${r.toFixed(2)}:1; needs >= ${minRatio}:1.`,
        });
      }
    };

    for (const [theme, pal] of themes) {
      const surfaces = ['surface-base', 'surface-raised'].filter(s => pal[s]);
      for (const surf of surfaces) {
        checkPair(theme, `text-primary on ${surf}`, 'text-primary', surf, 4.5, pal);
        checkPair(theme, `text-secondary on ${surf}`, 'text-secondary', surf, 4.5, pal);
        checkPair(theme, `focus-ring on ${surf}`, 'focus-ring', surf, 3.0, pal);
        checkPair(theme, `border-strong on ${surf}`, 'border-strong', surf, 3.0, pal);
      }
      for (const role of ['accent', 'selected', 'success', 'warning', 'danger', 'info']) {
        checkPair(theme, `${role}-fg on ${role}-bg`, `${role}-fg`, `${role}-bg`, 4.5, pal);
        if (pal['surface-base']) {
          checkPair(theme, `${role}-border on surface-base`, `${role}-border`, 'surface-base', 3.0, pal);
        }
      }
    }
  }

  // Canonical Google-spec section order check
  const h1Texts = headings.filter(h => h.level === 1).map(h => h.text);
  let lastIdx = -1;
  for (const sec of CANONICAL_SECTIONS) {
    const idx = h1Texts.findIndex(t => t.toLowerCase() === sec.toLowerCase());
    if (idx === -1) {
      errors.push({ rule: 'canonical-section-missing', message: `Missing required top-level section "# ${sec}".` });
    } else if (idx < lastIdx) {
      errors.push({ rule: 'canonical-section-order', message: `Section "# ${sec}" is out of canonical order.` });
    } else {
      lastIdx = idx;
    }
  }

  const report = {
    file: filePath,
    valid: errors.length === 0,
    error_count: errors.length,
    warning_count: warnings.length,
    contrast_checks_passed: contrastChecks.filter(c => c.pass).length,
    contrast_checks_total: contrastChecks.length,
    errors,
    warnings,
    contrast_checks: contrastChecks,
  };

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`DESIGN.md Lint: ${filePath} -> ${report.valid ? 'PASS' : 'FAIL'}`);
    console.log(`  Contrast pairs passed: ${report.contrast_checks_passed}/${report.contrast_checks_total}`);
    if (errors.length) {
      console.log('\nErrors:');
      errors.forEach(e => console.log(`  [ERROR] (${e.rule}) ${e.message}`));
    }
    if (warnings.length) {
      console.log('\nWarnings:');
      warnings.forEach(w => console.log(`  [WARN]  (${w.rule}) ${w.message}`));
    }
  }
  if (!report.valid) process.exit(1);
}

function cmdDiff(args, flags) {
  const [oldPath, newPath] = args;
  if (!oldPath || !newPath || !fs.existsSync(oldPath) || !fs.existsSync(newPath)) {
    console.error('Usage: tokens-cli.mjs diff <old-DESIGN.md> <new-DESIGN.md>');
    process.exit(1);
  }
  const oldFlat = flattenObject(parseDesignMd(oldPath).frontmatter || {});
  const newFlat = flattenObject(parseDesignMd(newPath).frontmatter || {});

  const added = {};
  const removed = {};
  const modified = {};

  for (const [k, v] of Object.entries(newFlat)) {
    if (!(k in oldFlat)) added[k] = v;
    else if (String(oldFlat[k]) !== String(v)) modified[k] = { from: oldFlat[k], to: v };
  }
  for (const [k, v] of Object.entries(oldFlat)) {
    if (!(k in newFlat)) removed[k] = v;
  }

  const result = {
    old_file: oldPath,
    new_file: newPath,
    summary: {
      added: Object.keys(added).length,
      removed: Object.keys(removed).length,
      modified: Object.keys(modified).length,
    },
    added,
    removed,
    modified,
  };

  if (flags.json) return console.log(JSON.stringify(result, null, 2));
  console.log(`Diff: ${oldPath} -> ${newPath}`);
  console.log(`  +${result.summary.added} added, -${result.summary.removed} removed, ~${result.summary.modified} modified`);
  for (const [k, v] of Object.entries(added)) console.log(`  + ${k}: ${v}`);
  for (const [k, v] of Object.entries(removed)) console.log(`  - ${k}: ${v}`);
  for (const [k, v] of Object.entries(modified)) console.log(`  ~ ${k}: ${v.from} -> ${v.to}`);
}

function main() {
  const argv = process.argv.slice(2);
  if (!argv.length || argv.includes('-h') || argv.includes('--help')) return printHelp();
  const cmd = argv[0];
  const flags = {};
  const pos = [];
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      if (['json', 'css', 'large'].includes(key)) flags[key] = true;
      else flags[key] = argv[++i];
    } else {
      pos.push(a);
    }
  }

  if (cmd === 'contrast') cmdContrast(pos, flags);
  else if (cmd === 'palette') cmdPalette(pos, flags);
  else if (cmd === 'typescale') cmdTypescale(flags);
  else if (cmd === 'lint') cmdLint(pos, flags);
  else if (cmd === 'diff') cmdDiff(pos, flags);
  else {
    console.error(`Unknown subcommand "${cmd}".`);
    printHelp();
    process.exit(1);
  }
}

main();
