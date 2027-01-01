// ==UserScript==
// @name         WEP - WA-Emoji-Probe
// @namespace    https://linktr.ee/imarcho
// @version      1.0.3
// @description  In-memory discovery probe for WhatsApp Web's emoji search engine (WAWebEmojiSearch). Supports direct waTrie traversal, CLDR-seeded prefix-split DFS, and multi-language TSV export.
// @author       I.Marcho
// @match        https://web.whatsapp.com/*
// @noframes
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    // =========================================================================
    // ⚙️ CORE CONSTANTS
    // =========================================================================
    const SCRIPT_VERSION = (typeof GM_info !== 'undefined' && GM_info && GM_info.script && GM_info.script.version) ? GM_info.script.version : '1.0.3';
    const HUD_UPDATE_INTERVAL_MS = 50;
    const YIELD_BUDGET_TUNED_MS = 100;
    const EMPTY_ARRAY = Object.freeze([]);
    const HUD_STYLE_ID = 'wep-hud-styles';
    const THEME = {
        bg: '#111b21',
        card: '#182229',
        surface: '#202c33',
        border: '#2a3942',
        accent: '#00a884',
        info: '#53bdeb',
        warn: '#ffd700',
        danger: '#ea4335',
        text: '#e9edef',
        muted: '#8696a0',
        white: '#ffffff'
    };

    if (window.__WhatsEmojiProbeLoaded) {
        console.log("ℹ️ WEP - WA-Emoji-Probe is already loaded.");
        return;
    }
    window.__WhatsEmojiProbeLoaded = true;

    // =========================================================================
    // ⚡ ZERO-LATENCY MACRO-TASK SCHEDULER (MessageChannel)
    // =========================================================================
    const yieldChannel = new MessageChannel();
    const yieldCallbacks = [];
    let yieldChannelClosed = false;
    yieldChannel.port1.onmessage = () => {
        const cb = yieldCallbacks.shift();
        if (cb) cb();
    };
    const yieldZeroMs = () => {
        if (yieldChannelClosed) return Promise.resolve();
        return new Promise(resolve => {
            yieldCallbacks.push(resolve);
            yieldChannel.port2.postMessage(null);
        });
    };

    // =========================================================================
    // ⚙️ GLOBAL STATE & DYNAMIC CLDR LOCALE REGISTRY (ISO / BCP-47 CATALOG)
    // =========================================================================
    const LOCALE_METADATA_CATALOG = {
        En: { flag: "🇬🇧", name: "English (Base CLDR)" },
        De: { flag: "🇩🇪", name: "German (Deutsch)" },
        Es: { flag: "🇪🇸", name: "Spanish (Español)" },
        Fr: { flag: "🇫🇷", name: "French (Français)" },
        It: { flag: "🇮🇹", name: "Italian (Italiano)" },
        Pt: { flag: "🇵🇹", name: "Portuguese (Português)" },
        PtBr: { flag: "🇧🇷", name: "Portuguese Brazil (Português Brasil)" },
        PtPt: { flag: "🇵🇹", name: "Portuguese Portugal (Português Portugal)" },
        Nl: { flag: "🇳🇱", name: "Dutch (Nederlands)" },
        Ru: { flag: "🇷🇺", name: "Russian (Русский)" },
        Uk: { flag: "🇺🇦", name: "Ukrainian (Українська)" },
        Pl: { flag: "🇵🇱", name: "Polish (Polski)" },
        Cs: { flag: "🇨🇿", name: "Czech (Čeština)" },
        Sk: { flag: "🇸🇰", name: "Slovak (Slovenčina)" },
        Hu: { flag: "🇭🇺", name: "Hungarian (Magyar)" },
        Ro: { flag: "🇷🇴", name: "Romanian (Română)" },
        Ar: { flag: "🇸🇦", name: "Arabic (العربية)" },
        Fa: { flag: "🇮🇷", name: "Persian / Farsi (فارسی)" },
        Tr: { flag: "🇹🇷", name: "Turkish (Türkçe)" },
        Ur: { flag: "🇵🇰", name: "Urdu (اردو)" },
        Hi: { flag: "🇮🇳", name: "Hindi (हिन्दी)" },
        Bn: { flag: "🇧🇩", name: "Bengali (বাংলা)" },
        Gu: { flag: "🇮🇳", name: "Gujarati (ગુજરાતી)" },
        Mr: { flag: "🇮🇳", name: "Marathi (मराठी)" },
        Ta: { flag: "🇮🇳", name: "Tamil (தமிழ்)" },
        Te: { flag: "🇮🇳", name: "Telugu (తెలుగు)" },
        Kn: { flag: "🇮🇳", name: "Kannada (ಕನ್ನಡ)" },
        Ml: { flag: "🇮🇳", name: "Malayalam (മലയാളം)" },
        Pa: { flag: "🇮🇳", name: "Punjabi (ਪੰਜਾਬੀ)" },
        ZhCn: { flag: "🇨🇳", name: "Chinese Simplified (简体中文)" },
        ZhTw: { flag: "🇹🇼", name: "Chinese Traditional (繁體中文)" },
        ZhHk: { flag: "🇭🇰", name: "Chinese Hong Kong (香港中文)" },
        Ja: { flag: "🇯🇵", name: "Japanese (日本語)" },
        Ko: { flag: "🇰🇷", name: "Korean (한국어)" },
        Id: { flag: "🇮🇩", name: "Indonesian (Bahasa Indonesia)" },
        Ms: { flag: "🇲🇾", name: "Malay (Bahasa Melayu)" },
        Th: { flag: "🇹🇭", name: "Thai (ไทย)" },
        Vi: { flag: "🇻🇳", name: "Vietnamese (Tiếng Việt)" },
        Fil: { flag: "🇵🇭", name: "Filipino" },
        Tl: { flag: "🇵🇭", name: "Tagalog" },
        He: { flag: "🇮🇱", name: "Hebrew (עברית)" },
        El: { flag: "🇬🇷", name: "Greek (Ελληνικά)" },
        Sv: { flag: "🇸🇪", name: "Swedish (Svenska)" },
        Da: { flag: "🇩🇰", name: "Danish (Dansk)" },
        Fi: { flag: "🇫🇮", name: "Finnish (Suomi)" },
        Nb: { flag: "🇳🇴", name: "Norwegian Bokmål (Norsk bokmål)" },
        Nn: { flag: "🇳🇴", name: "Norwegian Nynorsk (Norsk nynorsk)" },
        Bg: { flag: "🇧🇬", name: "Bulgarian (Български)" },
        Hr: { flag: "🇭🇷", name: "Croatian (Hrvatski)" },
        Sr: { flag: "🇷🇸", name: "Serbian (Српски)" },
        Sl: { flag: "🇸🇮", name: "Slovenian (Slovenščina)" },
        Et: { flag: "🇪🇪", name: "Estonian (Eesti)" },
        Lv: { flag: "🇱🇻", name: "Latvian (Latviešu)" },
        Lt: { flag: "🇱🇹", name: "Lithuanian (Lietuvių)" },
        Ka: { flag: "🇬🇪", name: "Georgian (ქართული)" },
        Am: { flag: "🇪🇹", name: "Amharic (አማርኛ)" },
        Sw: { flag: "🇰🇪", name: "Swahili (Kiswahili)" },
        Uz: { flag: "🇺🇿", name: "Uzbek (Oʻzbekcha)" },
        Kk: { flag: "🇰🇿", name: "Kazakh (Қазақша)" },
        Az: { flag: "🇦🇿", name: "Azerbaijani (Azərbaycan)" }
    };

    const localeDisplayNames = (typeof Intl !== 'undefined' && Intl.DisplayNames)
        ? new Intl.DisplayNames(['en'], { type: 'language' })
        : null;

    let ALL_LANGUAGES = [];

    const probeState = {
        isRunning: false,
        stopRequested: false,
        runId: 0,
        hits: new Map(),
        realQueries: 0,
        subChecks: 0,
        deadEnds: 0,
        totalStartTime: 0,
        cumHits: 0,
        cumQueries: 0,
        cumSubChecks: 0,
        cumDeadEnds: 0,
        mode: 'cldr' // 'cldr' (📖 CLDR Direct / waTrie) | 'bruteforce' (🔍 CLDR-seeded Prefix-Split DFS)
    };

    // =========================================================================
    // 🧠 WEBPACK MODULE HOOK & AUTHENTIC SEARCH ENGINE (WAWebEmojiSearch)
    // =========================================================================
    let cachedRequire = null;
    function getRequire() {
        if (cachedRequire) return cachedRequire;
        let req = window.require || window.__waRequire;
        if (!req) {
            const chunk = window.webpackChunkwhatsapp_web_client;
            if (chunk && typeof chunk.push === 'function') chunk.push([[Symbol()], {}, (r) => { req = r; }]);
        }
        if (typeof req === 'function') cachedRequire = req;
        return req;
    }

    async function getEmojiSearchModule() {
        const req = getRequire();
        if (!req) return { mod: null, error: 'Webpack require() unavailable' };
        try {
            const mod = req("WAWebEmojiSearch");
            if (mod && typeof mod.emojiSearch === 'function' && typeof mod.emojiLocaleDictsToTrie === 'function') {
                return { mod, error: null };
            }
        } catch (_) { }
        let jsResource;
        try {
            jsResource = req("JSResource");
        } catch (_) {
            return { mod: null, error: 'JSResource module missing' };
        }
        if (typeof jsResource !== 'function') {
            return { mod: null, error: 'JSResource is not callable' };
        }
        try {
            const mod = await jsResource("WAWebEmojiSearch").load();
            if (!mod || typeof mod.emojiSearch !== 'function' || typeof mod.emojiLocaleDictsToTrie !== 'function') {
                return { mod: null, error: 'WAWebEmojiSearch API changed' };
            }
            return { mod, error: null };
        } catch (e) {
            console.error("❌ Failed to load WAWebEmojiSearch:", e);
            return { mod: null, error: 'WAWebEmojiSearch load failed' };
        }
    }

    const dictCache = new Map();
    async function fetchDictionary(langCode) {
        if (dictCache.has(langCode)) return dictCache.get(langCode);
        const req = getRequire();
        if (!req) return null;
        try {
            const jsResource = req("JSResource");
            const dict = await jsResource("WAWebLocalesCldrEmojiSuggestion" + langCode).load();
            if (dict) dictCache.set(langCode, dict);
            return dict;
        } catch (e) {
            console.error(`Error loading WAWebLocalesCldrEmojiSuggestion${langCode}:`, e);
            return null;
        }
    }

    // =========================================================================
    // 🌐 DYNAMIC LOCALE SCANNER & ADAPTIVE RUNTIME REGISTRY
    // =========================================================================
    function resolveLocaleLabel(code) {
        const meta = LOCALE_METADATA_CATALOG[code];
        if (meta) return { flag: meta.flag, name: meta.name };
        try {
            if (localeDisplayNames) {
                const bcp = code.replace(/([a-z])([A-Z])/g, '$1-$2');
                const resolved = localeDisplayNames.of(bcp);
                if (resolved && resolved !== bcp) {
                    return { flag: "🌐", name: resolved };
                }
            }
        } catch (_) { }
        return { flag: "🌐", name: "Meta Detected Locale" };
    }

    function detectUILocaleCode() {
        const req = getRequire();
        try {
            if (req) {
                const l10n = req("WAWebL10N");
                if (l10n && typeof l10n.getNormalizedLocale === 'function') {
                    const norm = l10n.getNormalizedLocale();
                    if (norm) {
                        return norm.split(/[-_]/).map(p => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join('');
                    }
                }
            }
        } catch (_) { }
        const raw = (document.documentElement.lang || navigator.language || 'en').replace(/[^a-zA-Z]/g, '');
        return raw ? raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase() : 'En';
    }

    function buildLanguageListFromCodes(codeSet) {
        const list = Array.from(codeSet).map(code => {
            const { flag, name } = resolveLocaleLabel(code);
            return { code, name: `${flag} ${code.toUpperCase()} – ${name}` };
        });

        list.sort((a, b) => {
            if (a.code === 'En') return -1;
            if (b.code === 'En') return 1;
            return a.code.localeCompare(b.code);
        });

        ALL_LANGUAGES = [
            { code: "ALL", name: `🌍 All ${list.length} Languages (Auto-Crawl & Merge)` },
            ...list
        ];
        return ALL_LANGUAGES;
    }

    const CLDR_MODULE_PREFIX = 'WAWebLocalesCldrEmojiSuggestion';
    const CLDR_LOCALE_RE = /WAWebLocalesCldrEmojiSuggestion([A-Za-z0-9_]+)/g;
    const VALID_LOCALE_CODE_RE = /^[A-Za-z0-9_]{1,16}$/;

    function extractLocaleCodesFromText(text, targetSet) {
        if (!text || text.indexOf(CLDR_MODULE_PREFIX) === -1) return;
        CLDR_LOCALE_RE.lastIndex = 0;
        let m;
        while ((m = CLDR_LOCALE_RE.exec(text)) !== null) {
            if (VALID_LOCALE_CODE_RE.test(m[1])) targetSet.add(m[1]);
        }
    }

    async function runConcurrentPool(items, concurrency, workerFn, shouldStop = null) {
        let nextIdx = 0;
        const worker = async () => {
            while (nextIdx < items.length && !(shouldStop && shouldStop())) {
                const idx = nextIdx++;
                await workerFn(items[idx], idx);
            }
        };
        await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
    }

    function discoverAvailableLanguages() {
        const discovered = new Set();
        for (let i = 0; i < document.scripts.length; i++) {
            const s = document.scripts[i];
            if (s.textContent) extractLocaleCodesFromText(s.textContent, discovered);
            if (s.src) extractLocaleCodesFromText(s.src, discovered);
        }
        if (document.head) extractLocaleCodesFromText(document.head.innerHTML, discovered);
        return buildLanguageListFromCodes(discovered);
    }

    let bundleScanCompleted = false;
    async function discoverLanguagesFromBundlesIfNeeded() {
        if (bundleScanCompleted) return;
        bundleScanCompleted = true;
        const discovered = new Set(ALL_LANGUAGES.filter(l => l.code !== 'ALL').map(l => l.code));
        const urls = [...new Set(
            performance.getEntriesByType('resource')
                .map(r => r.name)
                .filter(u => u.includes('.js') && !u.includes('blob:'))
        )];
        await runConcurrentPool(urls, 6, async (url) => {
            try {
                const res = await fetch(url);
                if (res.ok) extractLocaleCodesFromText(await res.text(), discovered);
            } catch (_) { }
        });

        if (discovered.size > ALL_LANGUAGES.length - 1) {
            buildLanguageListFromCodes(discovered);
            if (probeState.isRunning) return;
            const sel = hudRefs.langSelect;
            if (sel) {
                const prevVal = sel.value;
                sel.textContent = '';
                for (const l of ALL_LANGUAGES) {
                    sel.appendChild(createHudEl('option', { value: l.code, text: l.name }));
                }
                if (ALL_LANGUAGES.some(l => l.code === prevVal)) sel.value = prevVal;
                sel.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }
    }

    // =========================================================================
    // 🔍 DUAL-MODE PROBE ENGINE
    // =========================================================================
    function splitTokens(tokens) {
        const len = tokens.length;
        // Golden-ratio split keeps rarer chars (sorted ascending) in the larger left branch to trigger empty-branch exclusion earlier
        const splitIdx = Math.max(1, Math.min(len - 1, Math.floor(len * 0.618)));
        return [tokens.slice(0, splitIdx), tokens.slice(splitIdx)];
    }

    let lastYieldTime = performance.now();

    async function maybeYield(label, stackDepth, yieldBudget) {
        if ((performance.now() - lastYieldTime) >= yieldBudget) {
            updateHUDUI(label, stackDepth, false);
            await yieldZeroMs();
            lastYieldTime = performance.now();
            return true;
        }
        return false;
    }

    async function findValidChildren(tokens, runSearch, stackDepth, yieldBudget, isAborted, knownFound = null, guaranteedMinFound = null) {
        const state = probeState;
        if (isAborted() || tokens.length === 0) return EMPTY_ARRAY;

        await maybeYield(tokens[0], stackDepth, yieldBudget);
        if (isAborted()) return EMPTY_ARRAY;

        // Leaf node (1 single candidate token)
        if (tokens.length === 1) {
            const token = tokens[0];
            state.subChecks++;
            if (knownFound) {
                state.hits.set(token, knownFound);
                return [token];
            }
            state.realQueries++;
            const tokenHits = runSearch(token);
            if (tokenHits.length > 0) {
                state.hits.set(token, tokenHits);
                return [token];
            }
            return EMPTY_ARRAY;
        }

        // Batch query via space-delimited multi-word search
        let found = knownFound;
        if (!found && !guaranteedMinFound) {
            state.realQueries++;
            state.subChecks += tokens.length;
            found = runSearch(tokens.join(' '));
            if (found.length === 0) return EMPTY_ARRAY;
        }
        const activeFound = found || guaranteedMinFound;
        const [leftChunk, rightChunk] = splitTokens(tokens);

        const leftHits = await findValidChildren(leftChunk, runSearch, stackDepth, yieldBudget, isAborted, null, null);
        if (isAborted()) return leftHits;

        // Empty-branch exclusion: reuse parent hits if left chunk yielded nothing
        const passDownFound = leftHits.length === 0 ? found : null;

        // Cascading missing-set pruning: propagate remaining unmatched emojis to right chunk
        let passDownMinFound = null;
        if (!passDownFound && activeFound && rightChunk.length > 1) {
            if (leftHits.length === 0) {
                passDownMinFound = activeFound;
            } else {
                const leftUnion = new Set();
                for (let j = 0; j < leftHits.length; j++) {
                    const h = state.hits.get(leftHits[j]);
                    if (h) for (let k = 0; k < h.length; k++) leftUnion.add(h[k]);
                }
                const missing = activeFound.filter(e => !leftUnion.has(e));
                if (missing.length > 0) passDownMinFound = missing;
            }
        }

        const rightHits = await findValidChildren(rightChunk, runSearch, stackDepth, yieldBudget, isAborted, passDownFound, passDownMinFound);
        return leftHits.length === 0 ? rightHits : (rightHits.length === 0 ? leftHits : leftHits.concat(rightHits));
    }

    const enStatsCache = new WeakMap();
    function extractDictionaryStats(dict, targetCharFreq, targetCandidateWords, currentMaxLen, skipKeysFrom = null) {
        let maxWordLen = currentMaxLen;
        for (const rawPhrase of Object.keys(dict)) {
            if (skipKeysFrom && Object.prototype.hasOwnProperty.call(skipKeysFrom, rawPhrase)) continue;
            const lower = rawPhrase.toLowerCase().trim();
            if (!lower) continue;
            if (lower.length > maxWordLen) maxWordLen = lower.length;

            const primaryToken = lower.split(' ')[0];
            if (primaryToken) {
                targetCandidateWords.add(primaryToken);
                if (primaryToken.length > maxWordLen) maxWordLen = primaryToken.length;
            }
            const subTokens = lower.split(/[\s\u00A0\uFF0C、]+/);
            for (let i = 0; i < subTokens.length; i++) {
                const tok = subTokens[i];
                if (tok) {
                    targetCandidateWords.add(tok);
                    if (tok.length > maxWordLen) maxWordLen = tok.length;
                }
            }

            for (let i = 0; i < lower.length; i++) {
                const ch = lower[i];
                if (ch !== ' ' && ch !== '\t' && ch !== '\n' && ch !== '\r') {
                    targetCharFreq.set(ch, (targetCharFreq.get(ch) || 0) + 1);
                }
            }
        }
        return maxWordLen;
    }

    function getPrecomputedEnStats(dictEn) {
        if (enStatsCache.has(dictEn)) return enStatsCache.get(dictEn);
        const charFreq = new Map();
        const candidateWords = new Set();
        const maxWordLen = extractDictionaryStats(dictEn, charFreq, candidateWords, 20);
        const stats = { charFreq, candidateWords, maxWordLen };
        enStatsCache.set(dictEn, stats);
        return stats;
    }

    async function runDirectTrieWalk(waTrie, runSearch, getDynamicChars, yieldBudget, isAborted, rawDict = null) {
        const state = probeState;
        // Preserve original casing from raw CLDR dictionary (e.g. "Football" vs "keycap")
        // so downstream simulators can replicate WhatsApp's case-sensitive { ...dictEn, ...dictTarget } merge
        const originalCaseMap = new Map();
        if (rawDict && typeof rawDict === 'object') {
            const rawKeys = Object.keys(rawDict);
            for (let i = 0; i < rawKeys.length; i++) {
                const firstWord = rawKeys[i].trim().split(/[\s\u00A0]+/)[0];
                if (!firstWord) continue;
                const lower = firstWord.toLowerCase();
                if (!originalCaseMap.has(lower)) originalCaseMap.set(lower, new Set());
                originalCaseMap.get(lower).add(firstWord);
            }
        }

        const trieKeywords = new Set();
        let rootMatches = null;
        try {
            rootMatches = waTrie.getMatches('');
        } catch (_) {
            rootMatches = null;
        }
        if (Array.isArray(rootMatches) && rootMatches.length > 0) {
            for (let i = 0; i < rootMatches.length; i++) {
                if (rootMatches[i] && rootMatches[i].keyword) trieKeywords.add(rootMatches[i].keyword);
            }
        } else {
            const dynamicChars = getDynamicChars();
            for (let i = 0; i < dynamicChars.length; i++) {
                if (isAborted()) break;
                const ch = dynamicChars[i];
                const matches = waTrie.getMatches(ch);
                if (Array.isArray(matches)) {
                    for (let m = 0; m < matches.length; m++) {
                        if (matches[m] && matches[m].keyword) trieKeywords.add(matches[m].keyword);
                    }
                }
                await maybeYield(`Trie ${ch}`, trieKeywords.size, yieldBudget);
            }
        }

        // Extract only the first word (up to whitespace / NBSP) per keyword — no prefix expansion
        const validNodes = new Set();
        for (const kw of trieKeywords) {
            const firstWord = kw.trim().split(/[\s\u00A0]+/)[0];
            if (!firstWord) continue;
            const origForms = originalCaseMap.get(firstWord.toLowerCase());
            if (origForms && origForms.size > 0) {
                for (const orig of origForms) validNodes.add(orig);
            } else {
                validNodes.add(firstWord);
            }
        }

        const sortedNodes = Array.from(validNodes).sort();
        for (let i = 0; i < sortedNodes.length; i++) {
            if (isAborted()) break;
            const node = sortedNodes[i];
            state.realQueries++;
            state.subChecks++;
            const res = runSearch(node);
            if (res.length > 0) state.hits.set(node, res);
            await maybeYield(node, sortedNodes.length - i, yieldBudget);
        }
    }

    function partitionAndVerifyCldrChildren(prefix, cldrNext, dynamicChars, runSearch) {
        const state = probeState;
        const verified = [];
        const nonCldr = [];
        for (let i = 0; i < dynamicChars.length; i++) {
            const ch = dynamicChars[i];
            const token = prefix + ch;
            if (cldrNext && cldrNext.has(ch)) {
                if (!state.hits.has(token)) {
                    state.realQueries++;
                    state.subChecks++;
                    const h = runSearch(token);
                    if (h.length > 0) state.hits.set(token, h);
                }
                if (state.hits.has(token)) verified.push(token);
            } else {
                nonCldr.push(token);
            }
        }
        return { verified, nonCldr };
    }

    async function runSeededDfsProbe(runSearch, candidateWords, dynamicChars, maxDepth, yieldBudget, isAborted) {
        const state = probeState;

        // Phase 1: Verify CLDR candidate words & build verified Trie
        const cldrTrie = new Map();
        for (const word of candidateWords) {
            if (isAborted()) break;
            state.realQueries++;
            state.subChecks++;
            const res = runSearch(word);
            if (res.length > 0) {
                state.hits.set(word, res);
                for (let i = 0; i < word.length; i++) {
                    const pref = word.slice(0, i);
                    let nextSet = cldrTrie.get(pref);
                    if (!nextSet) {
                        nextSet = new Set();
                        cldrTrie.set(pref, nextSet);
                    }
                    nextSet.add(word[i]);
                }
            }
            await maybeYield(`WL ${word}`, 0, yieldBudget);
        }
        if (isAborted()) return;

        // Level 1: Initialize DFS Root Stack
        const stack = [];
        const { verified: verifiedRoots, nonCldr: nonCldrRoots } = partitionAndVerifyCldrChildren('', cldrTrie.get(''), dynamicChars, runSearch);
        const extraRoots = await findValidChildren(nonCldrRoots, runSearch, 0, yieldBudget, isAborted);
        const allRoots = verifiedRoots.concat(extraRoots);
        for (let i = allRoots.length - 1; i >= 0; i--) stack.push(allRoots[i]);

        // Phase 2: Exhaustive DFS Loop
        while (stack.length > 0 && !isAborted()) {
            const current = stack.pop();

            if (current.length < maxDepth) {
                if (cldrTrie.has(current)) {
                    const { verified: cldrChildren, nonCldr: nonCldrChildren } = partitionAndVerifyCldrChildren(current, cldrTrie.get(current), dynamicChars, runSearch);
                    const validNonCldr = await findValidChildren(nonCldrChildren, runSearch, stack.length, yieldBudget, isAborted);
                    if (cldrChildren.length + validNonCldr.length === 0) {
                        state.deadEnds++;
                    } else {
                        for (let i = cldrChildren.length - 1; i >= 0; i--) stack.push(cldrChildren[i]);
                        for (let i = validNonCldr.length - 1; i >= 0; i--) stack.push(validNonCldr[i]);
                    }
                } else {
                    const candidateChildren = new Array(dynamicChars.length);
                    for (let i = 0; i < dynamicChars.length; i++) {
                        candidateChildren[i] = current + dynamicChars[i];
                    }
                    const validChildren = await findValidChildren(candidateChildren, runSearch, stack.length, yieldBudget, isAborted);
                    if (validChildren.length === 0) {
                        state.deadEnds++;
                    } else {
                        for (let i = validChildren.length - 1; i >= 0; i--) stack.push(validChildren[i]);
                    }
                }
            } else {
                state.deadEnds++;
            }

            await maybeYield(current, stack.length, yieldBudget);
        }
    }

    async function runEmojiProbe(emojiSearchMod, dictEn, dictTarget, langCode, activeRunId = probeState.runId) {
        const state = probeState;
        const isAborted = () => state.stopRequested || state.runId !== activeRunId;
        const isCldrDirect = (state.mode === 'cldr');
        const yieldBudget = YIELD_BUDGET_TUNED_MS;

        state.hits = new Map();
        state.realQueries = 0;
        state.subChecks = 0;
        state.deadEnds = 0;
        lastYieldTime = performance.now();

        // CLDR Direct runs strictly isolated per language ([dictTarget]); Brute-Force mirrors WhatsApp's EN fallback ([dictEn, dictTarget])
        const dicts = isCldrDirect
            ? [dictTarget || dictEn]
            : ((langCode === 'En' || !dictTarget) ? [dictEn] : [dictEn, dictTarget]);
        const waTrie = await emojiSearchMod.emojiLocaleDictsToTrie(dicts);
        const runSearch = (q) => {
            const res = emojiSearchMod.emojiSearch(q, waTrie);
            return Array.isArray(res) ? res : [];
        };

        const buildStats = () => {
            let charFreq, candidateWords, maxWordLen;
            if (dicts[0] === dictEn) {
                const enStats = getPrecomputedEnStats(dictEn);
                charFreq = enStats.charFreq;
                candidateWords = enStats.candidateWords;
                maxWordLen = enStats.maxWordLen;
                if (dicts.length > 1) {
                    charFreq = new Map(enStats.charFreq);
                    candidateWords = new Set(enStats.candidateWords);
                    maxWordLen = extractDictionaryStats(dicts[1], charFreq, candidateWords, enStats.maxWordLen, dicts[0]);
                }
            } else {
                charFreq = new Map();
                candidateWords = new Set();
                maxWordLen = extractDictionaryStats(dicts[0], charFreq, candidateWords, 20);
            }
            const dynamicChars = Array.from(charFreq.keys()).sort((a, b) => (charFreq.get(a) - charFreq.get(b)) || a.localeCompare(b));
            return { candidateWords, dynamicChars, maxDepth: Math.max(30, maxWordLen + 4) };
        };

        if (isCldrDirect) {
            if (!waTrie || typeof waTrie.getMatches !== 'function') {
                throw new Error('waTrie.getMatches missing – CLDR Direct unavailable');
            }
            await runDirectTrieWalk(waTrie, runSearch, () => buildStats().dynamicChars, yieldBudget, isAborted, dicts[0]);
        } else {
            const { candidateWords, dynamicChars, maxDepth } = buildStats();
            if (dynamicChars.length > 0) {
                await runSeededDfsProbe(runSearch, candidateWords, dynamicChars, maxDepth, yieldBudget, isAborted);
            }
        }

        updateHUDUI("–", 0, true);
        return state.hits;
    }

    // =========================================================================
    // 💾 DEDUPLICATION & TSV DATASET EXPORT
    // =========================================================================
    function cleanAndDeduplicate(rawHits) {
        const terms = Array.from(rawHits.keys()).sort((a, b) => b.length - a.length);
        const lowerToTerms = new Map();
        for (const t of terms) {
            const low = t.toLowerCase();
            if (!lowerToTerms.has(low)) lowerToTerms.set(low, []);
            lowerToTerms.get(low).push(t);
        }

        const cleanHits = {};
        const coveredByDescendants = new Map();

        for (const term of terms) {
            const termEmojis = rawHits.get(term);
            const descendantSet = coveredByDescendants.get(term);
            const termLower = term.toLowerCase();

            for (let len = 1; len < termLower.length; len++) {
                const prefixTargets = lowerToTerms.get(termLower.slice(0, len));
                if (!prefixTargets) continue;
                for (const prefix of prefixTargets) {
                    let prefixSet = coveredByDescendants.get(prefix);
                    if (!prefixSet) {
                        prefixSet = new Set();
                        coveredByDescendants.set(prefix, prefixSet);
                    }
                    for (let i = 0; i < termEmojis.length; i++) prefixSet.add(termEmojis[i]);
                }
            }

            const ownEmojis = (descendantSet && descendantSet.size > 0)
                ? termEmojis.filter(e => !descendantSet.has(e))
                : termEmojis;

            if (ownEmojis.length === 0) continue;
            cleanHits[term] = Array.from(new Set(ownEmojis));
        }

        return cleanHits;
    }

    function exportSingleLanguageTSV(langCode, hits) {
        const exportHits = cleanAndDeduplicate(hits);
        const lines = [`Keywords_${langCode.toUpperCase()}\tEmojis`];
        const sortedKeywords = Object.keys(exportHits).sort();

        for (const kw of sortedKeywords) {
            lines.push(`${kw}\t${exportHits[kw].join('')}`);
        }

        const filename = `Emoji_${langCode.toUpperCase()}.wep.tsv`;
        downloadBlob(lines.join('\n'), filename);
    }

    function exportMasterMultilingualTSV(allLangsData) {
        const langKeys = Object.keys(allLangsData);
        const invertedIndex = new Map();

        for (const lang of langKeys) {
            const langMap = allLangsData[lang] || {};
            for (const [kw, emos] of Object.entries(langMap)) {
                for (let i = 0; i < emos.length; i++) {
                    const emo = emos[i];
                    if (!invertedIndex.has(emo)) {
                        invertedIndex.set(emo, new Map());
                    }
                    const emoLangs = invertedIndex.get(emo);
                    if (!emoLangs.has(lang)) {
                        emoLangs.set(lang, []);
                    }
                    emoLangs.get(lang).push(kw);
                }
            }
        }

        const header = ["Emoji", ...langKeys.map(k => `Keywords_${k.toUpperCase()}`)];
        const lines = [header.join('\t')];

        for (const [emo, emoLangs] of invertedIndex.entries()) {
            const row = [emo];
            for (let i = 0; i < langKeys.length; i++) {
                const lang = langKeys[i];
                const kws = emoLangs.get(lang);
                row.push(kws && kws.length > 0 ? kws.join(',') : '');
            }
            lines.push(row.join('\t'));
        }

        const filename = 'Emoji_Master.wep.tsv';
        downloadBlob(lines.join('\n'), filename);
    }

    function downloadBlob(contentOrBlob, filename, mimeType = 'text/tab-separated-values;charset=utf-8') {
        const blob = contentOrBlob instanceof Blob ? contentOrBlob : new Blob([contentOrBlob], { type: mimeType });
        const a = document.createElement('a');
        const url = URL.createObjectURL(blob);
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 15000);
        console.log(`📥 Download initiated: ${filename}`);
    }

    // =========================================================================
    // 🚀 ENGINE CONTROLLER
    // =========================================================================
    function formatCldrLabel(code) {
        const base = `${code.toUpperCase()} – ${resolveLocaleLabel(code).name}`;
        return (code === 'En' || probeState.mode === 'cldr') ? base : `${base} + EN`;
    }

    let originalPageTitle = null;
    function restoreDocumentTitle() {
        if (originalPageTitle !== null) {
            document.title = originalPageTitle;
            originalPageTitle = null;
        }
    }

    async function startProbe() {
        if (probeState.isRunning) return;
        if (originalPageTitle === null) originalPageTitle = document.title;
        const currentRunId = ++probeState.runId;
        const isAborted = () => probeState.stopRequested || probeState.runId !== currentRunId;

        probeState.isRunning = true;
        probeState.stopRequested = false;
        probeState.totalStartTime = performance.now();
        probeState.cumHits = 0;
        probeState.cumQueries = 0;
        probeState.cumSubChecks = 0;
        probeState.cumDeadEnds = 0;
        updateButtons();

        try {
            const { mod: emojiSearchMod, error: searchModErr } = await getEmojiSearchModule();
            if (isAborted()) { setStatus("🛑 Stopped", THEME.danger); return; }
            if (!emojiSearchMod) { setStatus(`❌ ${searchModErr || 'WAWebEmojiSearch missing!'}`, THEME.danger); return; }

            const { langSelect, progressContainer, progressBar, cldrLang } = hudRefs;
            if (!langSelect) return;
            const selectedLang = langSelect.value;

            const needsEn = probeState.mode !== 'cldr' || selectedLang === 'En';
            const dictEn = needsEn ? await fetchDictionary('En') : null;
            if (isAborted()) { setStatus("🛑 Stopped", THEME.danger); return; }
            if (needsEn && !dictEn) { setStatus("❌ Base EN CLDR missing!", THEME.danger); return; }

            if (selectedLang === 'ALL') {
                const langsToCrawl = ALL_LANGUAGES.filter(l => l.code !== 'ALL');
                const totalLangs = langsToCrawl.length;
                if (progressContainer) progressContainer.style.display = 'block';
                if (progressBar) progressBar.style.width = '0%';
                setStatus(`Preloading ${totalLangs} CLDR modules...`, THEME.info);

                const preloadedDicts = new Array(totalLangs).fill(null);
                await runConcurrentPool(langsToCrawl, 6, async (item, idx) => {
                    preloadedDicts[idx] = await fetchDictionary(item.code).catch(() => null);
                }, isAborted);
                if (isAborted()) { setStatus("🛑 Stopped", THEME.danger); return; }

                const masterMap = {};
                const skippedLangs = [];

                for (let i = 0; i < langsToCrawl.length; i++) {
                    if (isAborted()) break;
                    const item = langsToCrawl[i];
                    if (progressBar) progressBar.style.width = `${Math.round((i / totalLangs) * 100)}%`;
                    setStatus(`[${i + 1}/${totalLangs}] ${item.code.toUpperCase()}...`, THEME.info);
                    if (cldrLang) cldrLang.textContent = formatCldrLabel(item.code);

                    const dictTarget = preloadedDicts[i];
                    if (!dictTarget) { skippedLangs.push(item.code); continue; }

                    const rawHits = await runEmojiProbe(emojiSearchMod, dictEn, dictTarget, item.code, currentRunId);
                    if (probeState.runId !== currentRunId) return;
                    if (isAborted()) break;

                    probeState.cumHits += rawHits.size;
                    probeState.cumQueries += probeState.realQueries;
                    probeState.cumSubChecks += probeState.subChecks;
                    probeState.cumDeadEnds += probeState.deadEnds;
                    masterMap[item.code] = cleanAndDeduplicate(rawHits);
                }

                if (progressBar) progressBar.style.width = '100%';

                const completedCount = Object.keys(masterMap).length;
                if (!isAborted()) {
                    setStatus("Exporting Master TSV...", THEME.warn);
                    exportMasterMultilingualTSV(masterMap);
                    const skipNote = skippedLangs.length > 0 ? ` (${skippedLangs.length} skipped: ${skippedLangs.join(', ')})` : '';
                    setStatus(`🎉 ${completedCount}/${totalLangs} Languages Completed!${skipNote}`, THEME.accent);
                } else if (completedCount > 0) {
                    exportMasterMultilingualTSV(masterMap);
                    setStatus(`🛑 Stopped (partial export: ${completedCount}/${totalLangs})`, THEME.danger);
                } else {
                    setStatus("🛑 Stopped", THEME.danger);
                }
            } else {
                if (progressContainer) progressContainer.style.display = 'none';
                setStatus(`Loading ${selectedLang}...`, THEME.warn);
                const dictTarget = selectedLang === 'En' ? dictEn : await fetchDictionary(selectedLang);
                if (isAborted()) { setStatus("🛑 Stopped", THEME.danger); return; }
                if (!dictTarget) { setStatus(`❌ CLDR module '${selectedLang}' missing!`, THEME.danger); return; }

                if (cldrLang) cldrLang.textContent = formatCldrLabel(selectedLang);
                setStatus(`Exploring ${selectedLang}...`, THEME.info);
                const rawHits = await runEmojiProbe(emojiSearchMod, dictEn, dictTarget, selectedLang, currentRunId);
                if (probeState.runId !== currentRunId) return;

                if (!isAborted()) {
                    exportSingleLanguageTSV(selectedLang, rawHits);
                    setStatus("🎉 Completed!", THEME.accent);
                } else {
                    setStatus("🛑 Stopped", THEME.danger);
                }
            }
        } catch (err) {
            console.error("❌ Probe runtime error:", err);
            setStatus(`❌ Error: ${err && err.message ? err.message : 'Unknown error'}`, THEME.danger);
        } finally {
            if (probeState.runId === currentRunId) {
                probeState.isRunning = false;
                restoreDocumentTitle();
                updateButtons();
            }
        }
    }

    // =========================================================================
    // 🖥️ IN-BROWSER HEADS-UP DISPLAY (HUD)
    // =========================================================================
    let hudRefs = {};

    function setStatus(text, color = THEME.info) {
        if (hudRefs.status) { hudRefs.status.textContent = text; hudRefs.status.style.color = color; }
    }

    function updateButtons() {
        const running = probeState.isRunning;
        if (hudRefs.btnStart && hudRefs.btnStop) {
            hudRefs.btnStart.style.display = running ? 'none' : 'block';
            hudRefs.btnStop.style.display = running ? 'block' : 'none';
        }
        [hudRefs.langSelect, hudRefs.btnModeCldr, hudRefs.btnModeBf].forEach(el => {
            if (el) el.disabled = running;
        });
    }

    let lastHUDUpdate = 0;
    function updateHUDUI(currentPrefix, queueSize, force = false) {
        const now = performance.now();
        if (!force && (now - lastHUDUpdate < HUD_UPDATE_INTERVAL_MS)) return;
        lastHUDUpdate = now;

        const state = probeState;
        const totalElapsedSec = state.totalStartTime ? Math.max(0.001, (now - state.totalStartTime) / 1000) : 0.001;
        const elMin = Math.floor(totalElapsedSec / 60);
        const elSec = totalElapsedSec < 10 ? (totalElapsedSec % 60).toFixed(2) : Math.floor(totalElapsedSec % 60);
        const totalHits = state.cumHits + state.hits.size;
        const totalQueries = state.cumQueries + state.realQueries;
        const totalSubChecks = state.cumSubChecks + state.subChecks;
        const totalDeadEnds = state.cumDeadEnds + state.deadEnds;
        const speed = Math.round(totalQueries / totalElapsedSec).toLocaleString();

        if (hudRefs.prefix) hudRefs.prefix.textContent = currentPrefix || "–";
        if (hudRefs.hits) hudRefs.hits.textContent = totalHits.toLocaleString();
        if (hudRefs.queue) hudRefs.queue.textContent = queueSize.toLocaleString();
        if (hudRefs.queries) hudRefs.queries.textContent = totalQueries.toLocaleString();
        if (hudRefs.subchecks) hudRefs.subchecks.textContent = totalSubChecks.toLocaleString();
        if (hudRefs.speed) hudRefs.speed.textContent = `${speed} Q/s`;
        if (hudRefs.elapsed) hudRefs.elapsed.textContent = `${elMin}m ${elSec}s`;
        if (hudRefs.deadends) hudRefs.deadends.textContent = totalDeadEnds.toLocaleString();
        document.title = `🎯 ${totalHits} Hits | '${currentPrefix || '–'}' | WEP`;
    }

    function createHudEl(tag, props = {}, children = []) {
        const node = document.createElement(tag);
        if (props.id) node.id = props.id;
        if (props.ref) hudRefs[props.ref] = node;
        if (props.className) node.className = props.className;
        if (props.style) node.style.cssText = props.style;
        if (props.title) node.title = props.title;
        if (props.value !== undefined) node.value = props.value;
        if (props.href) node.href = props.href;
        if (props.target) node.target = props.target;
        if (props.rel) node.rel = props.rel;
        if (props.ariaLabel) node.setAttribute('aria-label', props.ariaLabel);
        if (props.text !== undefined) node.textContent = props.text;
        for (let i = 0; i < children.length; i++) {
            const child = children[i];
            if (child == null) continue;
            node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
        }
        return node;
    }

    function injectHudStyles() {
        const existingStyle = document.getElementById(HUD_STYLE_ID);
        if (existingStyle) existingStyle.remove();
        const style = document.createElement('style');
        style.id = HUD_STYLE_ID;
        style.textContent = `
            #wa-probe-hud { position:fixed; top:15px; right:20px; z-index:99999999; background:${THEME.bg}; border:1px solid ${THEME.accent}; border-radius:12px; padding:12px 16px; color:${THEME.text}; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:13px; box-shadow:none; min-width:320px; max-width:360px; pointer-events:auto; }
            #wa-probe-hud.is-minimized { min-width:auto; }
            #wa-probe-hud :disabled { opacity:0.6; cursor:not-allowed; }
            #wa-probe-hud .wep-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; cursor:grab; user-select:none; touch-action:none; }
            #wa-probe-hud .wep-title { font-weight:bold; color:${THEME.accent}; font-size:14px; }
            #wa-probe-hud .wep-ver { font-size:11px; color:${THEME.muted}; font-weight:normal; }
            #wa-probe-hud .wep-hdr-btns { display:flex; gap:4px; align-items:center; }
            #wa-probe-hud .wep-icon-btn { background:transparent; border:none; color:${THEME.muted}; cursor:pointer; font-size:16px; line-height:1; font-weight:bold; padding:0 4px; }
            #wa-probe-hud .wep-icon-btn.snap { font-size:14px; font-weight:normal; }
            #wa-probe-hud .wep-prefix-box { background:${THEME.surface}; border-radius:6px; padding:6px 10px; margin-bottom:10px; font-family:monospace; font-size:13px; color:${THEME.warn}; word-break:break-all; }
            #wa-probe-hud .wep-prefix-val { color:${THEME.white}; font-weight:bold; }
            #wa-probe-hud .wep-metrics { display:grid; grid-template-columns:1fr 1fr; gap:6px; font-size:12px; color:${THEME.muted}; margin-bottom:10px; }
            #wa-probe-hud .wep-val-accent { color:${THEME.accent}; font-weight:bold; }
            #wa-probe-hud .wep-val-info { color:${THEME.info}; font-weight:bold; }
            #wa-probe-hud .wep-val-info-semi { color:${THEME.info}; font-weight:600; }
            #wa-probe-hud .wep-val-text { color:${THEME.text}; font-weight:600; }
            #wa-probe-hud .wep-val-warn { color:${THEME.warn}; font-weight:600; }
            #wa-probe-hud .wep-val-muted { color:${THEME.muted}; font-weight:600; }
            #wa-probe-hud .wep-card { margin-bottom:10px; background:${THEME.card}; border:1px solid ${THEME.surface}; border-radius:8px; padding:7px 10px; font-size:11px; color:${THEME.muted}; line-height:1.45; }
            #wa-probe-hud .wep-card.compact { margin-bottom:8px; }
            #wa-probe-hud .wep-card.col { padding:8px 10px; display:flex; flex-direction:column; gap:6px; }
            #wa-probe-hud .wep-row-between { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:2px 8px; }
            #wa-probe-hud .wep-label { font-weight:600; color:${THEME.text}; }
            #wa-probe-hud .wep-mode-title { font-weight:600; color:${THEME.text}; margin-bottom:6px; }
            #wa-probe-hud .wep-status { font-weight:bold; color:${THEME.warn}; font-size:11px; }
            #wa-probe-hud .wep-progress { display:none; width:100%; background:${THEME.surface}; border-radius:4px; height:6px; overflow:hidden; margin-top:2px; }
            #wa-probe-hud .wep-progress-bar { background:${THEME.accent}; width:0%; height:100%; transition:width 0.2s ease; }
            #wa-probe-hud .wep-select-wrap { position:relative; width:100%; }
            #wa-probe-hud .wep-select { width:100%; appearance:none; -webkit-appearance:none; -moz-appearance:none; background:${THEME.surface}; color:${THEME.text}; border:1px solid ${THEME.accent}; border-radius:6px; padding:7px 32px 7px 10px; font-size:12px; font-weight:600; cursor:pointer; outline:none; text-overflow:ellipsis; white-space:nowrap; overflow:hidden; }
            #wa-probe-hud .wep-select option { background:${THEME.bg}; color:${THEME.text}; }
            #wa-probe-hud .wep-select-arrow { position:absolute; right:10px; top:50%; transform:translateY(-50%); pointer-events:none; color:${THEME.accent}; font-size:11px; font-weight:bold; }
            #wa-probe-hud .wep-mode-grid { display:grid; grid-template-columns:1fr 1fr; gap:6px; }
            #wa-probe-hud .wep-mode-btn { background:${THEME.surface}; border:1px solid ${THEME.border}; border-radius:6px; padding:6px 4px; color:${THEME.muted}; font-weight:bold; font-size:11px; cursor:pointer; }
            #wa-probe-hud .wep-mode-btn.is-active-cldr { background:${THEME.accent}; border-color:${THEME.accent}; color:${THEME.white}; }
            #wa-probe-hud .wep-mode-btn.is-active-bf { background:${THEME.info}; border-color:${THEME.info}; color:${THEME.bg}; }
            #wa-probe-hud .wep-actions { display:flex; gap:5px; border-top:1px solid ${THEME.surface}; padding-top:8px; }
            #wa-probe-hud .wep-btn-main { flex:1; border:none; border-radius:6px; padding:7px; color:${THEME.white}; font-weight:bold; font-size:12px; cursor:pointer; }
            #wa-probe-hud .wep-btn-start { background:${THEME.accent}; }
            #wa-probe-hud .wep-btn-stop { display:none; background:${THEME.danger}; }
            #wa-probe-hud .wep-footer { margin-top:8px; text-align:center; font-size:11px; color:${THEME.muted}; }
            #wa-probe-hud .wep-footer a { color:${THEME.accent}; text-decoration:none; font-weight:600; }
        `;
        document.head.appendChild(style);
    }

    function buildHudDOM() {
        hudRefs = {};
        const uiCode = detectUILocaleCode();
        const uiMeta = resolveLocaleLabel(uiCode);
        const initTarget = ALL_LANGUAGES[0];
        const initTargetText = initTarget && initTarget.code === 'ALL'
            ? `ALL (${ALL_LANGUAGES.length - 1} CLDR Dictionaries)`
            : formatCldrLabel(initTarget.code);

        const metricRow = (prefixText, ref, initVal, valClass) =>
            createHudEl('div', {}, [prefixText, createHudEl('span', { ref, className: valClass, text: initVal })]);

        const langSelectEl = createHudEl('select', {
            id: 'hud-lang-select',
            ref: 'langSelect',
            className: 'wep-select',
            ariaLabel: 'Select Target Locale'
        }, ALL_LANGUAGES.map(l => createHudEl('option', { value: l.code, text: l.name })));

        return createHudEl('div', { id: 'wa-probe-hud', ref: 'hud' }, [
            createHudEl('div', { ref: 'header', className: 'wep-header' }, [
                createHudEl('span', { className: 'wep-title' }, [
                    '🎯 WEP - WA-Emoji-Probe ',
                    createHudEl('span', { className: 'wep-ver', text: `v${SCRIPT_VERSION}` })
                ]),
                createHudEl('div', { className: 'wep-hdr-btns' }, [
                    createHudEl('button', { ref: 'btnSnap', className: 'wep-icon-btn snap', ariaLabel: 'Capture HUD Snapshot', title: 'HUD Snapshot (Clipboard + PNG)', text: '📸' }),
                    createHudEl('button', { ref: 'btnMin', className: 'wep-icon-btn', ariaLabel: 'Minimize HUD', title: 'Minimize', text: '–' }),
                    createHudEl('button', { ref: 'btnClose', className: 'wep-icon-btn', ariaLabel: 'Close HUD', title: 'Close', text: '✕' })
                ])
            ]),
            createHudEl('div', { ref: 'body' }, [
                createHudEl('div', { className: 'wep-prefix-box' }, [
                    'Active Prefix: ',
                    createHudEl('span', { ref: 'prefix', className: 'wep-prefix-val', text: '–' })
                ]),
                createHudEl('div', { className: 'wep-metrics' }, [
                    metricRow('🎯 Hits: ', 'hits', '0', 'wep-val-accent'),
                    metricRow('📚 Queue / Stack: ', 'queue', '0', 'wep-val-info'),
                    metricRow('🔍 Queries: ', 'queries', '0', 'wep-val-text'),
                    metricRow('⚙️ Operations: ', 'subchecks', '0', 'wep-val-warn'),
                    metricRow('⚡ Speed: ', 'speed', '0 Q/s', 'wep-val-text'),
                    metricRow('⏱️ Elapsed: ', 'elapsed', '0m 0s', 'wep-val-info-semi'),
                    metricRow('🛑 Dead Ends: ', 'deadends', '0', 'wep-val-muted')
                ]),
                createHudEl('div', { className: 'wep-card compact' }, [
                    createHudEl('div', {}, ['🌐 UI: ', createHudEl('b', { className: 'wep-val-accent', text: `${uiCode.toUpperCase()} – ${uiMeta.name}` })]),
                    createHudEl('div', {}, ['📖 CLDR: ', createHudEl('b', { ref: 'cldrLang', className: 'wep-val-info', text: initTargetText })])
                ]),
                createHudEl('div', { className: 'wep-card col' }, [
                    createHudEl('div', { className: 'wep-row-between' }, [
                        createHudEl('span', { className: 'wep-label', text: '🌐 Target Locale:' }),
                        createHudEl('span', { ref: 'status', className: 'wep-status', text: 'Ready' })
                    ]),
                    createHudEl('div', { ref: 'progressContainer', className: 'wep-progress' }, [
                        createHudEl('div', { ref: 'progressBar', className: 'wep-progress-bar' })
                    ]),
                    createHudEl('div', { className: 'wep-select-wrap' }, [
                        langSelectEl,
                        createHudEl('div', { className: 'wep-select-arrow', text: '▼' })
                    ])
                ]),
                createHudEl('div', { className: 'wep-card' }, [
                    createHudEl('div', { className: 'wep-mode-title', text: '⚙️ Discovery Mode' }),
                    createHudEl('div', { className: 'wep-mode-grid' }, [
                        createHudEl('button', { ref: 'btnModeCldr', className: 'wep-mode-btn', ariaLabel: 'CLDR Direct Mode', title: 'Direct traversal of internal waTrie keywords', text: '📖 CLDR Direct' }),
                        createHudEl('button', { ref: 'btnModeBf', className: 'wep-mode-btn', ariaLabel: 'Prefix-Split DFS Mode', title: 'CLDR-seeded prefix-split DFS search', text: '🔍 Prefix-Split DFS' })
                    ])
                ]),
                createHudEl('div', { className: 'wep-actions' }, [
                    createHudEl('button', { ref: 'btnStart', className: 'wep-btn-main wep-btn-start', ariaLabel: 'Start Emoji Probe', text: '▶️ Start Probe' }),
                    createHudEl('button', { ref: 'btnStop', className: 'wep-btn-main wep-btn-stop', ariaLabel: 'Stop Emoji Probe', text: '🛑 Stop' })
                ]),
                createHudEl('div', { className: 'wep-footer' }, [
                    createHudEl('a', { href: 'https://linktr.ee/imarcho', target: '_blank', rel: 'noopener noreferrer', text: '🌴 I.Marcho' })
                ])
            ])
        ]);
    }

    async function captureHudSnapshot() {
        const getTxt = (el) => (el?.textContent || '–').trim();
        const activeModeLabel = probeState.mode === 'cldr' ? '📖 CLDR Direct (waTrie)' : '🔍 Prefix-Split DFS';
        const langSel = hudRefs.langSelect;
        const langLabel = langSel ? langSel.options[langSel.selectedIndex]?.text || langSel.value : '–';

        const statusColor = hudRefs.status?.style.color || THEME.accent;
        const rows = [
            ['Hits:', getTxt(hudRefs.hits), THEME.accent, 'Stack:', getTxt(hudRefs.queue), THEME.info],
            ['Queries:', getTxt(hudRefs.queries), THEME.text, 'Operations:', getTxt(hudRefs.subchecks), THEME.warn],
            ['Speed:', getTxt(hudRefs.speed), THEME.text, 'Elapsed:', getTxt(hudRefs.elapsed), THEME.info],
            ['Dead Ends:', getTxt(hudRefs.deadends), THEME.muted, 'Status:', getTxt(hudRefs.status), statusColor]
        ];

        const c = document.createElement('canvas');
        const ctx = c.getContext('2d');
        if (!ctx) { setStatus('❌ Canvas 2D unavailable', THEME.danger); return; }

        ctx.font = '12px Segoe UI, sans-serif';
        const col1ValMax = Math.max(...rows.map(r => ctx.measureText(r[1]).width));
        const col2ValMax = Math.max(...rows.map(r => ctx.measureText(r[4]).width));
        const col2LabelX = Math.max(220, Math.ceil(95 + col1ValMax + 24));
        const col2ValX = col2LabelX + 80;
        const headerMaxW = Math.max(ctx.measureText(`Locale: ${langLabel}`).width, ctx.measureText(`Mode: ${activeModeLabel}`).width);
        ctx.font = 'bold 15px Segoe UI, sans-serif';
        const titleW = ctx.measureText('🎯 WEP - WA-Emoji-Probe Snapshot').width;

        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const logicalW = Math.min(960, Math.max(500, Math.ceil(Math.max(titleW + 32, headerMaxW + 32, col2ValX + col2ValMax + 20))));
        const logicalH = 250;
        c.width = logicalW * dpr;
        c.height = logicalH * dpr;
        ctx.scale(dpr, dpr);

        ctx.fillStyle = THEME.bg;
        ctx.fillRect(0, 0, logicalW, logicalH);
        ctx.strokeStyle = THEME.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, logicalW - 2, logicalH - 2);

        ctx.font = 'bold 15px Segoe UI, sans-serif';
        ctx.fillStyle = THEME.accent;
        ctx.fillText('🎯 WEP - WA-Emoji-Probe Snapshot', 16, 28);

        ctx.font = '12px Segoe UI, sans-serif';
        ctx.fillStyle = THEME.info;
        ctx.fillText(`Locale: ${langLabel}`, 16, 52);
        ctx.fillStyle = THEME.warn;
        ctx.fillText(`Mode: ${activeModeLabel}`, 16, 72);

        let y = 106;
        for (const [l1, v1, c1, l2, v2, c2] of rows) {
            ctx.fillStyle = THEME.muted; ctx.fillText(l1, 16, y);
            ctx.fillStyle = c1; ctx.fillText(v1, 95, y);
            ctx.fillStyle = THEME.muted; ctx.fillText(l2, col2LabelX, y);
            ctx.fillStyle = c2; ctx.fillText(v2, col2ValX, y);
            y += 28;
        }

        ctx.fillStyle = THEME.muted;
        ctx.font = '11px Segoe UI, sans-serif';
        ctx.fillText('🌴 I.Marcho | WEP Benchmark', 16, 232);

        c.toBlob(async (blob) => {
            if (!blob) return;
            downloadBlob(blob, `WEP_Snapshot_${Date.now()}.png`, 'image/png');
            try {
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                setStatus('📸 Clipboard + PNG Saved!', THEME.accent);
            } catch (_) {
                setStatus('📸 PNG Downloaded!', THEME.accent);
            }
        }, 'image/png');
    }

    function bindHudControls() {
        const { hud, header, body, langSelect, cldrLang, btnModeCldr, btnModeBf, btnSnap, btnStart, btnStop, btnMin, btnClose } = hudRefs;

        // Header Draggable Behavior with Viewport Boundary Clamping
        let isDragging = false, startX = 0, startY = 0, initL = 0, initT = 0;
        header.addEventListener('pointerdown', (e) => {
            if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;
            isDragging = true;
            header.style.cursor = 'grabbing';
            const r = hud.getBoundingClientRect();
            hud.style.right = 'auto'; hud.style.left = `${r.left}px`; hud.style.top = `${r.top}px`;
            startX = e.clientX; startY = e.clientY; initL = r.left; initT = r.top;
            header.setPointerCapture(e.pointerId);
        });
        header.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            hud.style.left = `${Math.max(10, Math.min(window.innerWidth - hud.offsetWidth - 10, initL + (e.clientX - startX)))}px`;
            hud.style.top = `${Math.max(10, Math.min(window.innerHeight - hud.offsetHeight - 10, initT + (e.clientY - startY)))}px`;
        });
        const stopDrag = (e) => { if (isDragging) { isDragging = false; header.style.cursor = 'grab'; try { header.releasePointerCapture(e.pointerId); } catch (_) { } } };
        header.addEventListener('pointerup', stopDrag);
        header.addEventListener('pointercancel', stopDrag);
        const clampHudToViewport = () => {
            if (hud.style.right !== 'auto') return;
            const r = hud.getBoundingClientRect();
            hud.style.left = `${Math.max(10, Math.min(window.innerWidth - hud.offsetWidth - 10, r.left))}px`;
            hud.style.top = `${Math.max(10, Math.min(window.innerHeight - hud.offsetHeight - 10, r.top))}px`;
        };
        window.addEventListener('resize', clampHudToViewport);

        // Event Shielding
        ['click', 'mousedown', 'pointerdown', 'keydown'].forEach(evt => hud.addEventListener(evt, e => e.stopPropagation()));

        // Mouse Wheel scrolling & CLDR transparency sync
        const updateSelectedCLDRLabel = () => {
            const code = langSelect.value;
            cldrLang.textContent = code === 'ALL' ? `ALL (${ALL_LANGUAGES.length - 1} CLDR Dictionaries)` : formatCldrLabel(code);
        };
        langSelect.addEventListener('change', updateSelectedCLDRLabel);
        langSelect.addEventListener('wheel', (e) => {
            if (probeState.isRunning) return;
            e.preventDefault();
            e.stopPropagation();
            const nextIdx = langSelect.selectedIndex + (e.deltaY > 0 ? 1 : -1);
            if (nextIdx >= 0 && nextIdx < langSelect.options.length) {
                langSelect.selectedIndex = nextIdx;
                langSelect.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }, { passive: false });

        const syncModeButtons = () => {
            const isCldr = probeState.mode === 'cldr';
            btnModeCldr.classList.toggle('is-active-cldr', isCldr);
            btnModeBf.classList.toggle('is-active-bf', !isCldr);
        };
        const setMode = (mode) => { if (probeState.isRunning) return; probeState.mode = mode; syncModeButtons(); updateSelectedCLDRLabel(); };
        btnModeCldr.addEventListener('click', () => setMode('cldr'));
        btnModeBf.addEventListener('click', () => setMode('bruteforce'));
        syncModeButtons();

        btnSnap.addEventListener('click', captureHudSnapshot);
        btnStart.addEventListener('click', startProbe);
        btnStop.addEventListener('click', () => { probeState.stopRequested = true; });
        btnClose.addEventListener('click', () => {
            probeState.stopRequested = true;
            probeState.isRunning = false;
            probeState.runId++;
            yieldChannelClosed = true;
            while (yieldCallbacks.length > 0) {
                const cb = yieldCallbacks.shift();
                if (cb) cb();
            }
            restoreDocumentTitle();
            window.removeEventListener('resize', clampHudToViewport);
            try { yieldChannel.port1.close(); yieldChannel.port2.close(); } catch (_) { }
            document.getElementById(HUD_STYLE_ID)?.remove();
            hud.remove();
            hudRefs = {};
            window.__WhatsEmojiProbeLoaded = false;
        });

        let isMinimized = false;
        btnMin.addEventListener('click', () => {
            isMinimized = !isMinimized;
            hud.style.transition = 'all 0.2s ease';
            hud.classList.toggle('is-minimized', isMinimized);
            body.style.display = isMinimized ? 'none' : 'block';
            btnMin.textContent = isMinimized ? '□' : '–';
            btnMin.title = isMinimized ? 'Restore' : 'Minimize';
            setTimeout(() => { hud.style.transition = 'none'; }, 250);
        });
    }

    function renderHUD() {
        document.getElementById('wa-probe-hud')?.remove();
        injectHudStyles();
        discoverAvailableLanguages();
        document.body.appendChild(buildHudDOM());
        bindHudControls();
        discoverLanguagesFromBundlesIfNeeded();
    }

    renderHUD();
})();
