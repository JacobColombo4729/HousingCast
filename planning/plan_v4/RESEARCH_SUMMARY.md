# HousingCast: research summary

**Companion to plan v4** · November 9, 2026 · Draft for team review at CP1 (November 12)

A two-page overview of the **research**. The tool built on it is summarized in [PRODUCT_SUMMARY.md](PRODUCT_SUMMARY.md); full detail is in [plan_v4.pdf](plan_v4.pdf) and its addenda.

---

## The question

**If Arizona adopted a given state-level housing reform, how many more housing units would be permitted over the next five years than under current rules, and how confident can we be?**

Scenarios: extending ADU legalization beyond HB 2720's large cities; reducing parking requirements; cutting development fees by 50% (from the challenge's $50,000 to $25,000 per unit). Middle housing is a stretch scenario; transit-oriented density is future work.

## The approach in one sentence

The model **learns** how strongly reforms worked from states that adopted them years ago, is **proven** on Arizona's own 2024 ADU law, and is **built** to run on any state.

## Research questions and hypotheses

| | Question |
|---|---|
| Q1 | How much did comparable reforms change permitting where they were adopted, and how did that vary with local conditions? |
| Q2 | Do relationships estimated in some states predict outcomes in states the model has not seen? |
| Q3 | What do they imply for Arizona over five years, and with what uncertainty? |

| | Hypothesis | Test | Tier |
|---|---|---|---|
| H1 | Pre-reform conditions predict the post-reform change in permitting | Held-out jurisdictions, against simpler benchmarks | Core |
| H2 | Relationships from some states predict another | Leave one state out; forward tests | Core |
| H3 | The model predicts early ADU permitting in Arizona cities covered by HB 2720 | Prediction committed before Arizona data are examined | Second |
| H4 | Permitting responds most where building is financially feasible | Effect differences by value, rent, cost, prior permitting | Core |
| H5 | A model trained without California predicts California's ADU response after its 2020 laws | Prediction scored against California's state ADU counts | Second |
| H6 | Target-adaptive weighting predicts held-out states better than equal weighting | Nested leave-one-state-out | Second |

Pass/fail thresholds are committed in git at CP1, before any test runs.

## Two sources of evidence

**1. Arizona foundation study.** Arizona defines what we model and supplies the final test. If some Arizona cities legalized ADUs locally before HB 2720 (to confirm), Arizona also supplies its own evidence of how large the ADU effect is.
- HB 2720 (2024) requires ADUs by right in cities above 75,000; HB 2928 (2025) extends that to counties; HB 2721 requires middle housing in parts of the same cities.
- The scenarios therefore **extend** existing law to places it does not cover.
- The 75,000 threshold creates a natural experiment: covered versus uncovered cities, before and after 2024 (Step 4).
- Inputs: the baseline (2021-2025 average permits), coverage by year, exposure (single-family homes newly reached), local conditions, fees and parking minimums, and interviews with Arizona builders, lenders, permit staff and researchers.

**2. Multi-state evidence.** Arizona has about one year of post-reform data, so the effects must be learned elsewhere.

| State | Evidence | Role |
|---|---|---|
| Arizona cities | Local ADU ordinances before HB 2720 (cities and dates to confirm) | ADU training; calibrates the size of the effect |
| Oregon | ADU and middle housing laws covering cities by population size, like Arizona's threshold; Portland ADU counts | ADU and middle housing training; threshold check |
| Utah | Statewide internal ADUs (2021) | ADU training |
| New Hampshire; CT, VT, ME | Statewide ADU laws (NH 2016; others 2020-2023) | ADU training where 3+ post-reform years exist |
| Washington cities | Seattle (2019), Spokane, with ADU-flagged permits | ADU training; calibrates the size of the effect |
| Minnesota | Minneapolis parking and zoning reforms | Parking training |
| Nevada, Idaho | No comparable reform; permit trends close to Arizona's | Controls |
| Washington, Colorado | Recent laws (2025 compliance) | Forward tests: predicted now, scored later |
| California | Statewide ADU laws 2017 and 2020; state ADU permit counts | **Test state:** never used for training; the model predicts it (H5) |

Reform dates and coverage rules are confirmed against statutes before use.

**No dependence on California.** California probably has the most ADU data of any state, but it entered the project because it was the first state we collected material for, and its market is the least Arizona-like of the large Western states. The model is trained without it, and California's own data are used to test the model instead. Nothing in the Core waits on California data.

## What the data shows so far (descriptive, not findings)

- We hold Census permit history for **34 states, 2010-2025** (West, Midwest and Northeast).
- **California is the least Arizona-like** large Western permit market: its year-to-year changes correlate with Arizona's at 0.49, against 0.75-0.83 for Nevada, Minnesota and Idaho. Arizona's permits grew 1.78× from 2015 to 2025; California's 1.06×.
- Only **38%** of California places (10,000+ residents) fall in Arizona's middle range of home values, against 84% in Oregon and 89% in Minnesota.
- **Census building-type counts miss ADUs and most middle housing:** Portland reports 1,400+ such units in 2021-2024 while its Census 2-4 unit counts fell. Cross-state outcomes therefore use **total units permitted**.

## Method

1. **Measure the response** where reforms passed: a stacked event study across reform events, with clean comparison places drawn first from states whose trends track the treated state.
2. **Find what drove it:** model each place's response on pre-reform conditions (causal forest with simpler comparators); a condition counts only if it matters consistently. Each state gets equal weight.
3. **Carry it to Arizona:** predict each Arizona place's response from its own conditions; flag places unlike anything in the evidence and widen their ranges; calibrate the size of the ADU effect on places that count ADUs directly, Arizona's early adopters first. In the Second tier, **one model adapts to the state it predicts**: training places are weighted by how closely their conditions (never their outcomes) resemble the target's, each state's total is capped, and the rule is kept only if it beats equal weighting on states it never saw (H6). We do not build separate models for chosen combinations of states.
4. **Test it in Arizona:** compare predictions with what HB 2720's covered cities permitted.

Results come from one master equation, **added permits = exposure × effect per unit**, run 10,000 times with plausible inputs to give a range (10th to 90th percentile) and a ranking of the assumptions that matter most. Fee and parking effects use published supply elasticities, adjusted for land prices and market feedback, and are labeled lower-confidence.

## Validation

| Test | Shows | Tier |
|---|---|---|
| Held-out jurisdictions | The model beats simple benchmarks on unseen places | Core |
| Leave one state out | It predicts states it never saw | Core |
| Effect-size calibration | Arizona's early adopters, Portland and Seattle agree on the size of the ADU effect | Core |
| Pre-trends and placebo dates | Each event estimate is credible | Core |
| Oregon threshold check | The Arizona test design works before we rely on it | Second |
| California test | Trained without California, it predicts California's 2020-2023 ADU response | Second |
| Target-adaptive weighting | The weighting rule beats equal weighting on held-out states (H6) | Second |
| Forward tests | Washington and Colorado predictions scored as data arrive | Second |
| Arizona test | HB 2720 covered cities | Second |

Every result, including failures, is shown in the tool and the publication.

## Limitations

- Results are by city and statewide, not by neighborhood or lot.
- Permits are approvals, not completions; the horizon is five years.
- Scenarios cannot be added together.
- **Data counts once.** Every fact has one record however many sources report it (for example, Arizona city permit totals and Census totals for the same city and year), so no data is used twice.
- Where whole states reformed at once, the overall size of the effect rests on a stated assumption, varied in the uncertainty analysis and tested in Step 4.
- Total permits show whether ADU reforms raised permitting, not how many ADUs were added; the size of the effect depends on how many places with ADU counts we can find. If few, the size is a published range labeled Assumed.
- Fee and parking effects rest on published elasticities, because no state cut fees statewide.

## Outputs

- **The publication:** the required Model & Assumptions Overview (≤25 pages) and Policy Scenario Comparison (≤4 pages), written as an official research report.
- **The dashboard:** the research made usable ([PRODUCT_SUMMARY.md](PRODUCT_SUMMARY.md)).

## Schedule

| Milestone | Date |
|---|---|
| Thresholds committed; reform events cited; data expanded (CP1) | November 12 |
| Steps 1-3, leave one state out, scenarios, ranges (CP2) | November 26 |
| Arizona test, Oregon checks, the California test, forward predictions (CP3) | December 4 |
| Publication drafted | December 10 |

## Where to read more

| Topic | Document |
|---|---|
| States, designs, validation matrix, data tasks | [A1](addenda/A1_multistate_data.md) |
| Testing and pre-registration | [A2](addenda/A2_testing_and_auditing.md) |
| Method, Arizona study and data plan in full | [plan_v4.pdf](plan_v4.pdf), Part I |
