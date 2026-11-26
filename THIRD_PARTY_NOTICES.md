# Third-Party Notices and Attributions

ErgoDesign synthesizes curated design catalogs, product UI engineering guidelines, UX knowledge bases, and Chrome DevTools Protocol helpers from three MIT-licensed open-source projects. Each upstream project's copyright and license terms are preserved below.

---

## 1. `redf0x1/ui-ux-pro-mcp`

- **Repository**: https://github.com/redf0x1/ui-ux-pro-mcp
- **License**: MIT License
- **Copyright**: Copyright (c) 2026 redf0x1
- **Used in ErgoDesign**:
  - Curated CSV design datasets in `skills/ergo-design/data/catalog/` (colors, typography, UI styles, products, charts, icons, landing patterns, prompts, UX guidelines, 12 framework stacks, Android & iOS platform guidelines).
  - Domain keyword expansion and BM25 search architecture adapted into `skills/ergo-design/scripts/lib/bm25.mjs` and `skills/ergo-design/scripts/search-design.mjs`.

```text
MIT License

Copyright (c) 2026 redf0x1

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 2. `layoza/layoza`

- **Repository**: https://github.com/layoza/layoza
- **License**: MIT License
- **Copyright**: Copyright (c) 2026 Layoza Contributors
- **Used in ErgoDesign**:
  - Product UI architecture concepts (`layoza-design-system`, `layoza-product-ui`, `layoza-accessibility`, `layoza-animations`, `layoza-visual-qa`), canonical `DESIGN.md` token contract principles, density token modes, per-view 10-state matrix, neutral-when-healthy dashboard guidance, WCAG 2.2 AA engineering rules, and tool-motion token ranges distilled in `skills/ergo-design/references/`.
  - Minimal zero-dependency Chrome DevTools Protocol client adapted from `scripts/lib/cdp.mjs` into `skills/ergo-design/scripts/lib/cdp.mjs`.
  - Note: Apache-2.0 sub-skills from `layoza/layoza` (`layoza-art-direction`, `layoza-discovery-audit`, `layoza-refine`) were intentionally not copied into ErgoDesign.

```text
MIT License

Copyright (c) 2026 Layoza Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 3. `elsahafy/ux-mcp-server`

- **Repository**: https://github.com/elsahafy/ux-mcp-server
- **License**: MIT License
- **Copyright**: Copyright (c) 2025-2026 Ibrahim Elsahafy
- **Used in ErgoDesign**:
  - Structured UX knowledge JSON files in `skills/ergo-design/data/ux-knowledge/` (Nielsen's 10 heuristics, WCAG guidelines, mobile patterns, dark mode, error messages, microcopy, forms, data visualization, ethical design & dark patterns, neurodiversity, SaaS patterns, UX analytics & metrics, and more).
  - Heuristic audit, dark pattern detection, UX metrics calculation, and accessibility/responsive check concepts expanded into `skills/ergo-design/scripts/ux-audit.mjs` and `skills/ergo-design/references/pass-3-ergonomics-audit.md`.

```text
MIT License

Copyright (c) 2025-2026 Ibrahim Elsahafy

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
