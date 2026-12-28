# Changelog – WEP - WA-Emoji-Probe

All notable changes, milestones, and breakthroughs in the creation of `WEP_WA-Emoji-Probe.user.js` and the authentic WhatsApp Web emoji datasets (`.wep.tsv`) are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

---

## [1.0.2] – Prefix-Cleaned CLDR Direct & Userscript Refactoring

### Changed
- **Case-Insensitive Prefix Deduplication in `CLDR Direct` (`WEP_WA-Emoji-Probe.user.js`):**
  - `CLDR Direct` now applies case-insensitive prefix pruning (`cleanAndDeduplicate()`), removing redundant single-letter and short-prefix noise (e.g., `a`, `b`, `Spa` under `🪓`) while preserving original keyword casing (`Keycap`/`keycap`, `Football`) and shrinking `Emoji_Master.wep.tsv` by ~724 KB (~2.64 MB total).
- **Userscript Refactoring (`WEP_WA-Emoji-Probe.user.js`):**
  - Consolidated HUD styles into a single scoped `<style>` block and `THEME` object, merged duplicated helpers, cached HUD DOM references (`hudRefs`), and removed legacy fallbacks.

---

## [1.0.1] – Case-Preserving CLDR Direct & CDN Publishing

### Added
- **Interactive Algorithm Visualizer (`wep_visualizer.html`):**
  - Compact, standalone WhatsApp-Dark SVG visualizer (iFrame-friendly, `Play / Pause`, `Step`, `Reset`) with persistent SVG transition animations per step illustrating WEP's 6 core mechanisms (`CLDR Direct Walk`, `Frequency Sorting`, `CLDR Trie Seeding`, `Batch Oracle Pruning`, `Golden Ratio Split (61.8%)`, `Missing-Set & Dedup`) plus a 9-step end-to-end walkthrough (`7. Full Pipeline (apfel)`) from `a..z` through `apfel` and `apfelsine` to final suffix deduplication.
- **CDN Branch & Release Publishing (`WEP_Dataset_Push.bat`):**
  - Publishes `Emoji_Master.wep.tsv` to a dedicated `cdn` branch for CORS-enabled browser access via jsDelivr (`@cdn/Emoji_Master.wep.tsv`) while keeping `main` clean and hosting the full compressed archive (`wep_datasets.tar.gz`) under the permanent `datasets` release tag.
- **Key Research Finding #6 (`README.md`):**
  - Documented WhatsApp Web's case-sensitive fallback merge (`babelHelpers.extends({}, dictEn, dictTarget)` before `.toLowerCase()`), explaining why identically cased keys (e.g., `keycap` in `EN` + `DE`) overwrite English while differently cased keys (`football` vs. `Football`) merge.

### Changed
- **Original Keyword Casing in `CLDR Direct` (`WEP_WA-Emoji-Probe.user.js`):**
  - `runDirectTrieWalk` now preserves original keyword casing from the raw CLDR dictionary (e.g., `Football` vs. `keycap`), enabling downstream simulators like WEF to replicate WhatsApp's exact case-sensitive fallback merge.
- **Developer Integration Guide & Badges (`README.md`):**
  - Updated browser fetch snippet to the CORS-enabled jsDelivr `@cdn` URL and added jsDelivr Hits, GitHub Downloads, and GitHub Stars badges.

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
