#!/usr/bin/env node
// ErgoDesign Pass 3 Real-Browser Visual QA & Ergonomics Auditor (Zero Dependencies)
// Uses local Chrome/Chromium via native CDP to capture multi-viewport screenshots
// and audit computed contrast, overflow, WCAG 2.5.8 target sizes, WCAG 2.4.11 focus obscuration,
// iOS input zoom, reduced-motion compliance, and runtime errors.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Browser } from './lib/cdp.mjs';

function printHelp() {
  console.log(`ErgoDesign Real-Browser Visual QA (Zero-Dependency Chromium CDP)

Usage:
  node visual-qa.mjs <url-or-html-file> [options]

Options:
  --out <dir>              Output directory for screenshots & qa-report.json (default: .ergo-qa)
  --dark                   Also audit and screenshot prefers-color-scheme: dark
  --reduced-motion         Also check prefers-reduced-motion: reduce (verifies no hidden text)
  --viewports <list>       Comma-separated WxH list (default: 1440x900,768x1024,375x812)
  --settle <ms>            Wait time after load before capture (default: 600)
  --no-fail                Always exit 0 even when blocking errors are found
  --json                   Print JSON report to stdout`);
}

function parseArgs(argv) {
  const opts = {
    target: null,
    outDir: '.ergo-qa',
    dark: false,
    reducedMotion: false,
    viewports: [
      { label: 'desktop-1440', width: 1440, height: 900 },
      { label: 'tablet-768', width: 768, height: 1024 },
      { label: 'mobile-375', width: 375, height: 812 },
    ],
    settleMs: 600,
    noFail: false,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--dark') opts.dark = true;
    else if (a === '--reduced-motion') opts.reducedMotion = true;
    else if (a === '--no-fail') opts.noFail = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--out') opts.outDir = argv[++i];
    else if (a === '--settle') opts.settleMs = parseInt(argv[++i], 10) || 600;
    else if (a === '--viewports') {
      opts.viewports = argv[++i].split(',').map(spec => {
        const [w, h] = spec.toLowerCase().split('x').map(Number);
        const prefix = w >= 1200 ? 'desktop' : w >= 600 ? 'tablet' : 'mobile';
        return { label: `${prefix}-${w}`, width: w, height: h || 900 };
      });
    } else if (!a.startsWith('-')) {
      opts.target = a;
    }
  }
  return opts;
}

// Executed inside the rendered page via CDP Runtime.evaluate
function runInPageAudit(config) {
  const errors = [];
  const warnings = [];
  const mobile = config.width < 600;
  const minTarget = mobile ? 44 : 24;

  const parseRgba = str => {
    if (!str) return null;
    const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)/i);
    if (!m) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
  };

  const composite = (fg, bg) => {
    const a = fg[3];
    if (a >= 1) return [fg[0], fg[1], fg[2], 1];
    return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1];
  };

  const relLum = ([r, g, b]) => {
    const f = c => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };

  const contrast = (fg, bg) => {
    const c = composite(fg, bg);
    const l1 = relLum(c);
    const l2 = relLum(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  const effectiveBg = el => {
    const chain = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const bg = parseRgba(getComputedStyle(cur).backgroundColor);
      if (bg && bg[3] > 0) chain.unshift(bg);
      cur = cur.parentElement;
    }
    let acc = config.colorScheme === 'dark' ? [15, 23, 42, 1] : [255, 255, 255, 1];
    for (const layer of chain) acc = composite(layer, acc);
    return acc;
  };

  const isVisible = el => {
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  const describeEl = el => {
    const tag = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : '';
    const cls = typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}` : '';
    const txt = (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return `${tag}${id}${cls}${txt ? ` ("${txt}")` : ''}`;
  };

  // 1. Horizontal overflow
  const docOverflow = document.documentElement.scrollWidth - window.innerWidth;
  if (docOverflow > 1) {
    errors.push({
      rule: 'document-overflow',
      message: `Page overflows horizontally by ${Math.round(docOverflow)}px at ${config.width}px viewport.`,
    });
  }

  // 2. Viewport zoom blocking
  const vpMeta = document.querySelector('meta[name="viewport"]');
  if (vpMeta && /user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b/i.test(vpMeta.content || '')) {
    errors.push({ rule: 'zoom-blocked', message: `Viewport meta blocks zoom: "${vpMeta.content}"` });
  }

  // 3. Dark mode color-scheme check
  if (config.colorScheme === 'dark') {
    const cs = getComputedStyle(document.documentElement).colorScheme || '';
    if (!cs.includes('dark')) {
      warnings.push({ rule: 'dark-color-scheme', message: 'Root element does not set color-scheme including "dark".' });
    }
  }

  // 4. Broken images
  for (const img of document.querySelectorAll('img')) {
    if (!isVisible(img)) continue;
    if (!img.complete || img.naturalWidth === 0) {
      errors.push({ rule: 'broken-image', message: `Broken image: ${img.getAttribute('src') || describeEl(img)}` });
    }
  }

  // 5. Interactive controls: WCAG 2.5.8 Target Size & Accessible Name & Focus Obscuration
  const stickyBars = [...document.querySelectorAll('*')].filter(el => {
    const st = getComputedStyle(el);
    if (!['fixed', 'sticky'].includes(st.position)) return false;
    const r = el.getBoundingClientRect();
    return r.width >= window.innerWidth * 0.6 && r.height >= 32 && r.height < window.innerHeight * 0.4;
  });
  const topStickyH = stickyBars
    .filter(el => el.getBoundingClientRect().top <= 4)
    .reduce((max, el) => Math.max(max, el.getBoundingClientRect().bottom), 0);
  const scrollPadTop = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  if (topStickyH >= 40 && scrollPadTop < topStickyH - 4) {
    warnings.push({
      rule: 'focus-obscured-risk',
      message: `Sticky/fixed top bar (${Math.round(topStickyH)}px) without matching html scroll-padding-top (${Math.round(scrollPadTop)}px) risks WCAG 2.4.11 focus obscuration.`,
    });
  }

  const interactiveSel = 'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])';
  let smallTargets = 0;
  let unlabeledControls = 0;
  let iosZoomInputs = 0;
  let transitionAllCount = 0;

  for (const el of document.querySelectorAll(interactiveSel)) {
    if (!isVisible(el)) continue;
    const st = getComputedStyle(el);
    const rect = el.getBoundingClientRect();

    // Exempt inline text links inside paragraphs for WCAG 2.5.8
    const isInlineLink = el.tagName === 'A' && st.display === 'inline' && el.closest('p, li, td');
    if (!isInlineLink && (rect.width < minTarget - 0.5 || rect.height < minTarget - 0.5)) {
      smallTargets++;
      if (smallTargets <= 8) {
        const msg = `${describeEl(el)} is ${Math.round(rect.width)}×${Math.round(rect.height)}px (min ${minTarget}×${minTarget}px on ${mobile ? 'mobile' : 'desktop'}).`;
        if (rect.width < 24 || rect.height < 24) errors.push({ rule: 'target-size', message: msg });
        else warnings.push({ rule: 'mobile-target-size', message: msg });
      }
    }

    // Accessible name
    const tag = el.tagName.toLowerCase();
    const hasLabel =
      Boolean((el.innerText || '').trim()) ||
      Boolean(el.getAttribute('aria-label')) ||
      Boolean(el.getAttribute('aria-labelledby')) ||
      Boolean(el.getAttribute('title')) ||
      (el.id && Boolean(document.querySelector(`label[for="${CSS.escape(el.id)}"]`))) ||
      Boolean(el.closest('label'));
    if (!hasLabel && ['button', 'a', 'input', 'select', 'textarea'].includes(tag)) {
      unlabeledControls++;
      if (unlabeledControls <= 8) {
        errors.push({ rule: 'unlabeled-control', message: `Interactive control has no accessible name: ${describeEl(el)}` });
      }
    }

    // Mobile iOS input zoom
    if (mobile && ['input', 'select', 'textarea'].includes(tag)) {
      const fsPx = parseFloat(st.fontSize);
      if (fsPx < 16) {
        iosZoomInputs++;
        if (iosZoomInputs <= 5) {
          warnings.push({ rule: 'ios-input-zoom', message: `${describeEl(el)} font-size is ${fsPx.toFixed(1)}px (< 16px triggers iOS zoom).` });
        }
      }
    }

    if (st.transitionProperty === 'all' && parseFloat(st.transitionDuration) > 0) {
      transitionAllCount++;
    }
  }
  if (transitionAllCount > 0) {
    warnings.push({ rule: 'transition-all', message: `${transitionAllCount} interactive control(s) use "transition: all"; transition transform/opacity explicitly.` });
  }

  // 6. Rendered Text Contrast & Text Clipping
  let contrastFailures = 0;
  let clippedElements = 0;
  const textEls = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,p,span,a,button,label,th,td,li,small,dt,dd')];
  for (const el of textEls) {
    if (!isVisible(el)) continue;
    // Check direct text nodes only to avoid flagging containers redundantly
    const directText = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim().length > 0).map(n => n.textContent.trim()).join(' ');
    if (!directText) continue;
    const st = getComputedStyle(el);
    const fg = parseRgba(st.color);
    if (!fg || fg[3] < 0.05) continue;
    const bg = effectiveBg(el);
    const ratio = contrast(fg, bg);
    const fontSize = parseFloat(st.fontSize) || 16;
    const fontWeight = parseInt(st.fontWeight, 10) || 400;
    const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
    const needed = isLarge ? 3.0 : 4.5;

    if (ratio < needed - 0.05) {
      contrastFailures++;
      if (contrastFailures <= 10) {
        errors.push({
          rule: 'contrast-ratio',
          message: `${describeEl(el)} contrast is ${ratio.toFixed(2)}:1 (needs >= ${needed}:1 for ${Math.round(fontSize)}px text).`,
        });
      }
    }

    // Text clipping detection (overflow: hidden without ellipsis)
    if (st.overflowX === 'hidden' && st.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 3) {
      clippedElements++;
      if (clippedElements <= 6) {
        errors.push({
          rule: 'text-clip',
          message: `Text clipped inside ${describeEl(el)} (scrollWidth ${el.scrollWidth}px > clientWidth ${el.clientWidth}px).`,
        });
      }
    }
  }

  // 7. Table numeric alignment / tabular-nums check
  const numericTds = [...document.querySelectorAll('td')].filter(td => isVisible(td) && /^[\s$€£¥+-]*\d[\d,.\s%]*$/.test((td.innerText || '').trim()));
  if (numericTds.length >= 2) {
    const missingTnum = numericTds.filter(td => !getComputedStyle(td).fontVariantNumeric.includes('tabular-nums'));
    if (missingTnum.length > 0) {
      warnings.push({
        rule: 'tabular-nums-missing',
        message: `${missingTnum.length}/${numericTds.length} numeric table cells lack font-variant-numeric: tabular-nums.`,
      });
    }
  }

  // 8. Reduced-motion hidden text check
  if (config.reducedMotion) {
    const invisibleHeadings = [...document.querySelectorAll('h1,h2,h3,p')].filter(el => {
      const st = getComputedStyle(el);
      return st.display !== 'none' && st.visibility !== 'hidden' && parseFloat(st.opacity) < 0.1 && (el.innerText || '').trim().length > 0;
    });
    if (invisibleHeadings.length > 0) {
      errors.push({
        rule: 'reduced-motion-hidden-text',
        message: `${invisibleHeadings.length} text block(s) remain opacity:0 under prefers-reduced-motion: reduce.`,
      });
    }
  }

  return {
    title: document.title,
    viewport: `${config.width}x${config.height}`,
    colorScheme: config.colorScheme,
    reducedMotion: config.reducedMotion,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
    errors,
    warnings,
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.target) {
    printHelp();
    process.exit(opts.help ? 0 : 1);
  }

  const targetUrl = /^https?:\/\//i.test(opts.target)
    ? opts.target
    : pathToFileURL(path.resolve(opts.target)).href;

  const outDir = path.resolve(opts.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  const passes = [];
  for (const vp of opts.viewports) {
    passes.push({ ...vp, colorScheme: 'light', reducedMotion: false, suffix: '' });
  }
  if (opts.dark) {
    for (const vp of opts.viewports) {
      if (vp.width === 768) continue; // Desktop + mobile dark covers dark mode crisply
      passes.push({ ...vp, colorScheme: 'dark', reducedMotion: false, suffix: '-dark' });
    }
  }
  if (opts.reducedMotion) {
    passes.push({ label: 'desktop-1440', width: 1440, height: 900, colorScheme: 'light', reducedMotion: true, suffix: '-reduced-motion', skipShot: true });
  }

  const browser = await Browser.launch();
  const results = [];
  const screenshots = [];

  try {
    for (const pass of passes) {
      const page = await browser.newPage({
        width: pass.width,
        height: pass.height,
        colorScheme: pass.colorScheme,
        reducedMotion: pass.reducedMotion,
      });
      try {
        await page.goto(targetUrl, { settleMs: opts.settleMs });
        const audit = await page.eval(runInPageAudit, {
          width: pass.width,
          height: pass.height,
          colorScheme: pass.colorScheme,
          reducedMotion: pass.reducedMotion,
        });

        for (const err of page.consoleErrors) {
          audit.errors.push({ rule: 'console-error', message: err });
        }
        for (const err of page.pageErrors) {
          audit.errors.push({ rule: 'page-exception', message: err });
        }

        if (!pass.skipShot) {
          const shotPath = path.join(outDir, `${pass.label}${pass.suffix}.png`);
          await page.screenshot(shotPath, { fullPage: true });
          screenshots.push(shotPath);
          audit.screenshot = shotPath;

          // Also capture exact above-the-fold phone screen to inspect thumb reach & initial density
          if (pass.width < 600 && pass.colorScheme === 'light') {
            const foldPath = path.join(outDir, `${pass.label}-fold.png`);
            await page.screenshot(foldPath, { fullPage: false });
            screenshots.push(foldPath);
            audit.fold_screenshot = foldPath;
          }
        }
        results.push(audit);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }

  const totalErrors = results.reduce((sum, r) => sum + r.errors.length, 0);
  const totalWarnings = results.reduce((sum, r) => sum + r.warnings.length, 0);
  const report = {
    target: opts.target,
    url: targetUrl,
    generated_at: new Date().toISOString(),
    summary: {
      passes: results.length,
      total_errors: totalErrors,
      total_warnings: totalWarnings,
      status: totalErrors === 0 ? 'PASS' : 'FAIL',
    },
    screenshots,
    passes: results,
  };

  const reportPath = path.join(outDir, 'qa-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`ErgoDesign Visual QA: ${report.summary.status} (${totalErrors} errors, ${totalWarnings} warnings)`);
    console.log(`Report: ${reportPath}`);
    console.log('Screenshots (visually inspect every file):');
    screenshots.forEach(s => console.log(`  - ${s}`));
    for (const p of results) {
      if (!p.errors.length && !p.warnings.length) continue;
      console.log(`\n[${p.viewport} | ${p.colorScheme}${p.reducedMotion ? ' | reduced-motion' : ''}]`);
      p.errors.forEach(e => console.log(`  [ERROR] (${e.rule}) ${e.message}`));
      p.warnings.forEach(w => console.log(`  [WARN]  (${w.rule}) ${w.message}`));
    }
  }

  if (totalErrors > 0 && !opts.noFail) process.exit(1);
}

main().catch(err => {
  console.error(`visual-qa error: ${err.message}`);
  process.exit(1);
});
