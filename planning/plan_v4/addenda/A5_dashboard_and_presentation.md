# A5. Dashboard, publication and presentation

**Addendum to plan v4** (`planning/plan_v4/plan_v4.pdf`) · **Date:** November 9, 2026 · **Status:** draft for team review at CP1 (November 12)

Supports **Part II.3 (dashboard and publication)** of plan v4. It covers the two things people will see: the **dashboard**, which is what we present, and the **research publication**, which backs it up. It also covers the demo, the video and the slide deck. Why each signature visual matters competitively is in **A4**.

---

## 1. Two outputs, one source

| | **Dashboard** (what we present) | **Publication** (what backs it up) |
|---|---|---|
| Audience | Legislators, finalist judges, the demo | Expert judges, mentors, policy staff, funders |
| Job | Excite, make results clear, make trust visible at a glance | Hold up under expert scrutiny |
| Style | Premium product design: bold headline numbers, a hero map, purposeful motion, light and dark themes | An official research report (think-tank style): numbered figures, citations, methods appendix |
| Research framing | Shown as visuals: hypothesis scoreboard, evidence map, sealed predictions | Written in full: questions, hypotheses, pre-registration, results, limitations |
| Required deliverables covered | Interactive tool, demo video, slide deck | Model & Assumptions Overview (≤25 pages), Policy Scenario Comparison (≤4 pages), Data Provenance |

**What ties them together**

- Both read the **same results file and figures register**, so every number matches exactly.
- Every dashboard chart links to its report section ("Method: Report §3.2"); every report figure names the dashboard screen it comes from.
- Report figures are rendered from the **same chart specifications** as the dashboard (§6), so the two look like one brand.

Plan v3 asked for a "calm and editorial, light grayscale" tool. In v4 that style moves to the **publication**. The dashboard gets a bolder identity but keeps v3's rules: plain language, ranges everywhere, limits always visible.

## 2. Two layers inside the dashboard

- **Legislator layer (the front door):** question → answer (a range) → what drives it → what it cannot tell you. No technical terms without a tooltip.
- **Study layer (one click away):** research questions, hypotheses with pre-registered thresholds, validation, data and audit. For judges, mentors and analysts.

## 3. Screens

| Screen | What the user sees and does | Tier |
|---|---|---|
| **Home** | Large Arizona map colored by expected added homes; headline range in big type; scenario switcher | Core |
| **Result** | Range headline, year-by-year table, scenario band over the baseline, "gross vs net" line | Core |
| **Adjust** | Sliders with Observed/Estimated/Assumed badges; **coverage-threshold slider** (75,000 → 25,000 → all); implementation level | Core |
| **Capacity → production funnel** | Eligible lots → financially feasible → expected permits → net new homes; refills as sliders move | Core |
| **What drives this?** | Tornado chart; Sobol toggle (Third) | Core |
| **Build-up** | From the raw effect to the final range, one layer at a time | Core |
| **By jurisdiction** | Table of Arizona places: homes reached, expected response, comparability flag, nearest comparable states | Core |
| **Learned from** | For any prediction: the share of weight from each training state and the most similar places, under equal or target-adaptive weighting (A1 §4.4) | Second |
| **Hypothesis scoreboard** | H1-H6 cards: question, threshold and the date it was committed, result (passed / failed / not yet testable) | Core |
| **Evidence map** | US map, states colored by role (training, control, forward test, target), with lines flowing into Arizona | Core |
| **Trace this number** | Click any headline: source data → checks passed → equation term → result | Core |
| **Check our work** | Status, Data and Validation panels from the audit report (A2) | Core |
| **Time machine** | The California test: a model never trained on California draws its prediction for California's ADU permits, then the 2020-2023 actuals appear over it | Second |
| **Sealed predictions** | Locked cards with commit hash and date; opened and scored as data arrives | Second |
| **Compare** | All scenarios as range bars on one axis, with a "do not add" note | Second |
| **Arizona check** | HB 2720 predicted vs actual for covered cities, with a "short data" label | Second |
| **Add data (gate tracker)** | A contributed dataset moving through the four gates, with outcome and reasons (§4.3) | Second |
| **Contribution log** | Every submission, its outcome and reason (§4.4) | Second |
| **Version timeline** | Model releases and what each changed | Second |
| **Your local values** | Enter local fees, parking minimums, coverage and implementation within evidence bounds (§4.1) | Second |
| **Guided mode and presets** | "Start here" steps; "what if only half of cities implement it?" | Third |
| **District brief** | Printable one-page summary per legislative district (allocated from cities, labeled as such) | Third |
| **Contribute evidence** | Slot templates, browser format checks, package export (§4.2) | Third |
| **Reproduce it** | Commands, expected checksum, downloadable audit bundle | Third |

## 4. The data entry tool

The dashboard has two ways to bring in new information. They follow the rule in A3: **legislators change assumptions; evidence changes the model.** The four gates, the four outcomes and the data contract are defined in A3 §3-4; this section covers what users see and do.

### 4.1 Your local values (inputs: instant)

For a legislator or staffer who knows a local number better than our default.

| Field | Example | Bounds and badge |
|---|---|---|
| Development fees per unit, by city | "Mesa: $38,000" | Between the lowest and highest documented Arizona fee schedules; badge changes from Observed to **User-entered** |
| Parking minimum by building type | "1.5 spaces per unit for 5+ unit buildings" | 0 to the highest minimum on record |
| Coverage threshold and dates | "Extend to cities over 25,000 from 2027" | Any threshold; dates within the five-year window |
| Implementation level | "Half of cities implement" | 0-100% |
| Long-term-use share of ADUs | "70%" | 50-90% evidence range |

- **Instant and local.** Values flow through the master equation in the browser using precomputed responses; nothing is sent anywhere, and the model's learned response is unchanged.
- **Always labeled.** Results using any user-entered value show a "Your values" ribbon and a side-by-side "Our estimate" range.
- **Keep and share.** Values are saved in a shareable link and can be exported as a small file in the state configuration format, which is how a state's staff would start their own configuration (A3 §7).
- **Bounds have reasons.** Each field's limits show where they came from; trying to go beyond them explains why rather than silently stopping.

### 4.2 Contribute evidence (gated)

For anyone with new outcome data, a reform event, a condition variable or a published parameter. A short wizard:

1. **Choose the slot:** outcome, reform event, condition or parameter range (A3 §3), each with a one-line explanation and an example.
2. **Download the template** for that slot and fill it, or upload a CSV that matches it.
3. **Describe the source:** URL, vintage, license, statute citation (for reform events), method (for parameters), contact.
4. **Gate 1 in the browser:** format checks only (required columns, units, jurisdiction IDs, likely personal-data columns such as owner names or addresses), with plain-language fixes. The browser checks format; it never runs the model.
5. **Package and submit:** the tool produces a contribution package (data, metadata, source note) to submit as a pull request or by email. No server, no accounts.

Gates 2-4 then run in the pipeline (`validate_contribution.sh`, then `audit.sh --challenger`). The outcome appears in the next release's contribution log.

### 4.3 The gate tracker

A visual of the four gates as stages, used both for real submissions and in the demo:

- Each gate shows its plain question ("Does it make the model better at predicting places it has not seen?"), its checks and a result.
- A failed gate shows which check failed and a plain-language reason, with what would fix it.
- **Duplicates and conflicts are shown, not hidden:** "Already held: these Phoenix 2023 totals match Census data we have" or "Conflicts with an existing value; the official source takes precedence; sent for review" (A3 §5).
- **Influence is shown:** how far Arizona's range moves with this submission, and the submitter's running total.
- **Gate 4 shows the evidence:** leave-one-state-out error before and after, per state, and how far Arizona's headline moved.
- The final card shows the outcome: Accepted (with the release it will enter), Needs review, Context only, or Rejected.

### 4.4 Contribution log and version timeline

- **Contribution log:** every submission, its outcome and reason, and its date. Rejections stay visible; this is part of the audit.
- **Version timeline:** each release and what changed: "v1.1: added Washington 2026 permits (Accepted); Arizona ADU range narrowed from 1,900-6,400 to 2,300-5,600" (illustrative).

### 4.5 Prepared demo submissions

For the finals, two real submissions prepared in advance and run live (§8):

| Submission | Expected outcome | What it shows |
|---|---|---|
| Nevada city permits for a new year (outcome slot) | Passes all four gates; Accepted | New evidence improves the model safely |
| A housing condition available only for California cities | Rejected at Gate 1 | The gates stop data that cannot carry to Arizona |

Two optional extras if time allows: a city report with ADU counts (**Context only**), and city permit totals that repeat Census figures we already hold (**Rejected at Gate 2: already held**), which shows that data counts once however many times it is submitted.

### 4.6 Tiers

| Piece | Tier |
|---|---|
| Data contract and slot templates (N1) | Core |
| Your local values panel (N6) | Second |
| Gate tracker with the prepared demo submissions; contribution log; version timeline | Second |
| Contribution wizard with browser Gate 1 checks and package export | Third |
| Hosted upload with automatic Gates 1-4 | Future (a hosted service) |

## 5. Visual system

- **Visual direction:** an open decision (§11). Options: bold modern product, premium data journalism, or official government. **Recommendation:** premium data journalism. It is beautiful on a projector and still reads as credible.
- **Two badge families, used everywhere:** Observed / Estimated / Assumed on inputs; Tested / Pre-registered / Not yet testable on results. One accent color is reserved for anything checked. This becomes our visual signature.
- **Takeaway titles:** every chart's title states its finding ("The model predicted Oregon within 18%"), never "Figure 3".
- **Motion with a purpose:** transitions show cause and effect. Moving the threshold slider lights up newly covered cities and refills the funnel. Never decoration alone.
- **Limits in the design:** "What this can't tell you" is a designed, always-visible element of the result screen.
- **Components first:** cards, badges, range bars, charts, the map and panels are built once as a small component library, and every screen reuses them.
- **Accessibility:** WCAG AA contrast; colorblind-safe palette; keyboard navigation; every chart has a "show as table" view.
- **Themes:** light and dark, both tested on a projector.

## 6. How it is built

- **Static site, precomputed results** (plan v4 Part II.1): the site never runs the model; it reads `results.json` and `audit_report.json`.
- **Charts from shared specifications:** Python writes each chart as a declarative specification (for example Vega-Lite). The browser renders it interactively, and the same specification renders to SVG for the publication. **Verify** that the chosen libraries are permissively licensed (required for dependencies).
- **Maps without a tile service:** state and city boundaries from Census TIGER/Line, drawn as SVG. No map service, no key, and the site works offline on a judge's computer.
- **Performance:** the first screen loads in under 2 seconds from `scripts/run.sh` on a laptop with no network.
- **One-click publication figures:** a build step exports every report figure, so the report is never out of date with the tool.

## 7. The research publication

Styled as an official research report, sharing the dashboard's palette and typography.

**Model & Assumptions Overview (≤25 pages)**

1. Summary for policymakers (1 page)
2. Research questions and hypotheses, with pre-registration dates
3. Arizona foundation study: laws, coverage, baseline, exposure
4. Multi-state evidence: states, roles, designs
5. Method: master equation, four steps, uncertainty
6. Results by scenario, with ranges
7. Validation: scoreboard, leave one state out, the California test, Arizona test
8. Limitations and appropriate use
9. Appendices: data provenance summary, assumption ledger, glossary

**Policy Scenario Comparison (≤4 pages):** scenario ranking table; what drives the differences; which assumptions matter most; what the tool cannot say.

## 8. The 15-minute finalist demo

| Minutes | Scene | Shows |
|---|---|---|
| 0-1 | A legislator's question: "What if Arizona extended the ADU law to every city?" Answer the question right away: a range, in plain words | Home, Result |
| 1-4 | Why trust it: evidence map, time machine, scoreboard | Evidence, Time machine, Scoreboard |
| 4-6 | Trace a number from the headline down to the Census file and its checksum | Trace this number, Check our work |
| 6-9 | Legislator levers: threshold 75,000 → 25,000; implementation at 50%; the funnel updates | Adjust, Funnel |
| 9-12 | Bring your own data: set a local fee value; then run the two prepared submissions through the four gates (one Accepted, one Rejected at Gate 1) | Your local values, Gate tracker |
| 12-14 | Open the sealed prediction and score it against data released after submission | Sealed predictions |
| 14-15 | What it cannot tell you; what comes next | Result, roadmap |

Rehearse failure cases (slow load, wrong slider, a check that fails) as plan v4 Part III.6 requires.

## 9. Demo video (≤5 minutes) and slide deck (≤30 slides)

**Video:** scenes 0-1, 1-4 (shortened), 6-9 and 12-14 of the demo; recorded from the real tool; captions on; viewable without an account.

**Deck outline:**

| Slides | Content |
|---|---|
| 1-3 | Title; the problem; the question legislators ask |
| 4-6 | Our approach in one picture: learn from states that reformed, prove on Arizona, run on any state |
| 7-10 | Arizona foundation study: laws, coverage, the 75,000 threshold |
| 11-14 | Multi-state evidence: evidence map; roles; why California is our test, not our foundation |
| 15-19 | Results by scenario, with ranges and drivers |
| 20-23 | Validation: scoreboard, leave one state out, the California test, Arizona test |
| 24-26 | The tool: screens and "Check our work" |
| 27-28 | The data entry tool and the four gates; another state |
| 29-30 | Limits; roadmap; team |

## 10. Tasks

| ID | Task | Due | Tier |
|---|---|---|---|
| V1 | Choose the visual direction (§11); dashboard mockups of Home, Scoreboard, Evidence map, Funnel, Trace this number | Nov 12 (CP1) | Core |
| V2 | Component library: cards, badges, range bars, chart theme, map | Nov 16 | Core |
| V3 | `results.json` schema and site skeleton reading it | Nov 14 | Core |
| V4 | Core screens wired to the draft results file | Nov 26 (CP2) | Core |
| V5 | Chart specifications shared with the publication; figure export | Nov 30 | Core |
| V6 | Second-tier screens (time machine, sealed predictions, compare, Arizona check, add data, version timeline, local values) | Dec 4 (CP3) | Second |
| V7 | Usability test with one non-technical person and, if possible, one legislative staffer; fix the top three problems | Dec 2 | Core |
| V8 | Publication template and both documents drafted | Dec 10 | Core |
| V9 | Deck and video | Dec 13 | Core |
| V10 | Projector and offline check; accessibility pass | Dec 13 | Core |
| V11 | Gate tracker, contribution log and version timeline screens; prepare and test the two demo submissions | Dec 4 | Second |
| V12 | Contribution wizard: slot templates, browser Gate 1 checks, package export | — | Third |

## 11. Open decisions

1. **Visual direction:** bold modern product, premium data journalism (recommended) or official government.
2. **Publication format:** LaTeX, sharing the plan's typesetting (recommended), or a web-first report.
3. **Chart and map libraries:** declarative specifications shared by dashboard and report (recommended), checked for permissive licenses.

## 12. Risks

| Risk | Mitigation |
|---|---|
| Design polish eats model time | Visual direction fixed at CP1; component library first; screens reuse components |
| Beauty hides limits | Limits are a designed, always-visible element; reviewed in the usability test |
| Dashboard and report disagree | One results file, one figures register, figures exported from the same specifications |
| Demo fails live | Offline-capable static site; rehearsed failure cases; recorded backup of each scene |
| Too many screens | Core is eleven screens built from shared components; Second and Third tiers are cut first |
| Users think entered values change the model | "Your values" ribbon and side-by-side "Our estimate"; the inputs/evidence split explained in one sentence on both entry points |
| A demo submission behaves unexpectedly live | Both run end to end before the finals; recorded backup of the gate tracker scene |
