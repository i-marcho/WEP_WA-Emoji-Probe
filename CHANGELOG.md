# Changelog – WEP - WA-Emoji-Probe

All notable changes, milestones, and breakthroughs in the creation of `WEP_WA-Emoji-Probe.user.js` and the authentic WhatsApp Web emoji datasets (`.wep.tsv`) are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

---

## [1.0.3] – Edge-Case Hardening & HUD Snapshot Polish

### Added
- Re-clamps the dragged HUD position automatically on `window.resize` so it cannot disappear off-screen when resizing the browser window.
- Explicit error message when `waTrie.getMatches` is unavailable in `CLDR Direct` mode instead of silently falling back.

### Changed
- Removed the unused `skipDedup` parameter and `prepareExportHits()` wrapper, documenting the `0.618` golden-ratio split heuristic.
- Avoided fetching `En` CLDR unnecessarily during isolated single-language `CLDR Direct` runs (still fetched when `selectedLang === 'En'` or in `Prefix-Split DFS`).
- Removed the `ALL_LANGUAGES.length > 2` guard in bundle discovery, added an abort check after `fetchDictionary(selectedLang)`, and extended `URL.revokeObjectURL` delay from `2s` to `15s`.
- Canvas snapshot now scales with `devicePixelRatio` (HiDPI), wraps long status lines, and colors status text according to the actual outcome (instead of always green).
- Removed the palm emoji from the `@author` header line.

---

## [1.0.2] – Prefix-Cleaned CLDR Direct & Refactoring

### Changed
- `CLDR Direct` now applies case-insensitive prefix pruning (`cleanAndDeduplicate()`), removing redundant single-letter and short-prefix noise while preserving original keyword casing (master dataset ~724 KB smaller, ~2.64 MB total).
- Refactored `WEP_WA-Emoji-Probe.user.js` internals (scoped HUD stylesheet, cached DOM references, removed legacy fallbacks) without changing user-facing behavior.

---

## [1.0.1] – Case-Preserving CLDR Direct

### Added
- Added `wep_visualizer.html` (standalone interactive SVG walkthrough of WEP's search and pruning steps).

### Changed
- `CLDR Direct` now preserves original keyword casing from WhatsApp Web's raw CLDR dictionaries (e.g., `Football` vs. `keycap`), allowing simulators to match WhatsApp's exact case-sensitive English fallback merge.

---

## [1.0.0] – Initial Public Release

### Added
- **Dual-Mode In-Memory Engine (`WEP_WA-Emoji-Probe.user.js`):**
  - **`📖 CLDR Direct` (~1s across all 28 languages):** Queries each target language strictly in isolation (`[dictTarget]` without English fallback and without `cleanAndDeduplicate()`), extracting the first word (`[\s\u00A0]+`) of every `waTrie` keyword via `WAWebEmojiSearch.emojiSearch()` to produce one pure, uncontaminated dataset per language.
  - **`🔍 Prefix-Split DFS` (~1m 5s across all 28 languages):** Blackbox brute-force cross-check mirroring WhatsApp Web's live runtime search (`[dictEn, dictTarget]` with `cleanAndDeduplicate()`), using character frequency sorting, `MessageChannel` yielding, asymmetric `0.618` binary tree batching, empty-branch exclusion, cascading missing-set pruning, and a `cldrTrie` fast-path.
- **Dynamic Webpack & `(Index)` Locale Discovery:**
  - Automatically detects all available `WAWebLocalesCldrEmojiSuggestion*` modules from `<script>` tags, `<head>`, and JS bundles (parallelized with concurrency 6), with `Intl.DisplayNames` fallback for future Meta locales.
- **In-Browser HUD & Telemetry:**
  - Shadowless WhatsApp-dark interface (`#111b21` / `#00a884`) built with Trusted-Types-safe DOM construction (`createHudEl`), full event shielding (`stopPropagation`), draggable header with viewport clamping, minimize/close controls, live telemetry (hits, queue/stack, queries, operations, Q/s, elapsed time, dead ends), `document.title` progress, and a one-click PNG/clipboard snapshot button (`📸`).
- **Standardized TSV Exports & Permanent Release/CDN Naming:**
  - Exports single-language inverted indexes (`Emoji_<CODE>.wep.tsv`) and the unified multilingual matrix (`Emoji_Master.wep.tsv`, without hardcoded language counts so permanent release and jsDelivr CDN URLs stay stable).
- **Interactive Benchmark & Documentation:**
  - Added `benchmark.html` (comparing `EN` vs. `ALL` across Time, Queries, and Q/s), `README.md` with Mermaid benchmark chart and permanent download/CDN commands, and `STORY.md`.

---

## [Historical Milestones] – Pre-Release Evolution (October – November 2026)

### Phase 3: The In-Memory Architecture Breakthrough
- **Discovery of `JSResource` & `WAWebEmojiSearch`:** Intercepted WhatsApp Web's internal Webpack loader (`window.require("JSResource")`), pulling localized CLDR dictionaries (`WAWebLocalesCldrEmojiSuggestion*`) and `emojiSearch()` straight into RAM and scaling throughput from ~390 Q/s to >15,000 Q/s.

### Phase 2: The DOM Speed Wars & The 391 Q/s Record
- **32-Batch Microtask Yielding & HarfBuzz Suppression:** Balanced React layout/state updates with `font-size: 0 !important; color: transparent !important;` (~40% CPU savings), reaching 391.3 Q/s (and later 730.8 Q/s with `0.618` Golden Ratio + Missing-Set Pruning).

### Phase 1: Prototype Scraper
- Initial DOM prototype (20–40 Q/s) and self-chat export hack; identified Tier-3 chat emoticon shortcuts (`WAWebEmojiNode`) and proved WhatsApp Web's ~1,900 base emoji search space.

---

*Authored by 🌴 [I.Marcho](https://linktr.ee/imarcho)*
