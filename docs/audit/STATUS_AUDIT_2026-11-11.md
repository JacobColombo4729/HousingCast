# HousingCast status audit, November 11, 2026

Written by Claude Code (an AI coding assistant) from `docs/audit/AUDIT_BRIEF.md`. Read-only: no code, data or configuration was changed, and no model was trained or re-run.

**How to read the labels.** Every claim is marked **(Verified)**, meaning the auditor checked it directly in a file, in git or by running a command, or **(Unverified)**, meaning it is inferred and not checked. File references are `path:line`. Paths starting with `~/dev/HousingCast/` or `~/dev/HousingCastOld/` are in the team's two earlier repositories on the same computer, not in this one (see section 2).

**Context from the developer.** When asking for this audit, the developer said that everything so far is exploratory work and design mockups, and that no causal forest is expected to exist in the current tool yet. The audit bears that out for this repository: the methods the plan describes are mostly **not built yet**. Each one is marked **Not found** or **Not yet built** below. A prototype causal forest does exist, in an earlier repository (section 4.2).

---

## 1. Summary

1. **This repository holds plans, data downloads and a dashboard mockup. It has no forecasting model yet.** Every forecast and range on the dashboard comes from made-up "illustrative" settings in the browser, not from estimates (`design/mockups/v4/js/model.js:2`, `design/mockups/v4/index.html:10`). This includes the "3,050" and "2,500" figures. **(Verified)**
2. **What works:**
   - Scripted, keyless downloads of Census permits and housing data, plus Mesa and Tempe ADU permits (`scripts/get_data.sh`). **(Verified)**
   - A rule-based cleaner for those ADU permits, with 27 of 27 unit tests passing. **(Verified)**
   - A pre-registration file with seven hypotheses and their pass marks (`config/preregistration.yaml`). **(Verified)**
   - A table of 16 reform events used to choose evidence states (`config/reform_events.yaml`). **(Verified)**
   - A working dashboard mockup with an AI chat that runs only on the user's computer. **(Verified)**
3. **The California causal forest exists only in an earlier repository** (`~/dev/HousingCast`, November 3). It used the Python package **econml 0.17.0 (MIT licence), not R's `grf`**. Its out-of-sample result was R² 0.19 on 355 cities. The California permit table it needs is no longer on this computer, so it cannot be re-run as is. **(Verified)**
4. **Biggest risk: the Arizona blind test (H3) is probably no longer blind for Mesa and Tempe.**
   - Their 2025 ADU counts were examined and written down on November 9, two days before the pass marks were committed (`planning/plan_v4/notes/2026-11-09_D17_arizona_adu_permit_data.md:23-40`). **(Verified)**
   - Both cities are in H3's test group (`config/preregistration.yaml:47`). **(Verified)**
   - No predictions file exists yet (`config/preregistration.yaml:106`). **(Verified)**
   - The dashboard already states that both cities "roughly doubled in 2025" (`design/mockups/v4/js/pages.js:115`). **(Verified)**
   - Census total-permit counts for 2025 for all 105 Arizona places are also in the committed dashboard data. **(Verified)**
5. **Rule risks:**
   - The AI-use disclosure (`docs/DISCLOSURES.md`) is still the blank template. **(Verified)**
   - The GitHub repository is **private**, although the challenge requires a public one and project documents assume it is public. **(Verified)**
   - Code scanning is off and there are no automated security checks. **(Verified)**
   - The earlier causal forest environment includes a package licensed partly under MPL-2.0, a banned licence. That is **tqdm**, an indirect dependency. **(Verified)**
6. **Not yet built:**
   - the multi-state ADU data panel for Oregon, Utah, New Hampshire and Washington;
   - the stacked event study, and any causal forest or double machine learning (DML) model in this repository;
   - leave-one-state-out testing and target-adaptive weighting;
   - the similarity check;
   - any cost (pro forma) model;
   - the missing-middle and transit scenarios.

   **(Verified, as absence from the code searched; see section 14)**
7. **Three figures named in the brief do not appear in any file.** These are the 0.49 California–Arizona correlation, the "3,050" and the "2,500". The last two are values the dashboard computes on screen (section 8). **(Verified)**
8. **The work began before October 14.** The oldest repository has eight commits dated October 5–8, 2026, before the brief's October 14 cutoff. They include an Arizona statewide baseline built from Census permits (section 3.4). **(Verified)**

## 2. How this audit was made

| Item | Value |
|---|---|
| Date and time | November 11, 2026, about 9:40 p.m. ET (Verified) |
| Branch | `audit/status-2026-11-11`, created from `main` (Verified) |
| Latest commit | `f555202`, November 11, 2026, 1:00 p.m. ET (Verified) |
| Repository audited | This repository (GitHub `HousingCast2`), plus a read-only look at two earlier repositories on the same computer, `~/dev/HousingCast` (GitHub `HousingCast`) and `~/dev/HousingCastOld` (remote named `innovation_challenge`). The brief asks which package produced the California results and whether work predates October 14; both answers live there (Verified) |

**Commands run and their results:**

| Command | Result |
|---|---|
| `PYTHONPATH=src python3 -m unittest discover -s tests -v` | 27 tests run, 27 passed, in 0.001 seconds (Verified) |
| `python3 scripts/get_ai_model.py --list` | Lists 5 allowed in-browser AI models; 1 of 5 is downloaded (Verified) |
| `git log`, `git ls-files`, `git grep`, `git check-ignore` in all three repositories | Used for history, inventory and searches (Verified) |
| Package metadata read with Python's `importlib.metadata` in `~/dev/HousingCast/.venv` (39 packages) and `~/dev/HousingCastOld/ic` (65 packages) | Licences in section 9 (Verified) |
| `gh repo view` and `gh api` for repository settings | Visibility and security settings in section 10 (Verified) |
| Opened the v4 dashboard in a headless browser (from disk) and read the numbers it displays | Section 8 (Verified) |
| A pattern search for keys, tokens and passwords across tracked files | No matches (Verified) |

**Not run, and why:**
- **`scripts/get_data.sh`, the documented data setup.** It downloads from the internet and would re-fetch Arizona city permit files, which the brief says not to touch. It also changes `data/raw/download_log.tsv`. **(Verified that the script fetches Arizona permits: `scripts/get_data.sh:245-249`)**
- **`design/build_mockup_data.py`, which rebuilds the dashboard's data.** It regenerates outputs and reads Arizona permit files (`design/build_mockup_data.py:263-273`). **(Verified)**
- **The earlier repository's tests** (`~/dev/HousingCast/tests/`, 9 tests). Three of them fit a causal forest (`~/dev/HousingCast/tests/test_analysis_ca_adu.py:58-67`), and the brief says not to train models. **(Verified)**
- **The README's "Command contract".** It is still the template's placeholder (`README.md:23-33`), so there is no documented setup, run or test command to try. **(Verified)**

## 3. Inventory

### 3.1 Repository layout (this repository, 102 tracked files)

| Folder | What is in it | Tracked files |
|---|---|---|
| `config/` | Pre-registration, reform-event table, state-pack template and Arizona and Nevada packs | 5 |
| `data/` | Only `README.md` and `DATA_SOURCES.md` are tracked; downloaded data are git-ignored (`.gitignore:2-5`) | 2 |
| `design/` | Dashboard mockups v1 to v4, the build script and vendored JavaScript libraries | 32 |
| `docs/` | Challenge spec and six submission documents, most still template text | 7 |
| `examples/` | Template example of a command contract | 5 |
| `materials/` | Arizona bill PDFs and a download list; third-party reports are git-ignored | 8 |
| `planning/` | Plans v1 to v4 (LaTeX and PDF), plan v4 addenda A1 to A6, notes, decision log | 26 |
| `scripts/` | Data download, Arizona permit fetch, local dashboard server, AI model download | 4 |
| `src/housing_model/` | One module: the Arizona ADU permit cleaner (`ingest/adu_permits.py`) | 3 |
| `tests/` | `test_adu_permits.py` | 1 |
| Root | Licence, notice, README, security policy, submission checklist, two dashboard launchers, `.gitattributes`, `.gitignore` | 9 |

All counts **(Verified)**. Python code uses only the standard library: no third-party package is imported anywhere (`git grep` of import lines). **(Verified)** There are no notebooks in this repository. **(Verified)**

**Entry points:**
- `Start HousingCast.command` / `.bat` → `scripts/serve_dashboard.py`, which serves `design/mockups/v4/index.html`.
- `scripts/get_data.sh`.
- `python -m housing_model.ingest.adu_permits` (`data/README.md:62`).

**(Verified)**

### 3.2 How to set up and run

- **Data:** `scripts/get_data.sh` (`data/README.md:9-14`). Not run (section 2). **(Verified)**
- **Clean the ADU counts:** `PYTHONPATH=src python3 -m housing_model.ingest.adu_permits data/raw/az_city_permits data/derived` (`data/README.md:62`). Not run, because it reads Arizona permit files. **(Verified)**
- **Tests:** `PYTHONPATH=src python3 -m unittest discover -s tests` (`data/README.md:63`). Ran: 27 of 27 passed. **(Verified)**
- **Dashboard:** double-click a launcher, or `python3 scripts/serve_dashboard.py` (`design/README.md:31`). It needs Python 3.8 or newer and nothing else. **(Verified)**

### 3.3 Tests

27 tests, all in `tests/test_adu_permits.py`. They cover only the Arizona ADU permit rules:
- 21 tests on how single permits are classified;
- 1 on counts adding up;
- 4 on removing duplicates;
- 1 more (27 in total; `grep -c "def test"` returns 27).

**No tests cover the dashboard model, the data downloads or the server.** **(Verified)** The dashboard's Audit tab has its own runnable browser checks (D1–D8, M1–M8, P1–P3). Checks H1–H7 are marked blocked "until the model produces its outputs" (`design/mockups/v4/js/checks.js:6`, `:56`). **(Verified)**

### 3.4 Git facts

| Repository | First commit | Commits | Before Oct 14, 2026, 9:01 a.m. ET? |
|---|---|---|---|
| This one (`HousingCast2`) | `91f0e73`, Nov 6, 2026, 11:25 a.m. ET, by the lead developer's account | 24 | None (Verified) |
| `~/dev/HousingCast` (GitHub `HousingCast`, private) | `ccd79fe`, Oct 16, 2026, 2:59 p.m. ET | 14 | None (Verified) |
| `~/dev/HousingCastOld` (remote `innovation_challenge`) | `fec59ad`, Oct 5, 2026, 9:29 p.m. ET | 8 | **All 8** (Verified) |
| `~/dev/HousingCastOld/vision-demos` (remote `az-housing-vision-demos`) | `d43b9b5`, Oct 7, 2026 | 3 | **All 3** (Verified) |

**Commits before October 14, 2026, 9:01 a.m. ET (11 of the 49 commits across the four repositories):**

| Hash | Date (ET) | Summary |
|---|---|---|
| `fec59ad` | Oct 5, 9:29 p.m. | Add Arizona baseline notebook |
| `d0616c0` | Oct 5, 10:06 p.m. | Add requirements and project kernel |
| `8856b44` | Oct 5, 10:57 p.m. | Add Arizona baseline summary report |
| `55b2eff` | Oct 5, 11:15 p.m. | Full reports completed |
| `4ee1301` | Oct 6, 7:31 a.m. | all the updates |
| `6365b82` | Oct 7, 5:23 p.m. | Reorganize repo into notebooks, reports, outputs and docs |
| `2507bdf` | Oct 7, 5:24 p.m. | Update README for renamed proposal file |
| `9bbdd8d` | Oct 8, 12:18 p.m. | Add planning notes, priority queue, legislation and revised plans |
| `d43b9b5` | Oct 7, 5:03 p.m. | Stage 1: shared foundation and Baseline vision demo (vision-demos) |
| `284624f` | Oct 7, 6:29 p.m. | Stages 2 and 3: Medium and Full vision demos (vision-demos) |
| `b626722` | Oct 8, 11:44 a.m. | Label baseline figures provisional (vision-demos) |

All rows **(Verified)**. Whether this earlier work affects eligibility under the official rules was not checked: the rules PDF is git-ignored and was not opened. **(Unverified)**

**Current state:** branch `audit/status-2026-11-11`; latest commit `f555202` ("Download AI models from inside the dashboard; double-click launchers; record D-049, D-050"). **(Verified)**

## 4. Methods actually built

Status key:
- **Working:** runs and produces output.
- **Partial:** some of it exists.
- **Placeholder:** stands in for the real thing.
- **Not found:** no code in any of the three repositories.

### 4.1 California ADU analysis (357 cities)

- **Plain words:** compares each California city's ADU permits per 1,000 single-family homes in 2018–19 with 2021–25, around the 2020 state ADU laws. It asks which kinds of cities increased most. **(Verified: `~/dev/HousingCast/docs/analysis/ca_adu.md:12-24`)**
- **Where:** `~/dev/HousingCast/src/housing_model/analysis/ca_adu.py`.
  - The event study is `event_study` (`:71`). It is a "dose-response" event study: city and year fixed effects, with traits interacted with years. **(Verified)**
  - Not a classic difference-in-differences: "every city was treated at once", so there is no untreated comparison group (`ca_adu.py:5-6`, `ca_adu.md:47-48`). **(Verified)**
- **Inputs:**
  - California HCD Annual Progress Report Table A2, 2018–2025 (`analysis/__main__.py:16`).
  - ACS 2020–2024 place data (`ca_adu.md:22`).

  **(Verified)**
- **Sample rules:** a city is kept if it is incorporated, matched to ACS, reported every year, and has at least 1,000 single-family detached homes (`ca_adu.py:24`, `:37-45`). ADU rates are capped at the 99th percentile (`ca_adu.py:25`, `:47`). **(Verified)**
- **How many cities were excluded:** not known. The starting number of California jurisdictions is not recorded in the outputs, and the input table is no longer on this computer (section 14). **(Verified that it is not recorded)**
- **Outputs:** `~/dev/HousingCast/outputs/analysis/ca_adu/summary.json`, git-ignored, dated Nov 3. It reports `"cities": 357` and `"forest_cities": 355`, and an average change of +2.78 per 1,000 homes (95% interval 2.04 to 3.51). **(Verified)**
- **Status: Working in the earlier repository, but cannot be re-run now** (input missing). **Not found in this repository.** **(Verified)**

### 4.2 Causal forest and double machine learning (DML)

A causal forest is a machine-learning method that estimates how an effect varies from place to place. Double machine learning is a way of fitting it that first removes the parts of the outcome that ordinary predictors explain.

- **Package: Python `econml` 0.17.0, licence MIT.** The class is `CausalForestDML` (`~/dev/HousingCast/src/housing_model/analysis/ca_adu.py:107-117`; installed version read from package metadata). **It is not R's `grf`. No R code or R packages were found in any of the three repositories.** **(Verified)**
- **Where:**
  - `fit_causal_forest` (`ca_adu.py:126`)
  - `evaluate_out_of_sample` (`:147`)
  - `importance_stability` (`:136`)
- **Inputs:** 10 pre-reform city traits (`ca_adu.py:28-31`). The treatment is "after 2020" versus "before". **(Verified)**
- **Settings:** 2,000 trees; at least 20 cities per leaf; 45% of the data drawn for each tree; 5-fold cross-fitting; "honest" trees (`ca_adu.py:98-117`). **(Verified)**
- **Outputs:** see the out-of-sample table below. The most important traits were owner share, 2018–19 ADU rate, share of homes in large apartment buildings, and rent (`summary.json`). **(Verified)**

  | Model | R² on held-out cities | Mean squared error |
  |---|---|---|
  | Forest | 0.19 | 7.71 |
  | Linear model | 0.10 | 8.56 |
  | No-variable benchmark | −0.02 | 9.66 |

  Scores are on 355 cities, 5 folds grouped by city (`summary.json`). **(Verified)**
- **Status: Working (prototype) in the earlier repository. Not found in this repository**, which the developer says is expected at this stage. **(Verified)**

### 4.3 Gradient-boosted trees and regularized regression alongside it

- **Gradient-boosted trees:** used only inside the forest, to remove the predictable part of the outcome (`GradientBoostingRegressor`, `ca_adu.py:112-113`). They are not fitted as a separate competing model. **(Verified)**
- **Comparator:** a plain linear regression (`LinearRegression`, `ca_adu.py:154`), **not regularized**. The plan and pre-registration call for a regularized linear model (`config/preregistration.yaml:31`). **(Verified)**
- **Status: Partial** (earlier repository). **Not found** here. **(Verified)**

### 4.4 Variable selection

- **What exists:** importance is compared across 5 random seeds (`ca_adu.py:136-144`). The earlier repository's documentation calls the ranks "stable across seeds" (`ca_adu.md:42-43`). **(Verified)**
- **What doesn't:** no rule for dropping variables is coded. All 10 traits were kept. **(Verified)**
- **Planned, not built:** a rule that "each condition selected as core keeps a selection frequency of at least 70% across 100 resamples" (`config/preregistration.yaml:90-92`). No code implements it. **(Verified)**
- **Status: Partial.**

### 4.5 The 0.49 correlation

**Not found.** No file in the three repositories contains "0.49" in this sense, and no code correlates California's permit trend with Arizona's. No scores for Utah, Oregon or Washington were found either. **(Verified as a search result: tracked and untracked text files in all three repositories, excluding data files.)** Where it was computed is unknown (section 14). **(Unverified)**

### 4.6 How comparison states are chosen

- **Rule:** a written decision, not a formula. D-018 lists the roles (`planning/plan_v4/notes/decision_log.md`, D-018):
  - **Training states:** Oregon, Utah, New Hampshire; Connecticut, Vermont and Maine if three or more post-reform years exist; Washington cities; and Arizona's early adopters.
  - **Controls:** Nevada and Idaho.
  - **Forward tests:** Washington and Colorado.
  - **Test state:** California.

  **(Verified)**
- **Where the events are:** each reform event, with citations and a verification status, is in `config/reform_events.yaml` (16 events: `id` lines at `:30-238`). **(Verified)**
- **How the list was made:** by hand, with written reasons. No quantitative similarity rule chooses the states. **(Verified)**
- **Data held for these states:** the training states' own **ADU permit data are not held**. Only Census total permits for their regions are downloaded (`data/README.md:18`). **(Verified)**

### 4.7 Target-adaptive weighting, and AI at runtime

- **Target-adaptive weighting:** **Not found** in code. It is described as a plan (`planning/plan_v4/notes/2026-11-09_adaptive_weighting_and_data_integrity.md`; D-008) and as hypothesis H6. **(Verified)**
- **AI at runtime: yes.** The dashboard has a chat and "Explain" buttons that run a small language model on the user's own computer (in the browser, or through Ollama, a local model runner) (`design/mockups/v4/js/llm.js`, `chat.js`).
  - Decisions D-040 and D-048 say it never produces or changes an estimate. In the code, it receives only public documents and figures already on screen (`llm.js:176-186`). **(Verified)**
  - It can draft a new check, which runs only if the user approves it (`chat.js`, `checkAction`). **(Verified)**

### 4.8 Similarity check (flags Arizona places with no close match)

**Not found** in code. It appears only as a plan and as page text (`design/mockups/v4/js/pages.js:91`). **(Verified)**

### 4.9 Baseline forecast

- **Current dashboard (illustrative):**
  - **Method:** each county's average yearly permits for the five years before the start year, held flat (`design/mockups/v4/js/model.js:42-45`). To that it adds the remaining ramp-up of HB 2720 at an illustrative 0.0006 permits per single-family home per year (`model.js:51-56`). **(Verified)**
  - **Statewide baseline shown:** 59,289 permits a year, which the page rounds to 59,300 (displayed value). **(Verified)**
  - **Years:** Census permits 2010–2025 (`design/mockups/data/az_data.js`, `years`). **(Verified)**
  - **Back-tests:** the "Forecast from" setting can start earlier and show what happened (`design/mockups/v4/js/explore.js:30`, `:189`). No back-test error is computed or reported in code. **(Verified)**
- **October work (earlier repository):** a statewide baseline from Census state permit files, 2016–2025 (`~/dev/HousingCastOld/reports/arizona_baseline_summary.md`).
  - **Method:** last year's level (2025: 51,532), no built-in growth. **(Verified)**
  - **Range:** 10,000 random runs of yearly percentage changes. **(Verified)**
  - **Back-test:** fitted on 2016–2021, tested on 2022–2025, with a 13.6% average miss against 56.6% for continuing past growth (`arizona_baseline_summary.md`, "How we got there"). **(Verified)**
  - **Projection:** about 51,600 a year, 259,000 for 2026–2030 (range 207,000 to 326,000). **(Verified)**
- **Status:**
  - Current baseline: **Placeholder** (the HB 2720 ramp-up part is illustrative).
  - October baseline: **Working**, statewide only, in the earlier repository.

### 4.10 Uncertainty simulation

- **Current dashboard:** 600 random draws with seed 20261216 (`model.js:13`). Each draw scales the effect by:
  - a statewide factor (spread 0.40), a county factor (0.22), a ramp-up factor (0.35) and an elasticity factor (0.35), all on a log scale;
  - a demand factor (0.5 to 1.5);
  - a land-price share shift (±0.06).

  (`model.js:15-18`) **These spreads are not estimated from data.** Results are the 10th, 50th and 90th percentiles (`model.js:84-90`). **(Verified)**
- **Pre-registration:** the same seed (`config/preregistration.yaml:24`). **(Verified)**
- **October notebook:** 10,000 runs (`N_SIMS = 10_000`, `~/dev/HousingCastOld/notebooks/arizona_baseline_report.ipynb`). No fixed seed was found in its code. **(Verified)**
- **Status: Placeholder** (dashboard).

### 4.11 Combined scenarios

**Not added together.** The dashboard explains that the reforms compete for the same lots and builders, so their results can't simply be summed (`design/mockups/v4/js/explore.js:68`). No combined-scenario calculation exists. **(Verified)** **Status: Not found.**

### 4.12 Cost or pro forma code

- **Not found.** There is no cost model or pro forma code, and no construction cost, land value or interest rate data. **(Verified)**
- **What is close:**
  - The dashboard's fee and parking formulas turn a cost saving into extra permits using an elasticity. That is `saving / home price × elasticity` (`model.js:73-75`), which is not a project-level pro forma. **(Verified)**
  - Hypothesis H4 plans a "feasibility index" from rent, home value and construction cost (`config/preregistration.yaml:56`). Construction cost data are not held. **(Verified)**

### 4.13 Scenarios covered

| Challenge scenario | In the dashboard mockup? |
|---|---|
| 1. ADUs | Yes, as "ADU extension": HB 2720 rules extended to cities of 75,000 or fewer (`model.js:22`). Illustrative |
| 2. Missing middle | **Not found** |
| 3. Transit-area density | **Not found** |
| 4. Parking | Yes (`model.js:27`). Illustrative. The "parking builders would provide anyway" figure the challenge asks for is not computed; there is only a slider for the share of projects where the minimum binds (`model.js:28`) |
| 5. Fees cut by 50% of $50,000 | Yes (`model.js:32-35`). Illustrative |

All rows **(Verified)**. That is 3 of 5 scenarios, all with placeholder effects. HB 2721 (middle housing, already law) is not in the baseline: its bill text is still on the to-download list (`materials/TO_DOWNLOAD.md:34`), and the model has no HB 2721 term. **(Verified)**

## 5. Hypotheses and pass marks

The repository has **seven** hypotheses, H1 to H7, not six. The binding text is `config/preregistration.yaml:28-81`; the readable summary is `planning/plan_v4/HYPOTHESES.md:40-48`. Both files have only one commit each, so the pass marks have not been changed since. **(Verified)**

| Hypothesis (file) | Test | Pass mark, and what it is measured against | When set | Ran before set? | Result so far |
|---|---|---|---|---|---|
| **H1** Pre-reform conditions predict the post-reform change (`preregistration.yaml:28-35`) | Held-out places, 5 folds grouped by place | Error (MAE: average absolute gap) at most **95%** of a no-variable benchmark's, i.e. **5% less**. The forest is used only if its error is at least **2% lower** than a regularized linear model's | `2fa293d`, Nov 11, 6:35 a.m. ET | **A related analysis, yes.** The California forest scored R² 0.19 against −0.02 for the benchmark on Nov 3 (`summary.json`). It used California, squared error and no regularized comparator, so it is not the pre-registered test | Not run |
| **H2** Relationships carry to an unseen state (`:37-43`) | Leave one state out | Pooled MAE at most **90%** of the naive benchmark's, and better in at least **two thirds** of held-out states | Same | No | Not run |
| **H3** Predicts early ADU permitting in HB 2720 cities (`:45-52`) | Covered cities without an earlier local ordinance, against uncovered cities, 2025 on | Measured change inside the model's 80% range, with the predicted sign | Same | **Data examined, yes.** Mesa and Tempe 2025 ADU counts were written down on Nov 9 (`8a613b3`). Census 2025 totals for all Arizona places were committed in `az_data.js` on Nov 11 at 8:07 a.m., after the pass mark but before any prediction | Not run; no predictions recorded (`:106`) |
| **H4** Response largest where building pays (`:54-59`) | Top versus bottom third by a feasibility index | Top third responds more, with a 90% bootstrap interval above zero | Same | **A related finding, yes.** On Nov 3 in California, higher home value predicted a larger gain (`ca_adu.md:39-40`) | Not run |
| **H5** Predicts California without training on it (`:61-66`) | Train on other states, predict California cities | Statewide total inside the range, and rank correlation (Spearman) of at least **0.30** | Same | **California data were analyzed on Nov 3**, before California was made a held-out test (D-004, Nov 9) and before this pass mark | Not run |
| **H6** Adaptive weights beat equal weights (`:68-73`) | Nested leave one state out | Pooled MAE at most **95%** of equal weighting's (**5% less**), and not worse in more than half of states | Same | No | Not run |
| **H7** No effect where nothing changed (`:75-81`) | Fake reforms in Nevada and Idaho | 80% range includes zero in both | Same | No | Not run |

The "5% improvement" pass mark belongs to **H1**, against the no-variable benchmark, and also to **H6**, against equal weighting. **(Verified)**

`HYPOTHESES.md:5` says the pass marks were committed "**before any test was run**". This is true of the tests as pre-registered, since none has been run. But related California and Arizona results were seen before then (see the column "Ran before set?" above). **(Verified)**

## 6. Data inventory

This repository does not commit raw data: `data/*` is git-ignored except the two README files (`.gitignore:2-5`). Sizes are of the local files. **(Verified)**

| Dataset | Source | Vintage | Download | Account needed | Licence | Coverage | In the repo | Personal data |
|---|---|---|---|---|---|---|---|---|
| Census Building Permits Survey, place files | US Census Bureau, www2.census.gov (`scripts/get_data.sh:87-94`) | 2010–2025 | Scripted | No | Not stated in repo; US government work (Unverified) | 48 files: 3 regions × 16 years (34 states) | Ignored, 36 MB | No |
| ACS 5-year detailed tables (6 tables) | US Census Bureau (`data/README.md:19`) | 2020–2024 | Scripted | No | Not stated in repo (Unverified) | Places in AZ, CA, MN, OR; AZ counties; towns in CT, ME, NH, VT | Ignored, 2.9 MB | No |
| Census Gazetteer, places | US Census Bureau (`data/README.md:20`) | 2024 | Scripted | No | Not stated | Arizona only, 1 file | Ignored, 92 KB | No |
| League of Arizona Cities and Towns, city and town data | azleague.org (`data/README.md:21`) | 2024 estimates | Scripted | No | **Not stated** (`data/README.md:55`) | One row per Arizona city and town | Ignored, 80 KB | No (Unverified; contents not opened) |
| Mesa ADU-candidate permits | data.mesaaz.gov, dataset `m2kk-w2hz` (`scripts/fetch_az_adu_permits.py:8`) | 2003 onward | Scripted | No | "See Terms of Use", **not yet checked** (`D17 note:48`) | Not counted (contents not opened) | Ignored, 1.2 MB | **Addresses, parcels and names dropped at download**; free-text descriptions may contain names (`data/README.md:22`, `:66`) |
| Tempe ADU-candidate permits | Tempe ArcGIS "building_permits" (`fetch_az_adu_permits.py:9`) | 2019 onward | Scripted | No | **Not checked** (`D17 note:48`) | Not counted | Ignored, 52 KB | As Mesa |
| Derived ADU decisions and counts | Built by `src/housing_model/ingest/adu_permits.py` | As above | Scripted | No | Derived | Not counted | Ignored: decisions 1.2 MB, counts 1.7 KB | Decisions file may contain names in descriptions (`data/README.md:66`) |
| California HCD Annual Progress Report tables | hcd.ca.gov/apr (`data/README.md:23`) | 2018–2025 | **Manual** | No (Unverified) | Not stated in repo | Not present on this computer | **Not present** in any of the three repositories' data folders | No (Unverified) |
| us-atlas boundaries (states, Arizona counties) | us-atlas 3.0.1 on npm (`design/mockups/vendor/README.md`) | Census cartographic files | Copied once | No | ISC (`LICENSE-us-atlas`) | 50 states plus DC; 15 Arizona counties | **Committed**, 115 KB + 6 KB | No |
| Dashboard data (derived) | Built by `design/build_mockup_data.py` from the rows above | 2010–2025 | Scripted | No | Derived | 105 Arizona places, 15 counties; Mesa and Tempe ADU counts 2003–2026 (32 rows) | **Committed**: `az_data.js` 34 KB, `site.js` 24 KB | No |

All rows **(Verified)** unless marked otherwise.

**Flags:**
- **Paid data:** none. **(Verified)**
- **Account needed:** none. **(Verified)**
- **Licence not stated or not checked:** League data, Mesa permits, Tempe permits. The repository already says to publish only derived values until terms are confirmed (`data/README.md:55`). **(Verified)**
- **Derived Mesa and Tempe counts are committed** in `site.js` (32 rows: city, year, count). The cities' terms of use are not yet checked. **(Verified)**
- **Committed files over a few megabytes:** one, `design/mockups/vendor/web-llm-0.2.86.js` (6.5 MB). It is a JavaScript library, not data. Every other tracked file is 280 KB or smaller. **(Verified)**

## 7. Arizona blind-test ledger

The Arizona test (H3) counts only if predictions were recorded before the data were seen. **No file contents were opened for this section**: only names, dates, git history and code. **(Verified)**

### 7.1 Arizona permit data files

| File | Tracked? | First commit or file date | Contents opened by this audit? |
|---|---|---|---|
| `data/raw/az_city_permits/mesa_adu_candidates.csv` | No (ignored) | File date Nov 9, 2026, 3:44 p.m. ET; download logged 20:44 UTC (`data/raw/download_log.tsv:65`) | No |
| `data/raw/az_city_permits/tempe_adu_candidates.csv` | No (ignored) | Same (`download_log.tsv:66`) | No |
| `data/derived/az_adu_permit_decisions.csv` | No (ignored) | File date Nov 9, 3:44 p.m. ET | No |
| `data/derived/az_adu_permits_by_city_year.csv` | No (ignored) | File date Nov 9, 3:44 p.m. ET | No |
| `data/raw/census_bps/we2010a.txt` … `we2025a.txt` (Census total permits, all West-region places including Arizona) | No (ignored) | Downloaded by `get_data.sh`; dates in `download_log.tsv` | No |
| `design/mockups/data/az_data.js` (Census total permits for 105 Arizona places, 2010–2025) | **Yes** | `7550618`, Nov 11, 8:07 a.m. ET | Only its keys, years and place count |
| `design/mockups/v4/data/site.js`, field `adu_counts` (Mesa and Tempe ADU counts, 2003–2026) | **Yes** | `22d0cfa`, Nov 11, 8:59 a.m. ET | Only its keys, cities and year range |
| October baseline (`~/dev/HousingCastOld/outputs/baseline_projection.csv`, `provenance_bps.csv`): Arizona statewide permit totals | Yes (earlier repository) | `d0616c0`, Oct 5, 2026 | Projection rows only (section 4.9) |

All rows **(Verified)**.

### 7.2 Code and notes that read or report these files

| File | What it does | Date |
|---|---|---|
| `scripts/fetch_az_adu_permits.py` | Downloads Mesa and Tempe ADU candidates | `fcb8745`, Nov 9, 3:44 p.m. ET |
| `src/housing_model/ingest/adu_permits.py` | Cleans them into counts | `fcb8745`, Nov 9, 3:44 p.m. ET |
| `planning/plan_v4/notes/2026-11-09_D17_arizona_adu_permit_data.md` | **Records preliminary yearly counts for Mesa (2015–2026) and Tempe (2019–2026)** (`:23-38`), and says "Both cities rise sharply in 2025, the first full year after HB 2720's January 1, 2025 compliance deadline. This is a first look, not a finding" (`:40`). Also records Tucson's "Residential ADU - Casitas" category as 76 permits, almost all from 2025–2026 (`:18`), and 61 ADU-like matches in a Phoenix subset (`:17`) | `8a613b3`, Nov 9, 3:38 p.m. ET |
| `design/build_mockup_data.py` | Reads Census permits for Arizona (`:92-105`, `:127-140`) and the Mesa and Tempe files (`:263-273`) into the committed dashboard data (`:319`) | `aefe241`, Nov 11; ADU part added in `22d0cfa` (8:59 a.m.) |
| `design/mockups/v4/js/pages.js:115` | Displays the Mesa and Tempe chart and states "Both cities roughly doubled in 2025, the first year of HB 2720 compliance" | `22d0cfa`, Nov 11, 8:59 a.m. ET |
| `~/dev/HousingCastOld/notebooks/arizona_baseline_report.ipynb` | Downloads Census **state** files (`st{year}a.txt`) and builds the statewide baseline | `fec59ad`, Oct 5, 2026 |

All rows **(Verified)**.

### 7.3 Arizona cities: has post-law permit data been examined?

| City | In H3's test group? | Post-law (2025+) data examined? |
|---|---|---|
| **Mesa** | Yes: covered, with no earlier local ordinance recorded (Unverified that Mesa had none) | **Yes, ADU counts** (D17 note, `pages.js:115`). **Yes, Census totals** (`az_data.js`). (Verified) |
| **Tempe** | Yes, as Mesa (Unverified) | **Yes**, as Mesa. (Verified) |
| Phoenix | No; early adopter, excluded (`preregistration.yaml:47`) | ADU-like matches in a partial city layer were counted (D17 note `:17`); Census totals in `az_data.js`. (Verified) |
| Tucson | No; excluded | ADU category counted, 76 permits mostly 2025–26 (D17 note `:18`); Census totals in `az_data.js`. (Verified) |
| Queen Creek | No; excluded | Census totals in `az_data.js`. (Verified) |
| Every other Arizona place in Census data (105 places in total) | Covered cities (population above 75,000) are in the test group; uncovered cities are its comparison | **Census 2025 total permits are in the committed dashboard data**, and the dashboard lists the six largest places' 2025 counts (`pages.js:120`). Whether anyone studied covered against uncovered cities is **Unverified** |

The statement that the law "had a pretty significant impact" (from the checkpoint, per the brief) matches the D17 note and the dashboard text. Which data it was based on was not determined. **(Unverified)**

### 7.4 Predictions file

**No predictions file exists.** The slot for H3's Arizona predictions is empty (`config/preregistration.yaml:103-106`, `arizona_hb2720: null`). Every Arizona data date above (October 5 to November 11) therefore precedes any recorded prediction. **(Verified)**

## 8. Dashboard: real versus placeholder numbers

The dashboard is a design mockup (`design/mockups/v4/`). Its banner states:

> "Real: maps, Census permits, homes and values, reform dates, state packs, hypotheses, data checksums, Mesa and Tempe ADU counts, and every check you run. Illustrative: every projection and range, hypothesis results, the example data log, and releases."
>
> (`design/mockups/v4/index.html:10`)

**(Verified)**

### Screens

- **Home:** the question, three reform cards with five-year added permits and ranges, and the baseline.
- **Research:** questions, hypotheses, "What we found for Arizona", evidence states, and method.
- **Explore:** US map, Arizona county and city map, timeline, reform settings.
- **Data:** downloads and checksums, add-data wizard, data log.
- **Audit:** runnable checks.
- **Chat:** local AI.
- **About.**

All from `design/mockups/v4/js/` **(Verified)**.

### Numbers and where they come from

The values were read from the running page. **(Verified)**

| Number on screen | Where it comes from | Status |
|---|---|---|
| **"+3,050"**: ADU extension, added permits 2026–2030 (Home) | Middle of 600 simulated runs, 3,047, rounded to the nearest 50 (`model.js:72`, `:84-90`; `pages.js:11`). Built from an **unsourced** rate of 0.0026 ADUs per covered single-family home per year (`model.js:72`), a feasibility factor based on $350,000 (`model.js:19`), and the illustrative spreads in section 4.10 | **Placeholder** |
| "1,750 to 4,950": ADU range | 10th and 90th percentiles of the same runs (1,766 and 4,959) | **Placeholder** |
| **"+2,500"**: parking reduction, 2026–2030 | Middle of the runs, 2,518 rounded (`model.js:73-75`). Defaults: minimum binds in 30% of projects, $25,000 saved per home, supply elasticity 1.5, full implementation (`model.js:27-31`) | **Placeholder** |
| "1,750 to 3,650": parking range | Percentiles, 1,734 and 3,666 | **Placeholder** |
| "+5,050": fee cut; range "3,450 to 7,450" | Runs: middle 5,041; range 3,452 to 7,463. Fee $50,000, cut 50% (challenge benchmarks); land-price share 40% and elasticity 1.5 (`model.js:32-35`) | **Placeholder** (the inputs $50,000 and 50% are real benchmarks) |
| "59,300": baseline permits a year | Census permits, 2021–2025 Arizona average (`pages.js:102`, `az_data.js`) | **Real** (Census). The added HB 2720 ramp-up term is **Placeholder** (`model.js:51`) |
| Research tab: growth multiple 2015→2025, Maricopa share of 2025 permits, largest places' 2025 permits | Census permits (`pages.js:106-110`, `:120`) | **Real** |
| Research tab: Mesa and Tempe ADU chart | Cleaned counts (`site.js`, `adu_counts`) | **Real**, but see section 7 |
| Research tab: "Both cities roughly doubled in 2025" | Typed into the page, not computed (`pages.js:115`) | **Untraced** to a calculation; matches the D17 note's first look |
| Research tab: cities over 75,000 and newly covered counts | League population data via `site.js` (`az_cities`) | **Real** (Unverified: contents not opened) |
| County and city tables, map shading (Explore) | Same simulation as the Home cards, per county; labelled "Illustrative" (`explore.js:247`) | **Placeholder** |
| Hypothesis scoreboard | Checks H1–H7 marked blocked (`checks.js:56`) | **Placeholder** |
| "27 unit tests" | Counted from `tests/` at build time (`site.js`, `unit_tests`) | **Real** |

**The "3,050" and "2,500" figures are placeholders.** The Home cards do not carry a per-card "Illustrative" tag; only the page banner says so (`pages.js:11`, `index.html:10`). **(Verified)** Every dashboard number could be classified, so the brief's "stop and ask" condition for unclear numbers did not arise.

## 9. Licence audit

### Flagged items first

| Package | Version | Licence | Where | What depends on it |
|---|---|---|---|---|
| **tqdm** | 4.70.1 | **MPL-2.0 AND MIT** | `~/dev/HousingCast/.venv` (earlier repository) | Not imported by project code. Pulled in indirectly, most likely by `shap` or `econml` (Unverified which). Belongs to the causal forest environment (Verified: installed; licence from package metadata) |
| **certifi** | 2026.7.22 | **MPL-2.0** | `~/dev/HousingCastOld/ic` (October notebook environment) | Indirect, through `requests`, used by the notebook's environment (Unverified which package pulls it in) |
| numpy | 2.5.4 | BSD-3-Clause AND 0BSD AND MIT AND Zlib AND **CC0-1.0** | `~/dev/HousingCast/.venv` | Everything numeric. CC0 is banned as a *project* licence; whether a CC0 *component* of a dependency is a problem was not determined (Unverified) |
| League city and town data | — | **Not stated** | `data/raw/league_city_town/` | Population and coverage counts in the dashboard |
| Mesa and Tempe permit data | — | **Terms not checked** | `data/raw/az_city_permits/` | ADU counts in the dashboard (`site.js`) |

No GPL, AGPL, LGPL or EUPL package, and no package with an unknown licence, was found in the two Python environments inspected (39 and 65 packages). **(Verified)** **No R packages exist in any of the three repositories, so `grf` is not used.** **(Verified)**

### This repository

| Component | Version | Licence |
|---|---|---|
| Python | standard library only; no third-party packages (section 3.1) | PSF |
| d3 (vendored) | 7.9.0 | ISC (`design/mockups/vendor/LICENSE-d3`) |
| topojson-client (vendored) | 3.1.0 | ISC |
| us-atlas data | 3.0.1 | ISC |
| @mlc-ai/web-llm (vendored) | 0.2.86 | Apache-2.0 |
| AI models the dashboard can download (not committed) | Qwen3 0.6B / 1.7B / 4B, Phi-4 mini, SmolLM2 1.7B | Apache-2.0 or MIT (`scripts/get_ai_model.py:28-32`) |

All rows **(Verified)** from the licence files in the repository. The web-llm bundle's own dependencies were not listed separately. **(Unverified)**

### Earlier repository (`~/dev/HousingCast`, causal forest)

Direct dependencies (`pyproject.toml`), all permissive:

| Package | Version | Licence |
|---|---|---|
| numpy | 2.5.4 | BSD-3 and others; see flag above |
| pandas | 3.1.0 | BSD-3 |
| statsmodels | 0.15.0 | BSD-3 |
| scikit-learn | 1.9.1 | BSD-3 |
| econml | 0.17.0 | MIT |
| matplotlib | 3.11.2 | PSF-based |

Indirect dependencies include:

| Package | Version | Licence |
|---|---|---|
| shap | 0.54.1 | MIT |
| lightgbm | 4.7.0 | MIT |
| numba | 0.68.1 | BSD |
| llvmlite | 0.50.0 | BSD-2 and Apache-2.0 with LLVM exception |
| scipy | 1.18.1 | BSD |
| sparse | 0.19.3 | BSD |
| joblib | 1.6.0 | BSD-3 |
| tqdm | 4.70.1 | **MPL-2.0 AND MIT (flagged)** |

All **(Verified)**.

## 10. Rule checks

| Rule | Result | Evidence |
|---|---|---|
| Licence file present and allowed | **Pass** | `LICENSE` is Apache-2.0; GitHub reports `Apache-2.0` (Verified) |
| Large data files committed | **Pass** | No raw data tracked (`.gitignore:2-5`). Largest committed data file is 222 KB (`chat_docs.js`); largest file overall is the 6.5 MB JavaScript library (Verified) |
| Likely secrets | **Pass** (search only) | A pattern search for keys, tokens, private keys and passwords across tracked files found no matches. An empty search proves only that these patterns are absent (Verified) |
| AI-use disclosure exists | **Fail** | `docs/DISCLOSURES.md:9-32` is still template placeholder text, though AI coding tools were used (commit messages carry an AI co-author line) and the dashboard includes AI features (Verified) |
| Security features: secret scanning | **Unknown** | GitHub API returns no security settings for this private repository (`security_and_analysis: null`) (Verified) |
| Security features: Dependabot | **Fail / Unknown** | No `.github/` folder, so no Dependabot configuration file; the vulnerability-alerts API returns 404 (Verified). The earlier repository had one (`~/dev/HousingCast/.github/dependabot.yml`) (Verified) |
| Security features: code scanning (CodeQL) | **Fail** | GitHub: "Code scanning is not enabled for this repository" (Verified) |
| Security features: parts list (software bill of materials) | **Fail** | None found in the repository (Verified as a search) |
| Repository visibility | **Fail** against the challenge's open-source requirement | GitHub reports **PRIVATE** (Verified). `docs/REPO_SETUP_GUIDE.md:7-9` says to make it public; project text assumes it is public (`design/mockups/v4/js/pages.js:161`) (Verified) |
| Sponsor's name or logo in the repository | **Present (name only)** | The sponsor's name appears in `planning/plan_v1/Arizona_Housing_Reform_Plan.tex:135`, `planning/plan_v3/plan_v3.tex:144` and the dashboard's About text (`design/mockups/v4/js/pages.js:164`). No logo image files are tracked (Verified). Whether the rules restrict this was not checked (Unverified) |
| Data downloadable by script, free, no account | **Pass, with one exception** | Everything is scripted and keyless (`data/README.md:7-14`), except California HCD tables (manual; H5 only) (Verified) |
| Command contract (setup, run, test) | **Fail** | `README.md:23-33` is still the template (Verified) |

## 11. Undocumented knowledge

Things that live only in code, comments or notes, and not in the plan, decision log or configuration:

| Item | Where | Documented elsewhere? |
|---|---|---|
| ADU effect rate 0.0026 per covered single-family home per year | `design/mockups/v4/js/model.js:72` | **No.** Not found in any document. The California analysis's average change was 2.8 per 1,000 homes (0.0028); whether 0.0026 was meant to derive from it is not recorded (Verified: absence; Unverified: any link) |
| HB 2720 ramp-up rate 0.0006, labelled illustrative | `model.js:51` | **No** (Verified) |
| Feasibility factor: square root of median home value ÷ $350,000, with $300,000 used when value is missing | `model.js:19` | **No** (Verified) |
| Uncertainty spreads (0.40, 0.22, 0.35, 0.35), demand factor 0.5–1.5, land-price shift ±0.06, 600 draws | `model.js:13-18` | **No.** The seed is documented (`preregistration.yaml:24`); the rest is not (Verified) |
| Ramp-up shape: `years / 2.3`, and 1.5 years for parking and fees | `model.js:72-73` | **No** (Verified) |
| Slider defaults: share of ADUs that are new homes 85%; parking minimum binds in 30% of projects; $25,000 parking cost per home; supply elasticity 1.5; 40% of a fee cut absorbed by land prices | `model.js:22-35` | **Partly.** Plan v4 lists these as inputs with "literature range" or "assumed" sources (`planning/plan_v4/plan_v4.tex:700-703`) but gives no default values (Verified) |
| ADU de-duplication window: 540 days at the same property | `src/housing_model/ingest/adu_permits.py:52` | **Partly.** The rule is described (`data/README.md:66`; D-014) but the 540-day figure is not (Verified) |
| "A spot check of 40 counted permits found about 90% to be genuine" | `data/README.md:66` | The spot check itself (which 40, by whom) is not recorded (Verified) |
| Statewide 2025 permits 51,532, about 13% below the five-year average of about 59,300 | `decision_log.md` D-030 (line 264) | Yes, in the decision log (Verified) |
| California sample rules: at least 1,000 single-family homes, reported every year, 99th-percentile cap, 2020 treated as transition | `~/dev/HousingCast/src/housing_model/analysis/ca_adu.py:20-25` | Yes, in that repository's `docs/analysis/ca_adu.md:22-24`. **Not carried into this repository** (Verified) |
| California results: R² 0.19, average +2.8, top features | `~/dev/HousingCast/outputs/.../summary.json`, `ca_adu.md:38-43` | Summarized in `planning/plan_v2/plan_v2.tex:196-206`; the source file `docs/analysis/ca_adu.md` it cites is **not in this repository** (Verified) |
| October baseline method and back-test (13.6% against 56.6%) | `~/dev/HousingCastOld/reports/arizona_baseline_summary.md` | **Not in this repository** (Verified as a search for "56.6") |
| Mesa and Tempe "rise sharply in 2025" | D17 note `:40`; `pages.js:115` | Not in the plan or decision log as a finding (Verified) |
| A teammate's cost (pro forma) proposal, and an adviser's strategy note recommending option C | Mentioned in the brief only | **Not found** in any of the three repositories (Verified as a search) |
| Terner Housing Policy Simulator figures for Tucson | Mentioned in the brief only | **Not found** in any repository; Terner *reports* are listed in `materials/TO_DOWNLOAD.md:15-24` (Verified) |

## 12. Readiness for options A, B and C

Days are working days, with about **24 working days** between November 12 and December 16. **Every effort figure below is an estimate**: rough, by the auditor, not checked with the team. **(Unverified)**

### Option A: stay ADU-led (plan v4 as written)

- **Exists:**
  - Arizona baseline data and Census permits for 34 states; Mesa and Tempe ADU cleaning with tests.
  - Reform-event table; pre-registration.
  - Dashboard mockup with all screens.
  - A prototype California causal forest in the earlier repository (econml, MIT).

  **(Verified)**
- **Missing:**
  - ADU permit data for the training states (Oregon, Utah, New Hampshire, Washington cities; section 4.6).
  - The multi-state stacked event study; Step 2 on multi-state data (with a *regularized* linear comparator); leave-one-state-out testing.
  - Placebo runs for Nevada and Idaho.
  - A recorded Arizona predictions file.
  - Real Monte Carlo draws from estimates.
  - Connecting the dashboard to model outputs; the publication.

  **(Verified as absent)**
- **Effort: estimate 18–25 working days.**

### Option B: full pivot to 30–100-unit projects (cost model)

- **Exists:** ACS median rents and home values for Arizona places and counties (`data/README.md:19`); the $50,000 fee benchmark; Census permit totals. **(Verified)**
- **Missing:**
  - Construction costs, land values, interest rates, local fee schedules and project-level data.
  - A pro forma engine and its calibration.
  - The missing-middle and transit scenarios.

  **(Verified as absent)**
- **Effort: estimate 20–30 working days, plus the risk of finding free, keyless cost data.**

### Option C: ADUs learned from reforms, plus a simple cost layer for fees, parking and middle housing

- **Exists:** as for option A for the ADU part. The dashboard's fee and parking formulas are already a simple saving-to-permits step (`model.js:73-75`), with placeholder inputs. **(Verified)**
- **Missing:**
  - Option A's ADU items, possibly trimmed.
  - Sourced cost inputs and a middle-housing step.
  - The "parking provided anyway" figure the challenge requires.

  **(Verified as absent)**
- **Effort: estimate 17–26 working days.**

### Specific questions

- **Tucson results in Terner's units (homes per year under each scenario):** **not yet.**
  - Effects are computed per county, not per city (`model.js:63-83`). Tucson is a city within Pima County. A city-level baseline exists (`model.js:45`), but city-level effects do not. **(Verified)**
  - Missing middle and transit are not implemented. All effects are placeholders. **(Verified)**
  - Yearly values exist only statewide (`model.js:86`). **(Verified)**

  To match Terner's units the tool would need city-level effects and all four scenarios, with real effect sizes. **(Unverified: Terner's exact output format was not checked; no Terner files are in the repositories)**
- **Public Arizona inputs for a cost layer, in or referenced by the repositories:**
  - **Rents and home values:** ACS B25064 and B25077.
  - **Incomes:** B19013.
  - **Fees:** the challenge's $50,000 benchmark only.
  - **Building costs, land values and interest rates:** none.
  - **City finances:** in the League file (`data/README.md:21`; whether it includes fee revenue is Unverified, contents not opened).
  - **Referenced but not downloaded:** Terner's SB 9 feasibility spreadsheet (`materials/TO_DOWNLOAD.md:32`, California).

  **(Verified)**
- **Terner code or data used:** **No.** Only Terner reports, saved locally as git-ignored PDFs, listed in `materials/TO_DOWNLOAD.md:15-24`. **(Verified)**

## 13. Discrepancies found

Each item shows both values and the gap. None is resolved here.

| # | One source says | Another says | Gap |
|---|---|---|---|
| 1 | California analysis covers **357** cities (`planning/plan_v2/plan_v2.tex:196`; `ca_adu.md:21`) | The causal forest used **355** cities (`summary.json`, `forest_cities`) | 2 cities |
| 2 | The checkpoint mentioned **six** hypotheses (per the brief) | The repository has **seven**, H1–H7 (`preregistration.yaml:28-81`) | 1 hypothesis |
| 3 | California–Arizona permit-trend correlation of **0.49** (per the brief) | No such figure or calculation in any of the three repositories | Not found |
| 4 | Pass marks committed "**before any test was run**" (`HYPOTHESES.md:5`) | Related California results (Nov 3) and Mesa and Tempe 2025 counts (Nov 9) were seen before the pass marks (Nov 11) (section 5) | 2 and 8 days earlier |
| 5 | H3: "Predictions are committed **before** Arizona post-law data are examined" (`preregistration.yaml:47`) | Mesa and Tempe post-law counts were examined on Nov 9; no predictions exist (`:106`) | Data first; predictions not yet made |
| 6 | D17 note: the 2025 rise is "a first look, not a finding" (`D17 note:40`) | The dashboard states it as a fact under a "Real" label (`pages.js:106`, `:115`) | Framing differs |
| 7 | The project assumes the repository is **public** (`pages.js:161`; `REPO_SETUP_GUIDE.md:7-9` requires it) | GitHub reports **private** | — |
| 8 | October baseline: about **51,600** permits a year (2026–2030 middle; starts from 2025) (`~/dev/HousingCastOld/reports/arizona_baseline_summary.md`) | Current baseline: **59,289** a year (2021–2025 average; D-030) | About 7,700 a year |
| 9 | October report: starting from the latest year "was more accurate in 6 of 7 past tests" (same report) | D-030 chose the five-year average because "a single year is noisier" (`decision_log.md:264`) | Opposite choices of starting point |
| 10 | D-031: the learned parts are "computed in Python and shipped as Monte Carlo draws" | Draws are generated in the browser from fixed spreads (`model.js:13-18`); no Python model exists | Design not yet implemented |
| 11 | Pre-registration: H1 compares against a **regularized** linear model (`preregistration.yaml:31`) | The California prototype used plain `LinearRegression` (`ca_adu.py:154`) | Different comparator |
| 12 | `data/README.md:23`: California HCD tables go in `data/raw/ca_hcd_apr/` (manual download) | Not present in any of the three repositories' data folders; the earlier analysis expects `tablea2.csv` there (`analysis/__main__.py:16`) | File missing |

All rows **(Verified)** except the brief's own reports of the checkpoint (items 2 and 3, left column).

## 14. Could not verify

| Item | What would settle it |
|---|---|
| Where the 0.49 correlation was computed, over which years and by what method, and the scores for Utah, Oregon and Washington | The person who computed it points to the notebook, chat or file |
| How many California jurisdictions were excluded, and why, to reach 357 | Re-download the HCD table (manual) and count before filters, or find the original download |
| Whether the California analysis still reproduces | Restore `tablea2.csv` and run the earlier repository's analysis (a model run, so it needs the team's approval) |
| Whether Mesa and Tempe had local ADU ordinances before HB 2720 (which affects H3's test group) | A check of each city's code history; `config/reform_events.yaml` lists none for them |
| What data the "significant impact" statement rests on | Ask the person who said it |
| Whether any covered-against-uncovered comparison of Arizona cities was already made | Ask the team; search personal notebooks and chats outside these repositories |
| Whether work committed October 5–8 is allowed under the official rules | Read the official rules (git-ignored PDF, not opened) or ask the organizers |
| Licence or terms for the League, Mesa and Tempe data | Read each source's terms of use |
| GitHub secret scanning and Dependabot status | Repository settings page (the API returns nothing for this private repository) |
| Visibility of the `innovation_challenge` and `az-housing-vision-demos` repositories | `gh` could not resolve `innovation_challenge` under the developer's account |
| Which package pulls in tqdm and certifi | `pip show` or a dependency tree in each environment |
| Licences of the web-llm bundle's own internal dependencies | Read the package's dependency list from npm |
| Whether teammates hold code, notebooks or results outside these three repositories (for example the cost proposal or the adviser's strategy note) | Ask the team |
| Whether the documented data setup still works from a clean checkout | Run `scripts/get_data.sh` in a fresh copy, once the Arizona-data rule allows it |
| Terner's output format and licence | Read the simulator's documentation and terms |

## 15. Questions for the team

1. **The Arizona test:** Mesa and Tempe's 2025 ADU counts have been seen.
   - Should H3 still count them, or be redefined (for example, other covered cities only, or reported as "not blind")?
   - Who decides, and how is that recorded in the decision log?
2. **Committed Arizona results:** should the dashboard keep showing Mesa and Tempe's 2025 counts and the "roughly doubled" sentence before predictions are recorded?
3. **The pass-mark statement:** should `HYPOTHESES.md` say that related California and Arizona results were seen before the pass marks were set?
4. **Hypothesis count:** six or seven? If six, which one is dropped, and is that a new decision-log entry?
5. **The 0.49 correlation:** should it be reproduced in the repository with its method, or dropped from the story?
6. **Baseline:** the five-year average (current) or the latest year (October back-test)? Both exist; the team needs to pick and record why.
7. **Option A, B or C**, by Friday, November 13.
8. **Repository visibility:** when does it become public, and who confirms that no personal data or unlicensed files are in its history first?
9. **Pre-October 14 work:** does it need to be disclosed or confirmed with the organizers?
10. **Licences:**
    - Accept or replace the MPL-licensed indirect dependency (tqdm) if the earlier causal forest code is brought into this repository.
    - Should the League, Mesa and Tempe terms be confirmed before any derived counts stay public?
11. **The causal forest:** bring the earlier econml prototype into this repository as the starting point, or rebuild?
12. **AI disclosure:** who fills in `docs/DISCLOSURES.md`, and should it cover both coding assistants and the dashboard's local AI?
