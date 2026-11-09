# HousingCast plan v3 addendum: multi-state data and proxy states

**Date:** November 8, 2026 · **Updates:** `planning/plan_v3/plan_v3.tex` (working plan of November 5) · **Status:** draft for team review before CP1 (November 12)

This addendum does two things:

1. It records what this repository actually holds now that the files from the previous repository have been brought in, and lists the corrections plan v3 needs (Part A). Plan v3 itself is left unchanged until the team agrees the revision.
2. It plans how to use the new multi-state data: California stays the deepest source of evidence, but we stop treating it as *the* proxy for Arizona. We train on several states, test on states we held out, and match each policy to the states whose reforms actually tell us something about it (Parts B-F).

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

### F.5 Two-sentence test for the new pieces

| Piece | In two sentences |
|---|---|
| Multi-state training | We learn how much each reform raised permitting from every state that has already tried it, not only California. Each state counts equally, so no single state's market dominates. |
| Leave one state out | We hide one state, train on the rest, and check how well we predict the hidden state. If we can predict states we never saw, Arizona is a fair next step. |
| Control states | Nevada and Idaho did not adopt these reforms and their permits move like Arizona's. They show what would have happened without a reform. |
| "Is this Arizona?" check | A simple model tries to tell Arizona's cities from the cities we learned from. Where it easily can, we widen the range or flag the result. |
