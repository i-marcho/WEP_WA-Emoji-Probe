# WEP - WA-Emoji-Probe 🎯

> **Autonomous in-memory reverse-engineering probe and master dataset generator for WhatsApp Web's undocumented emoji search engine.**

Extracts, deduplicates, and compiles the authentic keyword-to-emoji search catalog across **all 28 official WhatsApp Web languages** in **under 1 second**—100% client-side in memory, verified against exhaustive DFS brute-force and live DOM probing.

Developed with precision by **🌴 I.Marcho** ([imarcho](https://linktr.ee/imarcho)).

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE.md)
[![Platform: WhatsApp Web](https://img.shields.io/badge/Platform-WhatsApp%20Web-00a884.svg)](https://web.whatsapp.com)
[![Languages: 28 Official Locales](https://img.shields.io/badge/Languages-28%20Official%20Locales-53bdeb.svg)](#-60-ui-locales-vs-28-emoji-dictionaries)
[![Execution Speed: < 1s](https://img.shields.io/badge/Speed-%3C%201s%20for%2028%20Langs-ffd700.svg)](#-scripts--3-pillar-architecture)

---

![WEP Autonomous Probe Demo](WEP_Demo.gif)

| Start HUD | Completed Probe |
| :---: | :---: |
| ![WEP Start](WEP_start.png) | ![WEP End](WEP_end.png) |

---

## 📑 Table of Contents

- [🎯 The Problem & Why WEP Exists](#-the-problem--why-wep-exists)
- [🏗️ Scripts & 3-Pillar Architecture](#️-scripts--3-pillar-architecture)
- [🚀 Quick Start](#-quick-start)
- [📊 The Master Datasets (`.wep.tsv`)](#-the-master-datasets-weptsv)
- [💻 Developer Integration Guide](#-developer-integration-guide)
- [💡 Ideas & Use Cases](#-ideas--use-cases)
- [🔗 Related Project: WEF](#-related-project-wef)
- [🔬 Key Research Findings](#-key-research-findings)
- [🌐 60+ UI Locales vs. 28 Emoji Dictionaries](#-60-ui-locales-vs-28-emoji-dictionaries)
- [💬 Native Chat Emoticon Autocomplete](#-native-chat-emoticon-autocomplete)
- [📜 License & Attribution](#-license--attribution)

---

## 🎯 The Problem & Why WEP Exists

WhatsApp Web and Desktop support an undocumented `:keyword` autocomplete (e.g., `:smile`, `:beer`, `:laugh`), but **Meta provides no public documentation or API**—and the raw Unicode CLDR files inside WhatsApp Web do not match how the search actually behaves:

1. **The Whitespace Barrier:** Typing a space (or non-breaking space `\xa0`) in `:keyword` chat autocomplete **immediately aborts and closes** the popup. Multi-word CLDR phrases like `"ice cream"` or `"thumbs up"` cannot be typed.
2. **Strict Forward Prefix Matching:** WhatsApp matches only from the start of a word (`:smi` ➔ `:smile`), never mid-word substrings (`:mile` returns nothing).
3. **The First-Token Rule (`split(/\s+/)[0]`):** Only the **first word** before the first whitespace is reliably searchable in practice (e.g., **`ice`** ➔ 🍦 for *"ice cream"*, **`thumbs`** ➔ 👍 for *"thumbs up"*).

**WEP** hooks directly into WhatsApp Web's internal Webpack runtime (`JSResource`), extracts all 28 localized CLDR modules, applies the verified First-Token + Trie deduplication rules, and exports clean `.wep.tsv` datasets in **< 1 second**.

📖 *Want the full engineering journey? Read [The Story of WEP (STORY.md)](STORY.md).*

---

## 🏗️ Scripts & 3-Pillar Architecture

WEP is backed by three independent probes that cross-verify each other:

| Script | Method | Speed (28 Langs) | Purpose |
| :--- | :--- | :--- | :--- |
| [`WEP_WA-Emoji-Probe.user.js`](WEP_WA-Emoji-Probe.user.js) | **Direct Word-Extraction** (In-Memory) | **< 1 second** | **Primary production probe.** Extracts verified start tokens directly from all 28 CLDR modules with live HUD & TSV export. |
| [`WEP_RAM_Method.user.js`](artifacts/WEP_RAM_Method.user.js) | **RAM Method** (In-Memory Prefix DFS) | ~25–30 seconds | **Archived brute-force validator.** Explores the full character-level prefix tree in RAM; produces **28/28 byte-identical** TSVs to the Word-Method. |
| [`WEP_DOM_Method.user.js`](artifacts/WEP_DOM_Method.user.js) | **DOM Method** (Live Browser UI Scraper) | ~4 min / lang | **Live UI verifier.** Types into WhatsApp Web's actual emoji picker to verify active `UI` vs. `CLDR` fallback behavior. |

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
   - In **< 1 second**, all `.wep.tsv` datasets are compiled and downloaded automatically.

> [!TIP]
> **Closed the HUD with `✕`?** Click back into the Console, press **`↑`** (Up Arrow), and hit **`Enter`** to reopen it.

### Option B: UserScript Manager (Tampermonkey / Violentmonkey)

Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/), create a new script, and paste [`WEP_WA-Emoji-Probe.user.js`](WEP_WA-Emoji-Probe.user.js). It is pre-configured with `@match https://web.whatsapp.com/*`.

---

## 📊 The Master Datasets (`.wep.tsv`)

### 1. Single-Language Inverted Search Index (`WEP_WA-Emoji-Probe_Hits_<Lang>.wep.tsv`)

Maps each authentic search keyword to its corresponding emojis (~80–160 KB per language, $O(1)$ lookup):

```tsv
Keyword	Emojis
apple	🍎🍏
beer	🍺🍻
cat	🐱🐈🐈‍⬛
dog	🐶🐕🦮🐕‍🦺
laugh	😀😃😄😆😂🤣
```

### 2. Master Multilingual Matrix (`WEP_WA-Emoji-Probe_Master_28_Languages.wep.tsv`)

A unified matrix covering all 28 languages (`1,907` emoji rows, ~2.78 MB):

```tsv
Emoji	Keywords_En	Keywords_De	Keywords_Es	Keywords_Fr	...
🐶	dog,puppy,face	hund,welpe,gesicht	perro,cachorro	chien,chiot	...
🍻	beer,mug,clinking	bier,krüge,anstoßen	cerveza,jarras	bière,chopes	...
```

---

## 💻 Developer Integration Guide

### JavaScript / TypeScript

```javascript
const response = await fetch('WEP_WA-Emoji-Probe_Hits_En.wep.tsv');
const tsvText = await response.text();
const searchIndex = new Map(
  tsvText.trim().split('\n').slice(1).map(line => line.split('\t'))
);

console.log(searchIndex.get('beer')); // "🍺🍻"
```

### Python

```python
import csv

with open('WEP_WA-Emoji-Probe_Hits_En.wep.tsv', 'r', encoding='utf-8') as f:
    reader = csv.reader(f, delimiter='\t')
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

## 🔗 Related Project: WhatsApp Emoji Finder (WEF)

Looking for a ready-to-use tool built on top of this? Check out **WhatsApp Emoji Finder (WEF)** — coming soon:

👉 **[WhatsApp Emoji Finder (WEF) — [HIER LINK EINFÜGEN]]**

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
5. **3-Pillar Byte-Identical Proof:**  
   Comparing all 28 single-language `.wep.tsv` exports from `WEP_RAM_Method.user.js` (~30s) against `WEP_WA-Emoji-Probe.user.js` (**< 1s**) yields **28/28 byte-for-byte identical files**.

---

## 🌐 60+ UI Locales vs. 28 Emoji Dictionaries

| Group | Code | Language Name | Internal Module Name |
| :--- | :--- | :--- | :--- |
| **Western Europe & Americas** | `En` | English (Base CLDR) | `WAWebLocalesCldrEmojiSuggestionEn` |
| | `De` | German (Deutsch) | `WAWebLocalesCldrEmojiSuggestionDe` |
| | `Es` | Spanish (Español) | `WAWebLocalesCldrEmojiSuggestionEs` |
| | `Fr` | French (Français) | `WAWebLocalesCldrEmojiSuggestionFr` |
| | `It` | Italian (Italiano) | `WAWebLocalesCldrEmojiSuggestionIt` |
| | `Pt` | Portuguese (Português) | `WAWebLocalesCldrEmojiSuggestionPt` |
| | `Nl` | Dutch (Nederlands) | `WAWebLocalesCldrEmojiSuggestionNl` |
| **Central & Eastern Europe** | `Ru` | Russian (Русский) | `WAWebLocalesCldrEmojiSuggestionRu` |
| | `Uk` | Ukrainian (Українська) | `WAWebLocalesCldrEmojiSuggestionUk` |
| | `Pl` | Polish (Polski) | `WAWebLocalesCldrEmojiSuggestionPl` |
| | `Cs` | Czech (Čeština) | `WAWebLocalesCldrEmojiSuggestionCs` |
| | `Sk` | Slovak (Slovenčina) | `WAWebLocalesCldrEmojiSuggestionSk` |
| | `Hu` | Hungarian (Magyar) | `WAWebLocalesCldrEmojiSuggestionHu` |
| | `Ro` | Romanian (Română) | `WAWebLocalesCldrEmojiSuggestionRo` |
| **Middle East & South Asia** | `Ar` | Arabic (العربية) | `WAWebLocalesCldrEmojiSuggestionAr` |
| | `Fa` | Persian / Farsi (فارسی) | `WAWebLocalesCldrEmojiSuggestionFa` |
| | `Tr` | Turkish (Türkçe) | `WAWebLocalesCldrEmojiSuggestionTr` |
| | `Ur` | Urdu (اردو) | `WAWebLocalesCldrEmojiSuggestionUr` |
| | `Hi` | Hindi (हिन्दी) | `WAWebLocalesCldrEmojiSuggestionHi` |
| | `Bn` | Bengali (বাংলা) | `WAWebLocalesCldrEmojiSuggestionBn` |
| | `Gu` | Gujarati (ગુજરાતી) | `WAWebLocalesCldrEmojiSuggestionGu` |
| | `Mr` | Marathi (मराठी) | `WAWebLocalesCldrEmojiSuggestionMr` |
| **East & Southeast Asia** | `ZhCn` | Chinese Simplified (简体中文) | `WAWebLocalesCldrEmojiSuggestionZhCn` |
| | `ZhTw` | Chinese Traditional (繁體中文) | `WAWebLocalesCldrEmojiSuggestionZhTw` |
| | `ZhHk` | Chinese Hong Kong (香港中文) | `WAWebLocalesCldrEmojiSuggestionZhHk` |
| | `Id` | Indonesian (Bahasa Indonesia) | `WAWebLocalesCldrEmojiSuggestionId` |
| | `Ms` | Malay (Bahasa Melayu) | `WAWebLocalesCldrEmojiSuggestionMs` |
| | `Th` | Thai (ไทย) | `WAWebLocalesCldrEmojiSuggestionTh` |
| **EN-Fallback (Live-Verified)** | `AF`, `SQ`, `AZ`, `BG`, `CA`, `HR`, `DA`, `ET`, `FI`, `EL`, `HE`, `JA`, `KN`, `KK`, `KO`, `LV`, `LT`, `MK`, `ML`, `NB`, `PA`, `SR`, `SL`, `SW`, `SV`, `TA`, `TE`, `UZ`, `VI` | 29 UI Locales (`CLDR: EN`) | `WAWebLocalesCldrEmojiSuggestionEn` *(Fallback)* |
| | `AM`, `FIL`, `HA`, `GA`, `LO`, `OM` | 6 Locales (`UI: EN \| CLDR: EN`) | `WAWebLocalesCldrEmojiSuggestionEn` *(Full Fallback)* |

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

| Shortcut | Emoji | Hex Code | Description |
| :---: | :---: | :---: | :--- |
| `(y)`, `(Y)` | 👍 | `U+1F44D` | Thumbs Up |
| `(n)`, `(N)` | 👎 | `U+1F44E` | Thumbs Down |
| `:-)` | 🙂 | `U+1F642` | Slightly Smiling Face |
| `:-(` | 🙁 | `U+1F641` | Slightly Frowning Face |
| `:-p`, `:-P` | 😛 | `U+1F61B` | Face with Tongue |
| `:-\` | 😕 | `U+1F615` | Confused Face |
| `:-D` | 😀 | `U+1F600` | Grinning Face |
| `:-o` | 😮 | `U+1F62E` | Face with Open Mouth |
| `;-)` | 😉 | `U+1F609` | Winking Face |
| `:-*` | 😘 | `U+1F618` | Face Blowing a Kiss |
| `:-\|` | 😐 | `U+1F610` | Neutral Face |
| `:'(` | 😢 | `U+1F622` | Crying Face |
| `^_^` | 😁 | `U+1F601` | Beaming Face with Smiling Eyes |
| `<3` | ❤️ | `U+2764` | Red Heart |
| `>_<` | 😆 | `U+1F606` | Grinning Squinting Face |

---

## 📜 License & Attribution

Developed with passion by **🌴 I.Marcho** ([https://linktr.ee/imarcho](https://linktr.ee/imarcho)).

Released under the **[MIT License](LICENSE.md)** — free for personal, educational, and commercial use with attribution.
