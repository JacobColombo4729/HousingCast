# A1. Multi-state evidence: states, proxies and data

**Addendum to plan v4** (`planning/plan_v4/plan_v4.pdf`) · **Date:** November 9, 2026 · **Status:** draft for team review at CP1 (November 12)

Supports **Part I.2 (multi-state evidence)** of plan v4. It records what the downloaded data shows, which states play which role for each policy, the study designs, how training and testing work across states, and the data tasks. The model **learns** from these states, is **proven** on Arizona, and is **built** to run on any state.

Items marked **verify** come from background knowledge, not from a file in this repository, and are checked against the statute or official source before they enter the model or any document.

---

## 1. What the data shows before any modelling

These are quick descriptive checks, made to decide which states to use. They are not findings for the tool.

**1. California's permit market moves least like Arizona's of the large Western states.** Here is how closely each state's year-to-year change in total permits tracked Arizona's from 2011 to 2025, and how much permitting grew from 2015 to 2025:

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

Arizona's middle 80% of home values runs from $205,400 to $607,900. Only 190 of 498 California places (38%) fall inside that range, against 58 of 69 in Oregon (84%) and 91 of 102 in Minnesota (89%). This is one reason California is a test state rather than a training state (§2.2).

**3. Census permit counts by building type cannot see ADUs or most middle housing.** Portland reports *more than 1,400 ADU and middle housing units* permitted from August 2021 to June 2024 (Middle Housing Progress Report, p. 5). In the Census file, Portland's 2-4 unit permits *fell* after the reform (228 in 2019, then 97, 49, 70 and 65 in 2021-2024). Minneapolis is similar: Pew estimates only about 1% of units permitted in 2017-2022 were in 2-4 unit buildings, and 87% in buildings with 20+ units (Pew 2024). The consequences:
   - Across states, the outcome must be **total units permitted**. Plan v3 already chose this to count net additions. It is now also the only outcome measured the same way in every state.
   - Counts by housing type come only from state or city reports and permit portals (Arizona cities, Portland, Seattle; California's HCD APR for the California test). They set the size of the ADU effect where they exist (§3.1); they are not available for most states.

**4. Arizona's covered-city list in plan v3 left out Tempe (corrected in plan v4, Part I.1).** Tempe (188,065 residents, ACS 2020-2024) is above 75,000 and appears in the permit files. With Tempe the table has the 16 cities the text promises. Also, in the ACS 5-year figures Queen Creek (71,867) is **below** 75,000, while state estimates put it above. That confirms the caveat in plan v4, Part I.1, that which population count applies changes who is covered.

---

## 2. Strategy: a portfolio of states, with no dependence on California

### 2.1 Why

- **Bias.** If every effect is learned from one state, the model learns that state's market. §1 shows California's permit market is the *least* Arizona-like of the large Western states, and only 38% of its places fall in Arizona's range of home values.
- **California was never compared with the alternatives.** It entered the project because it was the first state we collected material for. It probably does have the most ADU data of any state (a statewide boom after its 2017 and 2020 laws, and state-published ADU counts by city), but other places have real ADU evidence that we had not weighed: New Hampshire's statewide law (2016), Portland (ADU incentives since about 2010), Seattle (2019 reform), and possibly Arizona cities that legalized ADUs locally before HB 2720 (all **verify**).
- **Judging.** Replicability and scalability are 25% of the score. A model that does not need its richest state, and then predicts that state, is the strongest evidence that the method travels.

### 2.2 The design rule: California is a test, not a foundation

**The Core model is trained without California.** California enters in two ways only:

1. **As a test state (Second tier):** a model trained on other states predicts California's ADU response after its 2020 law, scored against California's own ADU counts (HCD APR). This is hypothesis H5 and the dashboard's "time machine".
2. **As a labeled sensitivity:** a "with California" run may be shown beside the main result, never in place of it.

Nothing in the Core waits on California data. If the evidence from other states turns out thin, the ADU ranges widen and the dashboard says why; California is not brought back in to narrow them.

### 2.3 Roles: every state gets one per policy

| Role | Meaning | Used in |
|---|---|---|
| **Training** | Adopted a comparable reform early enough to show 3+ years of results | Steps 1-2 (measure the response; learn what drives it) |
| **Control** | Did not adopt the reform during the window, and its market tracks Arizona's | Comparison series in event studies and synthetic control |
| **Test** | Has outcomes the model is not trained on | California (H5); held-out states in leave-one-state-out (H2) |
| **Forward test** | Adopted recently (2024-2025); predictions recorded now | Washington, Colorado |
| **Target** | Arizona | Step 3 (transfer) and Step 4 (HB 2720 test) |

### 2.4 Candidate states

| State or place | Why it matters | Data in repo | Reforms and data (all **verify**) | Proposed role |
|---|---|---|---|---|
| **Arizona cities with local ADU ordinances before HB 2720** | Arizona-native evidence with several post-reform years | BPS (totals) | Possibly Phoenix, Tucson and others; dates and permit data to confirm (task D16) | ADU training and calibration of effect size |
| **Oregon** | Statewide laws whose coverage depends on **city population**, the same design as Arizona's 75,000 threshold; Portland publishes ADU counts | BPS, ACS | SB 1051 ADUs in cities over 2,500 (effective 2018); HB 2001 middle housing by tier (2021-22); parking rules (2022-23); Portland reports | ADU training (primary); middle housing training (primary); threshold check |
| **Utah** | Fast-growing intermountain state; owner and single-family shares like Arizona's | BPS | HB 82 (2021): internal ADUs statewide; Housing Unit Inventory may flag ADUs | ADU training |
| **Washington (cities)** | City reforms years before the state law; city permit portals flag ADUs | BPS | Seattle (2019); Spokane | ADU training (city level); effect-size calibration |
| **New Hampshire** | One of the earliest statewide ADU laws; in the challenge's official data source list | Not yet (Northeast file) | Statewide ADU law (2016, effective 2017) | ADU training |
| **Connecticut, Vermont, Maine** | Later statewide ADU laws; Connecticut is in the official source list | Not yet (Northeast file) | CT (2021), VT (2020, 2023), ME (2022) | ADU training if 3+ post-reform years; otherwise forward test |
| **Minnesota** | Minneapolis removed parking minimums (2015 near transit; citywide 2021) and allowed triplexes (2020) | BPS, ACS | Minneapolis 2040 | Parking training; control (rest of state) |
| **Nevada** | Las Vegas is the closest Sunbelt market to Phoenix; trend tracks AZ (0.75) | BPS | No comparable statewide reform found | Control (primary) |
| **Idaho** | Closest permit trend to AZ (0.83) | BPS | None identified | Control |
| **Washington, Colorado (statewide)** | Recent statewide laws | BPS | WA HB 1337 and HB 1110 (2023); CO HB24-1152 and HB24-1304 (2024); compliance 2025 | Forward tests |
| **California** | Most ADU data of any state; least Arizona-like market | BPS, ACS | ADU laws 2017 and 2020; HCD APR ADU counts; SB 9; AB 2097 | **Test state** (H5); parking sensitivity; never Core training |
| Montana | 2023 statewide reforms | BPS | SB 528, SB 323 | Forward test (stretch) |
| New Mexico | Weak trend match (0.25) | BPS | — | Excluded unless needed |

**Evidence sources outside California.** The research reports collected so far are mostly about California (five of seven are Terner Center studies). They remain useful context and for checking mechanisms, but they do not set any input. Source evaluation now looks for studies of Portland, Seattle, Utah, New Hampshire and Minneapolis (**verify** each exists).

## 3. Policy by policy: which states, which design

Each benchmark scenario looks different depending on which states we learn it from. This part sets out the view each state gives us and how that feeds the master equation.

### 3.1 ADU extension (Core)

| View | Source | Design | What it tells us |
|---|---|---|---|
| Arizona's own early adopters | Arizona cities that legalized ADUs locally before HB 2720 (D16-D17) | Event study on city permit data, with Arizona cities that had not reformed as controls | **The size of the effect in Arizona itself**, the strongest calibration we can get |
| Coverage set by a population threshold | OR SB 1051 (cities over 2,500) | Covered vs uncovered Oregon cities, before and after; BPS total units | **The same design as AZ's 75,000 threshold**, tested before Step 4 |
| Statewide legalization | UT HB 82; NH (2016); CT, VT, ME if old enough | Stacked event study on BPS total units, with NV and ID as controls for the West | Whether permitting rose, and how the response ramps up, in several markets |
| ADU counts by city | Portland, Seattle, Spokane (D18) | Event study on ADU-flagged permits | The size of the effect where ADUs are counted directly |
| Out-of-sample checks | WA HB 1337, CO HB24-1152 | Record predictions now; compare as 2025-26 permits arrive | Forward tests |
| The California test | California 2020 laws; HCD APR ADU counts | Predict each California city's response from a model trained without California | H5: does the method predict the state with the most ADU data? |
| Final test | AZ HB 2720 | Covered vs uncovered places, before and after (Step 4, plan v4 Part I.1) | H3 |

**Where the effect size comes from.** Total permits show *whether* permitting rose and *how fast*, but they understate how many ADUs were added wherever ADUs are not reported to Census. The *size* of the ADU effect therefore comes from places with ADU counts: Arizona's early adopters first, then Portland and Seattle. If those are thin, the size is set by a published range, labeled **Assumed**, and the dashboard's range widens. This is stated with every ADU result.

**Avoiding overlap with the Arizona test.** A city that legalized ADUs locally before 2024 and is also covered by HB 2720 contributes its *pre-2024* local-reform years to training. The HB 2720 test (H3) then focuses on covered cities **without** an earlier local ordinance, so the test never uses data the model was trained on.

### 3.2 Middle housing (Third tier; estimated response in Second)

| View | Source | Design | What it tells us |
|---|---|---|---|
| Statewide law with population tiers | **OR HB 2001**: duplexes in cities of 10k-25k, full middle housing in cities over 25k | Compare cities by tier, before and after 2021/2022; BPS total units | The closest analog to **AZ HB 2721** (cities over 75k) in any state we hold |
| Detail inside one city | Portland reports: more than 1,400 units Aug 2021 - Jun 2024; 3.88 units per demolition by 2024; most units sold for sale | Synthetic control on Portland using other OR and WA cities; city figures as a check on the mechanism | Ramp-up shape; product mix; the demolition-displacement input (input 9 in plan v4's data plan) |
| Low-response case | Minneapolis triplex legalization (~1% of units in 2-4 unit buildings); CA SB 9 (low uptake, report S3) | Descriptive | A plausible lower bound; wide ranges are justified |

**Plan v4 (pending CP1):** the Oregon HB 2001 comparison is in the Second tier. It needs no new data beyond the ACS expansion already planned for Core, and it gives the middle housing scenario an estimated response instead of an assumed one.

### 3.3 Parking reduction (Core, using published elasticities; estimated response in Second)

| View | Source | Design | What it tells us |
|---|---|---|---|
| A city that removed minimums | Minneapolis 2015 (near transit) and 2021 (citywide) | Synthetic control on Minneapolis using MN and other Midwest cities from the `mw` files | How much permitting responds when the mandate binds; Pew credits much of the growth to large buildings |
| Statewide, near transit only | CA AB 2097 (2023) | Areas inside and outside the half-mile, within cities (Second tier; needs transit stop data). Shown as a sensitivity beside the Minneapolis and Oregon estimates, never alone | Response by distance to transit |
| Statewide rules in metro areas | OR parking reform rules (2022-23, **verify**) | Event study in affected metro cities | A second statewide estimate |
| Approval process and parking together | San Diego ADU Bonus (S5) | Descriptive | Interaction with ADUs |

The parking response in all three is concentrated in **5+ unit buildings**. That supports the choice of baseline permits as exposure and argues for weighting that exposure by each place's share of 5+ unit permits, which the BPS files already break out.

### 3.4 Development fee cut (Core, using published elasticities)

No state cut fees statewide, so the elasticity approach stays. The new materials add two checks:

- **Portland's ADU fee waiver.** The Portland report marks July 2018, when ADU fee (SDC) waivers expired for accessory short-term rentals. It is a small natural experiment in how ADUs respond to fees, and a check on ε<sub>s</sub> for small projects. (Third tier.)
- **Fee levels.** The CA fee study (S4) gives fee levels for seven cities, to set the $50,000 benchmark in context. Arizona city impact-fee schedules (under A.R.S. 9-463.05) still need to be collected (plan v4 data plan).

### 3.5 Transit-oriented density (Future work)

The Minneapolis corridor and transit districts, CA AB 2097 and CO HB24-1304 are the evidence, should the team ever take it on. No change in tier.

---

## 4. Training and testing across states

### 4.1 Validation matrix

Plan v4 (Part I.3) summarizes this matrix; this is the full version.

| Test | Train on | Test on | Answers | Tier |
|---|---|---|---|---|
| Held-out jurisdictions | All training jurisdictions minus a group | The held-out group, with cross-fitting grouped by jurisdiction | H1 | Core |
| **Leave one state out** | All training states but one | The held-out state | H2 | **Core** (Second in v3) |
| California as a test state | Every training state (California is never in training) | California cities' ADU response after the 2020 laws, scored with HCD APR counts | H5 | Second |
| With California (sensitivity) | Training states plus California | AZ predictions compared with the main model | Sensitivity only | Second |
| Pre-reform trends and placebo dates | — | Each training event | Validity | Core |
| Threshold check | OR SB 1051 / HB 2001 | OR covered vs uncovered cities | Whether the AZ Step 4 design works before we rely on it | Second |
| Forward test | Everything up to 2024 | WA, CO (and MT) 2025-26 permits | Second-state application | Second |
| Arizona test | Everything | AZ cities covered by HB 2720 | H3 | Second |
| Target-adaptive weighting | Nested leave-one-state-out: weights set by the rule from each held-out state's conditions | Each held-out state, against equal weighting | H6 | Second |

Leave-one-state-out is Core because, once the multi-state panel exists, it is a loop over states rather than new work. California is a test, not a training state, so the Core does not depend on it; the California test is Second tier because it needs the HCD APR download.

### 4.2 Stacked event study

Reform dates differ by state (OR 2018 and 2021-22, NH 2017, UT 2021, Seattle 2019, Minneapolis 2020-21, Arizona local ordinances; all **verify**). Pooling them in one ordinary two-way fixed-effects regression gives biased estimates when timing differs. Instead:

- Build one **reform-event table**: state, jurisdiction or "statewide", policy, effective date, coverage rule, source.
- For each event, take treated jurisdictions over a window (for example, 4 years before to 4 after) plus **clean controls**: never-treated or not-yet-treated jurisdictions, drawn first from states whose trends track the treated state.
- Stack the events, with event-specific jurisdiction and year fixed effects, and estimate the year-by-year effects. They give r(t) and the jurisdiction responses used in Step 2.

This is standard, explainable in two sentences, and works the same way for every state, which is the scalability argument.

### 4.3 Rules for weighting states

- **Equal weight per state by default** in the Step 2 loss, so no single state's market dominates. Report results under jurisdiction weighting as a sensitivity.
- **Weighting by similarity to Arizona** (Step 3) applies across all training states.
- **Count only what each state can measure.** States with only total permits inform whether and how fast permitting rises; places with ADU counts inform the size. A state is never given weight for something it cannot measure.
- **An "is this Arizona?" check:** train a simple classifier to tell Arizona places from training places using the ACS conditions. Places it can separate easily are outside Arizona's common support; they are dropped or flagged, and the classifier's accuracy is reported. This turns "bias handling" into a number we can show.
- **State in every report.** The tool's "why this city" view shows which states the nearest comparable places came from.


### 4.4 Target-adaptive weighting: one model that adapts to the state it predicts

Different states may be best predicted by different mixes of evidence. Rather than build separate models for chosen combinations of states, we use **one model and one fitting procedure whose weights adapt to the target.**

**What already adapts.** The causal forest in Step 2 is local by nature: its prediction for a place is a weighted average of training places with similar conditions. Step 3's similarity weighting and the "is this Arizona?" check re-weight training places toward Arizona.

**What this adds.**

| Approach | How it works | Tier |
|---|---|---|
| **Target-adaptive weights** | For any target state, a classifier compares the target's places with the training places on conditions only (prices, rents, income, housing stock, growth), never on outcomes. Each training place is weighted by how much it resembles the target (the classifier's odds), with each state's total capped. The same rule produces Arizona's weights, Nevada's weights or any other state's | Second (tested by H6) |
| **Partial pooling** (multilevel model) | Each state starts at the overall average and moves toward its own evidence as that evidence accumulates; the natural way to fold in Arizona's early adopters and future releases | Third |
| ~~Separate models for chosen state combinations~~ | Not used. Thousands of possible combinations; choosing the best-looking one finds a winner by chance and cannot be explained in two sentences | — |

**Testing the rule, not just the model: nested leave-one-state-out.** For each held-out state, the weighting rule sets the weights from that state's conditions alone; the model is fitted with those weights and scored on the held-out state. This tests the *rule* on states it never saw. The comparison is against equal weighting per state.

**H6 (pre-registered at CP1):** target-adaptive weighting predicts held-out states better than equal weighting. If it does not, we keep equal weights and report that as a finding.

**Rules that keep it honest.**
- Weights follow the rule fixed at CP1; they are never hand-picked for a state.
- Weights use conditions only, never outcomes, so a state cannot be weighted up because it gives a convenient answer.
- Each state's total weight is capped, so no state dominates even when it closely resembles the target.
- The dashboard shows "this prediction learned from…": the share of weight from each state and the most similar places (A5).

---

## 5. Data integration: tasks

### 5.1 Common structure

One jurisdiction-year table, built from the BPS files and joined to ACS:

| Field | Source | Notes |
|---|---|---|
| `state`, `place_fips`, `geo_id`, `name`, `geo_type` | BPS state and place codes → ACS `GEO_ID` (`1600000US` + state + place) | AZ county unincorporated rows map to ACS counties (`0500000US04xxx`) |
| `year` | BPS file | 2010-2025 |
| `units_total`, `units_1`, `units_2`, `units_34`, `units_5p` | BPS | Plus building counts and values |
| `months_reported`, `imputed` | BPS "Number of Months Rep" | 0 = fully imputed by Census (about 240 West places in 2024); flag, and test results without imputed rows |
| ACS conditions (`pop`, `med_value`, `med_rent`, `med_income`, `owner_share`, `sfd_share`, `sf_homes`) with margins of error | ACS 5-year | Pre-reform vintage per event (§5.2, task D3) |
| `reform_<policy>_covered`, `reform_<policy>_years_since` | Reform-event table | One pair per policy |
| `adu_units` | City permit data and reports (Arizona cities, Portland, Seattle, Spokane); HCD APR (California, test only) | Missing elsewhere by design |

Local rules (thresholds, zones, coverage dates) live in a separate table. Converting state-specific values into these common fields is the "normalization layer" recommended in the datasets webinar, and keeps "another state needs new inputs, not new code" true.

### 5.2 Tasks in order

| ID | Task | Depends on | Due | Tier |
|---|---|---|---|---|
| D1 | ~~Restore `scripts/get_data.sh`~~ **Done Nov 8**: output matches every file in `data copy/raw/` byte for byte; full download into `data/raw/` run and checksums verified | — | Nov 10 | Core |
| D2 | Expand the ACS pull to **+ NV, UT, ID, CO, WA, NH, CT, VT, ME** (places and counties; Northeast towns already added in D19). Already supported: `ACS_PLACE_STATES="AZ CA MN OR NV UT ID CO WA NH CT VT ME" scripts/get_data.sh` | D1 | Nov 11 | Core |
| D3 | Add **earlier ACS vintages**: 2015-2019 (before the OR 2021-22, UT 2021 and Seattle 2019 reforms, and the California 2020 test) and 2012-2016 (before NH 2017 and OR 2018). The current 2020-2024 file is post-reform for every training event, and post-reform conditions would bias Step 2 | D1 | Nov 12 | Core |
| D4 | Script the **HCD APR** download into `data/raw/ca_hcd_apr/` (direct links need no key); used only for the California test | D1 | Nov 26 | Second |
| D5 | Parse BPS into the jurisdiction-year table; run ingest checks (row counts, published state totals, no negatives); flag imputed rows | D1 | Nov 13 | Core |
| D6 | Build the **reform-event table** (`config/reform_events.yaml`) with a statute citation for every row; confirm each **verify** date in §2.4 | — | Nov 12 (CP1) | Core |
| D7 | Map places to stable IDs across 2010-2025 (renames, incorporations such as San Tan Valley CDP vs town) | D5 | Nov 14 | Core |
| D8 | Stacked event study for ADUs without California: Oregon, Utah, New Hampshire and other Northeast states with 3+ post-reform years, Arizona local ordinances, Washington cities; leave-one-state-out loop | D2-D7, D16-D19 | Nov 20 | Core |
| D9 | "Is this Arizona?" check and similarity weights across states | D2, D3 | Nov 22 | Core |
| D10 | Fill `docs/DATA_PROVENANCE.md` for BPS, ACS (each vintage), city ADU data and HCD APR | D1-D4, D16-D19 | Nov 22 | Core |
| D11 | OR HB 2001 comparison by population tier (middle housing) | D8 | Dec 1 | Second |
| D12 | Minneapolis synthetic control (parking); Portland synthetic control (middle housing) | D5 | Dec 2 | Second |
| D13 | Record WA and CO predictions, with date and git commit | D8 | Dec 2 | Second |
| D14 | Utah Housing Unit Inventory (keyless feature service in the official source list): check whether it flags ADUs; if so it moves into D18 | D5 | Nov 19 | Core (check) |
| D15 | Portland ADU fee waiver check on the fee elasticity | D12 | — | Third |
| D16 | **Arizona local ADU ordinances before HB 2720:** which cities, adoption and effective dates, citations (city code, council minutes) | — | Nov 12 (CP1) | Core |
| D17 | **Arizona city ADU permit data** for D16 cities and comparison cities: open data portals first (Phoenix), records requests second | D16 | Nov 19 | Core |
| D18 | **ADU counts outside Arizona:** Portland, Seattle, Spokane; then Denver and Austin if needed. Keyless open-data sources only | — | Nov 19 | Core |
| D19 | ~~**Northeast permit files**~~ **Done Nov 9:** `scripts/get_data.sh` now downloads the Northeast region by default (16 files, 9 states) and keeps ACS county subdivisions (towns) for CT, ME, NH and VT (1,219 towns). Reform events for these states are still part of D6 | D1, D6 | Nov 13 | Core |
| D20 | **California test:** predict California cities' 2020-2023 ADU response from the model trained without California; score with HCD APR | D4, D8 | Dec 2 | Second |
| D21 | Target-adaptive weights and nested leave-one-state-out; score H6 against equal weighting | D8, D9 | Dec 2 | Second |
| D22 | Partial pooling (multilevel) model with Arizona early adopters | D21 | — | Third |

### 5.3 Ingest checks for multi-state data

- State totals from the place files are **below** the published state totals, because the place files exclude unincorporated areas and non-reporting places outside AZ. Compare like with like, and record the share of each state's permits that the place files cover.
- **Northeast towns are county subdivisions, not places.** In New Hampshire, Connecticut, Vermont and Maine, the governments that issue permits are towns. The BPS files identify them by their county-subdivision code (`FIPS MCD`), and the matching ACS geography is summary level 060, not 160. `scripts/get_data.sh` now keeps county subdivisions for those states (setting `ACS_COUNTY_SUBDIVISION_STATES`). **Join on state plus the MCD code, not the full county-subdivision ID:** Connecticut replaced its counties with planning regions, so older permit files carry old county codes. Joining on the full ID matched 0 of 173 Connecticut towns in 2016; state plus MCD code matched 173 of 173, and 99-100% of towns in every Northeast state in 2016 and 2024.
- Hawaii has only 4 rows (its counties). It cannot support a jurisdiction-level design; leave it out.
- Midwest files have many very small townships. Drop places under a population floor (for example, 2,500), the same floor in every state, decided before any results are seen.
