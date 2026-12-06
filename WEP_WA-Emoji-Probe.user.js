// ==UserScript==
// @name         WEP - WA-Emoji-Probe
// @namespace    https://linktr.ee/imarcho
// @version      1.0.0
// @description  Authentic in-memory discovery probe for WhatsApp Web's live emoji search engine (WAWebEmojiSearch). Uncapped results, true ranking, 2-phase entropy binary tree DFS, and adaptive multi-language exporter.
// @author       🌴 I.Marcho
// @match        https://web.whatsapp.com/*
// @match        http://web.whatsapp.com/*
// @noframes
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    // =========================================================================
    // 🎛️ USER CONFIGURATION: HUD REFRESH RATE
    // =========================================================================
    const HUD_UPDATE_INTERVAL_MS = 50;
    const YIELD_BUDGET_BASE_MS = 20;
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
    yieldChannel.port1.onmessage = () => {
        const cb = yieldCallbacks.shift();
        if (cb) cb();
    };
    const yieldZeroMs = () => new Promise(resolve => {
        yieldCallbacks.push(resolve);
        yieldChannel.port2.postMessage(null);
    });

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
        Fil: { flag: "🇵🇭", name: "Filipino (Tagalog)" },
        Tl: { flag: "🇵🇭", name: "Tagalog (Filipino)" },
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
        Kz: { flag: "🇰🇿", name: "Kazakh (Қазақша)" },
        Kk: { flag: "🇰🇿", name: "Kazakh (Қазақша)" },
        Az: { flag: "🇦🇿", name: "Azerbaijani (Azərbaycan)" }
    };

    const localeDisplayNames = (typeof Intl !== 'undefined' && Intl.DisplayNames)
        ? new Intl.DisplayNames(['en'], { type: 'language' })
        : null;

    let ALL_LANGUAGES = [];

    window.probeState = {
        isRunning: false,
        stopRequested: false,
        activeLang: 'En',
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
        currentPrefix: "",
        mode: 'cldr' // 'cldr' (📖 CLDR Direct / waTrie) | 'bruteforce' (🔍 Brute-Force Blackbox)
    };

    // =========================================================================
    // 🧠 WEBPACK MODULE HOOK & AUTHENTIC SEARCH ENGINE (WAWebEmojiSearch)
    // =========================================================================
    function getRequire() {
        let req = window.require || window.__waRequire;
        if (!req) {
            const getChunk = () => window.webpackChunkwhatsapp_web_client ||
                (typeof unsafeWindow !== 'undefined' ? unsafeWindow.webpackChunkwhatsapp_web_client : null);
            const chunk = getChunk();
            if (chunk) chunk.push([[Symbol()], {}, (r) => { req = r; }]);
        }
        if (!req && typeof unsafeWindow !== 'undefined' && unsafeWindow.require) {
            req = unsafeWindow.require;
        }
        return req;
    }

    async function getEmojiSearchModule() {
        const req = getRequire();
        if (!req) return null;
        try {
            const mod = req("WAWebEmojiSearch");
            if (mod && typeof mod.emojiSearch === 'function') return mod;
        } catch (_) { }
        try {
            const jsResource = req("JSResource");
            return await jsResource("WAWebEmojiSearch").load();
        } catch (e) {
            console.error("❌ Failed to load WAWebEmojiSearch:", e);
            return null;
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

    function discoverAvailableLanguages() {
        const discovered = new Set();
        const re = /WAWebLocalesCldrEmojiSuggestion([A-Za-z0-9_]+)/g;
        const html = document.documentElement.innerHTML;
        let m;
        while ((m = re.exec(html)) !== null) {
            discovered.add(m[1]);
        }
        return buildLanguageListFromCodes(discovered);
    }

    async function discoverLanguagesFromBundlesIfNeeded() {
        if (ALL_LANGUAGES.length > 2) return;
        const discovered = new Set(ALL_LANGUAGES.filter(l => l.code !== 'ALL').map(l => l.code));
        const urls = [...new Set(
            performance.getEntriesByType('resource')
                .map(r => r.name)
                .filter(u => u.includes('.js') && !u.includes('blob:'))
        )];
        const re = /WAWebLocalesCldrEmojiSuggestion([A-Za-z0-9_]+)/g;
        for (const url of urls) {
            try {
                const text = await (await fetch(url)).text();
                if (text.indexOf('WAWebLocalesCldrEmojiSuggestion') === -1) continue;
                re.lastIndex = 0;
                let m;
                while ((m = re.exec(text)) !== null) {
                    discovered.add(m[1]);
                }
            } catch (_) { }
        }
        if (discovered.size > ALL_LANGUAGES.length - 1) {
            buildLanguageListFromCodes(discovered);
            const sel = document.getElementById('hud-lang-select');
            if (sel) {
                sel.innerHTML = ALL_LANGUAGES.map(l => `<option value="${l.code}" style="background:#111b21;color:#e9edef;">${l.name}</option>`).join('');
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

    async function findValidChildren(tokens, runSearch, stackDepth, config, yieldBudget, knownFound = null, guaranteedMinFound = null) {
        const state = window.probeState;
        if (state.stopRequested || tokens.length === 0) return EMPTY_ARRAY;

        await maybeYield(tokens[0], stackDepth, yieldBudget);
        if (state.stopRequested) return EMPTY_ARRAY;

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
            if (state.stopRequested) break;
            const isLastChunk = (i === chunks.length - 1);

            // Empty-branch exclusion: reuse parent hits if prior chunks yielded nothing
            const passDownFound = (config.emptyBranchExclusion && isLastChunk && validChildren.length === 0) ? found : null;

            // Cascading missing-set pruning: propagate remaining unmatched emojis to the final chunk
            let passDownMinFound = null;
            if (config.missingSetPruning && isLastChunk && !passDownFound && activeFound && chunks[i].length > 1) {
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

            const subHits = await findValidChildren(chunks[i], runSearch, stackDepth, config, yieldBudget, passDownFound, passDownMinFound);
            for (let s = 0; s < subHits.length; s++) validChildren.push(subHits[s]);
        }

        return validChildren;
    }

    async function testCandidatesDirectly(candidates, runSearch, stackDepth, yieldBudget) {
        const state = window.probeState;
        const valid = [];
        for (let i = 0; i < candidates.length; i++) {
            if (state.stopRequested) break;
            const tok = candidates[i];
            if (!state.hits.has(tok)) {
                state.realQueries++;
                state.subChecks++;
                const res = runSearch(tok);
                if (res.length > 0) state.hits.set(tok, res);
            }
            if (state.hits.has(tok)) valid.push(tok);
            await maybeYield(tok, stackDepth, yieldBudget);
        }
        return valid;
    }

    async function runEmojiProbe(emojiSearchMod, dictEn, dictTarget, langCode, prebuiltTrie = null) {
        const state = window.probeState;
        const isCldrDirect = (state.mode === 'cldr');
        const config = {
            sortByFrequency: true,
            useBinaryTree: true,
            emptyBranchExclusion: true,
            missingSetPruning: true,
            useCldrSeed: true,
            usePrefixCap: false,
            useDirectTrie: isCldrDirect
        };
        const yieldBudget = YIELD_BUDGET_TUNED_MS;

        state.hits = new Map();
        state.realQueries = 0;
        state.subChecks = 0;
        state.deadEnds = 0;
        state.startTime = performance.now();
        lastYieldTime = performance.now();

        // Build exact WhatsApp Web Trie: [dictEn] for En, [dictEn, dictTarget] for all other locales
        const dicts = (langCode === 'En' || !dictTarget) ? [dictEn] : [dictEn, dictTarget];
        const waTrie = prebuiltTrie || await emojiSearchMod.emojiLocaleDictsToTrie(dicts);
        const runSearch = (q) => emojiSearchMod.emojiSearch(q, waTrie);

        const mergedDict = dicts.length > 1 ? Object.assign({}, dicts[0], dicts[1]) : dicts[0];
        const charFreq = new Map();
        const candidateWords = new Set();
        let maxWordLen = 20;

        for (const rawPhrase of Object.keys(mergedDict)) {
            const lower = rawPhrase.toLowerCase().trim();
            if (!lower) continue;
            if (lower.length > maxWordLen) maxWordLen = lower.length;

            if (config.useCldrSeed) {
                const primaryToken = lower.split(' ')[0];
                if (primaryToken) {
                    candidateWords.add(primaryToken);
                    if (primaryToken.length > maxWordLen) maxWordLen = primaryToken.length;
                }
                const subTokens = lower.split(/[\s\u00A0\uFF0C、]+/);
                for (let i = 0; i < subTokens.length; i++) {
                    const tok = subTokens[i];
                    if (tok) {
                        candidateWords.add(tok);
                        if (tok.length > maxWordLen) maxWordLen = tok.length;
                    }
                }
            }

            for (let i = 0; i < lower.length; i++) {
                const ch = lower[i];
                if (ch !== ' ' && ch !== '\t' && ch !== '\n' && ch !== '\r') {
                    charFreq.set(ch, (charFreq.get(ch) || 0) + 1);
                }
            }
        }

        const maxDepth = Math.max(30, maxWordLen + 4);
        // Sort characters by ascending frequency (rarest first) or alphabetically
        const dynamicChars = config.sortByFrequency
            ? Array.from(charFreq.keys()).sort((a, b) => (charFreq.get(a) - charFreq.get(b)) || a.localeCompare(b))
            : Array.from(charFreq.keys()).sort();

        if (dynamicChars.length === 0) {
            updateHUDUI("–", 0, true);
            return state.hits;
        }

        // Direct waTrie inspection (0 blind queries)
        if (config.useDirectTrie && waTrie && typeof waTrie.getMatches === 'function') {
            const trieKeywords = new Set();
            const rootMatches = waTrie.getMatches('');
            if (Array.isArray(rootMatches) && rootMatches.length > 0) {
                for (let i = 0; i < rootMatches.length; i++) {
                    if (rootMatches[i] && rootMatches[i].keyword) trieKeywords.add(rootMatches[i].keyword);
                }
            } else {
                for (let i = 0; i < dynamicChars.length; i++) {
                    if (state.stopRequested) break;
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

            // Build exact prefix set from all real waTrie keywords so multi-branch union prefixes are preserved
            const validNodes = new Set();
            for (const kw of trieKeywords) {
                for (let len = 1; len <= kw.length; len++) {
                    const pref = kw.slice(0, len);
                    if (!pref.includes(' ')) validNodes.add(pref);
                }
            }

            const sortedNodes = Array.from(validNodes).sort();
            for (let i = 0; i < sortedNodes.length; i++) {
                if (state.stopRequested) break;
                const node = sortedNodes[i];
                state.realQueries++;
                state.subChecks++;
                const res = runSearch(node);
                if (res.length > 0) state.hits.set(node, res);
                await maybeYield(node, sortedNodes.length - i, yieldBudget);
            }

            updateHUDUI("–", 0, true);
            return state.hits;
        }

        // Phase 1: Verify CLDR candidate words & build verified Trie
        const cldrTrie = config.useCldrSeed ? new Map() : null;
        if (config.useCldrSeed) {
            for (const word of candidateWords) {
                if (state.stopRequested) break;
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
            if (state.stopRequested) {
                updateHUDUI("–", 0, true);
                return state.hits;
            }
        }

        // Evaluate candidate tokens via binary tree or direct loop
        const evalCandidates = async (tokens, stackLen) => {
            if (tokens.length === 0) return EMPTY_ARRAY;
            return config.useBinaryTree
                ? await findValidChildren(tokens, runSearch, stackLen, config, yieldBudget)
                : await testCandidatesDirectly(tokens, runSearch, stackLen, yieldBudget);
        };

        // Level 1: Initialize DFS Root Stack
        const stack = [];
        if (config.useCldrSeed) {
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
            const extraRoots = await evalCandidates(nonCldrRoots, 0);
            const allRoots = verifiedRoots.concat(extraRoots);
            for (let i = allRoots.length - 1; i >= 0; i--) stack.push(allRoots[i]);
        } else {
            const validRoots = await evalCandidates(dynamicChars, 0);
            for (let i = validRoots.length - 1; i >= 0; i--) stack.push(validRoots[i]);
        }

        // Phase 2: Exhaustive DFS Loop
        while (stack.length > 0 && !state.stopRequested) {
            const current = stack.pop();

            if (current.length < maxDepth) {
                // Prefix cap (s = 5) via waTrie.getMatches(current.slice(0, 5))
                if (config.usePrefixCap && current.length >= 5 && waTrie && typeof waTrie.getMatches === 'function') {
                    const matches = waTrie.getMatches(current.slice(0, 5));
                    const nextChars = new Set();
                    if (Array.isArray(matches)) {
                        for (let m = 0; m < matches.length; m++) {
                            const kw = matches[m] && matches[m].keyword;
                            if (kw && kw.length > current.length && kw.startsWith(current)) {
                                const ch = kw[current.length];
                                if (ch !== ' ' && ch !== '\t' && ch !== '\n' && ch !== '\r') nextChars.add(ch);
                            }
                        }
                    }
                    if (nextChars.size === 0) {
                        state.deadEnds++;
                    } else {
                        const nextTokens = Array.from(nextChars).map(ch => current + ch);
                        const valid = await testCandidatesDirectly(nextTokens, runSearch, stack.length, yieldBudget);
                        if (valid.length === 0) {
                            state.deadEnds++;
                        } else {
                            for (let i = valid.length - 1; i >= 0; i--) stack.push(valid[i]);
                        }
                    }
                } else if (config.useCldrSeed && cldrTrie.has(current)) {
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

                    const validNonCldr = await evalCandidates(nonCldrChildren, stack.length);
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
                    const validChildren = await evalCandidates(candidateChildren, stack.length);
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

    function exportSingleLanguageTSV(langCode, hits) {
        const dedupHits = cleanAndDeduplicate(hits);
        const lines = [`Keywords_${langCode.toUpperCase()}\tEmojis`];
        const sortedKeywords = Object.keys(dedupHits).sort();

        for (const kw of sortedKeywords) {
            lines.push(`${kw}\t${dedupHits[kw].join('')}`);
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

        const filename = `Emoji_Master_${langKeys.length}_Languages.wep.tsv`;
        downloadBlob(lines.join('\n'), filename);
    }

    function downloadBlob(content, filename) {
        const blob = new Blob([content], { type: 'text/tab-separated-values;charset=utf-8' });
        const a = document.createElement('a');
        const url = URL.createObjectURL(blob);
        a.href = url;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        console.log(`📥 Download initiated: ${filename}`);
    }

    // =========================================================================
    // 🚀 ENGINE CONTROLLER
    // =========================================================================
    function formatCldrLabel(code) {
        const base = `${code.toUpperCase()} (${resolveLocaleLabel(code).name})`;
        return code === 'En' ? base : `${base} + EN`;
    }

    async function startProbe() {
        if (window.probeState.isRunning) return;
        window.probeState.isRunning = true;
        window.probeState.stopRequested = false;
        window.probeState.totalStartTime = performance.now();
        window.probeState.cumHits = 0;
        window.probeState.cumQueries = 0;
        window.probeState.cumSubChecks = 0;
        window.probeState.cumDeadEnds = 0;
        updateButtons();

        const emojiSearchMod = await getEmojiSearchModule();
        if (!emojiSearchMod) {
            setStatus("❌ WAWebEmojiSearch missing!", "#ea4335");
            window.probeState.isRunning = false;
            updateButtons();
            return;
        }

        const selectedLang = document.getElementById('hud-lang-select').value;
        const progressContainer = document.getElementById('hud-progress-container');
        const progressBar = document.getElementById('hud-progress-bar');

        const dictEn = await fetchDictionary('En');
        if (!dictEn) {
            setStatus("❌ Base EN CLDR missing!", "#ea4335");
            window.probeState.isRunning = false;
            updateButtons();
            return;
        }

        if (selectedLang === 'ALL') {
            const langsToCrawl = ALL_LANGUAGES.filter(l => l.code !== 'ALL');
            const totalLangs = langsToCrawl.length;
            if (progressContainer) progressContainer.style.display = 'block';
            if (progressBar) progressBar.style.width = '0%';
            setStatus(`Preloading ${totalLangs} CLDR modules...`, "#53bdeb");

            const preloadedDicts = await Promise.all(langsToCrawl.map(item => fetchDictionary(item.code)));
            setStatus(`Building ${totalLangs} Tries...`, "#ffd700");
            const prebuiltTries = await Promise.all(langsToCrawl.map((item, idx) => {
                const d = preloadedDicts[idx];
                if (!d) return Promise.resolve(null);
                const dicts = (item.code === 'En') ? [dictEn] : [dictEn, d];
                return emojiSearchMod.emojiLocaleDictsToTrie(dicts);
            }));
            const masterMap = {};

            for (let i = 0; i < langsToCrawl.length; i++) {
                if (window.probeState.stopRequested) break;
                const item = langsToCrawl[i];
                const pct = Math.round((i / totalLangs) * 100);
                if (progressBar) progressBar.style.width = `${pct}%`;
                setStatus(`[${i + 1}/${totalLangs}] ${item.code.toUpperCase()}...`, "#53bdeb");

                const cldrEl = document.getElementById('hud-cldr-lang-val');
                if (cldrEl) cldrEl.textContent = formatCldrLabel(item.code);

                const dictTarget = preloadedDicts[i];
                if (!dictTarget) continue;

                const rawHits = await runEmojiProbe(emojiSearchMod, dictEn, dictTarget, item.code, prebuiltTries[i]);
                window.probeState.cumHits += rawHits.size;
                window.probeState.cumQueries += window.probeState.realQueries;
                window.probeState.cumSubChecks += window.probeState.subChecks;
                window.probeState.cumDeadEnds += window.probeState.deadEnds;
                masterMap[item.code] = cleanAndDeduplicate(rawHits);
            }

            if (progressBar) progressBar.style.width = '100%';

            if (!window.probeState.stopRequested) {
                setStatus("Exporting Master TSV...", "#ffd700");
                exportMasterMultilingualTSV(masterMap);
                setStatus(`🎉 ${totalLangs} Languages Completed!`, "#00a884");
            } else {
                setStatus("🛑 Stopped", "#ea4335");
            }
        } else {
            if (progressContainer) progressContainer.style.display = 'none';
            setStatus(`Loading ${selectedLang}...`, "#ffd700");
            const dictTarget = selectedLang === 'En' ? dictEn : await fetchDictionary(selectedLang);
            if (!dictTarget) {
                setStatus("❌ Dictionary Error!", "#ea4335");
                window.probeState.isRunning = false;
                updateButtons();
                return;
            }

            const cldrEl = document.getElementById('hud-cldr-lang-val');
            if (cldrEl) cldrEl.textContent = formatCldrLabel(selectedLang);

            setStatus(`Exploring ${selectedLang}...`, "#53bdeb");
            const rawHits = await runEmojiProbe(emojiSearchMod, dictEn, dictTarget, selectedLang);

            if (!window.probeState.stopRequested) {
                exportSingleLanguageTSV(selectedLang, rawHits);
                setStatus("🎉 Completed!", "#00a884");
            } else {
                setStatus("🛑 Stopped", "#ea4335");
            }
        }

        window.probeState.isRunning = false;
        updateButtons();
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
        if (!btnStart || !btnStop) return;

        if (window.probeState.isRunning) {
            btnStart.style.display = 'none';
            btnStop.style.display = 'block';
        } else {
            btnStart.style.display = 'block';
            btnStop.style.display = 'none';
        }
    }

    let lastHUDUpdate = 0;
    function updateHUDUI(currentPrefix, queueSize, force = false) {
        const now = performance.now();
        if (!force && (now - lastHUDUpdate < HUD_UPDATE_INTERVAL_MS)) return;
        lastHUDUpdate = now;

        const state = window.probeState;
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

        const hud = document.createElement('div');
        hud.id = 'wa-probe-hud';
        hud.style.cssText = "position:fixed;top:15px;right:20px;z-index:99999999;background:#111b21;border:1px solid #00a884;border-radius:12px;padding:12px 16px;color:#e9edef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:13px;box-shadow:none;min-width:320px;pointer-events:auto;";
        hud.innerHTML = `
            <div id="hud-header" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;cursor:grab;user-select:none;touch-action:none;">
                <span style="font-weight:bold;color:#00a884;font-size:14px;">🎯 WEP - WA-Emoji-Probe <span style="font-size:11px;color:#8696a0;font-weight:normal;">v1.0.0</span></span>
                <div style="display:flex;gap:4px;align-items:center;">
                    <button id="btn-wa-snap" title="HUD Snapshot (Clipboard + PNG)" style="background:transparent;border:none;color:#8696a0;cursor:pointer;font-size:14px;line-height:1;padding:0 4px;">📸</button>
                    <button id="btn-wa-min-hud" title="Minimize" style="background:transparent;border:none;color:#8696a0;cursor:pointer;font-size:16px;line-height:1;font-weight:bold;padding:0 4px;">–</button>
                    <button id="btn-wa-close-hud" title="Close" style="background:transparent;border:none;color:#8696a0;cursor:pointer;font-size:16px;line-height:1;font-weight:bold;padding:0 4px;">✕</button>
                </div>
            </div>
            <div id="hud-body">
                <div style="background:#202c33;border-radius:6px;padding:6px 10px;margin-bottom:10px;font-family:monospace;font-size:13px;color:#ffd700;word-break:break-all;">
                    Active Prefix: <span id="hud-prefix" style="color:#ffffff;font-weight:bold;">–</span>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:12px;color:#8696a0;margin-bottom:10px;">
                    <div>🎯 Hits: <span id="hud-hits" style="color:#00a884;font-weight:bold;">0</span></div>
                    <div>📚 Stack (DFS): <span id="hud-queue" style="color:#53bdeb;font-weight:bold;">0</span></div>
                    <div>🔍 Queries: <span id="hud-queries" style="color:#e9edef;font-weight:600;">0</span></div>
                    <div>⚙️ Operations: <span id="hud-subchecks" style="color:#ffd700;font-weight:600;">0</span></div>
                    <div>⚡ Speed: <span id="hud-speed" style="color:#e9edef;font-weight:600;">0 Q/s</span></div>
                    <div>⏱️ Elapsed: <span id="hud-elapsed" style="color:#53bdeb;font-weight:600;">0m 0s</span></div>
                    <div>🛑 Dead Ends: <span id="hud-deadends" style="color:#8696a0;font-weight:600;">0</span></div>
                </div>
                <div style="margin-bottom:8px;background:#182229;border:1px solid #202c33;border-radius:8px;padding:7px 10px;font-size:11px;color:#8696a0;line-height:1.45;">
                    <div>🌐 UI: <b id="hud-ui-lang-val" style="color:#00a884;font-weight:bold;">${uiCode.toUpperCase()} (${uiMeta.name})</b></div>
                    <div>📖 CLDR: <b id="hud-cldr-lang-val" style="color:#53bdeb;font-weight:bold;">${initTargetText}</b></div>
                </div>
                <div style="margin-bottom:10px;background:#182229;border:1px solid #202c33;border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;font-size:11px;color:#8696a0;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span style="font-weight:600;color:#e9edef;">🌐 Target Locale:</span>
                        <span id="hud-status" style="font-weight:bold;color:#ffd700;font-size:11px;">Ready</span>
                    </div>
                    <div id="hud-progress-container" style="display:none;width:100%;background:#202c33;border-radius:4px;height:6px;overflow:hidden;margin-top:2px;">
                        <div id="hud-progress-bar" style="background:#00a884;width:0%;height:100%;transition:width 0.2s ease;"></div>
                    </div>
                    <div style="position:relative;width:100%;">
                        <select id="hud-lang-select" style="width:100%;appearance:none;-webkit-appearance:none;-moz-appearance:none;background:#202c33;color:#e9edef;border:1px solid #00a884;border-radius:6px;padding:7px 32px 7px 10px;font-size:12px;font-weight:600;cursor:pointer;outline:none;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;">
                            ${ALL_LANGUAGES.map(l => `<option value="${l.code}" style="background:#111b21;color:#e9edef;">${l.name}</option>`).join('')}
                        </select>
                        <div style="position:absolute;right:10px;top:50%;transform:translateY(-50%);pointer-events:none;color:#00a884;font-size:11px;font-weight:bold;">▼</div>
                    </div>
                </div>
                <div style="margin-bottom:10px;background:#182229;border:1px solid #202c33;border-radius:8px;padding:7px 10px;font-size:11px;color:#8696a0;">
                    <div style="font-weight:600;color:#e9edef;margin-bottom:6px;">⚙️ Discovery Mode</div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                        <button id="btn-mode-cldr" title="Direktes waTrie-Walking (~3.4s für 28 Sprachen)" style="background:#00a884;border:1px solid #00a884;border-radius:6px;padding:6px 4px;color:#ffffff;font-weight:bold;font-size:11px;cursor:pointer;">📖 CLDR Direct</button>
                        <button id="btn-mode-bf" title="Blackbox Brute-Force DFS (~1m 5s für 28 Sprachen)" style="background:#202c33;border:1px solid #2a3942;border-radius:6px;padding:6px 4px;color:#8696a0;font-weight:bold;font-size:11px;cursor:pointer;">🔍 Brute-Force</button>
                    </div>
                </div>
                <div style="display:flex;gap:5px;border-top:1px solid #202c33;padding-top:8px;">
                    <button id="btn-wa-start" style="flex:1;background:#00a884;border:none;border-radius:6px;padding:7px;color:#ffffff;font-weight:bold;font-size:12px;cursor:pointer;">▶️ Start Probe</button>
                    <button id="btn-wa-stop" style="flex:1;display:none;background:#ea4335;border:none;border-radius:6px;padding:7px;color:#ffffff;font-weight:bold;font-size:12px;cursor:pointer;">🛑 Stop</button>
                </div>
                <div style="margin-top:8px;text-align:center;font-size:11px;color:#8696a0;">
                    <a href="https://linktr.ee/imarcho" target="_blank" rel="noopener noreferrer" style="color:#00a884;text-decoration:none;font-weight:600;">🌴 I.Marcho</a>
                </div>
            </div>
        `;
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
            const isCldr = window.probeState.mode === 'cldr';
            btnModeCldr.style.background = isCldr ? '#00a884' : '#202c33';
            btnModeCldr.style.borderColor = isCldr ? '#00a884' : '#2a3942';
            btnModeCldr.style.color = isCldr ? '#ffffff' : '#8696a0';
            btnModeBf.style.background = !isCldr ? '#53bdeb' : '#202c33';
            btnModeBf.style.borderColor = !isCldr ? '#53bdeb' : '#2a3942';
            btnModeBf.style.color = !isCldr ? '#111b21' : '#8696a0';
        };
        btnModeCldr.onclick = () => { window.probeState.mode = 'cldr'; syncModeButtons(); };
        btnModeBf.onclick = () => { window.probeState.mode = 'bruteforce'; syncModeButtons(); };
        syncModeButtons();

        document.getElementById('btn-wa-snap').onclick = async () => {
            const getTxt = (id) => (document.getElementById(id)?.textContent || '–').trim();
            const activeTricks = window.probeState.mode === 'cldr' ? '📖 CLDR Direct (waTrie)' : '🔍 Brute-Force (Blackbox)';
            const langSel = document.getElementById('hud-lang-select');
            const langLabel = langSel ? langSel.options[langSel.selectedIndex]?.text || langSel.value : '–';

            const c = document.createElement('canvas');
            c.width = 500;
            c.height = 250;
            const ctx = c.getContext('2d');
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
            ctx.fillText(`Mode: ${activeTricks}`, 16, 72);

            const rows = [
                ['Hits:', getTxt('hud-hits'), '#00a884', 'Stack:', getTxt('hud-queue'), '#53bdeb'],
                ['Queries:', getTxt('hud-queries'), '#e9edef', 'Operations:', getTxt('hud-subchecks'), '#ffd700'],
                ['Speed:', getTxt('hud-speed'), '#e9edef', 'Elapsed:', getTxt('hud-elapsed'), '#53bdeb'],
                ['Dead Ends:', getTxt('hud-deadends'), '#8696a0', 'Status:', getTxt('hud-status'), '#00a884']
            ];
            let y = 106;
            for (const [l1, v1, c1, l2, v2, c2] of rows) {
                ctx.fillStyle = '#8696a0'; ctx.fillText(l1, 16, y);
                ctx.fillStyle = c1; ctx.fillText(v1, 95, y);
                ctx.fillStyle = '#8696a0'; ctx.fillText(l2, 220, y);
                ctx.fillStyle = c2; ctx.fillText(v2, 300, y);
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
                a.click();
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
        document.getElementById('btn-wa-stop').onclick = () => { window.probeState.stopRequested = true; };
        document.getElementById('btn-wa-close-hud').onclick = () => { window.probeState.stopRequested = true; hud.remove(); window.__WhatsEmojiProbeLoaded = false; };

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
