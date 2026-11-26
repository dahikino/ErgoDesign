<div align="center">

# ErgoDesign

### A Pure-Skill, Zero-MCP-Server Design & Ergonomics Engine for AI Coding Agents

**Look & feel with real ergonomic discipline — built for dashboards, SaaS tools, admin panels, and mobile apps.**

[![License: MIT](https://img.shields.io/badge/License-MIT-0f172a.svg?style=flat-square)](./LICENSE)
[![Zero MCP Servers](https://img.shields.io/badge/MCP%20Servers-0%20Required-1d4ed8.svg?style=flat-square)](#why-a-pure-skill-instead-of-3-mcp-servers)
[![Zero Dependencies](https://img.shields.io/badge/npm%20Dependencies-0-166534.svg?style=flat-square)](#cli-toolkit-reference)
[![Node 22+](https://img.shields.io/badge/Node.js-22%2B-334155.svg?style=flat-square)](#requirements)
[![Platforms](https://img.shields.io/badge/OS-Linux%20%7C%20macOS%20%7C%20Windows-0f766e.svg?style=flat-square)](#quick-install-linux-macos--windows)
[![Offline Catalog](https://img.shields.io/badge/Offline%20Catalog-1%2C945%20Entries-0369a1.svg?style=flat-square)](#offline-knowledge-inventory)
[![UX Knowledge](https://img.shields.io/badge/UX%20Knowledge-36%20Topics-6d28d9.svg?style=flat-square)](#offline-knowledge-inventory)
[![WCAG 2.2 AA](https://img.shields.io/badge/Accessibility-WCAG%202.2%20AA-15803d.svg?style=flat-square)](#pass-2--product-architecture--ergonomic-build)

[3-Pass Architecture](#the-3-pass-workflow) · [Before vs. After](#before-vs-after-ergodesign) · [Quick Install](#quick-install-linux-macos--windows) · [CLI Toolkit](#cli-toolkit-reference) · [Multi-Agent Matrix](#universal-ai-agent-support) · [Offline Catalog](#offline-knowledge-inventory) · [Attributions](./THIRD_PARTY_NOTICES.md)

<br />

<img src="./assets/social-preview.png" alt="ErgoDesign — 3-Pass Ergonomic UI/UX & Visual QA Skill" width="100%" />

</div>

---

## Why ErgoDesign?

Most AI-generated interfaces fail in predictable ways: generic component-kit defaults, rainbow status badges on healthy dashboards, broken dark-mode contrast on raised cards, misaligned numbers, missing empty/error/loading states, `32px` mobile tap targets buried at the top of the screen, and layouts that only look passable in code because nobody inspected real rendered pixels.

**ErgoDesign** distills the strongest capabilities of three MIT-licensed UI/UX ecosystems—[`redf0x1/ui-ux-pro-mcp`](https://github.com/redf0x1/ui-ux-pro-mcp), [`layoza/layoza`](https://github.com/layoza/layoza), and [`elsahafy/ux-mcp-server`](https://github.com/elsahafy/ux-mcp-server)—into **one unified, self-contained Agent Skill (`SKILL.md` + offline data + zero-dependency Node.js CLI scripts)**.

No MCP server processes. No `npm install`. No context-window bloat.

### Why a Pure Skill Instead of 3 MCP Servers?

| Dimension | 3 Separate MCP Servers | **ErgoDesign (Pure Skill)** |
| :--- | :--- | :--- |
| **Setup & Ops** | 3 server configs, background daemons, client-specific JSON/TOML drift | Single folder symlinked via `./install.sh` |
| **Token Overhead** | 30+ MCP tool schemas injected into every turn | **Progressive disclosure**: loads only the active pass & reference |
| **Offline Catalog** | Requires running MCP stdio processes | **1,945 curated CSV rows + 36 UX JSON bases** bundled locally (~1.7 MB) |
| **Real Pixel QA** | Usually missing or requires heavy Playwright installs | Native Node 22+ **Chrome DevTools Protocol** screenshots + **Android ADB** `48dp` target audits |
| **Agent Portability** | Limited to MCP-capable IDEs | Works across **Antigravity, Claude Code, Codex, Cursor, OpenCode, Windsurf**, plus **Grok / DeepSeek / ChatGPT** via [`PORTABLE_PROMPT.md`](./PORTABLE_PROMPT.md) |

---

## Before vs. After ErgoDesign

<p align="center">
  <img src="./assets/before-after-showcase.png" alt="Before vs After ErgoDesign 3-Pass Ergonomic Pipeline" width="100%" />
</p>

---

## The 3-Pass Workflow

Every UI task moves through three disciplined passes with explicit quality gates:

```mermaid
flowchart LR
    P1["Pass 1: Direction & Tokens\nBM25 Catalog Search\nOKLCH Contrast & Type Scale\nDESIGN.md Contract Lint"]
    P2["Pass 2: Product Architecture\nShell, Density & tnum\n10-State View Matrix\n48dp / 44pt Thumb Ergonomics\nWCAG 2.2 AA & Tool Motion"]
    P3["Pass 3: Ergonomics & Visual QA\n36 UX Knowledge Bases\nStatic Code & Token Audit\nReal Chrome CDP & ADB Screenshots"]
    SHIP["Shipped UI\n0 Blocking Errors\nPixels Verified"]

    P1 -->|"Gate: 0 lint errors\n100% AA light & dark"| P2
    P2 -->|"Gate: All 10 states\n& keyboard flow built"| P3
    P3 -->|"Gate: 0 QA errors\nScreenshots inspected"| SHIP
```

---

### Pass 1 — Direction & Token Contract (`DESIGN.md`)

> *Lock color, contrast, typography, spacing, and density before writing a single component.*

- **Offline BM25 Catalog (`1,945` curated entries)**: Search palettes, Google Font pairings, UI styles, product blueprints, chart recommendations, icons, **12 framework stacks** (`react`, `nextjs`, `vue`, `nuxtjs`, `nuxt-ui`, `svelte`, `html-tailwind`, `shadcn`, `flutter`, `jetpack-compose`, `swiftui`, `react-native`), and **Android M3 / iOS HIG** platform patterns.
- **Perceptual OKLCH Math**: Generate light/dark 50–950 ramps, tinted neutral shells, and WCAG-verified semantic state triples (`bg` / `fg` / `border` for `success`, `warning`, `danger`, `info`, `selected`, `focus`) with exact contrast ratios (`>= 4.5:1` text, `>= 3.0:1` borders & focus rings) across **every** surface.
- **Google-Spec `DESIGN.md` Linter & Differ**: Enforce canonical section order (`Overview → Colors → Typography → Layout → Elevation & Depth → Shapes → Components → Do's and Don'ts`), resolve `{token.path}` references, verify dual-theme contrast automatically, and diff design token versions.

```bash
# 1. Inspect existing project stack, tokens, and shadcn primitive base
node skills/ergo-design/scripts/ux-audit.mjs --inspect .

# 2. Search palettes, typography, and framework guidelines offline
node skills/ergo-design/scripts/search-design.mjs "fintech dashboard dark" --domain color
node skills/ergo-design/scripts/search-design.mjs --stack jetpack-compose "bottom sheet"

# 3. Generate OKLCH light/dark CSS tokens & modular type scale
node skills/ergo-design/scripts/tokens-cli.mjs palette "#2563eb" --css
node skills/ergo-design/scripts/tokens-cli.mjs typescale --base 16 --ratio 1.2 --css

# 4. Validate DESIGN.md contract (0 errors required before Pass 2)
node skills/ergo-design/scripts/tokens-cli.mjs lint DESIGN.md
```

---

### Pass 2 — Product Architecture & Ergonomic Build

> *Built specifically for operational software, dashboards, admin tools, and mobile apps — not marketing hype.*

- **Component Authority**: Detects and respects existing component kits (`shadcn/ui` Radix vs Base UI vs React Aria, Material 3, SwiftUI HIG, Flutter) — composes primitives via tokens instead of forking internals.
- **Density Modes on an 8px / 4px Grid**: Single-attribute `[data-density="comfortable|default|compact"]` switching (`48/40/32px` rows) while guaranteeing interactive hit areas **never** collapse below `48×48dp` (Android), `44×44pt` (iOS), or `24×24px` (WCAG web floor).
- **Neutral-When-Healthy Dashboards & `tnum`**: Healthy metrics stay calm and neutral; semantic hue marks real exceptions only. Every KPI carries period comparison, target, or sparkline context plus freshness timestamp. All tabular numbers use `font-variant-numeric: tabular-nums` and right-alignment.
- **Mandatory 10-State View Matrix**: First-use empty, no-results empty, cleared empty, layout-matched loading skeleton (`CLS = 0`), partial failure, blocking error, offline/stale, permission denied, sparse (1–3 items), and dense (stress-tested long strings & large lists).
- **Mobile Thumb-Zone Ergonomics**: `3–5` labeled bottom tabs, bottom-third primary actions, modal bottom sheets for short tasks, safe-area / edge-to-edge insets, `>= 16px` inputs (no iOS zoom), and tap alternatives for every swipe/drag gesture (WCAG 2.5.7).
- **WCAG 2.2 AA & Restrained Tool Motion**: `120ms / 200ms / 280ms` timing tokens, `0%` overshoot, compositor-only `transform`/`opacity` transitions, `scroll-padding-top` against sticky focus obscuration (WCAG 2.4.11), persistent `aria-live="polite"` announcements, and strict `prefers-reduced-motion: reduce` parity.

---

### Pass 3 — Ergonomics Audit & Real Rendered Screenshot QA

> *Code review alone hides clipped labels, noisy contrast, cramped density, and awkward thumb reach.*

- **36 Offline UX Knowledge Bases**: Instant BM25 search across Nielsen's 10 Usability Heuristics, WCAG 2.1/2.2, mobile thumb zones, cognitive load, neurodiversity, error microcopy, dark mode, forms, data visualization, SaaS patterns, ethical design & dark patterns, and UX metrics.
- **Cross-Platform Static Code & Token-Drift Audit**: Scans HTML, JSX/TSX, CSS/SCSS, Vue, Svelte, Kotlin Jetpack Compose (`.kt`), Dart Flutter (`.dart`), and SwiftUI (`.swift`) for accessibility defects, missing `tabular-nums`, `transition: all`, missing `prefers-reduced-motion`, `< 48dp` Android targets, dark patterns, and unregistered hex colors drifting from `DESIGN.md`.
- **Real Headless Chromium Visual QA (Zero npm Dependencies)**: Drives your local Chrome/Chromium directly over native Node 22+ CDP across **Desktop (`1440×900`)**, **Tablet (`768×1024`)**, **Mobile (`375×812` + above-the-fold)**, **Dark Mode**, and **Reduced Motion**, measuring real computed contrast, horizontal overflow, clipped text, WCAG 2.5.8 target sizes, WCAG 2.4.11 sticky-bar focus obscuration, broken images, and console errors — while saving crisp PNG screenshots for visual review.
- **Real Android Device / Emulator Capture (`ADB`)**: Captures actual phone screenshots via `adb exec-out screencap` and parses `uiautomator dump` bounds in real `dp` units to flag any clickable Android control below `48×48dp` or missing TalkBack labels.

```bash
# Query UX heuristics & ergonomic knowledge offline
node skills/ergo-design/scripts/search-design.mjs --ux "nielsen heuristics error prevention"
node skills/ergo-design/scripts/search-design.mjs --ux-read mobile-patterns --compact

# Static code + DESIGN.md token-drift audit
node skills/ergo-design/scripts/ux-audit.mjs src/ --design DESIGN.md

# Real rendered Chromium screenshots + live DOM/contrast/overflow/target-size audit
node skills/ergo-design/scripts/visual-qa.mjs http://localhost:3000 --out .ergo-qa --dark --reduced-motion

# Real Android phone/emulator screenshot + 48dp touch-target bounds audit
node skills/ergo-design/scripts/mobile-capture.mjs --out .ergo-qa/android --name dashboard --audit-targets
```

---

## Quick Install (Linux, macOS & Windows)

### Requirements
- **Node.js `22+`** (runs the installer and all CLI scripts identically on Linux, macOS, and Windows — zero `npm install`)
- **Chrome / Chromium / Edge** (only for `visual-qa.mjs` browser screenshots; auto-detected on Linux, macOS, and Windows, or set `ERGO_CHROME`)
- **`adb`** (optional — only for `mobile-capture.mjs` Android device audits; auto-detects `ANDROID_HOME` / default SDK paths on all 3 OSes)

### Universal Install (Works on Linux, macOS & Windows)

```bash
git clone https://github.com/dahikino/ErgoDesign.git
cd ErgoDesign
node install.mjs --all
```

> **Windows note**: `install.mjs` uses **NTFS directory junctions** on Windows (works without Administrator rights or Developer Mode) and automatically falls back to recursive copy if linking is restricted. The repository contains **zero Git symlinks**, so standard Windows `git clone` works out of the box.

Native shell wrappers are also included if you prefer them:

```bash
# Linux / macOS / WSL
./install.sh --all
```

```powershell
# Windows PowerShell
.\install.ps1 --all
```

### Targeted or Project-Local Install

```bash
node install.mjs --antigravity           # ~/.gemini/config/skills/ergo-design
node install.mjs --agents                # ~/.agents/skills/ergo-design (Open Agents Standard)
node install.mjs --claude                # ~/.claude/skills/ergo-design
node install.mjs --codex                 # ~/.codex/skills/ergo-design
node install.mjs --cursor                # ~/.cursor/skills/ergo-design
node install.mjs --opencode              # ~/.config/opencode/skills/ergo-design (or %APPDATA%\opencode\skills)
node install.mjs --windsurf              # ~/.codeium/windsurf/skills/ergo-design
node install.mjs --project /path/to/app  # Project-local .agents/skills/ergo-design (add --copy to vendor)
node install.mjs --uninstall --all       # Cleanly remove all global installations
```

---

## Universal AI Agent Support

ErgoDesign follows the open **`SKILL.md`** progressive-disclosure standard so every modern coding agent loads the exact same skill, references, and CLI tools — and provides a copy-paste prompt pack for chat-only LLMs.

| AI Environment | Integration Method | Discovery Path | CLI Scripts Supported |
| :--- | :--- | :--- | :---: |
| **Google Antigravity** | `node install.mjs --antigravity` or `--agents` | `~/.gemini/config/skills/ergo-design` & `.agents/skills/` | Yes |
| **Claude Code** | `node install.mjs --claude` | `~/.claude/skills/ergo-design` | Yes |
| **OpenAI Codex** | `node install.mjs --codex` or `--agents` | `~/.codex/skills/ergo-design` & `.agents/skills/` | Yes |
| **Cursor** | `node install.mjs --cursor` or `--agents` | `~/.cursor/skills/ergo-design` & `.agents/skills/` | Yes |
| **OpenCode / Windsurf** | `node install.mjs --opencode` / `--windsurf` | `~/.config/opencode/skills/` (`%APPDATA%\opencode\skills`) & `~/.codeium/windsurf/skills/` | Yes |
| **Grok, DeepSeek, ChatGPT, Claude Web, Gemini Web** | Copy [`PORTABLE_PROMPT.md`](./PORTABLE_PROMPT.md) into System / Project Instructions | N/A (portable prompt) | Prompt-only |

---

## CLI Toolkit Reference

All scripts live in [`skills/ergo-design/scripts/`](./skills/ergo-design/scripts/) and support `--help` and `--json` for machine-readable pipelines.

| Script | Pass | Key Capabilities |
| :--- | :---: | :--- |
| [`search-design.mjs`](./skills/ergo-design/scripts/search-design.mjs) | 1 & 3 | Zero-dep BM25 search across 1,945 catalog entries (`--domain`, `--stack`, `--platform`) and 36 UX knowledge bases (`--ux`, `--ux-list`, `--ux-read`, `--stats`) |
| [`tokens-cli.mjs`](./skills/ergo-design/scripts/tokens-cli.mjs) | 1 | `contrast` (Hex/RGB/HSL/OKLCH WCAG math), `palette` (OKLCH 50–950 + verified light/dark semantic triples), `typescale`, `lint` (`DESIGN.md` contract + 40-pair contrast check), `diff` |
| [`ux-audit.mjs`](./skills/ergo-design/scripts/ux-audit.mjs) | 2 & 3 | `--inspect` (stack/shadcn/token detector), multi-framework static auditor (HTML/JSX/TSX/CSS/Vue/Svelte/Compose/Flutter/SwiftUI), `--design` token-drift check, `--metrics` (SUS/NPS/Task Success) |
| [`visual-qa.mjs`](./skills/ergo-design/scripts/visual-qa.mjs) | 3 | Headless Chromium CDP multi-viewport screenshotter (`1440`/`768`/`375` + `--dark` + `--reduced-motion`) & live DOM contrast/overflow/clip/target-size/focus-obscuration auditor |
| [`mobile-capture.mjs`](./skills/ergo-design/scripts/mobile-capture.mjs) | 3 | Android ADB lossless screen capture, display `dp` metrics, and `uiautomator` clickable-node `< 48dp` & TalkBack label audit (`--audit-targets`) |

---

## Offline Knowledge Inventory

Verified directly by `node skills/ergo-design/scripts/search-design.mjs --stats`:

| Category | Coverage | Entries |
| :--- | :--- | :---: |
| **Design Domains** | `colors` (119), `typography` (74), `styles` (103), `products` (116), `charts` (36), `icons` (175), `landing` (75), `prompts` (39), `ux-guidelines` (170) | **907** |
| **Framework Stacks** | `react` (69), `nextjs` (68), `shadcn` (60), `html-tailwind` (73), `vue` (57), `nuxtjs` (58), `nuxt-ui` (50), `svelte` (61), `flutter` (92), `jetpack-compose` (70), `swiftui` (78), `react-native` (80) | **816** |
| **Mobile Platforms** | `android` Material 3 (112), `ios` Human Interface Guidelines (110) | **222** |
| **UX Knowledge Bases** | Nielsen's 10 heuristics, WCAG 2.1/2.2, mobile patterns, dark mode, error messages, microcopy, forms, data viz, design tokens, cognitive load & neurodiversity, ethical design & dark patterns, SaaS, fintech, healthcare, AI/ML UX, PWA, i18n, performance, and 18 more | **36 JSON bases** |
| **Total Bundled Offline** | **~1.7 MB total — zero network calls required** | **1,945 rows + 36 KBs** |

---

## Repository Structure

```text
ErgoDesign/
├── README.md                              # Project documentation & workflow guide
├── PORTABLE_PROMPT.md                     # Self-contained prompt for Grok, DeepSeek, ChatGPT, Web LLMs
├── install.mjs                            # Cross-platform installer (Linux, macOS, Windows — NTFS junctions)
├── install.sh                             # Linux / macOS shell wrapper
├── install.ps1                            # Windows PowerShell wrapper
├── .gitattributes                         # Cross-OS line-ending guarantees (LF for .sh/.mjs, CRLF for .ps1)
├── LICENSE                                # MIT License
├── THIRD_PARTY_NOTICES.md                 # Full MIT attributions for all 3 upstream projects
└── skills/
    └── ergo-design/
        ├── SKILL.md                       # Progressive-disclosure 3-Pass orchestrator
        ├── data/
        │   ├── catalog/                   # 23 curated CSV datasets (1,945 rows)
        │   └── ux-knowledge/              # 36 structured UX knowledge JSON files
        ├── references/                    # Focused on-demand guides per pass & platform
        │   ├── pass-1-design-tokens.md
        │   ├── design-md-template.md
        │   ├── pass-2-product-ui.md
        │   ├── pass-2-tables-forms-viz.md
        │   ├── pass-2-mobile-ergonomics.md
        │   ├── pass-2-a11y-motion.md
        │   └── pass-3-ergonomics-audit.md
        └── scripts/                       # Zero-dependency Node.js (.mjs) CLI toolkit
            ├── lib/                       # csv.mjs, bm25.mjs, color.mjs, cdp.mjs
            ├── search-design.mjs
            ├── tokens-cli.mjs
            ├── ux-audit.mjs
            ├── visual-qa.mjs
            └── mobile-capture.mjs
```

---

## Credits & License

ErgoDesign is released under the **[MIT License](./LICENSE)** and builds upon the open-source work of three MIT-licensed projects (full notices preserved in [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)):

- **[`redf0x1/ui-ux-pro-mcp`](https://github.com/redf0x1/ui-ux-pro-mcp)** (MIT) — Curated design CSV datasets, framework stack guidelines, and BM25 search architecture.
- **[`layoza/layoza`](https://github.com/layoza/layoza)** (MIT) — Product UI engineering philosophy, `DESIGN.md` contract principles, WCAG 2.2 / tool-motion specs, and zero-dependency Chrome DevTools Protocol client.
- **[`elsahafy/ux-mcp-server`](https://github.com/elsahafy/ux-mcp-server)** (MIT) — 36 structured UX knowledge JSON bases and heuristic/ergonomic audit concepts.
