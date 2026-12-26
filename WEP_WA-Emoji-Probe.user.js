// ==UserScript==
// @name         WEP - WA-Emoji-Probe
// @namespace    https://linktr.ee/imarcho
// @version      1.0.1
// @description  In-memory discovery probe for WhatsApp Web's emoji search engine (WAWebEmojiSearch). Supports direct waTrie traversal, CLDR-seeded prefix-split DFS, and multi-language TSV export.
// @author       🌴 I.Marcho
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
    const SCRIPT_VERSION = (typeof GM_info !== 'undefined' && GM_info && GM_info.script && GM_info.script.version) ? GM_info.script.version : '1.0.1';
    const HUD_UPDATE_INTERVAL_MS = 50;
    const YIELD_BUDGET_TUNED_MS = 100;
    const EMPTY_ARRAY = [];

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
        startTime: 0,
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

    const VALID_LOCALE_CODE_RE = /^[A-Za-z0-9_]{1,16}$/;

    function discoverAvailableLanguages() {
        const discovered = new Set();
        const re = /WAWebLocalesCldrEmojiSuggestion([A-Za-z0-9_]+)/g;
        const scanText = (text) => {
            if (!text || text.indexOf('WAWebLocalesCldrEmojiSuggestion') === -1) return;
            re.lastIndex = 0;
            let m;
            while ((m = re.exec(text)) !== null) {
                if (VALID_LOCALE_CODE_RE.test(m[1])) discovered.add(m[1]);
            }
        };

        for (let i = 0; i < document.scripts.length; i++) {
            const s = document.scripts[i];
            if (s.textContent) scanText(s.textContent);
            if (s.src) scanText(s.src);
        }
        if (document.head) scanText(document.head.innerHTML);

        return buildLanguageListFromCodes(discovered);
    }

    let bundleScanCompleted = false;
    async function discoverLanguagesFromBundlesIfNeeded() {
        if (bundleScanCompleted || ALL_LANGUAGES.length > 2) return;
        bundleScanCompleted = true;
        const discovered = new Set(ALL_LANGUAGES.filter(l => l.code !== 'ALL').map(l => l.code));
        const urls = [...new Set(
            performance.getEntriesByType('resource')
                .map(r => r.name)
                .filter(u => u.includes('.js') && !u.includes('blob:'))
        )];
        const re = /WAWebLocalesCldrEmojiSuggestion([A-Za-z0-9_]+)/g;
        const CONCURRENCY = 6;
        let nextIdx = 0;
        const worker = async () => {
            while (nextIdx < urls.length) {
                const url = urls[nextIdx++];
                try {
                    const res = await fetch(url);
                    if (!res.ok) continue;
                    const text = await res.text();
                    if (text.indexOf('WAWebLocalesCldrEmojiSuggestion') === -1) continue;
                    re.lastIndex = 0;
                    let m;
                    while ((m = re.exec(text)) !== null) {
                        if (VALID_LOCALE_CODE_RE.test(m[1])) discovered.add(m[1]);
                    }
                } catch (_) { }
            }
        };
        await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.length) }, worker));

        if (discovered.size > ALL_LANGUAGES.length - 1) {
            buildLanguageListFromCodes(discovered);
            if (probeState.isRunning) return;
            const sel = document.getElementById('hud-lang-select');
            if (sel) {
                const prevVal = sel.value;
                sel.textContent = '';
                for (const l of ALL_LANGUAGES) {
                    const opt = document.createElement('option');
                    opt.value = l.code;
                    opt.textContent = l.name;
                    opt.style.background = '#111b21';
                    opt.style.color = '#e9edef';
                    sel.appendChild(opt);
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

    async function findValidChildren(tokens, runSearch, stackDepth, yieldBudget, activeRunId, knownFound = null, guaranteedMinFound = null) {
        const state = probeState;
        const isAborted = () => state.stopRequested || state.runId !== activeRunId;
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

        const chunks = splitTokens(tokens);
        const validChildren = [];

        for (let i = 0; i < chunks.length; i++) {
            if (isAborted()) break;
            const isLastChunk = (i === chunks.length - 1);

            // Empty-branch exclusion: reuse parent hits if prior chunks yielded nothing
            const passDownFound = (isLastChunk && validChildren.length === 0) ? found : null;

            // Cascading missing-set pruning: propagate remaining unmatched emojis to the final chunk
            let passDownMinFound = null;
            if (isLastChunk && !passDownFound && activeFound && chunks[i].length > 1) {
                if (validChildren.length === 0) {
                    passDownMinFound = activeFound;
                } else {
                    const leftUnion = new Set();
                    for (let j = 0; j < validChildren.length; j++) {
                        const h = state.hits.get(validChildren[j]);
                        if (h) {
                            for (let k = 0; k < h.length; k++) leftUnion.add(h[k]);
                        }
                    }
                    const missing = [];
                    for (let k = 0; k < activeFound.length; k++) {
                        if (!leftUnion.has(activeFound[k])) missing.push(activeFound[k]);
                    }
                    if (missing.length > 0) passDownMinFound = missing;
                }
            }

            const subHits = await findValidChildren(chunks[i], runSearch, stackDepth, yieldBudget, activeRunId, passDownFound, passDownMinFound);
            for (let s = 0; s < subHits.length; s++) validChildren.push(subHits[s]);
        }

        return validChildren;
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

    async function runDirectTrieWalk(waTrie, runSearch, dynamicChars, yieldBudget, isAborted, rawDict = null) {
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

    async function runSeededDfsProbe(runSearch, candidateWords, dynamicChars, maxDepth, yieldBudget, activeRunId, isAborted) {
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
        const cldrRoots = cldrTrie.get("") || null;
        const verifiedRoots = [];
        const nonCldrRoots = [];
        for (let i = 0; i < dynamicChars.length; i++) {
            const ch = dynamicChars[i];
            if (cldrRoots && cldrRoots.has(ch)) {
                if (!state.hits.has(ch)) {
                    state.realQueries++;
                    state.subChecks++;
                    const h = runSearch(ch);
                    if (h.length > 0) state.hits.set(ch, h);
                }
                if (state.hits.has(ch)) verifiedRoots.push(ch);
            } else {
                nonCldrRoots.push(ch);
            }
        }
        const extraRoots = await findValidChildren(nonCldrRoots, runSearch, 0, yieldBudget, activeRunId);
        const allRoots = verifiedRoots.concat(extraRoots);
        for (let i = allRoots.length - 1; i >= 0; i--) stack.push(allRoots[i]);

        // Phase 2: Exhaustive DFS Loop
        while (stack.length > 0 && !isAborted()) {
            const current = stack.pop();

            if (current.length < maxDepth) {
                if (cldrTrie.has(current)) {
                    const cldrNext = cldrTrie.get(current);
                    const cldrChildren = [];
                    const nonCldrChildren = [];

                    for (let i = 0; i < dynamicChars.length; i++) {
                        const ch = dynamicChars[i];
                        const nextToken = current + ch;
                        if (cldrNext.has(ch)) {
                            if (!state.hits.has(nextToken)) {
                                state.realQueries++;
                                state.subChecks++;
                                const h = runSearch(nextToken);
                                if (h.length > 0) state.hits.set(nextToken, h);
                            }
                            if (state.hits.has(nextToken)) cldrChildren.push(nextToken);
                        } else {
                            nonCldrChildren.push(nextToken);
                        }
                    }

                    const validNonCldr = await findValidChildren(nonCldrChildren, runSearch, stack.length, yieldBudget, activeRunId);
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
                    const validChildren = await findValidChildren(candidateChildren, runSearch, stack.length, yieldBudget, activeRunId);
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

    async function runEmojiProbe(emojiSearchMod, dictEn, dictTarget, langCode, prebuiltTrie = null, activeRunId = probeState.runId) {
        const state = probeState;
        const isAborted = () => state.stopRequested || state.runId !== activeRunId;
        const isCldrDirect = (state.mode === 'cldr');
        const yieldBudget = YIELD_BUDGET_TUNED_MS;

        state.hits = new Map();
        state.realQueries = 0;
        state.subChecks = 0;
        state.deadEnds = 0;
        state.startTime = performance.now();
        lastYieldTime = performance.now();

        // CLDR Direct runs strictly isolated per language ([dictTarget]); Brute-Force mirrors WhatsApp's EN fallback ([dictEn, dictTarget])
        const dicts = isCldrDirect
            ? [dictTarget || dictEn]
            : ((langCode === 'En' || !dictTarget) ? [dictEn] : [dictEn, dictTarget]);
        const waTrie = prebuiltTrie || await emojiSearchMod.emojiLocaleDictsToTrie(dicts);
        const runSearch = (q) => {
            const res = emojiSearchMod.emojiSearch(q, waTrie);
            return Array.isArray(res) ? res : [];
        };

        let charFreq;
        let candidateWords;
        let maxWordLen;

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

        const maxDepth = Math.max(30, maxWordLen + 4);
        // Sort characters by ascending frequency (rarest first) to maximize early empty-branch pruning
        const dynamicChars = Array.from(charFreq.keys()).sort((a, b) => (charFreq.get(a) - charFreq.get(b)) || a.localeCompare(b));

        if (dynamicChars.length === 0) {
            updateHUDUI("–", 0, true);
            return state.hits;
        }

        if (isCldrDirect && waTrie && typeof waTrie.getMatches === 'function') {
            await runDirectTrieWalk(waTrie, runSearch, dynamicChars, yieldBudget, isAborted, dicts[0]);
        } else {
            await runSeededDfsProbe(runSearch, candidateWords, dynamicChars, maxDepth, yieldBudget, activeRunId, isAborted);
        }

        updateHUDUI("–", 0, true);
        return state.hits;
    }

    // =========================================================================
    // 💾 DEDUPLICATION & TSV DATASET EXPORT
    // =========================================================================
    function cleanAndDeduplicate(rawHits) {
        const isMap = rawHits instanceof Map;
        const terms = (isMap ? Array.from(rawHits.keys()) : Object.keys(rawHits)).sort((a, b) => b.length - a.length);
        const cleanHits = {};
        const coveredByDescendants = new Map();

        for (const term of terms) {
            const termEmojis = isMap ? rawHits.get(term) : rawHits[term];
            const descendantSet = coveredByDescendants.get(term);

            for (let len = 1; len < term.length; len++) {
                const prefix = term.slice(0, len);
                if (isMap ? rawHits.has(prefix) : Object.prototype.hasOwnProperty.call(rawHits, prefix)) {
                    let prefixSet = coveredByDescendants.get(prefix);
                    if (!prefixSet) {
                        prefixSet = new Set();
                        coveredByDescendants.set(prefix, prefixSet);
                    }
                    for (let i = 0; i < termEmojis.length; i++) {
                        prefixSet.add(termEmojis[i]);
                    }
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

    function prepareExportHits(rawHits, skipDedup = false) {
        if (!skipDedup) return cleanAndDeduplicate(rawHits);
        const directHits = {};
        const entries = rawHits instanceof Map ? rawHits.entries() : Object.entries(rawHits);
        for (const [term, emojis] of entries) {
            if (!emojis || emojis.length === 0) continue;
            directHits[term] = Array.from(new Set(emojis));
        }
        return directHits;
    }

    function exportSingleLanguageTSV(langCode, hits, skipDedup = false) {
        const exportHits = prepareExportHits(hits, skipDedup);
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

    function downloadBlob(content, filename) {
        const blob = new Blob([content], { type: 'text/tab-separated-values;charset=utf-8' });
        const a = document.createElement('a');
        const url = URL.createObjectURL(blob);
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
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
            if (isAborted()) {
                setStatus("🛑 Stopped", "#ea4335");
                return;
            }
            if (!emojiSearchMod) {
                setStatus(`❌ ${searchModErr || 'WAWebEmojiSearch missing!'}`, "#ea4335");
                return;
            }

            const langSelectEl = document.getElementById('hud-lang-select');
            if (!langSelectEl) return;
            const selectedLang = langSelectEl.value;
            const progressContainer = document.getElementById('hud-progress-container');
            const progressBar = document.getElementById('hud-progress-bar');

            const dictEn = await fetchDictionary('En');
            if (isAborted()) {
                setStatus("🛑 Stopped", "#ea4335");
                return;
            }
            if (!dictEn) {
                setStatus("❌ Base EN CLDR missing!", "#ea4335");
                return;
            }

            if (selectedLang === 'ALL') {
                const langsToCrawl = ALL_LANGUAGES.filter(l => l.code !== 'ALL');
                const totalLangs = langsToCrawl.length;
                if (progressContainer) progressContainer.style.display = 'block';
                if (progressBar) progressBar.style.width = '0%';
                setStatus(`Preloading ${totalLangs} CLDR modules...`, "#53bdeb");

                const preloadedDicts = new Array(totalLangs).fill(null);
                const PRELOAD_CONCURRENCY = 6;
                let preloadIdx = 0;
                const preloadWorker = async () => {
                    while (preloadIdx < totalLangs && !isAborted()) {
                        const idx = preloadIdx++;
                        preloadedDicts[idx] = await fetchDictionary(langsToCrawl[idx].code).catch(() => null);
                    }
                };
                await Promise.all(Array.from({ length: Math.min(PRELOAD_CONCURRENCY, totalLangs) }, preloadWorker));
                if (isAborted()) {
                    setStatus("🛑 Stopped", "#ea4335");
                    return;
                }

                const masterMap = {};
                const skippedLangs = [];

                for (let i = 0; i < langsToCrawl.length; i++) {
                    if (isAborted()) break;
                    const item = langsToCrawl[i];
                    const pct = Math.round((i / totalLangs) * 100);
                    if (progressBar) progressBar.style.width = `${pct}%`;
                    setStatus(`[${i + 1}/${totalLangs}] ${item.code.toUpperCase()}...`, "#53bdeb");

                    const cldrEl = document.getElementById('hud-cldr-lang-val');
                    if (cldrEl) cldrEl.textContent = formatCldrLabel(item.code);

                    const dictTarget = preloadedDicts[i];
                    if (!dictTarget) {
                        skippedLangs.push(item.code);
                        continue;
                    }

                    const rawHits = await runEmojiProbe(emojiSearchMod, dictEn, dictTarget, item.code, null, currentRunId);
                    if (probeState.runId !== currentRunId) return;
                    if (isAborted()) break;

                    probeState.cumHits += rawHits.size;
                    probeState.cumQueries += probeState.realQueries;
                    probeState.cumSubChecks += probeState.subChecks;
                    probeState.cumDeadEnds += probeState.deadEnds;
                    masterMap[item.code] = prepareExportHits(rawHits, probeState.mode === 'cldr');
                }

                if (progressBar) progressBar.style.width = '100%';

                const completedCount = Object.keys(masterMap).length;
                if (!isAborted()) {
                    setStatus("Exporting Master TSV...", "#ffd700");
                    exportMasterMultilingualTSV(masterMap);
                    const skipNote = skippedLangs.length > 0 ? ` (${skippedLangs.length} skipped: ${skippedLangs.join(', ')})` : '';
                    setStatus(`🎉 ${completedCount}/${totalLangs} Languages Completed!${skipNote}`, "#00a884");
                } else if (completedCount > 0) {
                    exportMasterMultilingualTSV(masterMap);
                    setStatus(`🛑 Stopped (partial export: ${completedCount}/${totalLangs})`, "#ea4335");
                } else {
                    setStatus("🛑 Stopped", "#ea4335");
                }
            } else {
                if (progressContainer) progressContainer.style.display = 'none';
                setStatus(`Loading ${selectedLang}...`, "#ffd700");
                const dictTarget = selectedLang === 'En' ? dictEn : await fetchDictionary(selectedLang);
                if (!dictTarget) {
                    setStatus(`❌ CLDR module '${selectedLang}' missing!`, "#ea4335");
                    return;
                }

                const cldrEl = document.getElementById('hud-cldr-lang-val');
                if (cldrEl) cldrEl.textContent = formatCldrLabel(selectedLang);

                setStatus(`Exploring ${selectedLang}...`, "#53bdeb");
                const rawHits = await runEmojiProbe(emojiSearchMod, dictEn, dictTarget, selectedLang, null, currentRunId);
                if (probeState.runId !== currentRunId) return;

                if (!isAborted()) {
                    exportSingleLanguageTSV(selectedLang, rawHits, probeState.mode === 'cldr');
                    setStatus("🎉 Completed!", "#00a884");
                } else {
                    setStatus("🛑 Stopped", "#ea4335");
                }
            }
        } catch (err) {
            console.error("❌ Probe runtime error:", err);
            setStatus(`❌ Error: ${err && err.message ? err.message : 'Unknown error'}`, "#ea4335");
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
    function setStatus(text, color = '#53bdeb') {
        const el = document.getElementById('hud-status');
        if (el) { el.textContent = text; el.style.color = color; }
    }

    function updateButtons() {
        const btnStart = document.getElementById('btn-wa-start');
        const btnStop = document.getElementById('btn-wa-stop');
        const langSelect = document.getElementById('hud-lang-select');
        const btnModeCldr = document.getElementById('btn-mode-cldr');
        const btnModeBf = document.getElementById('btn-mode-bf');
        const running = probeState.isRunning;

        if (btnStart && btnStop) {
            btnStart.style.display = running ? 'none' : 'block';
            btnStop.style.display = running ? 'block' : 'none';
        }
        if (langSelect) {
            langSelect.disabled = running;
            langSelect.style.opacity = running ? '0.6' : '1';
            langSelect.style.cursor = running ? 'not-allowed' : 'pointer';
        }
        [btnModeCldr, btnModeBf].forEach(btn => {
            if (!btn) return;
            btn.disabled = running;
            btn.style.opacity = running ? '0.6' : '1';
            btn.style.cursor = running ? 'not-allowed' : 'pointer';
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
        const curHits = state.hits instanceof Map ? state.hits.size : Object.keys(state.hits).length;
        const totalHits = state.cumHits + curHits;
        const totalQueries = state.cumQueries + state.realQueries;
        const totalSubChecks = state.cumSubChecks + state.subChecks;
        const totalDeadEnds = state.cumDeadEnds + state.deadEnds;
        const speed = Math.round(totalQueries / totalElapsedSec).toLocaleString();

        const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setTxt('hud-prefix', currentPrefix || "–");
        setTxt('hud-hits', totalHits.toLocaleString());
        setTxt('hud-queue', queueSize.toLocaleString());
        setTxt('hud-queries', totalQueries.toLocaleString());
        setTxt('hud-subchecks', totalSubChecks.toLocaleString());
        setTxt('hud-speed', `${speed} Q/s`);
        setTxt('hud-elapsed', `${elMin}m ${elSec}s`);
        setTxt('hud-deadends', totalDeadEnds.toLocaleString());
        document.title = `🎯 ${totalHits} Hits | '${currentPrefix || '–'}' | WEP`;
    }

    function createHudEl(tag, props = {}, children = []) {
        const node = document.createElement(tag);
        if (props.id) node.id = props.id;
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

    function renderHUD() {
        const existing = document.getElementById('wa-probe-hud');
        if (existing) existing.remove();

        discoverAvailableLanguages();

        const uiCode = detectUILocaleCode();
        const uiMeta = resolveLocaleLabel(uiCode);
        const initTarget = ALL_LANGUAGES[0];
        const initTargetText = initTarget && initTarget.code === 'ALL'
            ? `ALL (${ALL_LANGUAGES.length - 1} CLDR Dictionaries)`
            : formatCldrLabel(initTarget.code);

        const metricRow = (prefixText, id, initVal, valStyle) =>
            createHudEl('div', {}, [
                prefixText,
                createHudEl('span', { id, style: valStyle, text: initVal })
            ]);

        const langSelectEl = createHudEl('select', {
            id: 'hud-lang-select',
            ariaLabel: 'Select Target Locale',
            style: "width:100%;appearance:none;-webkit-appearance:none;-moz-appearance:none;background:#202c33;color:#e9edef;border:1px solid #00a884;border-radius:6px;padding:7px 32px 7px 10px;font-size:12px;font-weight:600;cursor:pointer;outline:none;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;"
        }, ALL_LANGUAGES.map(l => createHudEl('option', {
            value: l.code,
            style: "background:#111b21;color:#e9edef;",
            text: l.name
        })));

        const hud = createHudEl('div', {
            id: 'wa-probe-hud',
            style: "position:fixed;top:15px;right:20px;z-index:99999999;background:#111b21;border:1px solid #00a884;border-radius:12px;padding:12px 16px;color:#e9edef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:13px;box-shadow:none;min-width:320px;pointer-events:auto;"
        }, [
            createHudEl('div', {
                id: 'hud-header',
                style: "display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;cursor:grab;user-select:none;touch-action:none;"
            }, [
                createHudEl('span', { style: "font-weight:bold;color:#00a884;font-size:14px;" }, [
                    '🎯 WEP - WA-Emoji-Probe ',
                    createHudEl('span', { style: "font-size:11px;color:#8696a0;font-weight:normal;", text: `v${SCRIPT_VERSION}` })
                ]),
                createHudEl('div', { style: "display:flex;gap:4px;align-items:center;" }, [
                    createHudEl('button', { id: 'btn-wa-snap', ariaLabel: 'Capture HUD Snapshot', title: 'HUD Snapshot (Clipboard + PNG)', style: "background:transparent;border:none;color:#8696a0;cursor:pointer;font-size:14px;line-height:1;padding:0 4px;", text: '📸' }),
                    createHudEl('button', { id: 'btn-wa-min-hud', ariaLabel: 'Minimize HUD', title: 'Minimize', style: "background:transparent;border:none;color:#8696a0;cursor:pointer;font-size:16px;line-height:1;font-weight:bold;padding:0 4px;", text: '–' }),
                    createHudEl('button', { id: 'btn-wa-close-hud', ariaLabel: 'Close HUD', title: 'Close', style: "background:transparent;border:none;color:#8696a0;cursor:pointer;font-size:16px;line-height:1;font-weight:bold;padding:0 4px;", text: '✕' })
                ])
            ]),
            createHudEl('div', { id: 'hud-body' }, [
                createHudEl('div', {
                    style: "background:#202c33;border-radius:6px;padding:6px 10px;margin-bottom:10px;font-family:monospace;font-size:13px;color:#ffd700;word-break:break-all;"
                }, [
                    'Active Prefix: ',
                    createHudEl('span', { id: 'hud-prefix', style: "color:#ffffff;font-weight:bold;", text: '–' })
                ]),
                createHudEl('div', {
                    style: "display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:12px;color:#8696a0;margin-bottom:10px;"
                }, [
                    metricRow('🎯 Hits: ', 'hud-hits', '0', 'color:#00a884;font-weight:bold;'),
                    metricRow('📚 Queue / Stack: ', 'hud-queue', '0', 'color:#53bdeb;font-weight:bold;'),
                    metricRow('🔍 Queries: ', 'hud-queries', '0', 'color:#e9edef;font-weight:600;'),
                    metricRow('⚙️ Operations: ', 'hud-subchecks', '0', 'color:#ffd700;font-weight:600;'),
                    metricRow('⚡ Speed: ', 'hud-speed', '0 Q/s', 'color:#e9edef;font-weight:600;'),
                    metricRow('⏱️ Elapsed: ', 'hud-elapsed', '0m 0s', 'color:#53bdeb;font-weight:600;'),
                    metricRow('🛑 Dead Ends: ', 'hud-deadends', '0', 'color:#8696a0;font-weight:600;')
                ]),
                createHudEl('div', {
                    style: "margin-bottom:8px;background:#182229;border:1px solid #202c33;border-radius:8px;padding:7px 10px;font-size:11px;color:#8696a0;line-height:1.45;"
                }, [
                    createHudEl('div', {}, [
                        '🌐 UI: ',
                        createHudEl('b', { id: 'hud-ui-lang-val', style: "color:#00a884;font-weight:bold;", text: `${uiCode.toUpperCase()} – ${uiMeta.name}` })
                    ]),
                    createHudEl('div', {}, [
                        '📖 CLDR: ',
                        createHudEl('b', { id: 'hud-cldr-lang-val', style: "color:#53bdeb;font-weight:bold;", text: initTargetText })
                    ])
                ]),
                createHudEl('div', {
                    style: "margin-bottom:10px;background:#182229;border:1px solid #202c33;border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;font-size:11px;color:#8696a0;"
                }, [
                    createHudEl('div', { style: "display:flex;justify-content:space-between;align-items:center;" }, [
                        createHudEl('span', { style: "font-weight:600;color:#e9edef;", text: '🌐 Target Locale:' }),
                        createHudEl('span', { id: 'hud-status', style: "font-weight:bold;color:#ffd700;font-size:11px;", text: 'Ready' })
                    ]),
                    createHudEl('div', {
                        id: 'hud-progress-container',
                        style: "display:none;width:100%;background:#202c33;border-radius:4px;height:6px;overflow:hidden;margin-top:2px;"
                    }, [
                        createHudEl('div', { id: 'hud-progress-bar', style: "background:#00a884;width:0%;height:100%;transition:width 0.2s ease;" })
                    ]),
                    createHudEl('div', { style: "position:relative;width:100%;" }, [
                        langSelectEl,
                        createHudEl('div', { style: "position:absolute;right:10px;top:50%;transform:translateY(-50%);pointer-events:none;color:#00a884;font-size:11px;font-weight:bold;", text: '▼' })
                    ])
                ]),
                createHudEl('div', {
                    style: "margin-bottom:10px;background:#182229;border:1px solid #202c33;border-radius:8px;padding:7px 10px;font-size:11px;color:#8696a0;"
                }, [
                    createHudEl('div', { style: "font-weight:600;color:#e9edef;margin-bottom:6px;", text: '⚙️ Discovery Mode' }),
                    createHudEl('div', { style: "display:grid;grid-template-columns:1fr 1fr;gap:6px;" }, [
                        createHudEl('button', { id: 'btn-mode-cldr', ariaLabel: 'CLDR Direct Mode', title: 'Direct traversal of internal waTrie keywords', style: "background:#00a884;border:1px solid #00a884;border-radius:6px;padding:6px 4px;color:#ffffff;font-weight:bold;font-size:11px;cursor:pointer;", text: '📖 CLDR Direct' }),
                        createHudEl('button', { id: 'btn-mode-bf', ariaLabel: 'Prefix-Split DFS Mode', title: 'CLDR-seeded prefix-split DFS search', style: "background:#202c33;border:1px solid #2a3942;border-radius:6px;padding:6px 4px;color:#8696a0;font-weight:bold;font-size:11px;cursor:pointer;", text: '🔍 Prefix-Split DFS' })
                    ])
                ]),
                createHudEl('div', { style: "display:flex;gap:5px;border-top:1px solid #202c33;padding-top:8px;" }, [
                    createHudEl('button', { id: 'btn-wa-start', ariaLabel: 'Start Emoji Probe', style: "flex:1;background:#00a884;border:none;border-radius:6px;padding:7px;color:#ffffff;font-weight:bold;font-size:12px;cursor:pointer;", text: '▶️ Start Probe' }),
                    createHudEl('button', { id: 'btn-wa-stop', ariaLabel: 'Stop Emoji Probe', style: "flex:1;display:none;background:#ea4335;border:none;border-radius:6px;padding:7px;color:#ffffff;font-weight:bold;font-size:12px;cursor:pointer;", text: '🛑 Stop' })
                ]),
                createHudEl('div', { style: "margin-top:8px;text-align:center;font-size:11px;color:#8696a0;" }, [
                    createHudEl('a', { href: 'https://linktr.ee/imarcho', target: '_blank', rel: 'noopener noreferrer', style: "color:#00a884;text-decoration:none;font-weight:600;", text: '🌴 I.Marcho' })
                ])
            ])
        ]);
        document.body.appendChild(hud);

        // Header Draggable Behavior with Viewport Boundary Clamping
        const header = document.getElementById('hud-header');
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

        // Event Shielding
        hud.addEventListener('click', e => e.stopPropagation());
        hud.addEventListener('mousedown', e => e.stopPropagation());
        hud.addEventListener('pointerdown', e => e.stopPropagation());
        hud.addEventListener('keydown', e => e.stopPropagation());

        // Mouse Wheel scrolling & CLDR transparency sync
        const langSelect = document.getElementById('hud-lang-select');
        const updateSelectedCLDRLabel = () => {
            const cldrEl = document.getElementById('hud-cldr-lang-val');
            if (!cldrEl) return;
            const code = langSelect.value;
            if (code === 'ALL') {
                cldrEl.textContent = `ALL (${ALL_LANGUAGES.length - 1} CLDR Dictionaries)`;
            } else {
                cldrEl.textContent = formatCldrLabel(code);
            }
        };
        langSelect.addEventListener('change', updateSelectedCLDRLabel);
        langSelect.addEventListener('wheel', (e) => {
            if (probeState.isRunning) return;
            e.preventDefault();
            e.stopPropagation();
            if (e.deltaY > 0 && langSelect.selectedIndex < langSelect.options.length - 1) {
                langSelect.selectedIndex++;
                langSelect.dispatchEvent(new Event('change', { bubbles: true }));
            } else if (e.deltaY < 0 && langSelect.selectedIndex > 0) {
                langSelect.selectedIndex--;
                langSelect.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }, { passive: false });

        const btnModeCldr = document.getElementById('btn-mode-cldr');
        const btnModeBf = document.getElementById('btn-mode-bf');
        const syncModeButtons = () => {
            const isCldr = probeState.mode === 'cldr';
            btnModeCldr.style.background = isCldr ? '#00a884' : '#202c33';
            btnModeCldr.style.borderColor = isCldr ? '#00a884' : '#2a3942';
            btnModeCldr.style.color = isCldr ? '#ffffff' : '#8696a0';
            btnModeBf.style.background = !isCldr ? '#53bdeb' : '#202c33';
            btnModeBf.style.borderColor = !isCldr ? '#53bdeb' : '#2a3942';
            btnModeBf.style.color = !isCldr ? '#111b21' : '#8696a0';
        };
        btnModeCldr.onclick = () => { if (probeState.isRunning) return; probeState.mode = 'cldr'; syncModeButtons(); updateSelectedCLDRLabel(); };
        btnModeBf.onclick = () => { if (probeState.isRunning) return; probeState.mode = 'bruteforce'; syncModeButtons(); updateSelectedCLDRLabel(); };
        syncModeButtons();

        document.getElementById('btn-wa-snap').onclick = async () => {
            const getTxt = (id) => (document.getElementById(id)?.textContent || '–').trim();
            const activeModeLabel = probeState.mode === 'cldr' ? '📖 CLDR Direct (waTrie)' : '🔍 Prefix-Split DFS';
            const langSel = document.getElementById('hud-lang-select');
            const langLabel = langSel ? langSel.options[langSel.selectedIndex]?.text || langSel.value : '–';

            const rows = [
                ['Hits:', getTxt('hud-hits'), '#00a884', 'Stack:', getTxt('hud-queue'), '#53bdeb'],
                ['Queries:', getTxt('hud-queries'), '#e9edef', 'Operations:', getTxt('hud-subchecks'), '#ffd700'],
                ['Speed:', getTxt('hud-speed'), '#e9edef', 'Elapsed:', getTxt('hud-elapsed'), '#53bdeb'],
                ['Dead Ends:', getTxt('hud-deadends'), '#8696a0', 'Status:', getTxt('hud-status'), '#00a884']
            ];

            const c = document.createElement('canvas');
            const ctx = c.getContext('2d');
            if (!ctx) {
                setStatus('❌ Canvas 2D unavailable', '#ea4335');
                return;
            }
            ctx.font = '12px Segoe UI, sans-serif';
            const col1ValMax = Math.max(...rows.map(r => ctx.measureText(r[1]).width));
            const col2ValMax = Math.max(...rows.map(r => ctx.measureText(r[4]).width));
            const col2LabelX = Math.max(220, Math.ceil(95 + col1ValMax + 24));
            const col2ValX = col2LabelX + 80;
            const headerMaxW = Math.max(
                ctx.measureText(`Locale: ${langLabel}`).width,
                ctx.measureText(`Mode: ${activeModeLabel}`).width
            );
            ctx.font = 'bold 15px Segoe UI, sans-serif';
            const titleW = ctx.measureText('🎯 WEP - WA-Emoji-Probe Snapshot').width;

            c.width = Math.min(960, Math.max(500, Math.ceil(Math.max(titleW + 32, headerMaxW + 32, col2ValX + col2ValMax + 20))));
            c.height = 250;

            ctx.fillStyle = '#111b21';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.strokeStyle = '#00a884';
            ctx.lineWidth = 2;
            ctx.strokeRect(1, 1, c.width - 2, c.height - 2);

            ctx.font = 'bold 15px Segoe UI, sans-serif';
            ctx.fillStyle = '#00a884';
            ctx.fillText('🎯 WEP - WA-Emoji-Probe Snapshot', 16, 28);

            ctx.font = '12px Segoe UI, sans-serif';
            ctx.fillStyle = '#53bdeb';
            ctx.fillText(`Locale: ${langLabel}`, 16, 52);
            ctx.fillStyle = '#ffd700';
            ctx.fillText(`Mode: ${activeModeLabel}`, 16, 72);

            let y = 106;
            for (const [l1, v1, c1, l2, v2, c2] of rows) {
                ctx.fillStyle = '#8696a0'; ctx.fillText(l1, 16, y);
                ctx.fillStyle = c1; ctx.fillText(v1, 95, y);
                ctx.fillStyle = '#8696a0'; ctx.fillText(l2, col2LabelX, y);
                ctx.fillStyle = c2; ctx.fillText(v2, col2ValX, y);
                y += 28;
            }

            ctx.fillStyle = '#8696a0';
            ctx.font = '11px Segoe UI, sans-serif';
            ctx.fillText('🌴 I.Marcho | WEP Benchmark', 16, 232);

            c.toBlob(async (blob) => {
                if (!blob) return;
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = `WEP_Snapshot_${Date.now()}.png`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                try {
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                    setStatus('📸 Clipboard + PNG Saved!', '#00a884');
                } catch (_) {
                    setStatus('📸 PNG Downloaded!', '#00a884');
                }
            }, 'image/png');
        };

        document.getElementById('btn-wa-start').onclick = startProbe;
        document.getElementById('btn-wa-stop').onclick = () => { probeState.stopRequested = true; };
        document.getElementById('btn-wa-close-hud').onclick = () => {
            probeState.stopRequested = true;
            probeState.runId++;
            yieldChannelClosed = true;
            while (yieldCallbacks.length > 0) {
                const cb = yieldCallbacks.shift();
                if (cb) cb();
            }
            restoreDocumentTitle();
            try { yieldChannel.port1.close(); yieldChannel.port2.close(); } catch (_) { }
            hud.remove();
            window.__WhatsEmojiProbeLoaded = false;
        };

        const btnMin = document.getElementById('btn-wa-min-hud');
        const hudBody = document.getElementById('hud-body');
        let isMinimized = false;
        btnMin.onclick = () => {
            isMinimized = !isMinimized;
            hud.style.transition = 'all 0.2s ease';
            if (isMinimized) {
                hudBody.style.display = 'none';
                hud.style.minWidth = 'auto';
                btnMin.textContent = '□';
                btnMin.title = 'Restore';
            } else {
                hudBody.style.display = 'block';
                hud.style.minWidth = '320px';
                btnMin.textContent = '–';
                btnMin.title = 'Minimize';
            }
            setTimeout(() => { hud.style.transition = 'none'; }, 250);
        };

        discoverLanguagesFromBundlesIfNeeded();
    }

    renderHUD();
})();
