# Design

Design work for the HousingCast dashboard (decision log D-009, D-010, D-024, D-028). Mockups are throwaway prototypes for deciding how the dashboard looks and behaves; the real dashboard is built in `site/` from a component library, never copied from a mockup.

## Mockups

| File | What it is | Status |
|---|---|---|
| [`mockups/dashboard_v1.html`](mockups/dashboard_v1.html) | First dashboard mockup (task V1), premium data-journalism style (D-024) | Superseded by v2; kept for comparison |
| [`mockups/dashboard_v2.html`](mockups/dashboard_v2.html) | One scrolling page: real US map, Arizona county map, three policy cards, permit chart with widening range, continuous sliders (D-030, D-031) | Superseded by v3; kept for comparison |
| [`mockups/dashboard_v3.html`](mockups/dashboard_v3.html) | v2 plus: city circles, three-chapter timeline with state and local reform events, a "this year" panel, and comparing up to three reforms with a rough package bracket (D-032 to D-034) | Superseded by v4; kept for comparison |
| [`mockups/v4/index.html`](mockups/v4/index.html) | Multi-tab site: Home, Research, Explore (v3 plus state packs and a forecast start year), Data (add data, state-pack wizard, data log), Audit (runnable checks), Chat (local AI only), About, and the "Explain this" AI window (A6, D-035 to D-048) | Draft for review |

Open any file directly in a browser; neither needs an internet connection. v1 links to a screen with `#national`, `#arizona`, `#levers`, `#score` or `#trace`.

### v4: what changed

v4 is a folder, `mockups/v4/`, with `index.html`, `app.css` and one script per part in `js/`. It reuses `mockups/data/` and `mockups/vendor/`, and adds `v4/data/` (built by the same script). Open `v4/index.html` directly; each tab has its own link (`#explore`, `#research/arizona`, `#decisions/D-036` and so on).

**Real (added):** the Research and Data tabs and the state packs are generated from the repository: `config/states/`, `config/preregistration.yaml`, `config/reform_events.yaml` and `data/raw/download_log.tsv`. The preset checks in the Audit tab really run in the browser, as do the format and quality checks on data you add (Data → Add data, and the state wizard). Every downloaded file is re-hashed when the data are built, and the Status panel shows the result. Mesa and Tempe ADU counts come from the ingest rules in `src/` (D-014). Nevada's county permits come from Census BPS.

**Illustrative (added):** the remaining HB 2720 ramp-up in the baseline; hypothesis results (behind a "show example results" switch); sealed predictions; model health; the example data-log entries and releases. Your added checks, data-log entries and pack drafts are kept in this browser only.

**Explore:**
- **National map at the top:** every state colored by its role; click one (or use the state list) to explore it. It collapses to a one-line strip once a state is chosen.
- **Sticky control bar** (D-044): state, forecast start year (* marks back-tests), reform chips, the year with ◀ ▶ steps, and play. The timeline sits above the map; hover a city or county for its numbers.
- **State picker:** Arizona has a full pack. Nevada is a stub pack: its real permit history and map, plus a readiness checklist. Other states show their role and what's missing.
- **Forecast start year:** 2024 and 2025 are back-tests against actual permits; 2026 is the default; 2027 is shown disabled until 2026 data arrive.
- **Explain buttons** sit beside each headline and each county.

**AI (D-045, D-048): on this computer only.** Start the dashboard by double-clicking **Start HousingCast.command** (Mac) or **Start HousingCast.bat** (Windows) in the repository folder, or run `python3 scripts/serve_dashboard.py` (D-050). It needs Python 3.8 or newer and nothing else. On a Mac, if the repository was downloaded as a zip, the first launch may need right-click → Open. It opens `http://127.0.0.1:8765/design/mockups/v4/index.html` in your browser. The server binds to this computer only, connects out only to download a model you choose in AI setup (D-049), and sends a security policy that lets the page connect only to itself and Ollama on this computer. Opened straight from disk, everything works except AI.
- "✦ Ask AI" opens a sidebar on any tab (shared with the Chat tab). Models: in this browser (AI setup → Download, once; files go to git-ignored `ai_models/`; or `python3 scripts/get_ai_model.py <model>`) or Ollama (AI setup → Download pulls a suggested model; cloud models hidden). No third-party APIs, no web access.
- In the chat, `/check …` drafts a check for your approval; `/data` opens an intake card for a file on this computer (the model never sees it).
- The AI sees only the committed public documents (`v4/data/chat_docs.js`) and the dashboard's public and illustrative figures. Submissions, drafts, checks and chats are kept in memory only.
- Tested through the local server: outside connections are blocked; the real Ollama connection works; `/check`, `/data` and chat tested with a simulated Ollama model. No model was downloaded, so the in-browser model hasn't been run end to end.

**Not built yet:** the Python model reading `config/states/`; gates 3 and 4 for submitted data (they need a model release).

### dashboard_v3: what changed

**Real (added):** city and town locations (2024 Census Gazetteer) and permits by place and year (Census BPS, 2010-2025; unincorporated areas drawn at the county center); reform dates from `config/reform_events.yaml` (hollow markers are still to verify).

**Illustrative (added):** the package bracket and each city's share of a county's added permits.

**Screens, top to bottom:** national map; Arizona map with city circles over lightly shaded counties (in projection years, cities newly covered by the ADU extension get an orange ring; local reforms pulse when their year arrives) and a "this year" panel; a timeline in three chapters (history, baseline window, your scenario) with state-law and local-reform tracks, playing from 2021 by default or from 2010; county detail; up to three reform cards to compare, with why they aren't added; the comparison chart with an optional package bracket and a one-sentence context; sliders for whichever selected reform is active. The total-permits mode is gone (D-032).

### dashboard_v2: what is real and what is illustrative

**Real:** the state and county boundaries (Census cartographic boundaries via us-atlas); Arizona's permits by county and year, 2010-2025 (Census Building Permits Survey, total units, summed by county); each county's single-family homes and median home value (ACS 2020-2024); city populations and counties (League of Arizona Cities and Towns, 2024 Census estimates); state roles; the baseline method (2021-2025 average, D-030); event dates on the chart.

**Illustrative:** every projection, range and slider effect. The page's script contains a placeholder version of the master equation with made-up response sizes; the real model will supply Monte Carlo draws computed in Python (D-031).

**Screens, top to bottom:** national map (click a state); Arizona county heat map with a continuous year slider, play button, a "jump to 2025" button (the last Census year; projections start in 2026) and three measures (permits per 1,000 homes, the default, which shows real Census data through 2025; added by the reform; total permits), plus a county detail panel; three policy cards (ADU extension, parking reduction, fee cut); the permit chart (change from baseline or total permits, baseline toggle, 50% and 80% ranges, event markers, a sealed-prediction dot); continuous sliders for each policy with evidence badges.

**Rebuilding the v2, v3 and v4 data:** `python3 -I design/build_mockup_data.py GEO_DIR`, where GEO_DIR holds us-atlas 3.0.1 `states-10m.json` and `counties-10m.json`. It reads `data/raw/` (from `scripts/get_data.sh`) and `config/reform_events.yaml`, and needs `openpyxl` and `pyyaml`. Output goes to `mockups/data/` and `mockups/v4/data/`. Third-party libraries are in `mockups/vendor/` with their licenses (all ISC).

### dashboard_v1: what is real and what is illustrative

**Illustrative** (the model has not been run): every estimate of added homes, every range, the county and city effects, and the funnel numbers. They come from simple placeholder parameters in the page's script and are labeled in a banner on every screen.

**Real:**
- Each state's role on the national map (D-018, D-028).
- Arizona city and town names, counties and populations (2024 Census estimates, from the League of Arizona Cities and Towns file downloaded by `scripts/get_data.sh`).
- Which cities HB 2720 covers at each threshold. With 2024 Census estimates, Maricopa (76,654) is above 75,000, so 17 cities are covered; which population count the law uses is open decision O-01.
- The hypotheses and pass marks on the scoreboard (`config/preregistration.yaml` v1.0).
- The file paths and checksums on the trace screen (`data/raw/download_log.tsv`).

### Screens

1. **National map:** a tile map of all states by role; click a state for its role, and Arizona for its predictions.
2. **Arizona:** headline with range, county and city views, what drives the result, and what it can't tell you.
3. **Threshold and funnel:** the coverage-threshold slider, with covered cities and the funnel from homes reached to net new homes.
4. **Scoreboard:** H1-H7 with pass marks, all "not yet run".
5. **Trace this number:** from the headline back to source files and checksums.

### Known shortcuts

- v1: the county map is a schematic grid, and ranges don't recalculate when the slider moves.
- v2: the data is annual, so between whole years the map colors blend linearly; the in-between values are visual only.
- v2: the chart is built once and updated in place; its axis moves only when the data outgrows it (a handful of animated changes across a full slider sweep).
- v2: the coverage-threshold slider changes in small steps as individual cities cross it; that is real, since cities are discrete.
- v2: in total-permits mode the reform's effect is a thin band on top of the baseline; that is why "change from baseline" is the default.
- v3: the package bracket is a pair of bounds, not an estimate; the model doesn't estimate how reforms interact.
- v3: a city's added permits are its share of the county's (single-family homes for the ADU extension, baseline permits for the others).
- Fonts are system fonts so the file works offline.

## Decisions

Design decisions are recorded in [`planning/plan_v4/notes/decision_log.md`](../planning/plan_v4/notes/decision_log.md).
