# Design

Design work for the HousingCast dashboard. Mockups are prototypes for deciding how the dashboard looks and behaves; the current one, v5, is becoming the real policy, evidence and project views (D-111).

## Mockup v5

`mockups/v5/` is a single page with six tabs: **Home**, **Research**, **Simulator**, **Pro Forma**, **Evidence** and **About**. **Research** opens on the results, then the question, the baseline, costs and the notebook findings. Its **Results** section shows the model's own scenario results (D-138): for each state and benchmark scenario, the added units over five years with their range, the public's cost per added unit, the property taxes added back and the developer's dollars per unit; a county map of where the typical ADU or 2-6 unit building pays for itself; and which inputs move each result most. It keeps mockup v4's look and its Explore layout (a state picker, a county and city map with year buttons from 2025 to 2030, reform cards, a chart and sliders), adapted to Plan E (D-111, D-121). v4's timeline and play button were dropped for the year buttons:

- **Simulator** (`#policy`): pick any state on the national map. Arizona (the state with a state pack) shows housing units permitted by county and city in 2025 (Census) and each forecast year to 2030 under current law, the history check ("How well does this baseline forecast?", D-116), and each county's added units under the three reforms, from the model. Other states show what a state pack needs. Below the map, **Propose a state law** has dials that start at the challenge's scenario and reset to it; they recompute the model's formulas in the page (`js/dials.js`), and `tests/test_dials.py` checks they match the model at the challenge's settings (D-139). It keeps v4's layout: reform cards with an "Adjust the reform" drop-down, the chart (extra or total housing units, ranges, package bracket) and "Adjust the assumptions". The in-page reform simulator (policy dials and assumption sliders) was removed on 2026-11-19: it computed results in the page with older assumptions, so its numbers disagreed with the model's.
- **Evidence:** the precedents behind the uptake ranges (Portland, Minneapolis, California, Seattle, Mesa and Tempe), the first-year ramp, why Census counts miss middle housing, and the supply-response studies.
- **Pro Forma** (`#project`): pick a state, a county and a project: **Status quo** (a new house under current law, with the challenge's $50,000 in fees), **Fee reduction** (the same house with fees cut by half, and how the saving becomes added units), **ADU** (a homeowner's, valued by the loan its rent can carry) or **2-6 units** (a small builder's; a second menu picks **2**, **3**, **4-6** or **Combined**, the default). Each shows land, construction, soft costs, value and what is left per unit, from the model (`js/project.js`), and how the county's added units are counted. Addresses: `#project/04/013/mid/all`.

**Real:** boundaries, Census permits, homes and values, reform dates, the baseline with its range and history check, the assumptions and the evidence, all built from `data/raw/`, `config/` and the tested model in `src/`. **From the model:** the reform results on the Research, Simulator and Pro Forma tabs, written by `python3 design/export_scenarios.py`, which runs `src/housing_model/assemble.py` (notebook 12's code) and writes `mockups/v5/data/scenarios.js`; rerun it after the notebook or the model changes.

Open `mockups/v5/index.html` directly in a browser, or start it with `bash scripts/run.sh` (or `make run`), which serves it on this computer only with a security policy that lets the page connect nowhere but the server (`scripts/serve_dashboard.py`). Neither needs an internet connection. Each tab has its own address (`#policy/35`, `#project/04/013`, `#research/baseline`).

**Every other state (rough):** `scripts/build_rough_states.sh` builds each state without a state pack from national data into `mockups/v5/data/rough/` (committed, about 11 MB, so a fresh clone opens every state); the Simulator loads one only when it is picked (D-140).

**Rebuilding the data:** `python3 design/build_dashboard_data.py GEO_DIR`, where GEO_DIR holds us-atlas 3.0.1 `states-10m.json` and `counties-10m.json` (https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/). It reads `data/raw/` (from `scripts/get_data.sh`), `config/` and `src/`, and writes `mockups/v5/data/`: one file per state with a state pack, a site file and the state outlines. Third-party libraries are in `mockups/vendor/` with their licenses (all ISC).

**Code:** `js/core.js` (helpers, tab router, explanations), `js/model.js` (the baseline by county and city; its old reform preview is no longer shown), `js/policy.js` (the Simulator tab, adapted from v4's Explore), `js/views.js` (Evidence), `js/project.js` (Project), `js/results.js` (Research results), `js/pages.js` (Home, Research, About), `js/main.js` (start-up).

## Mockup v4 (reference copy)

`mockups/v4/` is kept as it was on 2026-11-18, before v5 took over its design (D-123): Home, Research, Explore, Data, Audit, Chat and About, on the plan v4 model, with its data in `mockups/data/`. It is a frozen reference: not maintained, not rebuilt, and not what `scripts/run.sh` serves. Open `mockups/v4/index.html` directly in a browser. Everything works except the AI assistant (the Ask AI sidebar and the Chat tab's answers), whose library, model downloader and server routes were removed (D-123); `planning/future_work.md` keeps the idea. The script that built v4's data, `design/build_mockup_data.py`, is in git history (last at commit `b803e9d`).

**Earlier mockups.** v1 to v3 were removed on 2026-11-18 (D-117); git history keeps them.

## Decisions

Design decisions are recorded in [`planning/decision_log.md`](../planning/decision_log.md).
