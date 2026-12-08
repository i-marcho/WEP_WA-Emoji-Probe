# AGENTS.md – Projekt-Essenz & Architektur

## Projekt-Essenz & Endgültige Architektur (Verbindlich)

- **Hintergrund & Kern-Erkenntnis (Ein einziges sauberes Dataset):**
  - WhatsApp Web lädt im echten Betrieb bei jeder nicht-englischen Sprache immer Englisch als Fallback mit. Dadurch entstehen gemischte Treffer und Präfix-Kollisionen (z. B. englisches `explosive` schluckt bei `cleanAndDeduplicate` deutsches `explosiv`).
  - Deshalb gibt es **nur ein einziges offizielles Dataset** – erzeugt durch die **CLDR-Methode** (reine, unverfälschte, isolierte Sprachdaten pro Sprache). Es werden **keine** zwei konkurrierenden Datasets (sauber vs. unsauber) gepflegt.
  - **Konsequenz für Downstream-Projekte wie WEF (WhatsApp Emoji Finder):** Saubere Sprachdaten lassen sich zur Laufzeit jederzeit kombinieren, aber einmal vermischte Daten lassen sich kaum wieder sauber trennen. Wenn ein Emulator wie **WEF** WhatsApps echtes Suchverhalten (inkl. EN-Fallback) nachbilden will, lädt er aus dem einen sauberen Dataset einfach die Zielsprache + Englisch und bildet das Fallback-Verhalten im Simulator ab.
- **CLDR-Methode (`📖 CLDR Direct` – Reine & schnelle Wortmethode):**
  - **Kein `cleanAndDeduplicate`:** Darf nicht auf CLDR-Ergebnisse angewendet werden.
  - **Keine englische Sprache als Fallback:** Jede Sprache wird **isoliert für sich allein** abgefragt (nur `[dictTarget]`, nicht `[dictEn, dictTarget]`), damit eine sortenreine Master-TSV ohne englische Verunreinigungen entsteht (z. B. Deutsch behält rein deutsches `explosiv`).
  - **Ablauf:** Sämtliche Keywords bis zum ersten normalen oder geschützten Leerzeichen (`[\s\u00A0]+`) importieren, in `emojiSearch()` überprüfen und direkt exportieren.
- **Brute-Force-Methode (`🔍 Prefix-Split DFS` – Gegenprobe):**
  - Dient ausschließlich als **Blackbox-Gegenprobe** gegen WhatsApps echte Suchmaschine.
  - Importiert sämtliche Keywords, bildet daraus Präfixe (Wahrheitsbaum / `cldrTrie`) und importiert zusätzlich sämtliche vorkommenden Zeichen.
  - Läuft **immer mit Englisch zusammen** (`[dictEn, dictTarget]`) und mit `cleanAndDeduplicate()`, weil WhatsApps echte Emoji-Suche Englisch immer als Fallback mitführt.
- **Dataset-Publishing & Stabile Release-URLs:**
  - In regelmäßigen Abständen (alle paar Monate) werden alle **29 `CLDR Direct`-Exporte** (alle 28 Einzelsprachen + `Emoji_Master.wep.tsv`) neu erzeugt und in `wep_datasets/` abgelegt.
  - Das GitHub-Push-/Release-Skript veröffentlicht zwei feste Artefakte unter einem **permanent stabilen Release-Tag** (unveränderliche URLs für externe Projekte/Simulatoren wie WEF):
    1. **Komplett-Download (stark komprimiert, z. B. `.tar.gz` / `.gz`):** Enthält sämtliche Dateien aus `wep_datasets/`.
    2. **Direktzugriff (einzeln, unkomprimiert):** `Emoji_Master.wep.tsv` unter exakt derselben, niemals wechselnden URL für direkten `fetch`/`curl`-Zugriff.

