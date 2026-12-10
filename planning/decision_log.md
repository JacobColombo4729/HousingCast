# Decision log

**Started:** November 9, 2026 · **Owner:** Jacob · **Type:** running log, newest entries at the bottom of each section

Jacob does all development and makes decisions as the work needs them. Jack and Luke review this log when they are available; changes they ask for are added as **new, dated entries** that reference the entry they change. Entries are never deleted or silently edited, so the log shows how the project got where it is.

**Exception:** pre-registered pass marks and thresholds live in `config/preregistration.yaml` and must be committed before any test runs. Changing them later requires a new entry here saying what changed and why.

## How to add an entry

Copy this block into **Decided**, with the next number:

```
### D-0NN · Short title
- **Date:** YYYY-MM-DD · **Decided by:** Jacob
- **Decision:** what was decided, in one or two sentences.
- **Why:** the main reason.
- **Alternatives considered:** what else was on the table.
- **Reversibility:** easy / moderate / hard, and what undoing it would take.
- **Where:** files, plan sections or commits it affects.
```

Statuses used below: **Decided** (Jacob made or approved it), **Proposed** (recommended in plan v4 or a note, awaiting Jacob's confirmation), **Open** (needs a choice or a number).

---

## Decided

### D-001 · Plan v3 stays unchanged; changes go into new documents
- **Date:** 2026-11-08 · **Decided by:** Jacob
- **Decision:** Plan v3 (`.tex` and `.pdf`) is not edited. Updates go into an addendum and then plan v4.
- **Why:** Plan v3 is the reviewed baseline; revisions should be visible as new versions.
- **Alternatives considered:** editing plan v3 in place (done briefly, then reverted).
- **Reversibility:** easy.
- **Where:** `planning/plan_v3/`, `planning/plan_v4/`.

### D-002 · Third-party PDFs and notes naming people stay out of git
- **Date:** 2026-11-08 · **Decided by:** Jacob
- **Decision:** Third-party reports, challenge documents, the team meeting notes and webinar summaries are git-ignored; sources are listed in `materials/TO_DOWNLOAD.md`. Arizona statute PDFs stay tracked for now.
- **Why:** The repository will be public; redistribution rights are unclear and internal notes name people.
- **Alternatives considered:** committing everything; keeping `materials/` entirely private.
- **Reversibility:** easy (change `.gitignore`).
- **Where:** `.gitignore`, `materials/TO_DOWNLOAD.md`.

### D-003 · Plan v4 is split into Research and Tool, with addenda
- **Date:** 2026-11-09 · **Decided by:** Jacob
- **Decision:** The project has two parts: research (an Arizona foundation study plus multi-state evidence) and a tool (a state-agnostic engine, a test and audit pipeline, and a dashboard). The main plan is LaTeX and links to Markdown addenda A1-A5, with product and research summaries.
- **Why:** Matches how the work is judged and keeps the main plan from growing.
- **Alternatives considered:** one long plan; Markdown only.
- **Reversibility:** moderate.
- **Where:** `planning/plan_v4/`.

### D-004 · The model does not depend on California
- **Date:** 2026-11-09 · **Decided by:** Jacob
- **Decision:** The Core model is trained without California. California's ADU data are used to test the model (H5) and as a labeled "with California" sensitivity, never as Core training.
- **Why:** California entered the project only because it was collected first, and its permit market is the least Arizona-like of the large Western states.
- **Alternatives considered:** California as primary training state (plan v3); California as one training state among several.
- **Reversibility:** moderate.
- **Where:** A1 §2.2, plan v4 Part I.2, H5.

### D-005 · Testing and auditing are built into the dashboard
- **Date:** 2026-11-09 · **Decided by:** Jacob
- **Decision:** Every build runs the tests and checks and writes one audit report, shown on a "Check our work" screen.
- **Why:** Makes transparency and soundness visible to users and judges.
- **Alternatives considered:** tests in the repository only.
- **Reversibility:** easy.
- **Where:** A2, plan v4 Part II.2.

### D-006 · Legislators change assumptions; evidence changes the model
- **Date:** 2026-11-09 · **Decided by:** Jacob
- **Decision:** Users can change local inputs instantly. New evidence enters only through the data contract and four gates (Fit, Quality, Integrity, Value), in numbered releases, with no automatic retraining.
- **Why:** Letting anyone add any data would allow confounding and manipulation and break reproducibility.
- **Alternatives considered:** open data entry with automatic retraining; no data entry.
- **Reversibility:** moderate.
- **Where:** A3 §2-4, A5 §4.

### D-007 · Data counts once; safeguards against manipulation
- **Date:** 2026-11-09 · **Decided by:** Jacob
- **Decision:** One record per fact (canonical keys, source precedence), one geography level per state, declared lineage, complete coverage, weight caps, influence tracking, named submitters and rollback. Our own data follows the same rules.
- **Why:** Duplicate or selected data could distort the model, by accident or on purpose.
- **Alternatives considered:** trusting submitters; manual review only.
- **Reversibility:** moderate.
- **Where:** A3 §5.

### D-008 · One model whose weights adapt to the target state
- **Date:** 2026-11-09 · **Decided by:** Jacob
- **Decision:** Core uses equal weight per state plus similarity weighting toward Arizona. Target-adaptive weights are Second tier, kept only if H6 passes; partial pooling is Third tier. Separate models for hand-picked state combinations are not used. Tiers stay as planned for now.
- **Why:** Adapts to each target without choosing combinations that happen to look good.
- **Alternatives considered:** separate models per state combination; partial pooling in the Second tier.
- **Reversibility:** easy.
- **Where:** A1 §4.4, H6.

### D-009 · The dashboard is the presentation; a separate research publication backs it
- **Date:** 2026-11-09 · **Decided by:** Jacob
- **Decision:** The dashboard gets a premium design and is what we present. The required Model and Assumptions and Policy Scenario Comparison documents are written as an official-looking research publication.
- **Why:** Judges see the demo first; the publication carries the rigor.
- **Alternatives considered:** a calm editorial dashboard only (plan v3).
- **Reversibility:** easy.
- **Where:** A5 §1.

### D-010 · Mockups live in this repository
- **Date:** 2026-11-09 · **Decided by:** Jacob
- **Decision:** Dashboard mockups go in a `design/` folder in this repository, not a separate or nested repository.
- **Why:** Judges clone one repository; submodules add friction and split history.
- **Alternatives considered:** a git submodule; a separate repository.
- **Reversibility:** easy.
- **Where:** `design/` (to be created).

### D-011 · `data/` is the single data home
- **Date:** 2026-11-09 · **Decided by:** Jacob
- **Decision:** `data copy/` was deleted after verifying every file also existed in `data/`. The League of Arizona Cities and Towns city and town data are downloaded by script and kept out of git until reuse terms are confirmed.
- **Why:** One reproducible source; no manually saved files.
- **Alternatives considered:** keeping both folders; keeping the manual spreadsheet copy.
- **Reversibility:** easy (the script re-downloads everything).
- **Where:** `data/README.md`, `scripts/get_data.sh`.

### D-012 · Northeast states added; towns joined on state plus MCD code
- **Date:** 2026-11-09 · **Decided by:** Jacob
- **Decision:** Permit files now cover the West, Midwest and Northeast (34 states), and the ACS keeps towns in CT, ME, NH and VT. New England towns join on state plus MCD code.
- **Why:** Needed for New Hampshire and other early statewide ADU laws; Connecticut's county codes changed.
- **Alternatives considered:** West and Midwest only.
- **Reversibility:** easy (script settings).
- **Where:** `scripts/get_data.sh`, A1 §5.3.

### D-013 · No Census API, because it now requires a key
- **Date:** 2026-11-09 · **Decided by:** Jacob (following the keyless-data rule)
- **Decision:** Earlier ACS vintages come from Census summary files, not the Census Data API.
- **Why:** The API now redirects requests without a key; the project uses keyless data only.
- **Alternatives considered:** requesting a free key (would break the keyless rule).
- **Reversibility:** easy.
- **Where:** D16/ACS findings note.

### D-014 · How Arizona ADU permits are counted
- **Date:** 2026-11-09 · **Decided by:** Jacob
- **Decision:** ADU permits are counted by issue date using nine ordered rules (exclude non-issued, non-residential, park model, no ADU term, ancillary, demolition, new home, existing-ADU work), classified as detached, attached, conversion or unspecified, with each project counted once per property. Permit descriptions stay local; only counts are published.
- **Why:** Raw keyword matches over-count; descriptions can contain names.
- **Alternatives considered:** raw keyword counts; certificates of occupancy as the measure.
- **Reversibility:** easy (rules and tests in code).
- **Where:** `src/housing_model/ingest/adu_permits.py`, `tests/test_adu_permits.py`.

### D-015 · Solo development with a decision log
- **Date:** 2026-11-09 · **Decided by:** Jacob
- **Decision:** Jacob does all development and decides as the work needs it; decisions go in this log; Jack and Luke are caught up when available and their changes are added as new entries. Checkpoints become self-checks. Jacob owns all tasks (this settles plan v4 decision 17, owners).
- **Why:** The team is mostly unavailable; progress can't wait for meetings.
- **Alternatives considered:** holding decisions for CP meetings.
- **Reversibility:** easy.
- **Where:** this file; `2026-11-09_next_steps.md`.

### D-016 · Core scenarios: ADU extension, parking reduction, fee cut
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** P-01 (plan v4 decision 1)
- **Decision:** The Core ships the ADU extension, parking reduction and 50% fee cut scenarios. Middle housing stays a stretch scenario (Oregon-based estimate in the Second tier); transit-oriented density stays future work.
- **Why:** Meets the challenge's three-scenario minimum with the scenarios the plan is built around.
- **Alternatives considered:** swapping parking for middle housing.
- **Reversibility:** moderate.
- **Where:** plan v4 Part I.3 (scenario definitions).

### D-017 · Outcome: total building permits
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** P-02 (plan v4 decision 2)
- **Decision:** The model predicts total units permitted per year.
- **Why:** Measured the same way in every state, and counts net additions.
- **Alternatives considered:** also modeling completions where certificate-of-occupancy data exist.
- **Reversibility:** moderate.
- **Where:** plan v4 Part I.3 (outcome variable).

### D-018 · State roles for the ADU evidence
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** P-03 (plan v4 decision 4)
- **Decision:** ADU training: Oregon, Utah, New Hampshire (and Connecticut, Vermont, Maine where three or more post-reform years exist), Washington cities, and Arizona's early adopters (Queen Creek, Tucson, Phoenix). Controls: Nevada, Idaho. Forward tests: Washington and Colorado statewide. Test state: California (D-004).
- **Why:** Markets that resemble Arizona and reforms with enough post-reform years, without depending on California.
- **Alternatives considered:** dropping the Northeast; keeping Arizona out of training entirely.
- **Reversibility:** moderate.
- **Where:** A1 §2.4.

### D-019 · Equal weight per state; leave-one-state-out in the Core
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** P-04, P-05 (plan v4 decisions 5 and 6)
- **Decision:** Each training state counts equally in Step 2. Leave-one-state-out testing is part of the Core.
- **Why:** No state's market dominates; testing on unseen states is the main evidence the method travels.
- **Alternatives considered:** weighting per jurisdiction; leave-one-state-out in the Second tier.
- **Reversibility:** easy.
- **Where:** A1 §4.1, §4.3.

### D-020 · Population floor of 2,500
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** P-07 (plan v4 decision 8)
- **Decision:** Places with fewer than 2,500 residents are dropped from the city-by-year permit table, in every state.
- **Why:** Removes very small places with noisy permit counts; matches Oregon's ADU-law threshold.
- **Alternatives considered:** 1,000; 5,000.
- **Reversibility:** easy (one setting).
- **Where:** A1 §5.3; task D5.

### D-021 · HB 2720 is modeled as a loosening of existing ADU rules
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** P-12
- **Decision:** Because most covered Arizona cities already allowed ADUs, HB 2720's effect is modeled as the effect of loosening existing rules. The "near-zero before reform" assumption (plan v4 input 8) does not apply to Arizona.
- **Why:** The Morrison Institute's table of pre-HB 2720 rules (D16 note).
- **Alternatives considered:** treating HB 2720 like other states' legalizations.
- **Reversibility:** moderate.
- **Where:** plan v4 Part I.1 and input 8 (to update); A1 §3.1.

### D-022 · Every reform event is labeled "legalized" or "loosened"
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** P-13
- **Decision:** Each row of the reform-event table records whether the reform legalized ADUs or loosened existing rules, and which rules changed (number per lot, zones, parking, setbacks, rentals, kitchens).
- **Why:** Lets the model learn each kind of effect separately and apply the one that matches Arizona.
- **Alternatives considered:** treating all training reforms alike.
- **Reversibility:** easy.
- **Where:** `config/reform_events.yaml` (task D6).

### D-023 · Pre-reform Census conditions from 2015-2019
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** P-15, P-16
- **Decision:** Add support for the 2015-2019 Census prototype files to `get_data.sh`. Use them as a labeled approximation for the 2017-18 reforms (New Hampshire, Oregon SB 1051) rather than building a parser for the older 2012-2016 format.
- **Why:** Small change; most training reforms are 2019 or later.
- **Alternatives considered:** also building the 2012-2016 parser; staying with 2020-2024 only.
- **Reversibility:** easy (the older parser can be added later).
- **Where:** task D3; D16/ACS findings note.

### D-024 · Visual direction: premium data journalism
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** O-06 (plan v4 decision 15)
- **Decision:** The dashboard follows a premium data-journalism look: big headline numbers, a hero map, takeaway chart titles and purposeful motion.
- **Why:** Beautiful on a projector and still reads as credible.
- **Alternatives considered:** bold modern product; official government style.
- **Reversibility:** moderate once the component library exists.
- **Where:** A5 §5; task V1.

### D-025 · Pre-registered pass marks and thresholds
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** O-02, O-03, O-04, O-05 (plan v4 decisions 10, 14, 20, 24)
- **Decision:** Adopt the values in `config/preregistration.yaml` v1.0: H1 (5% better than a no-covariate benchmark; linear model unless the forest is 2% better), H2 (10% better than the naive benchmark and better in two thirds of states), H3 (inside the 80% range with the right sign), H4 (top-tercile response above bottom tercile at 90%), H5 (California total inside the range and rank correlation of at least 0.30), H6 (5% better than equal weights, not worse in more than half of states); H7 (placebo reforms in Nevada and Idaho: the 80% range includes zero in both); data gate: no rise in leave-one-state-out error, core conditions selected in at least 70% of resamples, review if Arizona's median moves 10% or a bound 15%; influence review at 5% per submission and 10% per submitter.
- **Why:** Pass marks must be fixed before any test runs.
- **Alternatives considered:** waiting for mentor input before committing.
- **Reversibility:** hard by design: changes require a new, dated entry, and the original stays in git history.
- **Where:** `config/preregistration.yaml`.

### D-026 · Arizona's early adopters train; the HB 2720 test excludes them
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** P-11 (plan v4 decision 21)
- **Decision:** Queen Creek, Tucson and Phoenix contribute their pre-2024 local-reform years to training. The HB 2720 test (H3) uses only covered cities without an earlier local ADU ordinance.
- **Why:** Keeps the Arizona test independent of the training data.
- **Alternatives considered:** keeping all Arizona data out of training.
- **Reversibility:** moderate.
- **Where:** `config/preregistration.yaml` (H3); A1 §3.1.

### D-027 · GIS scope: use the coordinators' data where it improves the numbers
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** P-17
- **Decision:** Core: Maricopa County parcels (via AZGeo) for the capacity side of the funnel and as an exposure check; land HB 2720 exempts (tribal land, near airports) removed from exposure; a crosswalk table of every source in `data/DATA_SOURCES.md` showing whether and how it is used, and why not if not. Second: Utah, Connecticut and New Hampshire data as checks on training states. Third: a parcel-level map layer. The hero map stays city and county level.
- **Why:** Engages the coordinators' data where it adds accuracy, without building a parcel-level model.
- **Alternatives considered:** a full parcel-level model; ignoring the GIS sources.
- **Reversibility:** easy.
- **Where:** plan v4 data plan; A5 §3.

### D-028 · Map scope: national entry point, drill-down for configured states
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Settles:** P-18
- **Decision:** The dashboard opens on a national map with every state colored by role (target, training, control, test, forward test, not yet configured), merging the planned evidence map. Clicking a configured state shows predicted effects by county, with a city toggle; Arizona is fully configured in the Core. Unconfigured states show what is needed to add them, linked to the data entry tool (Second). Nevada as a second configured state is the Third-tier demo (N7). No predictions are shown for states whose current rules aren't configured.
- **Why:** Shows scalability honestly; a 50-state prediction map would show numbers no test supports.
- **Alternatives considered:** predictions for all 50 states; an Arizona-only map.
- **Reversibility:** easy.
- **Where:** A5 §3 (to update).

### D-029 · Amends D-022: a third label, "mixed", for statewide reforms
- **Date:** 2026-11-11 · **Decided by:** Jacob · **Amends:** D-022
- **Decision:** Reform events may be labeled "mixed" as well as "legalized" or "loosened". "Mixed" is used for statewide laws that legalized ADUs where towns prohibited them and loosened rules where towns already allowed them (for example Oregon SB 1051, Utah HB 82, New Hampshire SB 146, Connecticut PA 21-29). Each "mixed" event is resolved town by town into legalized or loosened when the permit panel is built (task D5).
- **Why:** A single label would be wrong for part of each state.
- **Alternatives considered:** forcing every event into one of the two labels.
- **Reversibility:** easy.
- **Where:** `config/reform_events.yaml`; task D5.

### D-030 · Baseline: the 2021-2025 average, held flat
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** The baseline (permits without the reform) is each jurisdiction's average annual permits over 2021-2025, held flat for the five-year horizon, as in plan v4. The dashboard offers last year's count (2025) as a toggle for comparison.
- **Why:** A single year is noisier; Arizona's 2025 total (51,532) sits about 13% below its five-year average (about 59,300).
- **Alternatives considered:** last year's count held flat.
- **Reversibility:** easy.
- **Where:** plan v4 Part I.1 and Part I.3; dashboard mockup v2.

### D-031 · Continuous sliders, with the master equation also in the browser
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** Dashboard sliders are continuous, not snapped to precomputed positions. The learned parts of the model (each county's simulated responses and ramp-up) are computed in Python and shipped as Monte Carlo draws; the browser applies the slider inputs (implementation, coverage threshold, fee cut, land-price share and similar) through the master equation and recomputes the range live. A test checks that the browser and Python versions give identical results on the same inputs.
- **Why:** Smooth, instant what-if exploration; the inputs users adjust enter the equation as simple arithmetic.
- **Alternatives considered:** sliders snapping to precomputed positions (plan v4).
- **Reversibility:** moderate.
- **Where:** plan v4 Part II.1 and II.3 (to update); A5; a cross-language test (to add with the Python model).

### D-032 · Compare reforms; never add them, and show a rough package bracket
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** The dashboard lets users select up to three reforms and compares them on one chart, each against current rules. It never adds their estimates together. When two or more are selected, it can show a **package bracket**: between the largest single reform and the sum of the selected reforms, labeled "rough, not an estimate". The total-permits chart mode is dropped; a one-sentence context ("Arizona permits about 59,300 homes a year; this reform adds about 610 a year, +1.0%") replaces it.
- **Why:** The reforms compete for the same lots, builders and lenders, and a fee cut makes some ADUs pay off, so a sum double-counts. The model has no interaction estimate, and the bracket states the honest bounds without inventing one. In total-permits mode the effect was too small to see.
- **Alternatives considered:** adding the reforms; a modeled interaction term (no evidence to estimate it); one reform at a time.
- **Reversibility:** easy.
- **Where:** `design/mockups/dashboard_v3.html`; plan v4 Part II.1 (to update).

### D-033 · Timeline in three chapters, with state and local event tracks
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** The Arizona timeline has three chapters: **history** (2010-2020), the **baseline window** (2021-2025, "these five years set the baseline", D-030) and **your scenario** (2026-2030). Play starts at 2021 by default, with an option to start at 2010, and slows down chapter by chapter. Two event tracks come from `config/reform_events.yaml`: state laws (HB 2720, cities' compliance, HB 2928, counties' compliance) and local reforms (Queen Creek, Tucson, Phoenix), which pulse on the map as their year arrives. Dates still to verify are drawn hollow. A "this year" panel shows the chapter, permits, the reform's added homes, a running count and the scenario being played.
- **Why:** Gives the numbers a story: what happened, what the baseline is built from, and what the scenario adds. The event table is the model's own, so the dashboard and the model can't disagree on dates.
- **Alternatives considered:** last five years only; a plain year slider (v2).
- **Reversibility:** easy.
- **Where:** `design/mockups/dashboard_v3.html`; `config/reform_events.yaml` (D6).

### D-034 · Census Gazetteer as the source of city locations
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** City locations on maps come from the Census Gazetteer place files (2024, internal points), downloaded by `scripts/get_data.sh` and logged with a checksum. Cities are drawn as circles sized by Census BPS place permits; county unincorporated areas are drawn at the county's center.
- **Why:** Public domain, keyless, joins to BPS and ACS on place FIPS, and small. Circles show where permits happen; county shading alone hides the Phoenix and Tucson metros.
- **Alternatives considered:** city boundary shapes (larger files, no extra insight at this scale); League file (no coordinates).
- **Reversibility:** easy.
- **Where:** `scripts/get_data.sh` section 3; `data/README.md`; `design/build_mockup_data.py`.

### D-035 · State packs: one configuration file per target state
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** Everything state-specific (geography, current rules, reforms to simulate with their state settings, data sources, a readiness checklist) lives in `config/states/<ST>.yaml`. The dashboard renders whichever pack is chosen; a state predicts only when its readiness checklist passes. Nevada is the second pack, as a stub.
- **Why:** The model already works for any state (A1 §4.4); the dashboard hard-coded Arizona.
- **Alternatives considered:** Arizona-only dashboard; per-state pages written by hand.
- **Reversibility:** moderate.
- **Where:** A6 §1; `config/states/` (to add); `design/mockups/v4/`.

### D-036 · Forecast start year is a setting; the baseline becomes current law projected forward (revises D-030)
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** The start year defaults to the year after the latest Census permit year. The baseline window is the five full years before it. The baseline adds the remaining ramp-up of laws already in force (for example HB 2720 from a 2026 start), using the scenarios' ramp-up model, shown separately; with no law ramping it equals D-030's flat average. Past start years act as back-tests against actual permits. Enacted reforms move from scenarios into the next release's baseline and their sealed predictions become forward tests.
- **Why:** The tool must keep working in 2027 and later, when enacted reforms are mid-ramp and a flat average would understate the baseline.
- **Alternatives considered:** A fixed 2026 start; a flat average at every start (D-030 unchanged).
- **Reversibility:** moderate.
- **Where:** A6 §2; D-030; plan v4 Part II.1 (to update).

### D-037 · The site has seven tabs, with content generated from the repository
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** Home, Explore, Research, Check our work, Data, Decisions and About. The Research, Decisions and Data tabs are built from `HYPOTHESES.md`, `config/preregistration.yaml`, `config/reform_events.yaml`, `decision_log.md` and `data/raw/download_log.tsv`, never retyped. Team details on About are placeholders until the team agrees what to publish (D-002).
- **Why:** Judges and legislators need the research, the tests and the decisions beside the dashboard; generating them keeps the site consistent with what is committed.
- **Alternatives considered:** A single dashboard page with links to documents.
- **Reversibility:** easy.
- **Where:** A6 §3; `design/mockups/v4/`; `design/build_mockup_data.py`.

### D-038 · Tests can be added later, but only as labeled exploratory tests
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** One test registry holds pre-registered and later tests. People add tests by hand; AI suggestions go to an approval queue. Any test added after results were seen is labeled "exploratory, added [date]" and can never replace, reword or re-threshold a pre-registered test.
- **Why:** Keeps the pre-registration (D-025) meaningful while letting the audit grow.
- **Alternatives considered:** A closed list of tests; unlabeled additions.
- **Reversibility:** easy.
- **Where:** A6 §4; A2.

### D-039 · A data log with rule-based quality flags
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** Every submission appears in a scrollable log with date, submitter type, state, dataset, gate reached, outcome and flags: duplicate or overlap, conflict, confound, selective coverage, influence, geography mix, stale or outlier. Flags come from A3's rules; rejected items stay visible. Weights still change only in versioned releases.
- **Why:** Makes data quality maintenance visible and auditable.
- **Alternatives considered:** Gate tracker only (A5 §4.3); hiding rejected items.
- **Reversibility:** easy.
- **Where:** A6 §5; A3 §5; A5 §4.4.

### D-040 · Generative AI runs locally in the browser and never produces a number
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** AI explains results, suggests tests, summarizes flags and drafts extractions for human approval. It runs in the browser (WebGPU, a small permissively licensed model) after one opt-in click, with prewritten explanations shipped for the default scenarios. Every answer passes a number check against the trace and is labeled. AI services through an API are an optional, off-by-default alternative, described in a note in the tool.
- **Why:** Judges need nothing installed; nothing leaves their computer; the tool works fully with AI off; credibility depends on every number being traceable.
- **Alternatives considered:** Ollama or another local server as the default (needs an install); an AI service by default (keys, cost, data leaves the computer); no AI.
- **Reversibility:** easy.
- **Where:** A6 §6.

### D-041 · Remove the Decisions tab (amends D-037)
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** The site has six tabs, in this order: Home, Research, Explore, Data, Audit (formerly "Check our work") and About. Research comes before Explore so the evidence is read before the numbers. Design-decision cards on Home link to the decision log file instead of a tab.
- **Why:** A full decision log is project-management detail; judges and legislators need the reasons on Home, not 40 entries.
- **Alternatives considered:** Keep the tab; move it under About.
- **Reversibility:** easy.
- **Where:** `design/mockups/v4/`; A6 §3.

### D-042 · Check our work runs its checks in the tool, and users can add their own
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** Preset checks run on demand in the browser: data checks (places sum to counties and the state, no missing values, coordinates, checksums, dated events, pack readiness), model behavior checks (same seed same answer, ordered ranges, no reform no effect, wider coverage never lowers the estimate, baseline rules, package bracket, counties add up) and pre-registration checks. Users add checks with a rule builder (a metric, a comparison, a value); AI-suggested checks need approval. Added checks are exploratory and dated (D-038); results can be downloaded. H1-H7 show as waiting until the model runs.
- **Why:** Running checks is more convincing than reading a list of them, and adding checks lets reviewers test what they care about.
- **Alternatives considered:** A read-only list of tests (first v4 draft).
- **Reversibility:** easy.
- **Where:** A6 §4; `design/mockups/v4/js/checks.js`.

### D-043 · A state pack template, and a guided intake for new data and states
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** `config/states/TEMPLATE.yaml` defines ten data categories (six required for predictions, four recommended), each with why it matters, where to get it, expected columns and what is built in; the dashboard reads the categories from it. Arizona and Nevada packs are in `config/states/`. The Data tab adds an "Add data" form and an "Add or update a state" wizard that run format and quality checks in the browser (columns, numbers, duplicates and conflicts with held data, selective coverage, geography mix, stale or outlier values) and export a pack file. Gates 3 and 4 run at the next model release.
- **Why:** Adding a state should be a checklist with checks, not a code change; a single template keeps the wizard, the packs and the documentation consistent.
- **Alternatives considered:** Packs written by hand with no template; packs defined in dashboard code.
- **Reversibility:** moderate.
- **Where:** A6 §1, §5; `config/states/`; `design/mockups/v4/js/intake.js`.

### D-044 · Explore layout: sticky controls, timeline first, collapsible national map
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** In Explore, a control bar stays at the top while scrolling, with the state, forecast start year, reform chips (the reform the map follows), the year with step buttons, and play. The timeline sits above the state map, with its play controls and the baseline toggle under it and one plain sentence explaining the windows. The US map collapses to a one-line strip after a state is chosen. Hovering a city or county shows its permits for the year, the amount added by the reform and, for the ADU extension, whether it is covered.
- **Why:** The page is long; controls far from the map meant scrolling back and forth, and the map's subject (which reform) was chosen below it.
- **Alternatives considered:** the v4 layout (state bar, map, then timeline); a side panel of controls.
- **Reversibility:** easy.
- **Where:** `design/mockups/v4/js/explore.js`, `app.css`.

### D-045 · A Chat tab: Claude through the API only, bring your own key, no persistence (amends D-040)
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** A Chat tab after Audit works like a Claude session: several chats in one sitting, a "New chat" button, streamed answers with a collapsible thought process. It answers any question about the project, from the hypotheses to general ideas such as Monte Carlo simulation. It runs only through the Claude API (Claude Opus 5.5 by default, with server-side refusal fallbacks on), with the user's own API key, which is held in the page's memory only, sent only to Anthropic and gone on reload. Nothing is saved: chats end when the page reloads. Each request sends the committed project documents as a cached system prompt (generated by `design/build_mockup_data.py`, teammates' names removed) and the dashboard's current figures as a system message when they change. It explains and never produces an estimate. The Explain window stays local-first (D-040).
- **Why:** Reviewers and legislators ask open questions the prewritten explanations can't cover; a hosted model answers them well when grounded in the project's own documents. Bring-your-own-key needs no server and no project spending; no persistence keeps the tool free of stored conversations.
- **Alternatives considered:** a local in-browser model for chat (too weak for open questions over 50,000 tokens of documents); a server holding a project key (cost, abuse, a server to run); saving chats in the browser (deferred; maybe later).
- **Reversibility:** easy.
- **Where:** `design/mockups/v4/js/chat.js`; A6 §6; About → How AI is used.

### D-046 · All AI goes through Claude via the Claude API (supersedes D-040's local model; amends D-045)
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** Every AI feature uses Claude through the Claude API with the user's key from the Chat tab. "✦ Explain" buttons (headlines, counties, data-log entries, failed checks) open a new chat with the figures the page shows; the header button "✦ Ask Claude" opens the Chat tab; the Audit tab's suggested checks come from Claude as structured output, validated against the rule builder's metrics and approved by a person. The local in-browser model, the prewritten explanations and the number check are dropped. D-040's rule stands: AI never produces, adjusts or chooses an estimate, a weight or a pass mark.
- **Why:** One AI path is simpler to build, explain and audit; Claude grounded in the project's documents answers far better than a small local model; Explain becomes a conversation rather than a fixed paragraph.
- **Alternatives considered:** keeping the local model for Explain (D-040, D-045); prewritten explanations as a no-key fallback.
- **Reversibility:** easy.
- **Where:** `design/mockups/v4/js/ai.js`, `chat.js`, `checks.js`, `audit_data.js`; A6 §6; About → How AI is used.

### D-047 · AI from any of three kinds of model, in a sidebar on every tab (supersedes D-046; amends D-045)
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** The "✦ Ask AI" button opens a sidebar on any tab; it shares its chats with the Chat tab. A model menu offers three kinds: **in this browser** (small open models through WebLLM 0.2.86 and WebGPU: Qwen3 0.6B/1.7B/4B, Phi-4 mini, SmolLM2 1.7B; Apache 2.0 or MIT), **Ollama on this computer** (any pulled model, discovered automatically), and **third-party APIs** (Claude through the Messages API; OpenAI, Google Gemini, Mistral, OpenRouter and any OpenAI-compatible endpoint through chat completions). Keys are held in memory only and sent only to their provider; nothing is saved. Cloud models get the full project documents (cached on Claude); local models get the passages most relevant to the question, found by keyword search, and a short history, because their context windows are small. Explain buttons open the sidebar with the figures for that result; the Audit tab's suggested checks use whichever model is chosen (structured output on Claude, JSON on the others, validated either way). AI never produces an estimate (D-040). For the demo, a third-party API is used.
- **Why:** Some users can't or won't send data to a cloud provider, and some have no key; others want a particular provider. One menu covers all of them, and the dashboard stays fully usable with no model.
- **Alternatives considered:** Claude only (D-046); a local model only (D-040's first plan).
- **Reversibility:** easy.
- **Where:** `design/mockups/v4/js/llm.js`, `chat.js`, `ai.js`, `checks.js`; A6 §6; About → How AI is used.

### D-048 · AI runs on this computer only, never sees entered data, and has no web access (supersedes D-047's API option)
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** Third-party AI APIs are removed; only models on this computer remain: in this browser (WebLLM 0.2.86, vendored in the repo; models installed once with `scripts/get_ai_model.py` into git-ignored `ai_models/`) and Ollama (127.0.0.1:11434; its cloud models are hidden). AI features run only when the dashboard is served by `scripts/serve_dashboard.py`: standard library, bound to 127.0.0.1, no outbound connections, an allowlist of served paths, and a Content-Security-Policy that limits the page's connections to itself and local Ollama and its scripts to its own files. The AI sees only the committed public documents and the dashboard's public and illustrative figures, never uploaded files, data-log entries or pack drafts (Explain buttons on those are removed). Submissions, drafts, checks and chats are kept in memory only, with download buttons. In the chat, `/check` drafts a check for approval and `/data` opens an intake card whose checks run in the page without the model. No web scraping, anywhere.
- **Why:** Data entered into HousingCast may be confidential. A browser security policy enforced by our own local server makes leaks technically impossible from the page, rather than a matter of trust in a provider.
- **Alternatives considered:** third-party APIs with keys (D-047); a CDN-loaded browser engine; letting the model fetch public data from the web (rejected: no web access for the model).
- **Reversibility:** moderate.
- **Where:** `scripts/serve_dashboard.py`, `scripts/get_ai_model.py`, `design/mockups/vendor/web-llm-0.2.86.js`, `design/mockups/v4/js/llm.js`, `chat.js`, `intake.js`; `.gitignore`; A6 §6.

### D-049 · Models are downloaded from inside the dashboard (amends D-048)
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** AI setup has a **Download** button for each in-browser model, with progress, cancel and delete. The page can't reach the internet, so it asks the local server, which runs `scripts/get_ai_model.py`'s `install()`: only models on its fixed list, only from `huggingface.co` and `raw.githubusercontent.com` over HTTPS, each weight file checked against the SHA-256 Hugging Face publishes, partial files removed on failure or cancel, and a disk-space check first. The server accepts these requests only from its own pages (Host and Origin must be 127.0.0.1 or localhost on its port, and the body must be JSON, which other websites can't send without a preflight it never answers). With Ollama connected, AI setup can also ask Ollama to pull one of three suggested models (qwen3:4b, qwen3:1.7b, phi4-mini). `serve_dashboard.py` now opens the dashboard in the browser itself. The terminal script stays for anyone who prefers it.
- **Why:** A judge shouldn't have to leave the app to set up AI. Downloading public model files sends nothing about the user or their data, and the page's own lock-down is unchanged.
- **Alternatives considered:** terminal-only download (D-048); letting the page fetch from Hugging Face directly (rejected: it would open the page's security policy to an outside site).
- **Reversibility:** easy.
- **Where:** `scripts/serve_dashboard.py`, `scripts/get_ai_model.py`, `design/mockups/v4/js/llm.js`, `chat.js`, `pages.js`; A6 §6.

### D-050 · Double-click launchers start the dashboard
- **Date:** 2026-11-11 · **Decided by:** Jacob
- **Decision:** `Start HousingCast.command` (macOS) and `Start HousingCast.bat` (Windows) at the repository root run `scripts/serve_dashboard.py`, which opens the dashboard in the browser. They check for Python 3.8+ and say where to get it if missing. A second launch while the dashboard is running just reopens the page; a port taken by another program gives a clear message. `.gitattributes` keeps each file's line endings. The page's "AI is off" messages point to the launcher.
- **Why:** With D-049, a judge's only step outside the app was a terminal command. Now it's a double-click.
- **Alternatives considered:** a packaged app (PyInstaller or similar; heavy, and unsigned apps meet the same OS warnings); a terminal command only.
- **Reversibility:** easy.
- **Where:** `Start HousingCast.command`, `Start HousingCast.bat`, `.gitattributes`, `scripts/serve_dashboard.py`; `design/README.md`.


### D-051 · Data comes from its publisher by script; APIs are not required
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** Every dataset the tool requires is downloaded by script (`scripts/get_data.sh` or a successor) directly from the organization that publishes it, with its URL, version, access date, licence or terms and a SHA-256 checksum logged. An API is used only when it needs no key and no account. No large source dataset is committed. Data that cannot be fetched by script (records requests, interviews, reports) may only be an optional, documented check, never a required input.
- **Why:** The Official Rules (§7b.iii) and the Handbook (Data and Resources) require "an automated data acquisition process that retrieves all required datasets from their authoritative source"; they do not require APIs. Keyless downloads avoid a manual sign-up step and a secret that must never be committed (requirements GATE-1, GATE-3, DATA-1).
- **Alternatives considered:** requiring APIs (Census now needs a key, D-013); committing data (prohibited).
- **Reversibility:** easy.
- **Where:** `scripts/get_data.sh`; `docs/DATA_PROVENANCE.md`; `docs/requirements/register.yaml` (DATA-1, DATA-5). Follow-up: `us-atlas` boundaries are a third-party repackaging of Census files; fetch Census cartographic boundaries directly or document it as derived.

### D-052 · Model family: simple supervised models, Monte Carlo ranges and sensitivity
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** Effects are estimated with simple supervised models whose effects can be read directly (for example a regularized linear model and a shallow tree). Two or three are fitted and their disagreement is shown as part of the uncertainty, not averaged away. Results are reported as Monte Carlo ranges with sensitivity charts. No unsupervised machine learning. The model family is fixed before results are seen.
- **Why:** The Handbook asks to avoid opaque-box models and "point predictions without uncertainty", and prefers "direction, magnitude, uncertainty, and drivers" over forecasting complexity (AVOID-2, AVOID-4, PRIN-1).
- **Alternatives considered:** a single complex model (causal forest) as the main estimate; arguing ML against probability analysis (the documents do not set them against each other).
- **Reversibility:** moderate.
- **Where:** plan (method sections, to update). Does not change `config/preregistration.yaml`; H1's comparison of a causal forest with a linear model is revisited in its own dated entry when the model is built.

### D-053 · Financial feasibility is the mechanism linking policy to permits
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** A simple feasibility check for a typical 2-6-unit project (revenue from ACS rents and home values; construction cost from Census permit construction values; financing from a published mortgage-rate series; fees at the $50,000 benchmark) explains why a reform adds homes in some places and not others. Financing enters as a sensitivity input; the 50% fee scenario is one input to the same check. It is not a calibrated pro forma. Each source's terms are checked before use; paid cost data (for example RSMeans) is not used.
- **Why:** Financing plays a central role in whether middle housing gets built, and the rubric rewards "alignment with economic and land-use logic" (JUDGE-M1). It also gives H4 its mechanism.
- **Alternatives considered:** a full calibrated pro forma (OPTIONS_NOTE_2 option D; data risk); leaving finance out.
- **Reversibility:** easy.
- **Where:** plan (to update); `config/parameters.yaml` (to add); register SCN-5, JUDGE-M1, JUDGE-M2.

### D-054 · Larger (30-100-unit) projects are a side note
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** The middle housing scenario follows the challenge definition: 2-6 units on parcels now limited to single-family use, up to three stories (townhouses and 2-6-unit buildings). Larger projects appear only in the scalability discussion and where findings transfer (for example parking), never as a main argument. Reforms that matter only for taller buildings (for example single-stair) are out of scope.
- **Why:** Scenario 2 is defined that way (SCN-2). "Scalability" in the rubric means other states and datasets (JUDGE-R3), not larger buildings.
- **Alternatives considered:** a full pivot to 30-100-unit projects (option B).
- **Reversibility:** easy.
- **Where:** plan; register SCN-2, JUDGE-R3.

### D-055 · The requirements register is the baseline for every check against drift
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** `docs/requirements/register.yaml` lists every requirement in the Official Rules and the Handbook with an ID, a short quote, its source, how it is checked (CI, review agent or person), the evidence and its status. Authority order: Official Rules, then Handbook, then the register, then this log, then the plan. The two PDFs stay local and git-ignored (D-002); the register pins their SHA-256 checksums. A root `CLAUDE.md` points every Claude session to the register. The team's own interpretations live in the register's `interpretations` section, labelled as ours, never mixed with the documents' text.
- **Why:** Plans and notes keep growing and can drift from the two documents that decide eligibility and scoring.
- **Alternatives considered:** committing the PDFs (redistribution rights unclear); a checklist in prose only (not machine-checkable).
- **Reversibility:** easy.
- **Where:** `docs/requirements/`, `CLAUDE.md`; CI and review agents (steps 3-4 of the drift-guard plan).

### D-056 · Requirements split into separate files, with a sentence-level coverage ledger (amends D-055)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-055
- **Decision:** `docs/requirements/register.yaml` is replaced by four files. `requirements.yaml` holds only what the Official Rules and the Handbook say (ID, source, verbatim quote, kind and the words that decided the kind). `status.yaml` holds our tracking (status, evidence, notes). `team_rules.yaml` holds the rules we set for ourselves (OURS-n) and team dates. `coverage.yaml` maps every sentence, list item and heading of both documents (469 in all) to a requirement or to a stated exclusion (heading, context, definition, organizer, legal). `scripts/check_requirements.py` fails if any sentence is unassigned, any requirement traces to no sentence, any quote is not word for word, or any sentence inside a quote is not mapped to it. Building the ledger added 29 requirements that had been missed (now 111), including participant eligibility, the main dependency-licence rule, the template recommendation, the demo-round guidance and the legal terms that need action (for example no unauthorized use of the Sponsor's name or logo). LIC-2 is marked not applicable (it applies only to licences other than Apache-2.0). A new status, `to_confirm`, marks facts only a person can confirm.
- **Why:** Requirements must be strictly limited to the two documents, and comprehensiveness must be checkable rather than assumed.
- **Alternatives considered:** keeping one file with an interpretations section (D-055); storing the documents' full text in the ledger (rejected: copyright, D-002; only the first words are stored, and a full-text view is written locally to the git-ignored `outputs/`).
- **Reversibility:** easy.
- **Where:** `docs/requirements/`, `scripts/check_requirements.py`, `CLAUDE.md`.

### D-057 · Context exclusions reviewed: 13 sentences mapped, two requirements added (amends D-056)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-056
- **Decision:** After reviewing the 26 sentences excluded as "context", 13 are mapped to requirements. Two new requirements: PRIN-5, the Challenge's purpose (Rules background: tools that estimate the likely effects of reforms before implementation, understandable to non-specialists, not too data-intensive to apply broadly), and PRIN-6, the Official Rules prevail over the Handbook (with the Handbook's note that its checklist is advisory). Handbook text calling the Challenge methodology-agnostic is mapped to PRIN-4; the comparability rationale to SCOPE-3; "AI-assisted development is permitted and expected" to JUDGE-T7. The remaining 13 stay excluded as context, described as preamble, Arnold Ventures name and logo, platform, mentors and office hours, and FAQs. Now 113 requirements.
- **Why:** Some context carries meaning the project depends on (its purpose and which document prevails).
- **Alternatives considered:** leaving all context excluded and linked.
- **Reversibility:** easy.
- **Where:** `docs/requirements/requirements.yaml`, `status.yaml`, `coverage.yaml`.

### D-058 · An ordered classification procedure with closed codes; FAQ fully included; team rules file dropped (amends D-056, D-057)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-056, D-057
- **Decision:** `coverage.yaml` now defines an ordered procedure; each sentence takes the first code that fits, with no catch-all. Step 1 `definition` (Glossary); step 2 `faq` (every FAQ sentence is mapped, questions and one-word answers to the same IDs as their answer); step 3 `heading.number`, `heading.title`, `heading.navigation`, `heading.footer`; step 4 mapped, if any of seven tests M1-M7 applies; step 5 nine `legal.*` codes by legal effect; step 6 `context.platform`, `context.mentors`, `context.party`; step 7 `organizer`. Each code has a guard the checker enforces, and excluded headings, context or organizer sentences containing obligation words need a written note. Kinds are decided by ordered rules K1-K6 recorded in `requirements.yaml`. Applying the procedure strictly reclassified several sentences (for example "Please read these Official Rules" is mapped to LEGAL-1; paragraph labels are headings, and 11 quotes were trimmed to drop them), added JUDGE-W1 (criterion weights) and changed four kinds to required (AVOID-2, AVOID-5, PROC-1, PROC-2). Now 114 requirements. `team_rules.yaml` is dropped; the team's own rules stay in this log (D-051 to D-055).
- **Why:** No grey area between included and excluded, and the same inputs must always give the same requirements folder.
- **Alternatives considered:** free-text exclusion reasons (D-056); keeping a team rules file.
- **Reversibility:** easy.
- **Where:** `docs/requirements/`, `scripts/check_requirements.py`, `CLAUDE.md`.

### D-059 · Exclusions manually reviewed; inclusion is the default; the FAQ is excluded (amends D-058)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-058
- **Decision:** The seven mapping tests (M1-M7) are dropped. Every sentence of the two documents is included and mapped to the requirements it supports, unless it was manually reviewed and placed in an exclusion category: definition, faq, headings, legal, platform, mentors, party or organizer. Jacob reviewed all 212 candidates on 2026-11-13: the 196 already excluded stay excluded (including the Glossary definitions, mentors and organizer sentences offered for inclusion), and all 16 FAQ sentences are now excluded as `faq`, linked to the requirements their answers restate. No requirement depended on the FAQ alone. Totals: 114 requirements; 257 sentences included, 212 excluded. A person must review any future change to an exclusion; Claude may propose one but not make it (CLAUDE.md).
- **Why:** One simple rule (included unless reviewed and excluded) with a closed set of categories is easier to check and to repeat than tests applied to every sentence.
- **Alternatives considered:** keeping M1-M7; keeping the FAQ always included (D-058).
- **Reversibility:** easy.
- **Where:** `docs/requirements/coverage.yaml`, `scripts/check_requirements.py`, `CLAUDE.md`.

### D-060 · One code each for headings and legal terms (amends D-058, D-059)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-058, D-059
- **Decision:** The four heading codes (number, title, navigation, footer) become one code, `heading`, and the nine legal codes become one code, `legal`. The exclusion categories are now: definition, faq, heading, legal, platform, mentors, party, organizer. Guards: `heading` is at most 10 words or website navigation; `legal` applies to the Official Rules only. No sentence changed between included and excluded.
- **Why:** Simpler categories; the sub-types added detail nobody needed for review.
- **Alternatives considered:** keeping the sub-types.
- **Reversibility:** easy.
- **Where:** `docs/requirements/coverage.yaml`, `scripts/check_requirements.py`.

### D-061 · Exclusion categories defined in one sentence each (amends D-060)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-060
- **Decision:** Each of the eight exclusion categories is defined in exactly one sentence, and the checker enforces it. `definition` now reads: "A Glossary entry, which explains a term but adds no requirement of its own." No sentence changed between included and excluded.
- **Why:** Short, unambiguous definitions are easier to apply the same way every time.
- **Alternatives considered:** multi-sentence definitions (D-058 to D-060).
- **Reversibility:** easy.
- **Where:** `docs/requirements/coverage.yaml`, `scripts/check_requirements.py`.

### D-062 · Status and coverage kept as Markdown tables (amends D-056)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-056
- **Decision:** `docs/requirements/status.yaml` and `coverage.yaml` become `STATUS.md` and `COVERAGE.md`, so they read well on GitHub. Each holds its data in Markdown tables with a fixed layout that `scripts/check_requirements.py` parses. `--format` rewrites both in canonical layout and `--check` fails if either is not in it, so the same data always gives the same files. The data did not change (verified by a round trip). `requirements.yaml` stays YAML. The category guards are now listed in the checker rather than in the coverage file.
- **Why:** Easier to read and review in the repository.
- **Alternatives considered:** keeping YAML (easier for scripts, harder to read).
- **Reversibility:** easy.
- **Where:** `docs/requirements/`, `scripts/check_requirements.py`, `CLAUDE.md`.

### D-063 · YAML stays the source; STATUS.md and COVERAGE.md are generated views (supersedes D-062)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Supersedes:** D-062
- **Decision:** `status.yaml` and `coverage.yaml` remain the files people edit. `STATUS.md` and `COVERAGE.md` are generated from them by `scripts/check_requirements.py`, alongside `REQUIREMENTS.md`, for reading on GitHub, and are never edited by hand. `--check` fails if any of the three views is out of date. The data is unchanged.
- **Why:** D-062 misread the request: the Markdown files were meant to supplement the YAML, not replace it.
- **Alternatives considered:** Markdown as the source (D-062).
- **Reversibility:** easy.
- **Where:** `docs/requirements/`, `scripts/check_requirements.py`, `CLAUDE.md`.

### D-064 · Track the starter template's guidance separately from the requirements
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** `docs/requirements/template_guidance.yaml` tracks 34 items (TG-1 to TG-34) that the organizers' starter template adds beyond the Official Rules and the Handbook, from `docs/REPO_SETUP_GUIDE.md`, `examples/command-contract/README.md`, `README.md`, `docs/DATA_PROVENANCE.md`, `docs/DISCLOSURES.md`, `docs/MODEL_AND_ASSUMPTIONS.md`, `docs/POLICY_SCENARIO_COMPARISON.md`, `docs/PRESENTATION_GUIDE.md` and `SECURITY.md`. Each has a verbatim quote, the requirements it helps meet, a status and notes. It also lists four places where `docs/CHALLENGE_SPEC.md` disagrees with the two documents (TD-1 to TD-4); the two documents win. Quotes are checked against the template files as first committed (commit 91f0e73), so filling in a template does not break the check. `TEMPLATE_GUIDANCE.md` is generated from it. These items are not requirements and never enter `requirements.yaml`.
- **Why:** The template shows how the organizers expect the requirements to be met; tracking it catches gaps such as the missing `.github/` workflows, push protection and private vulnerability reporting.
- **Alternatives considered:** folding the items into the step 2 and 3 work without tracking; adding them to `requirements.yaml` (rejected: requirements come only from the two documents).
- **Reversibility:** easy.
- **Where:** `docs/requirements/template_guidance.yaml`, `TEMPLATE_GUIDANCE.md`, `scripts/check_requirements.py`, `CLAUDE.md`.

### D-065 · Challenge requirements renamed and given one home, with the source PDFs inside it
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** `docs/requirements/` becomes `docs/challenge-requirements/`; `requirements.yaml` becomes `challenge_requirements.yaml` and `REQUIREMENTS.md` becomes `CHALLENGE_REQUIREMENTS.md`. The Official Rules and Handbook PDFs move from `materials/rules_and_competition/` to `docs/challenge-requirements/source/`, which is git-ignored (D-002). The checker now fails when a PDF is missing on a team member's computer, and skips the document checks only in CI (where the `CI` environment variable is set). `CHALLENGE_REQUIREMENTS.md` shows each requirement's Check (CI, agent or human) again.
- **Why:** One folder for everything about the challenge requirements; the name says whose requirements they are. Moving the PDFs into `docs/` had left them un-ignored and the checker silently skipping its document checks.
- **Alternatives considered:** keeping the PDFs in `materials/` (already ignored); the folder name `challenge_requirements` (the hyphenated form matches other repository paths such as `command-contract` and reads well in URLs).
- **Reversibility:** easy.
- **Where:** `docs/challenge-requirements/`, `scripts/check_requirements.py`, `.gitignore`, `CLAUDE.md`, `materials/TO_DOWNLOAD.md`.

### D-066 · Template guidance carries a Check, like the requirements (amends D-064)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-064
- **Decision:** Every TG and TD item in `template_guidance.yaml` has a `check` (ci, agent, human), validated by the checker and shown as a Check column in `TEMPLATE_GUIDANCE.md`. The four discrepancies (TD-1 to TD-4) are checked by a review agent and a person.
- **Why:** Template guidance should be verified the same way the challenge requirements are.
- **Reversibility:** easy.
- **Where:** `docs/challenge-requirements/template_guidance.yaml`, `TEMPLATE_GUIDANCE.md`, `scripts/check_requirements.py`.

### D-067 · Template discrepancies are not tracked; the two documents prevail (amends D-064, D-066)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-064, D-066
- **Decision:** TD-1 to TD-4 (places where `docs/CHALLENGE_SPEC.md` differs from the Official Rules and the Handbook) are removed. Where any template file differs from the two documents, the Official Rules and the Handbook prevail (PRIN-6), so no list of differences is kept and no note is added to `CHALLENGE_SPEC.md`. TD IDs are retired.
- **Why:** The precedence is already settled by the documents themselves; tracking each difference adds nothing.
- **Reversibility:** easy.
- **Where:** `docs/challenge-requirements/template_guidance.yaml`, `CLAUDE.md`.

### D-068 · All of materials/ is git-ignored; the source list moves to docs/REFERENCES.md (settles O-07)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Settles:** O-07
- **Decision:** `.gitignore` ignores the whole `materials/` folder instead of selected files. `materials/TO_DOWNLOAD.md` moves to `docs/REFERENCES.md`, which lists every reference document and where to get it. The seven Arizona statute and fact-sheet PDFs are untracked (local copies kept); they remain in earlier commits, which is acceptable for public government documents. Two citations in `config/reform_events.yaml` that named local files now give the official link or a citation instead. `Claude outputs/` is also git-ignored.
- **Why:** One rule instead of per-file decisions, so nothing new in `materials/` (reports, notes, recordings) can be committed by accident; sources are fetched from where they are published (DATA-1).
- **Alternatives considered:** keeping the Arizona PDFs tracked; ignoring `materials/` but keeping `TO_DOWNLOAD.md` inside it.
- **Reversibility:** easy.
- **Where:** `.gitignore`, `docs/REFERENCES.md`, `config/reform_events.yaml`.

### D-069 · The requirements checker reads the PDFs with PDFium, not Poppler; Python packages listed in requirements.txt
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** `scripts/check_requirements.py` reads the Official Rules and Handbook PDFs with `pypdfium2` (Apache-2.0 or BSD-3-Clause) instead of Poppler's `pdftotext` (GPL). Its normalization also turns PDFium's line-break hyphen marker (U+FFFE) into a hyphen and removes the challenge website's menu, like the page headers and footers. The coverage ledger moves to `splitter: v2` (version 3.4): three entries got new hashes (the opening sentence of each document, where `pdftotext` had mixed in the website menu) and Handbook segments 77 and 78 (the dataset list, which `pdftotext` had split around a note our team added to the PDF) are now one segment mapped to DATA-5 and DATA-6, so later Handbook segments are numbered one lower (468 segments). No sentence moved between included and excluded, and no requirement changed. A new `requirements.txt` lists every Python package the project uses, pinned with its licence: PyYAML (MIT), pypdfium2, openpyxl (MIT).
- **Why:** Poppler is copyleft; dependencies must be permissive (LIC-3, LIC-4), and the checker could not run without it. The project had no dependency manifest, so the SBOM could not see PyYAML or openpyxl (LIC-3: "Your SBOM ... is the source of truth").
- **Alternatives considered:** installing Poppler locally and flagging it under LIC-3 (copyleft tool in the workflow); pdfminer.six and pypdf (both permissive, but they matched far fewer recorded sentences).
- **Reversibility:** easy.
- **Where:** `scripts/check_requirements.py`, `docs/challenge-requirements/coverage.yaml`, `requirements.txt`, `tests/test_check_requirements.py`.

### D-070 · The November 11 audit files are locked
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** The six files in `docs/audit/` are never edited, renamed or deleted. `config/locked_files.yaml` pins each to its SHA-256 (taken from commit 13e4924, identical to the files as written on November 11); `scripts/check_locked_files.py` fails if one is missing or changed, and `tests/test_locked_files.py` runs that check in the test suite, so CI enforces it once CI runs the tests. A locked file may change only after a dated decision-log entry, with its hash updated in the same commit. New files may be added to `docs/audit/`.
- **Why:** The audit is a historical record of the project's state at the November 11 checkpoint.
- **Alternatives considered:** relying on review alone.
- **Reversibility:** easy (remove the entries), by decision only.
- **Where:** `config/locked_files.yaml`, `scripts/check_locked_files.py`, `tests/test_locked_files.py`, `CLAUDE.md`.

### D-071 · Starter template files are kept and change only as their policy allows (adopts P-21, with adjustments)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Settles:** P-21
- **Decision:** Every file from the organizers' starter template (`theturnout/housing-challenge-starter-template`, pinned at commit 8ba8492) must stay in the repository and may change only as its policy in `config/template_manifest.yaml` allows: **locked** (unchanged), **add-only** (`.gitignore`, `NOTICE`: original lines kept in order), **fill-in** (`README.md`, `data/README.md` and the four document templates: non-placeholder text kept in order, placeholders replaced), or **configured** (edited only where the template says to, pinned to our version). Adjustments to the proposal: `.github/workflows/codeql.yml` is configured (languages: Python and JavaScript) and `.github/dependabot.yml` is configured (a `pip` block for `requirements.txt`, since the template's example uses `uv`); `ci.yml` stays locked because its default job runs our scripts. The six missing template files are restored, the template's `.gitignore` lines (including its secret protections) are restored ahead of ours, and the reworded sentence in `data/README.md` is restored with our note on a new line. `scripts/check_template.py` enforces the policies and reports unreplaced placeholders, which fail from 2026-12-10; `tests/test_check_template.py` runs it. Re-pinning to a newer template needs a decision first.
- **Why:** The template is the organizers' expected setup; keeping it intact avoids drift and shows reviewers the starting point.
- **Alternatives considered:** the original P-21 lists (with `codeql.yml` and `dependabot.yml` locked); no rule.
- **Reversibility:** moderate.
- **Where:** `config/template_manifest.yaml`, `scripts/check_template.py`, `tests/test_check_template.py`, `.github/`, `.env.example`, `.gitignore`, `data/README.md`.

### D-072 · Command contract and CI: setup, run and test scripts run by the template's workflow
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** `scripts/setup.sh` (creates `.venv/` and installs `requirements.txt`), `scripts/run.sh` (starts the dashboard) and `scripts/test.sh` (unit tests, then `check_requirements.py --check`, `check_locked_files.py` and `check_template.py`) are the README's Setup, Run and Test commands. The template's unchanged `ci.yml` runs setup and test on every push and pull request; `test.sh` fetches full git history in CI so the template-quote check runs. The requirements checker now also fails when an evidence path is git-ignored, since it would be missing from a clean checkout (this caught `data/raw/download_log.tsv` as DATA-1 evidence, now removed). Verified on a clean copy of the repository with `CI` set. CodeQL and Dependabot are configured; CodeQL, secret scanning, push protection and private vulnerability reporting are switched on when the repository goes public.
- **Why:** GATE-1 and GATE-2 require documented commands that work from a clean checkout, and JUDGE-R6 rewards CI.
- **Alternatives considered:** a Python-only CI job (would mean editing `ci.yml`); a Makefile.
- **Reversibility:** easy.
- **Where:** `scripts/setup.sh`, `scripts/run.sh`, `scripts/test.sh`, `README.md`, `scripts/check_requirements.py`, `docs/challenge-requirements/status.yaml`, `template_guidance.yaml`.

### D-073 · Stay private until about December 7, then go public
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** The repository stays private while the tool is built and goes public around **2026-12-07** (previously planned for about November 20). The rules require a public repository only for the submission (GATE-6). Before going public: (1) scan the full git history locally with gitleaks (MIT; run on this computer, not a project dependency); (2) add a CodeQL configuration that skips the vendored third-party files in `design/mockups/vendor/`, a change the `codeql.yml` policy allows (D-071), recorded when made; (3) review the repository for anything that should not be published, since the decision log, audit and planning notes become public too. On going public: switch on secret scanning, push protection and private vulnerability reporting, confirm CodeQL runs, and clear or justify every finding by the 2026-12-10 feature freeze. Dependabot alerts are switched on now, since they work on private repositories.
- **Why:** Limits how long other teams can see the approach, while leaving about three days to clear CodeQL and secret-scanning findings (GATE-3, GATE-4) before the freeze and an early submission around 2026-12-12.
- **Alternatives considered:** going public around November 20 (more time for findings, more exposure); going public on submission day (no time to clear findings).
- **Reversibility:** easy until the repository is public.
- **Where:** `docs/challenge-requirements/status.yaml` (GATE-3, GATE-4, GATE-6).

### D-074 · Every `ci` check has a test named after its requirement, and statuses must match test results
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** `tests/test_challenge_requirements.py` holds one test for each of the 51 items marked `ci` (46 requirements and 5 template-guidance items), named after the item's existing ID (GATE-5 -> `test_GATE_5_...`). `scripts/check_requirements.py` fails if an item marked `ci` has no such test, or a test names an item not marked `ci`. Each test's outcome must agree with the item's status: an item marked `met` or `not_applicable` must pass, or CI fails; for any other status a failing test is a known gap, reported as skipped with the reason; tests that need the model or an unmade deliverable are skipped as pending, with the reason. `tests/test_check_requirements_rules.py` (29 tests) checks that the rules on `challenge_requirements.yaml`, `status.yaml`, `coverage.yaml` and `template_guidance.yaml` are enforced, by breaking each rule in a copy of the real data. `scripts/test.sh` prints each skipped test's reason. On first run, LIC-4, JUDGE-R1, JUDGE-R6 and TG-16 were verified and marked met. Together with the locked audit files (D-070) and the template rule (D-071), the suite is now 129 tests.
- **Why:** A `ci` mark should mean an automated check exists, and a `met` status should be proven on every run.
- **Alternatives considered:** a `tests:` field in `status.yaml` (one more thing to keep in sync).
- **Reversibility:** easy.
- **Where:** `tests/test_challenge_requirements.py`, `tests/test_check_requirements_rules.py`, `scripts/check_requirements.py`, `scripts/test.sh`, `CLAUDE.md`.

### D-075 · The requirements checker checks the PDFs' fingerprints instead of re-reading their text (amends D-056, D-069)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-056, D-069
- **Decision:** With the manual review done, `scripts/check_requirements.py` no longer extracts the PDFs' text, splits it into sentences, re-verifies the quotes or matches `coverage.yaml` sentence by sentence; the per-category guards and the full-text coverage report go with it. It now checks that each PDF matches the SHA-256 fingerprint in `challenge_requirements.yaml`; if either document changes (Rules §22, LEGAL-11), the check fails and that document's requirements and coverage are re-reviewed by hand. Everything else stays: the structure checks on all four YAML files, the `ci` test links (D-074), the template-guidance quote check, git-ignored evidence detection and the four generated Markdown views. `coverage.yaml` keeps its hashes and first words as the record of the review. `pypdfium2` is removed from `requirements.txt`. `tests/test_check_requirements.py` now tests the fingerprint check; the guard tests are removed from `tests/test_check_requirements_rules.py`. The two files are then merged into one, `tests/test_check_requirements.py`, holding the rule tests and the fingerprint tests for the checker. The checker shrinks from about 770 to about 570 lines.
- **Why:** The review is not meant to be reproduced; what matters on every run is knowing whether a document changed and keeping the YAML files consistent. One less dependency to license, pin and watch.
- **Alternatives considered:** keeping the full sentence comparison (names exactly which sentences changed); dropping the checker entirely (no consistency checks, views would go stale).
- **Reversibility:** moderate (the removed code is in git history, commit 13e4924 onward).
- **Where:** `scripts/check_requirements.py`, `docs/challenge-requirements/coverage.yaml`, `challenge_requirements.yaml`, `requirements.txt`, `tests/test_check_requirements.py`, `tests/test_check_requirements_rules.py`, `README.md`.

### D-076 · The test run reports open items instead of "all passed", and fails on missing packages
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** `scripts/test.sh` ends with the number of known gaps and checks pending the model, and names any eligibility gates (GATE-*) not yet met, instead of "All tests and checks passed." It stops with an error if the packages in `requirements.txt` are not installed, and the licence check treats a missing package as a known gap rather than pending. `scripts/setup.sh` uses `python3 -m venv --clear`, so a `.venv` built on another machine is rebuilt. Known gaps still skip rather than fail.
- **Why:** Skipped checks read as passes; 42 skips, including unmet gates and a broken environment, sat under "All tests and checks passed."
- **Alternatives considered:** failing known gaps after a set date (not adopted yet).
- **Reversibility:** easy.
- **Where:** `scripts/test.sh`, `scripts/setup.sh`, `tests/test_challenge_requirements.py`.

### D-077 · A Makefile and an opt-in pre-commit hook
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** A root `Makefile` with `setup`, `test` and `run` targets that only call the three scripts, and a `hooks` target that sets `core.hooksPath` to the tracked `.githooks/` folder, whose `pre-commit` runs `scripts/test.sh` and blocks the commit on failure. Each clone opts in once with `make hooks`; `git commit --no-verify` skips it. CI on GitHub stays the check of record.
- **Why:** Catch failures before they are committed, not only after a push.
- **Alternatives considered:** the `pre-commit` framework (another dependency); a hook outside version control (not shared).
- **Reversibility:** easy.
- **Where:** `Makefile`, `.githooks/pre-commit`, `README.md`.

### D-078 · The vendored JavaScript is listed in package.json and package-lock.json
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** A root `package.json` lists the libraries copied into `design/mockups/vendor/` (d3 7.9.0, topojson-client 3.1.0, @mlc-ai/web-llm 0.2.86, us-atlas 3.0.1) at exact versions, and `package-lock.json` (made with `npm install --package-lock-only --ignore-scripts`) pins their 43 packages with licences. Nothing is installed; the vendored files stay as they are. Dependabot watches npm with version-update PRs off (`open-pull-requests-limit: 0`), since those would change `package.json` but not the vendored files; security alerts still apply. The LIC-3 test checks that each vendored file's version matches `package.json` and the vendor README; the LIC-4 test reads the JavaScript licences from `package-lock.json` instead of our hand-written table. `node_modules/` is git-ignored.
- **Why:** The SBOM is the source of truth (LIC-3) and is built from manifests; without one the vendored JavaScript was invisible to it and to Dependabot. Closes LIC-3, LIC-4 and JUDGE-R7; GATE-7 waits only for the SBOM export on GitHub.
- **Alternatives considered:** installing the libraries with npm and dropping the vendored copies (adds a build step and `node_modules`); leaving version-update PRs on (they would leave the vendored files behind).
- **Reversibility:** easy.
- **Where:** `package.json`, `package-lock.json`, `.github/dependabot.yml`, `config/template_manifest.yaml`, `.gitignore`, `design/mockups/vendor/README.md`, `tests/test_challenge_requirements.py`, `docs/challenge-requirements/status.yaml`.

### D-079 · The test summary lists each open item, separating what a person must check
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-076
- **Decision:** `tests/test_challenge_requirements.py` gains a third outcome, `YouCheck`: everything automated passes and a person must confirm the rest (GATE-1, GATE-3, GATE-4, GATE-7, LEGAL-11, PROC-6, TG-9). Once that person marks the item met, its test passes. GATE-2 and JUDGE-U4 move from known gap to pending the model. `scripts/summarize_tests.py` ends every `scripts/test.sh` run with four lists: TO CHECK and KNOWN GAPS (each item with its reason), PENDING THE MODEL (IDs), and the count of items with no automated test (checked by a person, per the Check column), then every eligibility gate not yet met, from `status.yaml`.
- **Why:** "Known gap" did not say whether code or a person was needed, and the count alone did not say which items were open.
- **Reversibility:** easy.
- **Where:** `tests/test_challenge_requirements.py`, `scripts/summarize_tests.py`, `tests/test_summarize_tests.py`, `scripts/test.sh`.

### D-080 · Person-checked items can expire and come back for re-checking
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-079
- **Decision:** An entry in `status.yaml` may set `recheck_days` (a whole number, only where `check` includes `human`). Once the item is met, its YouCheck test passes only until `as_of` plus `recheck_days`; after that it returns to the TO CHECK list as "re-check due" until a person checks again and sets `as_of` to that day. It is a reminder, not a failure, so commits are not blocked. LEGAL-11 (live Official Rules and Handbook pages), GATE-4 (CodeQL and Dependabot findings) and GATE-7 (the SBOM) get `recheck_days: 7` (GATE-4 and GATE-7 later dropped it, D-082).
- **Why:** Some confirmations go stale: the organizers can change the live documents during the challenge (Rules §22), so a one-time "met" would hide a later change.
- **Alternatives considered:** failing the run when overdue (would block commits for a reading task).
- **Reversibility:** easy.
- **Where:** `scripts/check_requirements.py`, `tests/test_challenge_requirements.py`, `tests/test_check_requirements.py`, `docs/challenge-requirements/status.yaml`.

### D-081 · CodeQL skips itself while the repository is private; GATE-1 and TG-9 met with weekly re-checks
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-072, D-080
- **Decision:** The CodeQL job in `.github/workflows/codeql.yml` runs only when the repository is public (`if: github.event.repository.private == false`), so while private (D-073) it shows as skipped instead of failing, and a red mark on a commit always means something real. It starts running on its own when the repository goes public, when GATE-4 needs it. GATE-1 and TG-9 are met: CI #1 passed on GitHub for commit d16e8cc, confirmed by Jacob. Both include `human` in `check`. A new optional field, `remind`, prints a line under REMINDERS on every test run with nothing to record; GATE-1 uses it ("glance at the Actions tab on GitHub: the latest CI run should be green"), so a later red run is noticed without editing status.yaml weekly. `recheck_days` and `remind` are validated in `template_guidance.yaml` too.
- **Why:** Expected CodeQL failures on every push would hide a real CI failure; the local tests cannot see GitHub's run results.
- **Alternatives considered:** reading run results from the GitHub API in `scripts/test.sh` (needs a token, and cannot work inside CI itself); `recheck_days` on GATE-1 and TG-9 (a weekly edit for something that only needs a glance).
- **Reversibility:** easy.
- **Where:** `.github/workflows/codeql.yml`, `config/template_manifest.yaml`, `scripts/check_requirements.py`, `docs/challenge-requirements/status.yaml`, `docs/challenge-requirements/template_guidance.yaml`.

### D-082 · ONCE PUBLIC items, and a countdown in the test summary
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-079, D-080
- **Decision:** A fourth test outcome, `OncePublic` (a kind of person's check), is for checks that can only happen after the repository goes public: GATE-3 (secret scanning and push protection), GATE-4 (a clean CodeQL run; Dependabot alerts are already on) and GATE-6 (making it public, which now has a test, so its check is `ci, human`). They are listed last in the test summary under ONCE PUBLIC instead of TO CHECK; PROC-6 stays on TO CHECK because it comes before going public. GATE-4 drops `recheck_days`; once met it gets a `remind` line for the Security tab. GATE-7 drops `recheck_days`, since GitHub rebuilds the SBOM on every push; one export near submission is enough. LEGAL-11 keeps its weekly re-check. The summary opens with COMING UP: upcoming official key dates from `challenge_requirements.yaml` (marked [official]) and our milestones from a new `milestones` list in `status.yaml` (requirements review 12-01, public 12-07, placeholders and feature freeze 12-10, early submission 12-12), each with days left. The gate line lists only requirements of kind `gate`, so GATE-8 (kind `process`: what happens if a gate fails) is left out, and the person-checked count is renamed NOT TESTED BY THIS RUN (reviewed at the Dec 1 full requirements review). ONCE PUBLIC prints just before the gate line.
- **Why:** Checks that cannot be done yet should not sit on the list of things to do now, and dates were nowhere in the run output.
- **Reversibility:** easy.
- **Where:** `tests/test_challenge_requirements.py`, `scripts/summarize_tests.py`, `tests/test_summarize_tests.py`, `scripts/check_requirements.py`, `tests/test_check_requirements.py`, `docs/challenge-requirements/status.yaml`.

### D-083 · Remove the double-click launchers (supersedes the launcher part of D-050)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Supersedes:** D-050 (launchers only)
- **Decision:** `Start HousingCast.bat`, `Start HousingCast.command` and `.gitattributes` (which only set their line endings) are deleted. They were not in the starter template. The dashboard starts through the README command contract: `bash scripts/run.sh` or `make run`. The dashboard mockup and `scripts/serve_dashboard.py` stay. Whether HousingCast becomes a double-click application is decided later.
- **Why:** Keep one documented way to run the tool until we choose to package it as an application; the launchers also disagreed with the README on the Python version (3.8 against 3.10).
- **Reversibility:** easy (the files are in git history, commit f555202).
- **Where:** `README.md`, `design/README.md`, `scripts/serve_dashboard.py`, `design/mockups/v4/js/` (`llm.js`, `chat.js`, `pages.js`).

### D-084 · AT CODE FREEZE items in the test summary
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-082
- **Decision:** A fifth test outcome, `AtFreeze` (a kind of person's check), is for checks that only mean something after the last code change. GATE-7 (export the SBOM and confirm it lists every dependency) moves from TO CHECK to a new AT CODE FREEZE section, printed after ONCE PUBLIC, to be done on 2026-12-10 (feature freeze).
- **Why:** The SBOM export works on a private repository, but GitHub rebuilds it on every push, so an export before the freeze would go stale.
- **Reversibility:** easy.
- **Where:** `tests/test_challenge_requirements.py`, `scripts/summarize_tests.py`, `tests/test_summarize_tests.py`, `docs/challenge-requirements/status.yaml`.

### D-085 · GATE-7 closes once; the SBOM export (DEL-7) and the disclosures check (DISC-4) move to the code freeze; shorter summary headings
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-084
- **Decision:** GATE-7 ("GitHub generates an SBOM automatically from your dependency manifests") goes back to TO CHECK: a person confirms once that the dependency graph lists the packages, and it stays met, since GitHub keeps the SBOM current on every push. The export for the submission belongs to DEL-7, which gets a test (check `ci, human`) and is listed under AT CODE FREEZE: export at the freeze, and again only if a dependency changes after it. DISC-4, once DISCLOSURES.md is filled in, is also listed under AT CODE FREEZE: compare its Dependency Licenses section with the exported SBOM and summarize exceptions (LIC-5). Summary headings are shortened to REMINDERS, TO CHECK, KNOWN GAPS and ONCE PUBLIC, and the "Still open:" line is removed.
- **Why:** An exported SBOM is a snapshot; only the final one matters for the submission, while the gate itself is about GitHub generating it.
- **Reversibility:** easy.
- **Where:** `tests/test_challenge_requirements.py`, `scripts/summarize_tests.py`, `docs/challenge-requirements/status.yaml`.

### D-086 · Pre-publication review started; SBOM checked by script; CodeQL skips vendored libraries
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-073, D-085
- **Decision:** `scripts/check_sbom.py` compares a GitHub SBOM export (git-ignored `sbom.json`) with `requirements.txt` and `package-lock.json`; the export after merging PR #2 lists all 45 pinned packages, so GATE-7 is met. DEL-7 runs the same script at the freeze, and its test reports whether a local export still matches the manifests (CI has no export, so there it only lists DEL-7). `.github/codeql/codeql-config.yml` makes CodeQL skip `design/mockups/vendor/`, referenced from `codeql.yml` (allowed by its policy, D-071). A sixth test outcome, `BeforePublic`, lists PROC-6 under a new BEFORE GOING PUBLIC section. Pre-publication review so far: gitleaks found no secrets in the full history; Jacob reviewed `planning/` and `docs/audit/` and found nothing private. Left: decide whether the Arizona bill PDFs (once in `materials/arizona/`) and the plan v1 to v4 PDFs in `planning/`, both in git history, may be published, and re-run gitleaks before going public.
- **Why:** Eyeballing a 50-entry dependency graph is error-prone; the PROC-6 test checks only the files tracked now, not git history, which also becomes public.
- **Reversibility:** easy.
- **Where:** `scripts/check_sbom.py`, `tests/test_check_sbom.py`, `.github/codeql/codeql-config.yml`, `.github/workflows/codeql.yml`, `config/template_manifest.yaml`, `tests/test_challenge_requirements.py`, `scripts/summarize_tests.py`, `docs/challenge-requirements/status.yaml`.

### D-087 · Corrections to D-074, D-075, D-079 and D-080 (record only)
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Corrects:** D-074, D-075, D-079, D-080
- **Decision:** No change to what was decided; this entry corrects the record. (1) D-074 says the suite "is now 129 tests". The count when D-074 was recorded was 120; it is 136 after D-086. (2) D-074 and D-075 name `tests/test_check_requirements_rules.py`. That file never reached a commit: its rule tests were merged into `tests/test_check_requirements.py` (D-075), which is where they live. (3) The test summary list D-079 and D-080 introduced as **YOU CHECK** was renamed **TO CHECK** (D-081 and D-085 use the new name). Commit e44caeb also replaced "YOU CHECK" with "TO CHECK" inside the text of D-079 and D-080, editing two recorded entries in place. Those two entries are left as they now stand rather than edited a second time; this entry records that the original wording was "YOU CHECK" (see commit d16e8cc). The test outcome class is still named `YouCheck` in `tests/test_challenge_requirements.py`.
- **Why:** The decision log is kept as written (entries are never silently rewritten); errors are corrected by a new entry.
- **Reversibility:** not applicable.
- **Where:** `planning/plan_v4/notes/decision_log.md`.

### D-088 · Pre-publication review: keep git history as it is
- **Date:** 2026-11-13 · **Decided by:** Jacob · **Amends:** D-086
- **Decision:** The Arizona bill PDFs that are in git history (tracked in `materials/arizona/` until 13e4924) stay there: they are public legislative records, so no history rewrite. The plan PDFs in `planning/` are published with the repository. Reference PDFs, Arizona's included, stay in `materials/`, git-ignored, and are listed in `docs/REFERENCES.md` (D-068); none go under `docs/`. PROC-6's remaining step: just before going public, re-run gitleaks over the full history and check what was committed since 2026-11-13, then mark it met.
- **Why:** Rewriting history would change every commit hash and require recreating the GitHub repository (pull request refs keep old commits) for files that are fine to publish.
- **Alternatives considered:** rewriting history with git filter-repo; starting a fresh repository from one commit (loses the record of the work).
- **Reversibility:** easy until the repository is public.
- **Where:** `docs/challenge-requirements/status.yaml` (PROC-6), `tests/test_challenge_requirements.py`.

### D-089 · The repository-check scripts move to scripts/checks/
- **Date:** 2026-11-13 · **Decided by:** Jacob
- **Decision:** `check_requirements.py`, `check_template.py`, `check_locked_files.py`, `check_sbom.py` and `summarize_tests.py` move from `scripts/` to `scripts/checks/`. They police the repository rather than make up the tool. The command contract (`setup.sh`, `run.sh`, `test.sh`) stays in `scripts/`, where the template's locked `ci.yml` looks for it, along with the tool's own scripts (`get_data.sh`, `fetch_az_adu_permits.py`, `serve_dashboard.py`, `get_ai_model.py`). References are updated in `scripts/test.sh`, the tests, the YAML files and their generated views, `config/`, `requirements.txt` and `CLAUDE.md`. Earlier decision-log entries, planning notes and the locked audit files keep the old paths as history.
- **Why:** Separate how we check the repository from what the tool does, while the number of scripts is small.
- **Alternatives considered:** splitting by language (would separate `get_data.sh` from `fetch_az_adu_permits.py`); a top-level `command-contracts/` folder (CI and the README's commands expect `scripts/`).
- **Reversibility:** easy.
- **Where:** `scripts/checks/`, `scripts/test.sh`, `tests/`, `docs/challenge-requirements/`, `config/`, `requirements.txt`, `CLAUDE.md`.

### D-090 · AI reviewer agents for the `agent` checks; the methods reviewer first
- **Date:** 2026-11-14 · **Decided by:** Jacob
- **Decision:** The requirements whose `check` includes `agent` are reviewed by AI reviewer agents defined in `.claude/agents/` (Claude Code subagent format). Each requirement names its reviewer in a new `reviewer` field in `status.yaml`. A reviewer judges only against the exact words in `challenge_requirements.yaml`, writes one file, `docs/reviews/<date>/<reviewer>.yaml` (format in `docs/reviews/README.md`), and never changes `status.yaml`: a person updates statuses after reading it, and for agent-only items the verdict plus a person's approval of the pull request is enough. `check_requirements.py` fails if a reviewer has no definition or is set on an item without an agent check; the new `scripts/checks/check_reviews.py` validates every review file (assigned items all present once, valid verdicts, evidence that exists, fixes for partly and does-not-meet) and runs in `scripts/test.sh`. The test summary adds AGENT REVIEWS: each reviewer's open items and last review, and the agent items with no reviewer yet. The first reviewer is `methods-reviewer` (23 items: PRIN-3, SCOPE-1, 2, 3, 5, 6, SCN-1 to 4, AVOID-1, 2, 4, JUDGE-T1, T4, M1 to M4, P1 to P4). Planned, one at a time: policymaker reader, code reviewer, data reviewer, legal and disclosure reviewer, mock judging panel, drift guard, figure checker, fresh-clone replicator, rules watcher, pre-publication sweeper, submission packager and a data scout.
- **Why:** 50 requirements need judgment that a test cannot give; an independent reviewer in a fresh context, held to the documents' words and leaving a committed record, makes that judgment repeatable and visible.
- **Alternatives considered:** one general reviewer for everything (too broad to be specific); running agents on every pull request through GitHub Actions (needs an API key secret and costs per run; possible later).
- **Reversibility:** easy.
- **Where:** `.claude/agents/methods-reviewer.md`, `docs/reviews/README.md`, `scripts/checks/check_reviews.py`, `tests/test_check_reviews.py`, `scripts/checks/check_requirements.py`, `scripts/checks/summarize_tests.py`, `scripts/test.sh`, `docs/challenge-requirements/status.yaml`, `CLAUDE.md`.

### D-091 · When agents run: a schedule, and /review for one, the due ones or all
- **Date:** 2026-11-14 · **Decided by:** Jacob · **Amends:** D-090
- **Decision:** `config/agent_schedule.yaml` gives each agent the paths it watches, a maximum age and milestones. An agent is due when it has never reviewed, when a watched file changed since the commit its last review covered (committed or not), when its last review is older than its maximum age, or when a milestone passed since then. `scripts/checks/agent_schedule.py` works this out; the test summary's AGENT REVIEWS section shows each agent as DUE (with the reasons) or up to date, so the check happens on every commit and in CI, while the review itself runs only when due. Agents are run by hand: `/review <agent>`, `/review due` or `/review all` (`.claude/commands/review.md`), or by asking Claude. `check_requirements.py` fails if a reviewer has no schedule entry. The methods reviewer watches `src/`, `config/states/`, `config/reform_events.yaml`, `config/preregistration.yaml`, the methods and scenario documents, `tests/` and `outputs/`; maximum age 7 days; milestones 2026-12-01 and 2026-12-10. Each later agent gets its schedule when it is added.
- **Why:** Jacob proposed a review on every commit; a full review on commits that do not touch the methods would cost a strong model's time and repeat the last verdict, so every commit checks whether a review is due instead.
- **Reversibility:** easy.
- **Where:** `config/agent_schedule.yaml`, `scripts/checks/agent_schedule.py`, `tests/test_agent_schedule.py`, `.claude/commands/review.md`, `scripts/checks/summarize_tests.py`, `scripts/checks/check_requirements.py`, `docs/reviews/README.md`.

### D-092 · The template's AI-assistant rules and pull request template become project standards
- **Date:** 2026-11-14 · **Decided by:** Jacob
- **Decision:** Every rule in `.github/copilot-instructions.md` applies to Claude and any other AI assistant (the project uses Claude instead of Copilot). The file is locked by the template check (D-071), so it stays in `.github/`; its rules are tracked as TG-35 to TG-48 in `template_guidance.yaml` and appear in `docs/challenge-requirements/TEMPLATE_GUIDANCE.md`. Seven have tests (TG-37 README contract and setup, TG-38 core-logic tests, TG-39 `.env`, TG-41 no datasets and provenance documented, TG-42 licence unchanged, TG-43 no copyleft or unknown licences, TG-44 copied code recorded); TG-35, TG-36, TG-45 and TG-46 are agent checks (TG-35 and TG-36 by the methods reviewer for now; TG-45 and TG-46 by the drift guard once added); TG-40, TG-47 and TG-48 are human checks. Its list of gating requirements and its project summary repeat GATE-1 to GATE-5, SCOPE-3, SCOPE-4 and SCN-5 and are not tracked twice. Because the file was added in commit 0e585c5, a TG item may now name its own `template_commit` for the quote check. Every pull request description follows `.github/PULL_REQUEST_TEMPLATE.md`, with project additions after its sections (CLAUDE.md).
- **Why:** The file holds the organizers' rules for AI-assisted work, which matter as much as the requirements; tracking them with checks keeps them from being forgotten. One pull request format makes reviews and the drift guard consistent.
- **Alternatives considered:** moving or copying the file into `docs/` (moving breaks the template check; a copy would drift).
- **Reversibility:** easy.
- **Where:** `docs/challenge-requirements/template_guidance.yaml`, `scripts/checks/check_requirements.py`, `scripts/checks/check_reviews.py`, `scripts/checks/summarize_tests.py`, `tests/test_challenge_requirements.py`, `.claude/agents/methods-reviewer.md`, `CLAUDE.md`.

### D-093 · Every file has an owner among the agents
- **Date:** 2026-11-14 · **Decided by:** Jacob · **Amends:** D-091
- **Decision:** `config/agent_schedule.yaml` gains an `unwatched` list: each path no agent watches, with a reason and, where one is planned, the agent that will take it (`until`). `tests/test_agent_schedule.py` fails if a file in the repository (tracked or new, not ignored) is neither watched by an agent nor listed as unwatched; if a watched path matches no file; if a path is both watched and unwatched; or if a file an agent's definition tells it to read (its "What to read" list, before the context-only line) is not among its watched paths. The test summary shows how many paths still wait for a planned agent. The methods reviewer stops watching `outputs/` (git-ignored, so changes there are invisible to git) and no longer lists `README.md` (it will belong to the policymaker reader). It watches only the model's tests (`tests/test_adu_permits.py`), not the tests of the repository checks, which otherwise made it due after every tooling change; new model tests are added to its watched paths and reading list. Each new agent takes its paths off the `unwatched` list.
- **Why:** So the watched paths cover everything they should and nothing they should not, and the gaps stay visible until every file has a reviewer.
- **Reversibility:** easy.
- **Where:** `config/agent_schedule.yaml`, `scripts/checks/agent_schedule.py`, `tests/test_agent_schedule.py`, `scripts/checks/summarize_tests.py`, `.claude/agents/methods-reviewer.md`.

### D-094 · Two more agents: the simplifier and the commenter
- **Date:** 2026-11-14 · **Decided by:** Jacob · **Amends:** D-090, D-091
- **Decision:** The **simplifier** (`.claude/agents/simplifier.md`) starts from concepts: it maps what each area of the project is for, then asks whether there is a simpler shape for it, which may mean cutting, merging, restructuring or rewriting, or adding something (a shared helper, one config file, one entry point) when that makes the whole simpler. Before any proposal it states what the current complexity buys; essential complexity stays. It proposes only, in a new `proposals` review format, each with the files, the change, why it is simpler, what it costs, the risk, the requirements or decisions it must keep satisfied, and a `decision` a person sets (pending, yes, no, later). Approved proposals are carried out in their own pull requests. The **commenter** (`.claude/agents/commenter.md`) writes and evens out comments so every file has the same cadence for judges, following the new `docs/CODE_STYLE.md` (file header, `--- section ---` comments, a docstring for every function, inline comments only for the why). It changes comments and docstrings only, on its own branch, as a pull request for a person to review; the new `scripts/checks/check_comment_only.py` fails if any code changed (Python syntax trees without docstrings, shell lines without comments, JavaScript without comments must match), and the commenter records its work in a `changes` review format. Schedules: the commenter is due when `src/`, `scripts/`, `tests/`, `design/build_mockup_data.py` or `design/mockups/v4/js/` change, weekly, and at the freeze; the simplifier, with a new `trigger_on_change: false` option, uses its broad watched paths (code, configuration, dashboard, documentation, agent tooling, plans) as scope and is due weekly and on December 1 and 10. Both take their paths off the `unwatched` list. They are built before the code reviewer.
- **Why:** AI-assisted code gets messy fast; simplicity takes judgment, so a person decides every simplification. Judges read the code: thorough, consistent comments make it followable (JUDGE-T6, JUDGE-T7, JUDGE-R2).
- **Alternatives considered:** a cutting agent that only removes code (simplicity is not always less); a commenter that only proposes (comments are low-risk, and writing them is most of the work; the comment-only check keeps code untouched).
- **Reversibility:** easy.
- **Where:** `.claude/agents/simplifier.md`, `.claude/agents/commenter.md`, `docs/CODE_STYLE.md`, `scripts/checks/check_comment_only.py`, `tests/test_check_comment_only.py`, `scripts/checks/check_reviews.py`, `tests/test_check_reviews.py`, `scripts/checks/agent_schedule.py`, `tests/test_agent_schedule.py`, `config/agent_schedule.yaml`, `docs/reviews/README.md`, `CLAUDE.md`.

### D-095 · Design principles: essentialism, pith and seams; the distiller's guardrails
- **Date:** 2026-11-14 · **Decided by:** Jacob · **Amends:** D-094
- **Decision:** `docs/DESIGN_PRINCIPLES.md` defines the project's taste in eight numbered principles: DP-1 essential (should it exist?), DP-2 pith (one purpose at its own level, stated in its name and first line; a high-level function tells one story; firm for files and public functions, light for small private helpers), DP-3 whole (one concept, one place; synthesize partial pieces), DP-4 seams (abstract along the axes the challenge says will vary: states, datasets, scenarios, years, outcomes; there, wrappers and pass-through layers are welcome; every abstraction names its axis), DP-5 granularity (a function, file or layer earns its existence), DP-6 readable over short, DP-7 structure mirrors purpose, DP-8 transparency is not clutter. They change only through a decision-log entry. The simplifier (renamed the distiller, `.claude/agents/distiller.md`; its first review is renamed `docs/reviews/2026-11-14/distiller.yaml`) now starts from a purpose map, asks essential, pithy, whole for each concept, covers file structure explicitly, and follows guardrails: it reads its earlier reviews and never re-proposes a "no" without new facts or undoes a "yes" without a shown problem; it gives its own earlier changes no special credit; merges must keep one pith and readability; additions must remove more complexity than they bring and add no scope; transparency and fixed files are protected; every move, merge, rename or cut lists all referencing files; risk is capped by date (low only from 2026-12-01; ideas only after the 2026-12-10 freeze). Proposals format 2 adds `pith`, `principles` (validated against the file), `axis` for additions and syntheses, and `references`; change types add `synthesize` and `rename`. CODE_STYLE.md makes the first line of every file header and docstring its pith sentence. Recorded decisions on the first distiller review: S1 to S4 and S6 to S9 yes (S4 with a tag so the in-tool AI can be restored), S5 no (the summary keeps its categories as built).
- **Why:** Simplicity without written taste drifts between runs and can fragment code into helpers or merge it into god functions; scalability (25% of the score; JUDGE-R2, JUDGE-R3) calls for abstraction at the seams, not everywhere or nowhere. A test run of the earlier simplifier on granularity alone found duplication to consolidate, a bug (Oregon's compliance dates rendered as Python text in the dashboard data) and declined a shared module for good reasons.
- **Reversibility:** easy.
- **Where:** `docs/DESIGN_PRINCIPLES.md`, `.claude/agents/distiller.md`, `.claude/agents/commenter.md`, `docs/CODE_STYLE.md`, `docs/reviews/README.md`, `scripts/checks/check_reviews.py`, `tests/test_check_reviews.py`, `config/agent_schedule.yaml`, `CLAUDE.md`, `docs/reviews/2026-11-14/distiller.yaml`.

### D-096 · "Pith" becomes "essence"; DP-1 becomes "Necessary"
- **Date:** 2026-11-14 · **Decided by:** Jacob · **Amends:** D-095
- **Decision:** The word "pith" is replaced by "essence" throughout the project's working files: DP-2 is now "Essence", CODE_STYLE.md asks for an essence sentence as the first line of every header and docstring, the distiller and commenter use the word, and the proposals format's `pith` field is now `essence` (validated by `check_reviews.py`). So that "Essence" is not confused with DP-1's "Essential", DP-1 is renamed "Necessary" (should it exist at all?); the distiller's three questions are now necessary, essence, whole. Recorded history keeps its wording: D-095 and the 2026-11-14 distiller review still say "pith" and "Essential".
- **Why:** "Essence" is plain language every judge knows, and matches how the idea was first put ("the very essence of what it is trying to do"); two near-identical principle names would blur two different questions.
- **Reversibility:** easy.
- **Where:** `docs/DESIGN_PRINCIPLES.md`, `docs/CODE_STYLE.md`, `.claude/agents/distiller.md`, `.claude/agents/commenter.md`, `docs/reviews/README.md`, `scripts/checks/check_reviews.py`, `tests/test_check_reviews.py`, `CLAUDE.md`.

### D-097 · materials/ splits into docs/references/ and private/
- **Date:** 2026-11-14 · **Decided by:** Jacob · **Amends:** D-002, D-068
- **Decision:** `materials/` is retired and its contents split by sensitivity. Reference documents (state statutes, bill texts and fact sheets, research reports) move to `docs/references/`, beside `docs/REFERENCES.md`, which lists them; private team material (meeting notes, recordings, webinar summaries that name people) moves to a root-level `private/`, never under `docs/`. Both are git-ignored, and `materials/` stays ignored so an old copy on a teammate's computer is never committed. `.gitignore` was changed before the move, so the files were never visible to git. The PROC-6 test now checks that nothing under `docs/references/`, `private/`, `materials/` or the challenge PDFs' folder is tracked. Paths in `docs/REFERENCES.md` are updated; older planning documents and decision entries keep the old paths as history. The local AI model files (`ai_models/`, git-ignored) were deleted; `scripts/get_ai_model.py` can fetch them again if the in-tool AI returns (S4).
- **Why:** One obvious home for each kind of document (DP-7): references next to their list, like the challenge PDFs in `docs/challenge-requirements/source/`. Keeping material that names people out of `docs/`, behind its own folder name, means one wrong ignore rule cannot publish it.
- **Alternatives considered:** moving everything into `docs/` (private material one ignore rule from publication); naming the folder `sources/` (confusable with data sources and `data/DATA_SOURCES.md`).
- **Reversibility:** easy.
- **Where:** `.gitignore`, `docs/REFERENCES.md`, `tests/test_challenge_requirements.py`, `docs/challenge-requirements/status.yaml`.

### D-098 · The code reviewer
- **Date:** 2026-11-14 · **Decided by:** Jacob · **Amends:** D-090
- **Decision:** `.claude/agents/code-reviewer.md` reviews the code against seven requirements: AVOID-5 (code the team can explain, tests of its core logic, no unaddressed security findings), JUDGE-T6 (well annotated), JUDGE-T7 (code explained, including AI-assisted code), JUDGE-R2 (modular, well documented), JUDGE-R3 (plug in alternative datasets), JUDGE-R4 (assumptions apart from mechanics) and JUDGE-M5 (tests show the code implements the method). It judges how well the code meets them by `docs/DESIGN_PRINCIPLES.md` and `docs/CODE_STYLE.md` (cited, not treated as extra requirements), reads the commenter's questions as leads on unexplained code, and writes the verdicts format. Schedule: due when the code, tests, dependency manifests, the two style documents or DISCLOSURES.md change; weekly; December 1 and 10. It takes `requirements.txt`, `package.json` and `package-lock.json` off the unwatched list.
- **Why:** Judges will scroll through the code; seven requirements depend on its quality, and AVOID-5 explicitly penalises code the team cannot explain or test.
- **Reversibility:** easy.
- **Where:** `.claude/agents/code-reviewer.md`, `config/agent_schedule.yaml`, `docs/challenge-requirements/status.yaml`.

### D-099 · Comment-only changes do not make an agent due
- **Date:** 2026-11-14 · **Decided by:** Jacob · **Amends:** D-091
- **Decision:** When working out whether an agent is due, `scripts/checks/agent_schedule.py` ignores `.py`, `.sh` and `.js` files whose code is the same as at the agent's last reviewed commit apart from comments and docstrings, using the normalizers of `check_comment_only.py`. Any change to code, and any change to other files, still counts.
- **Why:** After the commenter's pull request was merged, the methods reviewer and the commenter itself showed as due although no code had changed: the commenter records the commit it started from, so its own edits looked new.
- **Reversibility:** easy.
- **Where:** `scripts/checks/agent_schedule.py`, `tests/test_agent_schedule.py`, `config/agent_schedule.yaml`.

### D-100 · Work directly on main
- **Date:** 2026-11-15 · **Decided by:** Jacob · **Amends:** D-092, D-094
- **Decision:** The team works directly on `main`, without feature branches; the merged branches are deleted. Safety comes from the pre-commit hook, which runs the full tests before every commit (D-077), and CI on every push. The commenter records its starting commit and commits to `main` once `check_comment_only.py` passes, instead of using its own branch; the `branch` field of its review format becomes optional. The pull request template (D-092) applies whenever a pull request is used. First code review applied: AVOID-5 and JUDGE-T6 move from not_met to partial.
- **Why:** With one developer, branch switching and pull requests add steps without adding review; the tests already gate every commit.
- **Reversibility:** easy (branches can be used again at any time, for example when teammates join or the repository is public).
- **Where:** `CLAUDE.md`, `.claude/agents/commenter.md`, `docs/reviews/README.md`, `scripts/checks/check_reviews.py`, `docs/challenge-requirements/status.yaml`.

### D-101 · The comment-only check understands regexes, nested templates and shell end-of-line comments
- **Date:** 2026-11-15 · **Decided by:** Jacob · **Amends:** D-094
- **Decision:** `scripts/checks/check_comment_only.py` now keeps JavaScript regular expression literals as code (a `/` starts a regex after an operator, an opening bracket, a comma, the start of the code or a keyword such as `return`), follows template literals with nested `${ ... }` blocks the way JavaScript does, and removes shell end-of-line comments (a `#` outside quotes at the start of a word), while keeping quoted text, `${#var}` and heredoc text as code. Checked by inserting a comment beside every existing comment in every dashboard and shell file: no false alarms, and an added line of code is always caught. The scheduler's comment-only rule (D-099) uses the same code.
- **Why:** The check misread regexes and nested template literals in the dashboard code and counted shell end-of-line comments as code, which stopped the commenter from finishing `explore.js`, `audit_data.js` and `get_data.sh`.
- **Reversibility:** easy.
- **Where:** `scripts/checks/check_comment_only.py`, `tests/test_check_comment_only.py`.

### D-102 · design/ is for exploring, so the in-browser AI becomes a placeholder
- **Date:** 2026-11-15 · **Decided by:** Jacob · **Amends:** D-045 to D-049, D-095
- **Decision:** Everything in `design/` so far, the v4 dashboard included, is for exploring the data and sketching possible approaches, with placeholders; the product is not being built yet. Reviews judge it as such. The distiller's S4 is carried out by replacing the in-browser AI (chat, Ask AI sidebar, AI setup) with a placeholder panel that shows where an assistant could go, and deleting the code behind it: `llm.js`, the chat logic, `scripts/get_ai_model.py`, the model download routes in `scripts/serve_dashboard.py`, the vendored web-llm library and its `package.json` entry. The commit before removal is tagged so the working version can be restored. Folded into the approved distiller work, beside the Oregon dates bug: the duplicated `AN\s+` in `adu_permits.py`'s regex, the `serve_dashboard.py` fixes (allowlist folder-separator guard, negative Content-Length, non-object JSON body), the `--check` help text in `check_requirements.py`, and the unexplained `filters.txt` default in `get_data.sh`. CODE_STYLE.md now says docstrings belong only to files, functions and classes; comments inside code are ordinary comments.
- **Why:** The AI was built as a working feature for a dashboard that is itself exploratory; a placeholder keeps the idea visible without untested code to explain, secure and disclose.
- **Reversibility:** easy (tagged commit).
- **Where:** `docs/CODE_STYLE.md`; the S4 and fix work to follow in `design/mockups/v4/`, `scripts/`, `src/housing_model/ingest/adu_permits.py`, `package.json`.

### D-103 · Comments follow the published standards; Ruff checks Python docstrings
- **Date:** 2026-11-15 · **Decided by:** Jacob · **Amends:** D-094, D-095
- **Decision:** `docs/CODE_STYLE.md` is rewritten around the published standard for each language: PEP 257 docstrings with Google-style `Args:`, `Returns:` and `Raises:` sections (only where the name and signature do not make them obvious) and PEP 8 comments for Python; JSDoc (`@file`, `@param`, `@returns` where they add information) for JavaScript; the Google Shell Style Guide for shell. Our own conventions stay on top: the first line of every header and docstring states its essence (the PEP 257 summary line), comments explain why, cite requirement and decision IDs, docstrings only on files, functions and classes, TODOs point to a decision or issue and never to a person, and section markers are kept only for long files. Ruff (MIT, pinned `ruff==0.17.5` in `requirements.txt` as a development tool) checks Python docstrings against PEP 257 in the Google convention through `ruff.toml`, and `scripts/test.sh` runs it, so a problem fails the tests and CI; test methods are exempt because their names say what they check and `unittest -v` would print docstrings into the log the summary reads. The 19 existing problems were fixed (summary lines that wrapped, closing quotes, one capital letter), comments and docstrings only.
- **Why:** Best practice is to follow the published standard for each language, which reviewers recognise and tools can check, rather than a house style. A JavaScript linter would need an npm toolchain, so JSDoc and shell style are kept by the commenter and code reviewer instead.
- **Reversibility:** easy.
- **Where:** `docs/CODE_STYLE.md`, `ruff.toml`, `requirements.txt`, `scripts/test.sh`, `config/agent_schedule.yaml`, `CLAUDE.md`, `.claude/agents/commenter.md`, and docstrings in 11 Python files.

### D-104 · How much to comment: Version A
- **Date:** 2026-11-15 · **Decided by:** Jacob · **Amends:** D-103
- **Decision:** Comments are written for a reader who can read code but does not know the project or housing policy, and every file header should be clear to a judge with no coding background. The level of detail is set by "Version A", now the reference excerpt in `docs/CODE_STYLE.md`: a file header with a plain-language first line, a short paragraph of background and what the code does in plain words, and why the file matters; docstrings for classes and functions; a sentence under each section marker saying why that group exists; and a `#` comment above each test describing the real situation it covers. Every sentence must be true of the code. Compared and not chosen: a more detailed guided version (about twice the length), a line-by-line narrated version (about three times), and a variant naming every step and outcome of the method.
- **Why:** The earlier comments were too terse for an outsider; Version A explains what the code does and why at a length a reader will actually read.
- **Reversibility:** easy.
- **Where:** `docs/CODE_STYLE.md`.

### D-105 · Transparency: AI disclosure, a generated provenance table, a glossary and a key decisions guide
- **Date:** 2026-11-15 · **Decided by:** Jacob
- **Decision:** (1) `docs/DISCLOSURES.md`'s AI-Assisted Code Generation section describes how Claude was used and how its work is kept accountable (tests on every commit and push, AI reviewers whose reviews are published in `docs/reviews/`, written rules in `CLAUDE.md`, code commented to `docs/CODE_STYLE.md`, a person deciding every change), and records that Anthropic's Commercial Terms (effective 2025-06-17) and Consumer Terms (effective 2025-10-08) assign Anthropic's rights in outputs to the customer or user, so the code can be released under Apache-2.0. (2) `config/datasets.yaml` lists every dataset with publisher, address, folder, release, licence and category; `scripts/build_provenance.py` writes the Dataset Inventory table in `docs/DATA_PROVENANCE.md` from it, taking access dates from the download log, keeping the template's own table header, and `--check` in `scripts/test.sh` fails if the table is out of date. The Mesa and Tempe permit data's licences and the League of Arizona Cities data's reuse terms are marked to confirm. (3) `docs/GLOSSARY.md`: plain-language meanings of the tool's terms. (4) `docs/KEY_DECISIONS.md`: the choices that most shape the project and why, written for judges in its own words; the decision log stays in the repository as the team's working record, not something judges are pointed to. Model-method decisions are added there after the redesign.
- **Why:** Transparency is 30% of the score (JUDGE-T2, T3, T7, U5, DISC-1, DATA-2), and these four need no model.
- **Reversibility:** easy.
- **Where:** `docs/DISCLOSURES.md`, `config/datasets.yaml`, `scripts/build_provenance.py`, `tests/test_build_provenance.py`, `docs/DATA_PROVENANCE.md`, `docs/GLOSSARY.md`, `docs/KEY_DECISIONS.md`, `scripts/test.sh`, `config/agent_schedule.yaml`.

### D-106 · Our documents move into docs/guide/, docs/standards/ and docs/references/; /review becomes /run-agent
- **Date:** 2026-11-15 · **Decided by:** Jacob · **Amends:** D-091, D-097, D-104, D-105
- **Decision:** The starter template's submission documents stay at `docs/`; documents we wrote move into folders by audience: `docs/guide/` for readers and judges (GLOSSARY.md, KEY_DECISIONS.md), `docs/standards/` for how we build (DESIGN_PRINCIPLES.md, CODE_STYLE.md), and `docs/references/REFERENCES.md`, now beside the local reference PDFs it lists; `.gitignore` ignores everything in `docs/references/` except that list. `docs/challenge-requirements/`, `docs/reviews/` and the locked `docs/audit/` are unchanged. References are updated everywhere except recorded history. Review files' evidence is now checked against the commit each review records as well as the current files, so moving a file does not break older reviews. The agent command is renamed from `/review` to `/run-agent`, so it does not clash with Claude Code's built-in `/review`. The commenter's instructions gain an explicit checklist of what "meets the standard" means at the Version A level (plain-language file header with background, a docstring for every class and function, a sentence under each section marker, a comment above every test, every sentence true of the code), after its second run made only small changes because it judged most files acceptable.
- **Why:** One obvious home per kind of document (DP-7), with the template's documents clearly apart from ours; an agent command that cannot be shadowed; a commenter that applies the level the team chose.
- **Reversibility:** easy.
- **Where:** `docs/guide/`, `docs/standards/`, `docs/references/REFERENCES.md`, `.gitignore`, `scripts/checks/check_reviews.py`, `tests/test_check_reviews.py`, `tests/test_challenge_requirements.py`, `.claude/commands/run-agent.md`, `.claude/agents/commenter.md`, and path references across the repository.

### D-107 · The decision log moves to planning/decision_log.md; a planning README
- **Date:** 2026-11-15 · **Decided by:** Jacob · **Amends:** D-095 (distiller S1 and S2)
- **Decision:** This log moves from `planning/plan_v4/notes/decision_log.md` to `planning/decision_log.md`, so it outlives plan v4 as the running record across plan versions. Live references are updated, including the dashboard server's allowlist and page link, `design/build_mockup_data.py`, `config/preregistration.yaml`, the methods reviewer, `CLAUDE.md` and `status.yaml`; recorded history (older entries here, past reviews, the locked audit, dated plan notes) keeps the old path. `planning/README.md` explains the folder: v4 is being replaced and v5 is in progress, the decision log is current, earlier plans are kept unchanged as history, and plan v5 goes in `planning/plan_v5/` with the same layout as v4.
- **Why:** The project's main working record should not end up inside a superseded plan's folder, and the plan revamp needs a ready, documented place (distiller proposals S1 and S2, approved).
- **Reversibility:** easy.
- **Where:** `planning/decision_log.md`, `planning/README.md`, `scripts/serve_dashboard.py`, `design/mockups/v4/js/pages.js`, `design/build_mockup_data.py`, `design/README.md`, `config/preregistration.yaml`, `.claude/agents/methods-reviewer.md`, `CLAUDE.md`, `docs/challenge-requirements/status.yaml`.

### D-108 · A priority queue; modularity made explicit for the code reviewer
- **Date:** 2026-11-15 · **Decided by:** Jacob
- **Decision:** `PRIORITY_QUEUE.md` at the repository root lists every planned task, most important first, grouped by deadline, each with who does it and what it depends on; it is updated in the same commit whenever a task is finished, added or reprioritised (rule in `CLAUDE.md`), and finished tasks leave it. Modularity gets no new agent: JUDGE-R2 and R3 stay with the code reviewer, whose instructions now spell out a modularity checklist (one purpose per module, state-specific values only in configuration, a plug-in test on a made-up second state, one-way module dependencies, no helper sprawl or god functions); the distiller proposes restructuring; and the plug-in test and a no-state-values-in-model-code test are queued for the model build with plan v5. The teammates' names in this log's opening paragraph stay for now (Jacob, 2026-11-15).
- **Why:** One ordered list of what to do next, against the deadlines; modularity is best proved by a test that adds a state without touching the model.
- **Reversibility:** easy.
- **Where:** `PRIORITY_QUEUE.md`, `CLAUDE.md`, `.claude/agents/code-reviewer.md`, `config/agent_schedule.yaml`.

### D-109 · A third-party file about to be committed always fails the tests
- **Date:** 2026-11-15 · **Decided by:** Jacob · **Amends:** D-097
- **Decision:** The PROC-6 test now fails outright, whatever PROC-6's status, when a file under `materials/`, `private/`, `docs/references/` (except its list) or the challenge PDFs' folder, a zip file, or a PDF outside `planning/` would be committed; previously, with PROC-6 still partial, such a file showed only as a known gap and the commit went through. The pre-commit hook therefore blocks the commit. Prompted by 17 newly added reference PDFs saved at the top of `docs/`, where git could see them; they were moved, uncommitted, to `docs/references/_to_sort/`.
- **Why:** Once the repository is public, a committed third-party document cannot be taken back without rewriting history.
- **Reversibility:** easy.
- **Where:** `tests/test_challenge_requirements.py`.

### D-110 · References organised by place, tagged by Harvard GSD category, listed once in references.yaml
- **Date:** 2026-11-15 · **Decided by:** Jacob · **Amends:** D-068, D-097, D-106
- **Decision:** Reference documents live in `docs/references/` in one folder per place (`national/`, `arizona/`, `california/`, `oregon/` (new; Portland's reports moved here from `other-states/`), `other-states/`), git-ignored, with readable file names. Every reference is listed once in `docs/references/references.yaml` with its place, its tags from the Harvard Graduate School of Design's missing middle obstacles and opportunities (Parking; Minimum Lot Size and Efficient Land Use; Lot Coverage and Setback Rules; FAR and Density; Building Code; Development Review Process; Financing: Diversifying the Developer Pool; Public-Private Partnership; Making the Missing Middle Pencil) and the benchmark scenarios it informs. `scripts/build_references.py` generates `REFERENCES.md` with views by category, by place and by scenario, plus websites and tools, what is still to get, and strategy reading; `--check` in `scripts/test.sh` fails if it is out of date or the list has mistakes. 17 new documents were added (R1 to R13 and R21 to R28 among others), and three websites and tools: Cascadia Partners' projects (W1), ShortStack Housing (W2) and the Terner Labs Housing Policy Simulator (W3, which covers Tucson, Phoenix and Flagstaff). Interactive tools cannot be saved, so each use is recorded (inputs, outputs, date) in `docs/references/notes/`, where our own notes on references also go; the list, the page and the notes are committed, the documents are not. Some earlier documents gained tags (S3, S4, S6, R23, R24).
- **Why:** Many documents fit several categories; one physical home per file plus tags avoids copies, and generated views stay in step with the list.
- **Reversibility:** easy.
- **Where:** `docs/references/references.yaml`, `docs/references/REFERENCES.md`, `docs/references/notes/README.md`, `scripts/build_references.py`, `tests/test_build_references.py`, `scripts/test.sh`, `.gitignore`, `tests/test_challenge_requirements.py`, `config/agent_schedule.yaml`.

### D-111 · Direction: Plan E, one cost engine with policy, evidence and project views, built for any state
- **Date:** 2026-11-17 · **Decided by:** Jacob, with the team (text agreed by email on 2026-11-17; to be confirmed at the team meeting, and changed by a new entry if the meeting changes it) · **Supersedes:** D-016 (core scenarios), D-018 and D-019 (the multi-state ADU training design), D-026 (Arizona's early adopters as training) and plan v4's research hypotheses · **Keeps:** D-017 (permits as the outcome)
- **Decision:** "HousingCast builds Plan E: one cost engine, with policy, evidence and project views. It is built for any state; Arizona is the worked example, and New Mexico shows it works with thin data. It covers the baseline, ADUs, 2 to 6-home middle housing, parking and fees. The baseline includes current state law, and parking and fee changes apply to all new housing. Results are statewide by county, with ranges. The outcome is permits. Arizona ADU permits from cities and years the model hasn't seen serve as the check on the cost model. Building starts today." In practice: general by design, Arizona by example. The state is an input to the model; state law and local data live in state packs (`config/states/`), every assumed number in `config/parameters.yaml`, and the model code holds no state names (tested). Mesa and Tempe permits, already seen, may tune the model but not test it; the ADU check is a check, not proof, because homeowners do not decide like developers. Parking uses a structured-parking cost for larger buildings and a surface-parking cost (mostly land) for small ones. Census permit counts put townhouses and many plexes in the one-unit column, so middle housing outcomes come from city records and reports, not Census structure types. Transit is not modelled. The pre-registered hypotheses of plan v4 (`config/preregistration.yaml`) no longer match the model; a new pre-registration, including the ADU check's pass mark, is written and committed before that check runs.
- **Why:** The November 15 drift check found Option D's parking and fee effects reached only its project ladder, its baseline ignored Arizona's current ADU and middle housing law, its outcome was undefined and it had no path to a thin-data state. Plan E fixes these by design, rests on data we hold or have confirmed (federal permit files and the two statutes, read in full), scores best on Transparency (30%), Replicability (25%) and the preference for states with less complete data, and its core fits before the December 10 freeze. The views set it apart from the Terner Labs simulator, which other teams are likely to imitate: the same sound kind of engine, but statewide on free national data, with the precedents behind each estimate named and every project's working shown.
- **Alternatives considered:** Option D refined (Arizona only, the project calculator first); a reform-event econometric model using California's progress report data (the runner-up if a cost-to-permits range cannot be sourced and that data proves project-level).
- **Reversibility:** moderate.
- **Where:** `planning/plan_v5/notes/` (the analysis, its prompt, the data inventory), `scripts/explore/probe_data_availability.py`, `config/states/AZ.yaml`, `config/states/NM.yaml`, `config/reform_events.yaml` (AZ-2024-HB2721), `config/parameters.yaml`, `src/housing_model/settings.py`, `tests/test_settings.py`, `docs/guide/KEY_DECISIONS.md`, `planning/README.md`, `PRIORITY_QUEUE.md`.

### D-112 · A person checks every AI-found reference before it is cited; statutes over secondary summaries
- **Date:** 2026-11-17 · **Decided by:** Jacob, with the team (17 November email) · **Amends:** D-110
- **Decision:** A reference an AI found is marked `found_by: ai` in `docs/references/references.yaml`, and stays listed in `REFERENCES.md` under "Not yet checked: do not cite" until a person opens it, confirms it says what we use it for, and records their name and the date in `checked_by`. Where a commercial or secondary page summarises the law, we cite the statute: Permavia (R22) gives way to A.R.S. 9-461.18 and 9-462.13 (R29, R30). Added, unchecked: the statutes (R29, R30), supply-response studies (R31 Saiz 2010; R32 Baum-Snow and Han 2024) and land use reform evidence (R33 to R36). Links were added to R2, R3, R4, R7, R12, R13, R25, R26 and R28; R28's saved copy (Mercatus, 2023) and its link (AEI, 2024) are to be matched.
- **Why:** An AI can misremember a title, a year or what a study found; a cited reference has to be one a person has read.
- **Reversibility:** easy.
- **Where:** `docs/references/references.yaml`, `docs/references/REFERENCES.md`, `scripts/build_references.py`, `tests/test_build_references.py`.

### D-113 · Analysis in notebooks, statistical rather than machine learning; the model stays in tested code
- **Date:** 2026-11-17 · **Decided by:** Jacob · **Amends:** D-111
- **Decision:** The analysis behind the engine's numbers is done in a small set of notebooks in `notebooks/`: the baseline and its range (01), what homes cost against what they sell for by county (02), and uptake after past reforms (03). Each result goes into `config/parameters.yaml` with the notebook as its source; anything worth keeping becomes a tested function in `src/`, which the notebook calls. The methods are statistical (trends, rank correlations, count regressions, before-and-after comparisons, each with its uncertainty), not machine learning, because the data are small (15 Arizona counties, a few precedent reforms), the questions are causal, and the challenge accepts machine learning only with meaningful interpretability (AVOID-2); a machine learning model may be used only as a benchmark for the simple one. `tests/test_notebooks.py` checks that notebooks define no functions or classes, are saved without outputs, and run top to bottom (skipped without the data). Adds `src/housing_model/ingest/census_permits.py` (reads the Census permit files by place, year and building type) and pandas to `requirements.txt`. The licence checks (LIC-4, TG-43) now read only the first line of a package's License field, with its classifiers, because pandas puts its whole licence file there, including the bundled Python licence's discussion of the GPL, which the check misread as a GPL licence.
- **Why:** The engine is only as sound as its numbers; notebooks make the analysis behind them visible to judges, while tested code keeps the model replicable.
- **Alternatives considered:** building the model in notebooks (hard to test, review and run for any state); machine learning models for the engine (too little data, and harder to explain).
- **Reversibility:** easy.
- **Where:** `notebooks/`, `tests/test_notebooks.py`, `src/housing_model/ingest/census_permits.py`, `tests/test_census_permits.py`, `requirements.txt`, `tests/test_challenge_requirements.py`, `.gitignore`, `config/agent_schedule.yaml`, `planning/plan_v5/plan_v5.tex`, `docs/guide/KEY_DECISIONS.md`, `PRIORITY_QUEUE.md`.

### D-114 · What the data allows: the evidence view moves into the Core; real Arizona cost inputs
- **Date:** 2026-11-17 · **Decided by:** Jacob · **Amends:** D-111
- **Decision:** Once web search and network access were turned on for Claude's sessions, the data probe downloaded and opened the key sources (`planning/plan_v5/notes/2026-11-17_data_search.md`; the inventory CSV, now committed through a narrow `.gitignore` exception). Three changes follow. (1) The evidence view moves into the Core, with before-and-after outcomes from California's project-level progress report data and Seattle's public-domain permit data, alongside the Portland and Minneapolis reports. (2) The pro forma uses real inputs: Rider Levett Bucknall's construction cost per square foot by building type (Phoenix), FHFA land prices by county and tract, Freddie Mac rates and ACS rents and values; Phoenix's 2025 impact fees (well under the challenge's $50,000) become a local sensitivity. (3) The supply response is carried as a range from both candidate studies, Saiz (2010, metro) and Baum-Snow and Han (2024, neighbourhood), once a person has checked them (D-112). The runner-up method, a before-and-after comparison, is used inside the evidence view rather than replacing the engine. The probe now uses Python's own downloader, downloads spreadsheets and PDFs whole, and points at real files for California, Dataverse and RLB.
- **Why:** The data that was the evidence view's weakness turns out to exist at project level, and Arizona cost inputs are available free.
- **Alternatives considered:** switching to the reform-event econometric model (kept as a component of the evidence view instead).
- **Reversibility:** easy.
- **Where:** `planning/plan_v5/plan_v5.tex` and `.pdf`, `planning/plan_v5/notes/`, `scripts/explore/probe_data_availability.py`, `.gitignore`, `config/parameters.yaml`, `PRIORITY_QUEUE.md`.

### D-115 · Policy-first framing, affordability against area median income, and real fees beside the benchmark
- **Date:** 2026-11-17 · **Decided by:** Jacob · **Amends:** D-111, D-114
- **Decision:** Prompted by feedback shared from another team's review session (ideas only: no designs, wording or numbers are taken, SCOPE-8). In the Core: (1) each scenario opens with the problem, the policy lever and what the model shows (policy-first framing); (2) the fee scenario shows the challenge benchmark ($50,000 a home, halved) side by side with each place's real fees halved (Phoenix's 2025 schedules first), and the write-up names which the headline uses; (3) the project view shows the rent or price a typical ADU, duplex or fourplex must charge to pencil as a share of area median income (HUD Income Limits, to add), so results say whom each home type serves; (4) parking and fee savings are shown per home and as a share of its cost and required rent; (5) uptake of newly allowed homes ramps up over the five years, calibrated on the California and Seattle precedents; (6) results are also shown by place type (core city, suburb, small town); (7) the tool names its weakest assumption (expected to be the supply response) and shows how much the results depend on it. In the Second tier: results against the housing need Arizona cities publish under SB 1162 (R21), and a held-out test of uptake on California jurisdictions the model has not seen. In the Third tier: lot size and floor area sensitivities in the pro forma; construction cost and permitting time levers (building code, pre-approved plans, factory-built homes: R3, R6, R1 p11, R26, R25); maps over time.
- **Why:** The feedback matches what Policy Insight and Usability reward, and most of it plays to a cost engine: only a pro forma can say what rent a home type needs, and for whom.
- **Alternatives considered:** adopting the other team's multi-state statistical design (rejected for the reasons in D-111).
- **Reversibility:** easy.
- **Where:** `planning/plan_v5/plan_v5.tex` and `.pdf`, `config/parameters.yaml`, `PRIORITY_QUEUE.md`.

### D-116 · The baseline: flat or trend, chosen per state by testing on history
- **Date:** 2026-11-17 · **Decided by:** Jacob
- **Decision:** The baseline (permits under current law, five years ahead, by county and building type) is projected by one of two methods, in four versions fixed in advance in `config/parameters.yaml`: a flat average of the last 3 or 5 years, or a steady growth rate fitted to the last 5 or 10 years and continued, capped at 15% growth or decline a year. Each version is tested on history: standing in each year from 2009 to 2020, it forecasts the next five years from the years before, and the forecast is compared with what was permitted (Census county files, now downloaded from 2000). The version with the smallest typical miss (the size of the log of actual over forecast, weighted towards bigger counties) is used for that state, and its own past misses set each county's 10th to 90th percentile range. Results on November 17: **Arizona: trend over 5 years** (typical miss 0.35, against 0.48 for the 3-year flat average, 0.58 for the 5-year flat and 0.61 for the 10-year trend; 720 forecasts scored); **New Mexico: flat over 3 years** (0.59, against 0.64, 0.71 and 0.78; 1,200 forecasts).
- **Why these choices:** (1) **Why test, not choose:** "the current trend" depends on the window; Arizona's single-family permits fell from 2021 to 2025 but rose over 2016 to 2025, so a 5-year and a 10-year trend point opposite ways. Testing settles it with evidence. (2) **Why these windows:** 3 and 5 years reflect current conditions and current law; 10 years spans a full cycle; longer would reach back into the 2000s boom, a different market. (3) **Why from 2009:** with county files from 2000, it is the first year every version has its full history, and it puts the 2008 crash, the recovery, the 2021 peak and the decline since inside the test. (4) **Why the 15% cap:** Arizona's one-unit homes, the largest type, moved between -20% and +24% a year in 2016-2025; the cap sits inside that, so a single boom or bust cannot compound for five years. (6) **Where it fails:** statewide, the Arizona trend was within 10% for forecasts made 2013-2019, but missed the turning points: it forecast too few after 2010-2012 (actual 1.9 to 3.1 times the forecast) and too many from 2020 (0.72). The current trend is downward, so a recovery would again be missed; the range is wide on the high side for that reason. New Mexico's flat average forecast too few through the 2016-2020 rise (1.2 to 1.6 times). (5) **Why per state:** a method that suits a fast-growing state can fail in a flatter one; New Mexico shows exactly that. The analysis behind each reason is in `notebooks/01_permits_baseline.ipynb`.
- **Alternatives considered:** a flat baseline only (simpler, but the backtest shows it misses more in Arizona); a trend only (misses more in New Mexico); tuning the window to the best score (rejected: versions are fixed in advance so the test cannot be gamed).
- **Update (D-142):** a fifth version, a fading 5-year trend, now leads in Arizona.
- **Reversibility:** easy.
- **Where:** `src/housing_model/baseline.py`, `src/housing_model/settings.py`, `config/parameters.yaml` (methods), `scripts/get_data.sh` (county files from 2000), `tests/test_baseline.py`, `notebooks/01_permits_baseline.ipynb`, `planning/plan_v5/plan_v5.tex`, `docs/guide/KEY_DECISIONS.md`.

### D-117 · Clean out plan v4's data, settings and mockups
- **Date:** 2026-11-18 · **Decided by:** Jacob
- **Decision:** Remove what only plan v4's study across states, or the superseded dashboards, used. (1) `get_data.sh` downloads Census place files for the West and Midwest only (Arizona, New Mexico and the precedents in California, Oregon, Washington and Minnesota); the Northeast default and the ACS town (county subdivision) filter for CT, ME, NH and VT are removed. (2) `config/reform_events.yaml` keeps Arizona's six laws and the eight precedent reforms in California, Seattle, Portland, Oregon and Minneapolis; the eleven training, test and forward-test events in other states, the control states and the `role` field are removed. (3) State packs drop `roles`, `start_years` and `baseline_years`, replaced by D-116's tested baseline; Nevada's stub pack, the earlier thin-data example, is removed, since New Mexico now fills that role. (4) Dashboard mockups v1 to v3 are removed; v4 stays until Plan E's three views replace it, because `scripts/run.sh` serves it. (5) The pre-registration's version 1 (H1 to H7) moves unchanged to `planning/plan_v4/preregistration_v1.yaml`, and `config/preregistration.yaml` becomes a version 2 draft holding the ADU check, to be confirmed before that check runs (D-025 is kept: no pass mark is changed after a test runs). (6) Stale local files deleted (not in git): Northeast permit files, two superseded ACS joins and the November 9 ADU counts in `data/derived/`.
- **Why:** they described a different model (D-111), and keeping them invites confusion for a reviewer and for agents reading the repository. Git history keeps everything removed.
- **Alternatives considered:** keep them in an archive folder (rejected except for the pre-registration, which is a commitment record); keep Nevada as a third example (rejected: no data or law work behind it).
- **Reversibility:** easy (git history).
- **Where:** `scripts/get_data.sh`, `data/README.md`, `config/reform_events.yaml`, `config/states/`, `src/housing_model/settings.py`, `config/preregistration.yaml`, `planning/plan_v4/preregistration_v1.yaml`, `design/`.

### D-118 · The baseline's range: pooled by building type, after an out-of-sample check
- **Date:** 2026-11-18 · **Decided by:** Jacob
- **Decision:** Each county's and the state's 10th to 90th percentile range now comes from the past forecasts of every county in the state for the same building type, pooled, instead of the county's own past forecasts (D-116). The state's central value is still forecast from its own totals. Three checks of D-116's choices are added to `notebooks/01_permits_baseline.ipynb`.
- **Why:** (1) **The ranges did not hold.** Built only from what was known at the time, a county's own ranges held the actual five-year total 52-55% of the time in Arizona and 37-38% in New Mexico, against 80% intended: a dozen past forecasts are too few. Pooled by building type: 78-87% in Arizona and 70-73% in New Mexico; statewide totals with the pooled ranges: 94-96% and 81-86% (wide, on the safe side). New Mexico's are still somewhat narrow, which we report. (2) **Weighting:** unweighted, Arizona's county scores favour the 3-year flat average (1.08 against 1.14), because hundreds of tiny series dominate; but scored on the statewide totals the model reports, the 5-year trend wins clearly (0.26 against 0.44), as the weighted county score says. New Mexico's choice is the same all three ways. (3) **State from its own totals:** forecasting the state directly missed less than adding up county forecasts in Arizona (0.48 against 0.55) and the same in New Mexico (0.62).
- **Alternatives considered:** widen each county's own range to the 5th to 95th percentile (does not fix too few forecasts); state ranges from the state's own forecasts (held only 25-69% of the time).
- **Reversibility:** easy.
- **Where:** `src/housing_model/baseline.py` (`past_forecasts`, `pooled_ratios`, `coverage`, `backtest(weighted=)`), `tests/test_baseline.py`, `notebooks/01_permits_baseline.ipynb`, `planning/plan_v5/plan_v5.tex`.

### D-119 · Building costs, parking, uptake and supply response, set from notebooks 5 and 6
- **Date:** 2026-11-18 · **Decided by:** Jacob · **Settles:** P-22, P-23, P-24, P-25
- **Decision:** (1) **Soft costs by kind of project.** Production single-family homes use `soft_cost_share_single_family` 0.10 (range 0.05 to 0.15); ADUs, 2 to 6-home and larger infill projects keep `soft_cost_share` 0.30 (0.20 to 0.35, R1). A typical new home is valued at a new-home price, not the median of all homes: for now each county's ACS median times the Survey of Construction's new-home premium for the region (1.54), until county new-home prices are found. (2) **Surface parking** is the land a space takes, `surface_parking_square_feet_per_space` 330 (300 to 350, R5 p13), times the county's FHFA land value per square foot, plus `surface_parking_paving_cost_per_space`, still to source; it replaces `surface_parking_cost_per_space`. (3) **Uptake:** `new_type_uptake` 2.6 newly allowed homes per 1,000 single-family homes a year (0.8 Minneapolis to 2.7 Portland; California ADUs 2.6); `uptake_ramp_first_year_share` 0.25 (0.15 California to 0.35 Seattle). (4) **Supply response:** the range is 0.3 (Baum-Snow and Han, units) to 1.6 (Saiz, Phoenix); the value stays "To source" until a person checks R31 and R32 (D-112), and results will be shown at both ends.
- **Why:** with soft costs at 0.30 and homes valued at the all-home median, no county's typical new home penciled, though Arizona permits tens of thousands a year. New homes sold in the Mountain division leave 12% to 20% of the price for soft costs and margin; 0.30 with a 15% margin needs 39%, 0.10 needs 22%. With both changes, the typical new home pencils at a 15% margin in 6 of 14 Arizona counties, including Maricopa and Pinal, where most homes are built, and in 4 of 18 New Mexico counties; Pima sits at break-even. Remaining tension, stated: 22% is at the top of what new homes leave, and the regional premium likely overstates Maricopa's new-home value (about $700,000 against recent sales nearer $550,000 to $600,000), so the cost results carry the soft-cost and margin ranges.
- **Alternatives considered:** keep one soft-cost share (rejected by the check); lower the required margin instead (it is a builder's hurdle, not an observed cost); value at the Mountain median price everywhere (ignores the gap between Maricopa and rural counties).
- **Reversibility:** easy.
- **Where:** `config/parameters.yaml`, `notebooks/05_building_costs.ipynb`, `notebooks/06_supply_response_and_uptake.ipynb`, `PRIORITY_QUEUE.md`.

### D-120 · The state's range: every state's statewide forecasts
- **Date:** 2026-11-18 · **Decided by:** Jacob
- **Decision:** The statewide baseline's 10th to 90th percentile range now comes from the past statewide forecasts of every state (Census county files cover them all), made with this state's chosen method and pooled by building type. Counties keep the pooled county ranges of D-118.
- **Why:** filling in notebook 1's findings showed D-118's statewide ranges were absurd: county ratios applied to a state total put Arizona's five-year top at hundreds of thousands of homes a year, because tiny county series have ratios of 10 or 20. They held the actual 81-96% of the time only by being so wide. Every state's statewide forecasts (612 per building type) held Arizona's and New Mexico's statewide actuals 64-75% of the time out of sample, slightly short of 80%, and give sensible ranges: Arizona 33,300 to 113,700 homes a year around 46,100; New Mexico 6,800 to 13,400 around 7,900. Weighting county ratios by size fixed the state but broke the counties (about 50%), and dropping small series did not fix both.
- **Alternatives considered:** county ratios weighted by forecast size; dropping forecasts under 25 to 100 homes; the state's own dozen forecasts (25-69%).
- **Reversibility:** easy.
- **Where:** `src/housing_model/baseline.py` (`statewide_series`, `for_state`), `src/housing_model/ingest/census_permits.py` (every state when no codes are given), `tests/test_baseline.py`, `notebooks/01_permits_baseline.ipynb`, `planning/plan_v5/plan_v5.tex`.

### D-121 · New proposals are statewide; scenario cards with policy and assumption dials
- **Date:** 2026-11-18 · **Decided by:** Jacob
- **Decision:** The tool evaluates proposed **state** laws, for any state: ADUs on single-family lots, 2 to 6 homes on single-family lots up to three stories, reducing or removing parking minimums, and cutting development fees (the challenge's 50% from $50,000). City ordinances (for example a middle housing ordinance in Orlando) are out of scope; a Florida-wide proposal is in. Each scenario is a card with **policy dials** (what the proposed law does: which lots or cities, homes per lot, stories, parking spaces, fee level and cut), set from its text, and **assumption dials** (uptake, ramp, soft costs, parking costs, supply response, required margin) at their D-119 central values with their ranges.
- **Why:** the challenge evaluates impact at the state level (SCOPE-1), and the Census county files give a tested baseline for every state (D-116, D-120), so any state can be run on national data, as New Mexico shows. Keeping policy and assumption dials apart lets a user enter a real proposal and see how much the answer rests on our estimates (Transparency, 30%).
- **What a new state still needs:** its state pack (current state laws), ACS counts for its counties (single-family homes and values, a setting in `get_data.sh`), and Census place files for its region only where a law covers cities above a population. Uptake rates come from other states' precedents, which the card says.
- **Alternatives considered:** city-level proposals (outside the challenge's state scope, and city baselines are noisier).
- **Reversibility:** easy.
- **Where:** `planning/plan_v5/plan_v5.tex` (Three views), `docs/guide/KEY_DECISIONS.md`.

### D-122 · New Mexico is the one thin-data state; a 50-state baseline table shows breadth
- **Date:** 2026-11-18 · **Decided by:** Jacob
- **Decision:** New Mexico stays the only state run end to end on national data alone. Breadth is shown by a table of the baseline for all 50 states and DC: each state's chosen method, typical miss and out-of-sample range check, in the write-up and the tool's checks. No second full thin-data state is added; one from another region (Kentucky was the best candidate found) is optional only after the core ships.
- **Why New Mexico:** (1) thin local data: no city permit records, ADU counts or local cost data we could use; (2) no statewide ADU or middle housing law (HB 17 failed in 2026), so a clean current-law baseline; (3) a slower-growing market than Arizona, which caught a choice that suited only Arizona (the backtest picked a different method there, D-116) and narrow ranges (D-120); (4) it shares Arizona's Census division, so the regional inputs (Survey of Construction new-home prices; Saiz's Albuquerque estimate) apply. It replaced Nevada, plan v4's placebo state (D-117).
- **Why one is enough:** JUDGE-P4 rewards "the ability to apply their methodology to states with less complete data". New Mexico shows the full chain on national data; the 50-state table answers the plural and the objection that New Mexico is Arizona's neighbour, at almost no cost. A second full state costs about a day better spent on the core before the December 10 freeze.
- **Alternatives considered:** Kentucky as a second full state (different region, no statewide reform found, baseline range held 96% of the time); Mississippi (thinnest, but its ranges held only 50%); replacing New Mexico with Florida (more local data, so a weaker thin-data case).
- **Reversibility:** easy.
- **Where:** `PRIORITY_QUEUE.md` item 4.

### D-123 · Mockup v5 from v4's design; the in-browser AI assistant removed
- **Date:** 2026-11-18 · **Decided by:** Jacob · **Settles:** P-19
- **Decision:** Mockup v4's design (fonts, colours, layout, and its Explore tab's state picker, timeline, map, reform cards, chart and sliders) becomes mockup v5, adapted to Plan E. Its tabs are Home, Research, Policy, Evidence, Project and About; v4's Data, Audit and Chat tabs are dropped. The Policy tab has four statewide reforms, each with policy dials and assumption dials (D-121), the tested baseline with its range and history check, and Arizona and New Mexico from one data build (`design/build_dashboard_data.py`, which runs the model in `src/`). The in-browser AI assistant is removed entirely: the Ask AI sidebar and Chat tab, `scripts/get_ai_model.py`, the model routes in `scripts/serve_dashboard.py`, and the vendored web-llm library (6.8 MB) and its manifest entry. The server keeps only the local, read-only, locked-down static serving, now with tests. The idea, and what to keep if it returns, is recorded in `planning/future_work.md`. v4 was first removed with `design/build_mockup_data.py`, then restored the same day as a frozen reference copy (`design/mockups/v4/` and its data in `design/mockups/data/`), unmaintained, with its AI parts inert; the build script stays in git history.
- **Why:** the v4 design worked and the team liked it; only what sits under it had to change. The AI assistant was not in Plan E's must-ship list, was untested (AVOID-5), carried a large library and a downloader with network access that reviewers flagged (docs/reviews/2026-11-14), and its document snapshot went stale; the time goes to the engine and the three views instead.
- **Alternatives considered:** keep the AI as an optional module off by default (P-19's recommendation; still untested code to maintain); keep v4 and build the views separately (two dashboards to keep in step).
- **Reversibility:** moderate (git history keeps every removed file).
- **Where:** `design/mockups/v5/`, `design/build_dashboard_data.py`, `design/README.md`, `scripts/serve_dashboard.py`, `tests/test_serve_dashboard.py`, `planning/future_work.md`, `package.json`, `package-lock.json`, `config/states/AZ.yaml` (current ADU coverage), `docs/challenge-requirements/status.yaml`.

---

### D-124 · Numbers come from notebooks and a claims ledger; experts check the weakest; one decision at a time
- **Date:** 2026-11-18 · **Decided by:** Jacob · **Settles:** none
- **Decision:** (1) A number the model needs is explored in an analysis notebook before it is set, and goes into `config/parameters.yaml` only after the notebook's findings support it. (2) `planning/claims_ledger.md` lists every number the model uses or plans to use, with its evidence and status (benchmark, data, published, assumed, to source, withdrawn); a number enters the model only from the ledger, and changes to it are made in the same commit as the change to the number. (3) `planning/expert_questions.md` lists the numbers most in doubt as questions for a builder, lender, planner or economist, and the checks a team member can do. (4) Decisions are taken one at a time: each states what is sourced and what is assumed, and no new option is opened until the current one is settled. (5) The small-building ratio for 2 to 6 homes is each state's own Census permit ratio where it permitted at least 500 such homes in 2021 to 2025, otherwise the national ratio, labelled in the tool and the 50-state table; the ICC Building Valuation Data is not used.
- **Why:** in one session, numbers proposed in conversation (a small-house ratio of 1.05, then "about 1.15"; selling costs of 6%) had no defensible basis, and recommendations changed several times. Judges must be able to trace every number, and Jacob, not the assistant, decides what the model assumes.
- **Alternatives considered:** setting numbers directly from published summaries or quick queries (fast, but untraceable); a single national small-building ratio (simpler, but ignores each state's own data where it has it); falling back to the state's other building type's ratio (keeps state data, but adds a rule).
- **Reversibility:** easy.
- **Where:** `planning/claims_ledger.md`, `planning/expert_questions.md`, `planning/README.md`, `notebooks/07_small_building_costs.ipynb`, `notebooks/08_rents_by_home_size.ipynb`.

---

### D-125 · Cap rate and operating costs are assumption dials
- **Date:** 2026-11-18 · **Decided by:** Jacob · **Settles:** part of O-14
- **Decision:** The cap rate and the operating cost share, which turn the rents of ADUs and homes in 2 to 6 home buildings into a value (notebook 8), are assumption dials in the tool (D-121's "our estimates"), not fixed settings. Each has a default and a range that must be sourced under D-124 before the tool opens on them; until then the tool labels them placeholders and marks the ADU and middle housing results as depending on them. Their ranges feed the "what drives the answer" ranking.
- **Why:** both are judgement-heavy and local; a user who knows their market (a lender, a builder) can set them, and a judge can see how much the result depends on them.
- **Alternatives considered:** fixed values from a single market report (one figure, for large buildings, unchecked); valuing small rentals by sale price (rejected earlier: most ADUs cannot be sold separately).
- **Reversibility:** easy.
- **Where:** `planning/claims_ledger.md`, `planning/decision_log.md` (O-14).

---

### D-126 · The core question: the real cash value of a housing policy, for the legislator and the developer
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** none
- **Decision:** HousingCast's qualitative question, under plan v5's title, is: "Policymakers are struggling to determine their ROI for a given housing reform: whether a change is worth their time and investment. What is the real cash value of a given housing policy?" It is answered from two sides: ROI for the legislator (more homes over five years, what the policy costs the public, and what the new homes add back in property taxes) and ROI for the developer (how much the policy changes whether a typical project pays for itself, in dollars per home). The wording and what each answer can claim are in `docs/guide/CORE_QUESTION.md`, which `CLAUDE.md` lists as required reading. The planned drift guard agent (PRIORITY_QUEUE item 12) checks each change against it. Property taxes added back are new homes × their value × the county's effective property tax rate (ACS median taxes paid ÷ median value), explored in a notebook before use (D-124), and reported as gross revenue, not net fiscal impact.
- **Why:** policymakers judge reforms by what they return for the effort and money; a count of homes alone does not say whether a reform is worth it. The question keeps every feature, number and view tied to that.
- **Alternatives considered:** homes and public cost only (simpler, but leaves out what new homes return); a full net fiscal impact including service costs (not measurable with national data).
- **Reversibility:** easy.
- **Where:** `docs/guide/CORE_QUESTION.md`, `CLAUDE.md`, `PRIORITY_QUEUE.md`, `config/agent_schedule.yaml`.

---

### D-127 · New-home value: anchored to actual sales (option C); adoption in code awaits the findings
- **Date:** 2026-11-19 (chosen 2026-11-18) · **Decided by:** Jacob · **Settles:** none
- **Decision:** A typical new house's value is set by actual sales, not owners' estimates: the Survey of Construction's weighted median sale price of new homes in the state's Census division, times the county's ACS value of homes built since 2020 over the division's average (weighted by new owner-occupied homes). A county uses its own ACS figure only if Esri rates both its value and its count of new owner-occupied homes high reliability (coefficient of variation 12% or less, R38) and fewer than half those homes are mobile homes; otherwise its median value of all homes times its state's new-to-all ratio. Maricopa's actual first sales (Assessor's Residential Master, Arizona layer) test it: within 7% (notebook 5). The method replaces the pooled premium in `src/` only after Jacob approves notebook 5's findings (D-124).
- **Why:** owners' estimates run above sale prices (16% in Maricopa); the pooled premium overvalued Maricopa by 37%; anchoring to sales came within 7% using national data alone.
- **Alternatives considered:** keep the premium per state (option A); ACS homes built since 2020 alone (option B; 16% high in Maricopa).
- **Reversibility:** easy.
- **Where:** `notebooks/05_building_costs.ipynb`, `scripts/get_data.sh` (Maricopa Residential Master), `planning/claims_ledger.md`.

---

### D-128 · "Pays for itself" is judged by who builds: three lines, and the developer's result in dollars per home
- **Date:** 2026-11-18 · **Decided by:** Jacob · **Settles:** O-15
- **Decision:** The developer's result (D-126) is reported first as the change a policy makes in dollars per home, which does not depend on any margin. Whether a project pays for itself is then judged by the people who build it: (1) **new houses**, production builders: the room a typical new house leaves today for soft costs and margin (sale price less land, construction and fees), measured, not assumed, since builders put up these homes in volume; (2) **ADUs**, homeowners: whether the rent covers the cost of building at the rate a homeowner borrows at, or for cash buyers whether the ADU is worth at least its cost; (3) **2-6 home buildings**, small builders and investors: whether the building's value from rent (cap rate dial, D-125) exceeds its cost, with the return they need as a second dial. D-119's 10% soft costs and 15% margin stay as a sensitivity. Numbers for each line are explored in a notebook first (D-124).
- **Why:** the 10% and 15% have no source; a new Maricopa home leaves about 15% (growth areas) to 21% (infill) of its price under Phoenix's 2025 impact fees (R40) against 21.7% needed; and most projects under the ADU and 2-6 home reforms are built by homeowners and small builders, not production builders, so one builder's line would borrow the wrong people's rules.
- **Alternatives considered:** keep 10% / 15%; lower the margin to fit; wait for an expert; one calibrated line for every kind of project.
- **Reversibility:** easy.
- **Where:** a new notebook (the three lines), `planning/expert_questions.md` (question 7), `planning/claims_ledger.md`.

---

### D-129 · Property taxes added back: the simple Census rate, shown as a conservative estimate
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** O-17
- **Decision:** Keep the property taxes added back in the legislator's result (D-126), in its simple form: new homes × their value × the county's effective rate (ACS median taxes paid over median value, notebook 10). Show it as a conservative estimate ("at least"), with the two reasons it is likely low, and as gross revenue, not net fiscal impact. No state-law calculation now; that check goes to `planning/future_work.md`.
- **Why:** without it, a reform that costs the public money (a fee cut) has nothing on the other side; the simple version is already built. The rate comes from owner-occupied homes, and the state rules found so far all point the same way: in Arizona, rentals (class 4) do not get the homeowner rebate or the 1% primary tax cap that owner-occupied homes (class 3) get; in New Mexico, new construction is valued at full current value while older homes' values rise at most 3% a year. Both make the Census figure low for new rentals. A law-based check (48 counties' published rates, a rebate figure and Arizona's rule for new construction, none yet confirmed by a person) is too much work for a secondary output before the core is due (25 November).
- **Alternatives considered:** a law-based check against the Census rate in Arizona and New Mexico; dropping property taxes from the legislator's result.
- **Reversibility:** easy.
- **Where:** `notebooks/10_property_tax_rates.ipynb`, `docs/guide/CORE_QUESTION.md`, `planning/claims_ledger.md`.

---

### D-130 · 2-6 home buildings are valued from lenders' values (HMDA), not rent over a cap rate
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** none (changes how D-125's dials are used for 2-6 homes)
- **Decision:** A home in a 2-6 home building is valued at the median value per home lenders relied on for investor-owned buildings of that size (HMDA, the latest four years; value ÷ homes), by size where the data allow (2, 3 and 4 homes; 5 and 6 home buildings use the 4-home figure, since HMDA reports only "5-24"). A county uses its own loans if it has 100 or more, otherwise its state's. New homes: from that value (low) to that value times the county's new-unit rent premium (high, ACS B25111). The result is reported as one 2-6 home category with the spread across sizes shown. Cap rate and operating costs become checks for 2-6 homes, not inputs; they remain inputs for the ADU homeowner test (D-128).
- **Why:** lenders' values are measured for every county and state, need no cap rate or operating cost (the two weakest inputs), and mirror D-127 (new houses anchored to actual sales). The cap rate they imply in Maricopa (6.0%) agrees with Arbor's lender reports (R41) and Phoenix's apartment market (R39).
- **Alternatives considered:** net rent over a cap rate (the measured HMDA rate, or the 5-7% dial).
- **Reversibility:** easy.
- **Where:** `notebooks/11_pays_for_itself.ipynb` (section 4b), `scripts/get_data.sh` (HMDA), `planning/claims_ledger.md`.

---

### D-131 · Small-building cost ratios: the median of each year's ratio (settles O-10)
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** O-10
- **Decision:** A state's small-building ratio (construction value per home in 2-unit or 3-4 unit buildings over that per one-unit home, Census permits 2021-2025) is the median of its five yearly ratios, not the pooled five-year figure; the 500-home rule for using the state's own ratio stays; the national ratio is computed the same way. Arizona's 3-4 unit ratio becomes 0.63 (pooled 0.75, pulled up by 1.19 in 2022), shown with a range from the national median year (0.53) to the pooled one (0.75). Why Arizona jumped in 2022 and runs above other states is expert question 2.
- **Why:** one unusual year should not swing a state's answer, and a rule applied to every state needs no case-by-case judgement; the reviewer asked for a stability test (SCN-2).
- **Alternatives considered:** the pooled 0.75; the national 0.53 for Arizona; a range only.
- **Reversibility:** easy.
- **Where:** `notebooks/07_small_building_costs.ipynb`, `notebooks/11_pays_for_itself.ipynb`, `planning/expert_questions.md` (question 2).

---

### D-132 · How the scenarios are modelled: three benchmark scenarios, cost linked to permits, ROI outputs
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** the reviewer's SCOPE-3 and JUDGE-T1 points on method (results to follow)
- **Decision:** The outcome is extra homes permitted over five years against the baseline, by county, summed to the state (D-136). Three of the five benchmark scenarios are modelled: ADUs (SCN-1), 2-6 homes on single-family lots (SCN-2) and the fee cut (SCN-5); parking (SCN-4) is added only if an expert gives its two unsourced inputs. (1) *ADUs and 2-6 homes:* single-family homes the reform newly reaches × the uptake rate for that type (D-133) × the ramp × five years. Cost reaches permits here: a county where the typical project pays for itself (notebook 11's lines, D-128) gets the central rate, one where it falls short gets the low rate. (2) *Fee cut:* the baseline's permits over five years × the supply response (0.3 to 1.6, central 1.0) × the saving (half of $50,000) ÷ a new home's price. The published elasticities describe the stock over decades; applying them to yearly permits for five years is a short-run translation, supported by R43 (new construction's short-run response about 1.0) and bracketing what R44's stock response implies. (3) *ROI outputs (D-126):* homes added; the public's cost (forgone fee revenue for the fee cut, about nothing for the zoning reforms); property taxes added back, at least (D-129); the developer's change in dollars per home.
- **Why:** meets "a baseline plus at least three of the five benchmark scenarios"; links the pro forma to the permit count (reviewer JUDGE-T1); every input is named in `config/parameters.yaml`.
- **Alternatives considered:** a stock-elasticity calculation (far larger, decades long); four scenarios with parking on placeholder numbers.
- **Reversibility:** easy.
- **Where:** `src/housing_model/scenarios.py`, `notebooks/12_scenarios.ipynb`, `config/parameters.yaml`.

### D-133 · Uptake split by type, and the ramp's shape
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** the reviewer's JUDGE-M3 point on uptake
- **Decision:** `new_type_uptake` (one rate for both, central at the top of its range) is replaced by two: `adu_uptake` (central 1.7 from Arizona's own first year under HB 2720 in Mesa and Tempe, scaled by the first-year share; low 0.44, that first year unscaled; high 2.6, California) and `middle_housing_uptake` (central 0.8, Minneapolis; high 2.7, Portland; low 0.2, the central rate times the first-year share). Uptake ramps from the first-year share (0.25) in equal steps to the full rate in year four.
- **Why:** the precedents measure different things (California ADUs, Minneapolis 2-3 home buildings, Portland both); Arizona's own ADU records are allowed for tuning (D-111).
- **Reversibility:** easy.
- **Where:** `config/parameters.yaml`, `notebooks/12_scenarios.ipynb`.

### D-134 · The house line pairs the latest year's sales with the same year's costs
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** none
- **Decision:** The new-house line (D-128) uses 2025 first sales against 2025 declared construction costs (Maricopa: 17.1% of the price before fees). The year-by-year table stays in notebook 11 as evidence the room is shrinking; the pooled 2021-2025 costs against 2023-2025 sales is not shown in the tool.
- **Why:** pooling mixed 2021 costs with 2025 prices while costs rose faster than prices (methods review, 2026-11-19).
- **Reversibility:** easy.

### D-135 · Property tax rate fallback
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** the open point in D-129
- **Decision:** A county whose effective rate is flagged (as McKinley's 2.0%) or whose taxes figure is not highly reliable (Esri CV over 12%) uses its state's rate.
- **Why:** leaving a county out would count its new homes' taxes as zero and break the state total; the counties are small.
- **Reversibility:** easy.

### D-136 · The state is the sum of its counties
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** the reviewer's SCOPE-1 point
- **Decision:** A state's central baseline and every scenario result are the sum of its counties' (with any unattributed remainder shown); the state's range still comes from the statewide backtest (D-120). A test checks the sum.
- **Why:** scenario results are built county by county; the state row must add up. On history, adding up counties missed slightly more than forecasting the state directly in Arizona (typical miss 0.55 against 0.48; the same in New Mexico, 0.62), so the state's range still comes from the statewide backtest.
- **Reversibility:** easy.

---

### D-137 · New small homes valued at the midpoint; rural counties' lenders' values scaled
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** notebook 12's open points 1 and 2
- **Decision:** (1) The central value of a new ADU's rent and of a new home in a 2-6 home building sits at the midpoint between today's (rents and lenders' values of homes of every age) and today's times the county's new-unit rent premium (ACS B25111; the state's where the county's figure is not highly reliable); today's and the premium are the low and high cases. (2) A county with fewer than 100 loans of a building size uses the state's lenders' value times its median home value over the state's, and its result is flagged as less certain. (3) The typical ADU stays 600 sq ft at the middle of the cost range.
- **Why:** using today's values as central took the low end as the middle (a new small home is likely worth more than an old one, less than a new complex's); the state's values, pulled up by Maricopa and Pima, made rural counties look better than they are.
- **Reversibility:** easy.
- **Where:** `src/housing_model/projects.py` (lender_values_by_size, state_scale), `notebooks/12_scenarios.ipynb`.

### D-138 · How scenario results are shown
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** notebook 12's open point 3
- **Decision:** Each scenario shows its central extra homes with the low-to-high range and the public cost per extra home beside them; the zoning reforms add a county map of where the typical project pays for itself; a bar chart shows which inputs move each result most (one at a time: uptake, soft costs, value of new homes, ramp, supply response). The fee cut is labelled as bringing the most homes at the highest cost per home; the 2-6 home result notes that duplexes do the work.
- **Why:** a legislator's question is the cash value of a reform; the range and its drivers show how sure the number is.
- **Reversibility:** easy.
- **Where:** the dashboard (to build), `notebooks/12_scenarios.ipynb` (section 7).

### D-139 · Policy dials recompute the model's formulas, checked against the model
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** how the Policy tab estimates a proposed law that differs from the challenge's
- **Decision:** The Policy tab's dials start at the challenge's scenario and reset to it. They apply the model's own formulas (`src/housing_model/scenarios.py`) in the page (`design/mockups/v5/js/dials.js`) to the county pieces the model exports (`scenarios.js`). `tests/test_dials.py` runs the page's formulas at the challenge's settings and fails if any county or state total (low, central and high) differs from the model's. The tab keeps mockup v4's layout: a card per reform (shown on the chart or not) with an "Adjust the reform" drop-down for what the law does, the chart of extra homes a year (or total homes) with each reform's low-to-high range and the package bracket, and "Adjust the assumptions" for our estimates. What the law does: the fee per home and share cut; the most homes allowed per lot and the share of single-family lots reached (2-6 homes); the ADU's size and the share of lots reached (ADUs). Our estimates: the supply response; the uptake rate where the typical project pays, the first year's share, and soft costs (which decide whether a project pays). The test also checks each county's pays-for-itself judgement and the yearly path's totals. `net_public_cost_of_fee_cut` now takes the fee still paid, so cuts other than half are costed correctly (unchanged at the challenge's 50%).
- **Why:** the earlier in-page simulator had its own, older formulas, so its numbers at the challenge's settings did not match the model's. A legislator still needs to try versions of a law.
- **Reversibility:** easy.
- **Where:** `design/mockups/v5/js/dials.js`, `js/policy.js`, `tests/test_dials.py`, `src/housing_model/scenarios.py`.
- **Update (2026-11-19):** "Adjust the assumptions" brings back mockup v4's sliders where the model has the same setting: **Supply elasticity** (the supply response, 0.3-1.6), **Years to full effect** (`uptake_years_to_full_effect`, 4; 3-5), **Share of ADUs that are new homes** (`adu_share_new_homes`, 1.0; 0.5-1, Assumed) and **Share absorbed by higher land prices** (`fee_cut_land_absorption`, 0; 0-0.8, Assumed: the public forgoes the whole cut, builders get the rest), alongside the uptake rate, the first year's share and soft costs. The three new settings are in `config/parameters.yaml` and notebook 12, at values that leave every result unchanged; their v4 values (0.85, 40%) wait for a source (expert questions 17-18). The Simulator's map now follows the Terner Labs Housing Policy Simulator: counties shaded (no city circles), a policy-scenario menu (Status quo or one of the three reforms, as the dials set it), a Total / Net / Percent switch (Net and Percent need a reform), and a legend card on the map saying exactly what is shaded; Total and Net are per 1,000 single-family homes. The ADU card's "Rules apply to cities over" dial (0 = every lot, the challenge's scenario; 75,000 = Arizona's current law) replaces "share of lots reached": it uses each county's cities' populations and single-family homes from the model's data, which the map does not draw; the test checks that reaching every city gives the model's count. Left out: "How fully cities and HOAs let it work" (the uptake rate, measured from past reforms, already includes it, and more) and parking (not one of the three reforms).


### D-140 · Any state works out of the box, roughly, from national data
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** how a state without a state pack gets results
- **Decision:** `scripts/get_data.sh` now downloads every state and DC (ACS counties and places, Census place permit files for every region, Gazetteer places, HMDA). A state without a pack runs with a **rough pack** (`config/states/DEFAULT.yaml`): no current ADU or 2-6 home law, so its ADU and 2-6 home results are an upper bound wherever state law already allows some; the forecast and the fee cut are as for Arizona. New-home values use each state's own Census division. `HOUSINGCAST_STATES` (unset: the states with a pack; "all", or a list) chooses the states the model runs; `scripts/build_rough_states.sh` builds every rough state's map data and results into `design/mockups/v5/data/rough/` (about 8 MB, git-ignored), in batches. The Simulator loads a rough state's files only when it is picked, marks it "Rough" on the national map and in the bar, and explains what is missing; adding the state's current laws (`config/states/<AB>.yaml` from TEMPLATE.yaml) makes it ready. Arizona's and New Mexico's results are unchanged (checked).
- **Why:** the challenge asks for a tool any state can use; everything but a state's current housing law is national data.
- **Reversibility:** easy.
- **Where:** `scripts/get_data.sh`, `scripts/build_rough_states.sh`, `config/states/DEFAULT.yaml`, `src/housing_model/settings.py` (`load_pack`, `states_in_scope`), `src/housing_model/ingest/census_geography.py`, notebook 12, `design/export_scenarios.py`, `design/build_dashboard_data.py`, `design/mockups/v5/js/policy.js`.


### D-141 · Uptake stays a switch: county data do not show profit turning into permits
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Settles:** whether uptake should rise smoothly with a project's room, as the Terner simulator turns profit into a probability of being built
- **Decision:** Keep D-132's switch (central uptake where the typical project pays, low where it does not). Notebook 13 tested, across 2,436 counties, whether a county's room for a 2-6 home building predicts its permits in 2-4 home buildings (2021-2025): about +0.6% per $10,000 of room with county size and pace of building accounted for, and about -0.3% comparing counties within a state; in the 69 counties with their own lenders' values, about +1% (standard error 1%). The link that exists is between states, which zoning and codes explain as plausibly as profit, and most counties' room uses state-scaled values.
- **Why:** a smooth link would rest on a relationship the data cannot show.
- **Next, if revisited:** county-measured values for more counties; an ADU test on California's Annual Progress Reports (one statewide law, so zoning is the same everywhere); parcel data for ready states (Maricopa's assessor file).
- **Update (2026-11-19, after D-143 to D-145 and the rebuilt states):** rerun on 3,093 counties: room alone +3.3% per $10,000; with size and pace +0.6% (standard error 0.3%); within states 0.0% (0.33%); the 69 county-measured counties +3.3% raw, +0.8% (1%) with controls. The conclusion stands.
- **Reversibility:** easy.
- **Where:** `notebooks/13_profit_and_permits.ipynb`.

### D-142 · The baseline adds a fading trend, and the map measures change from the smoothed 2025
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Amends:** D-116 · **Settles:** how to keep the 2021-2022 spike and one unusual year from distorting the baseline and the map
- **Decision:** (1) A fifth baseline version joins D-116's four: the 5-year trend, **fading** each year ahead (each year moves by 0.8 of the year before's trend; 0.8 fixed before the test). D-116's rule is unchanged: the version with the smallest miss on forecasts made 2009-2020 leads. **Arizona now uses it** (typical miss 0.344 against 0.350 for the plain trend); New Mexico keeps the 3-year average (0.59). (2) The Simulator map's "Change vs. Baseline" is measured from each county's **smoothed 2025**, the baseline method's own estimate of 2025 (where its forecast starts), not the raw 2025. The hover box shows both.
- **Why:** Notebook 14 tested longer and steadier windows. A 10-year trend misses most of the trends everywhere (it reaches back to a pre-pandemic, low-rate market); a trend that resists one unusual year does no better than the plain one; starting the forecast from 2025's actual permits does worse. Since 2020 every trend overshot the spike's direction; the fading trend overshot least of the trends (0.327 against 0.372) and still wins the main test, and 0.7 or 0.9 give much the same. On the map, one year's luck read as change: Mohave's low 2025 after a record 2024 made +10% read as +31%.
- **Effect:** Arizona's current-law baseline over 2026-2030 rises from about 230,200 to 236,500 homes (2030: about 45,200 a year instead of 42,400); the fee cut adds 12,960 homes instead of 12,685, at about $431,000 of fees forgone per extra home; ADUs and middle housing are unchanged. New Mexico is unchanged.
- **Reversibility:** easy (remove the candidate in `config/parameters.yaml`).
- **Update (D-143):** part (1) is superseded: one method now serves every state. Part (2) stands.
- **Where:** `notebooks/14_baseline_window.ipynb`, `src/housing_model/baseline.py` (`damped`, `current_level`, `typical_miss`), `config/parameters.yaml`, `design/export_scenarios.py` (county `level`), `design/mockups/v5/js/policy.js`, `tests/test_baseline.py`.


### D-143 · One baseline method for every state: the 3-year average
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Amends:** D-116, D-142 · **Settles:** whether each state picks its own baseline method
- **Decision:** Every state uses the same baseline: each county's average homes permitted a year over its last three Census years, held steady for five years. The other versions (5-year average, 5- and 10-year trends, fading trend) are still scored on each state's history and shown beside it as evidence, but no longer choose the method. Ranges still come from the method's own past misses (D-118). The Simulator map's "Change vs. Baseline" measures from each county's 2023-2025 average.
- **Why:** Simpler and the same everywhere. Of the five versions, the 3-year average misses least across every county in the country on the model's measure (0.46, against 0.48 for the fading trend and 0.50 for the trend), is best since COVID, and wins in 31 of 51 states. Choosing by state totals instead would favour the fading trend; the model forecasts counties, so counties decide.
- **What it changes (notebook 14, section 6):** Arizona's own history favours the fading trend (0.34 against 0.48). With it, Arizona's five-year baseline would be 236,500 homes instead of 282,600 (-16%), and the fee cut would add 13,080 homes instead of 15,530 (-16%; public cost $5.6 billion against $6.7 billion; figures after D-146); cost per extra home moves 1%; ADUs and middle housing do not change; the reforms rank the same. The change is 12% of the width of the fee cut's reported range (4,660 to 24,850), so it is not significant for the analysis.
- **Alternatives considered:** each state's best method (D-116, D-142; more accurate for Arizona, harder to explain); one national method for every state plus Arizona's best fit as a second line on the Simulator chart (rejected: two baselines for the focus state).
- **Update (same day):** the map's "Change vs. Baseline" view is removed: with a flat baseline it reads zero under current law and repeats "Percent" under a reform (supersedes D-142 part 2). "How we calculated these numbers" (formulas and sources, the same for every state) opens from a button beside the Simulator's year buttons and from its side panel, and is the same section in Research (`design/mockups/v5/js/how.js`).
- **Update 2:** "Change vs. Baseline" is back (the judges ask for it), now as homes permitted under a reform against the baseline (each county's 2023-2025 average), as a percent; it replaces "Percent", which showed the same thing. "How we calculated these numbers" links to the Research tab instead of opening in the Simulator. "Why not here?" crosses two tests, the law (does current state law block it on most single-family lots) and the economics (does the typical project pay), into four answers: the law, both, the economics, neither; for the fee cut, the fee itself is the law.
- **Reversibility:** easy (`methods.baseline.method` in `config/parameters.yaml`).
- **Where:** `config/parameters.yaml`, `src/housing_model/baseline.py`, `src/housing_model/settings.py`, `tests/test_baseline.py`, `notebooks/14_baseline_window.ipynb`, `design/mockups/v5/js/policy.js`, `pages.js`, `results.js`, `docs/`.


### D-144 · The fee cut's saving is set against a price at least the cost to build
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Amends:** D-132 · **Settles:** why Apache County showed +33% from the fee cut
- **Decision:** The fee cut's extra homes (baseline × supply response × builder's saving ÷ price) use, as the price, a new house's estimated value or its cost to build (land + construction + soft costs), whichever is higher (`projects.price_at_least_cost`). The same price sets the extra homes' property taxes. Counties whose estimated value is below their cost are flagged as less certain in the Simulator's hover box. The pencil views keep the estimated value.
- **Why:** Where builders keep building, a new house sells for at least its cost. Apache's estimated value ($76,800, from owners' estimates of all homes scaled by the state's ratio, since too few recent homes) was a quarter of its cost ($276,500), so a $25,000 saving read as a 33% cut; the supply response, estimated on modest price changes, was stretched far beyond its evidence. 7 of Arizona's 15 counties and 18 of New Mexico's have an estimated value below cost; rural values run low.
- **Effect:** Arizona's fee cut 15,190 → 14,790 extra homes (4,440 to 23,660), cost per extra home $440,000 → $453,000, property taxes $33.6 million a year; Apache +33% → +9%, La Paz +15% → +6%. New Mexico 2,646 → 2,445, $350,000 → $381,000. ADUs and middle housing unchanged.
- **Update (D-145):** the fee cut now also prices each building type; its figures are in D-145.
- **Reversibility:** easy.
- **Where:** `src/housing_model/projects.py`, notebook 12 (section 4b) and `src/housing_model/assemble.py`, `design/export_scenarios.py` (`fee_price`, `value_below_cost`), `design/mockups/v5/js/dials.js`, `policy.js`, `how.js`, `tests/test_projects.py`.


### D-145 · The fee cut prices each building type; state figures replace missing or implausible county land and costs
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Amends:** D-132, D-144 · **Settles:** outliers found across all 51 states (notebook 15)
- **Decision:** (1) The fee cut saves the same dollars on every home the baseline expects, apartments included (the challenge cuts total development fees). Each Census building type gets its own price, never below its cost to build: a house its value; a home in a 2-unit or 3-4 unit building its lenders' value; a home in a building of 5 or more its cost to build (the county's house cost × the state's apartment-to-house ratio, plus soft costs) raised by the builder's 15% margin (`required_margin`), a floor, as no source gives apartments' value and their land is not measured. The prices are blended by the county's baseline mix, exactly (`projects.prices_by_type`, `projects.blended_price`). (2) Counties FHFA does not cover use their state's median lot. (3) Counties declaring under half the state's construction cost per house use the state's. All are flagged in the Simulator's hover box and listed in Research's "How we handled outliers".
- **Why:** About a third of homes permitted are in buildings of 5 or more (Arizona 32%), worth far less per home than a house, so priced as houses they understated the fee cut. Missing land prices left counties without the cost floor (22.5% of counties), and implausibly low declared costs (Montgomery County, MS: $39,400 a house) made apartments look nearly free (+117%).
- **Alternatives considered:** apartments at cost alone, without a margin (an upper estimate); valued from rents with a market cap rate (notebook 16: at cap rates of 4.5% to 6.5% rents rarely lift the price above the cost floor, and Arizona's fee cut moves −4% to 0%, so the floor stays and a sourced cap rate only refines high-rent counties); leaving apartments out of the fee cut (a different scenario from the challenge's).
- **Effect:** Arizona's fee cut 14,790 → 19,410 extra homes (5,820 to 31,060), $453,000 → $339,000 per extra home, public cost $6.6 billion; New Mexico 2,445 → 3,120, $293,000. Property taxes, ADUs and middle housing unchanged. Across states the fee cut's change now runs from 0.5% (Pitkin, CO) to 28% (Grenada, MS), 99% of counties under 15%.
- **Reversibility:** easy.
- **Where:** `src/housing_model/projects.py`, notebook 12 and `src/housing_model/assemble.py`, `design/export_scenarios.py`, `design/mockups/v5/js/` (`policy.js`, `results.js`, `how.js`, `pages.js`), `notebooks/15_outliers.ipynb`, `tests/test_projects.py`.


### D-146 · 20% of the fee cut goes into land prices (central), from the studies
- **Date:** 2026-11-19 · **Decided by:** Jacob · **Amends:** D-132 · **Settles:** the methods review's third fix (fee_cut_land_absorption was 0, the end of its range most favourable to the fee cut, with no source)
- **Decision:** `fee_cut_land_absorption` central 0.2 (range 0 to 0.8), labelled Estimated. Builders keep 80% of the saving; the public still forgoes all of it.
- **Why:** Studies of development fees and undeveloped land prices find about a tenth of a fee in land prices (Evans-Cowley et al. 2005, 43 Texas cities), about a sixth for school fees and about half for water and sewer fees, with none detectable for road, park and other fees (Burge 2014, Florida), about all of it in one county (Ihlanfeldt and Shaughnessy 2004, Miami-Dade), and none or a rise in others (Burge 2012's review). 0.2 sits among them; the range spans none to most. They measure fees imposed; the model applies them in reverse to a cut. Jacob read R45 to R47 (2026-11-19); R48 and R49 are second-hand, from R45 and R46.
- **Also recorded:** Burge and Ihlanfeldt (2006, R47) found that some impact fees raised home building in Florida suburbs by easing approvals; a limit of the fee cut, now in the deliverables and Research.
- **Effect:** Arizona's fee cut 19,410 → 15,530 extra homes (4,660 to 24,850), $339,000 → $430,000 per extra home, public cost $6.7 billion, property taxes $26.8 million a year; New Mexico 3,120 → 2,496. The fee cut's low end is again below the 2-6 scenario's central, so the ranking of the two is not robust. ADUs and middle housing unchanged.
- **Reversibility:** easy (one value in `config/parameters.yaml`).
- **Where:** `config/parameters.yaml`, `docs/references/references.yaml` (R45-R49), `docs/`, notebooks 12 and 14 to 16, `design/mockups/v5/js/` (`how.js`, `results.js`, `pages.js`).

### D-147 · One question: the real cash value of each reform, and which delivers the most, with judging rules
- **Date:** 2026-11-21 · **Decided by:** Jacob (team to confirm, PRIORITY_QUEUE D1) · **Amends:** D-126
- **Decision:** The core question and the research question become one: "What is the real cash value of each housing reform, and which delivers the most?" For the legislator, extra homes over five years against current law and the net public cost per extra home; for the developer, the change in dollars per home in whether a typical project pays for itself; every figure with its range and drivers. Built for any state, answered for Arizona. Three judging rules apply to Arizona's results: (1) a reform is "the leader" only if its low estimate of extra homes is above every other reform's central estimate, otherwise "no clear leader" with the ranking at central settings; (2) for each result, the single input that moves it most and whether it changes the ranking; (3) cost per extra home and the developer's change are shown next to extra homes, never a ranking on homes alone.
- **Why:** the core question said what the tool is for; the submission also needs a finding it can be judged on (the Policy Scenario Comparison ranks the scenarios). One question keeps the tool, the write-ups and the presentation saying the same thing, and adds the developer side to the finding. The rules are written so they can say "no clear leader".
- **Limit, stated openly:** Arizona's results were seen before the rules were written; the blind test is ADU-CHECK. Applied to today's numbers, rule 1 gives "no clear leader" (the fee cut's low end, about 4,660, is below middle housing's central, about 5,240).
- **Alternatives considered:** two separate questions (the core question as the tool's purpose, a research question as the finding); a ranking on homes alone.
- **Reversibility:** easy.
- **Where:** `docs/guide/CORE_QUESTION.md`, `CLAUDE.md`, `PRIORITY_QUEUE.md`. To follow: `docs/POLICY_SCENARIO_COMPARISON.md`, `docs/MODEL_AND_ASSUMPTIONS.md`, the Home tab's heading.

### D-148 · A floor area ratio dial for 2-6 homes per lot, in the Simulator
- **Date:** 2026-11-21 · **Decided by:** Jacob · **Settles:** none
- **Decision:** The Simulator's 2-6 homes reform gets a "Floor area ratio cap" dial under "Adjust the reform" (0.1 to 2.0; 2.0 means no cap, the challenge's scenario, so the model's results are unchanged). Homes that fit on a county's typical lot = lot area (FHFA) x cap / floor area per home, up to the law's limit (`projects.homes_that_fit`). Where not even a duplex fits, the county adds no 2-6 homes; elsewhere whether the typical project pays is judged on the sizes that fit. New parameter `middle_housing_home_square_feet`: 972 sq ft (952 to 1,285), Estimated, from the Census Bureau's median floor area of new multifamily units in the West, 2025 (R50, not yet checked by a person).
- **Why:** Jacob asked for sliders under the chart, starting with floor area ratio, a common local limit on how much can be built on a lot.
- **What it shows (notebook 17):** FHFA's typical lots are large (Arizona median 17,535 sq ft; Maricopa 10,530), so at 972 sq ft a home any cap of 0.2 or more fits a duplex everywhere in Arizona and New Mexico and changes nothing; at 0.15, 4 of Arizona's 15 counties fit no duplex, 86% of the central 2-6 result. Where 2-6 homes pay in Arizona, the duplex is the size that pays. The dial is a cliff, not a slope, because the model has one typical lot per county.
- **Alternatives considered:** a cap on ADU size as well (more to build; later); an assumption dial rather than a law dial.
- **Reversibility:** easy.
- **Where:** `notebooks/17_floor_area_ratio.ipynb`, `src/housing_model/projects.py`, notebook 12 and `assemble.py` (lot area exported), `design/export_scenarios.py`, `design/mockups/v5/js/dials.js` and `policy.js`, `config/parameters.yaml`, `docs/references/references.yaml` (R50), `tests/test_projects.py`, `tests/test_dials.py`.

### D-149 · The priority queue moves to planning/, with a Next task; "homes" in prose
- **Date:** 2026-11-21 · **Decided by:** Jacob · **Amends:** D-108
- **Decision:** `PRIORITY_QUEUE.md` moves to `planning/priority_queue.md`. It lists every task, small ones included, with numbered steps for larger ones, and opens with a single **Next** task: the answer when Jacob asks "What's next?". It is updated as ideas arise, each placed by importance and dependency. In prose for readers the project writes "homes"; "unit" stays only where it is the precise term (Census building types, the Handbook's quoted definitions, "accessory dwelling units", a study's own measure).
- **Why:** one place for planning documents; a queue that always says what to do next; plain words for readers without losing precise terms.
- **Reversibility:** easy.
- **Where:** `planning/priority_queue.md`, `CLAUDE.md`, `config/agent_schedule.yaml`; the wording pass in `design/mockups/v5/js/`, `docs/`, `notebooks/` and `config/parameters.yaml`.

### D-150 · An "after fees" line beside the ADU and 2-6 home results, from three Arizona cities' fees
- **Date:** 2026-11-21 · **Decided by:** Jacob · **Amends:** D-128 (adds to it; the before-fees result is unchanged)
- **Decision:** The ADU and 2-6 home results stay measured before fees (D-128); beside them the model now prices the fees each project would pay today and shows what is left after fees. Fees come from what Phoenix, Tucson (with Pima County sewer) and Mesa charge a new house, by the Handbook's four categories (`local_fees` in `config/states/AZ.yaml`, from R40 and R58-R79). Cities stand for counties: Maricopa uses Phoenix and Mesa, Pima uses Tucson, every other Arizona county all three (mean centrally, lowest and highest at the ends). An ADU pays under Laws 2026, ch. 121 (effective September 12, 2026): water and sewer fees for its incremental demand, taken as its floor area over a new house's (an assumption), none in Mesa, which charges only a new or upsized meter (Ordinance 5970); other development fees at most the lesser of 25% of a house's and the house's own. Each home in a 2-6 home building pays a house's impact fees. States without local fees show no after-fees line. The fee cut keeps the challenge's $50,000. Laws 2026, ch. 121 and SB 1162 (2024) enter Arizona's current law.
- **Why:** Jacob asked to bring the fee sources and HB 2946 into the model without moving the headline numbers; judges see both lines. In Arizona, fees change no county's verdict: the typical ADU pays in 1 of 15 counties before and after fees, the best 2-6 home building in 6 of 15 (notebook 12, section 4a). Notebook 19 finds the categories differ in effect (23-42% of a cut into land by fee mix, against D-146's 20%), which waits for E4 and E1 step 4.
- **Reversibility:** easy (a separate line; nothing it replaces).
- **Where:** `src/housing_model/fees.py` and `tests/test_fees.py`; `notebooks/12_scenarios.ipynb` section 4a and `src/housing_model/assemble.py`; `notebooks/19_fee_categories.ipynb`; `config/states/AZ.yaml`; `config/reform_events.yaml`; `design/export_scenarios.py`; the Pro Forma's "After fees" box.

### D-151 · The fee cut keeps a single 20% land share; fee categories get their own dials; by type as a robustness check
- **Date:** 2026-11-21 · **Decided by:** Jacob (on Claude's recommendation) · **Amends:** D-146 (adds a robustness check)
- **Decision:** The challenge's fee cut keeps D-146's single 20% share going into land prices. The land share by fee type (water and sewer about half, R46; other impact fees none detectable; building, planning and review 20%), weighted by the county's cities' fee mix (41% Phoenix, 42% Mesa, 23% Tucson; notebook 19), is reported as a robustness check: Arizona's fee cut adds about 11,900 homes over five years instead of 15,530 (−23%), still the most of the three reforms. The fee card gets a cut dial for each of the Handbook's four categories, from Arizona's shares (impact fees 75.6%, building 24.4%, planning and environmental review none on an existing lot; `category_shares` in `config/states/AZ.yaml`); halving each equals the challenge's 50% cut, so no result moves. The share into land prices also joins "Which inputs move each result most" (E4 step 1).
- **Why:** the challenge's cut is across the board and follows no one city's fee mix; the by-type split rests mainly on one study, and two of the four studies await a person's check; the by-type values sit inside the existing 0-80% range, so switching would move the central value without evidence strong enough to tighten it. Revisit after R48 and R49 are checked and the land economist is asked (E4 step 3).
- **Reversibility:** easy (one setting).
- **Where:** `notebooks/12_scenarios.ipynb` section 7 and `src/housing_model/assemble.py`; `config/states/AZ.yaml` (`category_shares`, `land_share_by_category`); `design/mockups/v5/js/dials.js` (`feeCut`), `policy.js` (category dials), `research.js` (section 7.3), `how.js`; `tests/test_dials.py`.


### D-152 · The legislator's ROI is the net public cost per added home, counting what added homes return
- **Date:** 2026-11-22 · **Decided by:** Jacob · **Amends:** D-126 (the legislator's line only)
- **Decision:** "ROI for the legislator" in `docs/guide/CORE_QUESTION.md` keeps its wording ("how many more homes the reform brings over five years against current law, and at what net public cost per added home") and defines the net cost as what the reform costs the state and its cities (fees forgone) minus what the added homes return over the same five years: the city fees they pay, construction sales tax (Arizona's prime contracting tax) and property taxes. A negative net cost is a net return. Service costs for new residents are left out at first and the figure is labelled gross of them.
- **Why:** a legislator weighs what a reform returns as well as what it costs; the zoning reforms cost the public little but their added homes pay fees and taxes, which the old definition (public cost minus property taxes) left out.
- **Timing:** Arizona's results existed before this change. Judging rule 3 (value for money) uses the net figure once E11 builds it; until then results show public cost less property taxes, as before.
- **Reversibility:** easy.
- **Where:** `docs/guide/CORE_QUESTION.md`; queue E11 (the revenue work); later `scenarios.py`, `assemble.py`, the export and the dashboard.

### D-153 · Research and Home show scenario results for Arizona only
- **Date:** 2026-11-22 · **Decided by:** Jacob
- **Decision:** The Research paper and the Home tab's results show Arizona only; the paper's source appendix lists Arizona's sources only. The Simulator still covers every state.
- **Why:** the project answers its question for Arizona; other states run from national data and are a demonstration that the tool carries over, not results to judge.
- **Reversibility:** easy (one argument to `drawResults`).
- **Where:** `design/mockups/v5/js/pages.js`, `research.js`, `results.js` (`drawResults(el, prefix, states)`).

### D-154 · Arizona's own evidence layered on the national cost engine, starting with Maricopa's land
- **Date:** 2026-11-22 · **Decided by:** Jacob (the layer); Claude's recommendation for the Maricopa value (sensitivity, not central), Jacob to confirm · **Amends:** D-119 (land)
- **Decision:** A state pack may record county values from local evidence (`cost_layer` in `config/states/<abbr>.yaml`); `assemble.py` uses them in place of the national formula, and every other county and state keeps the national one (`housing_model.local_layer`). First entry: Maricopa's land, $14.16 a square foot (quartiles $10.78 to $24.26) from 147 arm's-length sales of one empty residential lot within a quarter of FHFA's typical lot size, 2023-2025, against FHFA's $7.02 (notebook 05). A county is listed only with at least 100 sales; Pima (11) keeps FHFA.
- **Use:** a pack entry is `use: central` (replaces FHFA) or `use: sensitivity` (kept beside it and reported as its own row in "Which inputs move each result most"). Maricopa's land is `use: sensitivity` until a second source agrees (Pima's sales once more can be matched to lot sizes, or a check on the land under existing homes), because single lots that sell may be better placed than average and one input flips Maricopa's 2-6 result.
- **Effect if used as central (Arizona, five years):** middle housing 5,240 to 2,919 added homes (Maricopa's typical 2-6 home project goes from paying for itself to about $22,300 short, so it takes the low uptake rate); fee cut 15,530 to 15,490; ADUs unchanged (an ADU uses no land).
- **Why:** the challenge asks for Arizona's estimates to rest on Arizona's evidence where it exists; FHFA's land values are national estimates of the land under existing homes.
- **Caveats:** single empty lots that sell may be better placed than the land under the average home, so the sales value may overstate; the pays-or-not rule (D-132) turns this one input into a large swing.
- **Reversibility:** easy (remove the pack entry).
- **Where:** `notebooks/05_building_costs.ipynb` (Arizona's own evidence: land), `config/states/AZ.yaml`, `src/housing_model/local_layer.py` (tests in `tests/test_local_layer.py`), `notebooks/12_scenarios.ipynb` cell 9 and `assemble.py`, `design/export_scenarios.py` (`lot_source`), `design/mockups/v5/js/policy.js` (hover note) and `how.js` (Land row).

### D-155 · Other states keep their scenario results, labelled as before (two trials reverted)
- **Date:** 2026-11-22 to 2026-11-23 · **Decided by:** Jacob
- **Decision:** Every state but Arizona keeps showing its scenario results with the labels it already had ("Limited sample: national data only", "Forecast, limited sample", and the note that, without the state's housing laws, a result is likely too high where the state already allows the reform). New Mexico gets its own shade and legend entry on the U.S. map ("Thin data example"). Research and Home stay Arizona only (D-153).
- **Tried and reverted:** hiding other states' scenario results (2026-11-22), then showing them marked "illustrative" with a banner and dashed cards (2026-11-23). Jacob: the original labelling was sufficient.
- **Why:** those states run on national data alone (no state housing laws, local fees or local data), and the existing labels already say so; they show the tool runs anywhere.
- **Where:** `design/mockups/v5/js/policy.js` (`STATUS.thin`, `shade`).

### D-156 · The supply response is measured: 0.43 from every U.S. county, for every state; Arizona uses it
- **Date:** 2026-11-24 · **Decided by:** Jacob · **Supersedes:** D-119's supply response (1.0, range 0.3 to 1.6)
- **Decision:** `supply_response_to_cost` becomes 0.43 (90% interval 0.32 to 0.54), the slope of next year's permits on a county's builder margin, fitted from every U.S. county FHFA covers (permits 2013-2023; notebook 21), for every state. Arizona uses the national slope: its own counties give -0.11 (-0.87 to 0.65), not significantly different. The method was pre-registered as SUPPLY-CURVE (`fcd9661`, revised `b97e3b1` to one national slope with Arizona beside it) before any margin was computed.
- **Why:** a measured, recent and replicable figure from public data, in the units the fee cut uses, in place of a 1980s national figure and decades-long stock elasticities (E3 brief). Arizona cannot measure its own slope: 12 counties, two thirds of permits in Maricopa so the statewide year effects are mostly Maricopa's own movement, margins that moved together (leftover variation 0.045 against 0.121 nationally), uncertainty 6.9 times the national figure (notebook 21, "Why Arizona uses the national slope").
- **What it changes:** every state's fee-cut result, by about 0.43 times; Arizona's central fee cut falls from 15,530 homes to the rerun's figure, still above middle housing. The paper and dashboard say that older and simulated estimates run higher (Topel and Rosen about 1.0; Terner's Tucson apartments 1.6 to 4.4) and that measurement error in the margin pulls the slope toward zero.
- **Alternatives considered:** keeping 1.0 with 0.43 as a sensitivity row; a wider range from 0.32 to 1.6; state-by-state slopes with a quality rule (too complex to explain, and most states' own slopes would be noise).
- **Reversibility:** easy (one parameter).
- **Where:** `config/parameters.yaml`, `notebooks/21_supply_curve.ipynb`, `src/housing_model/supply_curve.py`, `tests/test_supply_curve.py`, `config/preregistration.yaml` (SUPPLY-CURVE), `planning/plan_v5/notes/2026-11-24_E3_supply_response_brief.md`.

### D-157 · Arizona uses its own baseline method; the national one is kept as a check
- **Date:** 2026-11-25 · **Decided by:** Jacob · **Revises:** D-143 (one method for every state), for Arizona only
- **Decision:** Arizona's baseline is each county's growth over its last five years, continued but fading by a fifth each year ahead (capped at 15% a year), the method that missed least on Arizona's own counties (0.34; notebook 14, finding 3). Every other state keeps the national 3-year average. The national forecast for Arizona is still computed and shown beside it: a dotted line on the Simulator's chart and a column in Research Table 8. Set in Arizona's state pack (`baseline_method`), read by `baseline.for_state`, so turning it off returns Arizona to the national method.
- **Why:** the first of the Arizona layer's own calculations (queue E8, A1): Arizona's own history is the better guide to its forecast, and the evidence for it was measured before this decision (notebook 14).
- **What it changes:** only the fee cut and the forecast. Arizona's five-year baseline 236,474 homes instead of 282,635; fee cut 5,680 (4,227 to 7,134) instead of 6,678; public cost about $5.8 billion instead of $6.9 billion; cost per added home about $1.02 million. ADUs and 2-6 homes unchanged; the ranking is unchanged.
- **Alternatives considered:** keeping the national method for Arizona with its own as a check (D-143's rule, and the supply response's in D-156); the difference is inside the fee cut's reported range either way.
- **Reversibility:** easy (one entry in the state pack).
- **Where:** `config/states/AZ.yaml` (`baseline_method`), `src/housing_model/baseline.py`, `tests/test_baseline.py`, `design/build_dashboard_data.py`, `design/mockups/v5/js/policy.js`, `how.js`, `research.js`, `results.js`, docs, notebook 12's findings.


### D-158 · The 2-6 unit high uptake: Portland's middle housing alone, as a consistent best case
- **Date:** 2026-11-25 · **Decided by:** Jacob · **Revises:** D-133 (the high rate), D-132 (the high case's rule)
- **Decision:** `middle_housing_uptake` high is 1.6 a year per 1,000 newly eligible single-family homes, Portland's middle housing alone (about 840 of its 1,400 units, August 2021 to June 2024; read from R9 p13's chart, checked against p16; notebook 6). It was 2.7, Portland's ADUs and middle housing together. The high case now keeps the central case's rule: the high rate where the typical project pays for itself, judged at the favorable value (the new-unit premium) and soft costs (20%), and the low rate elsewhere (`scenarios.scenario_homes_high`). ADUs are unchanged.
- **Why:** Jacob judged the 2-6 range (2,184 to 21,822) unacceptable. Almost all of its width was the uptake rate, and its high end had two faults: it counted ADUs in a middle-housing rate, and it applied that rate to every lot, including where the model says projects do not pay. Judging which projects pay at central settings in the high case (first tried) left New Mexico at 654 to 654, a range that claimed certainty; the best case uses the favorable settings throughout.
- **What it changes:** Arizona's 2-6 units 5,240 (2,184 to 12,310), was 2,184 to 21,822; New Mexico 654 (654 to 1,291), was 654 to 6,529. Central results, the fee cut and ADUs unchanged; the ranking is unchanged.
- **Alternatives considered:** 1.2 (also leaving out cottage clusters, which can exceed six units); Portland's built-up level in 2023 and early 2024 (about 2.5), which would match a "built-up" reading of the rate but not how the central rate (Minneapolis, a window average) was set; the high rate everywhere (as before).
- **Reversibility:** easy (one parameter and one line in notebook 12).
- **Not changed:** the leave-one-out rule (LOO-PRECEDENT) still uses Portland's combined rate; changing it waits on the team's decision on `[review B2]`.
- **Where:** `config/parameters.yaml`, `src/housing_model/scenarios.py`, `tests/test_scenarios.py`, notebooks 6 and 12, `assemble.py`, `design/export_scenarios.py`, `design/mockups/v5/js/dials.js`, `how.js`, `research.js`, `policy.js`, docs.

### D-159 · Forecast ranges stay at 80%, with the reason stated
- **Date:** 2026-11-26 · **Decided by:** Jacob · **Confirms:** D-025 (the pre-registered 80% range)
- **Decision:** every forecast range (the baseline's and the reforms', from the Monte Carlo simulation once it is built: its 10th to 90th percentile) stays an 80% range, one band only. The reason is stated wherever ranges are explained (Research, How we calculated). Estimated parameters keep the interval their rules registered (the supply response's 90% interval, D-156).
- **Why (the defence):** these are forecast ranges, not tests of whether an effect exists. 95% is the convention for confidence intervals, where the aim is to rule out chance before claiming an effect; for forecasts, 80% is a standard level (with 95%, one of the two that widely used forecasting software, such as R's forecast package, shows by default), because it gives the band a planner can act on, where a 95% range is about 1.5 times as wide. It was fixed before any result was seen (pre-registration v1.0, 2026-11-11). And it can be checked: with about a dozen past forecasts per place, the backtests can tell whether a range holds about 80% of the time, which they could not do at 95%, where a good range should miss less than once.
- **Alternatives considered:** 95% across the board (chosen first the same day, then reversed by Jacob: harder to verify, wider, and a change after results); 90%; a 95% band with an 80% band inside it (too complicated).
- **Reversibility:** easy (one setting in the simulation and the baseline).

### D-160 · One item per branch and pull request; the pre-commit hook is never skipped
- **Date:** 2026-11-28 · **Decided by:** Jacob · **Replaces:** D-100 (work directly on main)
- **Decision:** Adam's hard rule from the November 28 actions file: each item gets its own branch from `main` and is merged by pull request; nothing is committed to `main` directly; the pre-commit hook, which runs the full test suite (`scripts/test.sh`), is never skipped. The suite takes longer than the AI tool's time limit (it did not finish in 175 seconds), so Claude prepares each branch and runs the tests in parts, and Jacob commits (the hook runs), pushes and merges once CI is green. Branch protection on `main` (pull request required, CI check required, no force pushes) is recommended.
- **Why:** each item is traceable to one pull request, and nothing reaches `main` without the full tests. Since D-100 many commits were made on `main` with the hook skipped and the tests run by hand in parts; the first branch under this rule (pull request #12) fixed two tests those commits had broken (`test_assemble`, notebook 14), which the hook caught.
- **Alternatives considered:** a shortened hook with the full suite in CI (dropped: CI never runs the notebooks, because the data are not downloaded there, so notebook runs would be checked nowhere); keeping D-100.
- **Disclosed:** K1 rewords the disclosure to describe the earlier commits and this rule.

### D-161 · Every result is the middle of a simulation, with its 10th to 90th percentile as the range (G4)
- **Date:** 2026-11-28 · **Decided by:** Jacob · **Carries:** G4; D-159 (80%)
- **Decision:** the model is run 10,000 times (seed 20261216). Each run draws every uncertain input at once: the supply response from a normal curve with its measured 90% interval (0.32 to 0.54, notebook 21); the judgment inputs (the land share of a fee cut, the ADU and 2-6 unit uptake rates, the ramp's first-year share and years to full effect, the share of ADUs that are new homes, the value of new housing and soft costs) from a triangle peaking at their central value; and the baseline's miss from every state's past five-year misses for its total (review M1), divided by their median so the baseline's own central forecast is kept and its misses widen the fee cut's range. One draw per input per run applies statewide. Whether a county's project pays follows each run's value and soft costs, snapped to the three cases already computed. Every result shown leads with the simulation's middle; its range is the 10th to 90th percentile. Each county is scaled by its state's ratio; the Simulator applies the same ratios to whatever its dials give. The one-at-a-time sensitivity table stays, with every other input central. The pre-stated leader rule reads the 10th percentile as the low estimate and the middle as the central one.
- **Why the middle leads:** the gap between the middle and the result with every input central was checked first: Arizona's fee cut -15%, ADUs -19%, 2-6 units +7%; every state's fee cut -15% to -18% and ADUs -10% to -31%. Past the 5% line set beforehand, the central result would sit near one end of its own range (Arizona's ADUs at the top), so the middle is the more honest figure. The gaps come from lopsided judgment ranges (the land share, 0% to 80% around 20%; the share of ADUs that are new homes, 1.0 at the top of its range); making them symmetric to close the gap would be tuning, so they stay as sourced.
- **What changed:** Arizona's fee cut 4,840 (2,630 to 9,370), net $1.18 million per added unit (80% range $851,000 to $2.03 million); 2-6 units 5,580 (3,300 to 8,270); ADUs 870 (650 to 1,120). The 2-6 reform now has the larger middle in Arizona and adds the most in 58% of runs (fee cut 42%); no reform is a clear leader under the pre-stated rule either way. The ADUs' range narrows (the old high applied the high rate in every county, even where a project does not pay); the fee cut's widens (the old range moved only the supply response).
- **Alternatives considered:** keep the result with every input central as the headline (recommended first, then dropped once the gaps were seen); run the draws in the Simulator itself (exact, about a day more work; dropped for the timeline); draw each county separately (the evidence behind each range is not county by county); leave the baseline's miss uncentred (it would move the fee cut's middle by the baseline's past undershoot while the baseline shown stays put).
- **Not drawn yet:** the ADU's cost and size; the value and soft-cost cases are three points each. Stated on the site.
- **Reversibility:** moderate (one section of notebook 12; the export and the Simulator read the ratios).
- **Added 2026-11-28 (what the runs add, shown on the Simulator's state card and in Research 7.3):** the fee cut's net cost per added unit computed in every run (Arizona: 80% range $851,000 to $2.03 million, above $1 million in 73% of runs), and for each reform the inputs whose draws move it most (rank correlation; Arizona: the fee cut, the baseline's miss; 2-6 units, the uptake rate; ADUs, the share of ADUs that are new homes). The card's middle is the figure the page shows ($1.18 million, at the middle number of added units); the runs' own middle ($1.20 million) is in notebook 12, section 6a.
- **Where:** `config/parameters.yaml` (methods.simulation), `src/housing_model/simulation.py`, `tests/test_simulation.py`, `baseline.py` (total_ratios), notebook 12 section 5a, `assemble.py`, `design/export_scenarios.py`, `dials.js`, `how.js`, `research.js`, `policy.js`, docs, notebooks 12 and 22 findings.

### D-162 · The fee cut's cost is shown as what it is, with its range and at published supply responses (review M2)
- **Date:** 2026-11-30 · **Decided by:** Jacob · **Carries:** M2 (and F2)
- **Decision:** the fee cut's cost per added unit is never shown without its 80% range from the simulation (Arizona: about $1.18 million, $851,000 to $2.03 million). Its explainer says what it is: the cut goes to every new unit (about 1 in 49 is added in Arizona), so cities forgo about $5.8 billion over five years, a budget cost they must replace but mostly a transfer to builders, landowners and buyers; per added unit it is about the price ÷ (the supply response × the share builders keep). Research Table 10 gives it at the ends of the measured interval (0.32, 0.54) and at published values for Phoenix, labelled as measuring the housing stock over years (Wheaton et al. 2014, R95, 1.01: about $470,000, the fee cut adding about 11,370 units; Saiz 2010, R31, 1.61: about $278,000 and 18,180), with the leader rule at each: at both published values the fee cut leads. On every reform's Home card the legislator's line is what each added unit pays back within five years, counted the same way (taxes plus the fees it pays; for the fee cut, about $43,000, including the half of the fee left after the cut), with the fee cut's net cost and range beneath it. The comparison with Arizona's own housing programs drops its multiple ("about four times") and says those programs fund income-restricted units; it leaves the Home page and stays, for scale only, in Research and How we calculated.
- **Why:** the reviewer's point (M2) stands when run: the cost rests most on the supply response, and at published values it falls to a quarter or two fifths and the ranking flips. Showing that is honest; leaving it out made the headline fragile. The transfer framing is what the money is; the figure itself is unchanged.
- **Added 2026-12-01:** the same wording everywhere the fee cut's figure appears: "forgoes about $X of city fees per added unit", with the reason (every new unit gets the cut, most would be built anyway, and the money mostly moves to builders, landowners and buyers), never "costs the public $X". Fixed in the Simulator's state card, the Research abstract, preview, Rule 3, 7.3 and conclusion, and the Results card's note.
- **Illustration, labelled as such (Research 6.1 only):** if the $50,000 benchmark fee equalled the infrastructure an added unit needs, the resources each added unit uses, less what it pays, would be about $7,000. The assumption is unsourced; Jack or Mark Stapp to say whether it may stay.
- **Where:** `config/states/AZ.yaml` (published_supply_responses), notebook 12 section 6a, `assemble.py`, `design/export_scenarios.py`, `pages.js`, `policy.js`, `results.js`, `research.js` (Table 6, 6.1, Table 10), `core.js`, `how.js`, `docs/POLICY_SCENARIO_COMPARISON.md`.


### D-163 · The baseline's band widens year by year (the cone), and the Simulator's chart opens the state's full forecast
- **Date:** 2026-11-30 · **Decided by:** Jacob
- **Decision:** each forecast year's band comes from how far every state's past forecasts of its total missed that many years ahead (the same 612 forecasts, 2009-2020, as the five-year range, M1), around that year's forecast: Arizona's widens from 42,000 to 73,900 in 2026 to 31,600 to 128,000 in 2030. The five-year total's range is unchanged (the misses are not centred, D-161's centring being for the fee cut's draw only). It replaces the flat "typical year" band in the Simulator's charts, the single-year view ("80% range for 2028") and Research Figure 1. Clicking the Simulator's sidebar chart opens the state's baseline as a brief, after the October brief's layout: a headline sentence; how the five years compare with the last five; the chance of a lower five years (Monte Carlo: 10,000 draws of the past five-year misses; Arizona 6,628, 66%); the national method as a check where the state uses its own; the record; the cone chart with the 2021-2025 average, the record and the 2030 labels; a year-by-year table; and how we got there. The middle is the forecast, not the simulation's 50th percentile.
- **Why:** the flat band drew the five-year total's range in every year, which overstated next year's uncertainty and understated 2030's; a reader takes each year's band at face value. Out of sample, Arizona's yearly bands held the actual 8 of 8 times one to four years ahead and 5 of 7 five years ahead (checked from 2013); New Mexico's 7 or 8 of 8 (notebook 1).
- **Alternatives considered:** the October brief's random walk (a quick backtest held 92% of every state's five-year totals, but its middle missed Arizona's actual three times as much as the fading trend, its width today rests on ten calm years, and switching after M1 would look like choosing by the result); centring the misses (the panel was preferred as it was).
- **Also fixed:** Research's introduction and Figure 1 still used the range built by adding the building types' ranges (36,500 to 107,200); they now use the total's range (M1).
- **Where:** `src/housing_model/baseline.py` (past_yearly_forecasts, yearly_ratios, chance_below; total years, brief), `design/build_dashboard_data.py`, `model.js` (stateBaseYear), `policy.js` (the charts, the pop-up and its brief), `research.js`, `how.js`, `app.css`, notebook 1, `tests/test_baseline.py`.


### D-164 · Ranges come from forecasts made since 2013; the crash-era forecasts are left out
- **Date:** 2026-11-30 · **Decided by:** Jacob · **Reverses:** review M1's "keep every past year" (agreed 2026-11-28); Jack and Adam to be told
- **Decision:** every range built from past forecasts' misses uses only forecasts made from 2013 on (`range_first_origin: 2013` in `config/parameters.yaml`): the state's five-year range, the cone, the county ranges, the state's type ranges and the baseline miss the simulation draws for the fee cut. Methods are still scored from 2009, so no state's method changes.
- **Why:** every one of the largest past misses (the top 10%) came from forecasts made in 2009-2012, at the bottom of the 2008 crash, which the recovery beat two to three times over (median actual over forecast five years ahead: 1.91, 2.59, 3.16 and 1.85 for forecasts made in 2009-2012; 0.85 to 1.04 for 2013-2020). That is a one-off break, not ordinary forecasting error, and it set Arizona's 2030 top at 128,000. Out of sample, against every state's total from 2017, ranges from 2013 held 76% (Arizona's method) and 81% (New Mexico's) against an 80% target, where every year gave 65% and 97%; that is the reason it stands on, beyond the result looking more plausible (notebook 1).
- **Disclosed:** decided after seeing the numbers, which M1 had warned against; both versions are shown in notebook 1 and Research 7.1, so a reader can judge. The out-of-sample check from 2017 has fewer cases (153 against 204), and Arizona's own only three.
- **What changed:** Arizona's five-year range 180,100 to 290,400 around 236,500 (was 190,500 to 493,000), yearly top 58,100, under its record (90,851); its cone 42,300 to 59,600 in 2026 to 29,800 to 58,800 in 2030; the chance of a lower five years 91% (was 66%). States above their record: 16 of 51 (was 26), each with a reason that no longer cites the crash. The fee cut: 4,670 added units (2,650 to 7,100; was 4,840, 2,630 to 9,370), net about $1.22 million per added unit (80% range unchanged); the 2-6 reform adds the most in 64% of runs (was 58%). Out of sample, New Mexico's yearly bands held only 3 to 5 of 7 one to three years ahead, where its recent growth ran above them.
- **Alternatives considered:** keep every year and explain the width (recommended first: no change after seeing the result); weight the forecasts so no single episode dominates (more defensible, more work); centre the misses (dropped, D-163).
- **Where:** `config/parameters.yaml`, `src/housing_model/baseline.py`, `design/build_dashboard_data.py` (the record reason), notebook 1 (both versions, the checks), notebooks 12 and 22 notes, `assemble.py`, the site data, `policy.js` (the brief), `research.js` (7.1, Table 8), `how.js`, docs.


### D-165 · One model run for every number (review M3)
- **Date:** 2026-12-01 · **Decided by:** Jacob · **Carries:** M3 (and K6)
- **Decision:** every result figure comes from one model run, stamped with its date and commit at the foot of every page; if the site's data and the model's results carry different stamps, every page says so. `scripts/rebuild.sh` rebuilds everything in order (the engine from notebook 12, the model's results, the site's data, the documents; about a minute). No model result is typed in page code: Research 7.1's checks and Table 8 are computed by the engine (`baseline.range_coverage`, `baseline.yearly_coverage`, `scenarios.fee_cut_under_other_baseline`) and exported; notebook 14 asserts its own calculation matches. Documents that quote results (`POLICY_SCENARIO_COMPARISON.md`, `MODEL_AND_ASSUMPTIONS.md`) are written from templates in `docs/templates/` by `scripts/build_docs.py`, with the site's rounding (units to the nearest 50 from 1,000). `tests/test_one_run.py` fails if the stamps differ, a document is not what the current data give, or a current result figure is typed in page code (it would have flagged 15 in the old Research page).
- **What it caught:** the policy document still gave the fee cut 19,400 added units with no land absorption and 3,880 at 80% (the model gives about 7,100 and 1,420), and 11,370 to 18,180 at the published Phoenix values (since D-164, about 11,150 to 17,800); the documents rounded to the nearest 10 where the site rounds to 50 (4,670 against 4,650).
- **Not covered:** cited evidence and inputs typed in the text (precedents, fee schedules, study results), which are not model results; dated notebook findings, kept as a record of past runs; county-level figures in the policy document's narrative (Maricopa's room per unit, the counties where a project pays), which name their notebook. Dollar figures per unit appear at two precisions on different pages ($1.22 million, $1,222,000), the same value.
- **Where:** `scripts/rebuild.sh`, `scripts/build_docs.py`, `docs/templates/`, `src/housing_model/baseline.py`, `src/housing_model/scenarios.py`, notebook 12 (OTHER_BASE), notebook 14, `design/export_scenarios.py` (baseline_check), `design/build_dashboard_data.py` (range_checks), `research.js`, `main.js`, `index.html`, `tests/test_one_run.py`, `config/agent_schedule.yaml`, `CLAUDE.md`.

### D-166 · The typical project, labelled with its weighting and given by metro size (review M4)
- **Date:** 2026-12-02 · **Decided by:** Jacob · **Carries:** M4
- **Decision:** the typical ADU and 2-6 unit building stays the middle county weighted by the single-family lots each reform newly allows (unchanged), and every place it appears says so: "the typical ADU on a newly allowed lot". Beside it, the same figure by **metro size**: large metros (metro areas of 1 million or more), smaller metros (under 1 million) and rural (nonmetro), from the USDA ERS 2023 Rural-Urban Continuum Codes (codes 1; 2-3; 4-9), free for every county. Arizona: large metros Maricopa, Pinal and Pima (the Tucson metro had 1,043,433 people in 2020); smaller metros Yavapai, Mohave, Yuma, Coconino and Cochise; seven rural counties. Three groups for consistency in every state; Pima is discussed in Research 6.5 as the large metro where neither project pays. A grouping for reporting only: no model input depends on it.
- **Not taken:** naming the two largest counties (Jacob: comparing Maricopa with Pima says little); weighting by units permitted (Arizona's large cities already allow ADUs, so Maricopa holds about 18% of the lots the ADU reform newly reaches against 60% of permits); density by area (in the West a county's area says little: Pinal is mostly desert but in the Phoenix metro).
- **Counts of counties too:** a count of counties where a project pays always says what those counties hold ("6 of 15 counties, which hold 78% of the newly allowed lots and 88% of the units permitted"). The Research conclusion reads from the data: a 3+ unit building pays in no Arizona county.
- **Pima, checked:** against Maricopa its 1-bedroom rent is about a third lower, lenders value a duplex unit about a fifth lower and its property tax rate is higher (0.71% against 0.44%); its builders also declare about 9% more per new house, a per-house figure that larger or custom houses may inflate, which county data cannot separate. Research 6.5 says so.
- **Statewide stays statewide:** headline results, ranges and the brief stay statewide; group figures are shares of the state's county results (every input central), since the simulation's middle does not split by county.
- **Simulator (branch review/metro-filter):** a "Metro size" filter (All counties, Large metros, Smaller metros, Rural) in the sticky bar and above the reform cards, kept in sync; the map greys out other groups; with a group selected, the reform cards, headline and chart show the group's own added units (the sum of its counties as the dials set them; Jacob, 2026-12-02), with no range of their own and the state's figure and range beside them ("83% of Arizona's +5,600 (range 3,300 to 8,250)"); the chart's "Total" view uses the group's current law; the side card adds the group's share of current-law units and of the added units, and its own count of counties where a project pays; the county table lists the group. Counties outside the group are plain grey. The state's ranges, the public's cost and the brief stay statewide. "Does it pencil?" and the gap view outline the county that sets the typical figure for the counties shown (a faint dotted outline; the line naming it, "Typical for large metros: Pinal, outlined (35% of the lots the reform newly allows in the group)", sits below the map, above its sources), rather than a separate "influence" view: the typical figure is a weighted middle, so one county sets it and an influence scale would suggest a smooth effect that is not there. Table 11's Simulator version ("By metro size") sits below the chart and the assumptions; its rows select the group. Pro Forma's county list is grouped by metro size; no metro mode there, since a group's typical project is one county's.
- **Later (separate branches):** the brief per county, and a stronger Evidence tab.
- **Where:** `src/housing_model/metro.py`, `config/parameters.yaml` (methods.metro_size), `config/datasets.yaml`, `scripts/get_data.sh` (section 14), `design/export_scenarios.py` (metro, rent_1br, metro_size), `core.js` (typicalRoom, paysIn, METRO), `policy.js` (metro filter, typicalCounty, By metro size), `project.js` (grouped county list), `app.css`, `pages.js`, `results.js`, `research.js` (6.5 and Table 11, 8.1, notes to Tables 3 and 6, introduction, conclusion), `scripts/build_docs.py` and `docs/templates/POLICY_SCENARIO_COMPARISON.md` (pays_in), `tests/test_metro.py`, `tests/test_typical_label.py`.

### D-167 · "Margin per unit", not "room" (review W1)
- **Date:** 2026-12-02 · **Decided by:** Jacob · **Carries:** W1
- **Decision:** what a project leaves after land, construction and soft costs is called its **margin per unit** on every page and in every written deliverable; "room" is gone from what readers see, since housing readers may take it for a bedroom. Code names (adu_room, mid_room, DIALS.room) stay, as readers never see them. The notebooks are left as they are (Jacob, 2026-12-01).
- **Check:** `tests/test_wording.py` refuses reader-facing phrases built on "room" in the site's scripts and the word in the documents and their templates.
- **Where:** `how.js`, `policy.js`, `research.js` (Table 3, equations 1-2, 7.4, Figure 4, the gap list), `results.js`, `docs/templates/` (both documents, rebuilt).

### D-168 · One story about public cost; two weak citations replaced (reviews W2, W3)
- **Date:** 2026-12-02 · **Decided by:** Jacob · **Carries:** W2, W3
- **W2:** the measure is named by what it is: for the fee cut, "city fees forgone per added unit"; for the zoning reforms, "paid back per added unit"; together, "what the public gives up or gets back per added unit" (was "net public cost per added unit"). Where the money goes is said once, plainly: "That money moves to builders, landowners and buyers." "Not money lost" and "rather than money lost" are gone. Research equation 4 keeps its arithmetic, relabelled "Fees forgone" and "given up per added unit". Applied to Home, the explainers, Results, Research and both documents.
- **W3:** Permavia's permit-timeline guide (R22, a commercial site, cited nowhere in the text) is removed; Arizona's permit-deadline statute, A.R.S. 9-835 (R103), is listed instead, beside SB 1162 (R21). Gabriel and Kung's December 2023 draft (marked do not cite) is replaced by their June 2024 version (R51): a 25% cut in the mean and volatility of approval time raises housing production by 11.9% to 33.0% (was 11% to 26%); the EIR finding (about 504 days) is unchanged; no model result depends on it. Manville, Monkkonen, Gray and Phillips (2023, JAPA; R104) is added beside it. Jacob read and approved each replacement (2026-12-02).
- **Where:** `pages.js`, `how.js`, `results.js`, `research.js` (abstract, introduction, 4.5, related work, reference list, gap G12), `docs/templates/` (rebuilt), `docs/references/references.yaml` and `REFERENCES.md`, `docs/references/notes/IMPLEMENTATION_MAP.md`, notebook 19 (one sentence), `tests/test_wording.py`.

### D-169 · New Mexico runs on national data like every state but Arizona (reverses D-111)
- **Date:** 2026-12-02 · **Decided by:** Jacob · **Reverses:** D-111 (New Mexico as a built-in thin-data state with its own pack)
- **Decision:** New Mexico's state pack (`config/states/NM.yaml`) is removed, so it runs on the national-data pack (`config/states/DEFAULT.yaml`) like Texas or Kansas, labelled "National data". The "Thin data example" label is gone; the site shows two kinds of state, "Full model" (Arizona) and "National data" (everything else). New Mexico leaves Home, Research, Pro Forma (Arizona only, which also stops a national-data state loaded in the Simulator from appearing there) and the policy document.
- **Kept:** New Mexico's two national-data files (`design/mockups/v5/data/rough/NM.js`, `state_nm.js`) are committed (exceptions in `.gitignore`) and rebuilt by `scripts/rebuild.sh`, so a fresh clone can open one state with less complete data (JUDGE-P4); the other states build with `scripts/build_rough_states.sh` (D-140).
- **What changed in the numbers:** Arizona's results, none. New Mexico's barely (its pack already had no state laws): fee cut 883 (was 879), 2-6 units 654, ADUs 1,291. Research 7.1's second out-of-sample figure is now labelled the national method's (81% of every state's five-year totals since 2013, 97% with every year), computed in Arizona's range checks, not from New Mexico's file; New Mexico's own yearly-band check is dropped. The new-home premium the design mockups use (not the model) is now Arizona's own, 1.42 (was 1.55, pooled with New Mexico).
- **Open:** the notebooks still compare Arizona with New Mexico in places; refreshed with the notebook findings (queue). How far off national data alone may be: queue, "Arizona on national data alone".
- **Where:** `config/states/NM.yaml` (removed), `.gitignore`, `scripts/rebuild.sh`, `scripts/build_docs.py`, `scripts/build_rough_states.sh`, `design/build_dashboard_data.py` (national-method coverage), `load.js`, `policy.js`, `research.js`, `results.js`, `pages.js`, `docs/templates/`, `README.md`, `design/README.md`, `src/housing_model/settings.py`, `docs/challenge-requirements/status.yaml` (JUDGE-P4), `tests/test_settings.py`, `tests/test_one_run.py`.


### D-170 · The national method's statewide bands are centred on the forecast (pre-registered band test)
- **Date:** 2026-12-03 · **Decided by:** Jacob, by a rule committed before the test (`config/preregistration.yaml`, BAND-TEST, commit 4e8a5bc)
- **Why:** the national method's statewide bands ran mostly upward (California about 5% below the forecast and 50% above; Texas's top above its record), because the 3-year average under-forecast statewide totals by about 21% in 2013-2020 and the band applied the raw misses around an unadjusted forecast. The simulation already divides the misses by their median; the displayed band did not.
- **Also considered and not taken:** switching the national method to the fading trend. On forecasts made 2013-2020 it misses slightly less across every county (0.397 against 0.412), but the 3-year average wins on the rule written in advance (from 2009: 0.459 against 0.479) and clearly since COVID (0.347 against 0.413), so it stays (D-143). Arizona keeps the fading trend (D-157).
- **Decision:** three ways to draw the band around the same forecast were scored year by year, every state's total, starting years 2018-2024 (1,275 checks): today's band 66.0%, centred 71.8%, today's plus recent forecasts 68.4%, against an 80% target. The centred band was closest, so every state on the national method now has its five-year and yearly statewide bands centred on the forecast (`baseline.for_state`). Arizona, on its own method, keeps raw misses (their median is 0.98, so centring would barely move it). County bands are unchanged.
- **What changed in the numbers:** none of the forecasts or reform results. National-data states' bands: California 83,240 to 131,272 a year around 105,720 (was 100,461 to 158,431); Texas 175,409 to 276,627 (was 211,699 to 333,858), still about 4% above its 2021 record of 265,955. On five-year totals, which did not decide, the centred band held 113 of 153 against 124 of 153. All three bands held under 80% year by year.
- **Disclosure:** a change made after seeing results (F4).
- **Where:** `src/housing_model/baseline.py` (band_test, partial_yearly_forecasts, range_coverage's centred option, for_state), `design/build_dashboard_data.py` (range checks), `notebooks/01_permits_baseline.ipynb` (the band test section and findings), `research.js` (7.1), `tests/test_baseline.py`.

### D-171 · The records requests to Phoenix, Tucson and Queen Creek are closed without the data
- **Date:** 2026-12-05 · **Decided by:** Jacob
- **Why:** the three public records requests for ADU permit histories, sent November 11, 2026 (`planning/plan_v4/notes/2026-11-09_D17_records_requests.md`), got no reply in more than three weeks, and the December 10 freeze leaves no time to use a late reply.
- **Decision:** we stop waiting and do not use these cities' requested records. Nothing already in the project changes: the model's ADU evidence stays Mesa's and Tempe's open data, and every other dataset is unchanged. A reply that arrives later is not added before the freeze.
- **What changed in the numbers:** none. The requested records were never received or used.
- **Effects:** Arizona's data status now says the requests were closed (`config/states/AZ.yaml`); Queen Creek's and Phoenix's ordinance details are to be verified from public sources (`config/reform_events.yaml`). The blind test (Scottsdale) and the ZIP-code test's rules are unaffected: neither relied on these requests.
- **Where:** `config/states/AZ.yaml`, `config/reform_events.yaml`, the records-request note.

---

### D-172 · The Audit tab runs the project's own tests, grouped by category
- **Date:** 2026-12-04 · **Decided by:** Jacob
- **Why:** judges should be able to check the numbers themselves, not take them on trust. The project already has some 400 unit tests and seven repository checks; the Audit tab now shows and runs them.
- **Decision:** the Audit tab opens with the test suite: eight categories (model; consistency; blind test preset; data and provenance; notebooks; site and documents; challenge requirements; repository rules), each with a one-sentence intro, its counts and status, and every test with a one-line name and its description. Buttons run everything, a category or one test. Every test passes or fails (Jacob): a test unittest would skip (a requirement not yet met, or data not downloaded) fails on the tab with its reason, while `scripts/test.sh` keeps treating skips as skips. Seven tests that use the full data download are tagged, and the tab says that `bash scripts/get_data.sh` makes the audit complete. Run all includes the notebook rerun, tagged *Takes a few minutes* (Jacob). In the Model and Blind test preset sections each group lists its *Key formulas* (the logic that shapes results, listed in `config/audit.yaml`) before its *Simple checks* (one simple step on made-up numbers, or refused input), so a skimming reader can tell them apart. The repository checks sit in the categories they guard; the reference-list check is the loosest fit (under data and provenance).
- **How it runs:** the local server (`bash scripts/run.sh`) gains one action: it runs the fixed runner `scripts/audit_tests.py` with a scope it checks against a pattern and the runner checks against the list of tests, one run at a time, only for a request carrying the dashboard's own header and origin (so another website cannot start a run), and streams one result per line. Every test starts as not run (Jacob): the reader runs them and watches each result arrive. The server keeps the session's results in memory (Jacob): they survive a page refresh, a run carries on through one, and starting the server again starts the tab fresh. Every run is also recorded in a small results file, `design/mockups/v5/data/audit_results.js`: each test's latest result, stamped with the commit and time of its run. It carries across visits, the tab summarizes it at the top, and **Download results** saves it as a PDF, written in the page with no outside library. Challenge-requirement tests are named in plain words and show the requirement's own words and source, so no reader needs the requirement codes. Recording it is the only file change a request to the server can make. `design/mockups/v5/data/audit.js` holds the list of tests (written by `python scripts/audit_tests.py --save`, which `scripts/rebuild.sh` runs; a test checks it is current), so the tab lists every test even when opened without the server.
- **What changed in the numbers:** none.
- **Where:** `config/audit.yaml`, `scripts/audit_tests.py`, `scripts/serve_dashboard.py`, `design/mockups/v5/js/audit.js`, `design/mockups/v5/data/audit.js`, `design/mockups/v5/data/audit_results.js`, tests in `tests/test_audit_tests.py` and `tests/test_serve_dashboard.py`.

---

### D-173 · The Simulator dial tests run their JavaScript through mini-racer, not Node
- **Date:** 2026-12-05 · **Decided by:** Jacob
- **Why:** the dial tests (`tests/test_dials.py`) check that the page's own JavaScript (`dials.js`) gives the model's numbers, so they must run that JavaScript. They used Node, which most judges' computers lack, so on the Audit tab they would fail for want of a program. Installing Node through `nodejs-wheel-binaries` was approved and then set aside: about 200 MB, and it bundles npm under the Artistic License 2.0, which our licence rule would have to flag.
- **Decision:** run the same script in V8 (the engine inside Chrome and Node) through the `mini-racer` package, pinned in `requirements.txt` like every package and installed by `scripts/setup.sh`: ISC, with V8 under BSD-3-Clause and its Unicode data under the Unicode License, all permissive; about 20 MB to download. Checked: its output for every state and county was identical to Node's.
- **What changed in the numbers:** none.
- **Where:** `requirements.txt`, `tests/test_dials.py`, `tests/test_dependencies.py`, `docs/DISCLOSURES.md`.

---

### D-174 · Every model setting must rest on a notebook, a published source or a challenge rule; parking is dropped
- **Date:** 2026-12-07 · **Decided by:** Jacob (parking: Jack and Jacob)
- **Why:** HousingCast claims its notebooks are the foundation of the model, but nothing checked it: a setting's source line could name a notebook that never computes it (`new_home_square_feet` named notebook 5, which computed it without saying so, while notebook 11 typed 2,200 by hand), and three settings were used without being derived or tested.
- **Decision:** `scripts/checks/foundation.py` reads each setting's source and why lines and names its foundation: a notebook that computes or tests it and names it; a reference cited with a page, table or section, checked by a person if AI found it; or a challenge requirement. `tests/test_foundation.py` fails for any setting with no foundation, and the Audit tab opens with the section "Is every step of the model founded in our notebooks?", listing every setting and what it rests on. To meet it: notebook 15 tests the 100-loan minimum (section 8); notebooks 4, 5, 9 and 10 name the settings they found; R38 and R50 are cited to their section and table; the value of new small units and the share of ADUs that are new units point to notebook 12, which tests the first one at a time and draws both in its simulation.
- **Parking (Jack, 2026-12-07):** the parking scenario is dropped for the submission and goes on the Next steps page. Its two placeholders and the unsourced paving cost are removed from `config/parameters.yaml` (Jacob: marked unused, they were noise among the model's settings); their last values are kept in `planning/future_work.md`. The pro forma's parking line feeds no result (houses set it to zero; the ADU and 2-6 unit math has no parking term), so small buildings' surface parking is uncounted, a limitation to state.
- **What changed in the numbers:** none.
- **Where:** `config/parameters.yaml`, `scripts/checks/foundation.py`, `tests/test_foundation.py`, `config/audit.yaml`, `planning/future_work.md`, notebooks 4, 5, 9, 10 and 15.

---

### D-175 · The repository is public
- **Date:** 2026-12-07 · **Decided by:** Jacob (plan: D-073)
- **Why:** the rules require a public repository for the submission (GATE-6), and going public a few days before the December 10 freeze leaves time to clear GitHub's security findings, which run free only on public repositories.
- **Before going public:** gitleaks found no leaks in the full history; the history was searched for keys, tokens, data files and personal details (none: the only phone numbers are public city offices; no permit file with owners' names was ever committed); the expert notes were reworded to describe each expert by public role and field, and the office-hours notes now list leads and what we did with them, attributed to no one. Past commits keep their author email: rewriting history would change every commit hash, including 401d503, the blind test's predictions commit.
- **After:** secret scanning and push protection on, no alerts; Dependabot shows no vulnerability or malware alerts; CodeQL's first run, on this pull request, passed for Python and JavaScript with no findings (GATE-4 met; the Code scanning page lists main's alerts, so it fills in after the merge). `main` is protected by a ruleset (pull request and the CI check required, no force pushes or deletion). Merged branches deleted; GitHub now deletes each branch when its pull request merges.
- **What changed in the numbers:** none.
- **Where:** `docs/challenge-requirements/status.yaml` (GATE-3, GATE-4, GATE-6, PROC-6; a test-run reminder to glance at the Security tab).

---

### D-176 · Every number in a notebook's Findings must come from a computation or name its source
- **Date:** 2026-12-08 · **Decided by:** Jacob
- **Why:** the notebooks are the project's foundation, but their Findings are written by hand, so a number can go stale when the analysis is rerun. With every notebook's outputs now saved (PR #54), the text can be checked against what the notebook shows.
- **Decision:** `scripts/checks/findings.py` reads every number in each Findings section and accepts it only if it matches, as written (rounded to the digits shown, within half a percent, or as a percentage of a share), a value in the notebook's own saved outputs, in a notebook the same paragraph names, or in the model's settings, or if the paragraph cites a reference. Years and counts of one to twelve are not checked. `tests/test_findings.py` lists untraced numbers as open work: skipped in `scripts/test.sh`, failed on the Audit tab until each is fixed, computed or sourced. On the first run, 974 of 1,055 Findings numbers traced (910 to their own notebook's outputs); 81 in 18 notebooks did not, and notebook 25 waits for the blind test's counts.
- **What changed in the numbers:** none.
- **Where:** `scripts/checks/findings.py`, `tests/test_findings.py`, `config/audit.yaml`.

---

### D-177 · The Audit tab scores the model's predictions by the pass marks set in advance
- **Date:** 2026-12-08 · **Decided by:** Jacob
- **Why:** the tests checked that the code computes correctly and that the site shows the model's numbers, but not whether the model predicts well. The project's pre-registered tests do that, with rules committed before their data were seen.
- **Decision:** a section "Does the model predict well?" (`tests/test_predictions.py`) holds one test for each pre-registered entry with a pass mark: leaving each precedent out (LOO-PRECEDENT), run on the downloaded data by executing notebook 20 itself and applying its committed rule; the Scottsdale blind test (BLIND-SCOTTSDALE), scored from `config/blind/scottsdale_counts.csv` once Jack's counts are in; A result not in yet fails on the Audit tab, as every open item does. The ZIP-code test (ZIP-TEST) has its rules written but is not built before the freeze (one to two days of work and data risk), so it is not scored: the section's intro names it and it goes on the Next steps page (Jacob). The supply curve, the forecast band test and the Terner comparison are pre-registered too, but choose a method or give a benchmark rather than pass or fail the model, so the section names them and their notebooks instead of scoring them. The section "Consistency" is renamed to its question, "Is every number on the site supported by a notebook or the model?", and the tab opens with the three questions. The section "Blind test preset", which held the arithmetic checks behind the blind test and leaving one precedent out, is folded into Model as two groups, so the only blind-test row a reader sees is the real result (Jacob).
- **First results:** leave one precedent out passes, narrowly (3 of 4 within a factor of two, 3 of 4 inside the range); the blind test waits on the counts.
- **What changed in the numbers:** none.
- **Where:** `tests/test_predictions.py`, `config/audit.yaml`.

---

### D-178 · Next steps is a section on the About tab, and the site's "Coming" placeholders move there
- **Date:** 2026-12-09 · **Decided by:** Jacob
- **Why:** the site showed three features marked "Coming" that will not be built before submission. Listing them once, with what else would come next, is clearer than disabled controls on three pages.
- **Decision:** a "Next steps" section on the About tab lists parking minimums (D-174), the ZIP-code test (D-177), economic scenarios, comparing two projects, the developer's side of the bond comparison (the legislator's side is notebook 29), the house already on the lot (notebook 26), city and county operating costs (notebook 27) and affordability by area median income. The Simulator's Economic scenario buttons, the Pro Forma's "Compare two projects" button and the Results "Compared with bond yields" card are removed. Replaces the 2026-12-02 choice to keep the Economic scenario buttons disabled and marked "coming".
- **What changed in the numbers:** none.
- **Where:** `design/mockups/v5/js/pages.js`, `policy.js`, `project.js`, `results.js`; `planning/priority_queue.md`.

---

### D-179 · The Scottsdale blind test is reported as scored, and shown on Home, the Audit tab and Research
- **Date:** 2026-12-09 · **Decided by:** Jacob
- **Why:** the test's committed queries confirmed Jack's count, and the result falls outside the predicted range. A test that can fail is worth most when its result is shown plainly where readers look.
- **Decision:** `housing_model.blind.score` scores the counts by the committed rule; the site's data carries the score (`design/build_dashboard_data.py`), and Home, the Audit tab's "Does the model predict well?", Research (abstract, Section 6.1, 7.6 with Figure 8c, 8.1, the conclusion) and Research 2 show it from there, with notebook 25's figure. The test (`tests/test_predictions.py`) now checks that the prediction is the committed one, that the result is scored by the committed rule, and that the site shows that score; the verdict is shown on the site rather than as the test's pass or fail (option A). The model is not changed to fit the result. Gap G8 is closed; a second blind test is listed under Next steps.
- **What changed in the numbers:** none in the model.
- **Where:** `src/housing_model/blind.py`, `tests/test_blind.py`, `tests/test_predictions.py`, `config/blind/scottsdale_counts.csv`, `config/preregistration.yaml` (after confirmation, item 5), notebook 25, `design/mockups/v5/js/` (core, pages, audit, research, research2), `scripts/build_docs.py` and the two document templates, `docs/guide/CORE_QUESTION.md`.

---

### D-180 · Research gaps G5, G7 and G18 answered with data in hand; the paper has no open gaps
- **Date:** 2026-12-10 · **Decided by:** Jacob
- **Why:** the paper should answer the questions it raises. Each gap was reframed into a question the downloaded data can answer, with its method pre-registered and committed (PR #77) before any fit ran.
- **Decision:** G5: notebook 21's SUPPLY-CURVE-2 fits (the margin's cost and price parts; lags of one to three years; a curved version), from `supply_curve.fit_poisson_fe_terms`. G7: California's SB 9 against the middle-housing uptake (SB9-UPTAKE). G18: Seattle's and California's reforms against their own trends (PRECEDENT-EVENTS), notebook 30. Notebook 3 sets Mesa's and Tempe's ADUs beside the Census's counts for Section 3. Auckland, Chicago, New York, Portland, Minneapolis, Houston and the logistic supply curve go to Next steps. Every section of the paper is marked done; Appendix D says no gap is open.
- **First results:** the cost part's slope (0.43) cannot be told apart from the price part's (0.48), and the response lasts (lags sum to 0.40); Seattle's ADUs beat their trend from 2020; SB 9 left 2-4 unit homes on their trend, below the model's low middle-housing rate. Whether SB 9 should lower that low value is Jacob's logged decision.
- **What changed in the numbers:** none in the model.
- **Where:** `src/housing_model/supply_curve.py`, `tests/test_supply_curve.py`, notebooks 3, 21 and 30, `design/mockups/v5/js/research.js` and `pages.js`, `notebooks/README.md`.

---

### D-181 · The middle-housing low rate stays at 0.2; SB 9 is reported as a what-if (answers D-180's open question)
- **Date:** 2026-12-10 · **Decided by:** Jacob
- **Why:** SB 9's counts may miss lot splits recorded as houses or ADUs, and its law is narrower than 2-6 units a lot; changing a value to match one source is against hard rule 7.
- **Decision:** `middle_housing_uptake` low stays 0.2. Notebook 30 and Research Section 7.3 report what Arizona's 2-6 unit result would be with SB 9's rise as the low rate (about 8% lower) and, as a bound, at SB 9's rise everywhere.
- **What changed in the numbers:** none in the model.
- **Where:** notebook 30, `design/mockups/v5/js/research.js`.

---

## Proposed (recommended, awaiting Jacob's confirmation)

Numbers in brackets are plan v4's CP1 decision numbers (Part III.7).

| ID | Decision | Recommendation | Source | Blocks next week? |
|---|---|---|---|---|
| P-06 | Oregon HB 2001 middle housing estimate [7] | Second tier | Plan v4 | No |
| P-08 | Show failed model checks [12] | Always shown | Plan v4 | No |
| P-09 | Publication format [16] | LaTeX, sharing the plan's typesetting | Plan v4 | No |
| P-10 | GitHub Pages [18] | Optional extra, disclosed; local run required | Plan v4 | No |
| P-14 | Inventory small Arizona cities' current ADU rules | Yes; start with the League's replies | D16 note | No |
| ~~P-19~~ | ~~Scope of the in-tool AI (D-045 to D-050)~~ | **Settled by D-123:** removed; kept in `planning/future_work.md` | Plan v4 | No |
| P-20 | An additional state-specific scenario | Minimum lot size reform (gentler) or no zoning, only with mentor guidance and a live debate in the target state (SCOPE-7); in addition to the three benchmark scenarios, never instead | 2026-11-13 requirements review | No |
| ~~P-21~~ | ~~Rule: never edit or delete the original starter template's files~~ | **Settled by D-071** (adopted with adjustments) | 2026-11-13 template review | No |
| ~~P-22 to P-25~~ | ~~Soft costs by type; surface parking; uptake and ramp; supply response range~~ | **Settled by D-119** | Notebooks 5 and 6 | No |

## Open (needs a choice or a number)

| ID | Decision | What is needed | Source | Blocks next week? |
|---|---|---|---|---|
| O-01 | Population count for Arizona coverage [9] | Which count defines "above 75,000": state (OEO) estimates, Census 2024 estimates (now in the League file) or ACS; test both | Plan v4 | No |
| ~~O-07~~ | ~~Arizona statute PDFs~~ | **Settled by D-068:** all of `materials/` is git-ignored | Next steps | No |
| O-08 | Fee threshold in records requests | Amount above which cities must send an estimate (drafts use $50) | Records request drafts | No |
| ~~O-09~~ | ~~Small-house ratio for ADUs~~ | **Settled by D-137:** 1.10 central (0.95 to 1.32), `adu_cost_ratio` | Notebook 7 | No |
| ~~O-10~~ | ~~Arizona's 3-4 unit small-building ratio~~ | **Settled by D-131** | Notebook 7 | No |
| ~~O-11~~ | ~~ADU size~~ | **Settled by D-137:** 600 sq ft (600 to 875), `adu_size_square_feet` | Notebook 7 | No |
| O-12 | Bedrooms an ADU and a 2-6 home unit rent like | ADU: 1-bedroom or studio; 2-6 homes: 2- or 3-bedroom | Notebook 8 | Yes (ADU and middle housing) |
| O-13 | Missing or unreliable county rents | The state's renter-weighted ratio × the county's median rent, or the median rent unadjusted | Notebook 8 | Yes (New Mexico) |
| O-14 | Cap rate and operating costs for rent-based values | Assumption dials (D-125); defaults and ranges To source: published surveys, `planning/expert_questions.md` 1-2, or measured from Maricopa's sales of 2-4 unit buildings | Claims ledger | Yes (ADU and middle housing) |
| ~~O-15~~ | ~~D-119's single-family soft costs and margin~~ | **Settled by D-128** | Notebook 5 | No |
| O-16 | Utilities in gross rent | Convert ACS gross rent to what owners collect (contract over gross: Arizona about 0.875), or count utilities as an operating cost; not both | Notebook 8 | Yes (ADU and middle housing values) |
| ~~O-17~~ | ~~Property taxes added back~~ | **Settled by D-129** | Notebook 10 | No |
| ~~O-18~~ | ~~Parking analysis (the challenge's scenario 4)~~ | **Dropped for the submission (D-174, 2026-12-07)**; kept as future work in `planning/future_work.md` | Notebooks 5 and 12 | Yes (a fourth reform) |

## Already settled by entries above

Plan v4 decisions [1] core scenarios → D-016; [2] outcome → D-017; [3] project structure → D-003; [4] state roles → D-018; [5] and [6] weighting and leave-one-state-out → D-019; [8] population floor → D-020; [10], [14], [20], [24] pre-registered numbers → D-025; [15] visual direction → D-024; [21] Arizona early adopters → D-026; [11] testing and audit in the dashboard → D-005; [13] adding new data → D-006; [17] owners → D-015; [19] California's role → D-004; [22] target-adaptive weighting → D-008; [23] duplicate data → D-007.
