// ==UserScript==
// @name         WEP - WA-Emoji-Probe (RAM-Simulation)
// @namespace    https://linktr.ee/imarcho
// @version      1.0.0
// @description  High-speed in-memory reverse-engineering discovery probe for WhatsApp Web's emoji search engine. 100% DOM-free, DFS prefix traversal, and 28-language master exporter.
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
    // Controls how frequently the HUD telemetry (counters & current prefix)
    // is redrawn during the search (in milliseconds):
    //   •   0  = Every single step (maximum live ticker, slightly slower)
    //   •  50  = Smooth live ticker (default – balanced visuals & speed)
    //   • 250  = Maximum speed (CPU/DOM friendly, ~2s for all 28 languages)
    const HUD_UPDATE_INTERVAL_MS = 0;

    if (window.__WhatsEmojiProbeLoaded) {
        console.log("ℹ️ WEP - WA-Emoji-Probe (RAM-Simulation) is already loaded.");
        return;
    }
    window.__WhatsEmojiProbeLoaded = true;

    // Purge outdated persistent storage keys from legacy versions
    try {
        localStorage.removeItem('wa_probe_hits');
        localStorage.removeItem('wa_probe_stack');
        localStorage.removeItem('wa_probe_stats');
    } catch (_) { }

    // =========================================================================
    // ⚡ ZERO-LATENCY MACRO-TASK SCHEDULER (MessageChannel)
    // =========================================================================
    // Bypasses HTML5's 4ms nested setTimeout clamp (~0.1ms resolution)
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
    // Fallback & comprehensive metadata catalogue for WhatsApp locales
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
        Ro: { flag: "🇷🇴 Romanian", name: "Romanian (Română)" },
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

    // Dynamic runtime language registry
    let ALL_LANGUAGES = [];

    window.probeState = {
        isRunning: false,
        stopRequested: false,
        activeLang: 'De',
        hits: {},
        realQueries: 0,
        subChecks: 0,
        deadEnds: 0,
        startTime: null,
        currentPrefix: ""
    };

    // =========================================================================
    // 🧠 WEBPACK MODULE HOOK & IN-MEMORY ENGINE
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

    async function fetchDictionary(langCode) {
        const req = getRequire();
        if (!req) return null;
        try {
            const jsResource = req("JSResource");
            return await jsResource("WAWebLocalesCldrEmojiSuggestion" + langCode).load();
        } catch (e) {
            console.error(`Error loading WAWebLocalesCldrEmojiSuggestion${langCode}:`, e);
            return null;
        }
    }

    // =========================================================================
    // 🌐 DYNAMIC INDEX LOCALE SCANNER & RUNTIME REGISTRY (100% NON-HARDCODED)
    // =========================================================================
    function resolveLocaleLabel(code) {
        const meta = LOCALE_METADATA_CATALOG[code];
        if (meta) return { flag: meta.flag, name: meta.name };
        try {
            const bcp = code.replace(/([a-z])([A-Z])/g, '$1-$2');
            const dn = new Intl.DisplayNames(['en'], { type: 'language' });
            const resolved = dn.of(bcp);
            if (resolved && resolved !== bcp) {
                return { flag: "🌐", name: resolved };
            }
        } catch (_) { }
        return { flag: "🌐", name: "Meta Detected Locale" };
    }

    function detectUILocaleCode() {
        const raw = (document.documentElement.lang || navigator.language || 'en').replace(/[^a-zA-Z]/g, '');
        return raw ? raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase() : 'En';
    }

    function discoverAvailableLanguages() {
        const discovered = new Set(
            [...document.documentElement.innerHTML.matchAll(/WAWebLocalesCldrEmojiSuggestion([A-Za-z0-9_]+)/g)].map(m => m[1])
        );

        const list = Array.from(discovered).map(code => {
            const { flag, name } = resolveLocaleLabel(code);
            return { code, name: `${flag} ${code.toUpperCase()} – ${name}` };
        });

        // Alphabetical sort (En first, then remaining locales alphabetically)
        list.sort((a, b) => {
            if (a.code === 'En') return -1;
            if (b.code === 'En') return 1;
            return a.code.localeCompare(b.code);
        });

        const totalCount = list.length;
        ALL_LANGUAGES = [
            { code: "ALL", name: `🌍 All ${totalCount} Languages (Auto-Crawl & Merge)` },
            ...list
        ];

        return ALL_LANGUAGES;
    }

    // =========================================================================
    // 🌲 PURE DEPTH-FIRST SEARCH (DFS) ENGINE (RAM / IN-MEMORY)
    // =========================================================================
    // Explores valid prefix combinations using dynamic alphabet extraction.
    // Prunes dead branches instantaneously without triggering UI rendering.
    // Standalone Unicode components (hair & skin-tone modifiers without a base emoji)
    const STANDALONE_EMOJI_COMPONENTS = new Set([
        '\u{1F9B0}', '\u{1F9B1}', '\u{1F9B2}', '\u{1F9B3}', // Hair: red, curly, bald, white
        '\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}' // Skin tones
    ]);

    async function runBruteForceDFS(dict, langCode) {
        // 1. Extract pure character alphabet exclusively from the language's start tokens
        const charSet = new Set();
        const wordMap = new Map();

        // Forward-prefix rule: WhatsApp stops at the first whitespace -> index start token only
        for (const [rawPhrase, emos] of Object.entries(dict)) {
            const trimmed = rawPhrase.trim().toLowerCase();
            if (!trimmed) continue;
            const token = trimmed.split(/\s+/)[0];
            if (!token) continue;

            for (let i = 0; i < token.length; i++) {
                charSet.add(token[i]);
            }

            if (!wordMap.has(token)) wordMap.set(token, new Set());
            const s = wordMap.get(token);
            for (let j = 0; j < emos.length; j++) {
                const cleanEmo = emos[j].replace(/[\u{1F3FB}-\u{1F3FF}]/gu, '');
                // Filter out standalone components & strip skin-tone modifiers so neutral base emojis are exported
                if (cleanEmo && !STANDALONE_EMOJI_COMPONENTS.has(cleanEmo)) {
                    s.add(cleanEmo);
                }
            }
        }

        // Deduplicated character array as pure brute-force alphabet
        const alphabet = Array.from(charSet);

        // In-memory prefix Trie for O(1) word-level match lookup
        const prefixIndex = new Map();
        for (const [word, emos] of wordMap.entries()) {
            for (let i = 1; i <= word.length; i++) {
                const sub = word.slice(0, i);
                if (!prefixIndex.has(sub)) prefixIndex.set(sub, new Set());
                const s = prefixIndex.get(sub);
                for (const emo of emos) s.add(emo);
            }
        }

        // 2. Initialize DFS LIFO stack with single characters
        const stack = alphabet.slice();
        const langHits = {};

        window.probeState.hits = langHits;
        window.probeState.realQueries = 0;
        window.probeState.subChecks = 0;
        window.probeState.deadEnds = 0;
        window.probeState.startTime = Date.now();

        let queriesSinceYield = 0;

        while (stack.length > 0 && !window.probeState.stopRequested) {
            const prefix = stack.pop();
            window.probeState.realQueries++;
            window.probeState.currentPrefix = prefix;

            // In-Memory Query Lookup
            const matchingEmojis = prefixIndex.get(prefix);

            if (matchingEmojis && matchingEmojis.size > 0) {
                // Only register as a hit when the prefix itself is a standalone word in the index
                if (wordMap.has(prefix)) {
                    langHits[prefix] = Array.from(matchingEmojis);
                }

                // Brute-force expansion: append every character in the alphabet
                const alphaLen = alphabet.length;
                window.probeState.subChecks += alphaLen;
                for (let i = alphaLen - 1; i >= 0; i--) {
                    const candidate = prefix + alphabet[i];
                    if (prefixIndex.has(candidate)) {
                        stack.push(candidate);
                    }
                }
            } else {
                window.probeState.deadEnds++;
            }

            // High-throughput UI yield via zero-latency MessageChannel (respects HUD_UPDATE_INTERVAL_MS)
            queriesSinceYield++;
            if (queriesSinceYield >= 50) {
                queriesSinceYield = 0;
                updateHUDUI(prefix, stack.length, false);
                await yieldZeroMs();
            }
        }

        updateHUDUI("–", 0, true);
        return langHits;
    }

    // =========================================================================
    // 💾 DEDUPLICATION & TSV DATASET EXPORT
    // =========================================================================

    function cleanAndDeduplicate(hits) {
        // Ancestor inheritance: prune shorter prefix if longer descendant words cover all its emojis
        const terms = Object.keys(hits).sort((a, b) => b.length - a.length);
        const cleanHits = {};
        const coveredByDescendants = new Map();

        for (const term of terms) {
            const termEmojis = hits[term];
            const descendantSet = coveredByDescendants.get(term);

            // 1. Propagate this term's emojis to all shorter prefixes (O(N * L))
            for (let len = 1; len < term.length; len++) {
                const prefix = term.slice(0, len);
                if (hits[prefix]) {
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

            // 2. Filter out emojis already covered by longer derived words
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
        // Inverted, ultra-compact format: Keywords_<CODE> \t Emojis
        const lines = [`Keywords_${langCode.toUpperCase()}\tEmojis`];
        const sortedKeywords = Object.keys(dedupHits).sort();

        for (const kw of sortedKeywords) {
            lines.push(`${kw}\t${dedupHits[kw].join('')}`);
        }

        const today = new Date().toISOString().slice(0, 10);
        const filename = `WEP_WhatsAppEmojiProbe_Hits_${langCode.toUpperCase()}.wep.tsv`;
        downloadBlob(lines.join('\n'), filename);
    }

    function exportMasterMultilingualTSV(allLangsData) {
        const langKeys = Object.keys(allLangsData);
        // O(N) Inverted Index: Map<Emoji, Map<LangKey, Array<Keyword>>>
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

        const today = new Date().toISOString().slice(0, 10);
        const filename = `WEP_WhatsAppEmojiProbe_Master_${langKeys.length}_Languages.wep.tsv`;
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
    async function startProbe() {
        if (window.probeState.isRunning) return;
        window.probeState.isRunning = true;
        window.probeState.stopRequested = false;
        window.probeState.totalStartTime = Date.now();
        updateButtons();

        const selectedLang = document.getElementById('hud-lang-select').value;
        const progressContainer = document.getElementById('hud-progress-container');
        const progressBar = document.getElementById('hud-progress-bar');

        if (selectedLang === 'ALL') {
            const langsToCrawl = ALL_LANGUAGES.filter(l => l.code !== 'ALL');
            const totalLangs = langsToCrawl.length;
            if (progressContainer) progressContainer.style.display = 'block';
            if (progressBar) progressBar.style.width = '0%';
            setStatus(`Starting ${totalLangs}-Language Grand Crawl...`, "#ffd700");
            const masterMap = {};

            for (let i = 0; i < langsToCrawl.length; i++) {
                if (window.probeState.stopRequested) break;
                const item = langsToCrawl[i];
                const pct = Math.round(((i) / totalLangs) * 100);
                if (progressBar) progressBar.style.width = `${pct}%`;
                setStatus(`[${i + 1}/${totalLangs}] ${item.code.toUpperCase()}...`, "#53bdeb");
                const cldrEl = document.getElementById('hud-cldr-lang-val');
                if (cldrEl) cldrEl.textContent = `${item.code.toUpperCase()} (${resolveLocaleLabel(item.code).name})`;

                const dict = await fetchDictionary(item.code);
                if (!dict) continue;

                const rawHits = await runBruteForceDFS(dict, item.code);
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
            const dict = await fetchDictionary(selectedLang);
            if (!dict) {
                setStatus("❌ Dictionary Error!", "#ea4335");
                window.probeState.isRunning = false;
                updateButtons();
                return;
            }

            setStatus(`Exploring ${selectedLang} (DFS)...`, "#53bdeb");
            const rawHits = await runBruteForceDFS(dict, selectedLang);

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
        const now = Date.now();
        if (!force && (now - lastHUDUpdate < HUD_UPDATE_INTERVAL_MS)) return;
        lastHUDUpdate = now;

        const totalElapsedSec = window.probeState.totalStartTime ? (now - window.probeState.totalStartTime) / 1000 : 0;
        const langElapsedSec = window.probeState.startTime ? (now - window.probeState.startTime) / 1000 : 0;
        const elMin = Math.floor(totalElapsedSec / 60);
        const elSec = Math.floor(totalElapsedSec % 60);
        const totalHits = Object.keys(window.probeState.hits).length;
        const speed = (window.probeState.realQueries / (langElapsedSec || 1)).toFixed(1);

        const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setTxt('hud-prefix', currentPrefix || "–");
        setTxt('hud-hits', totalHits.toLocaleString());
        setTxt('hud-queue', queueSize.toLocaleString());
        setTxt('hud-queries', window.probeState.realQueries.toLocaleString());
        setTxt('hud-subchecks', window.probeState.subChecks.toLocaleString());
        setTxt('hud-speed', `${speed} Q/s`);
        setTxt('hud-elapsed', `${elMin}m ${elSec}s`);
        setTxt('hud-deadends', window.probeState.deadEnds.toLocaleString());
        document.title = `🎯 ${totalHits} Hits | '${currentPrefix || '–'}' | WEP`;
    }

    function renderHUD() {
        if (document.getElementById('wa-probe-hud')) return;

        // Perform dynamic module scan to detect all available suggestion dictionaries
        discoverAvailableLanguages();

        const uiCode = detectUILocaleCode();
        const uiMeta = resolveLocaleLabel(uiCode);
        const initTarget = ALL_LANGUAGES[0];
        const initTargetText = initTarget && initTarget.code === 'ALL'
            ? `ALL (${ALL_LANGUAGES.length - 1} CLDR Dictionaries)`
            : `${initTarget.code.toUpperCase()} (${resolveLocaleLabel(initTarget.code).name})`;

        const hud = document.createElement('div');
        hud.id = 'wa-probe-hud';
        hud.style.cssText = "position:fixed;top:15px;right:20px;z-index:99999999;background:rgba(17,27,33,0.95);border:1px solid #00a884;border-radius:12px;padding:12px 16px;color:#e9edef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:13px;box-shadow:none;min-width:320px;pointer-events:auto;";
        hud.innerHTML = `
            <div id="hud-header" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;cursor:grab;user-select:none;touch-action:none;">
                <span style="font-weight:bold;color:#00a884;font-size:14px;">🎯 WEP - WA-Emoji-Probe (Prefix) <span style="font-size:11px;color:#8696a0;font-weight:normal;">v1.0.0</span></span>
                <div style="display:flex;gap:4px;align-items:center;">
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

        // Event Shielding (Prevents WhatsApp Web background key handling)
        hud.addEventListener('click', e => e.stopPropagation());
        hud.addEventListener('mousedown', e => e.stopPropagation());
        hud.addEventListener('pointerdown', e => e.stopPropagation());
        hud.addEventListener('keydown', e => e.stopPropagation());

        // Mouse Wheel scrolling & CLDR transparency sync for target locale dropdown
        const langSelect = document.getElementById('hud-lang-select');
        const updateSelectedCLDRLabel = () => {
            const cldrEl = document.getElementById('hud-cldr-lang-val');
            if (!cldrEl) return;
            const code = langSelect.value;
            if (code === 'ALL') {
                cldrEl.textContent = `ALL (${ALL_LANGUAGES.length - 1} CLDR Dictionaries)`;
            } else {
                cldrEl.textContent = `${code.toUpperCase()} (${resolveLocaleLabel(code).name})`;
            }
        };
        langSelect.addEventListener('change', updateSelectedCLDRLabel);
        langSelect.addEventListener('wheel', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.deltaY > 0) {
                if (langSelect.selectedIndex < langSelect.options.length - 1) {
                    langSelect.selectedIndex++;
                    langSelect.dispatchEvent(new Event('change', { bubbles: true }));
                }
            } else if (e.deltaY < 0) {
                if (langSelect.selectedIndex > 0) {
                    langSelect.selectedIndex--;
                    langSelect.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }
        }, { passive: false });

        document.getElementById('btn-wa-start').onclick = startProbe;
        document.getElementById('btn-wa-stop').onclick = () => { window.probeState.stopRequested = true; };
        document.getElementById('btn-wa-close-hud').onclick = () => { window.probeState.stopRequested = true; hud.remove(); window.__WhatsEmojiProbeLoaded = false; };

        // Minimize / Restore Button (–)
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
    }

    renderHUD();
})();
