# WEP WA-Emoji-Probe 🎯

> **Autonomous in-memory reverse-engineering probe and single clean master dataset generator for WhatsApp Web's undocumented emoji search engine.**

Extracts and verifies the authentic keyword-to-emoji search catalog across **all 28 official WhatsApp Web languages** 100% client-side in memory—delivering **one pure, uncontaminated dataset** per language (`CLDR Direct`) alongside an exhaustive blackbox cross-check (`Prefix-Split DFS`).

Developed with precision by **🌴 I.Marcho** ([imarcho](https://linktr.ee/imarcho)).

[![Version](https://img.shields.io/github/v/tag/i-marcho/WEP_WA-Emoji-Probe?filter=v*&label=Version&color=53bdeb)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE.md)
[![Platform: WhatsApp Web](https://img.shields.io/badge/Platform-WhatsApp%20Web-00a884.svg)](https://web.whatsapp.com)
[![Languages: 28 Official Locales](https://img.shields.io/badge/Languages-28%20Official%20Locales-53bdeb.svg)](#-60-ui-locales-vs-28-emoji-dictionaries)
[![Execution Speed: ~1s](https://img.shields.io/badge/Speed-~1s%20for%2028%20Langs-ffd700.svg)](#-dual-mode-live-ram-engine)
[![jsDelivr Hits](https://data.jsdelivr.com/v1/package/gh/i-marcho/WEP_WA-Emoji-Probe/badge)](https://www.jsdelivr.com/package/gh/i-marcho/WEP_WA-Emoji-Probe)
[![GitHub Downloads](https://img.shields.io/github/downloads/i-marcho/WEP_WA-Emoji-Probe/total?color=00a884&label=Downloads)](https://github.com/i-marcho/WEP_WA-Emoji-Probe/releases/tag/datasets)
[![GitHub Stars](https://img.shields.io/github/stars/i-marcho/WEP_WA-Emoji-Probe?style=social)](https://github.com/i-marcho/WEP_WA-Emoji-Probe)

---

![WEP Autonomous Probe Demo](WEP_Demo.gif)

| Start HUD                   | Completed Probe         |
|:---------------------------:|:-----------------------:|
| ![WEP Start](WEP_start.png) | ![WEP End](WEP_end.png) |

| Result: CLDR Direct                           | Result: Brute-Force                           |
|:---------------------------------------------:|:---------------------------------------------:|
| ![Result CLDR Direct](result_clrd-direct.png) | ![Result Brute-Force](result_brute-force.png) |

---

## 📑 Table of Contents

- [💡 Motivation](#-motivation)
- [🎯 The Problem & Why WEP Exists](#-the-problem--why-wep-exists)
- [⚙️ Dual-Mode Live RAM Engine](#️-dual-mode-live-ram-engine)
- [🚀 Quick Start](#-quick-start)
- [📊 The Master Datasets (`.wep.tsv`)](#-the-master-datasets-weptsv)
- [💻 Developer Integration Guide](#-developer-integration-guide)
- [💡 Ideas & Use Cases](#-ideas--use-cases)
- [🔗 Related Project: WEF WA-Emoji-Finder](#-related-project-wef-wa-emoji-finder)
- [🔬 Key Research Findings](#-key-research-findings)
- [🌐 60+ UI Locales vs. 28 Emoji Dictionaries](#-60-ui-locales-vs-28-emoji-dictionaries)
- [💬 Native Chat Emoticon Autocomplete](#-native-chat-emoticon-autocomplete)
- [📜 License & Attribution](#-license--attribution)

---

## 💡 Motivation

For fast typists and power users, reaching for the mouse to click through WhatsApp's emoji picker breaks the flow. Typing `:` followed by a keyword directly in the chat input (e.g., `:smile`, `:beer`, `:thumbs`) is dramatically faster—**if you know the exact keyword**.

The catch: WhatsApp's `:keyword` autocomplete is undocumented, differs across 28 languages, and has hidden matching quirks. **WEP** was created to extract and verify every single searchable keyword so [fast typists](#-related-project-wef-wa-emoji-finder), tool builders, and developers have a complete, reliable reference.

---

## 🎯 The Problem & Why WEP Exists

WhatsApp Web and Desktop support an undocumented `:keyword` autocomplete (e.g., `:smile`, `:beer`, `:laugh`), but **Meta provides no public documentation or API**—and the raw Unicode CLDR files inside WhatsApp Web do not match how the search actually behaves:

1. **The Whitespace Barrier:** Typing a space (or non-breaking space `\xa0`) in `:keyword` chat autocomplete **immediately aborts and closes** the popup. Multi-word CLDR phrases like `"ice cream"` or `"thumbs up"` cannot be typed.
2. **Strict Forward Prefix Matching:** WhatsApp matches only from the start of a word (`:smi` ➔ `:smile`), never mid-word substrings (`:mile` returns nothing).
3. **The First-Token Rule (`split(/[\s\u00A0]+/)[0]`):** Only the **first word** before the first whitespace or non-breaking space is reliably searchable in practice (e.g., **`ice`** ➔ 🍦 for *"ice cream"*, **`thumbs`** ➔ 👍 for *"thumbs up"*).
4. **One Clean Dataset Over Mixed Exports:** In WhatsApp Web's live UI, English is always loaded as a fallback alongside every non-English locale, causing cross-language pollution and prefix collisions (e.g., English `explosive` swallowing German `explosiv` during prefix deduplication). Therefore, **WEP** produces **one single clean dataset** via `CLDR Direct`—querying each language strictly in isolation without English fallback (while preserving original keyword casing and pruning redundant short prefixes within each language). Downstream simulators like [WEF](#-related-project-wef-wa-emoji-finder) can combine any language with the clean `EN` column at runtime to emulate WhatsApp's fallback behavior cleanly, without ever shipping polluted language tables.

**WEP** hooks directly into WhatsApp Web's internal Webpack runtime (`JSResource`), loads all 28 localized CLDR modules, and exports pure `.wep.tsv` datasets directly through WhatsApp's authentic `emojiSearch()` engine—paired with a blackbox `Prefix-Split DFS` brute-force mode as a cross-check.

📖 *Want the full engineering journey? Read [The Story of WEP (STORY.md)](STORY.md).*

---

## ⚙️ Dual-Mode Live RAM Engine

Instead of automating WhatsApp Web's React DOM UI (which would take ~4 minutes per language and is truncated by `WAWebFlatList` virtualization at `extraItems = 3` rows), [`WEP_WA-Emoji-Probe.user.js`](WEP_WA-Emoji-Probe.user.js) hooks directly into WhatsApp Web's internal `WAWebEmojiSearch` module (`emojiSearch()`) in memory:

1. **`📖 CLDR Direct` (~1s for all 28 languages — Pure Isolated Word Method & Official Dataset Generator):**
   Queries each language strictly **in isolation** (`[dictTarget]` only—no English fallback). Reads the compiled `waTrie` entries via `waTrie.getMatches()`, extracts every keyword up to the first whitespace or non-breaking space (`[\s\u00A0]+`), preserves original CLDR keyword casing (since `v1.0.1`), verifies each word directly through WhatsApp's authentic `emojiSearch()` (preserving `EmojiUtil.normalizeEmoji` and exact ranking), and applies case-insensitive prefix pruning (`cleanAndDeduplicate()`, since `v1.0.2`). Result: one pure, uncontaminated master `.wep.tsv` (~2.64 MB) where downstream simulators like [WEF](#-related-project-wef-wa-emoji-finder) can reproduce WhatsApp's exact case-sensitive `{ ...dictEn, ...dictTarget }` merge at runtime.
2. **`🔍 Prefix-Split DFS` (Brute-Force Blackbox Cross-Check — ~1m 5s for all 28 languages, `1,353,749` queries vs. `7m 24s` / `204.1M` baseline):**
   Mirrors WhatsApp Web's real runtime search—always combining `[dictEn, dictTarget]` (English fallback) and applying `cleanAndDeduplicate()`. Because it probes WhatsApp's live search engine directly as a blackbox, it serves as the empirical verification benchmark (e.g., reproducing `keycap` = 14 and `football` = 3 on `DE`, and confirming `0` missing keywords on `EN` against `CLDR Direct`). Powered by zero-latency `MessageChannel` scheduling (`100 ms` yield budget), it explores the entire search space using **5 stacked algorithmic optimizations**:
   1. **Space-Delimited Batch Queries ("All in One Shot"):** Joins all candidate tokens with spaces (`"aq ax ay ... ap ... ae"`) into a single `emojiSearch()` call, exploiting WhatsApp's unlimited OR-matching to eliminate entire dead branches in `1` query.
   2. **Character Frequency Sorting (Rarest First):** Sorts candidate characters ascending by frequency so rare letters (`q`, `x`, `y`) are tested on the left and fail fast.
   3. **Asymmetric `0.618` Golden-Ratio Splitting:** Splits hit batches `61.8%` rare (left) / `38.2%` frequent (right) like a cascading waterfall until individual valid prefixes are isolated and dead ends terminate at `0` hits.
   4. **Empty-Branch Exclusion & Cascading Missing-Set Pruning:** After testing the left half of a split:
      - *Left = `0` hits (Exclusion):* Right inherits all parent hits (`0` queries skipped on the right batch — and directly on a 1-token leaf).
      - *Left = partial hits (`missing > 0`):* Right is guaranteed non-empty, skips its batch query (`0` queries), and splits directly while still verifying individual leaves so duplicate emojis are never lost.
      - *Left = all parent emojis (`missing = 0`):* Runs a normal safety batch query (`1` query) on the right half in case an emoji also appears under a second keyword sharing the same prefix.
   5. **CLDR-Trie Fast-Path (`cldrTrie`):** Runs right at startup before the DFS loop—pre-verifies known CLDR words into a truth-tree (`cldrTrie`) so confirmed paths act as instant shortcuts and tricks 1–4 only need to probe the remaining unknown gaps.

#### Diagram 1 — Real Runtime Flow (with `cldrTrie` Truth-Tree)

```mermaid
flowchart TD
    S1["Phase 1: Verify known CLDR words -> build cldrTrie"] --> S2["Phase 2: Pop prefix from stack (e.g. 'a')"]
    S2 --> S3["Known children ('ap', 'as') -> reuse directly from cldrTrie"]
    S2 --> S4["Remaining chars ('aq af al at aa ai an ae') -> 1 Batch Query"]
    S4 --> S5{"Hits found?"}
    S5 -- "0 hits (~99%)" --> S6["Dead End in 1 Q (proved nothing hidden)"]
    S5 -- "Hits > 0" --> S7["Run Waterfall Split (Diagram 2)"]
    S3 --> S8["Push valid children to stack -> repeat until empty"]
    S6 --> S8
    S7 --> S8
    S8 --> S9["cleanAndDeduplicate() -> Verified .wep.tsv"]
```

#### Diagram 2 — Waterfall Cascade Detail (Concrete Example at Node `"a"`, without `cldrTrie`)
*Mini-dictionary: `apfel 🍎`, `apfelsine 🍊`, `ast 🌿` · Rarest-first alphabet: `[q, p, f, l, t, a | s, i, n, e]`*

```mermaid
flowchart TD
    W1["Node 'a' Batch Query: 'aq ap af al at aa as ai an ae' (1 Q)"] --> W2{"Hits?"}
    W2 -- "0 hits" --> W3["Dead End (1 Q) — stop branch"]
    W2 -- "🍎 🍊 🌿" --> W4["61.8% / 38.2% Golden-Ratio Split"]
    W4 --> W5["Left (rare): [aq, ap, af, al, at, aa] -> finds 'ap' (🍎 🍊)"]
    W5 --> W6{"Compare Left vs. Parent [🍎 🍊 🌿]"}
    W6 -- "Case 1: Left = 0 hits" --> W7["Exclusion (0 Q): Right inherits all hits"]
    W6 -- "Case 2 (active here): 🌿 missing" --> W8["Missing-Set (0 Q batch): Right [as, ai, an, ae] splits directly -> finds 'as' (🌿)"]
    W6 -- "Case 3: Left found all 3" --> W9["Safety Batch Query (1 Q) on Right (catches duplicate emojis)"]
    W7 --> W10["Push 'ap' & 'as' to stack -> repeat until dead end"]
    W8 --> W10
    W9 --> W10
```

> [!TIP]
> **Concrete Example (`"apple"` in Brute-Force Mode):** At `"ap"`, the probe batches `"apa..apz"` in one `emojiSearch()` call. Rare dead letters on the left (`0.618` split) are eliminated in a single query; `"app"` is isolated, then `"appl"` → `"apple"` (`🍎`, `🍏`)—cutting `204,134,005` baseline queries across 28 languages down to `1,353,749`.

📊 *Interactive chart with `EN` (1 language) vs. `ALL` (28 languages), Queries, and `Q/s`: **[Open Live Benchmark](https://i-marcho.github.io/WEP_WA-Emoji-Probe/benchmark.html)**.*

🔍 *Interactive step-by-step visualization of the Blackbox Brute-Force optimizations: **[Open Live Visualizer](https://i-marcho.github.io/WEP_WA-Emoji-Probe/wep_visualizer.html)**.*

---

## 🚀 Quick Start

> [!IMPORTANT]
> **Environment Requirement:** WEP runs **strictly in a desktop web browser** (Chrome, Edge, Brave, Firefox) on [web.whatsapp.com](https://web.whatsapp.com). It does **not** work inside the native WhatsApp Desktop Store app.

### Option A: Browser DevTools Console (No Extensions Needed)

1. Open **[web.whatsapp.com](https://web.whatsapp.com)** and log in.
2. Press **`F12`** (or `Ctrl + Shift + I` / `Cmd + Option + I`) and open the **`Console`** tab.
3. Copy the entire contents of [`WEP_WA-Emoji-Probe.user.js`](WEP_WA-Emoji-Probe.user.js), paste it into the Console, and press **`Enter`**.
4. In the floating **WEP HUD** (top-right):
   - Select a single language or **`🌍 All 28 Languages (Auto-Crawl & Merge)`**.
   - Click **`▶️ Start Probe`**.
   - In **~1 second** (all 28 languages via `CLDR Direct`), the clean `.wep.tsv` dataset is compiled and downloaded automatically.

> [!TIP]
> **Closed the HUD with `✕`?** Click back into the Console, press **`↑`** (Up Arrow), and hit **`Enter`** to reopen it.

### Option B: UserScript Manager (Tampermonkey / Violentmonkey)

Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/), create a new script, and paste [`WEP_WA-Emoji-Probe.user.js`](WEP_WA-Emoji-Probe.user.js). It is pre-configured with `@match https://web.whatsapp.com/*`.

---

## 📊 The Master Datasets (`.wep.tsv`)

### 1. Single-Language Inverted Search Index (`Emoji_<LANG>.wep.tsv`)

Maps each authentic search keyword to its corresponding emojis (~80–160 KB per language, $O(1)$ lookup):

```tsv
Keyword    Emojis
apple    🍎🍏
beer    🍺🍻
cat    🐱🐈🐈‍⬛
dog    🐶🐕🦮🐕‍🦺
laugh    😀😃😄😆😂🤣
```

### 2. Master Multilingual Matrix (`Emoji_Master.wep.tsv`)

A unified matrix covering all 28 languages (`1,907` emoji rows, ~2.64 MB):

```tsv
Emoji    Keywords_En    Keywords_De    Keywords_Es    Keywords_Fr    ...
🐶    dog,puppy,face    hund,welpe,gesicht    perro,cachorro    chien,chiot    ...
🍻    beer,mug,clinking    bier,krüge,anstoßen    cerveza,jarras    bière,chopes    ...
```

### 3. Direct Download & Permanent CDN Access (Human & Machine)

All datasets are published under **permanent, unchanging URLs** (no version or language count in the filename, so integrations like WEF never break even when Meta adds new languages):

```bash
# 1. Complete Archive (all single-language TSVs + Master Matrix, gzip -9 compressed)
curl -LO https://github.com/i-marcho/WEP_WA-Emoji-Probe/releases/download/datasets/wep_datasets.tar.gz && tar -xzf wep_datasets.tar.gz

# 2. Direct Browser / CDN Access with CORS (jsDelivr CDN — ideal for fetch() in WebApps like WEF)
curl -LO https://cdn.jsdelivr.net/gh/i-marcho/WEP_WA-Emoji-Probe@cdn/Emoji_Master.wep.tsv
```

**Windows (PowerShell):**

```powershell
Invoke-WebRequest "https://github.com/i-marcho/WEP_WA-Emoji-Probe/releases/download/datasets/wep_datasets.tar.gz" -OutFile "wep_datasets.tar.gz"; tar -xzf wep_datasets.tar.gz
```

---

## 💻 Developer Integration Guide

### Browser / JavaScript (CORS-enabled jsDelivr CDN)

Load the single clean master dataset (`Emoji_Master.wep.tsv`) directly in any web app via jsDelivr (`@cdn` branch, CORS-ready):

```javascript
const url = 'https://cdn.jsdelivr.net/gh/i-marcho/WEP_WA-Emoji-Probe@cdn/Emoji_Master.wep.tsv';
const tsvText = await (await fetch(url)).text();
const lines = tsvText.trim().split(/\r?\n/).filter(l => l && !l.startsWith('#'));
const headers = lines[0].split('\t'); // ['Emoji', 'Keywords_EN', 'Keywords_AR', ...]
const enIdx = headers.indexOf('Keywords_EN');

const rows = lines.slice(1).map(l => l.split('\t'));
console.log(rows.filter(r => r[enIdx].toLowerCase().includes('beer')).map(r => r[0]));
```

> [!TIP]
> For offline archives or all 28 individual language `.wep.tsv` files in one compressed package, download [`wep_datasets.tar.gz`](https://github.com/i-marcho/WEP_WA-Emoji-Probe/releases/download/datasets/wep_datasets.tar.gz) from the permanent `datasets` release.

### Python (Single-Language TSV)

```python
import csv

with open('Emoji_EN.wep.tsv', 'r', encoding='utf-8') as f:
    lines = [l for l in f if l.strip() and not l.startswith('#')]
    reader = csv.reader(lines, delimiter='\t')
    next(reader)  # Skip header
    emoji_dict = {row[0]: row[1] for row in reader if len(row) >= 2}

print(emoji_dict.get('cat'))  # "🐱🐈🐈‍⬛"
```

---

## 💡 Ideas & Use Cases

What can you actually build with WEP and the `.wep.tsv` datasets?

- **Custom Emoji Pickers & Autocomplete:** Drop-in `:keyword` search for your own chat app, browser extension, or rich-text editor—matching WhatsApp's exact behavior.
- **Multilingual Bots & NLP Tools:** Map user input across 28 languages to canonical emojis without maintaining manual translation tables.
- **Keyboard & Launcher Plugins:** Power fast emoji search in tools like Raycast, Alfred, AutoHotkey, or custom OS-level pickers.
- **Linguistic & CLDR Research:** Compare how WhatsApp's real-world search differs from raw Unicode CLDR data across 28 locales.

---

## 🔗 Related Project: WEF WA-Emoji-Finder

Built specifically for **fast typists**, **WEF WA-Emoji-Finder** is a **WhatsApp Emoji Search Emulator** powered by WEP's datasets. It replicates WhatsApp's exact `:keyword` search behavior so you can look up and practice the exact keywords for any emoji across all 28 languages—coming soon:

👉 **[WEF WA-Emoji-Finder — [HIER LINK EINFÜGEN]]**

---

## 🔬 Key Research Findings

1. **Strict 28-CLDR Architecture vs. 60+ UI Locales:**  
   Live DOM probing confirmed that only **28 languages** ship their own CLDR suggestion dictionary. **29 tested UI locales** silently fall back to `CLDR: EN`, and **6 locales** (`AM`, `FIL`, `HA`, `GA`, `LO`, `OM`) fall back completely (`UI: EN | CLDR: EN`).
2. **Dual-Language DOM Pollution:**  
   In the live UI, WhatsApp Web always loads English (`3,798` keywords) alongside any active non-English locale. Querying each CLDR module **in isolation** in memory avoids cross-language prefix collisions (e.g., German `explosiv` being swallowed by English `explosive`).
3. **Skin-Tone & Variation Selector Normalization:**  
   Skin-tone modifiers and invisible `\uFE0F` variation selectors are normalized so emoji sets remain canonical and compact.
4. **NBSP (`\xa0`) Whitespace Anomaly:**  
   Some raw CLDR modules (e.g., Czech `Cs`) contain trailing non-breaking spaces (`\xa0`) that WhatsApp ignores at search time; stripping `/\s/` prevents artificial prefix bloat.
5. **Dual-Mode Architecture (Clean Source vs. Runtime Cross-Check):**  
   `CLDR Direct` serves as the single pure, isolated per-language dataset generator (no EN fallback, preserving original keyword casing since v1.0.1 and prefix-cleaned since v1.0.2), while `Prefix-Split DFS` cross-checks WhatsApp Web's full runtime search behavior (with EN fallback and prefix pruning). On **English (`EN`)**—where no secondary fallback exists—`Prefix-Split DFS` serves as an exact 1:1 blackbox proof (`0` missing keywords) that `CLDR Direct` captures 100% of searchable emojis and keywords.
6. **Case-Sensitive Fallback Override (`{ ...dictEn, ...dictTarget }` before `.toLowerCase()`):**  
   Inside `WAWebEmojiSearch`, WhatsApp merges the English fallback and target dictionary via `babelHelpers.extends({}, dictEn, dictTarget)` **before** lowercasing keys. Consequently, when both dictionaries share an **identically cased** key (e.g., lowercase `keycap` in both `EN` and `DE`), `dictTarget` **completely overwrites** `dictEn` (yielding only the 14 German emojis instead of 20). When casing differs (e.g., lowercase `football` in `EN` vs. capitalized `Football` in `DE`), both keys survive and merge after lowercasing (yielding all 3 emojis `⚽🏈🏉`). Simulators built on `CLDR Direct` (such as WEF) must replicate this exact merge order to match WhatsApp's live results.

### Technical Syntax Reference (`WAWebEmojiSearch` / `WAWebEmojiPrefixSearch`)

```javascript
// 1. Build search trie (case-sensitive merge BEFORE .toLowerCase())
const trie = WAWebEmojiPrefixSearch.emojiLocaleDictsToTrie([dictEn, dictTarget]);
// Internally: babelHelpers.extends({}, dictEn, dictTarget)

// 2. Query execution (max trie depth s = 5, space-split tokens)
const results = WAWebEmojiSearch.emojiSearch(query.toLowerCase(), trie);
// Internally: query.split(" ") -> trie.getMatches(token.slice(0, 5)) -> .filter(k => k.startsWith(token))

// 3. Emoji canonicalization & ranking score
// EmojiUtil.normalizeEmoji(emoji)
// rank = (wordMatchCount * 1e8) + (recentEmojiRank * 1e6) + (top50EmojiRank * 1e4) + (1841 - pickerPos)
```

---

## 🌐 60+ UI Locales vs. 28 Emoji Dictionaries

| Group                           | Code                                                                                                                                                                         | Language Name                    | Internal Module Name                                  |
|:------------------------------- |:---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |:-------------------------------- |:----------------------------------------------------- |
| **Western Europe & Americas**   | `En`                                                                                                                                                                         | English (Base CLDR)              | `WAWebLocalesCldrEmojiSuggestionEn`                   |
|                                 | `De`                                                                                                                                                                         | German (Deutsch)                 | `WAWebLocalesCldrEmojiSuggestionDe`                   |
|                                 | `Es`                                                                                                                                                                         | Spanish (Español)                | `WAWebLocalesCldrEmojiSuggestionEs`                   |
|                                 | `Fr`                                                                                                                                                                         | French (Français)                | `WAWebLocalesCldrEmojiSuggestionFr`                   |
|                                 | `It`                                                                                                                                                                         | Italian (Italiano)               | `WAWebLocalesCldrEmojiSuggestionIt`                   |
|                                 | `Pt`                                                                                                                                                                         | Portuguese (Português)           | `WAWebLocalesCldrEmojiSuggestionPt`                   |
|                                 | `Nl`                                                                                                                                                                         | Dutch (Nederlands)               | `WAWebLocalesCldrEmojiSuggestionNl`                   |
| **Central & Eastern Europe**    | `Ru`                                                                                                                                                                         | Russian (Русский)                | `WAWebLocalesCldrEmojiSuggestionRu`                   |
|                                 | `Uk`                                                                                                                                                                         | Ukrainian (Українська)           | `WAWebLocalesCldrEmojiSuggestionUk`                   |
|                                 | `Pl`                                                                                                                                                                         | Polish (Polski)                  | `WAWebLocalesCldrEmojiSuggestionPl`                   |
|                                 | `Cs`                                                                                                                                                                         | Czech (Čeština)                  | `WAWebLocalesCldrEmojiSuggestionCs`                   |
|                                 | `Sk`                                                                                                                                                                         | Slovak (Slovenčina)              | `WAWebLocalesCldrEmojiSuggestionSk`                   |
|                                 | `Hu`                                                                                                                                                                         | Hungarian (Magyar)               | `WAWebLocalesCldrEmojiSuggestionHu`                   |
|                                 | `Ro`                                                                                                                                                                         | Romanian (Română)                | `WAWebLocalesCldrEmojiSuggestionRo`                   |
| **Middle East & South Asia**    | `Ar`                                                                                                                                                                         | Arabic (العربية)                 | `WAWebLocalesCldrEmojiSuggestionAr`                   |
|                                 | `Fa`                                                                                                                                                                         | Persian / Farsi (فارسی)          | `WAWebLocalesCldrEmojiSuggestionFa`                   |
|                                 | `Tr`                                                                                                                                                                         | Turkish (Türkçe)                 | `WAWebLocalesCldrEmojiSuggestionTr`                   |
|                                 | `Ur`                                                                                                                                                                         | Urdu (اردو)                      | `WAWebLocalesCldrEmojiSuggestionUr`                   |
|                                 | `Hi`                                                                                                                                                                         | Hindi (हिन्दी)                   | `WAWebLocalesCldrEmojiSuggestionHi`                   |
|                                 | `Bn`                                                                                                                                                                         | Bengali (বাংলা)                  | `WAWebLocalesCldrEmojiSuggestionBn`                   |
|                                 | `Gu`                                                                                                                                                                         | Gujarati (ગુજરાતી)               | `WAWebLocalesCldrEmojiSuggestionGu`                   |
|                                 | `Mr`                                                                                                                                                                         | Marathi (मराठी)                  | `WAWebLocalesCldrEmojiSuggestionMr`                   |
| **East & Southeast Asia**       | `ZhCn`                                                                                                                                                                       | Chinese Simplified (简体中文)        | `WAWebLocalesCldrEmojiSuggestionZhCn`                 |
|                                 | `ZhTw`                                                                                                                                                                       | Chinese Traditional (繁體中文)       | `WAWebLocalesCldrEmojiSuggestionZhTw`                 |
|                                 | `ZhHk`                                                                                                                                                                       | Chinese Hong Kong (香港中文)         | `WAWebLocalesCldrEmojiSuggestionZhHk`                 |
|                                 | `Id`                                                                                                                                                                         | Indonesian (Bahasa Indonesia)    | `WAWebLocalesCldrEmojiSuggestionId`                   |
|                                 | `Ms`                                                                                                                                                                         | Malay (Bahasa Melayu)            | `WAWebLocalesCldrEmojiSuggestionMs`                   |
|                                 | `Th`                                                                                                                                                                         | Thai (ไทย)                       | `WAWebLocalesCldrEmojiSuggestionTh`                   |
| **EN-Fallback (Live-Verified)** | `AF`, `SQ`, `AZ`, `BG`, `CA`, `HR`, `DA`, `ET`, `FI`, `EL`, `HE`, `JA`, `KN`, `KK`, `KO`, `LV`, `LT`, `MK`, `ML`, `NB`, `PA`, `SR`, `SL`, `SW`, `SV`, `TA`, `TE`, `UZ`, `VI` | 29 UI Locales (`CLDR: EN`)       | `WAWebLocalesCldrEmojiSuggestionEn` *(Fallback)*      |
|                                 | `AM`, `FIL`, `HA`, `GA`, `LO`, `OM`                                                                                                                                          | 6 Locales (`UI: EN \| CLDR: EN`) | `WAWebLocalesCldrEmojiSuggestionEn` *(Full Fallback)* |

<details>
<summary>📥 <strong>Snippet: Download All Raw CLDR JSONs (Browser Console)</strong></summary>

Paste this one-liner into the WhatsApp Web DevTools Console (`F12`) to dynamically discover and download all available `WAWebLocalesCldrEmojiSuggestion*` modules as raw JSON files:

```js
(async()=>{const P="WAWebLocalesCldrEmojiSuggestion",s=m=>new Promise(r=>setTimeout(r,m));let q=window.require||window.__waRequire;if(!q&&window.webpackChunkwhatsapp_web_client)window.webpackChunkwhatsapp_web_client.push([[Symbol()],{},r=>{q=r}]);if(!q)return console.error("[CLDR] Could not find WhatsApp require(). Please reload the page and try again.");let J;try{J=q("JSResource")}catch{return console.error("[CLDR] JSResource is not ready yet. Please reload the page.")}const L=[...new Set([...document.documentElement.innerHTML.matchAll(new RegExp(`${P}([A-Za-z0-9_]+)`,"g"))].map(m=>m[1]).filter(c=>c&&c!=="Index"))].sort((a,b)=>a.localeCompare(b));if(!L.length)return console.warn("[CLDR] No locales found in DOM. The index may not be loaded yet – please refresh the page.");console.log(`[CLDR] Dynamically discovered ${L.length} languages:`,L);let ok=0;const fail=[];for(const c of L){let d=null;for(let i=1;i<=3;i++){try{const x=await J(`${P}${c}`).load();if(x&&typeof x==="object"&&Object.keys(x).length){d=x;break}}catch(e){if(i===3)console.warn(`[CLDR] Failed after 3 attempts: ${P}${c}`,e)}if(i<3)await s(1200)}if(d){const n=c.startsWith("_")?c.slice(1):c,u=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download=`${P}_${n}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1e3);console.log(`[CLDR] (${++ok}/${L.length}) Downloaded: ${n}`);await s(250)}else fail.push(c)}console.log(`[CLDR] Done! Succeeded: ${ok}/${L.length}.`,fail.length?`Failed: ${fail.join(", ")}`:"")})();
```

</details>

---

## 💬 Native Chat Emoticon Autocomplete

> [!NOTE]
> The shortcuts below are **chat-editor autocorrect rules** (`WAWebEmojiNode`), **not** `:`-emoji search keywords. They are intentionally kept separate from `.wep.tsv` search datasets.

| Shortcut           | Emoji | Hex Code  | Description                    |
|:------------------:|:-----:|:---------:|:------------------------------ |
| `(y)`, `(Y)`       | 👍    | `U+1F44D` | Thumbs Up                      |
| `(n)`, `(N)`       | 👎    | `U+1F44E` | Thumbs Down                    |
| `:-)`, `:)`        | 🙂    | `U+1F642` | Slightly Smiling Face          |
| `:-(`, `:(`        | 🙁    | `U+1F641` | Slightly Frowning Face         |
| `:-p`, `:-P`, `:P` | 😛    | `U+1F61B` | Face with Tongue               |
| `:-\`, `:\`        | 😕    | `U+1F615` | Confused Face                  |
| `:-D`, `:D`        | 😀    | `U+1F600` | Grinning Face                  |
| `:-o`, `:O`        | 😮    | `U+1F62E` | Face with Open Mouth           |
| `;-)`, `;)`        | 😉    | `U+1F609` | Winking Face                   |
| `:-*`              | 😘    | `U+1F618` | Face Blowing a Kiss            |
| `:-\|`             | 😐    | `U+1F610` | Neutral Face                   |
| `:'(`              | 😢    | `U+1F622` | Crying Face                    |
| `^_^`              | 😁    | `U+1F601` | Beaming Face with Smiling Eyes |
| `<3`               | ❤️    | `U+2764`  | Red Heart                      |
| `>_<`              | 😆    | `U+1F606` | Grinning Squinting Face        |

---

## 📜 License & Attribution

Developed with passion by **🌴 I.Marcho** ([https://linktr.ee/imarcho](https://linktr.ee/imarcho)).

Released under the **[MIT License](LICENSE.md)** — free for personal, educational, and commercial use with attribution.
