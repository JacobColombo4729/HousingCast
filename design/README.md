# Design

Design work for the HousingCast dashboard (decision log D-009, D-010, D-024, D-028). Mockups are throwaway prototypes for deciding how the dashboard looks and behaves; the real dashboard is built in `site/` from a component library, never copied from a mockup.

## Mockups

| File | What it is | Status |
|---|---|---|
| [`mockups/v4/index.html`](mockups/v4/index.html) | Multi-tab site: Home, Research, Explore (v3 plus state packs and a forecast start year), Data (add data, state-pack wizard, data log), Audit (runnable checks), Chat (local AI only), About, and the "Explain this" AI window (A6, D-035 to D-048) | Draft for review |

Open `mockups/v4/index.html` directly in a browser, or serve it with `bash scripts/run.sh`; it needs no internet connection.

### v4: what changed

v4 is a folder, `mockups/v4/`, with `index.html`, `app.css` and one script per part in `js/`. It reuses `mockups/data/` and `mockups/vendor/`, and adds `v4/data/` (built by the same script). Open `v4/index.html` directly; each tab has its own link (`#explore`, `#research/arizona`, `#decisions/D-036` and so on).

**Real (added):** the Research and Data tabs and the state packs are generated from the repository: `config/states/`, `config/preregistration.yaml`, `config/reform_events.yaml` and `data/raw/download_log.tsv`. The preset checks in the Audit tab really run in the browser, as do the format and quality checks on data you add (Data → Add data, and the state wizard). Every downloaded file is re-hashed when the data are built, and the Status panel shows the result. Mesa and Tempe ADU counts come from the ingest rules in `src/` (D-014). Nevada's county permits come from Census BPS.

**Illustrative (added):** the remaining HB 2720 ramp-up in the baseline; hypothesis results (behind a "show example results" switch); sealed predictions; model health; the example data-log entries and releases. Your added checks, data-log entries and pack drafts are kept in this browser only.

**Explore:**
- **National map at the top:** every state colored by its role; click one (or use the state list) to explore it. It collapses to a one-line strip once a state is chosen.
- **Sticky control bar** (D-044): state, forecast start year (* marks back-tests), reform chips, the year with ◀ ▶ steps, and play. The timeline sits above the map; hover a city or county for its numbers.
- **State picker:** Arizona has a full pack; New Mexico is the thin-data pack (D-111). Other states show what is missing.
- **Forecast start year:** 2024 and 2025 are back-tests against actual permits; 2026 is the default; 2027 is shown disabled until 2026 data arrive.
- **Explain buttons** sit beside each headline and each county.

**AI (D-045, D-048): on this computer only.** Start the dashboard with `make run` (or `bash scripts/run.sh`, which runs `python3 scripts/serve_dashboard.py`; the double-click launchers were removed, D-083). It needs Python 3.10 or newer and nothing else. It opens `http://127.0.0.1:8765/design/mockups/v4/index.html` in your browser. The server binds to this computer only, connects out only to download a model you choose in AI setup (D-049), and sends a security policy that lets the page connect only to itself and Ollama on this computer. Opened straight from disk, everything works except AI.
- "✦ Ask AI" opens a sidebar on any tab (shared with the Chat tab). Models: in this browser (AI setup → Download, once; files go to git-ignored `ai_models/`; or `python3 scripts/get_ai_model.py <model>`) or Ollama (AI setup → Download pulls a suggested model; cloud models hidden). No third-party APIs, no web access.
- In the chat, `/check …` drafts a check for your approval; `/data` opens an intake card for a file on this computer (the model never sees it).
- The AI sees only the committed public documents (`v4/data/chat_docs.js`) and the dashboard's public and illustrative figures. Submissions, drafts, checks and chats are kept in memory only.
- Tested through the local server: outside connections are blocked; the real Ollama connection works; `/check`, `/data` and chat tested with a simulated Ollama model. No model was downloaded, so the in-browser model hasn't been run end to end.

**Not built yet:** the Python model reading `config/states/`; gates 3 and 4 for submitted data (they need a model release).


**Rebuilding the v4 data:** `python3 -I design/build_mockup_data.py GEO_DIR`, where GEO_DIR holds us-atlas 3.0.1 `states-10m.json` and `counties-10m.json`. It reads `data/raw/` (from `scripts/get_data.sh`) and `config/reform_events.yaml`, and needs `openpyxl` and `pyyaml`. Output goes to `mockups/data/` and `mockups/v4/data/`. Third-party libraries are in `mockups/vendor/` with their licenses (all ISC).

**Earlier mockups.** Dashboards v1 to v3 (single pages) were removed on 2026-11-18 (D-117); git history keeps them. Plan E's policy, evidence and project views will replace v4 (D-111); until then v4 is what `bash scripts/run.sh` serves.

- Fonts are system fonts so the file works offline.

## Decisions

Design decisions are recorded in [`planning/decision_log.md`](../planning/decision_log.md).
