# Pass 1 — Direction, Catalog Search & `DESIGN.md` Token Contract

Lock visual direction, framework patterns, and contrast-verified light/dark tokens **before writing UI components**. Never invent ad-hoc hex colors or random font sizes inside component code.

---

## 1. Discover Direction from the Offline Catalog

Run the local BM25 catalog search (`../scripts/search-design.mjs`) instead of guessing palettes or typography pairings:

```bash
# Search palettes, typography, styles, and product blueprints in one call
node <skill-dir>/scripts/search-design.mjs "fintech dashboard dark" --domain color --limit 5
node <skill-dir>/scripts/search-design.mjs "clean SaaS analytics" --domain typography --limit 5
node <skill-dir>/scripts/search-design.mjs "admin panel telemetry" --domain product --limit 3
node <skill-dir>/scripts/search-design.mjs "time series comparison" --domain chart --limit 5

# Pull stack-specific or platform-specific implementation rules
node <skill-dir>/scripts/search-design.mjs --stack jetpack-compose "bottom sheet navigation"
node <skill-dir>/scripts/search-design.mjs --stack flutter "responsive layout touch target"
node <skill-dir>/scripts/search-design.mjs --stack shadcn "data table dialog"
node <skill-dir>/scripts/search-design.mjs --platform android "material 3 elevation"
node <skill-dir>/scripts/search-design.mjs --platform ios "hig safe area touch target"
```

### Selecting the Right Aesthetic Register
- **Product UI (dashboards, SaaS, admin panels, mobile apps)**: clarity, scanability, and ergonomic density come first. Neutral tinted shell + one crisp action accent + exception-only status colors.
- **Marketing / Landing pages**: higher visual contrast and expressive hierarchy are acceptable (see `--domain landing`), but keep product-app screens calm and operational.
- **Incumbent codebase first**: if the repository already has a `DESIGN.md`, Tailwind config, CSS custom properties, or Material/Cupertino theme, inspect it first (`node <skill-dir>/scripts/ux-audit.mjs --inspect .`) and extend its tokens rather than replacing them.

---

## 2. Generate & Verify Tokens Mathematically

Use `../scripts/tokens-cli.mjs` so every color pair and type step is computed, not eyeballed:

```bash
# Generate an OKLCH perceptual light/dark shade scale + semantic triples from a brand hex
node <skill-dir>/scripts/tokens-cli.mjs palette "#2563eb"

# Verify contrast of any foreground/background pair (hex, rgb(), hsl(), or oklch())
node <skill-dir>/scripts/tokens-cli.mjs contrast "oklch(0.50 0.19 27)" "oklch(0.99 0 0)"
node <skill-dir>/scripts/tokens-cli.mjs contrast "#f8fafc" "#0f172a" --level AA

# Generate a fixed product modular type scale (ratio 1.125–1.2, base 14–16px)
node <skill-dir>/scripts/tokens-cli.mjs typescale --base 16 --ratio 1.2
```

---

## 3. Non-Negotiable Product Token Rules

1. **Three-tier token hierarchy**: `primitive` (raw OKLCH/hex ramp) → `semantic` (intent: `surface`, `text`, `accent`, `danger`) → `component` (`button-bg`, `row-selected-bg`). Components consume semantic or component tokens only — never raw hues.
2. **Semantic state triples**: every status (`success`, `warning`, `danger`, `info`, `selected`, `focus`) MUST define a `bg` / `fg` / `border` triple, plus `hover` and `pressed` states derived from the surface.
3. **Dual-theme OKLCH pairs**: define both `light` and `dark` values for every color token in `oklch(L C H)` (with hex fallbacks if targeting Compose/Flutter/SwiftUI).
   - Dark surfaces step **lighter** for higher elevation (`+0.03` to `+0.05` L per level) instead of relying on heavy drop shadows.
   - Avoid pure `#000000` under long-read text; use deep tinted charcoal (e.g., `oklch(0.16 0.01 260)`).
   - Hover, selected, and focus contrast steps must be slightly stronger in dark mode than in light mode.
4. **Contrast per state token, per surface, per theme**:
   - Normal text (`< 18pt` / `< 14pt bold`): **`>= 4.5:1`** on **every** surface it sits on (`surface-base`, `surface-raised`, `surface-selected`, tinted alert `bg`).
   - Large text, icons, input borders, and focus rings: **`>= 3.0:1`** against both the control and adjacent surface.
   - A token that passes on base surface but fails on a raised card or selected row is a defect.
5. **Density tokens on an 8px grid (4px sub-grid)**:
   - Switchable via a single attribute (`[data-density="comfortable|default|compact"]` on web; theme scale enum on mobile):
     - `comfortable`: row `48px`, control `40px`, cell-x `16px` (default for touch / mobile)
     - `default`: row `40px`, control `36px`, cell-x `12px` (default for SaaS web)
     - `compact`: row `32px`, control `28-32px`, cell-x `8px` (ops, finance, logs)
   - Hit areas **never** shrink below `24×24px` CSS (web WCAG 2.5.8), `44×44pt` (iOS), or `48×48dp` (Android).
6. **Fixed product type scale**:
   - Use a fixed `rem`/`sp`/`pt` scale (ratio `1.125`–`1.2`, base `14`–`16px`; `16px` minimum on mobile inputs to prevent iOS Safari zoom). Avoid decorative `clamp()` hero sizes inside app shells.
   - Reserve `font-variant-numeric: tabular-nums` (`tnum`) for all KPIs, tables, badges, and timers.

---

## 4. Lock the `DESIGN.md` Contract & Lint It

Author `DESIGN.md` at the project root using [`design-md-template.md`](./design-md-template.md):
- **YAML Frontmatter**: `version`, `name`, `description`, `colors` (light + dark semantic tokens), `typography`, `spacing`, `density`, `rounded`, `motion`, `components` (using `{colors.*}` / `{rounded.*}` references).
- **Canonical Markdown Section Order**:
  `Overview` → `Colors` → `Typography` → `Layout` → `Elevation & Depth` → `Shapes` → `Components` → `Do's and Don'ts`.
- Record measured contrast ratios under `Colors`.

Validate before entering Pass 2:

```bash
node <skill-dir>/scripts/tokens-cli.mjs lint DESIGN.md
# When evolving tokens across releases:
node <skill-dir>/scripts/tokens-cli.mjs diff DESIGN.md DESIGN.v2.md
```

**Pass 1 Exit Gate**: `DESIGN.md` passes `tokens-cli.mjs lint` with **0 errors** (canonical sections present, zero broken `{token}` references, all light/dark text tokens `>= 4.5:1`, all UI/border/focus tokens `>= 3.0:1`).
