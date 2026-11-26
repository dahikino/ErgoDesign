---
name: ergo-design
description: >-
  Three-pass ergonomic UI/UX design, product architecture, and visual QA workflow
  for web apps, dashboards, admin panels, and mobile apps (React, Next.js, Vue,
  Svelte, Tailwind, shadcn/ui, Jetpack Compose, Flutter, SwiftUI, React Native).
  Use when designing or building product interfaces, authoring or linting DESIGN.md
  token contracts, auditing accessibility (WCAG 2.2 AA), checking contrast or
  touch targets, or running real Chromium / Android screenshot QA.
---

# ErgoDesign — 3-Pass Ergonomic Product UI & Visual QA Skill

ErgoDesign is a self-contained, zero-MCP-server design engineering skill built around a strict **3-Pass Pipeline**. Each pass locks a concrete artifact before moving forward so visual direction, ergonomic architecture, and rendered pixels stay aligned.

> **Core Philosophy**: Clarity, ergonomics, and craft come first. Healthy dashboards stay neutral (color marks exceptions only), touch targets respect real thumbs (`48dp` Android / `44pt` iOS / `>= 24px` web floor), numbers align with `tabular-nums`, every view handles all 10 runtime states, and nothing ships without inspecting real rendered screenshots.

---

## Reference Map (Load On Demand)

Read only the references relevant to the active pass and target platform:

| Pass / Scope | Reference | Load When |
| :--- | :--- | :--- |
| **Pass 1** | [`references/pass-1-design-tokens.md`](./references/pass-1-design-tokens.md) | Searching palettes/fonts, generating OKLCH tokens, authoring/linting `DESIGN.md` |
| **Pass 1** | [`references/design-md-template.md`](./references/design-md-template.md) | Bootstrapping a new canonical Google-spec `DESIGN.md` contract |
| **Pass 2** | [`references/pass-2-product-ui.md`](./references/pass-2-product-ui.md) | Building app shells, navigation, density modes, state matrices, overlays, dark mode |
| **Pass 2** | [`references/pass-2-tables-forms-viz.md`](./references/pass-2-tables-forms-viz.md) | Building data tables, filter toolbars, forms, settings pages, dashboards, or charts |
| **Pass 2** | [`references/pass-2-mobile-ergonomics.md`](./references/pass-2-mobile-ergonomics.md) | Building Android (Compose), iOS (SwiftUI), Flutter, React Native, or mobile web `< 768px` |
| **Pass 2** | [`references/pass-2-a11y-motion.md`](./references/pass-2-a11y-motion.md) | Engineering WCAG 2.2 AA keyboard/ARIA flows and restrained tool motion (`120/200/280ms`) |
| **Pass 3** | [`references/pass-3-ergonomics-audit.md`](./references/pass-3-ergonomics-audit.md) | Running UX heuristic reviews, static audits, Chromium CDP or Android ADB screenshot QA |

---

## Pass 1 — Direction & Token Contract (`DESIGN.md`)

**Never write component UI before locking tokens.**

1. **Inspect incumbent project first** (detect existing frameworks, `shadcn/ui` primitive base, `DESIGN.md`, chart/icon libs):
   ```bash
   node <skill-dir>/scripts/ux-audit.mjs --inspect .
   ```
2. **Search the offline 1,945-entry design catalog** for palettes, font pairings, UI styles, chart patterns, and stack/platform rules:
   ```bash
   node <skill-dir>/scripts/search-design.mjs "<domain or mood>" --domain color --limit 5
   node <skill-dir>/scripts/search-design.mjs "<product type>" --domain typography --limit 5
   node <skill-dir>/scripts/search-design.mjs --stack <react|nextjs|shadcn|flutter|jetpack-compose|swiftui|...> "<topic>"
   node <skill-dir>/scripts/search-design.mjs --platform <android|ios> "<topic>"
   ```
3. **Generate & mathematically verify OKLCH tokens + fixed type scale**:
   ```bash
   node <skill-dir>/scripts/tokens-cli.mjs palette "#2563eb" --css
   node <skill-dir>/scripts/tokens-cli.mjs contrast "<fg>" "<bg>"
   node <skill-dir>/scripts/tokens-cli.mjs typescale --base 16 --ratio 1.2 --css
   ```
4. **Author or update `DESIGN.md`** (light + dark semantic `bg`/`fg`/`border` triples, density tokens, motion tokens, canonical Google-spec sections) and validate:
   ```bash
   node <skill-dir>/scripts/tokens-cli.mjs lint DESIGN.md
   ```
   - **Pass 1 Gate**: `0` lint errors and `100%` WCAG AA contrast pass across both light and dark surfaces.

---

## Pass 2 — Product Architecture & Build

Load the applicable `references/pass-2-*.md` guides and enforce these non-negotiables while implementing:

1. **Component Authority**: Reuse the project's existing component library (`shadcn/ui` Radix vs Base UI vs React Aria, Material 3, Cupertino). Compose primitives via tokens; never fork internals or mix competing kits.
2. **Shell & Ergonomic Density**:
   - Desktop: collapsible side rail (`240px → 64px`) + sticky topbar (`48–64px`) with matching `scroll-padding-top`; filters, sort, tab, page, and drawer state persisted in URL.
   - Density switch (`[data-density="comfortable|default|compact"]`) on an 8px/4px grid (`48/40/32px` rows). Hit areas **never** shrink below `24×24px` (web), `44×44pt` (iOS), `48×48dp` (Android).
3. **Data & Numbers**:
   - `font-variant-numeric: tabular-nums` (`tnum`) on every KPI, table cell, price, and timer; right-align numeric columns; format with `Intl`.
   - **Neutral-when-healthy dashboards**: healthy metrics remain neutral; semantic color marks genuine threshold exceptions only. No bare numbers (always pair with delta, target, or sparkline + freshness timestamp).
4. **Complete 10-State Matrix**: Every view handles First-Use Empty, No-Results Empty, Cleared Empty, Skeleton Loading (`CLS = 0`, `150–300ms` delay, `>= 300ms` hold), Partial Failure, Blocking Error, Offline/Stale, Permission Denied, Sparse (1–3 items), and Dense (long strings + large datasets).
5. **Mobile Ergonomics**: Thumb-zone bottom navigation (`3–5` labeled tabs) + bottom sheets for short tasks + `env(safe-area-inset-*)` / edge-to-edge insets + single-tap alternatives for every swipe/drag gesture + `>= 16px` mobile inputs.
6. **WCAG 2.2 AA & Tool Motion**: Keyboard-operable controls, visible `:focus-visible` ring (`>= 3:1`), `2.4.11` focus not obscured, persistent `aria-live="polite"` region, compositor-only transitions (`120 / 200 / 280ms`, `0%` overshoot, no `transition: all`), and full `prefers-reduced-motion: reduce` support.
7. **One Distinctive Craft Move**: Avoid generic kit defaults with one restrained signature choice (characterful heading face, subtly tinted neutral shell, bespoke inline data motif, or domain-authentic empty state).

---

## Pass 3 — Ergonomics Audit & Real Screenshot Review

**Code review alone never proves ergonomics or visual quality.**

1. **Consult the 36 offline UX knowledge bases** (Nielsen's 10 heuristics, cognitive load, error microcopy, dark patterns, mobile thumb zones, neurodiversity, WCAG, dark mode):
   ```bash
   node <skill-dir>/scripts/search-design.mjs --ux "<topic or problem>" --limit 5
   node <skill-dir>/scripts/search-design.mjs --ux-read nielsen-heuristics --compact
   ```
2. **Run the static code & token-drift audit**:
   ```bash
   node <skill-dir>/scripts/ux-audit.mjs <src-or-file> --design DESIGN.md
   ```
3. **Capture & inspect REAL rendered screenshots**:
   - **Web / Dashboard / PWA** (headless Chromium CDP across `1440px`, `768px`, `375px` + dark mode + reduced motion):
     ```bash
     node <skill-dir>/scripts/visual-qa.mjs <url-or-html-file> --out .ergo-qa --dark --reduced-motion
     ```
   - **Android App** (connected phone/emulator via ADB + `48dp` `uiautomator` bounds audit):
     ```bash
     node <skill-dir>/scripts/mobile-capture.mjs --out .ergo-qa/android --name <screen> --audit-targets
     ```
4. **Visually inspect every generated PNG** (desktop, tablet, mobile, above-the-fold phone, dark mode, plus empty and dense states) using your image-reading tool. Fix alignment, visual clutter, contrast, clipped text, or thumb-zone issues at the root cause — never hide elements to silence checks.

**Pass 3 Gate**: `0` blocking errors in static + visual QA, clean keyboard walkthrough (`Tab`, `Enter`, `Esc`, arrows), and visual sign-off on all rendered screenshots.
