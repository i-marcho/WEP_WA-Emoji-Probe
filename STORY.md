# The Story of WEP - WA-Emoji-Probe

> *"The fastest way to solve a problem is not to optimize the bottleneck, but to step around the bottleneck entirely."*

---

## ⚡ The Origin & Motivation: A Touch-Typist's Obsession

It all started with a personal keyboard obsession. 

As a dedicated 10-finger touch typist, every millisecond counts. Reaching for the mouse to scroll through an emoji picker slows down the entire train of thought. Memorizing exact syntax and typing naturally at the speed of thought is far superior. 

Both WhatsApp Web and the WhatsApp Desktop client offer an undocumented feature: if you type a colon (`:`) followed by an emoji's name or keyword (e.g. `:smile`, `:beer`, `:laugh`), a quick autocomplete list pops up, letting you confirm with `Enter` and continue typing seamlessly without ever taking your hands off the home row.

The problem? **Meta provides no official documentation, no dictionary, and no public API** listing the authentic keywords recognized by WhatsApp Web. You were forced to guess words blindly. 

That frustration sparked an ambitious engineering quest: **Reverse-engineer the complete WhatsApp Web emoji search engine and extract 100% of its authentic ground-truth mappings across all supported languages.**

---

## 📱 Phase 1: The Self-Chat Export Hack (The "Phone Storage" Era)

Before any high-speed algorithms, DOM benchmarks, or browser consoles were involved, the journey began with pure curiosity and manual experimentation:

1. **The Smartphone Discovery:**
   While experimenting on a smartphone, the discovery was made that WhatsApp's mobile search behaved identically to the desktop expression picker. Even without the colon shortcut (`:`), typing keywords surfaced the exact same underlying emoji suggestions. Tapping with the fingers on a smartphone keyboard was faster than clicking with a mouse, but manually typing out thousands of candidate German words was still an impossible mountain of work.

2. **The "Self-Chat" Database Hack:**
   Because WhatsApp provides no public API and locks down client internals, a radically creative workaround was born: *Why not use WhatsApp itself as the database?*
   
   - An early console script was created (`wa_console_collector.js`) to automate what the human had been doing by hand.
   - For every keyword candidate, the script focused WhatsApp Web's emoji search, gathered the matched emojis, pasted them into the active chat input bar (`#main > footer ...`), and automatically hit the Send button.
   - The recipient of this endless stream of emoji messages? **A self-chat (chat with oneself).**

3. **Battling WhatsApp Web's Chat UI:**
   This pragmatic hack quickly ran into bizarre real-world edge cases:
   
   - Sometimes the send button fired before the keyword text was pasted, leaving messages with lonely emojis without their triggering keywords.
   - Other times, scrolling through the emoji panel triggered WhatsApp's dynamic DOM unmounting, producing a runaway "tail" of dozens of unrelated emojis appended to a single word.
   - The final keyword in a batch would often hang, displaying the search results without triggering the send action.

4. **The Overnight Run & Chat Export:**
   Despite the glitches, the approach worked. The script was left running overnight while sleeping. Hours later, WhatsApp's native **"Export Chat"** feature was used to dump the entire message history into a plain `.txt` file:
   
   ```text
   [12:04:44 AM] You: :ouch🤕🪼
   [12:04:47 AM] You: :alien👽🛸
   [12:04:49 AM] You: :aliens👽
   [12:04:52 AM] You: :alieni⏰🦙👁️🗨️🪬👁️...
   [12:05:02 AM] You: :avocado🥑
   [12:05:04 AM] You: :axe🪓
   [12:05:07 AM] You: :aye🫡
   ```
   
   WhatsApp's end-to-end encrypted chat history had become the project's very first raw emoji dataset!

5. **The Epiphany:**
   Looking at thousands of sent messages, the realization struck: sending messages across the network to oneself and exporting chat logs took seconds per word. If a keyword had zero emoji hits, sending empty messages was pure wasted latency. What if the browser script stopped sending chat messages entirely and scraped the results directly in memory?

---

## 🔍 How WhatsApp Web's Emoji Search Actually Works

Before optimizing the probe in Phase 2, we had to understand the exact mechanics—and quirks—of WhatsApp Web's search engine:

1. **Two Search Interfaces, One Underlying Index:**
   WhatsApp Web exposes its emoji index in two places: the **`:keyword` inline chat autocomplete** and the **Emoji Picker search bar**. Both query the same underlying keyword dictionary using **prefix matching** (typing `app` matches `apple` -> 🍎).
2. **The Whitespace Trap:**
   - In the **`:keyword` chat autocomplete**, typing a space (or non-breaking space) **immediately aborts and closes** the popup—making multi-word phrases like `:ice cream` or `:thumbs up` impossible to type.
   - In the **Emoji Picker search bar**, spaces act as loose token/OR separators rather than exact phrase matchers, flooding results with unrelated emojis.
3. **The First-Token Rule:**
   Because multi-word phrases break in both interfaces, only the **first word/token** of any keyword entry is reliably searchable in practice (e.g., **`ice`** -> 🍦 for *"ice cream"*, **`thumbs`** -> 👍 for *"thumbs up"*).

---

## 🧗 Phase 2: The Human Simulator (~20 to 40 Queries/s)

Transitioning away from sending chat messages, the script became an autonomous DOM scraper:

- The script used browser automation (via Tampermonkey / Console) to physically locate the search bar, click it, type letter by letter, and wait for WhatsApp’s UI to render the matching `<div role="row">` elements directly in the panel.
- **The Reality Check:** Browsers are not designed for machine-speed UI abuse. React layout passes, CSS transitions, and DOM mutations dragged performance down to a crawl: **a sluggish 20 to 40 queries per second (Q/s)**.
- Exploring a single language dictionary meant leaving the browser running for hours on end, while fan noise roared and CPU cores overheated.

---

## 🏎️ Phase 3: The DOM Speed Wars (Breaking 390+ Q/s in the DOM)

We refused to accept that crawling a language should take hours. We treated Chromium like a high-performance engine, tuning every single subsystem to its theoretical limits:

1. **Weaponizing the OR-Search & Long Query Strings:**
   Instead of treating WhatsApp's space-separated OR behavior as a nuisance, we turned it into a turbocharger. Because the Emoji Picker accepts **very long query strings** and evaluates space-separated terms as **OR**, we could pack dozens of candidate tokens into a single search query—eliminating huge amounts of empty-hit overhead in one shot.
2. **The Zero-Latency Scheduler (`MessageChannel`):**
   Standard JavaScript `setTimeout(..., 0)` is artificially clamped to ~4ms by browser specifications. We replaced it with an asynchronous `MessageChannel` port-messaging scheduler, slashing task loop latency down to ~0.1ms.
3. **The HarfBuzz Font-Shaping Kill:**
   When you inject hundreds of characters into an input field, Chromium's text-rendering engine (HarfBuzz) calculates complex font glyph metrics, kerning, and text selection rectangles. By injecting `font-size: 0 !important; color: transparent !important; width: 1px !important;`, Chromium completely bypassed the glyph shaping pipeline, saving ~40% CPU overhead.
4. **The Anti-Throttling Dual Shield:**
   To prevent Chromium from putting background tabs into sleep mode, we combined the native **Screen Wake Lock API** with a continuous, inaudible **Web Audio oscillator** (`gain = 0.00001`). The browser was tricked into thinking an active multimedia stream was playing, keeping timer precision at maximum.
5. **The "Sweet Spot" Microtask Yielding (The 32-Batch Miracle):**
   This was the defining DOM breakthrough. If you yield to the browser on every single query, layout thrashing kills performance. If you run 256 or 1024 microtasks without stopping, you "run the red light"—the script queries faster than WhatsApp can render, reading outdated emoji DOM trees and generating gibberish hits (like `applx` or `bananz`).
   Through empirical benchmarking, we discovered the golden ratio: **exactly 32 microtask batches**. 
   - 32 queries gave the probe blistering throughput while granting WhatsApp just 1 millisecond of processor headroom ("giving way / yielding") to cleanly update its DOM.
6. **The Trie Ancestor-Pruning Engine:**
   Our mathematical deduplication shrank the raw German hit table from 229 KB down to 189 KB, purging 40 KB of redundant prefix noise while preserving 100% of authentic keywords (`fest`, `festival`, `festive`).

🏆 **The First Milestone:** 
The probe peaked at **391.3 Queries per Second**! An entire German language dictionary (193,630 queries) finished in a record-shattering **7 minutes and 9 seconds**.

---

## ⚡ Phase 4: The 3-Minute Breakthrough – Asymmetric Binary Tree Pruning

7 minutes was fast, but we asked: *Can we cut it in half again?*

The bottleneck was no longer Chromium's rendering loop—it was **sheer query volume**. The probe's global alphabet held 256 characters (European accents, Greek, Cyrillic, Nordic, math symbols, numbers). Testing character branches evenly caused thousands of wasted DOM queries exploring letters that never occur in German or English words.

The user proposed a radical mathematical leap: **The Asymmetric Entropy Binary Tree (`passDownFound`)**.

1. **The 87.5% : 12.5% Cut ($256 \rightarrow 224 : 32$ and $240 : 16$):**
   Instead of splitting the alphabet 50/50 down the middle, we heavily skewed the root split:
   - **Group A (Rare Characters):** 224 rare international letters and symbols.
   - **Group B (Core Letters):** The 32 core Latin alphabet characters.
2. **The Instant Prune:**
   In English and German words, none of those 224 rare characters appear in genuine words. In **one single DOM query**, all 224 characters tested empty ($0\text{ hits}$) and were discarded instantly!
3. **Zero-Query Inheritance (`passDownFound`):**
   Because the parent prefix was known to have emoji results, discarding the 224 empty characters meant the remaining 16–32 core letters were mathematically guaranteed to contain the hits—inherited immediately with **zero DOM queries**!
4. **Logarithmic Halving ($O(\log N)$):**
   The active core letters were then resolved logarithmically in at most 4 quick sub-queries.

### ⏱️ Shattering the 3-Minute Barrier:

The results were staggering:

- Over **103,000 queries were completely eliminated** from the crawl.
- Both **English (12,413 hits)** and **German** finished at over **414 Q/s** in just **3 minutes and 42 seconds**!
- We had conquered the DOM: from 70 minutes down to 7 minutes, and now down to under 4 minutes.

---

## 🔥 Phase 4.5: The 2m 4s DOM Resurrection – Golden Ratio & Missing-Set Pruning

Later, we returned to the DOM method with one mission: **push it to its absolute physical limit** while keeping **100% Ground-Truth fidelity (`12,460` hits on English)**. Starting from **`3m 27s`** (`114,230` queries), a series of surgical breakthroughs changed everything:

1. **Hot-Path Hygiene & Engine Fixes:**
   - Replaced `hits` plain-object lookups with `Map`, eliminated periodic `localStorage` `JSON.stringify` freezes inside the DFS loop, added `AudioContext.resume()` to fix Chrome's `suspended` autoplay state, and introduced `cachedEmptyHeightWrapper` O(1) checks, `emojiSanitizeCache` memoization, and `seenEmojis` reuse.
2. **CLDR Frequency Sorting (`-20,768` Queries):**
   - Instead of probing characters in rigid alphabetical order, `loadDynamicAlphabetFromCLDR()` scans the actual CLDR dictionary and sorts the entire character set **from rarest to most frequent** (`charFreq`). Because this sorted alphabet persists across every DFS depth, rare dead-end characters are grouped on the left and eliminated in single batch queries—slashing queries from `114,230` down to `93,462` (`2m 17s`).
3. **The Amdahl's Law Wake-Up Call (`bench()`):**
   A 10-second micro-benchmark in the DevTools console revealed where the time was actually going:
   - A **`0-hit` query** took only **`1.426 ms`** — even when packing **40 tokens** into a single search!
   - A **`many-hit` query (`'a'`)** took **`19.653 ms`** — nearly **12x slower**, because React had to diff and mount emoji DOM nodes!
   - Our own JavaScript took ~0.02 ms; **85–95% of the runtime was pure React & Blink DOM work**.
4. **Killing Blink's Paint Work (`content-visibility: hidden`):**
   Applying `content-visibility: hidden` directly to `[role="grid"]` and `div[style*="height:"]` forced Chromium to skip layout and paint for the hidden emoji grid—dropping the run time to **`2m 13s`**.
5. **Multi-Level Cascading Missing-Set Pruning (`WEP_MSP.js`):**
   If a parent batch found `["🦀", "🐱", "🐶"]` and the left half only returned `["🦀"]`, the right half is *mathematically guaranteed* to contain `"🐱"` and `"🐶"`. By passing the exact `missing` set (`guaranteedMinFound`) down across multiple tree levels—and raising the batch character limit (`450` -> `1,200` -> `5,000`)—we eliminated thousands of redundant hit-batch queries (**`88,010` queries total**).
6. **The Golden Ratio (`0.618` / `38.2%`) Miracle:**
   With rare letters on the left (fast `1.4 ms` dead ends) and frequent letters on the right (expensive `19.6 ms` hits), we tuned the asymmetric split to **Nature's Golden Ratio (`0.618`)**—the mathematical sweet spot behind Fibonacci search. Combined with `WEP_MSP`, this pushed the DOM method to an all-time record of **`2m 4s`** (**`707.0 Q/s`**, `88,010` queries, **`12,460` hits**)!
7. **The 100% Single Source of Truth (`WEP_100%.js`):**
   To be 100% certain that not a single emoji was missed, we built a conservative SSOT pass (`YIELD_BUDGET_MS = 0`, yielding after every single query) which finished in **`2m 59s`** (`94,097` queries)—confirming **`12,460` hits** and **`3,827` lines** (including single-letter `m -> Ⓜ`).
8. **Hitting the 2-Minute Wall (`2m 0s` / `730.8 Q/s`):**
   In the final micro-optimization sprint, removing the redundant `else { await Promise.resolve(); }` microtask pause, switching `getAttribute('data-emoji')` to `dataset.emoji`, and caching `window.probeState` locally in `findValidChildren` pushed `WEP_MSP.js` to **`2m 0s`** (**`730.8 Q/s`**, `88,010` queries, **`12,460` hits**).

---

## 🧱 The 28-Language Wall

3.5 minutes per language was a triumph of algorithmic optimization in the browser DOM. But simple math revealed the next wall:

- WhatsApp Web supports **28 official CLDR languages**.
- Running all 28 languages in the DOM would still take **over 3 hours of continuous full-throttle computation**.
- Worse: switching languages required manual smartphone intervention, reloading the app, and hoping the browser session didn't crash midway through.

We had built the world's fastest DOM probe. But the DOM itself was still a cage.

---

## ⚡ Phase 5: The Breakthrough – Stepping Outside the DOM

During a deep audit of WhatsApp Web's internal network requests and client-side modules, a revelation occurred:

> **WhatsApp Web does not query a remote server for emoji suggestions, nor does it generate them on the fly. It ships the entire localized dictionary as pre-compiled Webpack chunks straight into the browser's memory.**

Instead of driving the user interface, we intercepted WhatsApp Web's internal module loader:

```javascript
// Accessing WhatsApp Web's internal Webpack runtime
const req = window.require || window.__waRequire;
const jsResource = req("JSResource");
const dict = await jsResource("WAWebLocalesCldrEmojiSuggestion" + langCode).load();
```

Inside this module lay the raw CLDR emoji suggestion dictionaries for all 28 languages!

---

## 🚀 Phase 6: The In-Memory Revolution (< 45 Seconds for ALL Languages)

The moment we realized the data was already in memory, we threw out 1,000 lines of complex DOM workarounds:

- No more fake keyboard inputs.
- No more HarfBuzz font suppression.
- No more layout thrashing or browser freezing.

We replaced the DOM runner with a **Pure In-Memory DFS (Depth-First Search) Engine**:

1. It builds an authentic inverted prefix map directly in RAM.
2. It extracts the dynamic alphabet of each specific language (Cyrillic, Arabic, Thai, Latin, Chinese).
3. It traverses all valid prefix trees algorithmically.
4. **The $O(N)$ Inverted Index:** Instead of comparing 1,910 emojis across 28 dictionaries in an agonizing nested triple-loop ($1,910 \times 28 \times 8,000 \approx 427,000,000$ operations that froze the browser), we implemented a single-pass Inverted Index (`Map<Emoji, Map<Lang, Keywords>>`).

### 📊 The Final Verdict: From Days to Milliseconds

| Metric               | Phase 2 (Raw DOM)     | Phase 3 (DOM 32-Batch) | Phase 4 (Asymmetric Tree) | Phase 6 (WEP In-Memory)       |
|:-------------------- |:--------------------- |:---------------------- |:------------------------- |:----------------------------- |
| **Throughput**       | 20 – 40 Q/s           | ~391 Q/s               | ~414 Q/s                  | **> 15,000 Q/s**              |
| **Single Language**  | ~2 to 3 Hours         | 7 Min 09 Sec           | **3 Min 42 Sec**          | **~0.2 – 0.3 Seconds**        |
| **All 28 Languages** | ~3 to 4 Days          | ~3.5 Hours             | ~1.8 Hours                | **~20 Seconds Total**         |
| **CPU / Fan Strain** | 100% Thermal Throttle | High GPU/Layout Load   | Full CPU Core Load        | **Near-Zero (RAM only)**      |
| **Dataset Output**   | Brittle HTML Scraping | Deduplicated TSV       | Deduplicated TSV          | **Inverted Search-Index TSV** |

---

## 🛠️ The Final Polish: Authentic Human Direction vs. AI Assumptions

Even after bypassing the DOM, our initial in-memory prototype suffered from an AI blind spot: the AI agent blindly ingested raw description phrases from the CLDR suggestion files (like `"white square button"` or `"woman in motorized wheelchair"`), arbitrarily chopping them at 30 characters and flooding single-language files with long, awkward sentences.

The user immediately caught this flaw: *nobody searches for full 30-character sentences in WhatsApp.* The original vision was always pure character-level brute-force exploration (`a -> ap -> app...`) executed directly in RAM, not reading pre-formed sentences.

We stripped the engine back to its purest form:

1. **Dynamic Character-Only Alphabet:** Extracting raw, deduplicated characters (`a-z`, `0-9`, symbols, native scripts) strictly per language file.
2. **Pure DFS Branch Exploration:** Rebuilding the search tree step-by-step from individual letters until clean word boundaries are hit.
3. **Inverted Search-Index TSV (`Keyword -> Emojis`):** Instead of repeating massive keyword lists across thousands of emoji rows, each authentic keyword exists **exactly once** (`beer -> 🍺🍻`), shrinking single-language files down to ~140 KB with instant $O(1)$ search lookups.

The result is lightning-fast: **all 28 languages crawl in just 20–30 seconds** (~0.2 to 0.3s per language, with CJK taking a few seconds due to ~3,000+ unique characters).

---

## ⚡ Phase 7: The 3-Pillar Proof & The Sub-Second Word-Method (< 1s)

Why did we invest so much effort into the slow **DOM Method** ([`WEP_DOM_Method.user.js`](artifacts/WEP_DOM_Method.user.js)) and the **RAM Method** ([`WEP_RAM_Method.user.js`](artifacts/WEP_RAM_Method.user.js))? **To build an incorruptible ground truth.**

When we first inspected Meta's internal CLDR dictionaries, we were skeptical: the entries were full of multi-word phrases containing spaces, even though WhatsApp's `:keyword` autocomplete immediately aborts on any space. We couldn't just trust the raw CLDR strings blindly—we needed to prove how reliable Meta's data actually was.

1. **The Brute-Force Benchmark:** Both the live DOM probe and the RAM-based Prefix-DFS brute-forced every reachable keyword without making any assumptions about the CLDR text.
2. **The First-Token Discovery:** Comparing those brute-force results against the raw CLDR entries revealed the truth: Meta's CLDR labels were loosely formatted, **but 100% usable if you strictly extract only the first token** before the first whitespace (`trimmed.split(/\s+/)[0]`).
3. **The Sub-Second Leap:** Once proven, we built the **Direct Word-Extraction Engine** ([`WEP_WA-Emoji-Probe.user.js`](WEP_WA-Emoji-Probe.user.js)) to read those exact start tokens directly in one pass.
4. **100% Byte-Identical Ground Truth:** Comparing all 28 single-language `.wep.tsv` exports from the ~30s Prefix-DFS engine against the **< 1 second** Word-Method yielded **28/28 byte-for-byte identical files**—and an identical `2,780,526`-byte (`1,907` rows) Master Matrix.

---

## 🔬 Phase 8: The Deep-Bundle Audit – Unmasking `WAWebEmojiSearch`

Just when we thought the story was over, a deep audit of WhatsApp Web's 4.6 MB client bundle (`wa_emoji_search_sources.txt`) uncovered a shocking truth:

1. **The DOM Was Truncating Results (`WAWebFlatList.react`):**
   WhatsApp Web's emoji picker never rendered all matches at once—it used a virtualized `WAWebFlatList` with `extraItems = Math.min(rows.length, 3)`, silently cutting off long emoji lists below the viewport.
2. **The Real Engine Had Zero Limits (`WAWebEmojiSearch`):**
   Inside `WAWebEmojiSearch.emojiSearch(q, trie)`, there was **no result limit at all**. It split queries on `" "`, normalized every result via `EmojiUtil.normalizeEmoji`, and ranked them deterministically (`wordMatchCount * 1e8 + recent * 1e6 + top50 * 1e4 + (1841 - pickerPos)`).
3. **Stepping Straight Into the Live Engine:**
   By hooking `emojiLocaleDictsToTrie([dictEn, dictTarget])` and `emojiSearch()` directly in RAM, we got **100% uncapped, authentic WhatsApp Web results**—growing the 28-language Master Matrix from `2.78 MB` to **`4.47 MB`** (`1,889` normalized emojis).
4. **Scientific Benchmark Series (1 Language `EN` → All 28 Languages `ALL`):**
   - **1 Language (`EN`, `12,460` hits):** Pure brute-force baseline took **`3.92s`** (`872,270` queries) → stacked Blackbox optimizations (`#1, #2, #4, #5, #6, #7`) cut it to **`0.53s`** (`24,926` queries) → `CLDR Direct` (`waTrie`) hit **`0.09s`** (`12,481` queries, `0` dead ends).
   - **All 28 Languages (`ALL`, `~670,818` hits):** Pure brute-force baseline took **`7m 24s`** (`204,134,005` queries) → Blackbox Brute-Force cut it to **`1m 5s`** (`1,353,749` queries) → `CLDR Direct` (`waTrie`) finished in **`3.43s`** (`672,419` queries, `0` dead ends).

---

## 🏁 Phase 9: Real-World Edge Cases – Case-Sensitive Fallback & Native Emoticons

Testing the live datasets inside the companion simulator (**WEF WA-Emoji-Finder**) uncovered three final ground-truth quirks in WhatsApp Web:

1. **The Case-Sensitive Fallback Merge (`v1.0.1`):**
   Typing `keycap` in German WhatsApp returned only 14 emojis instead of 20. Inspecting `WAWebEmojiSearch` revealed why: WhatsApp merges English and the target dictionary via `babelHelpers.extends({}, dictEn, dictTarget)` **before** lowercasing keys. When both languages share an identically cased key (`keycap` in `EN` and `DE`), the target dictionary overwrites English completely. When casing differs (`football` in `EN` vs. `Football` in `DE`), both survive and merge into all 3 emojis (`⚽🏈🏉`). `CLDR Direct` was updated to preserve original keyword casing so simulators can reproduce this exact behavior.
2. **Prefix-Cleaned Source Datasets (`v1.0.2`):**
   Enabling case-insensitive prefix deduplication (`cleanAndDeduplicate()`) inside `CLDR Direct` removed single-letter and short-prefix noise (e.g., `a`, `b`, `Spa` under `🪓`), shrinking `Emoji_Master.wep.tsv` by ~724 KB (to ~2.64 MB) while keeping every reachable emoji and original casing intact.
3. **15 Verified Native Chat Emoticons (`WAWebEmojiNode`):**
   Manual live testing of ~150 classic ASCII and MSN/Skype shortcuts confirmed that WhatsApp Web's chat editor auto-replaces **exactly 15 emojis (26 triggers)** *instantly while typing* without needing a `:` or trailing space: `:) / :-)`, `:( / :-(`, `:D / :-D`, `;) / ;-)`, `:P / :-P / :-p`, `:O / :-o`, `:\ / :-\`, `:-|`, `:-*`, `:'(`, `^_^`, `>_<`, `<3`, `(y) / (Y)`, and `(n) / (N)`.

---

## 🏁 The Takeaway

WEP - WA-Emoji-Probe started as a frantic race to make Chromium click faster. It ended as an elegant demonstration of client-side reverse engineering.

The greatest optimization wasn't making the scraper faster—it was realizing we never needed the scraper in the first place.

---

*Crafted with precision by 🌴 [I.Marcho](https://linktr.ee/imarcho)*
