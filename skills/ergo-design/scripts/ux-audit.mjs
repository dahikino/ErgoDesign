#!/usr/bin/env node
// ErgoDesign Pass 2 & Pass 3 Static Ergonomics, Project Inspector & UX Metrics CLI
// Zero dependencies. Scans HTML, JSX/TSX, CSS/SCSS, Vue, Svelte, Jetpack Compose (.kt), Flutter (.dart), SwiftUI (.swift).

import fs from 'node:fs';
import path from 'node:path';

const CODE_EXTS = new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.css', '.scss', '.kt', '.dart', '.swift']);
const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nuxt', 'target', '.ergo-qa', 'vendor', 'Pods', '.gradle']);

function printHelp() {
  console.log(`ErgoDesign Static Ergonomics Auditor & Project Inspector

Usage:
  node ux-audit.mjs --inspect <dir> [--json]
  node ux-audit.mjs <file-or-dir> [--design DESIGN.md] [--json] [--strict]
  node ux-audit.mjs --metrics [--sus "5,2,4,2,5,1,4,2,5,2"] [--nps "9,10,7,8"] [--tasks "1,1,0,1"] [--json]`);
}

function walkFiles(target) {
  const stat = fs.statSync(target);
  if (stat.isFile()) return [target];
  const files = [];
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (CODE_EXTS.has(path.extname(entry.name).toLowerCase())) files.push(full);
    }
  };
  walk(target);
  return files.sort();
}

function inspectProject(rootDir, asJson) {
  const dir = path.resolve(rootDir);
  const exists = rel => fs.existsSync(path.join(dir, rel));
  const readJson = rel => {
    try {
      return JSON.parse(fs.readFileSync(path.join(dir, rel), 'utf8'));
    } catch {
      return null;
    }
  };

  const pkg = readJson('package.json');
  const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
  const stacks = [];
  if (deps.next) stacks.push('nextjs');
  if (deps.react) stacks.push('react');
  if (deps['react-native'] || deps.expo) stacks.push('react-native');
  if (deps.vue) stacks.push('vue');
  if (deps.nuxt) stacks.push('nuxtjs');
  if (deps.svelte) stacks.push('svelte');
  if (deps.tailwindcss || exists('tailwind.config.js') || exists('tailwind.config.ts')) stacks.push('html-tailwind');
  if (exists('pubspec.yaml')) stacks.push('flutter');
  if (exists('build.gradle.kts') || exists('app/build.gradle.kts') || exists('build.gradle')) stacks.push('jetpack-compose');
  if (exists('Package.swift') || fs.readdirSync(dir).some(f => f.endsWith('.xcodeproj'))) stacks.push('swiftui');

  let shadcn = null;
  if (exists('components.json')) {
    const cfg = readJson('components.json');
    let primitiveBase = 'unknown';
    if (deps['radix-ui'] || Object.keys(deps).some(d => d.startsWith('@radix-ui/'))) primitiveBase = 'radix';
    else if (deps['@base-ui/react'] || deps['@base-ui-components/react']) primitiveBase = 'base-ui';
    else if (deps['react-aria-components']) primitiveBase = 'react-aria';
    shadcn = {
      style: cfg?.style || null,
      tailwind_css: cfg?.tailwind?.css || null,
      aliases_ui: cfg?.aliases?.ui || null,
      icon_library: cfg?.iconLibrary || null,
      primitive_base: primitiveBase,
    };
    if (!stacks.includes('shadcn')) stacks.push('shadcn');
  }

  const designMdPath = exists('DESIGN.md') ? path.join(dir, 'DESIGN.md') : null;
  const info = {
    directory: dir,
    detected_stacks: stacks,
    design_md: designMdPath,
    shadcn,
    chart_libraries: Object.keys(deps).filter(d => /recharts|chart\.js|echarts|d3|visx|apexcharts|nivo|victory/i.test(d)),
    icon_libraries: Object.keys(deps).filter(d => /lucide|heroicons|phosphor|tabler|radix-ui\/react-icons/i.test(d)),
    motion_libraries: Object.keys(deps).filter(d => /framer-motion|^motion$|gsap|lottie/i.test(d)),
  };

  if (asJson) return console.log(JSON.stringify(info, null, 2));
  console.log(`Project Inspection: ${dir}`);
  console.log(`  Stacks:   ${info.detected_stacks.join(', ') || 'none detected (native HTML/CSS)'}`);
  console.log(`  DESIGN.md:${info.design_md ? ` found (${info.design_md})` : ' not found (run Pass 1 first)'}`);
  if (shadcn) console.log(`  shadcn:   base=${shadcn.primitive_base}, style=${shadcn.style}, ui=${shadcn.aliases_ui}`);
  if (info.chart_libraries.length) console.log(`  Charts:   ${info.chart_libraries.join(', ')}`);
  if (info.icon_libraries.length) console.log(`  Icons:    ${info.icon_libraries.join(', ')}`);
  if (info.motion_libraries.length) console.log(`  Motion:   ${info.motion_libraries.join(', ')}`);
}

function loadDesignHexSet(designPath) {
  if (!designPath || !fs.existsSync(designPath)) return null;
  const raw = fs.readFileSync(designPath, 'utf8');
  const hexes = new Set([...raw.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map(m => m[0].toLowerCase()));
  return hexes;
}

function lineOf(content, index) {
  return content.slice(0, index).split('\n').length;
}

function auditFile(filePath, designHexes) {
  const ext = path.extname(filePath).toLowerCase();
  const content = fs.readFileSync(filePath, 'utf8');
  const issues = [];
  const add = (severity, rule, message, line = null) => issues.push({ file: filePath, line, severity, rule, message });

  const isWebMarkup = ['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte'].includes(ext);
  const isCss = ['.css', '.scss'].includes(ext) || isWebMarkup;

  // 1. Web Markup Accessibility & Ergonomics
  if (isWebMarkup) {
    if (ext === '.html' || ext === '.htm') {
      if (/<html\b/i.test(content) && !/<html\b[^>]*\blang=/i.test(content)) {
        add('error', 'a11y-html-lang', 'Missing lang attribute on <html> element (WCAG 3.1.1).', 1);
      }
      if (/<meta[^>]*name=["']viewport["'][^>]*(user-scalable\s*=\s*["']?no|maximum-scale\s*=\s*["']?1(\.0)?\b)/i.test(content)) {
        add('error', 'a11y-zoom-blocked', 'Viewport meta blocks pinch-to-zoom (remove user-scalable=no / maximum-scale=1).');
      }
    }

    // Images without alt
    for (const m of content.matchAll(/<img\b([^>]*)>/gi)) {
      if (!/\balt\s*=/i.test(m[1])) {
        add('error', 'a11y-img-alt', '<img> is missing an alt attribute (use alt="" for decorative images).', lineOf(content, m.index));
      }
    }

    // Clickable div/span anti-pattern
    for (const m of content.matchAll(/<(div|span)\b([^>]*\b(?:onClick|@click|on:click)\s*=[^>]*)>/gi)) {
      if (!/\brole\s*=\s*["'](?:button|link|tab|menuitem|option|row)["']/i.test(m[2])) {
        add('error', 'a11y-clickable-nonbutton', `Clickable <${m[1]}> without button semantics; use native <button> instead.`, lineOf(content, m.index));
      }
    }

    // Heading hierarchy skips
    const headingLevels = [...content.matchAll(/<h([1-6])\b/gi)].map(m => ({ level: Number(m[1]), line: lineOf(content, m.index) }));
    for (let i = 1; i < headingLevels.length; i++) {
      if (headingLevels[i].level > headingLevels[i - 1].level + 1) {
        add('warning', 'a11y-heading-skip', `Heading skips from <h${headingLevels[i - 1].level}> to <h${headingLevels[i].level}>.`, headingLevels[i].line);
      }
    }

    // Icon-only buttons without aria-label
    for (const m of content.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
      const attrs = m[1];
      const innerText = m[2].replace(/<[^>]+>/g, '').trim();
      if (!innerText && !/\b(?:aria-label|aria-labelledby|title)\s*=/i.test(attrs)) {
        add('error', 'a11y-unlabeled-button', 'Icon-only <button> has no accessible name (add aria-label).', lineOf(content, m.index));
      }
    }

    // Inputs with placeholder-only (missing label/aria-label) or disabled paste
    for (const m of content.matchAll(/<input\b([^>]*)>/gi)) {
      const attrs = m[1];
      if (/\btype\s*=\s*["'](?:hidden|submit|button|reset)["']/i.test(attrs)) continue;
      if (/\bonPaste\s*=\s*\{[^}]*preventDefault/i.test(attrs) || /\bonpaste\s*=\s*["'][^"']*return false/i.test(attrs)) {
        add('error', 'a11y-paste-blocked', 'Input blocks paste (violates WCAG 3.3.8 Accessible Authentication).', lineOf(content, m.index));
      }
      if (!/\b(?:id|aria-label|aria-labelledby)\s*=/i.test(attrs)) {
        add('warning', 'a11y-input-label', '<input> lacks id (for <label htmlFor/for>) or aria-label.', lineOf(content, m.index));
      }
    }

    // Tables without tabular-nums hint
    if (/<table\b/i.test(content) && !/tabular-nums|font-variant-numeric/i.test(content)) {
      add('warning', 'ergo-tabular-nums', 'Table detected without tabular-nums; add font-variant-numeric: tabular-nums on numeric columns.');
    }

    // Ethical / dark pattern copy scan
    if (/no thanks,\s*i\s*(?:don'?t|hate|prefer paying|like missing)/i.test(content)) {
      add('warning', 'ethics-confirmshaming', 'Potential confirmshaming copy detected; use neutral decline copy ("No thanks" / "Not now").');
    }
    if (/<input\b[^>]*type=["']checkbox["'][^>]*\bchecked\b[^>]*(?:newsletter|marketing|promo|partner|third[- ]party)/i.test(content)) {
      add('warning', 'ethics-prechecked-consent', 'Pre-checked marketing/sharing consent box detected; default consent checkboxes to unchecked.');
    }
  }

  // 2. CSS / Motion / Token Discipline
  if (isCss) {
    for (const m of content.matchAll(/outline\s*:\s*(?:none|0)\b/gi)) {
      if (!/:focus-visible\b/i.test(content)) {
        add('error', 'a11y-focus-removed', 'outline: none detected without a :focus-visible replacement ring.', lineOf(content, m.index));
      }
    }
    for (const m of content.matchAll(/transition\s*:\s*all\b/gi)) {
      add('warning', 'motion-transition-all', 'Avoid "transition: all"; animate only transform and opacity.', lineOf(content, m.index));
    }
    if (/(?:@keyframes|transition\s*:|animation\s*:)/i.test(content) && !/prefers-reduced-motion/i.test(content)) {
      add('warning', 'motion-reduced-missing', 'CSS defines animations/transitions without a @media (prefers-reduced-motion: reduce) guard.');
    }
    for (const m of content.matchAll(/input[^{]*\{[^}]*font-size\s*:\s*(\d+(?:\.\d+)?)px/gi)) {
      if (parseFloat(m[1]) < 16) {
        add('warning', 'mobile-ios-input-zoom', `Input font-size ${m[1]}px < 16px triggers unwanted iOS Safari auto-zoom.`, lineOf(content, m.index));
      }
    }
    // Check raw hex drift against DESIGN.md if provided
    if (designHexes) {
      const hexMatches = [...content.matchAll(/#[0-9a-fA-F]{6}\b/g)];
      const unregistered = [...new Set(hexMatches.map(m => m[0].toLowerCase()).filter(h => !designHexes.has(h)))];
      if (unregistered.length > 0) {
        add('warning', 'token-color-drift', `${unregistered.length} hardcoded hex color(s) not in DESIGN.md: ${unregistered.slice(0, 6).join(', ')}`);
      }
    }
  }

  // 3. Jetpack Compose (Android .kt)
  if (ext === '.kt') {
    for (const m of content.matchAll(/\.clickable\b[^\n]*\.size\(\s*(\d+)\.dp\s*\)|\.size\(\s*(\d+)\.dp\s*\)[^\n]*\.clickable\b/g)) {
      const dp = parseInt(m[1] || m[2], 10);
      if (dp < 48) {
        add('error', 'android-touch-target', `Clickable composable size ${dp}.dp is below Android 48.dp minimum touch target.`, lineOf(content, m.index));
      }
    }
    for (const m of content.matchAll(/Icon\s*\(([^)]*)\)/g)) {
      if (!/contentDescription\s*=/.test(m[1])) {
        add('warning', 'android-content-description', 'Compose Icon() without explicit contentDescription (use meaningful string or null for decorative icons).', lineOf(content, m.index));
      }
    }
    if (/\bColor\(0xFF[0-9A-Fa-f]{6}\)/.test(content)) {
      add('warning', 'android-hardcoded-color', 'Hardcoded Color(0xFF...) found; prefer MaterialTheme.colorScheme semantic tokens.');
    }
  }

  // 4. Flutter (.dart)
  if (ext === '.dart') {
    for (const m of content.matchAll(/(?:IconButton|InkWell|GestureDetector)[\s\S]{0,160}?(?:width|height)\s*:\s*(\d+(?:\.\d+)?)/g)) {
      if (parseFloat(m[1]) < 48) {
        add('warning', 'flutter-touch-target', `Interactive widget dimension ${m[1]} < 48 logical px (kMinInteractiveDimension).`, lineOf(content, m.index));
      }
    }
    if (/GestureDetector\s*\(/.test(content) && !/Semantics\s*\(/.test(content)) {
      add('warning', 'flutter-semantics', 'GestureDetector used without Semantics wrapper; consider InkWell/TextButton or explicit Semantics.');
    }
    if (/\bColor\(0xFF[0-9A-Fa-f]{6}\)/.test(content)) {
      add('warning', 'flutter-hardcoded-color', 'Hardcoded Color(0xFF...) found; prefer Theme.of(context).colorScheme tokens.');
    }
  }

  // 5. SwiftUI (.swift)
  if (ext === '.swift') {
    for (const m of content.matchAll(/\.frame\([^)]*(?:width|height)\s*:\s*(\d+(?:\.\d+)?)/g)) {
      const val = parseFloat(m[1]);
      if (val > 0 && val < 44 && /\.onTapGesture|Button\b/.test(content.slice(Math.max(0, m.index - 180), m.index + 120))) {
        add('warning', 'ios-touch-target', `Interactive frame ${val}pt < iOS HIG 44pt minimum touch target.`, lineOf(content, m.index));
      }
    }
    if (/Image\s*\(\s*systemName:/.test(content) && !/\.accessibilityLabel\b/.test(content)) {
      add('warning', 'ios-accessibility-label', 'SF Symbol Image(systemName:) found without .accessibilityLabel().');
    }
  }

  return issues;
}

function calcMetrics(flags) {
  const result = {};
  if (flags.sus) {
    const vals = flags.sus.split(',').map(Number);
    if (vals.length !== 10 || vals.some(n => Number.isNaN(n) || n < 1 || n > 5)) {
      console.error('--sus requires 10 comma-separated integers from 1 to 5.');
      process.exit(1);
    }
    let sum = 0;
    vals.forEach((v, i) => {
      sum += i % 2 === 0 ? v - 1 : 5 - v;
    });
    const score = Number((sum * 2.5).toFixed(1));
    const grade = score >= 85 ? 'Excellent (A)' : score >= 72 ? 'Good (B)' : score >= 68 ? 'Above Average (C)' : score >= 51 ? 'OK / Needs Work (D)' : 'Poor (F)';
    result.sus = { score, benchmark: 68, grade };
  }
  if (flags.nps) {
    const vals = flags.nps.split(',').map(Number).filter(n => !Number.isNaN(n));
    const promoters = vals.filter(v => v >= 9).length;
    const detractors = vals.filter(v => v <= 6).length;
    const score = Math.round(((promoters - detractors) / vals.length) * 100);
    result.nps = { score, responses: vals.length, promoters, passives: vals.length - promoters - detractors, detractors };
  }
  if (flags.tasks) {
    const vals = flags.tasks.split(',').map(s => ['1', 'true', 'pass', 'yes'].includes(s.trim().toLowerCase()));
    const passed = vals.filter(Boolean).length;
    const rate = Number(((passed / vals.length) * 100).toFixed(1));
    result.task_success = { rate_percent: rate, passed, total: vals.length, benchmark_percent: 78 };
  }
  console.log(JSON.stringify(result, null, 2));
}

function main() {
  const argv = process.argv.slice(2);
  if (!argv.length || argv.includes('-h') || argv.includes('--help')) return printHelp();

  const flags = {};
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      if (['json', 'strict', 'metrics'].includes(k)) flags[k] = true;
      else flags[k] = argv[++i];
    } else {
      pos.push(a);
    }
  }

  if (flags.inspect) return inspectProject(flags.inspect, flags.json);
  if (flags.metrics) return calcMetrics(flags);

  const target = pos[0];
  if (!target || !fs.existsSync(target)) {
    console.error(`Target path not found: ${target || '(missing)'}`);
    process.exit(1);
  }

  const designHexes = loadDesignHexSet(flags.design);
  const files = walkFiles(target);
  const allIssues = files.flatMap(f => auditFile(f, designHexes));
  const errors = allIssues.filter(i => i.severity === 'error');
  const warnings = allIssues.filter(i => i.severity === 'warning');

  const report = {
    target,
    files_scanned: files.length,
    error_count: errors.length,
    warning_count: warnings.length,
    errors,
    warnings,
  };

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`ErgoDesign Static Audit: ${target} (${files.length} files scanned)`);
    console.log(`  Errors: ${errors.length} | Warnings: ${warnings.length}`);
    for (const i of allIssues) {
      const loc = i.line ? `${i.file}:${i.line}` : i.file;
      console.log(`  [${i.severity.toUpperCase()}] (${i.rule}) ${loc} — ${i.message}`);
    }
  }
  if (errors.length > 0 || (flags.strict && warnings.length > 0)) process.exit(1);
}

main();
