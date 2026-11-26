---
version: "1.0.0"
name: "Product Name Design System"
description: "Ergonomic product UI design contract for light and dark themes."
colors:
  light:
    surface-base: "#f8fafc"
    surface-raised: "#ffffff"
    surface-sunken: "#f1f5f9"
    text-primary: "#0f172a"
    text-secondary: "#475569"
    border-subtle: "#cbd5e1"
    border-strong: "#64748b"
    accent-bg: "#1d4ed8"
    accent-fg: "#ffffff"
    accent-border: "#1e40af"
    focus-ring: "#1d4ed8"
    selected-bg: "#dbeafe"
    selected-fg: "#1e3a8a"
    selected-border: "#2563eb"
    success-bg: "#dcfce7"
    success-fg: "#166534"
    success-border: "#15803d"
    warning-bg: "#fef3c7"
    warning-fg: "#92400e"
    warning-border: "#b45309"
    danger-bg: "#fee2e2"
    danger-fg: "#991b1b"
    danger-border: "#b91c1c"
    info-bg: "#e0f2fe"
    info-fg: "#075985"
    info-border: "#0369a1"
  dark:
    surface-base: "#0b1120"
    surface-raised: "#131c31"
    surface-sunken: "#070b14"
    text-primary: "#f1f5f9"
    text-secondary: "#94a3b8"
    border-subtle: "#334155"
    border-strong: "#64748b"
    accent-bg: "#3b82f6"
    accent-fg: "#071329"
    accent-border: "#60a5fa"
    focus-ring: "#60a5fa"
    selected-bg: "#1e3a8a"
    selected-fg: "#dbeafe"
    selected-border: "#60a5fa"
    success-bg: "#052e16"
    success-fg: "#86efac"
    success-border: "#22c55e"
    warning-bg: "#451a03"
    warning-fg: "#fcd34d"
    warning-border: "#f59e0b"
    danger-bg: "#450a0a"
    danger-fg: "#fca5a5"
    danger-border: "#ef4444"
    info-bg: "#082f49"
    info-fg: "#7dd3fc"
    info-border: "#38bdf8"
typography:
  heading: "Plus Jakarta Sans, system-ui, sans-serif"
  body: "Inter, system-ui, sans-serif"
  mono: "JetBrains Mono, ui-monospace, monospace"
  base-size: "16px"
  scale-ratio: "1.2"
  tabular-numbers: true
spacing:
  unit: "8px"
  subgrid: "4px"
density:
  comfortable: { row: "48px", control: "40px", cell-x: "16px" }
  default: { row: "40px", control: "36px", cell-x: "12px" }
  compact: { row: "32px", control: "28px", cell-x: "8px" }
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  pill: "9999px"
motion:
  personality: "tool-product-ui"
  quick: "120ms"
  standard: "200ms"
  slow: "280ms"
  overshoot: "0%"
  ease: "cubic-bezier(0.22, 1, 0.36, 1)"
components:
  button-primary:
    bg: "{colors.light.accent-bg}"
    fg: "{colors.light.accent-fg}"
    radius: "{rounded.md}"
  card:
    bg: "{colors.light.surface-raised}"
    border: "{colors.light.border-subtle}"
    radius: "{rounded.lg}"
  input:
    bg: "{colors.light.surface-raised}"
    border: "{colors.light.border-strong}"
    radius: "{rounded.sm}"
---

# Overview

- **Product type**: Operational web/mobile application.
- **Signature move**: Tinted slate shell, crisp action accent reserved strictly for interactive focus/CTAs, and neutral-when-healthy data displays where color signals exceptions only.
- **Target platforms**: Web (`1440px`, `768px`, `375px`) and Mobile (Android `48dp` / iOS `44pt` touch targets).

# Colors

Every foreground/background pair is verified with `tokens-cli.mjs lint DESIGN.md` (`>= 4.5:1` for text, `>= 3.0:1` for icons, borders, and focus rings).

| Role | Light Value | Dark Value | Light Ratio (on surface) | Dark Ratio (on surface) |
| :--- | :--- | :--- | :--- | :--- |
| Primary text | `#0f172a` | `#f1f5f9` | 16.9:1 on `#f8fafc` | 16.5:1 on `#0b1120` |
| Secondary text | `#475569` | `#94a3b8` | 7.1:1 on `#f8fafc` | 7.3:1 on `#0b1120` |
| Accent action | `#1d4ed8` / `#ffffff` | `#3b82f6` / `#071329` | 6.7:1 | 6.3:1 |
| Danger semantic | `#991b1b` on `#fee2e2` | `#fca5a5` on `#450a0a` | 6.7:1 | 9.5:1 |

# Typography

- Fixed modular scale (base `16px`, ratio `1.2`).
- `font-variant-numeric: tabular-nums` enabled on all metrics, table columns, balances, and timestamps.
- Mobile form inputs stay `>= 16px` to avoid Safari auto-zoom.

# Layout

- 8px spatial grid with 4px micro sub-grid.
- Desktop shell: collapsible side rail (`240px` → `64px`) + sticky top bar (`56px`) with matching `scroll-padding-top`.
- Mobile shell: 3–5 bottom navigation destinations + thumb-zone primary action + `env(safe-area-inset-*)` padding.

# Elevation & Depth

- Light mode: subtle 1px borders (`border-subtle`) and soft elevation shadows only on overlays/popovers.
- Dark mode: step surface lightness upward (`surface-sunken` → `surface-base` → `surface-raised`) instead of heavy shadows.

# Shapes

- Consistent corner hierarchy: `6px` inputs/badges, `8px` buttons/menus, `12px` cards/drawers/sheets, `9999px` status pills.

# Components

- Compose existing primitives (`Button`, `Input`, `Table`, `Dialog`, `Sheet`) through semantic tokens rather than forking component internals.
- Every view implements the full 10-state matrix (first-use empty, no-results empty, cleared empty, skeleton loading, partial failure, blocking error, offline, permission denied, sparse, dense).

# Do's and Don'ts

- **Do** reserve semantic colors for real thresholds and exceptions; keep healthy KPIs neutral.
- **Do** verify rendered desktop, tablet, and mobile screenshots before shipping.
- **Don't** hardcode raw hex values in components or shrink touch targets below `48dp` (Android) / `44pt` (iOS) / `24px` (web).
- **Don't** animate layout properties (`width`, `height`, `top`, `left`) or ignore `prefers-reduced-motion`.
