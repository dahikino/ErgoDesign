# Pass 3 — Ergonomics Audit, UX Knowledge & Real Screenshot QA

Code alone hides visual clutter, clipped labels, misaligned columns, awkward thumb reach, and contrast defects over tinted surfaces. Pass 3 combines **structured UX knowledge**, **automated code auditing**, and **real rendered screenshot inspection**.

---

## 1. Query the 36 Offline UX Knowledge Bases

Use `../scripts/search-design.mjs` to pull specific guidelines from the bundled `ux-knowledge/` library:

```bash
# List all 36 available UX knowledge topics
node <skill-dir>/scripts/search-design.mjs --ux-list

# Search across all 36 UX knowledge bases with BM25 ranking
node <skill-dir>/scripts/search-design.mjs --ux "nielsen heuristics error prevention"
node <skill-dir>/scripts/search-design.mjs --ux "mobile thumb zone bottom sheet"
node <skill-dir>/scripts/search-design.mjs --ux "cognitive load neurodiversity"
node <skill-dir>/scripts/search-design.mjs --ux "dark patterns cookie cancel"

# Read a specific topic directly (full or compact summary)
node <skill-dir>/scripts/search-design.mjs --ux-read nielsen-heuristics
node <skill-dir>/scripts/search-design.mjs --ux-read error-messages
node <skill-dir>/scripts/search-design.mjs --ux-read mobile-patterns
node <skill-dir>/scripts/search-design.mjs --ux-read dark-mode
node <skill-dir>/scripts/search-design.mjs --ux-read ethical-design
```

---

## 2. Run Static Ergonomics & Code Audit

Scan HTML, CSS, JSX/TSX, Vue, Svelte, Jetpack Compose (`.kt`), Flutter (`.dart`), and SwiftUI (`.swift`) source files:

```bash
# Inspect project stack, tokens, shadcn/component libraries
node <skill-dir>/scripts/ux-audit.mjs --inspect .

# Static audit of files or source directory (pass --design DESIGN.md to check token drift too)
node <skill-dir>/scripts/ux-audit.mjs src/ --design DESIGN.md

# Optional: compute SUS / NPS / task-success benchmarks
node <skill-dir>/scripts/ux-audit.mjs --metrics --sus "5,2,4,2,5,1,4,2,5,2" --nps "9,10,8,6,9,10,7"
```

What `ux-audit.mjs` checks statically:
- **Accessibility**: missing `alt`, unlabeled `<input>`/`<button>`/icon buttons, clickable `<div>`/`<span>`, skipped heading levels, `outline: none` without `:focus-visible`, missing `lang`, `user-scalable=no` / `maximum-scale=1`, Compose missing `contentDescription`, Flutter/RN missing semantics.
- **Ergonomics & Product UI**: missing `tabular-nums` in tables/KPI styles, inputs `< 16px`, `transition: all`, missing `prefers-reduced-motion`, raw hardcoded hex colors drifting from `DESIGN.md`, Android targets `< 48.dp` / iOS `< 44` / web `< 24px`.
- **Ethical / Dark Patterns**: confirmshaming copy (`"No thanks, I hate saving"`), pre-checked marketing/consent checkboxes, hidden opt-outs, fake scarcity countdowns.

---

## 3. Capture & Inspect Real Rendered Screenshots

### A. Web Apps & Dashboards — Headless Chromium CDP (`visual-qa.mjs`)
Requires zero npm installs (uses local Chrome/Chromium + Node 22+ native WebSocket):

```bash
# Audit a local dev server URL or standalone HTML file across 1440 / 768 / 375 + dark mode + reduced motion
node <skill-dir>/scripts/visual-qa.mjs http://localhost:3000 --out .ergo-qa --dark --reduced-motion
node <skill-dir>/scripts/visual-qa.mjs ./dist/index.html --out .ergo-qa --dark
```

`visual-qa.mjs` produces:
- `.ergo-qa/qa-report.json`: structured findings split into `errors` (release blockers) and `warnings` (judgment calls):
  - **Errors**: horizontal document overflow (`scrollWidth > innerWidth`), clipped/bleeding text, computed text contrast `< 4.5:1` (`< 3:1` large text), WCAG 2.5.8 target size `< 24×24px` (desktop) or `< 44×44px` (mobile touch), unlabeled interactive controls, WCAG 2.4.11 focus obscured by sticky header/footer, zoom-blocking viewport meta, broken images, runtime console/page errors.
  - **Warnings**: iOS input zoom (`font-size < 16px`), missing `autocomplete` on personal fields, missing `color-scheme` in dark mode, `transition: all`, missing `:focus-visible` style change, text still hidden under `prefers-reduced-motion: reduce`, cramped heading spacing, un-tabularized table numbers.
- **Screenshots** (always open and visually inspect these image files directly!):
  - `desktop-1440.png` (and `desktop-1440-dark.png`)
  - `tablet-768.png`
  - `mobile-375.png` (and `mobile-375-dark.png`)

### B. Android Mobile Apps — Real Device / Emulator Capture (`mobile-capture.mjs`)
When building Jetpack Compose, Flutter, or React Native Android apps with a connected device or emulator (`adb devices`):

```bash
# Capture current screen PNG + display metrics + uiautomator touch-target bounds audit (< 48dp flagged!)
node <skill-dir>/scripts/mobile-capture.mjs --out .ergo-qa/android --name home-screen --audit-targets
```

`mobile-capture.mjs` captures:
- `home-screen.png` (actual rendered phone pixels — inspect visually!)
- `home-screen-report.json` (screen dp dimensions, density, and every clickable Android node from `uiautomator dump` whose bounds are `< 48dp × 48dp` or missing `content-desc` / `text`!)

---

## 4. Visual & Heuristic Sign-Off Rubric

While visually inspecting every captured screenshot (desktop, tablet, mobile, dark mode, AND empty/dense states), grade against **Nielsen's 10 Heuristics + Ergonomic Clarity**:

1. **First-glance hierarchy**: Can you identify the primary purpose and primary action in `< 3 seconds`?
2. **Visual noise & cognitive load**: Are borders, cards, badges, or competing colors creating clutter? (Healthy state must stay neutral.)
3. **Alignment & truncation**: Are numeric columns right-aligned with tabular numerals? Are any headings, labels, or buttons awkwardly wrapped or clipped?
4. **Thumb reach (mobile)**: Are frequent navigation and primary actions in the bottom third, clear of system gesture bars?
5. **Microcopy & error recovery**: Are labels plain human language (no HTTP codes or jargon), destructive confirmations explicit, and empty states actionable?
6. **Dark mode fidelity**: No glaring white inputs, unreadable muted grey text, invisible borders, or harsh pure-black slabs.

**Pass 3 Exit Gate**:
- `0` blocking errors in `visual-qa.mjs` (or `mobile-capture.mjs --audit-targets` on Android).
- Every screenshot (light + dark + mobile + empty/dense states) visually inspected and cleaned up — never waive genuine defects or game checks.
