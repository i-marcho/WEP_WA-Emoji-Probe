# Changelog – WEP - WA-Emoji-Probe

All notable changes, milestones, and breakthroughs in the creation of `WEP_WhatsApp_Emoji_Probe.user.js` and the authentic WhatsApp Web emoji datasets (`.wewp.tsv`) are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Added
- **Dual-Mode Search Engine:** Replaced the 8 modular benchmark toggles with two clean modes (`CLDR Direct` via `waTrie` in ~3.43s vs. `Prefix-Split DFS` Blackbox in ~1m 5s across all 28 languages).
- **Interactive Benchmark Chart (`benchmark.html`):** Standalone interactive HTML chart to compare `ALL` (28 languages) vs. `EN` (1 language) across Time, Queries, and Q/s.
- **HUD Snapshot Button (`📸`):** One-click clipboard/download snapshot of live telemetry directly from the HUD, with dynamic PNG canvas width calculation.

### Changed
- **Performance & Memory (`WEP_WA-Emoji-Probe.user.js`):**
  - Built per-language tries on-the-fly inside the `ALL`-mode loop instead of prebuilding all 28 tries upfront, reducing peak memory usage and enabling instant abort with partial master TSV export.
  - Precomputed and cached base English dictionary statistics (`WeakMap` via `getPrecomputedEnStats()`) so `ALL` mode avoids recounting `dictEn` across all target languages.
  - Cached `getRequire()`, scoped DOM locale discovery to `<script>` tags and `<head>`, and parallelized fallback JS bundle discovery (concurrency 6, cached once completed).
  - Activated character frequency sorting and `MessageChannel` yield budget tuning (`YIELD_BUDGET_MS = 50`); discarded `Cap s=5` to preserve 100% completeness.
- **Architecture & Security (`WEP_WA-Emoji-Probe.user.js`):**
  - Replaced `hud.innerHTML` with Trusted-Types-safe DOM construction (`createHudEl` using `document.createElement` and `textContent`) and validated discovered locale codes against `/^[A-Za-z0-9_]{1,16}$/`.
  - Encapsulated `probeState` privately inside the IIFE instead of exposing `window.probeState`, and removed unused `activeLang` and `currentPrefix` fields.
  - Modularized `runEmojiProbe()` by extracting `runDirectTrieWalk()` and `runSeededDfsProbe()`, and removed dead code (`config.usePrefixCap: false` branch, unused `testCandidatesDirectly`, `YIELD_BUDGET_BASE_MS`, `unsafeWindow` fallbacks, and unnecessary `http://` `@match`).
- **HUD, Lifecycle & Diagnostics (`WEP_WA-Emoji-Probe.user.js`):**
  - Added `try/catch/finally` lifecycle protection and monotonic `runId` guards in `startProbe()`, `runEmojiProbe()`, and `findValidChildren()` to prevent stuck states or stop/restart race conditions, plus abort checks after async module loads and before storing partial `ALL`-mode language results.
  - Added granular missing-module error messages (`WAWebEmojiSearch` / `JSResource`), `emojiLocaleDictsToTrie` validation on synchronous module lookup, a `try/catch` fallback around `waTrie.getMatches('')`, fault-tolerant `ALL`-mode dictionary/trie loading (concurrency-limited to 6) with skipped-language reporting, and runtime guards (`typeof chunk.push === 'function'`, `Array.isArray` on `emojiSearch()`, `probeState.isRunning` check during bundle discovery, and flushing pending `yieldCallbacks` before closing `MessageChannel` ports on HUD close).
  - Unified HUD labels (`Prefix-Split DFS`, `Queue / Stack`), replaced German/hardcoded-timing tooltips with concise English descriptions, added `aria-label` attributes, read HUD version via `SCRIPT_VERSION` (`GM_info`), disabled locale/mode controls during active runs, restored `document.title` on stop/finish/close, and accumulated telemetry across all 28 languages in `ALL` mode.
- **Documentation & Repository Cleanup:** Translated `README.md`, `STORY.md`, and `CHANGELOG.md` to English, removed internal working codenames, and added `README.md` Mermaid benchmark chart.
- **Concise TSV Export Filenames:**
  - Renamed per-language exports to `Emoji_<CODE>.wep.tsv` and master matrix exports to `Emoji_Master_<N>_Languages.wep.tsv` across `WEP_WA-Emoji-Probe.user.js`, `artifacts/WEP_DOM_Method.user.js`, and `artifacts/WEP_RAM_Method.user.js`.
- **DOM Method Yield Batching (`artifacts/WEP_DOM_Method.user.js`):**
  - Set `YIELD_EVERY_N_QUERIES` to `2` (power-of-two tuning step) to halve `MessageChannel` event-loop yields.

### Fixed
- **HUD Locale Formatting (`WEP_WA-Emoji-Probe.user.js`):** Removed double closing parentheses (`))`) in `formatCldrLabel()` and the HUD UI locale label (`hud-ui-lang-val`) by separating the locale code and name with `–` instead of wrapping the already-parenthesized display name in extra parentheses.
- **Locale Metadata & DOM Cleanup (`WEP_WA-Emoji-Probe.user.js`):** Removed duplicated `Kz` locale key, clarified `Fil` / `Tl` labels, and attached temporary download links to `document.body` before clicking.
- **DOM Method `display: none` on Media Nodes (`artifacts/WEP_DOM_Method.user.js`):**
  - Applied `display: none !important` to `img`, `canvas`, and `svg` inside `#expressions-panel-container` to skip layout and decoding of emoji graphics during probing.
- **DOM Method Paint Suppression & Full Panel Hiding (`artifacts/WEP_DOM_Method.user.js`):**
  - Hid the emoji result container (`visibility: hidden; opacity: 0;`) and extended `activateRenderKiller()` to hide the entire `#expressions-panel-container` (`visibility: hidden`, `overflow: hidden`, `pointer-events: none`) during active runs to eliminate scrollbar/glyph paint overhead and HUD stutters, restoring visibility on pause/stop/finish.
- **DOM Method Dynamic Cascade Cleanup (`artifacts/WEP_DOM_Method.user.js`):**
  - Removed the obsolete hardcoded `len === 256` branch in `splitTokens()`, as the probe now runs strictly on the dynamically extracted CLDR alphabet.

### Added
- **Official Public Release of WEP - WA-Emoji-Probe:**
  - First official release of the autonomous in-memory discovery engine (`WEP_WhatsApp_Emoji_Probe.user.js`) for WhatsApp Web's emoji search system.
  - Complete English internationalization across the in-browser HUD, user configuration, console diagnostics, user script metadata, and repository documentation.
- **Dynamic Webpack & `(Index)` Locale Discovery:**
  - Automated detection of all available WhatsApp emoji suggestion modules (`WAWebLocalesCldrEmojiSuggestion*`) directly from `(Index)` (`document.documentElement.innerHTML`) and Webpack chunks. Zero hardcoded language lists — automatically adapts to any future locale Meta adds, with `Intl.DisplayNames` fallback for full language names.
- **Sub-Second Direct Word-Extraction Engine (`WEP_WhatsApp_Emoji_Probe.user.js`):**
  - Replaced the ~30s char-level DFS loop in `WEP_WhatsApp_Emoji_Probe.user.js` with `runWordExtraction()`, crawling all 28 languages in **under 1 second** while producing **28/28 byte-identical** single-language `.wep.tsv` datasets and an identical `2,780,526`-byte Master Matrix compared to the DFS brute-force baseline.
  - Archived the char-level DFS brute-force engine as `WEP_RAM_Simulation.user.js` (`HUD_UPDATE_INTERVAL_MS = 0`) for reproducible verification.
  - Dynamic vocabulary scanner extracting native alphabets directly from start tokens (`trimmed.split(/\s+/)[0]`) and systematically exploring authentic prefix search branches via DFS in volatile memory.
  - Filters standalone hair/skin-tone modifier components (`STANDALONE_EMOJI_COMPONENTS`) and strips skin-tone modifiers (`U+1F3FB`–`U+1F3FF`) in both `WEP_WhatsApp_Emoji_Probe.user.js` and `WEP_DOM_Probe.user.js` so neutral base emojis are always exported.
- **Configurable Live HUD & Dual Language Transparency:**
  - Shadowless native dark-palette interface (`#111b21` / `#00a884`) with full event shielding (`stopPropagation`), draggable header bar (`touch-action: none` / `grabbing` cursor), minimize/restore & close controls, live telemetry (hits, stack, sub-check operations, Q/s, `0m 0s` elapsed time), `document.title` progress telemetry, and real-time crawl progress bar.
  - Dual language transparency (`UI: <CODE> (<Full Name>)` + `CLDR: <CODE> (<Full Name>)`) synchronized across both `WEP_WhatsApp_Emoji_Probe.user.js` and `WEP_DOM_Probe.user.js`.
  - Top-level user configuration `HUD_UPDATE_INTERVAL_MS` (default `50ms`, options `0` / `50` / `250`) to balance live counter ticker vs. maximum crawl speed, paired with a zero-latency `MessageChannel` macro-task yield (`yieldZeroMs()`).
- **Inverted Search-Index Dataset Architecture (`Keywords_<CODE> -> Emojis`):**
  - Standardized both single-language and Master `.wep.tsv` exports with uppercase language codes and `Keywords_<CODE>` headers, eliminating phrase bloat and delivering $O(1)$ lookup speeds for downstream applications.
- **Unified Master Multilingual TSV Matrix (`ALL` Mode):**
  - One-click execution that extracts, traverses, and compiles all 28 supported WhatsApp CLDR suggestion dictionaries in RAM in **under 30 seconds**, producing a cross-language comparative matrix.
- **Trie Ancestor Deduplication & Short Keyword Whitelist:**
  - Full $O(N \cdot L)$ ancestor coverage algorithm preserving authentic native prefixes (including 2-letter words like `in`) while removing intermediate typing fragments.
- **Live DOM Verification Probe (`WEP_DOM_Probe.user.js`) & Research Findings:**
  - Synchronized `WEP_DOM_Probe.user.js` to the same English HUD, minimize/restore controls, `Keywords_<CODE>` TSV header, skin-tone normalization, dual UI/CLDR language display, and a native browser `alert()` guard reminding users to open a chat first (with reassurance that no messages are ever sent).
  - Removed the `< 3` short-word filter in `WEP_DOM_Probe.user.js` and kept it as a reproducible browser-UI verification artifact.
  - Documented live-verification findings in `README.md` (`Research Methodology & Key Findings` + `Architectural Discovery`): 28 CLDR bundles vs. 29 `CLDR: EN` fallback locales and 6 full `UI: EN | CLDR: EN` fallback locales, cross-language DOM prefix-trimming collisions (`explosiv`/`explosive`), `\uFE0F` variation-selector normalization, NBSP (`\xa0`) stripping, and the Forward-Prefix start-token rule.
- **Collapsible Headless Console Utilities & `STORY.md`:**
  - Embedded 1-click copyable console snippets for raw CLDR JSON dumping and direct JSON-method TSV compilation in `README.md`, plus `STORY.md` chronicling the engineering journey.

---

## [Historical Milestones] – Pre-Release Evolution (October – November 2026)

### Phase 3: The In-Memory Architecture Breakthrough
- **Discovery of `JSResource` & CLDR Suggestion Modules:**
  - Intercepted WhatsApp Web's internal module loader (`window.require("JSResource")`), uncovering that localized suggestion dictionaries (`WAWebLocalesCldrEmojiSuggestion*`) can be pulled straight into RAM.
- **Elimination of DOM Overhead:**
  - Dropped brittle DOM typing automation, scaling query throughput from ~390 Q/s to over **15,000 Q/s** in volatile RAM.

### Phase 2: The DOM Speed Wars & The 391 Q/s Record
- **32-Batch Microtask Yielding ("Sweet Spot"):**
  - Solved browser concurrency by balancing layout thrashing and React state synchronization, reaching a peak **391.3 Q/s**.
- **HarfBuzz Font-Shaping Kill:**
  - Applied `font-size: 0 !important; color: transparent !important;` to search input, bypassing Chromium's expensive text-kerning pipeline (~40% CPU savings).
- **German Language Benchmark:**
  - Crawled 193,630 queries across the German language dictionary in a record-setting **7 minutes and 9 seconds**.

### Phase 1: Prototype Scraper
- Initial DOM prototype running at 20–40 Q/s, requiring several hours per language.
- Identified the Tier-3 Chat Emoticon Autocomplete shortcuts (`WAWebEmojiNode`).
- Proved that WhatsApp Web's search space comprises ~1,910 base emojis (excluding skin-tone modifiers).

---

*Authored by 🌴 [I.Marcho](https://linktr.ee/imarcho)*
