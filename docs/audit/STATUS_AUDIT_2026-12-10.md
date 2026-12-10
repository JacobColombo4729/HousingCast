# HousingCast status audit, 2026-12-10

This audit follows the brief in `docs/audit/AUDIT_BRIEF.md`. The brief names the file `STATUS_AUDIT_2026-11-11.md`, but that
file is locked (`config/locked_files.yaml`, D-070), so Jacob named this file. As in the November 20 and 22 audits, all
15 sections are kept. Methods the brief asks about that no longer exist are reported as **Not found**, and today's
methods are audited in their place. The brief's options A, B and C date from November 11; section 12 reports them
against what exists now.

Every claim is marked **(Verified)**, meaning this audit checked it, or **(Unverified)**, meaning it is inferred or
rests on someone's statement. Line numbers refer to commit `0f22cab`.

---

## 1. Summary

1. The model runs in full for Arizona and from national data for every other state and DC. It forecasts building
   under current law, then estimates three of the challenge's five reforms: ADUs, 2-6 units per lot and a 50% fee cut.
   Each reform's range comes from 10,000 simulated runs. (Verified)
2. All 439 unit tests pass with none skipped, and every repository check in `scripts/test.sh` passes. The one test
   that reruns every notebook was not run here, because it takes longer than this tool allows. (Verified)
3. **The model now has a real out-of-sample result, and it failed.** The Scottsdale blind test predicted 20.3 to 50.8
   added ADU and guest-house permits in 2025. The count was 17.3, below the range. The rule and the prediction were
   committed before the count (section 7). (Verified)
4. Leaving each precedent out passed its rule narrowly (3 of 4). Three other checks report evidence rather than a
   pass or fail: the supply curve, the band test, and SB 9. The ZIP-code test has rules but has not been run.
   (Verified)
5. No banned licence is in the project's dependencies. The parts list (SBOM) is current. No likely secret was found.
   (Verified)
6. Every Arizona result on the site is read from the model's data, not typed into page code. Notebook findings typed
   into page text match the notebooks checked. One Research note is labelled "Illustration, not an estimate".
   (Verified)
7. The biggest risks:
   - The challenge-requirement statuses for sensitivity and drivers still say "not met" (dated November 13), though
     the site now shows both.
   - The pre-registration file as a whole is still marked unconfirmed.
   - One Research heading claims a targeted fee cut works better, but no notebook computes it.
   - The disclosure says the full test suite runs before every commit, but 11 commits record that it did not.
   (Verified)

---

## 2. How this audit was made

- **Date:** 2026-12-10. **Branch:** `main`, level with `origin/main`. **Latest commit:** `0f22cab`,
  2026-12-10 13:18 -0500, "Merge pull request #84 from JacobColombo4729/review/scenarios-home". 412 commits in total.
  The working tree was clean before this audit. (Verified)
- **Read-only.** No code, data or config was changed, and this file is the only one written. No model or notebook was
  rerun. No Arizona permit record file was opened. The `private/` folder was not read. (Verified)
- **Environment.** The device's Linux Python 3.10. Jacob's macOS `.venv` (Python 3.14) was not used. (Verified)

| Command | Result |
|---|---|
| `bash scripts/setup.sh` | **Not run.** It recreates `.venv/` (`README.md:19`), which would replace Jacob's working macOS environment in the shared folder. (Verified) |
| `PYTHONPATH=src python3 -m unittest` over every `tests/test_*.py` except `test_notebooks.py` | **Ran 439 tests in 94.0 s. OK**, none skipped. It printed: "these checks now pass; consider updating their status: AVOID-5 (status partial), DEL-5 (status partial), TG-44 (status partial)". (Verified) |
| `python3 -m unittest tests.test_notebooks.CleanNotebookTests` | Ran 9 tests. OK. This includes "outputs from current model" and "no blind-test records read". (Verified) |
| `tests.test_notebooks.RunTests` (reruns every notebook) | **Not run.** It takes longer than this tool's 3-minute limit and would rerun the analysis. (Verified) |
| `ruff check .` | OK. (Verified) |
| `scripts/build_provenance.py --check` | "27 datasets in the provenance table: OK". (Verified) |
| `scripts/build_references.py --check` | "139 references listed: OK". (Verified) |
| `scripts/checks/check_requirements.py --check` | "114 requirements, 468 document segments accounted for: OK". (Verified) |
| `scripts/checks/check_locked_files.py` | "6 locked files checked: OK". (Verified) |
| `scripts/checks/check_reviews.py` | "7 agent review file(s) checked: OK". (Verified) |
| `scripts/checks/check_template.py` | "26 template files checked: OK". (Verified) |
| `scripts/checks/check_sbom.py` | "SBOM (2026-12-09T21:08:32Z) lists all 49 packages in requirements.txt and package-lock.json: OK". (Verified) |
| `gh api repos/JacobColombo4729/HousingCast` (from the cloud workspace) | Refused: GitHub access is not enabled for this session. (Verified) |
| `git` history, `git grep` searches, package metadata, Node reads of `design/mockups/v5/data/*.js` | Cited in the sections below. (Verified) |

---

## 3. Inventory

### 3.1 Layout

- Top-level files and folders: `CLAUDE.md`, `LICENSE`, `Makefile`, `NOTICE`, `README.md`, `SBOM.json`, `SECURITY.md`,
  `SUBMISSION_CHECKLIST.md`, `config/`, `data/`, `design/`, `docs/`, `examples/`, `notebooks/`, `out/`, `outputs/`,
  `planning/`, `private/`, `scripts/`, `src/`, `tests/`, `package.json`, `package-lock.json`, `requirements.txt` and
  `ruff.toml`. (Verified)
- Folders git ignores:
  - `data/` except its README and sample (`.gitignore:62`);
  - `private/` (`.gitignore:75`);
  - `outputs/`, which is empty (`.gitignore:84`);
  - `out/`, which holds one local archive, `v5.tgz` (`.gitignore:50`).
  (Verified)
- There are 437 tracked files. The packed repository is 15.7 MB in 2 packs. `git count-objects` reports one 1.2 KB
  garbage file. (Verified)
- **Model code** (`src/housing_model/`, 4,059 lines):
  - `baseline.py` 751, `assemble.py` 458, `projects.py` 446, `supply_curve.py` 296, `simulation.py` 212,
    `scenarios.py` 203, `settings.py` 185, `figures.py` 159, `fees.py` 144, `holdout.py` 115, `revenue.py` 100,
    `metro.py` 88, `blind.py` 84, `proforma.py` 63, `building_code.py` 52, `local_layer.py` 46;
  - `ingest/`: `adu_permits.py` 308, `soc.py` 105, `fhfa_land.py` 93, `census_permits.py` 89, `ador_rates.py` 23,
    `census_geography.py` 22.
  (Verified)
- **Notebooks:** 29, numbered 01-17 and 19-30. No notebook 18 has ever been committed: `git log` on
  `notebooks/18_*` returns nothing. (Verified)
- **Dashboard** (`design/mockups/v5/`):
  - Tabs: Home, Research, Research 2, Simulator, Pro Forma, Audit, Evidence and About (`index.html:15-22`).
  - Page code: `js/` (audit, audit_pdf, core, dials, how, load, load_css, main, model, pages, policy, project,
    research, research2, results, views).
  - Data: `data/` (audit, audit_results, scenarios, site, state_az, us_states), plus 100 national-data files in
    `data/rough/`.
  (Verified)

### 3.2 Entry points

- **Setup:** `bash scripts/setup.sh` (`README.md:19`).
- **Run:** `bash scripts/run.sh` (`README.md:20`).
- **Test:** `bash scripts/test.sh` (`README.md:21`).
- **Reproduce:** `bash scripts/get_data.sh`, which fetches 27 datasets (`README.md:36`), then `bash scripts/rebuild.sh`
  (`README.md:22`).
- **National-data states:** `bash scripts/build_rough_states.sh` (`README.md:10`).
- **The whole model for a state:** `assemble.build` (`src/housing_model/assemble.py:33`).

(Verified)

### 3.3 Tests

- 456 `def test` functions in `tests/`. Of these, 439 ran outside `test_notebooks.py` and 9 in `CleanNotebookTests`.
  The 10th notebook test, `RunTests`, was not run (section 2). (Verified)
- The largest test files: `test_challenge_requirements.py` 63, `test_check_requirements.py` 36, `test_baseline.py` 30,
  `test_adu_permits.py` 27, `test_projects.py` 23 and `test_audit_tests.py` 23. (Verified)
- **What the tests cover** (grouped in `config/audit.yaml:21-60`):
  - the model's arithmetic;
  - foundation, meaning every setting rests on a notebook or source (`test_foundation`, `test_findings`);
  - one model run for every number (`test_one_run`, `test_dials`);
  - prediction (`test_predictions`: leaving one precedent out, and the Scottsdale blind test);
  - data and provenance;
  - notebooks.
  (Verified)
- No test skipped in this run. The November 22 audit had 28 skips, so the downloaded data must now be present
  (`data/raw/`, 790 MB). (Verified)

### 3.4 Git facts

- **First commit:** `91f0e73`, 2026-11-06 11:25 -0500, by JacobColombo, "Initial repository". (Verified)
- **Commits before 2026-10-14 09:01 ET:** none. (Verified)
- **Authors:** three author identities, all Jacob's account names: 294, 85 and 33 commits. (Verified for the names;
  that they are one person is Unverified.)
- **Branch counts:** 79 merge commits and 333 others. Every local and remote `review/*` branch is merged into `main`.
  Three remote Dependabot branches exist: `matplotlib-3.11.2`, `pandas-3.1.1` and `pandas-3.1.2`. (Verified)

---

## 4. Methods actually built

### 4.1 The methods the brief asks about

| Method | Status | Evidence |
|---|---|---|
| California ADU analysis (357 cities), as an event study or difference-in-differences | **Not found** as the brief describes it. California's ADU counts are now an uptake precedent (notebooks 3 and 20) and a before-and-after check (notebook 30, Finding 2). No list of 357 cities exists. | `git grep` (Verified) |
| Causal forest and double machine learning | **Not found.** There is no `grf`, `econml`, `DoubleML`, `sklearn`, `xgboost`, `lightgbm` or `statsmodels`, and no R files (0 tracked `*.R`). Version 1's hypotheses are retired (`config/preregistration.yaml:6`). **R's `grf` is not used.** | `git grep` over src, scripts, config, notebooks, tests, `requirements.txt` (Verified) |
| Gradient-boosted trees, regularized regression, variable selection | **Not found.** | (Verified) |
| The 0.49 correlation; how comparison states are chosen | **Not found.** The method has no comparison states. | (Verified) |
| Target-adaptive weighting; AI at runtime | **Not found.** No AI runs in the tool. `Math.random` appears once, to make a chart element's id (`design/mockups/v5/js/policy.js:894`). | (Verified) |
| Similarity check for Arizona places with no close match | **Not found.** | (Verified) |

### 4.2 What is built instead

**Baseline (current law): Working.**
- **What it does:** forecasts each county's housing units permitted for five years, by building type
  (`baseline.for_state`, `src/housing_model/baseline.py:625`). (Verified)
- **Method:**
  - The national method is the last three years' average, held flat (`config/parameters.yaml:26`).
  - Arizona instead uses a trend that fades by a fifth each year (`config/states/AZ.yaml:131-133`, D-157). On
    Arizona's counties it missed least: 0.34, against 0.35 for the plain trend (notebook 1 Findings).
  (Verified)
- **Backtest:** `baseline.backtest` (`baseline.py:373`) scores forecasts made from 2009 to 2020. Ranges use
  forecasts made from 2013 onwards (`parameters.yaml:43-49`, D-164). (Verified)
- **Output:** Arizona's baseline is 236,474 housing units over five years. National data alone would give 282,635
  (`scenarios.js`, state `04`, `baseline_check`). (Verified)

**Typical projects ("does it pay for itself?"): Working.** `src/housing_model/projects.py` has 17 functions (`:31` to
`:408`). (Verified) Inputs:
- land: FHFA and the county assessors;
- construction: Census declared values, the Survey of Construction, ICC and NAHB;
- values and rents: ACS, HUD Small Area Fair Market Rents and Zillow;
- lenders' values: HMDA;
- operating costs: the Rental Housing Finance Survey;
- rates: Freddie Mac.
(Verified, from `config/datasets.yaml`)

**Fees: Working.** `src/housing_model/fees.py:24-138` holds:
- city fees for Phoenix, Tucson and Mesa;
- the ADU "other fees" cap of 0.25 (`fees.py:21`), citing A.R.S. 9-463.05(U)(2);
- the share of a cut that land prices absorb (`absorbed_share`, `:124`).
(Verified)

**Taxes back: Working.** `src/housing_model/revenue.py:19-84` covers the construction sales tax, property tax and
per-unit payback. (Verified)

**Reforms: Working.** `src/housing_model/scenarios.py:19-185` has the uptake ramp, uptake rate, units newly allowed,
the cost-cut response, and the fee cut's net public cost. (Verified)

**Arizona's current results** (`scenarios.js`, state `04`; five years; 80% range; Verified):

| Reform | Low | Central | High | Net public cost per added unit |
|---|---|---|---|---|
| Fee cut by half | 2,646 | 4,672 | 7,103 | $1,222,265 |
| 2 to 6 units per lot | 3,299 | 5,583 | 8,265 | −$20,289 (taxes repay more than it costs) |
| ADU on every lot | 654 | 871 | 1,120 | −$8,742 |

By the judging rule (`docs/guide/CORE_QUESTION.md:30-31`; `leadGroup`, `design/mockups/v5/js/core.js:206`), there is
no clear leader. The fee cut's low (2,646) is below 2-6 units' central (5,583), and 2-6 units' low (3,299) is below
the fee cut's central (4,672). (Verified)

**Uncertainty: Working.**
- 10,000 runs with seed 20261216 (`config/parameters.yaml:62-74`; `assemble.py:321-341`). (Verified)
- One measured input, the supply response to cost, is drawn from a normal curve (`simulation.normal`,
  `simulation.py:26`). (Verified)
- Eight inputs set by judgment are drawn from triangles that peak at the central value (`simulation.triangle`,
  `:42`; list at `parameters.yaml:67-74`). (Verified)
- The baseline's range comes from resampling each state's past forecast misses, divided by their median
  (`assemble.py:337-338`). (Verified)
- `simulation.drivers` (`:181`) ranks the inputs by rank correlation. For Arizona the leading drivers are:
  - fee cut: "how much of the cut land prices absorb", −0.716;
  - 2-6 units: "how fast builders use 2-6 unit lots", 0.955;
  - ADUs: "how many ADU permits are new housing units", 0.678.
  (`scenarios.js`, `simulation.drivers`) (Verified)

**Combined scenarios: not added.** The Simulator says the reforms compete for the same lots, builders and lenders, so
their estimates are not added together (`design/mockups/v5/js/policy.js:339`). (Verified)

**Supply response: Working.**
- `supply_curve.fit_poisson_fe` (`supply_curve.py:84`) and `fit_poisson_fe_terms` (`:173`) fit a Poisson model with
  county and year fixed effects across every U.S. county. (Verified)
- National slope 0.43 (0.32 to 0.54), from 11,558 county-years in 1,053 counties (notebook 21, Finding 1). (Verified)

**Pre-registered checks: Working.**
- `holdout.leave_one_out` (`holdout.py:65`) and `holdout.verdict` (`:102`). (Verified)
- `blind.predict_added_adus` (`blind.py:17`) and `blind.score` (`:47`). (Verified)

**Pro forma: Working.** `proforma.pencil` (`proforma.py:20`) and `proforma.with_changes` (`:59`). The Pro Forma tab is
`design/mockups/v5/js/project.js`. (Verified)

---

## 5. Hypotheses and pass marks

Version 1 (H1-H7, `planning/plan_v4/preregistration_v1.yaml`) is retired, unchanged since the November 22 audit.
Version 2 (`config/preregistration.yaml`) is marked `version: 2.0-draft` and `confirmed: null` (`:19-21`). It holds 10
entries. (Verified)

| Hypothesis (file:line) | Test | Pass mark (line) | When set | Ran before set? | Result so far |
|---|---|---|---|---|---|
| **ADU-CHECK** (`:26`): the cost engine, tuned only on Mesa and Tempe, predicts ADU permits in Arizona cities or years it has not seen | Its first test is BLIND-SCOTTSDALE | As BLIND-SCOTTSDALE (`:30`) | `97775b2`, 2026-11-18 | No | See BLIND-SCOTTSDALE |
| **LOO-PRECEDENT** (`:34`): the uptake rate rebuilt from the other precedents predicts each held-out precedent within a factor of two | 4 precedents held out in turn (notebook 20) | ≥3 of 4 within 0.5-2.0, and ≥3 of 4 inside the rebuilt range (`:56`) | `0eb0cfe`, 2026-11-22 17:35 | No: notebook 20 was first committed at 17:52 | **Pass, narrowly:** 3 of 4 on both counts. Minneapolis at 1.98, Portland at 0.43 (notebook 20 Findings) |
| **TERNER-FEE** (`:68`): Terner's fee-cut results for Arizona cities, converted, fall inside 0.3-1.6 | Phoenix, Tucson, Flagstaff from Terner's Simulator Visualization | A benchmark, not a pass or fail (`:82`) | `6afd388`, 2026-11-24 | No: notebook 23 was first committed 2026-12-02 | **Not run as written.** Notebook 23 compares Tucson only, from Terner's brief (R55). It does not mention Phoenix, Flagstaff, an implied response, or the 0.3-1.6 range. It reports Terner's response per dollar as more than ten times the model's |
| **SUPPLY-CURVE** (`:96`): counties permit more in more profitable years; national slope, with Arizona's beside it | Poisson county-year panel | Not a pass or fail. The slope replaces 1.0 if its 90% interval is above zero (`:121`) | `fcd9661`, 2026-11-24 19:31 | No: notebook 21 was first committed at 20:54 | 0.43 (0.32-0.54). Adopted (D-156). Arizona −0.11 (−0.87 to 0.65) |
| **BAND-TEST** (`:141`): which of three bands is most accurate out of sample | Year by year, 2018-2024 | Coverage closest to 80% wins (`:168`) | `4e8a5bc`, 2026-12-03 21:52 | No: the result was committed in `a5adf61` at 22:06 | The centred band won (D-170, `planning/decision_log.md:1391`) |
| **BLIND-SCOTTSDALE** (`:185`): predicts Scottsdale's 2025 ADU and guest-house permits over its 2022-2024 average | Count by the committed rule | Inside 20.3-50.8 (`:233`) | Prediction `347cc28`, 2026-12-03. Rule completed `401d503`, 2026-12-04. Confirmed by Jack 2026-12-08 (`:249-250`) | No: counts were committed 2026-12-09 (`4e6bcef`, `8b67083`) | **Fail:** added 17.33, below 20.31 (`site.js`, `SITE.blind`; notebook 25 Finding 1) |
| **ZIP-TEST** (`:303`): within Phoenix and Tucson, more ADUs where the model says an ADU pays better | Spearman correlation, permutation test | One-sided p < 0.05 per city (`:339-340`) | `401d503`, 2026-12-04 | Not run | **Not run.** It is listed under Next steps (`design/mockups/v5/js/pages.js:204`) |
| **PRECEDENT-EVENTS** (`:360`): Seattle's ADUs, California's ADUs and SB 9 rose beyond each place's own trend | Event study against own trend (notebook 30) | Not a pass or fail (`:383`) | `76d6f7e`, 2026-12-09 20:38 | The yearly counts had been seen before, and the entry says so. The trends were not computed before | Seattle above its band from 2020. California 3.48 times. SB 9 inside its band (notebook 30 Findings 1-3) |
| **SB9-UPTAKE** (`:392`): SB 9's uptake checks the middle-housing rate | Rise against the model's low, central and high values | Not a pass or fail (`:405`) | `76d6f7e` | As above | 0.034, below the low value of 0.2. The model is unchanged (D-181) |
| **SUPPLY-CURVE-2** (`:415`): does the response to cost match the response to price, and does it last? | Split margin; lags; curved fit | Not a pass or fail (`:433`) | `76d6f7e` | Written after SUPPLY-CURVE's result was known, as it says (`:420`). Before these fits | Cost part 0.43, price part 0.48, difference −0.05 (−0.74 to 0.64). Lags sum 0.40 (notebook 21, Findings 7-9) |

**Judging rules** (`docs/guide/CORE_QUESTION.md:30-40`): these were written after Arizona's results existed, and the
file says so (`:37`). (Verified)

All rows (Verified), except "Ran before set?" for PRECEDENT-EVENTS and SB9-UPTAKE. Those rest on the entry's own
known-before statement. (Unverified beyond the commit order)

---

## 6. Data inventory

Raw data is git-ignored (`.gitignore:62`). It is downloaded by `scripts/get_data.sh` and logged in
`data/raw/download_log.tsv` (291 lines). No dataset needs an account or payment. Licence wording is quoted from
`config/datasets.yaml` at the line given. Sizes are on-disk folder sizes; where two datasets share a folder, the size
is the folder's. (Verified)

| # | Dataset | Source | Vintage | Download | Account | Licence (line) | In the repo | Personal data |
|---|---|---|---|---|---|---|---|---|
| 1 | Building Permits Survey, places | Census | 2010-2025 | Scripted | No | Public domain (`:24`) | Ignored, 47 MB | No |
| 2 | Building Permits Survey, counties | Census | **Listed 2010-2025; 26 files on disk, 2000-2025** | Scripted | No | Public domain (`:33`) | Ignored, 9.4 MB | No |
| 3 | ACS 5-year | Census | 2020-2024 | Scripted | No | Public domain (`:42`) | Ignored, 98 MB | No |
| 4 | Rural-Urban Continuum Codes | USDA ERS | 2023 | Scripted | No | Public domain (`:51`) | Ignored, 616 KB | No |
| 5 | Gazetteer places | Census | 2024 | Scripted | No | Public domain (`:60`) | Ignored, 6.3 MB | No |
| 6 | Arizona city and town data | League of Arizona Cities and Towns | At access | Scripted | No | **"No licence stated"**, "for your use" (`:69`) | Ignored, 80 KB | No |
| 7 | Mesa permits (ADU candidates) | City of Mesa | At access | Scripted | No | Open, no restrictions (`:79`) | Ignored, 1.3 MB (folder) | Names and addresses dropped at download (`docs/DATA_PROVENANCE.md:79`) (Unverified this run) |
| 8 | Tempe permits (ADU candidates) | City of Tempe | At access | Scripted | No | **CC BY 4.0, "credit the City of Tempe"** (`:89`) | As 7 | As 7 |
| 9 | Survey of Construction microdata | Census | 2023-2025 | Scripted | No | Public domain (`:99`) | Ignored, 20 MB | No |
| 10 | Residential land prices | FHFA | June 2024 file | Scripted | No | Federal work, "cite the paper" (`:108`) | Ignored, 18 MB | No |
| 11 | Primary Mortgage Market Survey | Freddie Mac | Weekly since 1971 | Scripted | No | Attribution, without altering (`:117`) | Ignored, 216 KB | No |
| 12 | Housing Element APR, Table A2 | California HCD | All years | Scripted | No | **"No licence specified"** (`:126`) | Ignored, 84 MB | Names and addresses dropped (Unverified this run) |
| 13 | Seattle housing permits | City of Seattle | 1990 on | Scripted | No | PDDL (`:135`) | Ignored, 6.1 MB | Addresses dropped (Unverified this run) |
| 14 | us-atlas boundaries | Bostock, from Census | 3.0.1 | Scripted | No | ISC (`:144`) | Ignored, 936 KB | No |
| 15 | Maricopa Residential Master | Maricopa Assessor | Current tax year | Scripted | No | **"No licence stated"**, "as is" (`:153`) | Ignored, 37 MB | Owners dropped; parcel numbers keyed (Unverified this run) |
| 16 | Rental Housing Finance Survey | Census and HUD | 2024 | Scripted | No | Public domain (`:163`) | Ignored, 9.3 MB | No |
| 17 | HMDA loan records | FFIEC and CFPB | 2022-2025 | Scripted | No | Public domain (`:172`) | Ignored, 34 MB | Applicant fields dropped (Unverified this run) |
| 18 | Maricopa sales affidavits | Maricopa Assessor | All recorded sales | Scripted | No | **"No licence stated; used for non-commercial research only"** (`:183`) | Ignored, 113 MB | Buyers' and sellers' names dropped (Unverified this run) |
| 19 | Pima sales affidavits and summaries | Pima Assessor | 2022-2027 | Scripted | No | **"No licence stated; used for non-commercial research only"** (`:192`) | Ignored, 14 MB | Parcel numbers keyed (Unverified this run) |
| 20 | Maricopa Land Components | Maricopa Assessor | All parcels | Scripted | No | **As 18** (`:201`) | Ignored, **273 MB** | Parcel numbers keyed (Unverified this run) |
| 21 | Pima land values and cost tables | Pima Assessor | Tax year 2027 | Scripted | No | **As 19** (`:210`) | Ignored, 15 MB | Appraisers' contacts dropped (Unverified this run) |
| 22 | HUD Small Area Fair Market Rents | HUD | FY2026 | Scripted | No | Public domain (`:219`) | Ignored, 6.5 MB | No |
| 23 | Zillow Observed Rent Index | Zillow | 2015 on | Scripted | No | Free use with attribution, under Zillow's terms (`:227`) | Ignored, 436 KB | No |
| 24 | QCEW, construction | BLS | 2024-2025 | Scripted | No | Public domain (`:235`) | Ignored, 16 KB | No |
| 25 | ICC Building Valuation Data | ICC | February 2023 | Scripted | No | **ICC's copyright; "no licence stated"; ratios only** (`:243`) | Ignored, 340 KB | No |
| 26 | NAHB Cost of Constructing a Home | NAHB | 2024 survey | Scripted | No | **NAHB's copyright; "no licence stated"; shares only** (`:251`) | Ignored, 616 KB | No |
| 27 | Arizona TPT rate table | Arizona Department of Revenue | Effective 2026-11-01 | Scripted | No | Public record (`:259`) | Ignored, 408 KB | No |

**Flags** (Verified):
- **Non-commercial use:** 4 of 27 datasets are recorded as "used for non-commercial research only" (18-21). These are
  the brief's non-commercial flag.
- **No licence stated:** 7 of 27 (6, 12, 15, 18-21). Two more carry a publisher's copyright with no licence (25, 26).
- **Attribution required:** Tempe (CC BY 4.0), Freddie Mac, Zillow and FHFA ("cite the paper"). `NOTICE` lists
  "[none]" under third-party attributions (`NOTICE:17`). Whether data credits belong there is a question (section 15).
- **Paid or account-only:** none of 27.
- **Committed files over a few megabytes:** none. The largest tracked file is `notebooks/12_scenarios.ipynb`, 712 KB.
- **Tracked data-like files:** `config/blind/scottsdale_counts.csv` (10 lines of yearly counts, no records) and the
  site data in `design/mockups/v5/data/`.
- **Reference PDFs:** 94 files under `docs/references/`, of which 5 are tracked (the index files and notes). The rest
  are local only (`.gitignore:70`).

---

## 7. Arizona blind-test ledger

No permit record file was opened, only names, dates, git history and code. The Scottsdale counts file was read: it is
a committed table of yearly counts made with the table's own count queries, not records (`config/blind/README.md`).
(Verified)

### 7.1 Arizona permit data files

| File | Tracked? | Date | Opened by this audit? |
|---|---|---|---|
| `data/raw/az_city_permits/mesa_adu_candidates.csv` | No (ignored) | File date 2026-11-09 20:44 | No |
| `data/raw/az_city_permits/tempe_adu_candidates.csv` | No (ignored) | File date 2026-11-09 20:44 | No |
| `config/blind/scottsdale_counts.csv` | Yes | Header only at `401d503` (2026-12-04 00:47). 2022-2024 counts at `4e6bcef` (2026-12-09 00:56). 2025 and 2026-to-date at `8b67083` (2026-12-09 21:07) | Read (counts, not records) |
| Census place and county permit files (all Arizona places, all housing types) | No (ignored) | In `download_log.tsv` | No |

A name search of the working folder (excluding `.git`, `private/` and `.venv`) found no Phoenix, Tucson, Queen Creek,
Flagstaff or Scottsdale permit data file. It found only reference PDFs, two notebooks named for a city, and one
planning note on Phoenix fees. (Verified)

### 7.2 Code that reads these files

| File | What it does | First commit |
|---|---|---|
| `scripts/fetch_az_adu_permits.py`, `src/housing_model/ingest/adu_permits.py` | Download and clean Mesa and Tempe | `fcb8745`, 2026-11-09 (per the November 22 audit; Unverified here) |
| Notebooks 3, 7, 8, 20 and 28 | Mesa and Tempe ADU rates, sizes and counts, and the event study around HB 2720 (notebook 28, first committed `be781aa`, 2026-12-09) | `git grep` (Verified) |
| `design/build_dashboard_data.py` | Mesa and Tempe counts for the site; `blind_test` (`:412`) reads `scottsdale_counts.csv` | (Verified) |
| `src/housing_model/blind.py`, notebook 25, `tests/test_predictions.py:71-110` | Make the Scottsdale prediction and score it | `347cc28`, 2026-12-03 (Verified) |
| `tests/test_notebooks.py:134` | Fails if a notebook reads blind-test records; it passed | (Verified) |

### 7.3 Each Arizona city

| City | Post-law permit data examined? |
|---|---|
| Mesa, Tempe | **Yes.** They tune the ADU rate and cannot test it (notebook 28 says so). (Verified) |
| Scottsdale | **Yes, after the rule.** Counts for 2022-2026 to date, made by the team member who counted, without the model's prediction in front of him (`preregistration.yaml:249-250`). The entry discloses that his AI assistant had read the draft prediction earlier (notebook 25, Limits). (Verified) |
| Phoenix | **Yes, before any rule:** "dropped because our notes had already seen its counts" (`preregistration.yaml:189-190`). No Phoenix permit file is in the repository. Pool-permit records were looked at and not saved (`docs/DATA_PROVENANCE.md:80`). (Verified) |
| Tucson | No permit file in the repository. The ZIP test reserves its permit locations until ZIP scores are committed (`preregistration.yaml:303-307`). (Verified for files; whether anyone has seen counts is Unverified) |
| Other covered cities | Screened from zoning codes and permit-type names only (`docs/BLIND_TEST_CITY_SCREEN.md:3-5`). (Verified that the document says so) |

**Predictions file:** the prediction is committed in the pre-registration entry and recomputed by `blind.py`. Its
first commit (`347cc28`, 2026-12-03 23:27) comes before every Scottsdale count (2026-12-09). (Verified)

---

## 8. Dashboard: real versus placeholder numbers

**Status labels:**
- **Real** means read from model data at page load.
- **Real (typed)** means typed into page text, matching a notebook's Findings.
- **Placeholder** means illustrative.
- **Untraced** means no source was found.

| Number on screen | Where | Traces to | Status |
|---|---|---|---|
| Arizona baseline and the three reforms' low, central and high values (table in section 4.2) | Home, Research, Research 2, Simulator (`drawResults`, `pages.js:134`; `research.js:550`) | `scenarios.js` state `04` | Real (Verified data source; `test_no_result_figure_is_typed_in_page_code` passed) |
| Fee cut's cost per added unit | `core.js:234` (the simulation's middle) | `scenarios.js` `simulation.fee_net_per_unit.p50` = $1,195,182 | Real (Verified) |
| Drivers ("moves this result most") | Home, Research 2 | `simulation.drivers` | Real (Verified) |
| Blind test: 123, 105.67, 17.33, 20.3-50.8 | Home `#hrx-blind`, Audit, Research 7.6 (`core.js:179`) | `site.js` `SITE.blind` | Real (Verified) |
| Terner comparison: about 590 a year; about 300 more (51%) | `pages.js:162-164` | R55, Terner's published brief (`docs/references/references.yaml:110`) | Real (typed, from a third-party publication) (Verified against the reference note; PDF not re-read) |
| $10,600 / $12,500 / $16,300 fees; $35,200-$39,400; $2,760 and $1,990 | `research.js:42,271,272` | Notebook 19 Findings | Real (typed) (Verified: each string is in notebook 19's text) |
| 9,000 to 42,000; $370-$2,300; $29,000-$99,000; $3,240; 3,144 counties; 1,400 | `research.js:25-39` | Notebooks 4, 5, 9, 15 and 1 | Real (typed) (Verified the same way) |
| 1,053 counties; −0.11 (−0.87 to 0.65) | `research.js:335` | Notebook 21 Findings 1-2 | Real (typed) (Verified) |
| "Illustration, not an estimate": what an added unit uses up, on the $50,000 benchmark | `research.js:355` | Computed from `Z.fee.benchmark`; it says the assumption is not sourced | **Placeholder, labelled as such** (Verified) |
| $50,000 benchmark fee; $25,000 after the cut | `core.js:194`; `scenarios.js` `fee.benchmark` | Challenge text (stored in `scenarios.js` as `challenge`) | Real (Verified against the stored text; Handbook not re-read) |
| "A fee cut works better aimed than across the board" | `research.js:430` | The per-unit figure is Real. The claim that an aimed cut works better is not computed in any notebook. Notebook 19 (cell 16) covers only which fee type is cut | **Untraced claim** (Verified) |
| "3,050 extra permits" | — | **Not found** in v5 or any live file | Not found (Verified) |
| "2,500" | `policy.js:79` | The step of the ADU "Rules apply to cities over" dial, not a result | Not the brief's figure (Verified) |

The brief's stop condition did not apply: no number was found whose status was unclear. The heading at
`research.js:430` is a claim, not a number, so it is reported here and in section 15. (Verified for the numbers
listed; not every label on every screen was traced.)

---

## 9. Licence audit

Licences were read from installed package metadata in the device's Python. They cover `requirements.txt`'s 8 pins and
every package they require: 50 names, one of which, `appnope`, is macOS-only and not installed. JavaScript licences
are from `package-lock.json`: 41 packages. The vendored files carry their licences in `design/mockups/vendor/LICENSE-*`.
(Verified)

### 9.1 Flagged

| Item | Licence | What depends on it |
|---|---|---|
| **None:** no GPL, AGPL, LGPL, MPL or EUPL in the project's tree. No R packages. | — | — |
| `matplotlib` 3.10.9 | Matplotlib licence (PSF-based; classifier "Python Software Foundation License"). Approved by Jacob | Notebook figures; `src/housing_model/figures.py` |
| `typing-extensions` 4.16.0 | PSF-2.0 | `ipykernel` / `ipython` (notebooks only) |
| `mini-racer` 0.14.1 | ISC. It bundles V8; V8's licence was not read. Approved by Jacob | `tests/test_dials.py`, `tests/test_dependencies.py` (runs page JavaScript in tests) |
| `pexpect` 4.9.0; `ptyprocess` 0.7.0 | ISC (ptyprocess's licence field says "UNKNOWN"; its classifier says ISC) | `ipython` (notebooks only) |
| `pillow` 12.3.0; `cffi` 2.1.1 | MIT-CMU; MIT-0 | `matplotlib`; `pyzmq` |
| 34 npm packages (`d3` 7.9.0 and its parts, `topojson-client`, `us-atlas`) | ISC | The site's charts and maps |
| `robust-predicates` 3.0.3 (npm) | Unlicense | `d3-delaunay` |

These are permissive, but none is on the brief's list (Apache-2.0, MIT, BSD-2, BSD-3). The challenge's README bans
the Unlicense for **submission code** (`README.md:50`). Whether that also covers a vendored dependency is a question
(section 15). (Verified)

### 9.2 Everything else

- **BSD-3 or BSD:** pandas 2.3.3, numpy 2.2.6, contourpy, cycler, kiwisolver, ipykernel, ipython, jupyter-client,
  jupyter-core, matplotlib-inline, pyzmq, psutil, traitlets, comm, pygments, prompt-toolkit, nest-asyncio2,
  pycparser, colorama.
- **BSD-2:** decorator.
- **MIT:** PyYAML, openpyxl, ruff 0.17.5, fonttools, pyparsing, et-xmlfile, debugpy, exceptiongroup, executing, jedi,
  parso, platformdirs, pure-eval, pytz, six, stack-data, wcwidth.
- **Apache-2.0:** asttokens, tornado, tzdata. packaging is Apache-2.0 or BSD-2; python-dateutil is BSD and Apache.
- **npm:** MIT 4, BSD-3-Clause 2.

(Verified)

---

## 10. Rule checks

| Rule | Result | Evidence |
|---|---|---|
| Licence file present and allowed | **Pass** | `LICENSE` is Apache 2.0; `package.json` declares Apache-2.0 (Verified) |
| Large data files committed | **Pass** | The largest of 437 tracked files is 712 KB (Verified) |
| Likely secrets | **Pass (none found)** | A pattern search for cloud keys, GitHub tokens, private keys and password or secret assignments found one hit: `tests/test_challenge_requirements.py:756`, the scanner's own pattern. Only `.env.example` is tracked, with placeholders. This covers only the patterns searched. (Verified) |
| AI-use disclosure | **Pass, with a discrepancy** | `docs/DISCLOSURES.md:9-26`. Line 18 says the full suite runs before every commit (section 13). (Verified) |
| Security features | **Files present; settings Unknown** | `.github/dependabot.yml`, `.github/workflows/codeql.yml`, `.github/codeql/`, `.github/workflows/ci.yml` and `SBOM.json` are present. GitHub settings could not be read (section 2). (Verified) |
| Parts list (SBOM) current | **Pass** | `check_sbom.py` OK (Verified) |
| Repo visibility | **Unknown here** | The team states it is public. (Unverified) |
| Sponsor's name or logo | **Not found on the site** | No sponsor name in `design/mockups/v5/js`, `index.html`, `README.md` or `docs/*.md`. The November 22 audit's `pages.js:149` line is gone. The requirements files quote the rules' sponsor sentence (`docs/challenge-requirements/coverage.yaml:211`). LEGAL-6 is still "to_confirm" (`status.yaml:590-594`). (Verified) |
| Personal data in tracked files | **Pass in the working tree; history holds one** | The email at `planning/plan_v4/notes/2026-11-09_D17_records_requests.md:48`, flagged on November 22, was removed in `473ce3f` (2026-12-04), but commit `590ec9d` still holds it. Remaining addresses are package authors' published emails in `SBOM.json:1` and the challenge administrator's address in `docs/challenge-requirements/` (5 lines). Values not reproduced. (Verified) |
| README Team section | **Placeholder** | `README.md:52-54` (Verified) |
| Data Provenance personal-data section | **Filled, with the template's prompt kept** | The prompt is at `docs/DATA_PROVENANCE.md:75`; the answer follows at `:77-83` (Verified) |
| `NOTICE` | **Template placeholders remain** | "[Project name]", "Copyright [yyyy] [team or author name]", "[none]". The file is `add_only` (`config/template_manifest.yaml:111-112`). (Verified) |
| Pre-commit test hook | **Configured; 11 commits record skipping it** | `git log --grep "without the pre-commit hook"`: 11 commits, 2026-11-22 to 2026-11-24 (Verified) |
| Challenge-requirement statuses | 114 in total: 50 met, 30 partial, 11 to confirm, 10 not started, 4 not met, 9 not applicable | `docs/challenge-requirements/status.yaml` (Verified) |

---

## 11. Undocumented knowledge

| Item | File and line | Documented elsewhere? |
|---|---|---|
| A county counts as "blocked by the law" when the reform newly reaches at least half its lots (`share >= 0.5`), and "pays" when room ≥ 0 | `design/mockups/v5/js/policy.js:410-411` | Not found in `config/parameters.yaml`, `CORE_QUESTION.md` or the decision log by search. (Unverified that it is undocumented) |
| Baseline check: "close" means within 15%; under or over beyond 1.15 or 0.85 | `research2.js:39-40` | Notebook 1 Findings ("within 15% statewide"). (Verified) |
| Chart headroom of 1.15 | `policy.js:889` | Display only. (Verified) |
| Deployment setup (Vercel) | `design/mockups/vercel.json`, `.vercelignore` | **No.** No `.md` file mentions Vercel except the November 22 audit. (Verified) |
| Reference PDFs exist only on Jacob's machine | `docs/references/` (94 files, 5 tracked); `.gitignore:70` | `references.yaml` lists links. (Verified) |
| No notebook 18 | `notebooks/` | Not explained in `notebooks/README.md`. (Verified) |
| Three references marked checked with no date | `docs/references/references.yaml:157-159` (R87-R89: `checked_by: "Jacob"`) | All other checked references carry a date. (Verified) |
| The city screen still says R85-R92 are "not yet checked: do not cite" | `docs/BLIND_TEST_CITY_SCREEN.md:6` | `references.yaml` records them as checked. (Verified) |
| Typed notebook figures on the site | `research.js:25-42, 271-272, 335`; `pages.js:162-164` | Each matches its notebook today (section 8). No test compares site text with notebook text: `scripts/checks/findings.py:1-15` checks Findings against notebook outputs only. (Verified) |
| Local scratch archive | `out/v5.tgz` (ignored) | Not documented. (Verified) |
| Jacob's `.venv` is Python 3.14; this audit ran on Python 3.10, where `pyyaml` is 6.0.4 against the pinned 6.0.3 | `.venv/lib/python3.14`; `requirements.txt` | Not documented. (Verified) |
| Model parameters | `config/parameters.yaml` | Covered by `test_foundation` (passed). (Verified) |

The `private/` folder (team meetings, webinars) was not read, so anything that lives only there is not covered.

---

## 12. Readiness for options A, B and C

The options come from `docs/audit/OPTIONS_NOTE_2026-11-11.md` (locked). The project has taken option C's shape: ADUs
and middle housing from real reforms, with a cost layer for fees (D-111; larger projects set aside, D-054). Effort
figures are **estimates**. The code freeze is 2026-12-11 (Jacob); submission is due 2026-12-16 (brief).

| Option | What exists | What is missing | Effort (estimate) |
|---|---|---|---|
| **A: stay ADU-led** | ADU scenario for every state; Mesa and Tempe precedents; a scored blind test (failed); event studies (notebooks 28, 30) | A second out-of-sample ADU test (the ZIP test, not run) | 1-2 working days, **estimate** |
| **B: full pivot to 30-100-unit projects** | A 5+ unit price floor in `projects.prices_by_type` (`projects.py:205`) | City geography, multifamily feasibility, parking | 10-15 working days, **estimate**; not feasible before the freeze |
| **C: ADUs plus a cost layer** | Built: fees, typical projects, 2-6 units, fee cut with public cost and taxes back, simulation, drivers, supply curve | Requirement statuses not updated (section 13). Items in Jacob's plan document (targeted fee cut, variance shares, builder costs, pooled uptake) are not in the repository | Per the plan: 2 working days, **estimate** |

- **Tucson in Terner's units (homes a year per scenario):** **No, by design.**
  - The model works by county: Pima, not the city of Tucson.
  - Notebook 23 sets the two side by side and explains the differences in place, units counted, method and timing
    (notebook 23 Findings).
  - The page shows Terner's numbers beside the model's (`pages.js:162-164`).
  - Transit and parking are not modelled. Parking is under Next steps (`pages.js:203`); SCN-3 (transit) is "not
    started" (`status.yaml:148`).
  (Verified)
- **Public Arizona cost inputs in the repository or referenced:**
  - construction: Census declared values, Survey of Construction, ICC, NAHB, QCEW;
  - land: FHFA, Maricopa and Pima assessors;
  - rents and values: ACS, HUD SAFMR, Zillow;
  - lenders' values: HMDA;
  - operating costs: RHFS;
  - interest rates: Freddie Mac;
  - fees: Phoenix, Tucson and Mesa schedules;
  - taxes: ADOR TPT table and notebook 10.
  (Verified, from `config/datasets.yaml`)
- **Terner code or data used:** no code or data files. Numbers from Terner's published brief are typed into the page
  (`pages.js:162-164`; R55 at `references.yaml:110`; R57 at `:112`). The brief's terms were not checked. (Verified)

---

## 13. Discrepancies found

| What disagrees | Value 1 | Value 2 | Gap |
|---|---|---|---|
| Sensitivity and drivers requirements | `status.yaml:654-820`: JUDGE-T4, JUDGE-M3, JUDGE-P1 and JUDGE-P2 are "not_met", no evidence, `as_of 2026-11-13` | The site shows drivers (`simulation.drivers`), a sensitivity table (`assemble.py:455`) and supply-response checks (`assemble.py:418-425`) | 4 statuses, 27 days old |
| Statuses the test run says now pass | `status.yaml`: AVOID-5 (`:202-203`) and DEL-5 (`:422-423`) are "partial"; TG-44 is "partial" (`template_guidance.yaml:491-496`) | Unit test run: "these checks now pass" | 3 statuses |
| Tests before every commit | `docs/DISCLOSURES.md:18`: "The full test suite runs before every commit" | 11 commit messages say "commit made without the pre-commit hook" (2026-11-22 to 11-24) | 11 commits |
| County permit years | `config/datasets.yaml` and `docs/DATA_PROVENANCE.md:12`: 2010-2025 | Disk: 26 files, `co2000a.txt` to `co2025a.txt`; `parameters.yaml:41`: "county files from 2000" | 10 years |
| Whether pre-registration is confirmed | `preregistration.yaml:21`: `confirmed: null`; LOO-PRECEDENT, TERNER-FEE and SUPPLY-CURVE say "not yet confirmed" (`:38, :72, :101-102`) | BLIND-SCOTTSDALE confirmed in writing by Jack (`:249-250`); D-156 and D-170 adopted results under these entries | Entry-level confirmations missing for 3 entries; file-level confirmation missing |
| TERNER-FEE as written and as run | `preregistration.yaml:68-82`: Phoenix, Tucson, Flagstaff from the Simulator Visualization, converted to an implied response against 0.3-1.6 | Notebook 23: Tucson only, from the brief (R55); no implied response and no 0.3-1.6 verdict | 2 cities and the conversion |
| Reference check status | `docs/BLIND_TEST_CITY_SCREEN.md:6`: R85-R92 "not yet checked: do not cite" | `references.yaml`: all 55 AI-found references have `checked_by`; R85, R86, R90, R91 and R92 dated 2026-12-10 | 8 references |
| Fee cut's middle | `scenarios.js` fee `central`: 4,672 | Notebook 21 Finding 5 and `simulation.supply_checks` "measured" p50: 4,752 | 80 units |
| Fee cut's net cost per added unit | `scenarios.js` fee `net_per_extra_home`: $1,222,265 | `simulation.fee_net_per_unit.p50` (what pages show, `core.js:234`): $1,195,182 | $27,083 |
| A targeted fee cut | `research.js:430`: "A fee cut works better aimed than across the board" | No notebook computes an aimed cut (search of `notebooks/` and `src/`) | Claim without a computation |
| Number of notebooks | 29 files, numbered to 30 | No notebook 18 | 1 number |
| PyYAML version | `requirements.txt`: 6.0.3 | Device Python: 6.0.4 | Patch version (device only) |

---

## 14. Could not verify

| Item | What would settle it |
|---|---|
| Whether every notebook still runs top to bottom (`RunTests`) and whether `bash scripts/test.sh` passes end to end | Run `bash scripts/test.sh` in a terminal (about 4-5 minutes) |
| GitHub secret scanning, push protection, Dependabot alerts, CodeQL results; repo visibility; whether the 3 Dependabot branches have open pull requests | Jacob checks Settings → Code security and the Pull requests tab, or grants GitHub access |
| Licences in Jacob's macOS `.venv` (Python 3.14; versions may differ) | List installed package licences there |
| V8's licence inside `mini-racer` | Read the wheel's bundled licence files |
| That personal fields are dropped at download for each Arizona and California file | Read the ingest code for each against its file's columns; not done, to keep permit records unopened |
| Whether anyone has seen Tucson ADU permit counts | Ask the team |
| Whether the 0.5 "blocked" threshold is recorded anywhere | Jacob confirms or points to the decision |
| Whether the three author identities are one person | Check the commit emails |
| Data terms of the 7 sources with no licence stated | A person reads each terms page |
| Terner's terms for its brief and simulator | A person reads Terner's terms |
| The challenge Handbook's $50,000 benchmark wording | A person rereads the Handbook page |
| Anything recorded only in `private/` | A team member reviews it; not read by this audit |

---

## 15. Questions for the team

1. **Requirement statuses.** Who updates JUDGE-T4, JUDGE-M3, JUDGE-P1 and JUDGE-P2 (marked not met on
   November 13), and AVOID-5, DEL-5 and TG-44, which the tests say now pass?
2. **Pre-registration.** Should Jacob confirm `config/preregistration.yaml` as a file, and confirm LOO-PRECEDENT,
   TERNER-FEE and SUPPLY-CURVE in writing, before submission?
3. **TERNER-FEE.** Run it as written (Phoenix, Tucson, Flagstaff, converted), or record that notebook 23 replaced it?
4. **The targeted fee-cut claim** (`research.js:430`). Back it with a computation, or reword it before the freeze?
5. **Disclosure.** Reword `docs/DISCLOSURES.md:18` to match the 11 commits made without the hook, or leave it?
6. **County permit years.** Which is right for the write-up: 2000-2025 or 2010-2025?
7. **NOTICE and attributions.** The template placeholders remain and the file is `add_only`. Should data credits
   (Tempe's CC BY 4.0, Freddie Mac, Zillow, FHFA) and the vendored d3, topojson and us-atlas notices be added under
   "Third-party attributions"?
8. **Non-listed permissive licences.** Are ISC, PSF-2.0, MIT-CMU, MIT-0 and the Unlicense (`robust-predicates`, inside
   vendored d3) acceptable under the challenge rules?
9. **Non-commercial assessor data.** Four datasets are recorded as "non-commercial research only". Is that compatible
   with the challenge's open-licence and reuse rules?
10. **README Team.** Each person writes their own line at `README.md:52-54`; by when?
11. **History.** Commit `590ec9d` still holds the city email removed on December 4. Leave it, or clean history? This
    needs Jack's approval.
12. **City screen document.** Update `docs/BLIND_TEST_CITY_SCREEN.md:6` now that R85-R92 are checked, and add dates
    to R87-R89?
13. **Deployment.** Should the Vercel setup be written down in the repository?
