# HousingCast status audit, 2026-11-22

Written to the brief in `docs/audit/AUDIT_BRIEF.md`. The brief names `STATUS_AUDIT_2026-11-11.md`; that file is
locked (`config/locked_files.yaml`, D-070), so Jacob chose this file name. Jacob also chose to keep all 15
sections, to report methods the brief names that no longer exist as **Not found** with where they went (as the
November 20 audit did), and to audit today's methods in their place.

Every claim is marked **(Verified)**, meaning this audit checked it, or **(Unverified)**, meaning it is inferred.
Line numbers refer to commit `590ec9d` plus the one uncommitted file named in section 2.

---

## 1. Summary

1. The model runs for every state and in full for Arizona. It forecasts current law from Census county permits,
   then prices three reforms: ADUs, 2-6 home buildings and a 50% fee cut. (Verified)
2. The 305 unit tests pass, with 28 skipped. The full `scripts/test.sh` did not finish inside this tool's time
   limit, so whether every notebook still runs cleanly is not confirmed here. (Verified)
3. **Nothing has yet been tested on data the model was not built from.** The only pre-registered check,
   ADU-CHECK, still has no test, no pass mark, no cities and no date (`config/preregistration.yaml:26-32`;
   `docs/guide/CORE_QUESTION.md:35-37`). (Verified)
4. The Arizona blind test is still possible. Only Mesa and Tempe permit files are on disk, and both were used to
   build the model. No Phoenix, Tucson or Queen Creek permit file exists. (Verified)
5. The machine-learning methods the brief asks about (California event study, causal forest, double machine
   learning, boosted trees, the 0.49 correlation, comparison states) are not in the code. R's `grf` and its GPL-3
   licence are not used. (Verified)
6. Every dashboard number checked traces to code, data or a cited notebook or source. Some are typed into page
   text rather than read from data, so they will not update if the model changes (section 8). (Verified)
7. No banned licence is in the project's own dependency tree. The parts list (`SBOM.json`) is out of date. (Verified)
8. The biggest risks are: no out-of-sample test yet; a disclosure that says the tests run before every commit when
   at least 12 commits say they did not; the reference PDFs behind the new fee sources are not in git; and county
   permit years stated three different ways. (Verified)

---

## 2. How this audit was made

- **Date:** 2026-11-22. **Branch:** `main`. **Latest commit:** `590ec9d`, 2026-11-22 16:29 UTC, "Home tab: the
  full results view before 'How it works'". 229 commits. (Verified)
- **Uncommitted change present before this audit:** `planning/priority_queue.md` (29 lines added, 6 removed:
  the queue edit from earlier today). This audit did not touch it. (Verified)
- **Read-only.** No code, data or config was changed. The only file written is this one. No model was rerun.
  No Arizona permit file was opened. The `private/` folder was not read. (Verified)

| Command | Result |
|---|---|
| `bash scripts/setup.sh` | **Not run.** It runs `python3 -m venv --clear .venv` (`scripts/setup.sh`), which would wipe Jacob's working macOS environment in the shared folder. (Verified) |
| `PYTHON=python3 sh scripts/test.sh` | Timed out at 175 s in the unit-test stage (the notebook tests run every notebook). A background rerun stopped without writing a result: its log holds only the header "== Unit tests". (Verified) |
| `python3 -m unittest` over every `tests/test_*.py` except notebook execution, plus `tests.test_notebooks.CleanNotebookTests`, with `PYTHONPATH=src` | **Ran 305 tests in 49.6 s. OK (skipped=28).** (Verified) |
| `python3 scripts/checks/check_sbom.py` | Fails: ruff missing from the SBOM; `@mlc-ai/web-llm` 0.2.86 and `loglevel` 1.9.2 listed but in no manifest. (Verified) |
| `python3 scripts/checks/check_locked_files.py` | "6 locked files checked: OK". (Verified) |
| `git grep` searches for methods, secrets, emails, figures; `git log`; licence reads from installed package metadata; Node reads of `design/mockups/v5/data/*.js` | Results cited in the sections below. (Verified) |

The test run also printed that eleven requirement checks now pass but their status is not updated: DATA-2, DEL-4,
DEL-5, DEL-6, DISC-1 to DISC-4, LIC-5, TG-17, TG-44. (Verified)

---

## 3. Inventory

### 3.1 Layout

Top level: `CLAUDE.md`, `LICENSE`, `Makefile`, `NOTICE`, `README.md`, `SBOM.json`, `SECURITY.md`,
`SUBMISSION_CHECKLIST.md`, `config/`, `data/`, `design/`, `docs/`, `examples/`, `notebooks/`, `outputs/`,
`planning/`, `private/`, `scripts/`, `src/`, `tests/`, plus `package.json`, `package-lock.json`,
`requirements.txt`, `ruff.toml`. (Verified)

- `data/raw/` is ignored (`.gitignore:62`); `private/` is ignored (`.gitignore:75`); `outputs/` is ignored and
  empty (`.gitignore:84`). (Verified)
- 252 tracked files; packed repository 7.39 MB. (Verified)
- **Model code** (`src/housing_model/`, 2,366 lines): `assemble.py` 334, `baseline.py` 466, `projects.py` 446,
  `scenarios.py` 165, `settings.py` 154, `fees.py` 144, `proforma.py` 63, and `ingest/` (ADU permits 308, Census
  geography 22, Census permits 89, FHFA land 53, Survey of Construction 105). (Verified)
- **Notebooks:** 18, numbered 01-17 and 19 (`notebooks/`). (Verified)
- **Dashboard:** `design/mockups/v5/` (JS: core, dials, how, load, load_css, main, model, pages, policy, project,
  research, results, views; data built by `design/build_dashboard_data.py` and `design/export_scenarios.py`).
  The old `v4` page stays in the repository and is left out of deployment (`design/mockups/.vercelignore`).
  (Verified)

### 3.2 Entry points

- Setup: `bash scripts/setup.sh` (`README.md:19`). Test: `bash scripts/test.sh` (`README.md:21`). Data:
  `bash scripts/get_data.sh`, 16 datasets (`README.md:35`). (Verified)
- `assemble.build` (`src/housing_model/assemble.py:32`) runs the whole model for a state. It is generated from
  notebook 12 by `scripts/explore/gen_assemble.py`. (Verified)

### 3.3 Tests

- 306 `def test` functions across `tests/`; 305 ran (one is in the notebook-execution class not run here).
  Largest files: `test_challenge_requirements.py` 62, `test_check_requirements.py` 35, `test_adu_permits.py` 27,
  `test_projects.py` 23, `test_baseline.py` 19. (Verified)
- They cover the model functions, ADU cleaning rules, fee calculations (`tests/test_fees.py`), the dashboard
  dials (`tests/test_dials.py`), that `assemble.py` matches notebook 12, provenance, and challenge-rule checks.
  (Verified)
- Why the 28 tests skip was not read. (Unverified that all are for missing data.)

### 3.4 Git facts

- First commit `91f0e73`, 2026-11-06 11:25 -0500. Commits before 2026-10-14 09:01 ET: **none**. (Verified)
- Author of the first commit: not restated here; the repository's commits are made under Jacob's account.
  (Unverified for every commit.)

---

## 4. Methods actually built

### 4.1 The methods the brief asks about

| Method | Status | Evidence |
|---|---|---|
| California ADU analysis (357 cities), event study or difference-in-differences | **Not found** in code. California data is used only as an uptake precedent (notebooks 3, 4, 6; `design/mockups/v5/js/views.js:28-29`). No list of excluded cities exists. | `git grep` over `src`, `scripts`, `config`, `design`, `notebooks`, `tests` (Verified) |
| Causal forest and double machine learning | **Not found.** No `grf`, `econml`, `DoubleML`, `sklearn` or `xgboost`, and no R files. Retired by D-111 and D-117 (`config/preregistration.yaml:6-8`). **R's `grf` is not used.** | Same search (Verified) |
| Gradient-boosted trees, regularized regression | **Not found.** | (Verified) |
| Variable selection | **Not found.** | (Verified) |
| The 0.49 correlation | **Not found.** Appears only in the brief (`AUDIT_BRIEF.md:81,110`) and the November 11 audit. | (Verified) |
| Choosing comparison states | **Not found.** The method has no comparison states. | (Verified) |
| Target-adaptive weighting; AI at runtime | **Not found.** Only in retired hypothesis H6 (`planning/plan_v4/HYPOTHESES.md:78`). No AI runs in the tool; an in-browser assistant was removed (D-123; `docs/DISCLOSURES.md:44`). | (Verified) |
| Similarity check for Arizona places with no close match | **Not found.** | (Verified) |

### 4.2 What is built instead

**Baseline (current law): Working.**
- `baseline.for_state` (`src/housing_model/baseline.py:402`) forecasts each county's homes permitted for five
  years, by building type. Method: each county's average of the last three years, held flat
  (`config/parameters.yaml:24-38`). (Verified)
- `baseline.backtest` (`:187`) scored five methods (flat 3, flat 5, trend 5, trend 10, damped 5 at 0.8) by
  forecasting from each year 2009-2020: **148,464 forecasts** scored; flat 3 had the smallest typical miss,
  **0.459** (`design/mockups/v5/data/site.js`, `national_backtest`). (Verified)
- Ranges come from each method's own past misses (`typical_miss`, `:220`; `coverage`, `:313`). (Verified)
- **Input:** Census county permit files, 2000-2025 on disk. **Output:** homes a year. **Arizona:** 282,635
  homes over five years (`scenarios.js`, state `04`, `baseline`). (Verified)

**Typical projects ("does it pencil?"): Working.** `src/housing_model/projects.py`: `typical_project` (`:74`),
`typical_projects` (`:113`), `pencil_share` (`:135`), `anchored_value` (`:151`), `soft_costs` (`:169`),
`price_at_least_cost` (`:184`), `prices_by_type` (`:205`), `income_value` (`:246`), `blended_price` (`:267`),
`lender_values_by_size` (`:287`), `adu_loan_room` (`:346`), `small_building_rooms` (`:367`), `homes_that_fit`
(`:388`), `small_building_ratios` (`:408`). Inputs: FHFA land, declared construction costs, Survey of
Construction, ACS values and rents, HMDA, the Rental Housing Finance Survey, Freddie Mac rates. (Verified)

**Fees: Working, new since November 20.** `src/housing_model/fees.py`: `house_fees` (`:24`), `adu_fees` (`:46`),
`small_building_fees` (`:77`), `county_cities` (`:100`), `county_fee` (`:106`), `absorbed_share` (`:124`),
`interest_cost` (`:138`). Uses Phoenix, Tucson and Mesa fee schedules (`config/states/AZ.yaml`, `local_fees`)
and caps ADU fees under state law (`fees.py:21`). Feeds the "after fees" lines (D-150) and the per-category fee
dials (D-151). (Verified)

**Scenarios: Working.** `src/housing_model/scenarios.py`: `ramp` (`:19`), `uptake_rate` (`:36`),
`newly_allowed_homes` (`:50`), `cost_cut_homes` (`:64`), `property_taxes` (`:81`), `scenario_homes` (`:127`),
`net_public_cost_of_fee_cut` (`:147`). (Verified)

**Uncertainty: Partial, with no random simulation.** Ranges are low, central and high corners of each input
(`assemble.py:286-296`, `:320-330`) and the baseline's past misses. No `random`, `seed` or `Math.random` in `src/`
or `design/mockups/v5/js/`. `config/preregistration.yaml:22` still records a seed "for every Monte Carlo run";
nothing uses it. (Verified)

**Combined scenarios: Working, not added.** The Simulator draws a bracket: low end the largest single reform,
high end the sum (`design/mockups/v5/js/policy.js:166`). (Verified)

**Pro forma: Working.** `projects.py` above; `proforma.pencil` (`src/housing_model/proforma.py:20`) is used by
notebook 5. `design/build_dashboard_data.py:291,407` still writes a `typical_homes` object that no v5 page reads.
(Verified)

---

## 5. Hypotheses and pass marks

Two pre-registration files exist. Version 1 (`planning/plan_v4/preregistration_v1.yaml`, H1-H7) was retired by
D-111 and D-117. Version 2 (`config/preregistration.yaml`) is a draft, `confirmed: null` (`:20-21`), with one
check. The brief says "six" of Jacob's hypotheses; the repository has seven in version 1 (section 13). The six
items Jacob listed on 2026-11-22 as priorities are in the uncommitted queue as build tasks, not as hypotheses
(`planning/priority_queue.md`, Essentials). (Verified)

| Hypothesis | Test | Pass mark | When set | Ran before set? | Result so far |
|---|---|---|---|---|---|
| **H1** (`preregistration_v1.yaml:28`): pre-reform conditions predict the post-reform change in permitting | Held-out places, 5 folds | Chosen model's mean absolute error ≤ 0.95 × no-covariate error (`:32`) | `2fa293d`, 2026-11-11 | No | Not run; retired |
| **H2** (`:37`): relationships from some states predict an unseen state | Leave one state out | Pooled error ≤ 0.90 × naive, and beats naive in ≥ two-thirds of held-out states (`:41`) | `2fa293d` | No | Not run; retired |
| **H3** (`:45`): the model predicts early ADU permitting in Arizona cities under HB 2720 | Covered against uncovered cities, 2025 on | Actual change inside the interval, with the predicted sign (`:49`) | `2fa293d` | Mesa and Tempe files examined 2026-11-09, before this mark (section 7) | Not run; retired |
| **H4** (`:53`): permitting responds most where building is feasible | Thirds of a feasibility index | Top third > bottom third, 90% bootstrap interval above zero (`:57`) | `2fa293d` | No | Not run; retired. Notebook 13 ran a related, not pre-registered, test (D-141) |
| **H5** (`:60`): a model without California predicts California's ADUs after 2020 | Predict California cities | Statewide actual inside interval, and city rank correlation ≥ 0.30 (`:64`) | `2fa293d` | No | Not run; retired |
| **H6** (`:67`): target-adaptive weighting beats equal weighting | Nested leave one state out | Pooled error ≤ 0.95 × equal-weight error, and not worse in more than half of states (`:71`) | `2fa293d` | No | Not run; retired |
| **H7** (`:74`): no effect where no reform happened | Fake reforms in Nevada and Idaho | 80% range includes zero in both (`:79`) | `2fa293d` | No | Not run; retired |
| **ADU-CHECK** (`config/preregistration.yaml:26-32`): "The cost engine, tuned only on Mesa and Tempe, predicts ADU permits in Arizona cities or years it has not seen." | "To write before the check runs." | `pass: null` | Drafted 2026-11-18 (`97775b2`); not confirmed | Not applicable | Not run. Cities, pass mark and date all "to decide" (`docs/guide/CORE_QUESTION.md:35-37`) |
| **Judging rules** (`docs/guide/CORE_QUESTION.md:26-31`, D-126, `02631ad` 2026-11-19): a reform "leads" only if its low estimate beats every other's central | Applied on Home (`design/mockups/v5/js/pages.js:19`) | As stated | 2026-11-19 | **Yes:** the file says Arizona's results existed before the rules (`CORE_QUESTION.md:33`) | Arizona: no clear leader. Fee cut low 4,659 < 2-6 homes central 5,240 (`scenarios.js`) |
| **Leave one precedent out** (uncommitted queue, Next) | Rebuild uptake rates without each precedent and predict it | "Written before the run": not yet written | Not set | Not applicable | Not run |

All rows (Verified) except the H3 "examined" date, which rests on the file dates in section 7 (Verified) and the
November 11 audit's record (Unverified here).

The baseline method was first fixed in advance (D-116) and changed twice after scores were seen (D-142, D-143),
both recorded in `planning/decision_log.md`. (Verified, from the November 20 audit's citations; not re-read.)

---

## 6. Data inventory

Raw data is ignored by git (`.gitignore:62`) and downloaded by `scripts/get_data.sh`, which logs each file
(`data/raw/download_log.tsv`, 267 lines). Licences are quoted from `config/datasets.yaml` at the line given.
Sizes are on-disk folder sizes. (Verified)

| Dataset | Source | Vintage | Download | Account | Licence | Coverage | In the repo | Personal data |
|---|---|---|---|---|---|---|---|---|
| Building Permits Survey, places | Census | 2010-2025 | Scripted | No | Public domain (`:24`) | 4 regions × 16 years | Ignored, 47 MB | No |
| Building Permits Survey, counties | Census | **2000-2025 on disk (26 files)**; listed as 2010-2025 (`:32`) | Scripted | No | Public domain (`:33`) | Every county | Ignored, 9.4 MB | No |
| American Community Survey, 5-year | Census | 2020-2024 | Scripted | No | Public domain (`:42`) | Every state, county, place | Ignored, 98 MB | No |
| Gazetteer places | Census | 2024 | Scripted | No | Public domain (`:51`) | 50 states + DC | Ignored, 6.3 MB | No |
| Arizona city and town data | League of Arizona Cities and Towns | At access | Scripted | No | **"No licence stated"** (`:60`) | 1 file | Ignored, 80 KB | No |
| Mesa ADU-candidate permits | City of Mesa | At access | Scripted | No | **"To confirm"** (`:70`) | 1 file | Ignored, 1.2 MB | Dropped at download (Unverified this run) |
| Tempe ADU-candidate permits | City of Tempe | At access | Scripted | No | **"To confirm"** (`:80`) | 1 file | Ignored, 52 KB | As Mesa |
| Survey of Construction microdata | Census | 2023-2025 | Scripted | No | Public domain (`:90`) | 4 files | Ignored, 20 MB | No |
| Residential land prices | FHFA | 2024 file | Scripted | No | **"No licence stated"** (`:99`) | Counties, with gaps (D-145) | Ignored, 18 MB | No |
| Primary Mortgage Market Survey | Freddie Mac | Weekly since 1971 | Scripted | No | Attribution, no alteration; **"full terms to confirm"** (`:108`) | 1 file | Ignored, 216 KB | No |
| Housing reports, Table A2 | California HCD | All years | Scripted | No | **"No licence specified"** (`:117`) | 1 file | Ignored, 84 MB | Names and addresses dropped (Unverified this run) |
| Seattle residential permits | City of Seattle | 1990 on | Scripted | No | PDDL (`:126`) | 1 file | Ignored, 6.1 MB | Addresses dropped (Unverified this run) |
| us-atlas boundaries | Bostock, from Census | 3.0.1 | Scripted | No | ISC (`:135`) | 2 files | Ignored, 936 KB | No |
| Residential master file | Maricopa County Assessor | Current tax year | Scripted | No | **"No licence stated"** (`:144`) | Parcels built 2000 on | Ignored, 37 MB | Owners' names and addresses dropped; parcel numbers one-way keyed (`docs/DATA_PROVENANCE.md:24`) |
| Rental Housing Finance Survey | Census and HUD | 2024 | Scripted | No | Public domain (`:154`) | 1 file | Ignored, 9.3 MB | No |
| HMDA loan records | FFIEC and CFPB | 2022-2025 | Scripted | No | Public domain (`:163`) | 4 files | Ignored, 34 MB | Applicant details dropped (Unverified this run) |

**Not a dataset, but data-like and new since November 20:** the reference documents for the fee work (Phoenix,
Tucson and Mesa fee schedules, Mesa council records, Arizona bills; `docs/references/references.yaml`, R58-R61 and
R77-R84). `docs/references/*` is ignored except the index files (`.gitignore:70-73`); only 4 files under
`docs/references/` are tracked. The 14 entries in `docs/references/arizona/` are local only. (Verified)

**Flags:**
- Paid, account-only or non-commercial: none of the 16. (Verified)
- Terms not stated or to confirm: 6 of 16 (League, Mesa, Tempe, FHFA, HCD, Maricopa), plus Freddie Mac's full
  terms. (Verified)
- Committed files over a few megabytes: none. Largest tracked file `design/mockups/vendor/d3-7.9.0.min.js`,
  280 KB. (Verified)

---

## 7. Arizona blind-test ledger

No Arizona permit file was opened. Only names, dates, git history and code were used. (Verified)

### 7.1 Arizona permit data files

| File | Tracked? | Date | Opened by this audit? |
|---|---|---|---|
| `data/raw/az_city_permits/mesa_adu_candidates.csv` | No (ignored) | File date 2026-11-09 20:44 | No |
| `data/raw/az_city_permits/tempe_adu_candidates.csv` | No (ignored) | File date 2026-11-09 20:44 | No |
| Census place and county permit files (all Arizona places, all home types) | No (ignored) | In `download_log.tsv` | No |
| `design/mockups/v4/data/site.js`, field `adu_counts` | Yes | Commit `22d0cfa`, 2026-11-11 | No |

No Phoenix, Tucson or Queen Creek permit file exists in `data/` (search by name for `phoenix`, `tucson`, `queen`,
`adu`, `az_city`). (Verified)

### 7.2 Code that reads these files

| File | What it does | First commit |
|---|---|---|
| `scripts/fetch_az_adu_permits.py`, `src/housing_model/ingest/adu_permits.py` | Download and clean Mesa and Tempe | `fcb8745`, 2026-11-09 |
| `notebooks/03_uptake_precedents.ipynb:85` | Mesa's and Tempe's ADU rates around HB 2720 | `b6a2dcc`, 2026-11-17 |
| `notebooks/07_small_building_costs.ipynb:22,340` | ADU sizes from Mesa | `0b89d10`, 2026-11-18 |
| `notebooks/08_rents_by_home_size.ipynb:13,189` | Mesa's and Tempe's ADU counts | `7398f7d`, 2026-11-18 |
| `design/build_dashboard_data.py:331-337` | Mesa and Tempe ADU counts for the Evidence view (`design/mockups/v5/js/views.js:62`) | `1c1f220`, 2026-11-18 |
| `scripts/get_data.sh`, `scripts/explore/probe_data_availability.py`, `tests/test_notebooks.py` | Download, probe, test references | Not dated here |

All rows (Verified).

### 7.3 Each Arizona city

| City | Post-law permit data examined? |
|---|---|
| Mesa | **Yes.** Its counts shape the central ADU rate and are shown (`research.js:120`, `views.js:62`). (Verified) |
| Tempe | **Yes**, as Mesa. (Verified) |
| Phoenix | No permit file in the repository. The November 11 audit records counts from a partial city layer in a planning note. (No file: Verified. Earlier counts: Unverified; the note was not opened.) |
| Tucson | As Phoenix. (Same) |
| Queen Creek | No permit data; a records request is drafted (`planning/plan_v4/notes/2026-11-09_D17_records_requests.md`). (Verified) |
| Every Arizona place | Census counts of all new homes (not ADUs alone) are in every baseline and dashboard file. (Verified) |

**Predictions file:** none. No tracked or `outputs/` file holds frozen predictions; ADU-CHECK has no test or pass
mark (`config/preregistration.yaml:28-30`). The file states Mesa and Tempe may tune but not test the model
(`:12-13`). (Verified)

---

## 8. Dashboard: real versus placeholder numbers

**Screens (v5):** Home; Simulator (state map, five-year card, dials, sources); Results; Research (paper with
tables, appendices, sources appendix); Pro Forma (project view); Audit (Terner comparison, "Full audit coming
soon" tag); How it works. (Verified)

**Real** = read from model data at page load. **Real (typed)** = typed into page text, matching a cited notebook
or source. **Placeholder** = illustrative. **Untraced** = no source found.

| Number on screen | Where | Traces to | Status |
|---|---|---|---|
| "All 50 states and DC" | `pages.js:32,36` | Count of `SITE.states` + `rough_states` | Real (Verified) |
| 148,464 past forecasts scored | `pages.js:31,37` | `SITE.national_backtest[].forecasts_scored` | Real (Verified) |
| $10,600-$16,300 fees on a new infill house | `pages.js:38` | `notebooks/19_fee_categories.ipynb:182` | Real (typed) (Verified) |
| Sources behind Arizona (count) | `pages.js:33,39` | Computed from `SITE.sources` and state events | Real (Verified) |
| Verdict ("leads" or none) | `pages.js:19-22` | Judging rule over `scenarios.js` | Real (Verified) |
| Home and Results charts, map, ranges | `results.js` (`drawResults`) | `scenarios.js`, state files | Real (Unverified for each label; data source Verified) |
| Simulator five-year totals, ranges, dials | `policy.js`, `dials.js` | `scenarios.js`, state files, `dials.js` | Real (Verified for Arizona totals below) |
| Table 8, national column: 282,600; 15,530 (4,660-24,850); $6.7 billion; $430,000; 1,080; 5,240 | `research.js:262-267` | Matches live `scenarios.js` state `04`: 282,635; 15,530 (4,659-24,847); $6.678 billion; $429,996; 1,082; 5,240 | Real (typed), rounded (Verified) |
| Table 8, Arizona best-fit column: 236,500; 13,080; $5.6 billion; $427,000 | `research.js:262-265` | `notebooks/14_baseline_window.ipynb:310-314` text | Real (typed) (Verified) |
| Range coverage 37-55%, 70-87%, 64-75% | `research.js:257` | `notebooks/01_permits_baseline.ipynb:354` text | Real (typed) (Verified) |
| 65% of counties (81% of smaller half) below cost | `results.js:195` | `notebooks/15_outliers.ipynb:21` text | Real (typed) (Verified) |
| Notebook findings cards (Portland 2.7, Minneapolis 0.8, 9,000 to 42,000, $370-$2,300, 0.44 and 0.63, $3,240, tax rates) | `research.js:118-127` | Each notebook's text | Real (typed) (Unverified against current notebook runs) |
| Audit Tucson table: 590 a year; <40 (7%); ~300 (51%); ~177 (30%); ~210 (35%) | `pages.js:118-123` | R55 note (`docs/references/references.yaml:111`), Terner's published brief | Real (typed, from a third-party publication) (Verified against the reference note; PDF not re-read) |
| $50,000 benchmark fee; $25,000 after the cut | `results.js:173`, `research.js:22,165` | Challenge Handbook | Real (typed) (Unverified: Handbook not re-read) |
| "3,050 extra permits" | — | **Not found** in v5 or any live file. Found only in the brief and the November 11 audit (`STATUS_AUDIT_2026-11-11.md:403,417`), where it was a v4 placeholder | Not found (Verified) |
| "2,500" | `policy.js:71` | Not a displayed result: the step size of the ADU "rules apply to cities over" dial (0 to 75,000) | Not the brief's figure (Verified) |

No number was found whose real or placeholder status was unclear, so the brief's stop condition did not apply.
(Verified for the numbers listed; not every label on every screen was traced.)

---

## 9. Licence audit

Licences were read from installed package metadata in the device's Python, following `requirements.txt`'s six
packages and every dependency they require (39 packages). Jacob's macOS `.venv` was not read; versions there may
differ. JavaScript licences are from `package-lock.json`; `node_modules` is not installed. (Verified)

### 9.1 Flagged

| Item | Licence | What depends on it |
|---|---|---|
| **None** GPL, AGPL, LGPL, MPL or EUPL in the project's tree. | — | — |
| `ptyprocess` 0.7.0 | License field "UNKNOWN"; classifier ISC | `ipykernel` (notebooks only) |
| `typing-extensions` 4.16.0 | PSF-2.0 (permissive, not on the brief's allowed list) | `ipykernel` / `ipython` (notebooks only) |
| `pexpect` 4.9.0 | ISC (permissive, not on the list) | `ipython` (notebooks only) |
| 34 npm packages (`d3` and its parts, `topojson-client`, `us-atlas`, `delaunator`, `internmap`) | ISC (permissive, not on the list) | The dashboard's charts and maps; `d3` is vendored as `design/mockups/vendor/d3-7.9.0.min.js` |
| `robust-predicates` (npm) | Unlicense / public domain | `d3-delaunay` |
| `SBOM.json` | Lists `@mlc-ai/web-llm` (Apache-2.0) and `loglevel` (MIT), no longer used | Nothing (stale entries) |

The brief's allowed list (Apache-2.0, MIT, BSD-2, BSD-3; `AUDIT_BRIEF.md:66`) governs the project's own code; its
ban covers copyleft dependencies. Whether ISC, PSF-2.0 and Unlicense dependencies are acceptable is a question
for the team (section 15). (Verified)

The device's system Python also holds unrelated LGPL, GPL and MPL packages (for example `certifi`, `fqdn`,
`pycairo`, `ufw`). None is required by `requirements.txt`. (Verified)

### 9.2 Everything else

BSD-3 or BSD: pandas 2.3.3, numpy 2.2.6, ipykernel 7.3.0, ipython 8.39.0, jupyter-client 8.10.0, jupyter-core
5.9.1, matplotlib-inline 0.2.2, pyzmq 27.3.0, psutil 7.2.2, traitlets 5.16.1, comm 0.2.3, pygments 2.11.2,
prompt-toolkit 3.0.53, nest-asyncio2 1.7.4; BSD-2: decorator 5.3.1. MIT: PyYAML 6.0.3, openpyxl 3.1.5, ruff
0.17.5, et-xmlfile, debugpy, exceptiongroup, executing, jedi, parso, platformdirs, pure-eval, pytz, six,
stack-data, wcwidth. Apache-2.0: asttokens, tornado, tzdata; packaging (Apache-2.0 or BSD-2); python-dateutil
(BSD and Apache). npm: MIT 4, BSD-3-Clause 2, Apache-2.0 1. No R packages. (Verified)

---

## 10. Rule checks

| Rule | Result | Evidence |
|---|---|---|
| Licence file present and allowed | **Pass** | `LICENSE` is Apache 2.0; `package.json` declares Apache-2.0 (Verified) |
| Large data files committed | **Pass** | Largest tracked file 280 KB, of 252 (Verified) |
| Likely secrets | **Pass (none found)** | One pattern hit, `tests/test_challenge_requirements.py:594`, is the secret scanner's own pattern, not a secret. Only `.env.example` is tracked, with placeholders. Covers only the patterns searched. (Verified) |
| AI-use disclosure | **Pass, with a discrepancy** | `docs/DISCLOSURES.md:11-26`; line 18 says the full suite runs before every commit (section 13) (Verified) |
| Security features | **Files present; settings Unknown** | `.github/dependabot.yml`, `.github/workflows/codeql.yml`, `.github/workflows/ci.yml`, `SBOM.json` present. `gh` is not installed, so GitHub settings could not be read. (Verified) |
| Parts list (SBOM) current | **Fail** | `check_sbom.py` output in section 2 (Verified) |
| Repo visibility | **Unknown** | No GitHub access |
| Sponsor's name or logo | **Name present; no logo** | `design/mockups/v5/js/pages.js:149` names the administrator and sponsor. No image files tracked. (Verified) |
| Personal data in tracked files | **Flagged, file and line only** | `planning/plan_v4/notes/2026-11-09_D17_records_requests.md:48` holds a city government email address whose name part may be a person's. Line 70 of the same file holds a government office address with a role name. Values not reproduced. (Verified) |
| README Team section | **Placeholder** | `README.md:53` (Verified) |
| Data Provenance sections | **Placeholders remain** | `docs/DATA_PROVENANCE.md:38` (cleaning), `:42` (limitations), `:46` (sensitive data) (Verified) |
| Pre-commit test hook | **Configured; often skipped** | `git config core.hooksPath` = `.githooks`; `.githooks/pre-commit` present; `Makefile:16` documents `--no-verify` (Verified) |

---

## 11. Undocumented knowledge

| Item | File and line | Documented elsewhere? |
|---|---|---|
| The deployment setup (Vercel Root Directory `design/mockups`, preset "Other", password protection scope) | Only `design/mockups/vercel.json` and `.vercelignore` | **No.** No `.md` file mentions Vercel. (Verified) |
| Reference PDFs for the fee sources exist only on Jacob's machine | `.gitignore:70`; `docs/references/arizona/` (14 entries) | The index (`references.yaml`) lists links; the files are not in git. (Verified) |
| "Blocked" threshold: a county is shown as blocked by rules when a share ≥ 0.5 | `design/mockups/v5/js/policy.js:360` | Not found in `config/parameters.yaml` or the decision log by search for this value. (Unverified that it is undocumented) |
| ADU "cities over" dial range 0-75,000 in steps of 2,500 | `policy.js:71` | The 75,000 matches the 2024 law described at `research.js:150`. The step is a display choice. (Verified) |
| Chart headroom 1.15 | `policy.js:651` | Display only. (Verified) |
| Notebook findings typed into page text (section 8) | `research.js:118-127`, `research.js:257`, `results.js:195`, `pages.js:38` | Each cites its notebook; they do not update if a notebook changes. (Verified) |
| Model parameters | `config/parameters.yaml` | All 25 parameters with a value carry a source or decision key. (Verified) |
| ADU "other fees" cap 0.25 | `src/housing_model/fees.py:21` | Cites A.R.S. 9-463.05(U)(2) in the comment. (Verified) |
| `typical_homes` still built, unused | `design/build_dashboard_data.py:291,407` | Not noted in docs. (Verified) |
| Uncommitted queue edit (leave one out as Next; E8 Arizona cost engine; E9 thin-data states) | `planning/priority_queue.md` (working copy) | Not yet in git. (Verified) |

The `private/` folder (team meetings, webinars) was not read; anything that lives only there is not covered.

---

## 12. Readiness for options A, B and C

The options come from `docs/audit/OPTIONS_NOTE_2026-11-11.md` (locked). The project has since moved to option C's
shape: ADUs from real reforms plus a cost layer for fees and middle housing (D-111; larger projects a side note,
D-054, `planning/decision_log.md:454`). Effort figures are **estimates**.

| Option | What exists | What is missing | Effort (estimate) |
|---|---|---|---|
| **A: stay ADU-led** | ADU scenario for every state (`scenarios.py`), Mesa and Tempe precedents, after-fees line | An out-of-sample test (ADU-CHECK undefined) | 2-4 working days, **estimate**, once cities and pass mark are set |
| **B: full pivot to 30-100-unit projects** | Pro forma pieces (`projects.py`); a 5+ home price floor | City geography, multifamily feasibility and parking, all set aside by D-054 | 10-15 working days, **estimate** |
| **C: ADUs plus a cost layer** | Built: fees (`fees.py`), typical projects, middle housing, fee cut with public cost | The Arizona cost engine (uncommitted queue E8), a tested uptake rate, a pre-registered check | 5-8 working days, **estimate** |

- **Tucson in Terner's units (homes a year per scenario):** **No.** The model works by county (Pima), not city
  (`baseline.py:402`; `assemble.py:93-98` matches places only for fees and lots). It models ADUs, 2-6 homes and
  fees, not Terner's transit or parking scenarios (no transit or parking code in `scenarios.py`). Terner's
  Tucson figures are for multifamily market-rate homes (R55 note). Missing: city-level outputs, transit and
  parking scenarios, and a matching building type. (Verified)
- **Public Arizona cost inputs in the repository or referenced:** construction costs (Census declared values;
  Survey of Construction), land (FHFA; Maricopa Assessor), rents (ACS), lenders' values (HMDA), operating costs
  (Rental Housing Finance Survey), interest rates (Freddie Mac), fees (Phoenix, Tucson, Mesa schedules, R58-R61,
  R77-R84), property tax rates (notebook 10). (Verified)
- **Terner code or data used:** no code or data files. The Audit table types numbers from Terner's published
  brief (`pages.js:118-123`, R55) and links to Terner's simulator. The brief's licence was not checked. (Verified)

---

## 13. Discrepancies found

| What disagrees | Value 1 | Value 2 | Gap |
|---|---|---|---|
| Tests before every commit | `docs/DISCLOSURES.md:18`: "The full test suite runs before every commit (a pre-commit hook)" | 12 of 229 commit messages say the tests ran in parts or the hook was skipped (`fd13363` … `d0e344b`, 2026-11-19 to 11-21); later commits in this session also used `--no-verify` | At least 12 commits |
| County permit years | `config/datasets.yaml:32` and `docs/DATA_PROVENANCE.md:12`: 2010-2025; Home "since 2010" (`pages.js:85`) | Disk: 2000-2025 (26 files); `how.js:37`: 2000-2025; `config/parameters.yaml:41`: "county files from 2000" | 10 years |
| Number of hypotheses | Brief: six | `preregistration_v1.yaml`: seven (H1-H7); version 2: one | 1 (v1) |
| Random simulation | `config/preregistration.yaml:22`: seed "for every Monte Carlo run" | No random draws anywhere in the model or dashboard | Seed unused |
| SBOM against manifests | `SBOM.json` (2026-11-14) lists `@mlc-ai/web-llm`, `loglevel`; lacks ruff | `requirements.txt`, `package.json` | 1 missing, 2 extra |
| Table 8 ADU figure | `research.js:266`: 1,080 | `scenarios.js`: 1,082 | 2 (rounding) |
| Requirement statuses | 11 checks marked partial, not started or not met | Test run: these checks now pass (section 2) | 11 statuses |

---

## 14. Could not verify

| Item | What would settle it |
|---|---|
| Whether `bash scripts/test.sh` passes end to end, including running every notebook | Run it in a terminal without a 3-minute limit |
| Why 28 tests skip | Read the skip reasons in a verbose run |
| GitHub secret scanning, push protection, Dependabot alerts, CodeQL; repo visibility | Jacob checks Settings → Code security, or grants GitHub access |
| Licences in Jacob's macOS `.venv` (may differ from the device Python read here) | List installed package licences in that environment |
| Whether typed notebook figures still match current notebook runs | Rerun each notebook and compare (not done: no model reruns) |
| The earlier Phoenix and Tucson ADU counts | Read the plan v4 note; not opened |
| Whether the address at `records_requests.md:48` is a person's | Jacob checks the line |
| Data terms of 6 sources and Freddie Mac's full terms | A person reads each terms page |
| Licence terms of Terner's brief and simulator | A person reads Terner's terms |
| Which commits beyond the 12 skipped the hook | Not recorded in git |
| Anything recorded only in `private/` | A team member reviews it; not read by this audit |
| The challenge Handbook's $50,000 benchmark | A person rereads the Handbook page |

---

## 15. Questions for the team

1. **The blind test.** Which Arizona cities or years will ADU-CHECK use, what is its pass mark, by when, and who
   confirms it before anyone opens that data? Mesa and Tempe cannot serve.
2. **Leave one precedent out.** Who writes and commits its pass rule before the run?
3. **Disclosure.** Reword `docs/DISCLOSURES.md:18` to match practice, or always run the full suite before
   committing?
4. **County permit years.** Which statement is right for the write-up: 2000-2025 or 2010-2025?
5. **Reference PDFs.** Should the fee-source PDFs be committed (where licences allow), or stay local with links?
6. **The SBOM.** Who exports a fresh one, and should `check_sbom.py` join `scripts/test.sh`?
7. **Permissive non-listed licences.** Are ISC, PSF-2.0 and Unlicense dependencies acceptable under the
   challenge rules?
8. **Personal data.** Should the address at `planning/plan_v4/notes/2026-11-09_D17_records_requests.md:48`
   stay in the repository?
9. **README Team and Data Provenance.** Who fills `README.md:53` and `docs/DATA_PROVENANCE.md:38,42,46` before
   December 10?
10. **Judging rules after results.** `CORE_QUESTION.md:33` says the rules came after Arizona's results. Is the team
    content to present that openly?
11. **The sponsor's name.** Is naming the sponsor at `pages.js:149` within rule LEGAL-6?
12. **Deployment.** Should the Vercel setup be written down in the repository?
