# Pass 2 — Mobile Ergonomics (Android / Compose, iOS / SwiftUI, Flutter & React Native)

Load this reference for any mobile app, responsive web app (`< 768px`), PWA, Jetpack Compose, SwiftUI, Flutter, or React Native build. For framework-specific code patterns, also query:

```bash
node <skill-dir>/scripts/search-design.mjs --stack jetpack-compose "<topic>"
node <skill-dir>/scripts/search-design.mjs --stack swiftui "<topic>"
node <skill-dir>/scripts/search-design.mjs --stack flutter "<topic>"
node <skill-dir>/scripts/search-design.mjs --stack react-native "<topic>"
node <skill-dir>/scripts/search-design.mjs --platform android "<topic>"
node <skill-dir>/scripts/search-design.mjs --platform ios "<topic>"
```

---

## 1. Thumb-Zone Ergonomics & One-Handed Reach

Hold a modern phone (`6.1"–6.7"`) in one hand:
- **Natural thumb zone (bottom third)**: place primary navigation (`3–5` bottom tabs), primary CTA (sticky bottom button or FAB), search trigger, and action sheets here.
- **Stretch zone (middle)**: scrollable content, cards, filter chips, and secondary inline actions.
- **Hard-to-reach zone (top third)**: passive title, back navigation, read-only status indicators, and rarely used overflow settings — **never bury frequent actions or primary form submit buttons at the top-right corner**.

### Bottom Sheets Over Full-Screen Modals
- Use **modal bottom sheets** (with drag handle + explicit close button/tap-scrim dismiss) for short tasks: filters, sort pickers, row actions, quick confirmations, and single-field edits.
- Use **full-screen routes/sheets** only for long multi-field creation flows or focused reading/media tasks.
- Always respect keyboard insets (`imePadding()` in Compose, `KeyboardAvoidingView` in RN, `resizeToAvoidBottomInset` in Flutter, `interactive-widget=resizes-content` on web) so the focused input and its Submit CTA never hide behind the software keyboard.

---

## 2. Touch Targets, Spacing & Safe Areas

| Platform | Minimum Touch Target | Recommended Gap Between Targets | Typography Scaling |
| :--- | :--- | :--- | :--- |
| **Android (Material 3 / Compose)** | **`48 × 48 dp`** | `>= 8 dp` | `sp` (respects system font scale up to 200%) |
| **iOS (HIG / SwiftUI)** | **`44 × 44 pt`** | `>= 8 pt` | Dynamic Type (`Font.body`, `.title3`, etc.) |
| **Flutter** | **`48 × 48` logical px** (`kMinInteractiveDimension`) | `>= 8` logical px | `MediaQuery.textScalerOf(context)` |
| **React Native** | **`48 × 48` (Android) / `44 × 44` (iOS)** + `hitSlop` | `>= 8` px | `allowFontScaling={true}` (default) |
| **Mobile Web (`<= 768px`)** | **`44 × 44` CSS px** (`48px` ideal; `24px` WCAG floor) | `>= 8` px | `rem` units; inputs `>= 16px` |

### Safe Areas & Edge-to-Edge Layout
- **Web / PWA**: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` and apply `env(safe-area-inset-top|bottom|left|right)` to fixed headers, bottom nav bars, FABs, and bottom sheets. Never set `user-scalable=no` or `maximum-scale=1`.
- **Android (Compose)**: enable `enableEdgeToEdge()`, apply `Modifier.windowInsetsPadding(WindowInsets.safeDrawing)` or `Scaffold` `innerPadding` + `navigationBarsPadding()` on bottom sheets.
- **iOS (SwiftUI)**: extend background surfaces into safe areas (`.ignoresSafeArea()`), keep interactive controls inside safe areas, respect Dynamic Island / home indicator clearance.
- **Flutter**: wrap root chrome with `SafeArea` (or `Scaffold` bars) and test both gesture navigation bar and 3-button Android nav bar.

---

## 3. Navigation & Gesture Fallbacks

- **Bottom navigation bar**: strictly `3–5` top-level destinations, each with **icon + short text label** (never icon-only mystery navigation). Extra destinations fold into a `"More"` tab or drawer.
- **No gesture-only actions (WCAG 2.5.7)**: every swipe-to-delete, swipe-to-archive, pull-to-refresh, long-press menu, or drag-to-reorder MUST have an accessible single-tap alternative (visible row menu button, explicit Refresh button/action, `"Move up / Move down"` menu options).
- **Back predictability**: Android predictive back gesture and iOS left-edge swipe back must never conflict with horizontal carousels or custom drawers.

---

## 4. Platform-Native Fidelity

### Android / Jetpack Compose (Material 3)
- Use `MaterialTheme.colorScheme` semantic roles (`surface`, `surfaceContainerLow/High`, `onSurface`, `primary`, `errorContainer`/`onErrorContainer`) rather than hardcoded `Color(0xFF...)`.
- Rely on **tonal elevation** (`surfaceContainer*`) in dark mode for crisp hierarchy.
- Provide `Modifier.minimumInteractiveComponentSize()` on small icon buttons (`IconButton` defaults to `48dp`), plus `contentDescription` on meaningful icons (`null` for decorative icons) and `Modifier.semantics(mergeDescendants = true)` on composite list rows.
- Support `Tabular Figures` via `fontFeatureSettings = "tnum"` on numeric `TextStyle`s.

### iOS / SwiftUI (HIG)
- Use semantic system/asset colors (`Color.primary`, `.secondary`, `.background`) and Dynamic Type text styles so `200%` text scaling reflows cleanly without clipping.
- Apply `.monospacedDigit()` on KPI numbers, prices, and timers.
- Provide `.accessibilityLabel(...)` on icon-only controls and respect `@Environment(\.accessibilityReduceMotion)`.

### Flutter
- Use `Theme.of(context).colorScheme` (`ColorScheme.fromSeed` or explicit contrast-verified `ColorScheme` matching `DESIGN.md`).
- Set `fontFeatures: [FontFeature.tabularFigures()]` on numeric `TextStyle`s.
- Wrap custom gesture detectors in `Semantics(button: true, label: ...)` and enforce `minWidth: 48, minHeight: 48`.
- Check `MediaQuery.disableAnimationsOf(context)` to honor reduced motion.

### React Native
- Use `hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}` when compact icons have smaller visual footprints than `48×48`.
- Set `fontVariant: ['tabular-nums']` on numeric `Text` elements.
- Always declare `accessibilityRole`, `accessibilityLabel`, and `accessibilityState` on custom `Pressable` controls, and respect `AccessibilityInfo.isReduceMotionEnabled()`.

---

## 5. Mobile-Specific Ergonomic Pitfalls to Eliminate

- Tiny close (`×`) icons in top-right sheet corners (`< 44px`).
- Dense desktop tables crammed into `375px` causing page-level horizontal scroll.
- Non-sticky submit buttons buried below long scrolled forms without bottom action visibility.
- Toast notifications floating over bottom navigation tabs or blocking the primary CTA.
- Missing haptic restraint: reserve light haptics for discrete state commits (toggle, destructive confirm, pull-refresh threshold) — never buzz on routine scrolling or every tap.
