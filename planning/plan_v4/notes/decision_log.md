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

## Open (needs a choice or a number)

| ID | Decision | What is needed | Source | Blocks next week? |
|---|---|---|---|---|
| O-01 | Population count for Arizona coverage [9] | Which count defines "above 75,000": state (OEO) estimates, Census 2024 estimates (now in the League file) or ACS; test both | Plan v4 | No |
| O-07 | Arizona statute PDFs | Keep tracked in git or add to `.gitignore` | Next steps | No |
| O-08 | Fee threshold in records requests | Amount above which cities must send an estimate (drafts use $50) | Records request drafts | No |

## Already settled by entries above

Plan v4 decisions [1] core scenarios → D-016; [2] outcome → D-017; [3] project structure → D-003; [4] state roles → D-018; [5] and [6] weighting and leave-one-state-out → D-019; [8] population floor → D-020; [10], [14], [20], [24] pre-registered numbers → D-025; [15] visual direction → D-024; [21] Arizona early adopters → D-026; [11] testing and audit in the dashboard → D-005; [13] adding new data → D-006; [17] owners → D-015; [19] California's role → D-004; [22] target-adaptive weighting → D-008; [23] duplicate data → D-007.
