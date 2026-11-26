# Pass 2 — Accessibility (WCAG 2.2 AA) & Tool Motion System

Load this reference when engineering keyboard flows, ARIA semantics, async announcements, and UI micro-interactions.

---

## 1. Non-Negotiable WCAG 2.2 AA Floor

### Contrast & Visual Clarity
- **SC 1.4.3 Contrast (Minimum)**: body text (`< 18pt` / `< 14pt bold`) `>= 4.5:1`; large text `>= 3.0:1`.
- **SC 1.4.11 Non-text Contrast**: UI control boundaries (inputs, checkboxes, toggle tracks), meaningful icons, focus indicators, and chart graphics `>= 3.0:1` against adjacent surfaces in **both** light and dark themes.
- **SC 1.4.1 Use of Color**: never convey status, error, or negative deltas by hue alone — always pair with text, icon, pattern, or sign (`-12.4%`).
- **SC 1.4.4 / 1.4.10 Reflow & Zoom**: readable and usable at `200%` text zoom and `320px` CSS width with zero horizontal scrolling of primary content.

### Keyboard & Focus (Including WCAG 2.2 Additions)
- **SC 2.1.1 Keyboard**: every interactive flow works via `Tab`, `Shift+Tab`, `Enter`, `Space`, `Arrow` keys, and `Escape` using native `<button>`, `<a href>`, `<input>`, `<select>`. Never attach `onClick` to a `<div>` or `<span>` as a substitute for a button.
- **SC 2.4.7 Focus Visible**: never strip focus rings with `outline: none` unless replaced by an explicit high-contrast `:focus-visible` indicator (`outline: 2px solid var(--focus-ring); outline-offset: 2px`, `>= 3:1` contrast).
- **SC 2.4.11 Focus Not Obscured (WCAG 2.2 AA)**: a focused control must never be hidden behind a sticky header, bottom bar, cookie banner, or toast. Set `scroll-padding-top` and `scroll-padding-bottom` to match sticky chrome heights.
- **SC 2.5.7 Dragging Movements (WCAG 2.2 AA)**: every drag interaction (kanban cards, list reorder, range sliders, map panning) has a single-pointer/keyboard alternative (`Move up`, `Move down`, `Move to…`, click-to-set).
- **SC 2.5.8 Target Size Minimum (WCAG 2.2 AA)**: interactive hit areas `>= 24×24` CSS px on desktop web (`>= 44×44pt` iOS, `>= 48×48dp` Android), or `24px` non-overlapping target spacing.
- **SC 3.3.7 Redundant Entry (WCAG 2.2 A)**: auto-fill or offer selection of data already supplied in the same session.
- **SC 3.3.8 Accessible Authentication (WCAG 2.2 AA)**: never block paste in password/OTP fields; support password managers, passkeys, magic links, or `autocomplete="one-time-code"`; avoid cognitive puzzles.
- **SC 2.2.2 Pause, Stop, Hide**: any auto-updating ticker, live feed, carousel, or loop lasting `> 5s` must include a visible Pause/Stop control.

### Async Updates & ARIA Hygiene
- **Persistent live region**: mount one `<div aria-live="polite" aria-atomic="true" class="sr-only">` per view *before* async updates occur; announce filter result counts (`"24 orders"`), save confirmations (`"Saved"`), and undoable actions (`"3 items deleted. Undo available."`). Debounce rapid updates (~`500ms`).
- **Blocking alerts only**: reserve `role="alert"` / `aria-live="assertive"` strictly for critical errors that block completion.
- **Loading regions**: set `aria-busy="true"` on updating panels; do not yank keyboard focus unexpectedly unless the user explicitly navigated to new content.
- **Automated vs Manual boundary**: automated scripts catch contrast, missing labels, broken headings, target size, and overflow; always perform a manual keyboard pass (`Tab`, `Enter`, `Esc`, arrows) across the primary user journey.

---

## 2. Tool / Product UI Motion System

For dashboards, admin tools, and productivity apps, motion serves **spatial orientation and state feedback** — never entertainment.

### Core Motion Tokens (`Tool / Product UI` Personality)
| Token | Value | Use |
| :--- | :--- | :--- |
| `--dur-quick` | `120ms` | Hover, press, checkbox/toggle, focus state |
| `--dur-std` | `200ms` | Dropdowns, popovers, tab indicator, inline row expand |
| `--dur-slow` | `280ms` | Side drawers, modal dialogs, mobile bottom sheets |
| `--ease-sig` | `cubic-bezier(0.22, 1, 0.36, 1)` | Primary ease-out for entrances and state changes (`0%` overshoot) |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Exits run ~70% of entrance duration and accelerate out |

### Motion Rules
1. **Animate compositor properties only**: transition `transform` and `opacity`. Never write `transition: all` and never animate `width`, `height`, `top`, `left`, or `margin` (causes layout thrashing).
2. **Interruptible by default**: use CSS transitions or retargetable springs for any control the user can click repeatedly (tabs, toggles, drawers, toasts). Reserve keyframe animations strictly for one-shot events.
3. **Origin follows the trigger**: menus and popovers scale subtly (`0.96 → 1`) from their anchor (`transform-origin` at the trigger); dialogs scale from center; bottom sheets slide from the bottom edge.
4. **Zero decorative app-shell choreography**: no scroll-triggered reveals, parallax backgrounds, or staggered card entrances inside dashboards and work screens.
5. **Anti-flicker loader timing**: wait `150–300ms` before displaying a spinner/skeleton; once shown, hold for `>= 300–500ms` so fast requests never flash white/skeleton noise.
6. **Instant tooltip sibling switching**: delay the first tooltip (`300–500ms`); once open, moving across adjacent toolbar icons opens sibling tooltips immediately with `0ms` animation until the pointer leaves the group.
7. **Reduced motion (`prefers-reduced-motion: reduce`)**:
   - Replace spatial translations, scales, and zooms with instant state swaps or a brief opacity fade (`<= 150ms`).
   - Never hide text behind a motion reveal that stalls under reduced motion.
   - Respect `AccessibilityInfo.isReduceMotionEnabled` (RN), `MediaQuery.disableAnimationsOf` (Flutter), `@Environment(\.accessibilityReduceMotion)` (SwiftUI), and system animator duration scale (Android).
