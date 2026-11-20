# HousingCast status audit, November 20, 2026

Written by Claude (Cowork) for Jacob, following `docs/audit/AUDIT_BRIEF.md`.

This audit is read-only. No code, data or config was changed during it. Every claim about the code cites a
file and line, and each claim is marked:

- **(Verified):** checked directly during this audit.
- **(Unverified):** inferred, not checked.

**About the brief.** It was written on November 11 for the plan of that time: a causal forest trained on
California ADU reforms. The project has since changed to "Plan E", one cost engine for every reform
(`planning/decision_log.md`, D-111). This audit answers every question the brief asks. Where a question is
about something that no longer exists, the audit says so and reports what replaced it.

**About this file.** It replaces an earlier version written today against commit `34aec7a`. Before this
audit, at Jacob's request, six fixes that came out of that version were committed as `b40ec2d`. This audit
covers `b40ec2d`. It also corrects two statements in the earlier version:

- **Which commits say tests were run in parts:** the earlier version gave commit `5bc5cc9` as an example; it
  is not one.
- **The count of counties where a new house pencils:** the earlier version said "7 of 15". Section 13 gives
  both counts.

---

## 1. Summary

1. **There is a working, tested model.** It forecasts homes permitted under current law for every U.S. county
   and state. On top of that it adds three of the challenge's five scenarios: ADUs (backyard homes), missing
   middle (2 to 6 homes on a lot) and a 50% fee cut. It runs with state law for Arizona and New Mexico, and
   from national data alone for the other states. (Verified, sections 4 and 8)
2. **The machine-learning plan is gone.** No causal forest, double machine learning, boosted trees or
   regularized regression exists in the code, so the GPL risk from R's `grf` package does not apply.
   (Verified, section 4)
3. **Arizona's headline results** for 2026 to 2030, central estimate (low to high):
   - Baseline: about 282,600 homes permitted.
   - Fee cut: +15,530 (4,660 to 24,850), with about $430,000 of fees forgone for each extra home.
   - Missing middle: +5,240.
   - ADUs: +1,080.

   Every number on the dashboard traces to the model's output files or to a notebook. (Verified, section 8)
4. **The tests pass, with one known gap.** In the working folder, every part of the test command passes:
   292 tests, the style check and all repository checks. From a fresh copy, the test command fails at one
   step, because it needs the organizers' two PDF rule documents. Those are deliberately not committed, and
   the README says so. (Verified, section 2)
5. **No banned licence remains.** None of the 40 Python packages that setup now installs carries a licence
   the challenge bans. The two MPL-2.0 packages found earlier today were removed in `b40ec2d`. (Verified,
   section 9)
6. **The Arizona blind test is not set up.** The only live hypothesis (`ADU-CHECK`) has no test, measure or
   pass mark, and no predictions file exists. Mesa's and Tempe's permit data have been examined since
   November 9. (Verified, sections 5 and 7)
7. **Biggest remaining risks:**
   - The Disclosures file says the full test suite runs before every commit, but at least 4 of 205 commits
     were made after running it in parts with the pre-commit check skipped.
   - The SBOM (the list of every package the project depends on, exported from GitHub) is out of date.
   - Placeholder text is still in the README's Team section and in three sections of the Data Provenance
     file, which must be filled by the December 10 freeze.
   - The fee cut's two biggest inputs come from a handful of studies, and one of them is missing from the
     dashboard's sensitivity table (the table of which inputs move each result most).

   (Verified, sections 10, 11 and 13)

---

## 2. How this audit was made

- **Date:** November 20, 2026. (Verified)
- **Branch and commit:** branch `audit/status-2026-11-20`, latest commit `b40ec2d` ("Audit fixes: page
  numbers from the model, drop notebook (MPL deps), fill README and Disclosures", November 20, 16:06 UTC).
  (Verified)
- **Working tree:** clean apart from this file. (Verified)
- **Environment:** a Linux virtual machine on Jacob's computer, working on the connected `HousingCast` folder.
  The setup and test commands were run in a throwaway clone at `~/auditcopy2`, outside the repository.
  (Verified)

| Command | Where | Result |
|---|---|---|
| `bash scripts/setup.sh` | fresh clone of `b40ec2d` | **Passed** in 13 seconds: "Setup complete." (Verified) |
| `bash scripts/test.sh` | fresh clone | **Exit 1** after 17 seconds. 292 unit tests ran and passed, 35 skipped because the downloaded data is not in a fresh copy; docstrings OK; 16 datasets OK; 72 references OK. It then stopped because the organizers' two PDFs are missing from `docs/challenge-requirements/source/`. (Verified) |
| Notebook tests (`tests.test_notebooks`) | working folder | 4 tests passed in 146 seconds; together they run all 16 notebooks top to bottom. (Verified) |
| All other unit tests (24 modules) | working folder | 288 tests passed, 28 skipped, 49 seconds. (Verified) |
| `ruff check` and the six repository checks in `scripts/test.sh` | working folder | All passed (provenance, references, requirements, locked files, reviews, template). (Verified) |
| `python3 scripts/checks/check_sbom.py` | working folder | **Does not match.** See section 10. (Verified) |
| Licence scan of installed package details | fresh clone's `.venv` | 40 packages; no banned licence. See section 9. (Verified) |
| `gh api` (the GitHub command-line tool) | cloud | Refused: GitHub access is not enabled for this session. (Verified) |

**Notes on these runs:**

- **The working-folder tests ran on the commit's contents.** They ran on the six changed files minutes before
  `b40ec2d` was committed, and the commit contains exactly those files. (Verified)
- **The full test command was not run in the working folder as one command.** It takes longer than this
  audit's 3-minute limit per command, so its parts were run separately, as listed above. (Verified)
- **Setup was not rerun in the working folder.** It deletes and rebuilds `.venv`, the folder of installed
  packages. (Verified)

---

## 3. Inventory

### 3.1 Layout

| Folder | What it holds |
|---|---|
| `src/housing_model/` | The model (Verified):<br>• `baseline.py`: the current-law forecast<br>• `projects.py`: what a typical project costs and is worth<br>• `scenarios.py`: extra homes from each reform<br>• `assemble.py`: runs everything for each state<br>• also `settings.py`, `proforma.py` and data readers in `ingest/` |
| `notebooks/` | 16 analysis notebooks, `01` to `16`, saved without outputs. (Verified) |
| `design/` | `export_scenarios.py` and `build_dashboard_data.py` write the dashboard's data files. `mockups/v5/` is the live dashboard, `v4/` a frozen older copy, `v6/` a sketch. (Verified) |
| `scripts/` | `setup.sh`, `run.sh`, `test.sh`, `get_data.sh` (downloads every dataset), `build_rough_states.sh`, `serve_dashboard.py`, and `checks/`. (Verified) |
| `config/` | `parameters.yaml` (every assumption, with its source, range and label), `states/`, `reform_events.yaml`, `datasets.yaml`, `preregistration.yaml`. (Verified) |
| `tests/` | 25 test modules. (Verified) |
| `docs/` | The two required write-ups (`MODEL_AND_ASSUMPTIONS.md`, `POLICY_SCENARIO_COMPARISON.md`), plus `DATA_PROVENANCE.md`, `DISCLOSURES.md`, references, agent reviews, audits and the challenge requirements. (Verified) |
| `planning/` | The decision log (D-001 to D-146), plans v1 to v5, expert questions. (Verified) |
| `data/` | Downloaded data, 369 MB, kept out of git (`.gitignore:62`). (Verified) |
| `private/` | Team meetings and webinars, kept out of git (`.gitignore:75`). Not opened by this audit. (Verified) |

### 3.2 Entry points

- **Setup:** `bash scripts/setup.sh`. (Verified)
- **Run:** `bash scripts/run.sh`. It serves the dashboard from Jacob's own computer, starting at `design/mockups/v5/index.html` (`scripts/serve_dashboard.py:46`). (Verified)
- **Test:** `bash scripts/test.sh`. (Verified)
- **Data:** `bash scripts/get_data.sh`. (Verified)

### 3.3 Tests

- **Count:** 292 tests in 25 modules.
  - Working folder: all pass, 28 skipped.
  - Fresh copy: all pass, 35 skipped.

  The skipped tests need downloaded data (Unverified that every skip has that reason). (Verified for the counts)
- **What they cover:**
  - the baseline methods (`tests/test_baseline.py`);
  - project costs and values (`tests/test_projects.py`);
  - the scenario formulas (`tests/test_scenarios.py`);
  - that `assemble.py` matches notebook 12 (`tests/test_assemble.py`);
  - that the dashboard's dials match the model county by county (`tests/test_dials.py:52`, `:62`, `:70`);
  - the data readers;
  - that every notebook runs top to bottom (`tests/test_notebooks.py`);
  - one test for each challenge requirement that can be checked by code.

  (Verified)

### 3.4 Git facts

- **First commit:** `91f0e73`, November 6, 2026, 11:25 a.m. ET, author "JacobColombo", "Initial repository". (Verified)
- **Commits before October 14, 2026, 9:01 a.m. ET:** none, out of 205 commits on this branch. (Verified)
- **Authors:** two spellings, "JacobColombo" (191 commits) and "Jacob Colombo" (14), out of 205. (Verified)
- **Current branch:** `audit/status-2026-11-20`, latest commit `b40ec2d`. (Verified)
- **Remote:** `github.com/JacobColombo4729/HousingCast`. (Verified)
- **Tracked files:** 243. (Verified)

---

## 4. Methods actually built

### 4.1 The methods the brief asks about

| Method | Status | Evidence |
|---|---|---|
| California ADU analysis (357 cities): event study or difference-in-differences (methods that compare places before and after a change) | **Not found in code.** "Event study" appears only in text on the frozen v4 page (`design/mockups/v4/js/pages.js:110`). California data is used now only as a precedent for uptake rates (notebook 6). No list of excluded cities exists. | Search with `git grep` over `src`, `scripts`, `config`, `design/*.py`, `design/mockups/v5/js`, `notebooks`, `tests` (Verified) |
| Causal forest and double machine learning (machine-learning methods that estimate how an effect varies from place to place) | **Not found.** No `grf`, `econml` or `DoubleML` anywhere, and no R files in the repository. Retired by D-111 and D-117 (`config/preregistration.yaml:6-8`). **R's `grf` and its GPL-3 licence are not used.** | Same search (Verified) |
| Gradient-boosted trees and regularized regression | **Not found** in code. | Same search (Verified) |
| Variable selection | **Not found.** | (Verified) |
| The 0.49 correlation | **Not found** outside planning notes and audits; it was not found on November 11 either (`docs/audit/STATUS_AUDIT_2026-11-11.md:41`). | (Verified) |
| Choosing comparison states | **Not found.** The current method has no comparison states. | (Verified) |
| "Target-adaptive" weighting; AI running inside the tool | **Not found in code.** It appears only in the retired hypothesis H6. No AI runs inside the tool; an in-browser assistant was removed (D-123; `scripts/serve_dashboard.py:25`). | (Verified) |
| Similarity check for Arizona places with no close match | **Not found.** | (Verified) |

### 4.2 What is built instead

**The baseline (current law): Working.**
- `baseline.for_state` (`src/housing_model/baseline.py:402`) forecasts each county's homes permitted for five
  years.
- One method is used for every state (`config/parameters.yaml:26`): the county's average over the last three
  years, held steady (D-143).
- `baseline.backtest` (`baseline.py:187`) scored five candidate methods by forecasting from each year
  2009 to 2020 and comparing with what happened. Across every county in the country, the 3-year average missed
  least.
- Each county's range comes from that method's own past misses.
- **Input:** Census Building Permits Survey county files, 2000–2025.
- **Output:** homes a year, by county and building type.
- **Arizona:** about 56,500 homes a year.

(Verified)

**Typical projects ("does it pencil?"): Working.**
- `src/housing_model/projects.py` works out, for each county, what a new house, an ADU and a home in a 2 to 6
  home building cost to build (land, construction, soft costs) and what each is worth.
- Main functions:
  - `anchored_value` (`:151`)
  - `soft_costs` (`:169`)
  - `price_at_least_cost` (`:184`)
  - `prices_by_type` (`:205`)
  - `income_value` (`:246`)
  - `blended_price` (`:267`)
  - `lender_values_by_size` (`:287`)
  - `adu_loan_room` (`:346`)
  - `small_building_ratios` (`:388`)
- **Inputs:** FHFA land prices, builders' declared construction costs, Survey of Construction sales, American
  Community Survey values and rents, lenders' records (HMDA), the Rental Housing Finance Survey and Freddie Mac
  mortgage rates.

(Verified)

**Scenarios: Working.** In `src/housing_model/scenarios.py`:
- **ADUs and 2-6 homes:** lots newly reached × an uptake rate × a ramp (`ramp`, `:19`).
- **Fee cut:** baseline × supply response × the builder's saving ÷ price (`cost_cut_homes`, `:64`).
- **Public cost of the fee cut:** `net_public_cost_of_fee_cut` (`:147`).

`assemble.build` (`src/housing_model/assemble.py:32`) runs everything for each state. It is generated from
notebook 12 and checked against it by `tests/test_assemble.py`. (Verified)

**Uncertainty: Partial, with no random simulation.**
- Ranges come from each assumption's low, central and high values and from the baseline's past misses.
- No random draws exist in `src/`, `design/*.py` or `design/mockups/v5/js/`: a search for `random`, `seed` and
  `Math.random` found none. (Verified)
- `config/preregistration.yaml:22` still records a seed "for every Monte Carlo run", but nothing uses it.
  (Verified)
- The frozen v4 page drew 600 random cases in the browser (`design/mockups/v4/js/model.js:34`). (Verified)

**Combined scenarios: Working, and not added together.** The Simulator shows a "package bracket". Its low end
is the largest single reform and its high end the sum of the reforms. It is labelled "rough, not an estimate"
(`design/mockups/v5/js/policy.js:202-203`). (Verified)

**Cost or pro forma code: Working.**
- `projects.py`, above, does this work.
- `src/housing_model/proforma.py` (`pencil`, `:20`) is used by notebook 5 only.
- `design/build_dashboard_data.py:300` still writes a `typical_homes` object, from an older pricing path, into
  each state file. No dashboard code reads it: a search of `design/mockups/v5/js/` for it found nothing.

(Verified)

---

## 5. Hypotheses and pass marks

The repository has two pre-registration files (written-in-advance tests).

- **Version 1** (`planning/plan_v4/preregistration_v1.yaml`) holds seven hypotheses, H1 to H7. It was retired by
  D-111 and D-117.
- **Version 2** (`config/preregistration.yaml`) is a draft with one hypothesis.

The brief refers to "six" hypotheses; section 13 notes the gap. (Verified)

| Hypothesis | Test | Pass mark | When set | Ran before set? | Result so far |
|---|---|---|---|---|---|
| **H1** (`preregistration_v1.yaml:28`): "Pre-reform conditions predict the post-reform change in permitting across jurisdictions." | Held-out places, 5 folds | "Chosen model MAE <= 0.95 x no-covariate MAE" (`:32`). This is the "5% improvement"; MAE is the average size of a miss. | Commit `2fa293d`, Nov 11 | No model existed to run | Not run; retired |
| **H2** (`:37`): "Relationships estimated in some states predict outcomes in a state the model has not seen." | Leave one state out | "Pooled MAE <= 0.90 x naive MAE, AND the model beats the naive benchmark in at least two thirds of held-out states" (`:41`) | `2fa293d`, Nov 11 | No | Not run; retired |
| **H3** (`:45`): "The model predicts early ADU permitting in Arizona cities covered by HB 2720." | Covered against uncovered cities, 2025 onward | "The measured aggregate change falls inside the model's interval AND has the predicted sign" (`:49`) | `2fa293d`, Nov 11 | Mesa's and Tempe's data were examined on Nov 9, before this pass mark (section 7) | Not run; retired |
| **H4** (`:53`): "Permitting responds most where building is financially feasible." | Thirds of a feasibility index | "Top-tercile response > bottom-tercile response, with a 90% bootstrap interval of the difference above zero" (`:57`) | `2fa293d`, Nov 11 | No | Not run; retired. Notebook 13 later ran a related test that was not pre-registered (D-141). |
| **H5** (`:60`): "A model trained without California predicts California's ADU response after its 2020 laws." | Predict California cities | "Statewide aggregate actual falls inside the model's interval, AND city-level Spearman rank correlation >= 0.30" (`:64`) | `2fa293d`, Nov 11 | No | Not run; retired |
| **H6** (`:67`): "Target-adaptive weighting predicts held-out states better than equal weighting." | Nested leave one state out | "Pooled MAE <= 0.95 x the equal-weight MAE, AND not worse than equal weighting in more than half of held-out states" (`:71`) | `2fa293d`, Nov 11 | No | Not run; retired |
| **H7** (`:74`): "The model predicts no effect where no reform happened." | Fake reforms in Nevada and Idaho | "The model's 80% range for the predicted aggregate effect includes zero in BOTH Nevada and Idaho" (`:79`) | `2fa293d`, Nov 11 | No | Not run; retired |
| **ADU-CHECK** (`config/preregistration.yaml:26-32`): "The cost engine, tuned only on Mesa and Tempe, predicts ADU permits in Arizona cities or years it has not seen." | "To write before the check runs." | `pass: null` (not set) | Drafted Nov 18; `confirmed: null` (`:20-21`) | Not applicable | Not run |

All rows (Verified).

**A related rule.** The baseline's method was first chosen by a rule fixed in advance (D-116, November 17).
It was changed twice after the methods' scores had been seen:
- a fading-trend method was added after an exploratory run showed it would do well in Arizona (D-142);
- the national 3-year average was chosen after the national scores were in (D-143).

Both changes are recorded with their reasons in `planning/decision_log.md`. (Verified)

---

## 6. Data inventory

All raw data is kept out of git (`.gitignore:62`). It is downloaded by `scripts/get_data.sh`, which logs every
file (`data/raw/download_log.tsv`, 267 lines). Licences are quoted from `config/datasets.yaml`, at the line
given. (Verified)

| Dataset | Source | Vintage | Download | Account | Licence | Coverage | In the repo | Personal data |
|---|---|---|---|---|---|---|---|---|
| Building Permits Survey, places | U.S. Census Bureau | 2010–2025 | Scripted | No | Public domain (`:22`) | 64 files: 4 regions × 16 years | Ignored, 47 MB | No |
| Building Permits Survey, counties | Census | **2000–2025 on disk** (26 files); listed as 2010–2025 (section 13) | Scripted | No | Public domain (`:30`) | Every county | Ignored, 9.4 MB | No |
| American Community Survey, 5-year | Census | 2020–2024 | Scripted | No | Public domain (`:38`) | Every state, county and place; 2 files | Ignored, 98 MB | No |
| Gazetteer places | Census | 2024 | Scripted | No | Public domain (`:46`) | 51 files (50 states + DC) | Ignored, 6.3 MB | No |
| Arizona city and town data | League of Arizona Cities and Towns | At access date | Scripted | No | **"No licence stated"** (`:54`) | 1 file | Ignored, 80 KB | No |
| Mesa permits (ADU candidates) | City of Mesa | At access date | Scripted | No | **"To confirm"** (`:62`) | 1 file | Ignored | Dropped at download (`scripts/get_data.sh:296`) |
| Tempe permits (ADU candidates) | City of Tempe | At access date | Scripted | No | **"To confirm"** (`:70`) | 1 file | Ignored (both cities: 1.3 MB) | Dropped at download |
| Survey of Construction microdata | Census | 2023–2025 | Scripted | No | Public domain (`:78`) | 4 files | Ignored, 20 MB | No |
| Residential land prices | FHFA | 2024 file | Scripted | No | **"No licence stated"** (`:86`) | Counties; 708 of 3,144 have no value (notebook 15) | Ignored, 18 MB | No |
| Primary Mortgage Market Survey | Freddie Mac | Weekly since 1971 | Scripted | No | Attribution, no alteration; **"full terms to confirm"** (`:94`) | 1 file | Ignored, 216 KB | No |
| Housing reports, Table A2 | California HCD | All years | Scripted | No | **"No licence specified"** (`:102`) | 1 file | Ignored, 84 MB | Addresses and names dropped at download |
| Seattle residential permits | City of Seattle | 1990 onward | Scripted | No | PDDL, a public-domain licence (`:110`) | 1 file | Ignored, 6.1 MB | Addresses dropped at download |
| us-atlas map boundaries | Bostock, from Census | 3.0.1 | Scripted | No | ISC (`:118`) | 2 files | Ignored, 936 KB | No |
| Residential master file | Maricopa County Assessor | Current tax year | Scripted | No | **"No licence stated"** (`:126`) | Parcels built 2000 or later | Ignored, 37 MB | Owners' names never written; parcel numbers scrambled one way (`scripts/get_data.sh:424-428`) |
| Rental Housing Finance Survey | Census and HUD | 2024 | Scripted | No | Public domain (`:134`) | 1 file | Ignored, 9.3 MB | No |
| HMDA loan records | FFIEC and CFPB | 2022–2025 | Scripted | No | Public domain (`:142`) | 4 files | Ignored, 35 MB | Applicants' details dropped |

**Flags:**
- **Paid, account-only or non-commercial:** none of the 16 datasets. (Verified)
- **Terms not stated or still to confirm:** 6 of 16 datasets (League, Mesa, Tempe, FHFA, HCD, Maricopa
  Assessor), plus Freddie Mac's full terms. (Verified)
- **Large committed files:** none over a few megabytes. The largest tracked file is
  `design/mockups/vendor/d3-7.9.0.min.js`, 280 KB, out of 243 tracked files. (Verified)

---

## 7. Arizona blind-test ledger

No Arizona permit file was opened for this audit. Only file names, dates, git history and code were used.
(Verified)

### 7.1 Arizona permit data files

| File | Tracked? | Date | Opened by this audit? |
|---|---|---|---|
| `data/raw/az_city_permits/mesa_adu_candidates.csv` | No (ignored) | File date Nov 9, 2026, 20:44 | No |
| `data/raw/az_city_permits/tempe_adu_candidates.csv` | No (ignored) | File date Nov 9, 2026, 20:44 | No |
| `data/derived/az_adu_*.csv` (listed in the Nov 11 audit) | — | No longer on disk; `data/derived/` is empty | No |
| `design/mockups/v4/data/site.js`, field `adu_counts` | Yes | Commit `22d0cfa`, Nov 11 | No |
| Census permit files, which include Arizona places and counties | No (ignored) | In `download_log.tsv` | No |

All rows (Verified). No Phoenix, Tucson or Queen Creek permit file exists: `data/raw/` holds only the two
files above for Arizona cities. (Verified)

### 7.2 Code that reads these files

| File | What it does | First commit |
|---|---|---|
| `scripts/fetch_az_adu_permits.py`, `src/housing_model/ingest/adu_permits.py` | Download and clean the Mesa and Tempe files | `fcb8745`, Nov 9 |
| `notebooks/03_uptake_precedents.ipynb` (lines 13, 82, 85, 88) | Mesa's and Tempe's ADU rates before and after HB 2720; the basis of the central ADU uptake rate | `b6a2dcc`, Nov 17 |
| `notebooks/07_small_building_costs.ipynb` (22, 45, 340, 341) | ADU sizes from Mesa's permits | `0b89d10`, Nov 18 |
| `notebooks/08_rents_by_home_size.ipynb` (13, 35, 189, 190) | Mesa's and Tempe's ADU counts | `7398f7d`, Nov 18 |
| `design/build_dashboard_data.py:331-337` | Mesa's and Tempe's ADU counts for the Evidence tab (`design/mockups/v5/js/views.js:51`) | `1c1f220`, Nov 18 |

All rows (Verified).

### 7.3 Each Arizona city

| City | Post-law permit data examined? |
|---|---|
| Mesa | **Yes.** Its counts set the central ADU rate and appear on the Evidence tab. (Verified) |
| Tempe | **Yes**, as for Mesa. (Verified) |
| Phoenix | The November 11 audit records that ADU-like permits from a partial city layer were counted in a planning note (`planning/plan_v4/notes/2026-11-09_D17_arizona_adu_permit_data.md`). No permit file is in the repository now. (No file: Verified. The earlier count: Unverified; this audit did not open the note) |
| Tucson | As for Phoenix. (Same) |
| Queen Creek | No permit data; a records request is drafted (`planning/plan_v4/notes/2026-11-09_D17_records_requests.md`). (Verified) |
| Every Arizona place | Census counts of all new homes, not ADUs alone, are in every baseline and dashboard file. (Verified) |

**Predictions file.** None exists: no file named `*predict*` was found, and `ADU-CHECK` has no test or pass
mark (`config/preregistration.yaml:28-30`). The file itself says Mesa and Tempe cannot serve as the blind test
(`config/preregistration.yaml:12-13`). (Verified)

---

## 8. Dashboard: real versus placeholder numbers

The live dashboard is `design/mockups/v5/` (`scripts/serve_dashboard.py:46`). Its tabs are Home, Research,
Simulator, Pro Forma, Evidence and About (`design/mockups/v5/js/core.js:36`). In the table, "Real" means the
number traces to the model's output or to a notebook. (Verified)

| Screen | What it shows | Source of its numbers | Status |
|---|---|---|---|
| Home | One tile per reform: extra homes 2026–2030, range, fees forgone per extra home | `design/mockups/v5/data/scenarios.js`, written by `design/export_scenarios.py` from `assemble.build` (`pages.js:11-15`) | **Real** (Verified) |
| Research: Results | Each reform's result and range, public cost, taxes, county map, "which inputs move each result most" | `scenarios.js` (`results.js:93`) | **Real** (Verified) |
| Research: How we calculated | Formulas and sources; the percentages in it | `how.js`; percentages match `config/parameters.yaml` | **Real** (Verified) |
| Research: How we handled outliers | 12 issues; figures 65%, 81%, 390, 22.5% | Typed into `results.js`; match notebook 15's run of Nov 19 | **Real, typed by hand** (Verified) |
| Research: The baseline | Each method's typical miss, Arizona and New Mexico | `state_az.js`, `state_nm.js` (`pages.js:78`) | **Real** (Verified) |
| Research: Is the difference significant? | Arizona under the national method and under its best fit | Typed into `pages.js:83-92`; matches notebook 14, cell 13, run Nov 19 | **Real, typed by hand** (Verified) |
| Research: Costs and response | Where a new house pencils; what the fee cut does; uptake rates | Calculated on the page from `scenarios.js` (`pages.js:94-106`). The "12-20%… 39%" figures are typed (`pages.js:109`) and match notebook 5's text. | **Real** (Verified) |
| Research: Notebook findings | One card per notebook | Typed into `pages.js:113-126`. Every figure checked appears in its notebook's text: 34 and 1,400 (nb 01), 0.66 (02), 2.7 and 0.8 (03), 9,000 to 42,000 (04), $370-$2,300 and $29,000-$99,000 (05), 0.44, 0.63, 600 to 875 (07), $3,240 (09), the tax rates (10). | **Real, typed by hand** (Verified that they appear in notebook text; Unverified that the notebooks' current runs give the same values). Seattle's "roughly tripled" is a paraphrase (section 13). |
| Simulator | Map, year buttons, side panel, reform cards, chart, dials | `state_xx.js`, `scenarios.js`, and formulas on the page (`dials.js`). The dials match the model county by county (`tests/test_dials.py:52-70`). | **Real** (Verified) |
| Simulator, other states | Same, from national data | `data/rough/*.js`, built by `scripts/build_rough_states.sh` | **Real** (Verified) |
| Pro Forma | One county's typical project, line by line | `scenarios.js` (`project.js:36-60`) | **Real** (Verified) |
| Evidence | Precedents: California, Seattle, Portland, Minneapolis; Mesa and Tempe ADUs; published supply responses | `site.js`, field `evidence` (`build_dashboard_data.py:310-350`). Supply responses 1.61, 1.42, 2.11 and 0.3 are typed from references R31 and R32 (`views.js`). | **Real** (Verified that they come from data or cited references) |

**The "3,050" and "2,500" figures.** They do not appear anywhere in the live dashboard: a search of
`design/mockups/v5/js/` found neither. (Verified)
- They were calculated on screen by the frozen v4 page, from an ADU rate of 0.0026 that had no source
  (`design/mockups/v4/js/model.js:159`), and 600 random draws (`model.js:34`).
- The November 11 audit classed them as placeholders (`docs/audit/STATUS_AUDIT_2026-11-11.md:403-405`).
- The v4 page can still be opened through the local server, which serves everything under `/design/mockups/`
  (`scripts/serve_dashboard.py:71-74`). Nothing in v5 links to it.

(Verified)

No number on the live dashboard was found that could not be told apart as real or placeholder, so no stop was
needed under that rule.

---

## 9. Licence audit

### 9.1 Flagged

**None.** None of the 40 Python packages that setup installs from `requirements.txt` carries GPL, AGPL, LGPL,
MPL, EUPL or a non-commercial licence. (Verified from each installed package's details, in the fresh clone's
`.venv`)

The two MPL-2.0 packages found earlier today, `certifi` and `fqdn`, came only with `notebook`, the browser app
for notebooks. It was removed in `b40ec2d` (`requirements.txt:23-26`). (Verified)

Jacob's own working folder may still have them installed, because its `.venv` dates from before the change and
was not rebuilt here. (Unverified)

### 9.2 Licence field blank or unclear

Each of these packages has a permissive classifier (a standard tag that also names the licence):

| Package | Version | Licence field | Classifier |
|---|---|---|---|
| exceptiongroup | 1.3.2 | blank | MIT |
| prompt_toolkit | 3.0.53 | blank | BSD |
| wcwidth | 0.9.4 | blank | MIT |
| ptyprocess | 0.7.0 | "UNKNOWN" | ISC |
| setuptools | 59.6.0 | "UNKNOWN" | MIT |
| numpy | 2.2.6 | a copyright line | BSD |

setuptools and pip come with Python's own virtual-environment tool, not from `requirements.txt` (Unverified).
(Verified for the table)

### 9.3 Everything else

- **Direct Python dependencies** (`requirements.txt`): PyYAML 6.0.3 (MIT), openpyxl 3.1.5 (MIT), pandas
  2.3.3 (BSD-3), numpy 2.2.6 (BSD), ipykernel 7.3.0 (BSD-3), ruff 0.17.5 (MIT). (Verified)
- **Indirect Python dependencies:** every other installed package states MIT, BSD, Apache-2.0, ISC or PSF.
  (Verified)
- **JavaScript** (`package.json`): d3 7.9.0, topojson-client 3.1.0 and us-atlas 3.0.1, all ISC. The first two
  are copied into `design/mockups/vendor/` with their licence files. (Verified)
- **R:** no R code or packages. (Verified)

---

## 10. Rule checks

| Rule | Result | Evidence |
|---|---|---|
| Licence file present and allowed | **Pass** | `LICENSE` is Apache 2.0, as `README.md:47` states (Verified) |
| Large data files committed | **Pass** | Largest tracked file 280 KB, out of 243 (Verified) |
| Likely secrets | **Pass (none found)** | A search of all tracked files for key, token and password patterns, and for AWS and GitHub key formats, found none; only `.env.example` is tracked. This covers only the patterns searched. (Verified) |
| AI-use disclosure | **Pass, with a discrepancy** | `docs/DISCLOSURES.md` now fills every section: AI tools (`:9`), pretrained models (`:38`, none), outside services (`:46`, none at runtime), dependency licences (`:52`), copied code (`:70`). Line 18 says the full test suite runs before every commit; see section 13. (Verified) |
| Security features | **Unknown on GitHub**; files present | Present: `.github/dependabot.yml`, `.github/workflows/codeql.yml`, `.github/workflows/ci.yml` and `SBOM.json` (Verified). Whether secret scanning, push protection and Dependabot alerts are switched on could not be checked: no GitHub access in this session. |
| Parts list (SBOM) up to date | **Fail** | `scripts/checks/check_sbom.py`: `SBOM.json`, exported 2026-11-14, lacks ipykernel, numpy, pandas and ruff, and still lists `@mlc-ai/web-llm` 0.2.86 and `loglevel` 1.9.2, which no manifest uses. This check is not part of `scripts/test.sh`. (Verified) |
| Repo visibility | **Unknown** | No GitHub access |
| Sponsor's name or logo | **Name present; no logo** | The sponsor and the administrator are named on the About tab (`design/mockups/v5/js/pages.js:135`), the frozen v4 page (`design/mockups/v4/js/pages.js:203`), and on plan title pages (`planning/plan_v1/Arizona_Housing_Reform_Plan.tex:135`, `planning/plan_v3/plan_v3.tex:144`, `planning/plan_v4/plan_v4.tex:151`, `planning/plan_v5/plan_v5.tex:165`). No image files are tracked. Rule LEGAL-6 (no unauthorized use of the sponsor's name or logo) is marked "to_confirm" (`docs/challenge-requirements/STATUS.md:94`). (Verified) |
| README filled in (beyond the brief's list) | **Partial** | Title, description, scenarios and data are filled (`README.md:1-11`, `:33-35`). The Team section is still the template's placeholder (`README.md:53`). (Verified) |
| Data Provenance filled in (beyond the brief's list) | **Partial** | Template placeholders remain at `docs/DATA_PROVENANCE.md:38` (cleaning), `:42` (limitations) and `:46` (sensitive data). They fail the template check from the feature freeze, 2026-12-10 (`config/template_manifest.yaml:22`). (Verified) |
| Personal data in tracked files | **Flagged** (Jacob chose "file and line only") | `planning/plan_v4/notes/2026-11-09_D17_records_requests.md:48` holds a city government email address whose name part may be a person's. The value is not reproduced here. (Verified) |

---

## 11. Undocumented knowledge

| Item | Where | Documented elsewhere? |
|---|---|---|
| Counties whose recent homes are mostly in one category, such as mobile homes, use the state's value. The rule is `B25127_E009 / B25127_E003 <= 0.5`. | `src/housing_model/assemble.py:125` | In notebook 5's text and commit `0a94965`. The 0.5 is not in `parameters.yaml`. (Verified) |
| Soft-cost sensitivity cases `(0.2, SOFT, 0.35)` | `assemble.py:169` | They match `soft_cost_share`'s low and high in `parameters.yaml`, but are typed into the code rather than read from it. (Verified) |
| The sensitivity table's fee-cut row covers only "supply response (0.3 / 1.6)". It has no row for the share of the saving that goes into land prices. | `assemble.py:295` | The write-ups call that share one of the fee cut's two biggest inputs (`docs/POLICY_SCENARIO_COMPARISON.md:46`). (Verified) |
| Builders' declared costs under half the state's value are replaced: `< 0.5 *` | `assemble.py:147` | Yes, D-145. (Verified) |
| A county is shown as "law blocks it" when the reform reaches at least half its lots | `design/mockups/v5/js/policy.js:335` | In the map key and D-143. (Verified) |
| The map's fixed colour steps: 1, 2.5, 5 and 10% | `policy.js`, `STEPS` | Only in commit `5bc5cc9`'s message. (Verified) |
| Counties with under 100 homes in 2025 are hatched on the map | `policy.js`, `SMALL` | Yes, in Research's outlier table. (Verified) |
| "The builder's margin moves the fee cut about 2%" | `docs/MODEL_AND_ASSUMPTIONS.md:78` | **No notebook.** It came from the methods reviewer's chat summary on Nov 19; the review file holds no match for its figures (`docs/reviews/2026-11-19/methods-reviewer.yaml`). (Verified) |
| Land-price share: "about 19,400 at 0 and 3,880 at 0.8" | `docs/POLICY_SCENARIO_COMPARISON.md:46`; `MODEL_AND_ASSUMPTIONS.md:78` | Worked out by proportion, since the fee cut scales with one minus the share; no notebook cell computes it. (Verified) |
| Tests run in parts, with the pre-commit check skipped, because the whole suite takes longer than the tool's time limit | Commit messages of `d0e344b`, `46817f6`, `783da50` and `b40ec2d` (4 of 205 commits) | Only in those messages. Whether other commits also skipped the check is not recorded. (Verified for the 4; others Unverified) |
| Manual step: the organizers' PDFs must be put in `docs/challenge-requirements/source/` for the local test command to pass | — | Yes, in the README's environment note (`README.md:27`) (Verified) |
| Manual step: rough states are rebuilt by hand, in batches, when the model changes | `scripts/build_rough_states.sh` | The script exists; when to run it is not written down. (Unverified) |
| Manual step: the SBOM is exported from GitHub by hand | `scripts/checks/check_sbom.py:12` | In that script's header only. (Verified) |
| `typical_homes` is written to each state file, but nothing reads it | `design/build_dashboard_data.py:300` | No. (Verified) |
| A seed for random draws is recorded but unused | `config/preregistration.yaml:22` | No. (Verified) |

---

## 12. Readiness for options A, B and C

The November 11 options were:
- **A:** stay ADU-led.
- **B:** pivot to 30 to 100-unit projects.
- **C:** ADUs learned from real reforms, plus a simple cost layer.

On November 17 the team chose Plan E, one cost engine for every reform (D-111). It is closest to C, but without
the part learned from reforms. (Verified)

| | What exists | What is missing | Effort |
|---|---|---|---|
| **A** | ADU uptake rates from Mesa, Tempe, California and Seattle (notebooks 3 and 6); the ADU scenario | A model of ADU response learned from reforms; a blind test (section 7) | Estimate: 8 to 12 working days |
| **B** | Apartments appear only as one of the fee cut's building types (D-145) | Costs and values for large buildings; their land, financing and approvals; a transit-density scenario | Estimate: 10 to 15 working days |
| **C / Plan E** | **Built:** baseline, typical projects, three scenarios, dashboard, write-ups | A blind ADU check, the parking scenario (open question O-18), city-level results | Estimate: 3 to 5 working days for parking; 2 to 3 for the ADU check, once a new city's data arrives |

**Tucson in Terner's units (homes per year under each scenario): not yet.**
- The model reports by **county**. It gives Pima County, which contains Tucson, in homes permitted per year for
  each scenario.
- Places are used only to apply state law's city-size limits (`assemble.py:102-116`).
- City results would need city baselines and city costs.

(County level: Verified. Effort: Unverified)

**Public Arizona inputs for a cost layer already in the repository** (Verified):
- **Building costs:** Census declared costs and the Survey of Construction.
- **Rents:** American Community Survey.
- **Land values:** FHFA.
- **Interest rates:** Freddie Mac.
- **Fees:** Phoenix impact-fee tables (reference R40) and the challenge's $50,000 benchmark.
- **Lenders' values:** HMDA.
- **New-home sales:** Maricopa Assessor.

**Terner code or data: none used.** Terner's simulator is listed only as a tool to compare against (reference
W3, `docs/references/references.yaml:100`). A search of `src`, `design` and `notebooks` for "terner" found only
text mentions. (Verified)

---

## 13. Discrepancies found

| What disagrees | Value 1 | Value 2 | Gap |
|---|---|---|---|
| The test check before every commit | `docs/DISCLOSURES.md:18`: "The full test suite runs before every commit (a pre-commit hook)" | 4 of 205 commit messages say the tests were run in parts and the commit made without the hook (`d0e344b`, `46817f6`, `783da50`, `b40ec2d`) | At least 4 commits |
| Counties where a typical new house pencils | The earlier version of this audit: "7 of 15" | `scenarios.js`, county figures: sells above cost in 7 of 15; also clears the 15% builder margin (`config/parameters.yaml:75-76`) in 5 of 15. The Research page now shows both (`pages.js:96-100`). | 7 or 5, depending on whether the margin counts |
| County permit files' years | `config/datasets.yaml` and `docs/DATA_PROVENANCE.md`: "2010-2025" | `scripts/get_data.sh:70` and disk: 2000–2025 (26 files) | 10 years |
| Number of hypotheses | The brief: "six" | `preregistration_v1.yaml`: seven (H1–H7) | 1 |
| Inputs that move the fee cut most | Write-ups: the land-price share is one of the two biggest (`POLICY_SCENARIO_COMPARISON.md:46`) | Dashboard sensitivity table: only the supply response (`assemble.py:295`) | One input missing on screen |
| Random simulation | `config/preregistration.yaml:22`: a seed "for every Monte Carlo run" | No random draws in the model or the live dashboard | Seed unused |
| The SBOM against the requirements | `SBOM.json` (Nov 14): 2 Python packages; lists `@mlc-ai/web-llm` and `loglevel` | `requirements.txt`: 6 Python packages; `package.json`: 3 JavaScript packages | 4 missing, 2 extra |
| Seattle's ADUs after 2019 | Research findings card: "roughly tripled" (`pages.js:117`) | Notebook 4's text: about 250 a year in 2017-2018, about 900 a year from 2022 | 3 times against about 3.6 times |

---

## 14. Could not verify

| Item | What would settle it |
|---|---|
| Whether GitHub secret scanning, push protection, Dependabot alerts and CodeQL are on, and whether the repository is public | Jacob checks Settings → Code security on GitHub, or grants this session GitHub access |
| Whether `bash scripts/test.sh` passes as one command in the working folder | Run it outside this tool, which has a 3-minute limit per command |
| The earlier Phoenix and Tucson ADU counts | Read the plan v4 note named in section 7.3; this audit did not open it |
| Whether every skipped test is skipped only for missing data | Read the skip reasons in a verbose test run |
| Whether the typed figures on Research's findings cards match the notebooks' current runs (they match the notebooks' text) | Rerun each notebook and compare |
| Whether the email address in the records-request note is a person's or an office's | Jacob checks line 48 of that note |
| The data terms of 6 sources and Freddie Mac's full terms | A person reads each source's terms page |
| The "about 2%" builder-margin figure | Calculate it in a notebook |
| Whether Jacob's working `.venv` still holds `certifi` and `fqdn` | Rerun `bash scripts/setup.sh` there |
| Whether commits other than the 4 named skipped the pre-commit check | Not recorded in git; only the person who committed would know |

---

## 15. Questions for the team

1. **The blind test.** Which Arizona cities or years will the ADU check use, and who sets its pass mark before
   anyone opens that data? Mesa and Tempe can no longer serve.
2. **Disclosure of the test check.** Should `docs/DISCLOSURES.md:18` be reworded to match practice? The other
   choice is to always run the full suite before committing.
3. **The SBOM.** Who exports a fresh SBOM from GitHub? Should `check_sbom.py` become part of the test command?
4. **Personal data.** Should the city email address at
   `planning/plan_v4/notes/2026-11-09_D17_records_requests.md:48` stay in the repository?
5. **The README's Team section.** Who is listed, and has each person agreed to the licence and the Official
   Rules?
6. **Data Provenance.** Who fills the three remaining sections before December 10?
7. **The baseline choice.** It was changed twice after scores were seen (D-142, D-143). Is the team content to
   present this openly, as the decision log does?
8. **The v4 page.** It can still be opened through the local server and shows placeholder numbers. Keep
   serving it, or stop?
9. **The sponsor's name.** Is naming the sponsor on the About tab within rule LEGAL-6, or does it need the
   sponsor's permission?
