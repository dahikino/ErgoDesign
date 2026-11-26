// Zero-dependency color math library:
// Hex, RGB(A), HSL(A), OKLCH <-> sRGB conversion, WCAG 2.2 contrast ratios,
// alpha compositing, and perceptually uniform OKLCH palette/semantic token generation.

const NAMED_COLORS = {
  white: [255, 255, 255, 1],
  black: [0, 0, 0, 1],
  transparent: [0, 0, 0, 0],
  red: [255, 0, 0, 1],
  green: [0, 128, 0, 1],
  blue: [0, 0, 255, 1],
  yellow: [255, 255, 0, 1],
  orange: [255, 165, 0, 1],
  purple: [128, 0, 128, 1],
  gray: [128, 128, 128, 1],
  grey: [128, 128, 128, 1],
  silver: [192, 192, 192, 1],
  navy: [0, 0, 128, 1],
  teal: [0, 128, 128, 1],
  slate: [100, 116, 139, 1],
};

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function srgbToLinear(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c) {
  const clamped = clamp(c, 0, 1);
  const v = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(clamp(v, 0, 1) * 255);
}

// Björn Ottosson OKLab / OKLCH <-> Linear sRGB exact matrices
export function srgbToOklch(r, g, b) {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const bOk = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;

  const C = Math.sqrt(a * a + bOk * bOk);
  let H = (Math.atan2(bOk, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { L: clamp(L, 0, 1), C, H: C < 1e-5 ? 0 : H };
}

function oklchToLinearSrgb(L, C, H) {
  const hRad = (H * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return [
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ];
}

function inSrgbGamut([r, g, b]) {
  const eps = 1e-4;
  return r >= -eps && r <= 1 + eps && g >= -eps && g <= 1 + eps && b >= -eps && b <= 1 + eps;
}

// Gamut-map OKLCH into sRGB by binary-searching chroma while preserving exact L and H
export function oklchToSrgb(L, C, H) {
  const lClamped = clamp(L, 0, 1);
  let lin = oklchToLinearSrgb(lClamped, C, H);
  if (!inSrgbGamut(lin)) {
    let lo = 0;
    let hi = C;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (inSrgbGamut(oklchToLinearSrgb(lClamped, mid, H))) lo = mid;
      else hi = mid;
    }
    lin = oklchToLinearSrgb(lClamped, lo, H);
  }
  return [linearToSrgb(lin[0]), linearToSrgb(lin[1]), linearToSrgb(lin[2])];
}

export function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'))
      .join('')
  );
}

export function formatOklch(L, C, H) {
  return `oklch(${L.toFixed(3)} ${C.toFixed(3)} ${H.toFixed(1)})`;
}

function hslToRgb(h, s, l) {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let rp = 0, gp = 0, bp = 0;
  const hh = ((h % 360) + 360) % 360;
  if (hh < 60) [rp, gp, bp] = [c, x, 0];
  else if (hh < 120) [rp, gp, bp] = [x, c, 0];
  else if (hh < 180) [rp, gp, bp] = [0, c, x];
  else if (hh < 240) [rp, gp, bp] = [0, x, c];
  else if (hh < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return [Math.round((rp + m) * 255), Math.round((gp + m) * 255), Math.round((bp + m) * 255)];
}

export function parseColor(input) {
  if (typeof input !== 'string') return null;
  const raw = input.trim().toLowerCase();
  if (!raw) return null;
  if (NAMED_COLORS[raw]) return [...NAMED_COLORS[raw]];

  // Hex: #rgb, #rgba, #rrggbb, #rrggbbaa
  if (raw.startsWith('#')) {
    const hex = raw.slice(1);
    if (/^[0-9a-f]{3}$/.test(hex)) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
        1,
      ];
    }
    if (/^[0-9a-f]{4}$/.test(hex)) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
        parseInt(hex[3] + hex[3], 16) / 255,
      ];
    }
    if (/^[0-9a-f]{6}$/.test(hex)) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
        1,
      ];
    }
    if (/^[0-9a-f]{8}$/.test(hex)) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
        parseInt(hex.slice(6, 8), 16) / 255,
      ];
    }
    return null;
  }

  // rgb() / rgba()
  const rgbMatch = raw.match(/^rgba?\(\s*([^)]+)\s*\)$/);
  if (rgbMatch) {
    const parts = rgbMatch[1].replace(/\s*\/\s*/, ' ').split(/[\s,]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const vals = parts.slice(0, 3).map(p => (p.endsWith('%') ? (parseFloat(p) / 100) * 255 : parseFloat(p)));
    const alpha = parts[3] !== undefined ? (parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3])) : 1;
    if (vals.some(Number.isNaN) || Number.isNaN(alpha)) return null;
    return [clamp(vals[0], 0, 255), clamp(vals[1], 0, 255), clamp(vals[2], 0, 255), clamp(alpha, 0, 1)];
  }

  // hsl() / hsla()
  const hslMatch = raw.match(/^hsla?\(\s*([^)]+)\s*\)$/);
  if (hslMatch) {
    const parts = hslMatch[1].replace(/\s*\/\s*/, ' ').split(/[\s,]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const h = parseFloat(parts[0]);
    const s = parseFloat(parts[1]);
    const l = parseFloat(parts[2]);
    const alpha = parts[3] !== undefined ? (parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3])) : 1;
    if ([h, s, l, alpha].some(Number.isNaN)) return null;
    const [r, g, b] = hslToRgb(h, s, l);
    return [r, g, b, clamp(alpha, 0, 1)];
  }

  // oklch(L C H [/ alpha])
  const okMatch = raw.match(/^oklch\(\s*([^)]+)\s*\)$/);
  if (okMatch) {
    const parts = okMatch[1].replace(/\s*\/\s*/, ' ').split(/[\s,]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const L = parts[0].endsWith('%') ? parseFloat(parts[0]) / 100 : parseFloat(parts[0]);
    const C = parseFloat(parts[1]);
    const H = parseFloat(parts[2]);
    const alpha = parts[3] !== undefined ? (parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3])) : 1;
    if ([L, C, H, alpha].some(Number.isNaN)) return null;
    const [r, g, b] = oklchToSrgb(L, C, H);
    return [r, g, b, clamp(alpha, 0, 1)];
  }

  return null;
}

export function compositeOver(fg, bg) {
  const a = fg[3] ?? 1;
  if (a >= 1) return [fg[0], fg[1], fg[2], 1];
  return [
    Math.round(fg[0] * a + bg[0] * (1 - a)),
    Math.round(fg[1] * a + bg[1] * (1 - a)),
    Math.round(fg[2] * a + bg[2] * (1 - a)),
    1,
  ];
}

export function relativeLuminance(r, g, b) {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(fgInput, bgInput) {
  const fgRaw = Array.isArray(fgInput) ? fgInput : parseColor(fgInput);
  const bgRaw = Array.isArray(bgInput) ? bgInput : parseColor(bgInput);
  if (!fgRaw || !bgRaw) return null;
  const fg = compositeOver(fgRaw, bgRaw);
  const l1 = relativeLuminance(fg[0], fg[1], fg[2]);
  const l2 = relativeLuminance(bgRaw[0], bgRaw[1], bgRaw[2]);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// Adjust OKLCH lightness until fg achieves >= targetRatio against bg
export function ensureContrast(fgOklch, bgRgba, targetRatio = 4.5, preferDarker = null) {
  const bgLum = relativeLuminance(bgRgba[0], bgRgba[1], bgRgba[2]);
  const goDarker = preferDarker ?? bgLum > 0.35;
  let { L, C, H } = fgOklch;

  let rgb = oklchToSrgb(L, C, H);
  if (contrastRatio([...rgb, 1], bgRgba) >= targetRatio) {
    return { L, C, H, hex: rgbToHex(...rgb), oklch: formatOklch(L, C, H), ratio: contrastRatio([...rgb, 1], bgRgba) };
  }

  for (let step = 0; step < 60; step++) {
    L = clamp(L + (goDarker ? -0.015 : 0.015), 0.05, 0.98);
    // Taper chroma cleanly near lightness extremes
    const cAdj = C * (1 - Math.pow(Math.abs(L - 0.55) / 0.55, 2) * 0.45);
    rgb = oklchToSrgb(L, cAdj, H);
    const ratio = contrastRatio([...rgb, 1], bgRgba);
    if (ratio >= targetRatio) {
      return { L, C: cAdj, H, hex: rgbToHex(...rgb), oklch: formatOklch(L, cAdj, H), ratio };
    }
  }
  const fallbackRgb = oklchToSrgb(goDarker ? 0.12 : 0.96, 0.01, H);
  return {
    L: goDarker ? 0.12 : 0.96,
    C: 0.01,
    H,
    hex: rgbToHex(...fallbackRgb),
    oklch: formatOklch(goDarker ? 0.12 : 0.96, 0.01, H),
    ratio: contrastRatio([...fallbackRgb, 1], bgRgba),
  };
}

// Generate an accessible OKLCH 50-950 scale + light/dark semantic triples from any base brand color
export function generateAccessiblePalette(baseColorInput) {
  const parsed = parseColor(baseColorInput);
  if (!parsed) throw new Error(`Unrecognized color: ${baseColorInput}`);
  const base = srgbToOklch(parsed[0], parsed[1], parsed[2]);

  const stops = [
    [50, 0.975, 0.12],
    [100, 0.94, 0.22],
    [200, 0.875, 0.42],
    [300, 0.785, 0.65],
    [400, 0.685, 0.88],
    [500, clamp(base.L, 0.48, 0.65), 1.0],
    [600, 0.52, 1.0],
    [700, 0.44, 0.92],
    [800, 0.36, 0.8],
    [900, 0.28, 0.65],
    [950, 0.20, 0.48],
  ];

  const ramp = {};
  const neutral = {};
  const white = [255, 255, 255, 1];
  const darkSurface = oklchToSrgb(0.18, 0.012, base.H);

  for (const [step, L, cFactor] of stops) {
    const C = Math.min(0.24, Math.max(0.02, base.C * cFactor));
    const rgb = oklchToSrgb(L, C, base.H);
    const hex = rgbToHex(...rgb);
    ramp[step] = {
      hex,
      oklch: formatOklch(L, C, base.H),
      contrast_on_white: Number(contrastRatio([...rgb, 1], white).toFixed(2)),
      contrast_on_dark: Number(contrastRatio([...rgb, 1], [...darkSurface, 1]).toFixed(2)),
    };

    const nC = L > 0.9 || L < 0.22 ? 0.006 : 0.012;
    const nRgb = oklchToSrgb(L, nC, base.H);
    neutral[step] = {
      hex: rgbToHex(...nRgb),
      oklch: formatOklch(L, nC, base.H),
    };
  }

  // Semantic state triples (light & dark, all verified >= 4.5:1 text and >= 3:1 border)
  const makeTriple = (hue, chroma, darkMode) => {
    const bgL = darkMode ? 0.23 : 0.955;
    const bgC = darkMode ? Math.min(0.055, chroma * 0.35) : Math.min(0.035, chroma * 0.22);
    const bgRgb = oklchToSrgb(bgL, bgC, hue);
    const fg = ensureContrast({ L: darkMode ? 0.84 : 0.40, C: chroma * 0.85, H: hue }, [...bgRgb, 1], 5.0, !darkMode);
    const borderSurface = darkMode ? [...darkSurface, 1] : white;
    const border = ensureContrast({ L: darkMode ? 0.68 : 0.54, C: chroma * 0.9, H: hue }, borderSurface, 3.2, !darkMode);
    return {
      bg: rgbToHex(...bgRgb),
      fg: fg.hex,
      border: border.hex,
      fg_on_bg_ratio: Number(fg.ratio.toFixed(2)),
      border_on_surface_ratio: Number(border.ratio.toFixed(2)),
    };
  };

  const lightBase = oklchToSrgb(0.985, 0.005, base.H);
  const darkBase = oklchToSrgb(0.175, 0.012, base.H);
  const darkRaised = oklchToSrgb(0.215, 0.014, base.H);

  const lightAccent = ensureContrast({ L: 0.48, C: Math.max(0.14, base.C), H: base.H }, white, 4.7, true);
  const darkAccent = ensureContrast({ L: 0.72, C: Math.max(0.13, base.C * 0.9), H: base.H }, [...darkBase, 1], 4.7, false);
  const darkAccentFg = contrastRatio([10, 15, 28, 1], parseColor(darkAccent.hex)) >= 4.5 ? '#0a0f1c' : '#ffffff';

  return {
    input: baseColorInput,
    oklch_base: formatOklch(base.L, base.C, base.H),
    brand_scale: ramp,
    tinted_neutral_scale: neutral,
    semantic_tokens: {
      light: {
        'surface-base': rgbToHex(...lightBase),
        'surface-raised': '#ffffff',
        'surface-sunken': neutral[100].hex,
        'text-primary': neutral[950].hex,
        'text-secondary': neutral[700].hex,
        'border-subtle': neutral[200].hex,
        'border-strong': neutral[600].hex,
        'accent-bg': lightAccent.hex,
        'accent-fg': '#ffffff',
        'focus-ring': lightAccent.hex,
        success: makeTriple(148, 0.16, false),
        warning: makeTriple(72, 0.16, false),
        danger: makeTriple(27, 0.19, false),
        info: makeTriple(238, 0.16, false),
      },
      dark: {
        'surface-base': rgbToHex(...darkBase),
        'surface-raised': rgbToHex(...darkRaised),
        'surface-sunken': rgbToHex(...oklchToSrgb(0.135, 0.01, base.H)),
        'text-primary': neutral[50].hex,
        'text-secondary': neutral[300].hex,
        'border-subtle': neutral[800].hex,
        'border-strong': neutral[500].hex,
        'accent-bg': darkAccent.hex,
        'accent-fg': darkAccentFg,
        'focus-ring': darkAccent.hex,
        success: makeTriple(148, 0.15, true),
        warning: makeTriple(78, 0.15, true),
        danger: makeTriple(27, 0.17, true),
        info: makeTriple(238, 0.15, true),
      },
    },
  };
}
