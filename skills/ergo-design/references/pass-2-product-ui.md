# Pass 2 — Product UI Architecture (Dashboards, SaaS, Admin & Apps)

A product screen succeeds when an experienced user finishes the task fast and a first-time user never loses orientation. Clarity, ergonomics, and data integrity come first; brand identity expresses through typography, tinted neutrals, density, and **one restrained signature move** — never by reinventing standard controls.

---

## 1. Component Authority (Decide First)

1. **User request wins** for explicit library, chart, or layout choices.
2. **Existing project library wins next**: inspect the project (`node <skill-dir>/scripts/ux-audit.mjs --inspect .`) before writing code. Reuse its `Button`, `Input`, `Table`, `Dialog`, and `Sheet`; never install a second component kit for one screen.
3. **shadcn/ui detection**: if `components.json` exists, read its `style`, `tailwind.css`, `aliases.ui`, and `iconLibrary`, and verify the primitive base in `package.json`:
   - `radix-ui` / `@radix-ui/react-*` → Radix (`asChild`, `data-state`)
   - `@base-ui-components/react` / `@base-ui/react` → Base UI (`render` prop, `data-*`)
   - `react-aria-components` → React Aria (`data-hovered`, `data-focus-visible`)
   Add missing primitives via the project CLI (`npx shadcn@latest add <name>`). Never paste a Radix component into a Base UI project.
4. **Compose, never fork**: build domain widgets (`InvoiceTable`, `FilterBar`) by composing primitives and passing tokens/variants.
5. **Zero-library stacks**: prefer native HTML (`<dialog>`, `<details>`, `<table>`, `popover`, semantic inputs) styled with `DESIGN.md` CSS custom properties.

---

## 2. Shell & Information Architecture

- **Side navigation (desktop)**: `240–280px` expanded, collapsing to a `56–64px` icon rail (every collapsed icon carries `aria-label` + tooltip). Persist collapsed state. Below `768px`, switch to a slide-over drawer or 3–5 bottom tabs.
- **Sticky top bar (`48–64px`)**: workspace switcher, search/command trigger, notifications, account menu. Set `scroll-padding-top` / `scroll-margin-top` on scroll containers equal to bar height (WCAG 2.4.11 Focus Not Obscured).
- **Breadcrumbs**: required once hierarchy exceeds 2 levels; current page gets `aria-current="page"` and is plain text (not a link).
- **Command palette (`Cmd/Ctrl+K`)**: include when an app has `>= 10` routes or power-user actions; search routes, records, and actions and display keyboard shortcuts inline.
- **URL as state**: store active filters, sort order, tab, page, selected record ID, and open inspector drawer in the URL so Back/Forward, reload, and link sharing restore the exact state.
- **Landmarks & heading hierarchy**: exactly one `<h1>` per view; `<header>`, `<nav>`, `<main>`, `<aside>` landmarks plus a visible-on-focus Skip to Main Content link.
- **Operational priority**: place urgent risks, blockers, and actionable counts above secondary summaries — especially on narrow screens where header chrome must not push working rows below the fold.

---

## 3. Density Modes & Spatial Grid

| Mode | Row Height | Control Height | Cell Padding X | Target Context |
| :--- | :--- | :--- | :--- | :--- |
| **Comfortable** | `48px` | `40px` | `16px` | Mobile, touch (`pointer: coarse`), consumer apps |
| **Default** | `40px` | `36px` | `12px` | Standard SaaS web apps |
| **Compact** | `32px` | `28–32px` | `8px` | Power users, ops, telemetry, finance, logs |

- Use an **8px spacing grid** (`4px` sub-grid for icon-to-label gaps and compact chips).
- Switch density with one root attribute (`[data-density="compact"]`) bound to `--row-h`, `--control-h`, `--cell-px`.
- **Hit areas never shrink with compact density**: extend small visual controls with padding or a `::before` pseudo-element so clickable targets stay `>= 24×24px` (web), `>= 44×44pt` (iOS), `>= 48×48dp` (Android) with zero overlapping targets.

---

## 4. Typography & Numerical Precision

- **`font-variant-numeric: tabular-nums`** (`tabular-nums` / `tnum`) on every table column, KPI card, badge count, price, and timer so digits align vertically and never jitter on live updates.
- **Alignment**: right-align numbers and numeric column headers; left-align text; center only icons and status dots.
- **Non-breaking value + unit**: bind number and unit with `&nbsp;` (`12&nbsp;GB`, `4&nbsp;min`).
- **Locale formatting**: use `Intl.NumberFormat`, `Intl.DateTimeFormat`, and `Intl.RelativeTimeFormat` — never hand-concatenate commas or currency symbols.
- **Relative timestamps**: pair `"3 min ago"` with `<time datetime="...">` and expose the exact timestamp on hover/focus; switch to absolute dates after 7 days.
- **Consistent precision**: keep uniform decimals per column (e.g., 2 for currency, 0–1 for percentages). Use compact notation (`1.2M`) only in KPI tiles/chart axes with the exact value in tooltips.
- **Negative & status numbers**: always pair sign/icon/text with color — never color alone.

---

## 5. Required 10-State View Matrix

A view is **not complete** until every applicable state is built and visually verified:

| State | Required Behavior |
| :--- | :--- |
| **1. Empty — First Use** | Explain what the view does + one primary CTA to create/import the first item |
| **2. Empty — No Results** | Name the active filter/query that yielded zero items + one-click `"Clear filters"` |
| **3. Empty — Cleared** | Calm confirmation that the user cleared the queue (`"All caught up"`) |
| **4. Loading** | Layout-matched skeleton reserving exact height (`CLS = 0`); delay appearance `150–300ms`, hold minimum `300–500ms` to prevent flicker |
| **5. Partial Failure** | Render loaded sections normally; show scoped inline error + retry only on the failed region |
| **6. Blocking Error** | Plain-language cause, what still works, Retry CTA, and copyable support/trace ID |
| **7. Offline / Stale** | Non-blocking status banner, stale timestamp on cached data, queued mutations listed |
| **8. Permission Denied** | State required role/owner and provide a `"Request access"` action — never a blank white screen |
| **9. Sparse (1–3 items)** | Remains balanced without giant empty voids or stretched cards |
| **10. Dense (stress test)** | 10,000+ rows (paginated/virtualized), 80-char names (ellipsis + reachable full text), 7-digit values do not overflow |

- **Destructive actions**: reversible → immediate optimistic action + `5–10s` Undo toast; irreversible → confirmation dialog explicitly naming the target (`"Delete 3 invoices?"`) or type-to-confirm for workspace-level destruction.
- **Perceived responsiveness**: give immediate visual feedback within `100ms`; complete within `500ms` or run optimistically with clean rollback on failure.

---

## 6. Overlays (Drawers, Modals, Popovers, Tooltips)

- Render overlays via native `<dialog>.showModal()`, `popover`, or component portal so they escape `overflow: hidden` and stacking contexts.
- **Side drawer / bottom sheet** for in-context inspection and edits where keeping the background list visible helps.
- **Modal dialog** only for blocking decisions that must resolve before continuing. Never stack two modals — swap step content inside one dialog.
- Modals trap keyboard focus, close via `Escape` + visible close button, and return focus to the trigger element on close.
- **Tooltips** carry short labels or full truncated strings only — never interactive buttons or critical instructions.

---

## 7. Dark Mode Engineering

- Set `color-scheme: light dark` (or active scheme) on `:root` so scrollbars, date pickers, and native selects adapt automatically; still apply explicit background/text tokens on `<select>`/`<option>` for Windows browsers.
- Keep `<meta name="theme-color">` synchronized with the active shell surface.
- Elevate surfaces via lighter OKLCH lightness steps (`+0.03–0.05 L`), not muddy black shadows.
- Disable color transitions momentarily while toggling theme so components flip cleanly together rather than fading unevenly.

---

## 8. One Distinctive Move (Avoiding Generic Kit Slop)

After locking ergonomics and density, apply **one** deliberate craft choice aligned with the product domain:
- a distinctive heading typeface paired with a neutral UI body face;
- a subtly tinted neutral shell (slate, warm stone, pine tint) instead of pure `#ffffff`/`#808080`;
- a bespoke operational data motif (inline timeline bars, sparkline threshold markers, monospace ID chips);
- domain-authentic empty-state graphics.

Self-check: *Hide the logo. Does this feel cleaner, calmer, and more purposefully built than a generic template?*
