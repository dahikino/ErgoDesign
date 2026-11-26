# Pass 2 — Tables, Forms, Settings & Dashboards / Data Visualization

Load this reference whenever building data tables, filter toolbars, forms, settings screens, KPI dashboards, or charts.

---

## 1. Data Tables & Lists

### Choose the Right Markup Pattern First
| Use Case | Markup | Keyboard Contract |
| :--- | :--- | :--- |
| Standard data display with links/buttons in cells | Semantic `<table>`, `<caption>`, `<th scope="col\|row">` | Standard `Tab` through interactive controls |
| Selectable record list | `<table>` + labelled row checkboxes (`aria-label="Select INV-2041"`) | `Tab` to control, `Space` toggles, `Shift+Click` range |
| Spreadsheet / inline cell editing | `role="grid"` | Full WAI-ARIA Grid APG (single tab stop, arrows, Home/End, Enter/F2 edit, Esc cancel). **Never ship a half-implemented `role="grid"`.** |

### Table Anatomy Checklist
- **Toolbar**: debounced search (`200–300ms`), active filters as removable chips, column visibility toggle, density toggle, export action. Sync query/filters/sort/page to the URL.
- **Sticky header & frozen first column**: `position: sticky; top: var(--topbar-h)`. Sortable columns place a `<button>` inside `<th>` and set `aria-sort="ascending|descending"` only on the active column. When scrolling horizontally, freeze the primary identifier column with a subtle divider shadow that appears only while scrolled.
- **Truncation & copyable IDs**: apply `min-width: 0` + `text-overflow: ellipsis`, keeping full text reachable via tooltip/drawer. **Never truncate IDs or tokens users need to copy** — add an inline Copy button with `"Copied"` feedback.
- **Empty cells**: render `—` with screen-reader context (`aria-label="No value"`).
- **Bulk selection**: header checkbox supports 3 states (`unchecked`, `indeterminate`, `checked`) and distinguishes `"Select all on page"` vs `"Select all 1,284 records"`. Swap the toolbar in-place (zero layout shift) with a bulk bar (`"N selected"`, bulk actions, `"Clear"`).
- **Row actions**: keyboard-focusable row (`Enter` opens detail) + explicit per-row menu button (`aria-label="Actions for INV-2041"`).
- **Large datasets (`> 200` rows)**: virtualize with fixed `--row-h` (preserving `aria-rowcount` / `aria-rowindex`) or paginate cleanly (`25 / 50 / 100`) with persistent `"1–50 of 1,284"` range indicator announced politely.

### Tables Below `768px` (No Page-Level Horizontal Scroll at `375px`)
Pick one strategy based on user scanning behavior:
1. **Priority columns**: show identifier + 1–2 critical metrics, move remaining fields into row detail drawer/sheet, constrain any overflow strictly inside the table wrapper with a clear scroll cue.
2. **Stacked card list**: transform each row into a compact card (title line, 2–3 key/value pairs, status pill, one primary action); move sort/filter controls into a bottom sheet.

---

## 2. Forms & Validation

### Field Ergonomics & Input Semantics
| Data | `type` | `inputmode` | `autocomplete` |
| :--- | :--- | :--- | :--- |
| Email | `email` | *(implied)* | `email` |
| Phone | `tel` | *(implied)* | `tel` |
| OTP / 2FA | `text` | `numeric` | `one-time-code` |
| Currency / Amount | `text` | `decimal` | `off` or `transaction-amount` |
| Postal code | `text` | `text` / `numeric` | `postal-code` |
| New password | `password` | — | `new-password` |
| Search | `search` | — | `off` |

- **Single-column layout** by default (pair only closely related short fields like City + Postal Code).
- **Visible `<label>` above every field** — placeholders show format examples (`"e.g. 2026-03-15"`), never replace labels.
- **Mark the minority**: if 9 of 10 fields are required, mark the 1 optional field `"(Optional)"` instead of cluttering every label with `*`.
- **Validation timing**: validate format **on blur**, full validation **on submit**, and clear errors immediately as soon as the user fixes the value. Never scream an error while the user is still typing in an empty field.
- **Actionable error copy**: explain *how to fix it* (`"Enter a date after March 1"`) linked via `aria-describedby` and `aria-invalid="true"`. On failed submit, focus the first invalid field (plus an error summary banner on long forms).
- **Submit button behavior**: keep enabled until clicked (so users can trigger inline validation feedback), then set `disabled` + `aria-busy="true"` + `"Saving…"` to block double submits.
- **Never fight the browser**: never disable paste, never break password managers (stable `id`/`name`), always provide a password visibility toggle, keep mobile inputs `>= 16px`, and set `enterkeyhint`.
- **Multi-step forms (`>= 3` steps)**: show step progress, preserve drafts, warn on unsaved navigation, and never re-ask for data already entered (WCAG 3.3.7).

### Settings Pages — Pick ONE Save Model
Never mix autosave and Save/Cancel on the same screen:
- **Autosave model**: toggles/selects save immediately; text fields save on blur; display `"Saved · 14:32"` near the section; revert cleanly with inline error if the request fails.
- **Explicit save model**: sticky footer with `Save` (primary) and `Cancel` appears when dirty + unsaved-changes leave guard.
- Isolate irreversible actions (delete workspace, revoke API keys) in a separated **Danger Zone** with explicit type-to-confirm.

---

## 3. Dashboards & Data Visualization (Neutral-When-Healthy)

### Dashboard Layout Rules
- **Single-screen operational core**: primary KPIs and exception queues fit within one `1440×900` desktop viewport without mandatory scrolling; secondary breakdowns live behind drill-down clicks.
- **Reading priority**: top-left holds the highest-priority metric; group related charts under one shared date-range & filter bar.
- **No bare KPI numbers**: every KPI tile pairs a label, tabular value (`>= 24px`), and **context** — period delta with sign + direction (`"+4.2% vs last 7d"`), target benchmark, or compact sparkline.
- **Neutral-when-healthy (color marks exceptions only)**: healthy KPIs stay crisp neutral ink on neutral surfaces. Apply `warning` / `danger` tokens **only** when a metric crosses a visible threshold.
- **Freshness & scope**: always display active time range and data freshness (`"Last 30 days · Updated 2 min ago"`).
- **Per-tile resilience**: every dashboard tile handles its own loading skeleton, empty state, and error retry without collapsing the grid.

### Chart Selection by Analytical Question
| Question | Best Chart | Avoid |
| :--- | :--- | :--- |
| Change over time | Line (single-series area) | Bar charts for 30+ timestamps |
| Magnitude comparison | Sorted bar (horizontal for long labels) | Pie, radar |
| Part-to-whole (`<= 5` segments) | Stacked bar / 100% bar | Pie `> 5` slices, KPI stuffed inside donut |
| Part-to-whole (`> 5` segments) | Sorted bar + `"Other"` | Treemap for exact value reading |
| Distribution | Histogram, strip plot, box plot | Mean alone without spread |
| Relationship / correlation | Scatter plot (+ optional trendline) | Dual-axis line charts |
| Progress vs target | Bullet chart / bar with target rule | Gauges, speedometers, 3D dials |
| Funnel / stage drop-off | Horizontal funnel bars or Sankey | Tapered shapes without value axis |
| Tile trend preview | Axis-free sparkline with end label | Cramped mini bar chart with axes |
| Exact lookup matters | Table with subtle in-cell bars | Decorative chart |

### Chart Craft & Accessibility
- **Palette discipline**: max 7 categorical hues in the same perceptual lightness band; verify color-vision deficiency safety (protanopia, deuteranopia, tritanopia) and pair hue with direct label, dash pattern, or point marker. Never reuse `danger`/`success` semantic hues as generic series colors. Every series stroke/fill meets `>= 3:1` against chart background in both light and dark modes.
- **Honest axes**: bars and areas always start at `0`. Line charts may zoom when the axis baseline is clearly marked. Use `4–6` rounded ticks (`Intl.NumberFormat({ notation: "compact" })`), put units in the axis title, never rotate labels diagonally (abbreviate or make the bar chart horizontal).
- **Direct labeling**: label line ends and bars directly when space allows; use a top legend in series order only when labels collide.
- **Keyboard & screen-reader parity**: tooltips trigger on both hover and keyboard focus (full precision value + unit + date), arrow keys traverse points, `Esc` closes tooltips. Every chart includes an accessible name, a one-sentence plain-text takeaway, and a collapsible `<table>` data fallback (`<details>` or toggle).
- **Large series (`10k+` points)**: downsample (LTTB) and render via Canvas/WebGL with paginated table fallback.
