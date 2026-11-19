# Design

Design work for the HousingCast dashboard. Mockups are prototypes for deciding how the dashboard looks and behaves; the current one, v5, is becoming the real policy, evidence and project views (D-111, PRIORITY_QUEUE item 4).

## Mockup v5

`mockups/v5/` is a single page with six tabs: **Home**, **Research**, **Policy**, **Evidence**, **Project** and **About**. **Research** opens on the results, then the question, the baseline, costs and the notebook findings. Its **Results** section shows the model's own scenario results (D-138): for each state and benchmark scenario, the extra homes over five years with their range, the public's cost per extra home, the property taxes added back and the developer's dollars per home; a county map of where the typical ADU or 2-6 home building pays for itself; and which inputs move each result most. It keeps mockup v4's look and its Explore layout (a state picker, a county and city map with year buttons from 2025 to 2030, reform cards, a chart and sliders), adapted to Plan E (D-111, D-121). v4's timeline and play button were dropped for the year buttons:

- **Policy:** pick a state (Arizona or New Mexico; other states show what a state pack needs), then one or more of four statewide reforms: ADUs (SCN-1), middle housing, 2 to 6 homes per lot (SCN-2), parking minimums (SCN-4) and a fee cut (SCN-5). Just under the reform cards, each reform has **policy dials** ("Set the proposed law", starting at the challenge's scenario) and an **"Our estimates" drop-down** with the uncertain numbers from `config/parameters.yaml` (D-119), such as uptake and the first-year ramp, with their tested ranges. The right-hand column keeps **v4's "Adjust the assumptions" sliders** exactly (rules, how fully cities and HOAs let it work, share that are new homes, years to full effect, how often parking binds, cost per space, supply elasticity, fee pass-through). The chart shows added homes or total homes; with several reforms, a package bracket rather than a sum (D-032). "How well does this baseline forecast?" shows the history check (D-116). "Explain" opens a plain-language note on where a number comes from.
- **Evidence:** the precedents behind the uptake ranges (Portland, Minneapolis, California, Seattle, Mesa and Tempe), the first-year ramp, why Census counts miss middle housing, and the supply-response studies.
- **Project:** the typical new single-family home in each county, line by line, from the pro forma, and what each policy saves on it. Read-only.

**Real:** boundaries, Census permits, homes and values, reform dates, the baseline with its range and history check, the typical homes, the assumptions and the evidence, all built from `data/raw/`, `config/` and the tested model in `src/`. **From the model:** the Research tab's results, written by `python3 design/export_scenarios.py`, which runs `notebooks/12_scenarios.ipynb` and writes `mockups/v5/data/scenarios.js`; rerun it after the notebook or the model changes. **Illustrative:** the Policy tab's in-page simulator (`v5/js/model.js`), a preview kept until it is rebuilt on the model.

Open `mockups/v5/index.html` directly in a browser, or start it with `bash scripts/run.sh` (or `make run`), which serves it on this computer only with a security policy that lets the page connect nowhere but the server (`scripts/serve_dashboard.py`). Neither needs an internet connection. Each tab has its own address (`#policy/35`, `#project/04/013`, `#research/baseline`).

**Rebuilding the data:** `python3 design/build_dashboard_data.py GEO_DIR`, where GEO_DIR holds us-atlas 3.0.1 `states-10m.json` and `counties-10m.json` (https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/). It reads `data/raw/` (from `scripts/get_data.sh`), `config/` and `src/`, and writes `mockups/v5/data/`: one file per state with a state pack, a site file and the state outlines. Third-party libraries are in `mockups/vendor/` with their licenses (all ISC).

**Code:** `js/core.js` (helpers, tab router, explanations), `js/model.js` (the scenario preview), `js/policy.js` (the Policy tab, adapted from v4's Explore), `js/views.js` (Evidence and Project), `js/pages.js` (Home, Research, About), `js/main.js` (start-up).

## Mockup v4 (reference copy)

`mockups/v4/` is kept as it was on 2026-11-18, before v5 took over its design (D-123): Home, Research, Explore, Data, Audit, Chat and About, on the plan v4 model, with its data in `mockups/data/`. It is a frozen reference: not maintained, not rebuilt, and not what `scripts/run.sh` serves. Open `mockups/v4/index.html` directly in a browser. Everything works except the AI assistant (the Ask AI sidebar and the Chat tab's answers), whose library, model downloader and server routes were removed (D-123); `planning/future_work.md` keeps the idea. The script that built v4's data, `design/build_mockup_data.py`, is in git history (last at commit `b803e9d`).

**Earlier mockups.** v1 to v3 were removed on 2026-11-18 (D-117); git history keeps them.

## Decisions

Design decisions are recorded in [`planning/decision_log.md`](../planning/decision_log.md).
