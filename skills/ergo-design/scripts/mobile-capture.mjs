#!/usr/bin/env node
// ErgoDesign Pass 3 Android Mobile Capture & 48dp Touch-Target Auditor (Zero Dependencies)
// Wraps `adb` to capture real phone/emulator screenshots and audit clickable UI nodes via uiautomator.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findAdb() {
  const isWin = process.platform === 'win32';
  const bin = isWin ? 'adb.exe' : 'adb';
  const sdkRoots = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    isWin && process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'),
    path.join(os.homedir(), 'Library', 'Android', 'sdk'),
    path.join(os.homedir(), 'Android', 'Sdk'),
  ].filter(Boolean);

  for (const root of sdkRoots) {
    const candidate = path.join(root, 'platform-tools', bin);
    if (fs.existsSync(candidate)) return candidate;
  }
  return bin;
}

const ADB_BIN = findAdb();

function printHelp() {
  console.log(`ErgoDesign Android Visual & Touch-Target Capture (ADB)

Usage:
  node mobile-capture.mjs [options]

Options:
  --out <dir>         Output directory (default: .ergo-qa/android)
  --name <label>      Screen name prefix (default: screen)
  --serial <id>       Target ADB device serial (optional if 1 device connected)
  --audit-targets     Dump uiautomator XML and flag clickable nodes < 48dp or unlabeled
  --json              Output JSON report to stdout`);
}

function parseArgs(argv) {
  const opts = { outDir: '.ergo-qa/android', name: 'screen', serial: null, auditTargets: false, json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--audit-targets') opts.auditTargets = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--out') opts.outDir = argv[++i];
    else if (a === '--name') opts.name = argv[++i];
    else if (a === '--serial') opts.serial = argv[++i];
  }
  return opts;
}

function adb(args, serial, { binary = false } = {}) {
  const full = serial ? ['-s', serial, ...args] : args;
  return execFileSync(ADB_BIN, full, { encoding: binary ? 'buffer' : 'utf8', maxBuffer: 32 * 1024 * 1024 });
}

function parseUiAutomatorXml(xml, densityDpi, screenHeightPx) {
  const scale = densityDpi / 160;
  const nodes = [];
  const errors = [];
  const warnings = [];
  let thumbZoneCount = 0;
  let topZoneCount = 0;

  for (const m of xml.matchAll(/<node\b([^>]+)\/?>/g)) {
    const attrs = m[1];
    const get = key => {
      const r = attrs.match(new RegExp(`\\b${key}="([^"]*)"`));
      return r ? r[1] : '';
    };
    const clickable = get('clickable') === 'true';
    if (!clickable) continue;
    const enabled = get('enabled') !== 'false';
    if (!enabled) continue;

    const bounds = get('bounds');
    const bm = bounds.match(/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);
    if (!bm) continue;

    const [, x1, y1, x2, y2] = bm.map(Number);
    const wPx = x2 - x1;
    const hPx = y2 - y1;
    if (wPx <= 0 || hPx <= 0) continue;

    const wDp = Number((wPx / scale).toFixed(1));
    const hDp = Number((hPx / scale).toFixed(1));
    const text = get('text');
    const desc = get('content-desc');
    const resId = get('resource-id');
    const cls = get('class').split('.').pop();
    const label = text || desc || resId || cls;

    const centerY = (y1 + y2) / 2;
    if (screenHeightPx > 0) {
      if (centerY >= screenHeightPx * 0.65) thumbZoneCount++;
      else if (centerY <= screenHeightPx * 0.25) topZoneCount++;
    }

    nodes.push({ label, class: cls, bounds, width_dp: wDp, height_dp: hDp, has_label: Boolean(text || desc) });

    if (wDp < 47.5 || hDp < 47.5) {
      errors.push({
        rule: 'android-48dp-target',
        message: `Clickable ${cls} ("${label}") is ${wDp}×${hDp}dp (below Material 3 48×48dp minimum).`,
      });
    }
    if (!text && !desc) {
      warnings.push({
        rule: 'android-missing-content-desc',
        message: `Clickable ${cls} (${resId || bounds}) has neither text nor content-desc for TalkBack.`,
      });
    }
  }

  return {
    clickable_count: nodes.length,
    thumb_zone_controls: thumbZoneCount,
    top_reach_controls: topZoneCount,
    errors,
    warnings,
    nodes,
  };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) return printHelp();

  // Verify adb and connected device
  try {
    const devOut = adb(['devices'], null);
    const devices = devOut
      .split(/\r?\n/)
      .slice(1)
      .map(l => l.trim())
      .filter(l => /\tdevice$/.test(l))
      .map(l => l.split('\t')[0]);
    if (!devices.length) {
      console.error('No online Android devices/emulators found via `adb devices`.');
      process.exit(1);
    }
    if (!opts.serial && devices.length > 1) {
      console.error(`Multiple devices connected (${devices.join(', ')}). Pass --serial <id>.`);
      process.exit(1);
    }
  } catch (err) {
    console.error(`ADB error: ${err.message}. Ensure Android platform-tools (adb) is installed.`);
    process.exit(1);
  }

  const outDir = path.resolve(opts.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  // Screen size & density
  const sizeOut = adb(['shell', 'wm', 'size'], opts.serial);
  const densOut = adb(['shell', 'wm', 'density'], opts.serial);
  const sizeMatch = sizeOut.match(/(\d+)x(\d+)/);
  const densMatch = densOut.match(/(\d+)/);
  const widthPx = sizeMatch ? Number(sizeMatch[1]) : 0;
  const heightPx = sizeMatch ? Number(sizeMatch[2]) : 0;
  const densityDpi = densMatch ? Number(densMatch[1]) : 420;
  const scale = densityDpi / 160;

  // Capture PNG screenshot
  const pngPath = path.join(outDir, `${opts.name}.png`);
  const pngBuf = adb(['exec-out', 'screencap', '-p'], opts.serial, { binary: true });
  fs.writeFileSync(pngPath, pngBuf);

  const report = {
    screen: opts.name,
    screenshot: pngPath,
    display: {
      width_px: widthPx,
      height_px: heightPx,
      density_dpi: densityDpi,
      width_dp: widthPx ? Number((widthPx / scale).toFixed(1)) : null,
      height_dp: heightPx ? Number((heightPx / scale).toFixed(1)) : null,
    },
    audit: null,
  };

  if (opts.auditTargets) {
    adb(['shell', 'uiautomator', 'dump', '/sdcard/_ergo_ui.xml'], opts.serial);
    const xml = adb(['shell', 'cat', '/sdcard/_ergo_ui.xml'], opts.serial);
    adb(['shell', 'rm', '-f', '/sdcard/_ergo_ui.xml'], opts.serial);
    report.audit = parseUiAutomatorXml(xml, densityDpi, heightPx);
  }

  const reportPath = path.join(outDir, `${opts.name}-report.json`);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Captured Android screenshot: ${pngPath}`);
    console.log(`Display: ${widthPx}×${heightPx}px @ ${densityDpi}dpi (${report.display.width_dp}×${report.display.height_dp}dp)`);
    if (report.audit) {
      console.log(`Touch audit: ${report.audit.clickable_count} clickable controls | ${report.audit.errors.length} errors | ${report.audit.warnings.length} warnings`);
      console.log(`Thumb reach: ${report.audit.thumb_zone_controls} bottom-third vs ${report.audit.top_reach_controls} top-quarter`);
      report.audit.errors.forEach(e => console.log(`  [ERROR] (${e.rule}) ${e.message}`));
      report.audit.warnings.forEach(w => console.log(`  [WARN]  (${w.rule}) ${w.message}`));
    }
    console.log(`Report: ${reportPath}`);
  }

  if (report.audit && report.audit.errors.length > 0) process.exit(1);
}

main();
