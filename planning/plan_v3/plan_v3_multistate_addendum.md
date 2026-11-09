# HousingCast plan v3 addendum: multi-state data, proxy states, testing, auditing and new data

**Date:** November 8, 2026 (Parts G and H added November 9) · **Updates:** `planning/plan_v3/plan_v3.tex` (working plan of November 5) · **Status:** draft for team review before CP1 (November 12)

This addendum does four things:

1. It records what this repository actually holds now that the files from the previous repository have been brought in, and lists the corrections plan v3 needs (Part A). Plan v3 itself is left unchanged until the team agrees the revision.
2. It plans how to use the new multi-state data: California stays the deepest source of evidence, but we stop treating it as *the* proxy for Arizona. We train on several states, test on states we held out, and match each policy to the states whose reforms actually tell us something about it (Parts B-F).
3. It adds a testing and auditing pipeline whose results are shown inside the tool, on a "Check our work" screen (Part G).
4. It sets out how new data from any state can be added over time without letting irrelevant or unverified data distort the model (Part H).

Everything marked **verify** comes from background knowledge, not from a file in this repository. It gets checked against the statute or official source before it goes into the model or any document.

---

## Part A. What the repository holds now

### A.1 Inventory (checked 2026-11-08)

| Location | Contents | Notes |
|---|---|---|
| `data copy/raw/census_bps/` | Census Building Permits Survey, annual place files, 2010-2025: 16 West-region and 16 Midwest-region files | Each regional file covers **every state in its region**, not only AZ/CA/OR/MN (details below). SHA-256 checksums match `download_log.tsv` for all 39 logged files. |
| `data copy/raw/census_acs/` | ACS 5-year 2020-2024: six tables (B01003, B19013, B25003, B25024, B25064, B25077) + joined CSV | 3,441 geographies: CA 1,618 places, MN 915, AZ 467, OR 426, AZ counties 15. One vintage only. |
| `data copy/raw/download_log.tsv` | URL, timestamp and SHA-256 for every automatic download | Paths in the log say `data/raw/...`, the script's default location. |
| `ca_hcd_apr/` | California HCD Annual Progress Reports | **Missing.** Plan v3 lists it as "Have"; it was not carried over. |
| `scripts/get_data.sh` | Download script | **Restored** (Nov 8). Reproduces all 40 files in `data copy/raw` byte for byte. Writes to `data/raw/` by default; `DATA_DIR` overrides. |
| `materials/` | AZ statutes (7), CA research (7), Portland and Minneapolis reports (3), challenge rules (2), webinar summaries (2), team notes | See `materials/TO_DOWNLOAD.md` for status. Third-party PDFs and notes naming people are git-ignored. |
| `planning/` | plan_v1, plan_v2, plan_v3 (`.tex` + `.pdf`) | Unchanged. Proposed corrections to plan v3 are in A.3. |

**State coverage in the permit files** (place-level units permitted, 2024):

| West region | Places | Units | | Midwest region | Places | Units |
|---|---:|---:|---|---|---:|---:|
| AZ | 104 | 59,616 | | MN | 952 | 20,913 |
| CA | 520 | 101,545 | | WI | 1,143 | 23,826 |
| OR | 137 | 14,621 | | IL, IN, IA, KS, MI | | |
| WA | 300 | 37,778 | | MO, NE, ND, OH, SD | | |
| UT | 196 | 23,902 | | | | |
| CO | 268 | 32,185 | | | | |
| NV | 31 | 19,994 | | | | |
| ID | 192 | 17,630 | | | | |
| NM, MT, HI, AK, WY | | | | | | |

This is the main change behind this addendum: **we already hold 16 years of permit history for 25 states.** Only the ACS conditions data (prices, rents, housing stock) is limited to four states, and adding more states to it is a filter change in the download script.

### A.2 What the data shows before any modelling

These are quick descriptive checks, made to decide which states to use. They are not findings for the tool.

**1. California is the richest ADU evidence, but its permit market moves least like Arizona's.** Here is how closely each state's year-to-year change in total permits tracked Arizona's from 2011 to 2025, and how much permitting grew from 2015 to 2025:

| State | Correlation with AZ | Permits 2025 vs 2015 |
|---|---:|---:|
| **AZ** | — | **1.78×** |
| ID | 0.83 | 1.80× |
| NV | 0.75 | 1.35× |
| MN | 0.75 | 1.07× |
| CO | 0.71 | 1.06× |
| UT | 0.63 | 1.46× |
| WA | 0.60 | 0.86× |
| MT | 0.54 | 1.09× |
| OR | 0.51 | 0.85× |
| **CA** | **0.49** | **1.06×** |
| NM | 0.25 | 1.68× |

**2. Arizona's places look more like Oregon and Minnesota than like the typical California place.** Medians across places with 10,000+ residents (ACS 2020-2024):

| State | Places | Median home value | Median rent | Median income | Single-family detached share | Owner share |
|---|---:|---:|---:|---:|---:|---:|
| AZ | 68 | $377,500 | $1,431 | $73,772 | 0.71 | 0.76 |
| CA | 498 | $704,400 | $2,031 | $97,855 | 0.65 | 0.61 |
| OR | 69 | $444,800 | $1,460 | $81,320 | 0.64 | 0.62 |
| MN | 102 | $331,000 | $1,384 | $89,104 | 0.60 | 0.71 |

Arizona's middle 80% of home values runs from $205,400 to $607,900. Only 190 of 498 California places (38%) fall inside that range, against 58 of 69 in Oregon (84%) and 91 of 102 in Minnesota (89%). The California places that match Arizona are a subset (inland and Central Valley), which is what plan v3's "inland weighting" was trying to reach.

**3. Census permit counts by building type cannot see ADUs or most middle housing.** Portland reports *more than 1,400 ADU and middle housing units* permitted from August 2021 to June 2024 (Middle Housing Progress Report, p. 5). In the Census file, Portland's 2-4 unit permits *fell* after the reform (228 in 2019, then 97, 49, 70 and 65 in 2021-2024). Minneapolis is similar: Pew estimates only about 1% of units permitted in 2017-2022 were in 2-4 unit buildings, and 87% in buildings with 20+ units (Pew 2024). The consequences:
   - Across states, the outcome must be **total units permitted**. Plan v3 already chose this to count net additions. It is now also the only outcome measured the same way in every state.
   - Counts by housing type come only from state or city reports: CA HCD APR, Portland monitoring reports, city portals. They serve as checks on the mechanism, not as cross-state training labels.

**4. Arizona's covered-city list in plan v3 left out Tempe.** Tempe (188,065 residents, ACS 2020-2024) is above 75,000 and appears in the permit files. With Tempe the table has the 16 cities the text promises. Also, in the ACS 5-year figures Queen Creek (71,867) is **below** 75,000, while state estimates put it above. That confirms plan v3's caveat that which population count applies changes who is covered.

### A.3 Proposed corrections to plan v3 (not yet applied)

Plan v3 (`plan_v3.tex` and `.pdf`) is unchanged. These corrections go into the next revision once the team agrees it.

| Section | Currently says | Should say |
|---|---|---|
| Arizona context → Cities above 75,000 | 15 cities listed under "Sixteen" | Add Tempe (188,065 in ACS 2020-2024; use the Office of Economic Opportunity figure for consistency) |
| Arizona context → caveats | Queen Creek above 75,000 in current estimates | Note that ACS 2020-2024 puts it below (71,867) |
| Data plan → What we already have | BPS covers AZ/CA/OR and MN; HCD APR "Have"; provenance documented | BPS covers all West and Midwest states; HCD APR not yet downloaded; `DATA_PROVENANCE.md` is still the template |
| Datasets table → HCD APR row | Have | Download (not yet in repository) |
| Preliminary research; working practices; concerns | "the planning repository" | "the `planning/` folder of this repository" |
| Validation, tiers, data plan | California as the single training state | Parts B-F of this addendum |

Plans v1 and v2 are left as historical records.

---

## Part B. Strategy: from one proxy to a portfolio of states

### B.1 Why change

- **Bias (team concern, October 27 notes).** If every effect is learned from California, any model of "what drives the response" learns California's market: high prices, small lots, a low owner share. Data point 1 above shows California's permit market is the *least* Arizona-like of the large Western states.
- **Judging.** Replicability and scalability are 25% of the score, and the datasets webinar asked for evidence that the method works in more than one jurisdiction. Training in some states and predicting others it never saw is the strongest evidence of that we can produce.
- **Cost.** The permit history is already downloaded for 25 states. The only new data needed for the Core is wider ACS coverage and an earlier ACS vintage, both from the same keyless source.

### B.2 Roles: every state gets one per policy

| Role | Meaning | Used in |
|---|---|---|
| **Training** | Adopted a comparable reform early enough to show 3+ years of results | Steps 1-2 (measure the response; learn what drives it) |
| **Control** | Did not adopt the reform during the window, and its market tracks Arizona's | Comparison series in event studies and synthetic control; checks that pre-reform trends match |
| **Forward test** | Adopted recently (2024-2025). Too new to train on, but we can record predictions now | Second-state application (plan v3 already names Washington) |
| **Target** | Arizona | Step 3 (transfer) and Step 4 (HB 2720 test) |

A state can play different roles for different policies. For example, Oregon is training data for middle housing and ADUs but a not-yet-treated control for some California event windows.

### B.3 Candidate states

| State | Why it matters | Data in repo | Reforms (all **verify**) | Proposed role |
|---|---|---|---|---|
| **California** | Deepest ADU evidence; two statewide reform waves; HCD APR counts ADUs directly | BPS, ACS | ADU laws effective 2017 and 2020; SB 9 (2022); AB 2097 parking near transit (2023) | ADU training (primary); parking training; middle housing (weak; see S3) |
| **Oregon** | Statewide laws whose coverage depends on **city population**, the same design as Arizona's 75,000 threshold | BPS, ACS | SB 1051 ADUs in cities over 2,500 (effective 2018); HB 2001 middle housing (duplexes in cities of 10k-25k by 2021; full middle housing in cities over 25k and the Portland metro by 2022); parking reform rules (2022-23) | Middle housing training (primary); ADU training; parking training |
| **Minnesota** | Minneapolis: parking minimums removed (2015 near transit; citywide 2021); triplexes allowed (2020); rest of state largely unreformed | BPS, ACS | Minneapolis 2040 (2020) | Parking training (city-level); control (rest of MN); middle housing (low response) |
| **Utah** | Fast-growing intermountain state; high owner share and single-family share like Arizona; in the challenge's official data source list | BPS only | HB 82 (2021): internal ADUs allowed statewide | ADU training (secondary); control for others |
| **Washington** | Recent statewide ADU and middle housing laws | BPS only | HB 1337 and HB 1110 (2023; compliance about mid-2025) | Forward test |
| **Colorado** | Recent statewide ADU and parking laws; trend tracks AZ (0.71) | BPS only | HB24-1152 (ADUs) and HB24-1304 (parking near transit), compliance 2025 | Forward test; control before 2025 |
| **Nevada** | Las Vegas is the closest Sunbelt market to Phoenix; trend tracks AZ (0.75) | BPS only | No comparable statewide reform found yet | Control (primary) |
| **Idaho** | Closest permit trend to AZ (0.83); similar growth | BPS only | None identified yet | Control |
| **Montana** | Small state with 2023 statewide reforms | BPS only | SB 528 (ADUs), SB 323 (duplexes), 2023 | Forward test (stretch) |
| New Mexico | Weak trend match (0.25) | BPS only | — | Excluded unless needed |

The guiding rule is to **use states for what they show, not for how much data they have.** California carries the most weight for ADUs because it has the most ADU outcomes. That weight is earned estimate by estimate, it is never assumed, and every result is also reported without California (H5 in plan v3).

---

## Part C. Policy by policy: which states, which design

Each benchmark scenario looks different depending on which states we learn it from. This part sets out the view each state gives us and how that feeds the master equation.

### C.1 ADU extension (Core)

| View | Source | Design | What it tells us |
|---|---|---|---|
| Statewide legalization, high-cost market | CA 2017 and 2020 waves; HCD APR ADU counts; BPS totals | Event study across CA jurisdictions, using differences in how strongly each was affected (plan v3, Step 1) | The response function f(X) and the ramp-up r(t) |
| Coverage set by a population threshold | OR SB 1051 (cities over 2,500) | Compare covered and uncovered OR cities before and after; BPS total units | **The same design as AZ's 75,000 threshold**, tested before we use it in Step 4 |
| Intermountain market | UT HB 82 | Event study, with NV and ID as controls | Whether f(X) carries over to a market like Arizona's |
| Out-of-sample checks | WA HB 1337, CO HB24-1152 | Record predictions now; compare as 2025-26 permits arrive | Second-state application (plan v3, Second tier) |
| Final test | AZ HB 2720 | Covered vs uncovered places, before and after (plan v3, Step 4) | H3 |

**Measurement caution:** Oregon and Utah have no statewide ADU counts in the repository, so their outcome is total units permitted. Total units understate the ADU effect wherever ADUs are not reported to Census, so in those states we test whether total permits rose, not how many ADUs were added. Being explicit about this is part of the transparency score.

### C.2 Middle housing (Third tier in v3; candidate for Second)

| View | Source | Design | What it tells us |
|---|---|---|---|
| Statewide law with population tiers | **OR HB 2001**: duplexes in cities of 10k-25k, full middle housing in cities over 25k | Compare cities by tier, before and after 2021/2022; BPS total units | The closest analog to **AZ HB 2721** (cities over 75k) in any state we hold |
| Detail inside one city | Portland reports: more than 1,400 units Aug 2021 - Jun 2024; 3.88 units per demolition by 2024; most units sold for sale | Synthetic control on Portland using other OR and WA cities; city figures as a check on the mechanism | Ramp-up shape; product mix; the demolition-displacement input (plan v3, input 9) |
| Low-response case | Minneapolis triplex legalization (~1% of units in 2-4 unit buildings); CA SB 9 (low uptake, report S3) | Descriptive | A plausible lower bound; wide ranges are justified |

**Recommendation:** promote the Oregon HB 2001 comparison to the Second tier. It needs no new data beyond the ACS expansion already planned for Core, and it gives the middle housing scenario an estimated response instead of an assumed one.

### C.3 Parking reduction (Core, using published elasticities; estimated response in Second)

| View | Source | Design | What it tells us |
|---|---|---|---|
| A city that removed minimums | Minneapolis 2015 (near transit) and 2021 (citywide) | Synthetic control on Minneapolis using MN and other Midwest cities from the `mw` files | How much permitting responds when the mandate binds; Pew credits much of the growth to large buildings |
| Statewide, near transit only | CA AB 2097 (2023) | Areas inside and outside the half-mile, within cities (plan v3, Second tier; needs transit stop data) | Response by distance to transit |
| Statewide rules in metro areas | OR parking reform rules (2022-23, **verify**) | Event study in affected metro cities | A second statewide estimate |
| Approval process and parking together | San Diego ADU Bonus (S5) | Descriptive | Interaction with ADUs |

The parking response in all three is concentrated in **5+ unit buildings**. That supports plan v3's choice of baseline permits as exposure and argues for weighting that exposure by each place's share of 5+ unit permits, which the BPS files already break out.

### C.4 Development fee cut (Core, using published elasticities)

No state cut fees statewide, so the elasticity approach in plan v3 stays. The new materials add two checks:

- **Portland's ADU fee waiver.** The Portland report marks July 2018, when ADU fee (SDC) waivers expired for accessory short-term rentals. It is a small natural experiment in how ADUs respond to fees, and a check on ε<sub>s</sub> for small projects. (Third tier.)
- **Fee levels.** The CA fee study (S4) gives fee levels for seven cities, to set the $50,000 benchmark in context. Arizona city impact-fee schedules (under A.R.S. 9-463.05) still need to be collected, as plan v3 planned.

### C.5 Transit-oriented density (Future work in v3; unchanged)

The Minneapolis corridor and transit districts, CA AB 2097 and CO HB24-1304 are the evidence, should the team ever take it on. No change in tier.

---

## Part D. Training and testing across states

### D.1 Validation matrix

This replaces the "Validation" list in plan v3, Part 2. Tiers follow plan v3.

| Test | Train on | Test on | Answers | Tier |
|---|---|---|---|---|
| Held-out jurisdictions | All training jurisdictions minus a group | The held-out group, with cross-fitting grouped by jurisdiction | H1 | Core |
| **Leave one state out** | All training states but one | The held-out state | H2 | **Core** (was Second) |
| Without California | Every state except CA | AZ predictions compared with the full model | H5 | **Core** (was Second) |
| Pre-reform trends and placebo dates | — | Each training event | Validity | Core |
| Threshold check | OR SB 1051 / HB 2001 | OR covered vs uncovered cities | Whether the AZ Step 4 design works before we rely on it | Second |
| Forward test | Everything up to 2024 | WA, CO (and MT) 2025-26 permits | Second-state application | Second |
| Arizona test | Everything | AZ cities covered by HB 2720 | H3 | Second |

Leave-one-state-out and without-California move into the Core because, once the multi-state panel exists, each is a loop over states rather than new work. They answer the bias question directly.

### D.2 Stacked event study

Reform dates differ by state (CA 2017 and 2020, OR 2018 and 2021-22, UT 2021, Minneapolis 2020-21). Pooling them in one ordinary two-way fixed-effects regression gives biased estimates when timing differs. Instead:

- Build one **reform-event table**: state, jurisdiction or "statewide", policy, effective date, coverage rule, source.
- For each event, take treated jurisdictions over a window (for example, 4 years before to 4 after) plus **clean controls**: never-treated or not-yet-treated jurisdictions, drawn first from states whose trends track the treated state.
- Stack the events, with event-specific jurisdiction and year fixed effects, and estimate the year-by-year effects. They give r(t) and the jurisdiction responses used in Step 2.

This is standard, explainable in two sentences, and works the same way for every state, which is the scalability argument.

### D.3 Rules for weighting states

- **Equal weight per state by default** in the Step 2 loss, so California's 520 places do not drown out Oregon's 137 or Utah's 196. Report results under jurisdiction weighting as a sensitivity.
- **Weighting by similarity to Arizona** (plan v3, Step 3) applies across all states, not only within California.
- **An "is this Arizona?" check:** train a simple classifier to tell Arizona places from training places using the ACS conditions. Places it can separate easily are outside Arizona's common support; they are dropped or flagged, and the classifier's accuracy is reported. This turns "bias handling" into a number we can show.
- **State in every report.** The tool's "why this city" view shows which states the nearest comparable places came from.

---

## Part E. Data integration: tasks

### E.1 Common structure

One jurisdiction-year table, built from the BPS files and joined to ACS:

| Field | Source | Notes |
|---|---|---|
| `state`, `place_fips`, `geo_id`, `name`, `geo_type` | BPS state and place codes → ACS `GEO_ID` (`1600000US` + state + place) | AZ county unincorporated rows map to ACS counties (`0500000US04xxx`) |
| `year` | BPS file | 2010-2025 |
| `units_total`, `units_1`, `units_2`, `units_34`, `units_5p` | BPS | Plus building counts and values |
| `months_reported`, `imputed` | BPS "Number of Months Rep" | 0 = fully imputed by Census (about 240 West places in 2024); flag, and test results without imputed rows |
| ACS conditions (`pop`, `med_value`, `med_rent`, `med_income`, `owner_share`, `sfd_share`, `sf_homes`) with margins of error | ACS 5-year | Pre-reform vintage per event (E.2) |
| `reform_<policy>_covered`, `reform_<policy>_years_since` | Reform-event table | One pair per policy |
| `adu_units` | HCD APR (CA); city reports (Portland) | Missing elsewhere by design |

Local rules (thresholds, zones, coverage dates) live in a separate table. Converting state-specific values into these common fields is the "normalization layer" recommended in the datasets webinar, and keeps "another state needs new inputs, not new code" true.

### E.2 Tasks in order

| # | Task | Depends on | Due | Tier |
|---|---|---|---|---|
| 1 | ~~Restore `scripts/get_data.sh`~~ **Done Nov 8**: output matches every existing file byte for byte | — | Nov 10 | Core |
| 2 | Expand the ACS pull from AZ/CA/MN/OR to **+ NV, UT, ID, CO, WA** (places and counties). Already supported: `ACS_PLACE_STATES="AZ CA MN OR NV UT ID CO WA" scripts/get_data.sh` | 1 | Nov 11 | Core |
| 3 | Add **earlier ACS vintages**: 2015-2019 (before the CA 2020 and OR 2021-22 reforms) and 2012-2016 (before CA 2017 and OR 2018). The current 2020-2024 file is post-reform for every training event, and post-reform conditions would bias Step 2 | 1 | Nov 12 | Core |
| 4 | Script the **HCD APR** download into `data/raw/ca_hcd_apr/` (direct links need no key) | 1 | Nov 12 | Core |
| 5 | Parse BPS into the jurisdiction-year table; run ingest checks (row counts, published state totals, no negatives); flag imputed rows | 1 | Nov 13 | Core |
| 6 | Build the **reform-event table** (`config/reform_events.yaml`) with a statute citation for every row; confirm each **verify** date in Part B | — | Nov 12 (CP1) | Core |
| 7 | Map places to stable IDs across 2010-2025 (renames, incorporations such as San Tan Valley CDP vs town) | 5 | Nov 14 | Core |
| 8 | Stacked event study for ADUs: CA primary, OR and UT secondary; leave-one-state-out and without-CA loops | 2-7 | Nov 20 | Core |
| 9 | "Is this Arizona?" check and similarity weights across states | 2, 3 | Nov 22 | Core |
| 10 | Fill `docs/DATA_PROVENANCE.md` for BPS, ACS (each vintage) and HCD APR | 1-4 | Nov 22 | Core |
| 11 | OR HB 2001 comparison by population tier (middle housing) | 8 | Dec 1 | Second |
| 12 | Minneapolis synthetic control (parking); Portland synthetic control (middle housing) | 5 | Dec 2 | Second |
| 13 | Record WA and CO predictions, with date and git commit | 8 | Dec 2 | Second |
| 14 | Utah Housing Unit Inventory (keyless feature service in the official source list) as a check on UT unit counts | 5 | — | Third |
| 15 | Portland ADU fee waiver check on the fee elasticity | 12 | — | Third |

### E.3 Ingest checks for multi-state data

- State totals from the place files are **below** the published state totals, because the place files exclude unincorporated areas and non-reporting places outside AZ. Compare like with like, and record the share of each state's permits that the place files cover.
- Hawaii has only 4 rows (its counties). It cannot support a jurisdiction-level design; leave it out.
- Midwest files have many very small townships. Drop places under a population floor (for example, 2,500), the same floor in every state, decided before any results are seen.

---

## Part F. Changes to tiers, schedule and open decisions

### F.1 Tier changes

| Item | v3 tier | Proposed | Why |
|---|---|---|---|
| Multi-state permit panel (BPS) | (CA only, implicit) | **Core** | Data in hand |
| ACS for NV, UT, ID, CO, WA + pre-reform vintages | — | **Core** | Needed for multi-state Step 2 and to measure conditions before reforms |
| Leave one state out; without California | Second | **Core** | Cheap once the panel exists; answers the bias concern |
| OR and UT as ADU training states | — | **Core** (secondary to CA) | Brings in Arizona-like markets |
| OR threshold check | — | Second | Tests the Step 4 design |
| OR HB 2001 middle housing estimate | Third (middle housing) | Second | Gives middle housing an estimated response |
| Minneapolis / Portland synthetic control | Second | Second | Unchanged; better controls now available |
| WA forward test | Second | Second, **+ CO** | Same work |
| Other states as a product | Future | Future, with a working demo: the tool's state field already carries 7+ states | Demo strengthens the scalability argument |
| Test and audit pipeline (G1-G5) | Tests and checks scattered across Core | **Core** | Eligibility gate; one report instead of scattered checks |
| "Check our work" screen, four panels (G6) | — | **Core** | Puts Transparency and Soundness in front of the user |
| Pre-registered tests and forward-prediction panels (G7) | — | Second | Depends on H3 and the WA/CO predictions |
| Reproduce-it panel, audit bundle, change record (G8) | — | Third | Useful but not needed for the score |
| Data contract, gate tolerances, model versioning (N1-N3) | — | **Core** | The normalization layer written down; protects the tests |
| Contribution folder, champion/challenger gate, local values panel (N4-N6) | — | Second | Lets new evidence in safely |
| Run-it-for-your-state demo (N7) | — | Third | Strongest scalability evidence |
| Hosted upload portal with automatic retraining | — | Future | Hosted service; outside the challenge rules |

### F.2 Effect on the schedule

The added Core work is tasks 1-3, 5-7 and 9, which comes to about two working days. Tasks 1, 4 and 10 were already in plan v3's week 1. To protect CP2 (November 26):

- Tasks 1-6 are done by **CP1, November 12**. If the ACS expansion (task 2) is not done by then, Core continues with AZ/CA/OR/MN conditions only, and NV/UT/ID enter as permit-only controls.
- If the stacked event study (task 8) is not stable by **November 20**, Core falls back to plan v3's California-only Step 1, and leave-one-state-out drops back to Second. The worst case is still the complete v3 Core.

### F.3 New risks

| Risk | Likely | Impact | Early warning | Mitigation |
|---|---|---|---|---|
| A reform date or coverage rule is wrong (several are **verify**) | Medium | High | Statute check at CP1 | Every event row cites a statute; nothing unverified is used |
| Total-permit outcome too noisy to detect ADU effects outside CA | High | Medium | Wide or flat OR/UT event studies | Report as a finding; CA (with ADU counts) stays primary; OR/UT enter Step 2 with lower weight |
| Place IDs change across years | Medium | Medium | Join rate under 98% | Crosswalk table; manual fixes logged |
| Too many states make the story harder to explain | Medium | High | Fails the two-sentence test | One sentence: "We learn from the states that already tried each reform, and we check that it works on states the model never saw." |
| Third-party PDFs in `materials/` published with the public repo | Low (now git-ignored) | Medium | `git status` shows a materials PDF | `.gitignore` excludes third-party PDFs and notes naming people; cite links in `materials/TO_DOWNLOAD.md` |

### F.4 Open decisions (add to plan v3's list)

1. Approve the role of each state in Part B.3, especially **Nevada and Idaho as primary controls** and **Oregon as the second training state**.
2. Weighting in Step 2: **equal per state** (recommended) or per jurisdiction.
3. Promote leave-one-state-out and without-California to Core (recommended).
4. Promote OR HB 2001 middle housing to Second (recommended).
5. Population floor for jurisdictions (recommended: 2,500 in every state).
6. ~~Whether `materials/` stays in the public repository~~ **Decided Nov 8:** third-party PDFs and notes naming people are git-ignored.
7. Which population count defines Arizona coverage (ACS puts Queen Creek below 75,000; state estimates put it above). This was already open in v3 and now has a concrete case.
8. Build testing and auditing into the tool as a "Check our work" screen (Part G), with the pipeline in the Core (recommended).
9. Commit to showing failed model checks in the tool rather than leaving them out (recommended; Part G.2).
10. Adopt "legislators change assumptions; evidence changes the model" (Part H.2): open inputs, gated evidence, versioned releases, and no automatic retraining (recommended).
11. Gate tolerances: how much leave-one-state-out error may rise (recommended: not at all) and how far Arizona's headline may move before a person reviews it.

### F.5 Two-sentence test for the new pieces

| Piece | In two sentences |
|---|---|
| Multi-state training | We learn how much each reform raised permitting from every state that has already tried it, not only California. Each state counts equally, so no single state's market dominates. |
| Leave one state out | We hide one state, train on the rest, and check how well we predict the hidden state. If we can predict states we never saw, Arizona is a fair next step. |
| Control states | Nevada and Idaho did not adopt these reforms and their permits move like Arizona's. They show what would have happened without a reform. |
| "Is this Arizona?" check | A simple model tries to tell Arizona's cities from the cities we learned from. Where it easily can, we widen the range or flag the result. |
| Check our work | Every time we build the tool, it re-runs all its tests and checks and shows the results on one screen. If a check fails, you see that too. |
| Pre-registration | We wrote down what would count as passing before we ran any test, and the date is recorded in our code history. So we could not move the goalposts after seeing the results. |
| Adding new data | Anyone can change the local numbers the tool uses, such as fees or which cities a law covers, and see the result right away. New evidence changes the model only if it passes our checks and helps predict places the model has not seen, and every change is a dated, numbered version. |

---

## Part G. Testing and auditing, in the pipeline and in the tool

### G.1 The idea

Plan v3 already has the pieces of an audit: logic tests, ingest checks, pre-trend and placebo tests, held-out validation, the HB 2720 test, a figures register and Observed/Estimated/Assumed badges. They are scattered across the plan and live only in the repository, where a legislator will never see them.

This part turns them into **one audit pipeline whose output ships inside the tool.** Every build runs the tests and checks and writes a single audit report. The tool reads that report the same way it reads the results file, so what a user sees and what was checked always come from the same build. Testing then stops being something done before we ship and becomes a feature people can look at: **"Check our work."**

Why it is worth it:

| Criterion | Weight | What an in-tool audit adds |
|---|---:|---|
| Transparency and Explainability | 30% | Every number links to its source, its checks and their results |
| Replicability and Scalability | 25% | Checksums, commit hash and one command to reproduce; per-state validation shows the method travels |
| Methodological Soundness | 15% | Validation results and pre-registered tests visible, including any that failed |
| Eligibility gate | pass/fail | "Automated tests cover the core logic" is met by the same pipeline |

It also answers the bias question from Part B in the tool itself: the scorecard shows how well the model predicts each state it never saw, and how the results change without California.

**In the finalist demo.** One scene of plan v3's 15-minute demo story closes on this screen: "We wrote down what would count as passing on November 12, before any test ran. Here is the result, and here is how well the method predicted Oregon when it had never seen Oregon." Few teams will be able to show evidence like that live, and it is the natural answer to the judges' most likely question ("why should we trust this?").

### G.2 Three layers

| Layer | What it checks | When it runs | Where the result goes |
|---|---|---|---|
| **1. Code tests** | Limiting cases from plan v3 (zero exposure gives zero; percentiles ordered; same seed gives same result); unit tests per module; known-answer tests on a small committed sample in `data/sample/` | Every pull request (CI) and every build | CI status; summary in the audit report |
| **2. Data audit** | Checksums against `download_log.tsv`; ingest checks (row counts, state totals, no negatives, imputed-row share, join rate); the vintage of every dataset used | Every build | Audit report → "Data" tab |
| **3. Model audit** | Pre-trends and placebo dates for each event; held-out jurisdiction error against the linear and no-covariate benchmarks (H1); leave one state out (H2); without California (H5); the HB 2720 test (H3); common-support check; Monte Carlo error | Every full build (precompute) | Audit report → "Validation" tab |

One rule holds all three together: **a check that fails is reported, not hidden.** A code or data failure stops the build. A model check that fails, such as a state we predict badly, is a finding: the build continues and the tool shows it.

### G.3 What the user sees: a "Check our work" screen

One click from every result, never in the way of the main flow:

| Panel | Shows | Plain-language headline (example) | Tier |
|---|---|---|---|
| **Status** | Tests passed/total, build date, commit hash, results-file checksum | "All 214 checks passed on Dec 10. This is version a1b2c3d." | Core |
| **Where this number comes from** | For the headline and each jurisdiction: the master-equation terms, each input's source, vintage, badge and figures-register entry | "Exposure: 9,800 homes (Census ACS 2020-24, observed)" | Core |
| **Data** | Each dataset: source, download date, checksum verified, coverage, known gaps | "Census permits: 32 files, all checksums match" | Core |
| **Validation scorecard** | Held-out error vs simple benchmarks; leave-one-state-out error by state; result without California; pre-trend tests | "Trained without Oregon, the model predicted Oregon's response within X%" | Core (H1, H2, H5); Second (H3) |
| **Pre-registered tests** | H1-H5 with the threshold, the commit date the threshold was fixed, and the result | "Threshold fixed Nov 12, before any test ran. Result: passed." | Second |
| **Forward predictions** | WA and CO predictions with the commit and date they were recorded; actual permits as they arrive | "Predicted Dec 2, 2026. Outcomes expected 2027." | Second |
| **Reproduce it** | The three commands, the expected results checksum, and a downloadable audit bundle (report + inputs list) | "Run these three commands; you should get checksum e4f5…" | Third |

Design rules, carried over from plan v3's tool principles:
- Headlines in plain language; numbers and tables behind "show detail".
- No green checkmark without saying what was checked.
- The Status panel always carries one standing sentence: "These checks show the code does what it says and how the method performed in places where we know the outcome. They cannot show that Arizona's future will match." Passing checks are never presented as proof that the forecast is right.
- Failed or untested items are shown in the same place as passed ones, with "what this means" text. For example, if Arizona permit records do not arrive, H3 reads "Not yet testable: Arizona city records not received."

### G.4 How it is built

```
scripts/get_data.sh  ->  data/raw (+ download_log.tsv)
scripts/test.sh      ->  layer 1 (pytest); CI runs this on every pull request
scripts/audit.sh     ->  layers 2-3 -> outputs/audit/audit_report.json
build step           ->  results.json + audit_report.json, each carrying the other's checksum
static site          ->  reads both; "Check our work" renders audit_report.json
```

- **One source of truth (plan v3 principle).** The site does not re-run the model or re-implement it in JavaScript. It only displays what the Python pipeline checked. The one exception is arithmetic the user can see: the build-up table shows that exposure × effect = added permits, recomputed in the page from the displayed values.
- **No stale audits.** The results file and the audit report each record the other's checksum, and the site refuses to show a mismatched pair. An audit always describes the numbers on screen.
- **Determinism.** CI runs the full build twice from a clean checkout and compares results checksums. A mismatch fails the build. This tests "same seed, same result" end to end.
- **Pre-registration in git.** H1-H5 thresholds, and the WA/CO predictions, go into `config/preregistration.yaml` in a dated commit before the tests run. The audit report quotes that commit, so anyone can confirm the order with `git log`.
- **A record of changes.** When a headline number changes between releases, the audit report records the old value, the new one and the decision record that explains why.
- **Small and fast.** Layer 1 runs in under a minute on the sample data, so judges can run `scripts/test.sh` without downloading anything. Layers 2-3 run with the full precompute.

### G.5 Repository additions (planned)

| Path | Purpose |
|---|---|
| `scripts/test.sh` | Layer 1; the command-contract Test step |
| `scripts/audit.sh` | Layers 2-3; writes `outputs/audit/audit_report.json` |
| `src/housing_model/audit/` | Data checks, validation runs, report writer |
| `tests/` | Unit, limiting-case and known-answer tests (plan v3 already lists this folder) |
| `config/preregistration.yaml` | H1-H5 thresholds and forward predictions, committed before results |
| `data/sample/` | Small committed extract for known-answer tests |
| `.github/workflows/ci.yml` | Test, double-build determinism check, secret scanning |
| `site/` "Check our work" screen | Renders the audit report |

### G.6 Tasks

| # | Task | Due | Tier |
|---|---|---|---|
| G1 | `scripts/test.sh`, CI workflow, and the plan v3 limiting-case tests; fill in the README's command contract (Setup / Run / Test), which is still the template placeholder | Nov 14 | Core |
| G2 | Data audit: checksum verification and ingest checks (task E.2-5) written to the audit report | Nov 15 | Core |
| G3 | `config/preregistration.yaml` with H1-H5 thresholds, committed at CP1 | Nov 12 | Core |
| G4 | Model audit: held-out, leave-one-state-out and without-California results written to the report | Nov 22 | Core |
| G5 | Paired checksums between results and audit report; double-build determinism check in CI | Nov 24 | Core |
| G6 | "Check our work" screen: Status, Where this number comes from, Data, Validation scorecard | Nov 26 (CP2) | Core |
| G7 | Pre-registered tests panel; forward predictions (WA, CO); HB 2720 result | Dec 2 | Second |
| G8 | Reproduce-it panel and downloadable audit bundle; change record between releases | — | Third |

Fallback: if G6 is late, the Core tool ships with the Status and Data panels only, and the validation scorecard moves to the Model and Assumptions document. The pipeline (G1-G5) is not cut, because the eligibility gate depends on it.

### G.7 Risks and limits

| Risk | Mitigation |
|---|---|
| The audit becomes a second product and delays the Core | The pipeline is Core; the screen beyond four panels is Second/Third. Checkpoint rules apply |
| Legislators read "checks passed" as "the forecast is right" | The Status panel says what the checks cover and what they cannot: tests show the code does what it says, and validation shows how the method did elsewhere, not that the future will match |
| A visible failure looks bad in the demo | Present it as a finding (plan v3's "treat failed tests as findings"). A tool that shows its own limits is the transparency criterion |
| Thresholds set after seeing results | Committed in git at CP1; the audit report quotes the commit |
| Too many checks to explain | Every panel gets a two-sentence explanation (F.5) |

---

## Part H. Adding new data: open inputs, gated learning

### H.1 The idea, and where it needs limits

The goal is a model that improves as evidence arrives, and that a state can use with its own data. Both are right for the project. The datasets webinar said end users will likely bring their own data, and "another state needs new inputs, not new code" is already a plan v3 principle.

Letting anyone add any data, with the model's weights updating automatically, would undo most of what Parts D and G build:

| Problem | Why it matters |
|---|---|
| **Confounding and noise** | A variable that exists for one state, a mislabeled reform date or an advocacy estimate with no method can shift every result, including Arizona's |
| **Manipulation** | A user who wants a particular answer could add data until they get it. A policy tool has to resist that |
| **Lost reproducibility** | If the model changes whenever someone adds a file, a judge cannot reproduce the number on screen (25% of the score, and an eligibility gate) |
| **Broken tests** | Adding Arizona's post-2024 permits to training would quietly turn the HB 2720 test (H3) into a test on training data. Forward predictions lose their value if they are refit after the fact |
| **Silent drift** | Weights that update automatically cannot be explained in two sentences, and nobody can say why a number changed |
| **Architecture** | The tool is a static site that looks up precomputed results. It cannot retrain a model in the browser, and a server that could would be a hosted service outside the challenge's "runs on an individual's computer" rule |
| **Licensing and privacy** | Uploaded data may be paid, restricted or contain personal records (parcel owners, addresses) |

### H.2 The principle: separate what users can change from what changes the model

**Legislators change assumptions; evidence changes the model.**

| | **Inputs** (what users change) | **Evidence** (what retrains the model) |
|---|---|---|
| Examples | Exposure counts, fee levels, parking minimums, which places a law covers and when, implementation θ, elasticity ranges within evidence bounds | New permit years, new reform events, a new state's outcomes, a new condition variable for Step 2 |
| Effect | Flows through the master equation; the learned response f(X) is unchanged | Re-estimates f(X), r(t) and the weights of each state |
| Who | Any user, in the tool or in a local run | Submitted by anyone; accepted only through the gate in H.4 |
| When | Instantly | In a versioned release |
| Risk to the model | None | Controlled by the gate |

Most of what a legislator wants ("our fees are $38,000, not $50,000"; "our city adopted rules in March") is an **input**. That can be fully open.

### H.3 What can be added: the data contract

Every dataset, including ours, must fit one of four slots. Anything that fits no slot cannot enter the model.

| Slot | What it is | Required |
|---|---|---|
| **Outcome** | Housing units permitted, by jurisdiction and year | Jurisdiction ID (FIPS or crosswalk), year, units; official source (Census, state agency, city permit system); at least 3 years before and 2 after any reform it informs |
| **Reform event** | A row in `config/reform_events.yaml` | State, jurisdiction or statewide, benchmark policy it matches, effective date, coverage rule, **statute or ordinance citation** |
| **Condition** | A jurisdiction characteristic for Step 2 | **Available for every training state and for Arizona** (otherwise it cannot be transferred), measured *before* the reform, with a method and margin of error where one exists |
| **Parameter range** | A value for an input such as ε<sub>s</sub>, η<sub>d</sub>, φ | Published study or documented expert source; becomes a range in `config/parameters.yaml`, never a point value |

Requirements for every slot:
- **Provenance:** source URL, vintage, access date, license that allows reuse; free and keyless, or documented as unavailable to judges.
- **No personal data:** parcel numbers, addresses and owner names are dropped before anything is stored.
- **Same checks as our own data:** the ingest checks from E.3 and the data audit from Part G (row counts, totals, no negatives, join rate).

**Accepted for context only, not for training:** city or state reports with housing-type counts (Portland, HCD APR ADU counts), surveys, interviews, case studies. These check mechanisms and set ranges.

**Rejected:**
- Paid, proprietary or restricted data.
- Data without a jurisdiction and year.
- Projections or estimates presented as outcomes.
- Estimates without a stated method.
- Any variable that exists for only some states.
- Arizona outcomes from the post-reform period while they are the H3 test set.

### H.4 How evidence enters the model: the gate

New evidence enters as a **challenger** to the current release (the **champion**). It is accepted only if it passes every step:

| Step | Check | Fails if |
|---|---|---|
| 1. Contract | Fits a slot in H.3; schema, provenance and license complete | Anything missing |
| 2. Data audit | Part G layer 2 checks | Any check fails |
| 3. Leakage | Does not touch a held-out test set (Arizona post-2024 while H3 is open; a forward-test state before its prediction is scored) | It does |
| 4. Prediction | Leave-one-state-out error with the new data is **no worse** than the champion's, against a tolerance fixed in `config/preregistration.yaml` | Error rises |
| 5. Stability | Variables chosen by Step 2 stay stable across resamples (plan v3's rule for "core" conditions) | Selection becomes unstable |
| 6. Influence | How far Arizona's headline range moves | Above a threshold → a person must review it and write a decision record |
| 7. Balance | Equal weight per state still holds | One source dominates |

Step 4 is the main protection against irrelevant data: **data that does not help predict places the model has not seen does not get in**, however much of it there is. A rejected submission is still logged, with the reason, in the audit report.

### H.5 How the weights update: versioned releases, not continuous learning

- **Batch retraining.** Accepted evidence is retrained in a release: `model v1.2, data through December 2026`. Nothing changes between releases.
- **Every release is a full build.** It records data checksums, the model version, the audit report (Part G), and a change record: old and new headline ranges and the decision record explaining the difference.
- **Visible in the tool.** The Status panel shows the model version and "data through" date. Earlier versions stay reproducible from their git tag.
- **Frozen predictions stay frozen.** A forward prediction (WA, CO) is scored against the version that made it. After scoring, that state's outcomes can enter training in the next release.
- **The outcome series grows over time.** As Washington, Colorado and Arizona report more post-reform years, they move from test to training through this same gate. That is how "the model learns as data becomes available" without losing its tests.

### H.6 How users contribute, by tier

| Path | How | Tier |
|---|---|---|
| **The data contract** | `docs/DATA_CONTRACT.md`: the four slots, field definitions, admission and rejection rules. Our own data must meet it too | Core (this is the normalization layer from E.1, written down) |
| **Change inputs in the tool** | Existing sliders, plus a "your local values" panel for fees, parking minimums and coverage dates, within evidence bounds | Core (sliders); Second (local values panel) |
| **Submit evidence** | A `contributed/<state>/<dataset>/` folder with data, a metadata file and a source note, submitted as a pull request. `scripts/validate_contribution.sh` runs steps 1-3 of the gate | Second |
| **Champion/challenger run** | `scripts/audit.sh --challenger contributed/...` runs steps 4-7 and writes a comparison to the audit report | Second |
| **Run it for your own state** | A state's staff clones the repository, adds inputs and evidence for their state, runs the scripts locally and gets their own versioned build. This needs no server and no accounts | Third (demo: one non-Arizona state end to end, e.g. Nevada) |
| **Hosted portal** | Upload in the browser, user accounts, scheduled retraining | Future (a hosted service; out of scope for the challenge) |

### H.7 Tasks (numbered N, to avoid confusion with hypotheses H1-H5)

| # | Task | Due | Tier |
|---|---|---|---|
| N1 | `docs/DATA_CONTRACT.md`; check our own BPS, ACS and HCD data against it | Nov 15 | Core |
| N2 | Tolerances for gate steps 4 and 6 added to `config/preregistration.yaml` at CP1 | Nov 12 | Core |
| N3 | Model version and "data through" date in the build and the Status panel | Nov 24 | Core |
| N4 | `contributed/` folder, metadata template, `validate_contribution.sh` (gate steps 1-3) | Dec 2 | Second |
| N5 | Champion/challenger comparison in `audit.sh` (gate steps 4-7) | Dec 2 | Second |
| N6 | "Your local values" panel in the tool | Dec 2 | Second |
| N7 | Run-it-for-your-state demo with one non-Arizona state | — | Third |

### H.8 Risks

| Risk | Mitigation |
|---|---|
| Users expect instant model updates in the browser | Say so plainly: inputs update instantly; evidence updates in versioned releases, after checks |
| The gate rejects data a legislator considers important | The rejection and its reason are logged and visible. Context-only data can still inform ranges |
| Gate tolerances chosen to admit favored data | Tolerances are pre-registered at CP1, before any contribution is tested |
| Too much to build before December 16 | Core is only the contract, the tolerances and versioning (N1-N3). The rest is Second or Third, and the "your own state" path is a documented local workflow, not a new system |
