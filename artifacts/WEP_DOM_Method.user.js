// ==UserScript==
// @name         WEP Probe DOM
// @namespace    https://linktr.ee/imarcho
// @version      1.0.0-dom-reference
// @description  Autonome WhatsApp Web DOM-Sonde (Ground Truth Referenz). Nutzt echten Live-DOM-Input, MessageChannel Zero-Latency Scheduler, konfigurierbares Yielding, HarfBuzz-Kill und dynamische CLDR-Alphabet-Extraktion.
// @author       🌴 I.Marcho
// @match        https://web.whatsapp.com/*
// @match        http://web.whatsapp.com/*
// @noframes
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    if (window.__WhatsEmojiDOMProbeLoaded) {
        console.log("ℹ️ WEP - WA-Emoji-Probe (DOM) is already loaded.");
        return;
    }
    window.__WhatsEmojiDOMProbeLoaded = true;

    // =========================================================================
    // ⚙️ KONFIGURATION & GLOBALER STATUS
    // =========================================================================
    // Dynamic CLDR Locale Alphabet Integration (100% Non-Hardcoded)
    let DYNAMIC_CHARS = "";
    const MAX_DEPTH = 30;

    // 🎛️ EINSTELLUNG: Yield-Frequenz (Standard: 32 Abfragen).
    // Set to 1 to yield after EVERY single query (100% safe, no skipping).
    // Set to 32 for maximum speed.
    const YIELD_EVERY_N_QUERIES = 1; // <--- HIER: 1 = Jede Abfrage einzeln; 32 = Turbo-Modus

    // ⚡ ZERO-LATENCY MACRO-TASK SCHEDULER
    // Bypasses HTML5 4ms minimum timer clamping for setTimeout:
    // At 0ms or 1ms, MessageChannel fires in ~0.1ms to 0.2ms!
    const channel = new MessageChannel();
    let messageChannelCallbacks = [];
    channel.port1.onmessage = () => {
        const cb = messageChannelCallbacks.shift();
        if (cb) cb();
    };

    const yieldZeroMs = () => new Promise(resolve => {
        messageChannelCallbacks.push(resolve);
        channel.port2.postMessage(null);
    });

    const sleep = (ms) => {
        if (ms <= 1) return yieldZeroMs();
        return new Promise(resolve => setTimeout(resolve, ms));
    };

    const HUD_UPDATE_INTERVAL_MS = 50;

    const LOCALE_METADATA_CATALOG = {
        En: { flag: "🇬🇧", name: "English" },
        De: { flag: "🇩🇪", name: "German (Deutsch)" },
        Es: { flag: "🇪🇸", name: "Spanish (Español)" },
        Fr: { flag: "🇫🇷", name: "French (Français)" },
        It: { flag: "🇮🇹", name: "Italian (Italiano)" },
        Pt: { flag: "🇵🇹", name: "Portuguese (Português)" },
        PtBr: { flag: "🇧🇷", name: "Portuguese (Brazil)" },
        Nl: { flag: "🇳🇱", name: "Dutch (Nederlands)" },
        Pl: { flag: "🇵🇱", name: "Polish (Polski)" },
        Tr: { flag: "🇹🇷", name: "Turkish (Türkçe)" },
        Ru: { flag: "🇷🇺", name: "Russian (Русский)" },
        Uk: { flag: "🇺🇦", name: "Ukrainian (Українська)" },
        Ar: { flag: "🇸🇦", name: "Arabic (العربية)" },
        Hi: { flag: "🇮🇳", name: "Hindi (हिन्दी)" },
        Id: { flag: "🇮🇩", name: "Indonesian (Bahasa Indonesia)" },
        Ms: { flag: "🇲🇾", name: "Malay (Bahasa Melayu)" },
        Th: { flag: "🇹🇭", name: "Thai (ไทย)" },
        Vi: { flag: "🇻🇳", name: "Vietnamese (Tiếng Việt)" },
        Ja: { flag: "🇯🇵", name: "Japanese (日本語)" },
        Ko: { flag: "🇰🇷", name: "Korean (한국어)" },
        ZhCn: { flag: "🇨🇳", name: "Chinese Simplified (简体中文)" },
        ZhTw: { flag: "🇹🇼", name: "Chinese Traditional (繁體中文)" },
        ZhHk: { flag: "🇭🇰", name: "Chinese Hong Kong (繁體中文)" },
        Cs: { flag: "🇨🇿", name: "Czech (Čeština)" },
        Da: { flag: "🇩🇰", name: "Danish (Dansk)" },
        El: { flag: "🇬🇷", name: "Greek (Ελληνικά)" },
        Fi: { flag: "🇫🇮", name: "Finnish (Suomi)" },
        He: { flag: "🇮🇱", name: "Hebrew (עברית)" },
        Hu: { flag: "🇭🇺", name: "Hungarian (Magyar)" },
        Nb: { flag: "🇳🇴", name: "Norwegian (Norsk)" },
        Ro: { flag: "🇷🇴", name: "Romanian (Română)" },
        Sk: { flag: "🇸🇰", name: "Slovak (Slovenčina)" },
        Sv: { flag: "🇸🇪", name: "Swedish (Svenska)" },
        Bn: { flag: "🇧🇩", name: "Bengali (বাংলা)" },
        Ta: { flag: "🇮🇳", name: "Tamil (தமிழ்)" },
        Te: { flag: "🇮🇳", name: "Telugu (తెలుగు)" },
        Mr: { flag: "🇮🇳", name: "Marathi (मराठी)" },
        Gu: { flag: "🇮🇳", name: "Gujarati (ગુજરાતી)" },
        Kn: { flag: "🇮🇳", name: "Kannada (ಕನ್ನಡ)" },
        Ml: { flag: "🇮🇳", name: "Malayalam (മലയാളം)" },
        Pa: { flag: "🇮🇳", name: "Punjabi (ਪੰਜਾਬੀ)" },
        Ur: { flag: "🇵🇰", name: "Urdu (اردو)" },
        Fa: { flag: "🇮🇷", name: "Persian (فارسی)" },
        Bg: { flag: "🇧🇬", name: "Bulgarian (Български)" },
        Hr: { flag: "🇭🇷", name: "Croatian (Hrvatski)" },
        Sr: { flag: "🇷🇸", name: "Serbian (Српски)" },
        Sl: { flag: "🇸🇮", name: "Slovenian (Slovenščina)" },
        Lt: { flag: "🇱🇹", name: "Lithuanian (Lietuvių)" },
        Lv: { flag: "🇱🇻", name: "Latvian (Latviešu)" },
        Et: { flag: "🇪🇪", name: "Estonian (Eesti)" },
        Ca: { flag: "🇪🇸", name: "Catalan (Català)" },
        Af: { flag: "🇿🇦", name: "Afrikaans" },
        Fil: { flag: "🇵🇭", name: "Filipino" },
        Am: { flag: "🇪🇹", name: "Amharic (አማርኛ)" },
        Sw: { flag: "🇰🇪", name: "Swahili (Kiswahili)" }
    };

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

    function detectActiveLanguage() {
        const raw = (document.documentElement.lang || navigator.language || 'en').replace(/[^a-zA-Z]/g, '');
        return raw ? raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase() : 'En';
    }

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

    async function loadDynamicAlphabetFromCLDR() {
        try {
            const req = getRequire();
            if (!req) return null;
            const jsResource = req("JSResource");

            const modules = [...new Set(
                [...document.documentElement.innerHTML.matchAll(/WAWebLocalesCldrEmojiSuggestion([A-Za-z0-9_]+)/g)]
                    .map(m => m[1])
            )];

            const charSet = new Set();
            const loadedNames = [];

            for (const code of modules) {
                const name = "WAWebLocalesCldrEmojiSuggestion" + code;
                const res = jsResource(name);
                const dict = res && typeof res.getModuleIfRequireable === 'function' ? res.getModuleIfRequireable() : null;
                if (!dict) continue;

                loadedNames.push(code);
                for (const rawPhrase of Object.keys(dict)) {
                    const lower = rawPhrase.toLowerCase();
                    for (let i = 0; i < lower.length; i++) {
                        const ch = lower[i];
                        if (!/\s/.test(ch)) {
                            charSet.add(ch);
                        }
                    }
                }
            }

            if (charSet.size === 0) return null;

            const uniqueChars = Array.from(charSet).sort().join('');
            window.probeState.cldrLangs = loadedNames.map(c => `${c.toUpperCase()} (${resolveLocaleLabel(c).name})`).join(' + ') || '–';
            const cldrEl = document.getElementById('hud-cldr-val');
            if (cldrEl) cldrEl.textContent = window.probeState.cldrLangs;
            console.log(`🔤 [WEP DOM] Extracted authentic alphabet from loaded CLDRs (${loadedNames.join(' + ')}):`, uniqueChars.length, "chars");
            return uniqueChars;
        } catch (e) {
            console.error("Error loading CLDR alphabet:", e);
            return null;
        }
    }

    window.probeState = {
        isRunning: false,
        isPaused: false,
        stopRequested: false,
        activeLang: detectActiveLanguage(),
        netDelayMs: 0,
        hits: {},
        stack: [],
        realQueries: 0,
        subChecks: 0,
        exploredBranches: 0,
        deadEnds: 0,
        startTime: null,
        elapsedBefore: 0,
        currentPrefix: ""
    };

    // =========================================================================
    // 🛡️ BROWSER KEEP-ALIVE & ANTI-THROTTLING SHIELD
    // =========================================================================
    let screenWakeLock = null;
    let keepAliveAudioCtx = null;

    async function requestWakeLock() {
        if ('wakeLock' in navigator) {
            try {
                screenWakeLock = await navigator.wakeLock.request('screen');
                const badge = document.getElementById('hud-wakelock-badge');
                if (badge) {
                    badge.textContent = "WakeLock ✓";
                    badge.style.color = "#00a884";
                }
            } catch (e) {
                const badge = document.getElementById('hud-wakelock-badge');
                if (badge) {
                    badge.textContent = "Audio-Bypass";
                    badge.style.color = "#53bdeb";
                }
            }
        }
    }

    function initSilentAudioKeepAlive() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx && !keepAliveAudioCtx) {
                keepAliveAudioCtx = new AudioCtx();
                const osc = keepAliveAudioCtx.createOscillator();
                const gain = keepAliveAudioCtx.createGain();
                gain.gain.value = 0.00001; // Inaudible, prevents 1000ms background throttling
                osc.connect(gain);
                gain.connect(keepAliveAudioCtx.destination);
                osc.start();
            }
        } catch (e) { }
    }

    function activateRenderKiller() {
        if (document.getElementById('wa-probe-render-killer')) return;
        const style = document.createElement('style');
        style.id = 'wa-probe-render-killer';
        style.textContent = `
            #side, #app header, #main [data-testid="conversation-panel-messages"] {
                display: none !important;
            }
            #expressions-panel-container * {
                transition: none !important;
                animation: none !important;
                background-image: none !important;
                box-shadow: none !important;
                text-shadow: none !important;
            }
            #expressions-panel-container span[data-emoji],
            #expressions-panel-container [role="gridcell"],
            #expressions-panel-container img,
            #expressions-panel-container canvas,
            #expressions-panel-container svg {
                visibility: hidden !important;
                content-visibility: hidden !important;
                contain: strict !important;
            }
            #expressions-panel-container input {
                visibility: visible !important;
                font-size: 0 !important;
                color: transparent !important;
                text-shadow: none !important;
            }
        `;
        document.head.appendChild(style);
    }

    function deactivateRenderKiller() {
        const style = document.getElementById('wa-probe-render-killer');
        if (style) style.remove();
    }

    function deactivateShield() {
        try {
            deactivateRenderKiller();
            if (screenWakeLock) {
                screenWakeLock.release().catch(() => { });
                screenWakeLock = null;
            }
            if (keepAliveAudioCtx) {
                keepAliveAudioCtx.close().catch(() => { });
                keepAliveAudioCtx = null;
            }
        } catch (e) { }
    }

    // =========================================================================
    // 🔍 WHATSAPP DOM SELECTORS & ROBUST PANEL OPENER (WITH CACHING)
    // =========================================================================
    let cachedInput = null;
    let cachedResultContainer = null;
    let customEmojiButton = null;

    function getEmojiButton() {
        if (customEmojiButton && customEmojiButton.isConnected) {
            return customEmojiButton;
        }
        // 1. Language-independent search for the smiley icon
        const smileyIcon = document.querySelector('footer span[data-icon="smiley"], footer span[data-icon="expressions"], footer span[data-icon*="smile" i]');
        if (smileyIcon) {
            const btn = smileyIcon.closest('button');
            if (btn) return btn;
        }

        // 2. SVG title or icon attributes
        const svgTitle = Array.from(document.querySelectorAll('footer button title, footer button svg'))
            .find(el => (el.textContent || '').includes('smiley') || (el.getAttribute('data-icon') || '').includes('smiley'));
        if (svgTitle) {
            const btn = svgTitle.closest('button');
            if (btn) return btn;
        }

        // 3. Language-independent footer buttons (explicitly filters out Attach / Plus!)
        const footerBtns = Array.from(document.querySelectorAll('#main footer button, footer button'));
        const emojiBtn = footerBtns.find(b => {
            const label = ((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '')).toLowerCase();
            const isAttach = label.includes('attach') || label.includes('anhängen') || label.includes('plus') || label.includes('clip');
            if (isAttach) return false;
            return label.includes('emoji') || label.includes('sticker') || label.includes('smiley') || label.includes('expression');
        });
        if (emojiBtn) return emojiBtn;

        return document.querySelector('button[data-tab="10"]');
    }

    function getEmojiTabButton() {
        // Exact WhatsApp Web tab: data-testid="expressions-btn-emoji" or aria-label="Emoji-Auswahl"
        const exactBtn = document.querySelector('[data-testid="expressions-btn-emoji"]') ||
            document.querySelector('[role="tab"][aria-label="Emoji-Auswahl"]') ||
            document.querySelector('[role="tab"][aria-label*="Emoji" i]');
        if (exactBtn) return exactBtn;

        const panel = document.querySelector('#expressions-panel-container');
        if (!panel) return null;
        return panel.querySelector('[data-testid="expressions-btn-emoji"]') ||
            panel.querySelector('[role="tab"][aria-label="Emoji-Auswahl"]') ||
            panel.querySelector('[role="tablist"] [role="tab"]:first-child');
    }

    function getSearchInput() {
        const inputs = Array.from(document.querySelectorAll('#expressions-panel-container input, div[role="application"] input'));
        if (inputs.length === 0) {
            return document.querySelector('input[placeholder*="Emoji" i]') || document.querySelector('input[aria-label*="Emoji" i]');
        }
        const emojiInput = inputs.find(i => {
            const ph = (i.placeholder || '').toLowerCase();
            const al = (i.getAttribute('aria-label') || '').toLowerCase();
            return ph.includes('emoji') || al.includes('emoji');
        });
        if (emojiInput) return emojiInput;

        const nonGifInputs = inputs.filter(i => {
            const ph = (i.placeholder || '').toLowerCase();
            const al = (i.getAttribute('aria-label') || '').toLowerCase();
            return !ph.includes('gif') && !ph.includes('sticker');
        });
        return nonGifInputs.length > 0 ? nonGifInputs[0] : inputs[0];
    }

    let cachedResultSpans = null; // Live HTMLCollection gebunden an den isolierten Result-Container

    function getResultContainer() {
        if (cachedResultContainer && cachedResultContainer.isConnected) {
            return cachedResultContainer;
        }
        cachedResultContainer =
            document.querySelector('#expressions-panel-container > span > div > ul > div > div:nth-child(1) > div > div.xqr4tnt > div > div:nth-child(3) > div > div') ||
            document.querySelector('#expressions-panel-container div.xqr4tnt div:nth-child(3)') ||
            document.querySelector('#expressions-panel-container div[role="grid"]');

        if (cachedResultContainer) {
            cachedResultSpans = cachedResultContainer.getElementsByTagName('span');
        } else {
            cachedResultSpans = null;
        }
        return cachedResultContainer;
    }

    async function ensureEmojiTabActive() {
        const currentInput = document.querySelector('#expressions-panel-container input');
        const ph = (currentInput?.placeholder || '').toLowerCase();
        const al = (currentInput?.getAttribute('aria-label') || '').toLowerCase();
        const isWrongTab = ph.includes('gif') || ph.includes('sticker') || al.includes('gif') || al.includes('sticker');

        const tabBtn = getEmojiTabButton();
        const isTabUnselected = tabBtn && (tabBtn.getAttribute('aria-selected') === 'false' || tabBtn.getAttribute('aria-pressed') === 'false');

        if (isWrongTab || isTabUnselected) {
            if (tabBtn) {
                tabBtn.click();
                await sleep(50);
            }
        }
    }

    // 🛡️ RECOVERY ENGINE: Re-opens the emoji search panel & gives the animation a 50ms buffer
    async function ensureInputReady() {
        if (cachedInput && cachedInput.isConnected) {
            return cachedInput;
        }

        cachedResultContainer = null;
        cachedResultSpans = null;
        let panel = document.querySelector('#expressions-panel-container');
        let input = getSearchInput();

        if (!panel || !input || !input.isConnected) {
            const btn = getEmojiButton();
            if (btn) {
                btn.click();
                for (let i = 0; i < 15; i++) {
                    await sleep(50);
                    panel = document.querySelector('#expressions-panel-container');
                    input = getSearchInput();
                    if (panel && input) break;
                }
                // 50ms animation buffer for smooth fade-in
                await sleep(50);
            }
        }

        await ensureEmojiTabActive();
        cachedInput = getSearchInput();
        return cachedInput;
    }

    const EMPTY_ARRAY = Object.freeze([]);
    const STANDALONE_EMOJI_COMPONENTS = new Set([
        '\u{1F9B0}', '\u{1F9B1}', '\u{1F9B2}', '\u{1F9B3}',
        '\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}'
    ]);

    function extractPureEmojis() {
        const resultContainer = getResultContainer();
        if (!resultContainer || !cachedResultSpans || cachedResultSpans.length === 0) return EMPTY_ARRAY;

        // Immediate whitespace indicator (EDGE_CASES.md Anchor #3)
        if (resultContainer.querySelector('div[style*="height: 0px"]')) return EMPTY_ARRAY;

        const spans = cachedResultSpans;
        const len = spans.length;
        const found = new Set();
        for (let i = 0; i < len; i++) {
            const emo = spans[i].getAttribute('data-emoji');
            if (emo) {
                const clean = emo.trim().replace(/[\u{1F3FB}-\u{1F3FF}]/gu, '');
                if (clean && !STANDALONE_EMOJI_COMPONENTS.has(clean)) found.add(clean);
            }
        }
        return found.size === 0 ? EMPTY_ARRAY : Array.from(found);
    }

    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    async function setSearchQuery(query) {
        let input = cachedInput;
        if (!input || !input.isConnected) {
            input = await ensureInputReady();
        }
        if (!input) return;
        nativeSetter.call(input, query);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        if (input.value !== query) {
            input.value = query;
        }
    }

    // =========================================================================
    // 💾 SPEICHERUNG, DEDUPLIZIERUNG & EXPORT (.wep.tsv)
    // =========================================================================
    function deduplicateHits(rawHits) {
        // Sort by length descending (longest words first)
        const terms = Object.keys(rawHits).sort((a, b) => b.length - a.length);
        const cleanHits = {};
        const coveredByDescendants = new Map(); // term -> Set of all emojis from longer extensions

        for (const term of terms) {
            const termEmojis = rawHits[term];
            const descendantSet = coveredByDescendants.get(term);

            // 1. Propagate this term's emojis to all shorter prefixes (O(N * L))
            for (let len = 1; len < term.length; len++) {
                const prefix = term.slice(0, len);
                if (rawHits[prefix]) {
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

            // Discard term if all emojis are already covered by longer words
            if (ownEmojis.length === 0) continue;

            cleanHits[term] = Array.from(new Set(ownEmojis));
        }

        const sorted = {};
        Object.keys(cleanHits).sort().forEach(k => { sorted[k] = cleanHits[k]; });
        return sorted;
    }

    function saveState() {
        try {
            const rawHits = JSON.stringify(window.probeState.hits);
            localStorage.setItem('wa_probe_hits', rawHits);
            localStorage.setItem('wa_probe_stack', JSON.stringify(window.probeState.stack));
            const elapsedTotal = window.probeState.elapsedBefore + (window.probeState.startTime ? (Date.now() - window.probeState.startTime) : 0);
            localStorage.setItem('wa_probe_stats', JSON.stringify({
                realQueries: window.probeState.realQueries,
                exploredBranches: window.probeState.exploredBranches,
                deadEnds: window.probeState.deadEnds,
                elapsedBefore: elapsedTotal,
                activeLang: window.probeState.activeLang
            }));
        } catch (e) {
            console.warn("⚠️ [WEP - WA-Emoji-Probe] localStorage quota exceeded or write error:", e);
        }
    }

    window.resetProbe = function () {
        localStorage.removeItem('wa_probe_hits');
        localStorage.removeItem('wa_probe_stack');
        localStorage.removeItem('wa_probe_stats');
        window.probeState.hits = {};
        window.probeState.stack = [];
        window.probeState.realQueries = 0;
        window.probeState.subChecks = 0;
        window.probeState.exploredBranches = 0;
        window.probeState.deadEnds = 0;
        window.probeState.elapsedBefore = 0;
        window.probeState.currentPrefix = "";
        updateHUDUI("–", 0);
        setStatus("Bereit / Reset", "#ffd700");
    };

    let isDownloading = false;
    window.downloadNow = function () {
        if (isDownloading) return;
        isDownloading = true;

        const rawHits = window.probeState.hits;
        const dedupHits = deduplicateHits(rawHits);
        const totalDedup = Object.keys(dedupHits).length;

        const langCode = window.probeState.activeLang || 'en';
        const tsvLines = [`Keywords_${langCode.toUpperCase()}\tEmojis`];
        for (const [term, emojis] of Object.entries(dedupHits)) {
            tsvLines.push(`${term}\t${emojis.join('')}`);
        }

        const today = new Date().toISOString().slice(0, 10);
        const filename = `WEP_DOM_Hits_${langCode.toUpperCase()}.wep.tsv`;

        const blobTsv = new Blob([tsvLines.join('\n')], { type: 'text/tab-separated-values;charset=utf-8' });
        const aTsv = document.createElement('a');
        const fileUrl = URL.createObjectURL(blobTsv);
        aTsv.href = fileUrl;
        aTsv.download = filename;
        aTsv.click();
        setTimeout(() => URL.revokeObjectURL(fileUrl), 2000);

        playChime('bing');
        setTimeout(() => { isDownloading = false; }, 2000);
        console.log(`📥 File downloaded successfully: ${filename} (${totalDedup.toLocaleString()} words)`);
    };

    function playChime(type = 'bing') {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.onended = () => { ctx.close().catch(() => { }); };

            if (type === 'bing') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(880, ctx.currentTime);
                gain.gain.setValueAtTime(0.18, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
                osc.start();
                osc.stop(ctx.currentTime + 0.3);
            } else if (type === 'finish') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(587.33, ctx.currentTime);
                osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
                gain.gain.setValueAtTime(0.25, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
                osc.start();
                osc.stop(ctx.currentTime + 0.5);
            }
        } catch (e) { }
    }

    // =========================================================================
    // 🌲 DFS ENGINE & ASYMMETRIC ENTROPY BINARY TREE (EXCLUSION PRINCIPLE)
    // =========================================================================
    function splitTokens(tokens) {
        const len = tokens.length;
        // ⚡ HYBRID-ENTROPIE-KASKADE:
        // 1. Root (256): Radikaler asymmetrischer 93.75% Elisions-Split (240 seltene vs 16 Kernzeichen).
        //    1 empty query on the 240 rare chars inherits all 16 core letters for free (passDownFound)!
        // 2. Subtrees (< 256): Strictly logarithmic O(log N) binary-tree halving (16->8:8->4:4->2:2->1:1).
        //    Guaranteed max resolution in just 4 steps instead of 15 linear single steps!
        if (len === 256) {
            return [tokens.slice(0, 240), tokens.slice(240)];
        }
        const splitIdx = Math.max(1, Math.min(len - 1, Math.floor(len / 2)));
        return [tokens.slice(0, splitIdx), tokens.slice(splitIdx)];
    }

    async function findValidChildren(tokens, knownFound = null) {
        if (window.probeState.stopRequested || tokens.length === 0) return EMPTY_ARRAY;

        // Pause wait loop
        while (window.probeState.isPaused && !window.probeState.stopRequested) {
            await sleep(200);
        }

        // Blatt-Knoten (1 einzelnes Token)
        if (tokens.length === 1) {
            const token = tokens[0];
            // ⚡ AUSSCHLUSSPRINZIP: Wenn alle Geschwister leer waren, kennen wir
            // result already inherited from parent batch -> 0 DOM queries needed!
            if (knownFound) {
                window.probeState.hits[token] = knownFound;
                return [token];
            }

            window.probeState.realQueries++;
            await setSearchQuery(token);
            if (YIELD_EVERY_N_QUERIES <= 1 || (window.probeState.realQueries % YIELD_EVERY_N_QUERIES) === 0) {
                await yieldZeroMs();
            } else {
                await Promise.resolve();
            }
            const tokenHits = extractPureEmojis();
            if (tokenHits.length > 0) {
                window.probeState.hits[token] = tokenHits;
                return [token];
            }
            return EMPTY_ARRAY;
        }

        // Execute group query only if not already known by exclusion
        let found = knownFound;
        if (!found) {
            window.probeState.realQueries++;
            await setSearchQuery(tokens.join(' '));
            if (YIELD_EVERY_N_QUERIES <= 1 || (window.probeState.realQueries % YIELD_EVERY_N_QUERIES) === 0) {
                await yieldZeroMs();
            } else {
                await Promise.resolve();
            }
            found = extractPureEmojis();
            if (found.length === 0) return EMPTY_ARRAY;
        }

        // ⚡ Asymmetric 2-way split (Binary Tree):
        // 1 einzige leere Abfrage der linken (seltenen) Hälfte genügt,
        // damit die rechte (häufige) Hälfte kostenlos (passDownFound) übernommen wird!
        const chunks = splitTokens(tokens);

        const validChildren = [];
        for (let i = 0; i < chunks.length; i++) {
            if (window.probeState.stopRequested) break;
            const isLastChunk = (i === chunks.length - 1);

            // ⚡ Wenn alle bisherigen Chunks (hier Chunk 0) leer waren, MUSS der letzte
            // Chunk (hier Chunk 1) die Treffer aus 'found' enthalten -> Gruppen-Query überspringen!
            const passDownFound = (isLastChunk && validChildren.length === 0) ? found : null;

            const subHits = await findValidChildren(chunks[i], passDownFound);
            validChildren.push(...subHits);
        }
        return validChildren;
    }

    async function runEngineLoop() {
        if (window.probeState.isRunning) return;

        // Require an open chat/contact so the emoji panel button exists in the DOM
        if (!getEmojiButton()) {
            window.alert(
                "⚠️ No chat or contact selected!\n\n" +
                "Please open any contact or chat in WhatsApp Web first, then click Start again.\n\n" +
                "(Note: Don't worry — this probe only uses the local emoji search box and will NEVER send any messages or spam the contact.)"
            );
            setStatus("⚠️ Open a chat first", "#ffd700");
            return;
        }

        window.probeState.isRunning = true;
        window.probeState.stopRequested = false;
        window.probeState.isPaused = false;
        window.probeState.startTime = Date.now();

        requestWakeLock();
        initSilentAudioKeepAlive();
        activateRenderKiller();
        setStatus("Exploring...", "#53bdeb");
        updateButtons();

        // 1. Initialize when stack is empty
        if (window.probeState.stack.length === 0) {
            setStatus("Loading CLDR alphabet...", "#ffd700");
            const activeLang = window.probeState.activeLang || 'En';
            const cldrAlphabet = await loadDynamicAlphabetFromCLDR(activeLang);

            if (cldrAlphabet && cldrAlphabet.length > 0) {
                DYNAMIC_CHARS = cldrAlphabet;
            } else {
                console.warn("⚠️ CLDR unreachable, using fallback character set.");
                DYNAMIC_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";
            }

            setStatus("Initializing DOM roots...", "#ffd700");
            const rootTokens = DYNAMIC_CHARS.split('');
            const validRoots = await findValidChildren(rootTokens);
            for (const r of validRoots) {
                window.probeState.stack.push(r);
            }
            window.probeState.stack.reverse();
            saveState();
            updateHUDUI("–", window.probeState.stack.length, true);
        }

        // 2. DFS-Loop
        setStatus("Exploring...", "#53bdeb");
        let hitsSinceBackup = 0;
        let lastSaveTime = Date.now();

        while (window.probeState.stack.length > 0 && !window.probeState.stopRequested) {
            if (window.probeState.isPaused) {
                deactivateRenderKiller();
                while (window.probeState.isPaused && !window.probeState.stopRequested) {
                    await sleep(200);
                }
                if (!window.probeState.stopRequested) {
                    activateRenderKiller();
                }
            }
            if (window.probeState.stopRequested) break;

            const current = window.probeState.stack.pop();
            window.probeState.exploredBranches++;
            window.probeState.currentPrefix = current;

            if (current.length < MAX_DEPTH) {
                const candidateChildren = [];
                for (let i = 0; i < DYNAMIC_CHARS.length; i++) candidateChildren.push(current + DYNAMIC_CHARS[i]);

                const validChildren = await findValidChildren(candidateChildren);
                if (validChildren.length === 0) {
                    window.probeState.deadEnds++;
                } else {
                    hitsSinceBackup += validChildren.length;
                    const nowTime = Date.now();
                    if (hitsSinceBackup >= 2000 || (nowTime - lastSaveTime > 10000 && hitsSinceBackup > 0)) {
                        saveState();
                        lastSaveTime = nowTime;
                        hitsSinceBackup = 0;
                    }
                    for (let i = validChildren.length - 1; i >= 0; i--) {
                        window.probeState.stack.push(validChildren[i]);
                    }
                }
            }
            updateHUDUI(current, window.probeState.stack.length);
        }

        // Beendigung
        saveState();
        window.probeState.isRunning = false;
        deactivateShield();
        updateButtons();

        if (window.probeState.stack.length === 0 && !window.probeState.stopRequested) {
            // Finale Werte fixieren (force=true) und anzeigen
            updateHUDUI("–", 0, true);
            setStatus("🎉 Abgeschlossen!", "#00a884");
            playChime('finish');
            window.downloadNow();
            // Nur localStorage Stack leeren, damit Folgestart frisch ist, aber Werte im HUD sichtbar lassen!
            localStorage.removeItem('wa_probe_stack');
        } else {
            setStatus(window.probeState.isPaused ? "⏸️ Pausiert" : "🛑 Gestoppt", "#ea4335");
        }
    }

    // =========================================================================
    // 🖥️ STANDBY-HUD (DIREKT SICHTBAR, KEIN LAUNCHER-BUTTON)
    // =========================================================================
    function setStatus(text, color = '#53bdeb') {
        const statusEl = document.getElementById('hud-status');
        if (statusEl) {
            statusEl.textContent = text;
            statusEl.style.color = color;
        }
    }

    function updateButtons() {
        const btnStart = document.getElementById('btn-wa-start');
        const btnPause = document.getElementById('btn-wa-pause');
        const btnStop = document.getElementById('btn-wa-stop');

        if (window.probeState.isRunning && !window.probeState.isPaused) {
            if (btnStart) btnStart.style.display = 'none';
            if (btnPause) { btnPause.style.display = 'block'; btnPause.textContent = '⏸️ Pause'; }
            if (btnStop) btnStop.style.display = 'block';
        } else if (window.probeState.isPaused) {
            if (btnStart) { btnStart.style.display = 'block'; btnStart.textContent = '▶️ Resume'; }
            if (btnPause) btnPause.style.display = 'none';
            if (btnStop) btnStop.style.display = 'block';
        } else {
            if (btnStart) { btnStart.style.display = 'block'; btnStart.textContent = '▶️ Start'; }
            if (btnPause) btnPause.style.display = 'none';
            if (btnStop) btnStop.style.display = 'block';
        }
    }

    let lastHUDUpdate = 0;
    function updateHUDUI(currentPrefix, queueSize, force = false) {
        const now = Date.now();
        if (!force && (now - lastHUDUpdate < HUD_UPDATE_INTERVAL_MS)) return;
        lastHUDUpdate = now;

        const elapsedSec = (window.probeState.elapsedBefore + (window.probeState.startTime ? (now - window.probeState.startTime) : 0)) / 1000;
        const elMin = Math.floor(elapsedSec / 60);
        const elSec = Math.floor(elapsedSec % 60);
        const totalHits = Object.keys(window.probeState.hits).length;
        const speed = (window.probeState.realQueries / (elapsedSec || 1)).toFixed(1);

        const prefixEl = document.getElementById('hud-prefix');
        if (prefixEl) prefixEl.textContent = currentPrefix || "–";

        const hitsEl = document.getElementById('hud-hits');
        if (hitsEl) hitsEl.textContent = totalHits.toLocaleString();

        const queueEl = document.getElementById('hud-queue');
        if (queueEl) queueEl.textContent = queueSize.toLocaleString();

        const queriesEl = document.getElementById('hud-queries');
        if (queriesEl) queriesEl.textContent = window.probeState.realQueries.toLocaleString();

        const speedEl = document.getElementById('hud-speed');
        if (speedEl) speedEl.textContent = `${speed} Q/s`;

        const elapsedEl = document.getElementById('hud-elapsed');
        if (elapsedEl) elapsedEl.textContent = `${elMin}m ${elSec}s`;

        const deadendsEl = document.getElementById('hud-deadends');
        if (deadendsEl) deadendsEl.textContent = window.probeState.deadEnds.toLocaleString();

        const opsEl = document.getElementById('hud-ops');
        if (opsEl) opsEl.textContent = (window.probeState.subChecks || window.probeState.realQueries).toLocaleString();

        document.title = `🎯 ${totalHits} Hits | '${currentPrefix || '–'}' | WEP DOM`;
    }

    function renderHUD() {
        if (document.getElementById('wa-probe-hud')) return;

        const uiCode = window.probeState.activeLang || 'En';
        const uiMeta = resolveLocaleLabel(uiCode);

        const hud = document.createElement('div');
        hud.id = 'wa-probe-hud';
        hud.style.cssText = "position:fixed;top:15px;right:20px;z-index:99999999;background:rgba(17,27,33,0.95);border:1px solid #00a884;border-radius:12px;padding:12px 16px;color:#e9edef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:13px;box-shadow:none;min-width:320px;pointer-events:auto;";
        hud.innerHTML = `
            <div id="hud-header" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;cursor:grab;user-select:none;touch-action:none;">
                <span style="font-weight:bold;color:#00a884;font-size:14px;pointer-events:none;">🎯 WEP - WA-Emoji-Probe (DOM) <span style="font-size:11px;color:#8696a0;font-weight:normal;">v1.0.0</span></span>
                <div style="display:flex;align-items:center;gap:6px;">
                    <span id="hud-status" style="font-weight:bold;color:#ffd700;font-size:11px;pointer-events:none;">Ready</span>
                    <button id="btn-wa-pick-btn" title="Target & bind emoji button interactively" style="background:transparent;border:none;color:#53bdeb;cursor:pointer;font-size:14px;line-height:1;padding:0 2px;">🎯</button>
                    <button id="btn-wa-min-hud" title="Minimize" style="background:transparent;border:none;color:#8696a0;cursor:pointer;font-size:16px;line-height:1;padding:0 4px;font-weight:bold;">–</button>
                    <button id="btn-wa-close-hud" title="Close" style="background:transparent;border:none;color:#8696a0;cursor:pointer;font-size:16px;line-height:1;padding:0 2px;font-weight:bold;">✕</button>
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
                    <div>⚙️ Operations: <span id="hud-ops" style="color:#ffd700;font-weight:600;">0</span></div>
                    <div>⚡ Speed: <span id="hud-speed" style="color:#e9edef;font-weight:600;">0 Q/s</span></div>
                    <div>⏱️ Elapsed: <span id="hud-elapsed" style="color:#53bdeb;font-weight:600;">0m 0s</span></div>
                    <div>🛑 Dead Ends: <span id="hud-deadends" style="color:#8696a0;font-weight:600;">0</span></div>
                </div>
                <div style="margin-bottom:10px;background:#182229;border:1px solid #202c33;border-radius:8px;padding:7px 10px;font-size:11px;color:#8696a0;line-height:1.45;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span>🌐 UI: <b id="hud-lang-val" style="color:#00a884;font-weight:bold;">${uiCode.toUpperCase()} (${uiMeta.name})</b></span>
                        <span style="color:#00a884;font-weight:600;"><span id="hud-wakelock-badge">WakeLock</span> + Audio ✓</span>
                    </div>
                    <div>📖 CLDR: <b id="hud-cldr-val" style="color:#53bdeb;font-weight:bold;">${window.probeState.cldrLangs || '–'}</b></div>
                </div>
                <div style="display:flex;gap:5px;border-top:1px solid #202c33;padding-top:8px;">
                    <button id="btn-wa-start" style="flex:1;background:#00a884;border:none;border-radius:6px;padding:7px;color:#ffffff;font-weight:bold;font-size:12px;cursor:pointer;">▶️ Start</button>
                    <button id="btn-wa-pause" style="flex:1;display:none;background:#f39c12;border:none;border-radius:6px;padding:7px;color:#ffffff;font-weight:bold;font-size:12px;cursor:pointer;">⏸️ Pause</button>
                    <button id="btn-wa-download" style="background:#202c33;border:1px solid #3b4a54;border-radius:6px;padding:6px 8px;color:#53bdeb;font-weight:600;font-size:11px;cursor:pointer;" title="Export current hits">📥 Export</button>
                    <button id="btn-wa-stop" style="background:#ea4335;border:none;border-radius:6px;padding:6px 8px;color:#ffffff;font-weight:600;font-size:11px;cursor:pointer;" title="Stop">🛑 Stop</button>
                    <button id="btn-wa-reset" style="background:#202c33;border:1px solid #3b4a54;border-radius:6px;padding:6px 8px;color:#ffd700;font-weight:600;font-size:11px;cursor:pointer;" title="Clear cache & restart">🗑️</button>
                </div>
                <div style="margin-top:8px;text-align:center;font-size:11px;color:#8696a0;">
                    <a href="https://linktr.ee/imarcho" target="_blank" rel="noopener noreferrer" style="color:#00a884;text-decoration:none;font-weight:600;">🌴 I.Marcho</a>
                </div>
            </div>
        `;
        document.body.appendChild(hud);

        loadDynamicAlphabetFromCLDR();

        // 🖱️ DRAGGABLE HUD (Frei verschiebbar innerhalb des WhatsApp-Fensters)
        const header = document.getElementById('hud-header');
        let isDragging = false;
        let startX = 0, startY = 0, initialLeft = 0, initialTop = 0;

        header.addEventListener('pointerdown', (e) => {
            if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;
            isDragging = true;
            header.style.cursor = 'grabbing';
            const rect = hud.getBoundingClientRect();
            hud.style.right = 'auto';
            hud.style.left = `${rect.left}px`;
            hud.style.top = `${rect.top}px`;
            startX = e.clientX;
            startY = e.clientY;
            initialLeft = rect.left;
            initialTop = rect.top;
            header.setPointerCapture(e.pointerId);
        });

        header.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            const newLeft = Math.max(10, Math.min(window.innerWidth - hud.offsetWidth - 10, initialLeft + dx));
            const newTop = Math.max(10, Math.min(window.innerHeight - hud.offsetHeight - 10, initialTop + dy));
            hud.style.left = `${newLeft}px`;
            hud.style.top = `${newTop}px`;
        });

        const stopDrag = (e) => {
            if (isDragging) {
                isDragging = false;
                header.style.cursor = 'grab';
                try { header.releasePointerCapture(e.pointerId); } catch (_) { }
            }
        };
        header.addEventListener('pointerup', stopDrag);
        header.addEventListener('pointercancel', stopDrag);

        // Klick-Schild (Klicks im HUD dringen nicht zu WhatsApp durch)
        ['mousedown', 'mouseup', 'click', 'pointerdown'].forEach(evt => {
            hud.addEventListener(evt, e => e.stopPropagation());
        });

        // 🎯 INTERAKTIVER ELEMENT-PICKER (Anvisieren & Adaptieren des echten Emoji-Buttons)
        let isPicking = false;
        let lastHovered = null;
        function startPicker() {
            if (isPicking) return;
            isPicking = true;
            setStatus("🎯 Klicke den Emoji-Button...", "#00a884");

            const onPointerOver = (e) => {
                if (hud.contains(e.target)) return;
                if (lastHovered) lastHovered.style.outline = '';
                lastHovered = e.target.closest('button') || e.target;
                if (lastHovered) lastHovered.style.outline = '2px solid #00a884';
            };

            const onClickCapture = (e) => {
                if (hud.contains(e.target)) return;
                e.preventDefault();
                e.stopPropagation();

                const targetBtn = e.target.closest('button') || e.target;
                if (lastHovered) lastHovered.style.outline = '';
                isPicking = false;
                window.removeEventListener('pointerover', onPointerOver, true);
                window.removeEventListener('click', onClickCapture, true);

                if (targetBtn) {
                    customEmojiButton = targetBtn;
                    setStatus("✓ Button gespeichert!", "#00a884");
                    playChime('bing');
                    targetBtn.click();
                } else {
                    setStatus("Bereit (Standby)", "#ffd700");
                }
            };

            window.addEventListener('pointerover', onPointerOver, true);
            window.addEventListener('click', onClickCapture, true);
        }

        document.getElementById('btn-wa-pick-btn').onclick = startPicker;

        // Event-Bindings
        document.getElementById('btn-wa-start').onclick = () => {
            if (window.probeState.isPaused) {
                window.probeState.isPaused = false;
                window.probeState.startTime = Date.now();
                activateRenderKiller();
                setStatus("Exploring...", "#53bdeb");
                updateButtons();
            } else {
                runEngineLoop();
            }
        };

        document.getElementById('btn-wa-pause').onclick = () => {
            window.probeState.isPaused = true;
            if (window.probeState.startTime) {
                window.probeState.elapsedBefore += (Date.now() - window.probeState.startTime);
                window.probeState.startTime = null;
            }
            deactivateRenderKiller();
            setStatus("⏸️ Paused", "#ffd700");
            saveState();
            updateButtons();
        };

        document.getElementById('btn-wa-stop').onclick = () => {
            window.probeState.stopRequested = true;
            window.probeState.isPaused = false;
            deactivateRenderKiller();
            saveState();
            setStatus("🛑 Stopped", "#ea4335");
            updateButtons();
        };

        document.getElementById('btn-wa-download').onclick = () => {
            window.downloadNow();
        };

        document.getElementById('btn-wa-reset').onclick = () => {
            if (window.confirm("⚠️ Reset saved progress and restart from scratch?")) {
                window.resetProbe();
            }
        };

        document.getElementById('btn-wa-close-hud').onclick = () => {
            window.probeState.stopRequested = true;
            saveState();
            deactivateShield();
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

        window.addEventListener('beforeunload', () => {
            if (window.probeState.isRunning) {
                saveState();
            }
        });

        // Kein automatisches Laden aus localStorage – immer sauber bei 0 starten
        localStorage.removeItem('wa_probe_hits');
        localStorage.removeItem('wa_probe_stack');
        localStorage.removeItem('wa_probe_stats');
    }

    // Direktes Injizieren des HUD beim Laden
    function tryInit() {
        if (document.body || document.documentElement) {
            renderHUD();
            return true;
        }
        return false;
    }

    if (!tryInit()) {
        const obs = new MutationObserver(() => {
            if (tryInit()) obs.disconnect();
        });
        obs.observe(document.documentElement, { childList: true, subtree: true });
    }
})();
