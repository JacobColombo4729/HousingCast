# Direction options: Option D checked against the requirements, a refined Option D, and Plan E

November 15, 2026 · Analysis for the team to discuss. **No decision is recorded here.** The decision log is unchanged.

## How to read this note

- **Requirements** are quoted only from `docs/challenge-requirements/challenge_requirements.yaml`, by ID. Where the Handbook says more than the YAML quotes, this is noted as a gap in the YAML; it is not treated as a requirement.
- **Source claims** cite a reference ID from `docs/references/references.yaml` and a page. Page numbers are the PDF page count (what a viewer shows), not printed page labels; for web captures they match the "n/N" footer.
- **Our assumptions** are marked *Assumption* and are not supported by a source.
- **Option D** means option D as written in `docs/audit/OPTIONS_NOTE_2_2026-11-11.md` (locked; read only).
- **Ratings:** **within** (meets the requirement as written), **at risk** (could meet it, but the current wording or plan leaves a gap a judge could find), **outside** (does not meet it as written).
- **Time available** (*Assumption:* working days from Monday, November 16, with November 26–27 off): about 10 working days to the December 1 full requirements review, 17 to the December 10 feature freeze, and 21 to the December 16 deadline (`key_dates.submission_deadline: 2026-12-16 23:59 ET`). The December 1 and 10 dates are our own milestones in `status.yaml`, not challenge dates.

---

## Q1. Has Option D drifted?

### Short answer

Partly. Option D's scenario mapping is literally correct: it maps rung 3 to Scenarios 4 and 5, not to Scenario 2. The drift is in three places around it:

1. **Rung 3 is justified by the team's commercial intention, not by a requirement.** "Townhome and courtyard developments, about 30 to 100 homes" are not "2–6 dwelling units on parcels currently restricted to single-family use" (SCN-2). Yet Option D's title calls the whole ladder "missing middle across scales". A judge reading the tool could take rung 3 as our Scenario 2 answer.
2. **Parking and fee effects only reach the ladder, while the scenarios cover all new housing.** SCN-4 is about parking "for new residential development". SCN-5 applies to fees "per unit". SCOPE-3 requires results "aggregated to the state level". If those two scenarios are computed only for rungs 1–3, the statewide total leaves out single-family subdivisions and larger apartment buildings. Those are most of what gets permitted.
3. **The effort doesn't fit the calendar.** Option D's 18–24 working days exceed the roughly 17 left before the feature freeze.

### Finding by finding

| # | Part of Option D | Requirement (exact words, ID) | Rating | Why |
|---|---|---|---|---|
| 1 | Rung 3: "Townhome and courtyard developments, about 30 to 100 homes", mapped to "Scenarios 4 and 5 (parking, fees); the commercial audience" | SCN-2: "Model the effect of allowing 2–6 dwelling units on parcels currently restricted to single-family use, with building heights up to three stories." | **Within** for the mapping; **at risk** for the labelling | The note maps rung 3 to Scenarios 4 and 5, which is correct. But 30–100-home developments are subdivisions or site plans, usually on land that isn't one single-family parcel. They are not what SCN-2 measures. The title "missing middle across scales" invites a judge to read them as our Scenario 2 answer. |
| 2 | Rung 3 as the main vehicle for Scenarios 4 and 5 | SCN-4 (YAML): "Specify assumptions about developer-provided parking in the absence of mandates." SCOPE-3: "…at least three of the five benchmark policy scenarios … aggregated to the state level." SCOPE-2: baseline "models housing production under the current regulatory and economic environment" | **At risk** | The parking and fee scenarios change the cost of *all* new homes. A statewide change computed only for ladder projects undercounts, because it omits single-family detached homes and 5+ unit apartments. It also makes the baseline (all housing production) and the scenario (ladder projects only) measure different things, which is a JUDGE-M4 "Internal consistency" problem. |
| 3 | Rung 2: duplex to sixplex on a single-family lot, up to three stories | SCN-2 (above) | **Within** | This is the scenario as written. |
| 4 | Rung 2 baseline in Arizona | SCOPE-2 (baseline under "the current regulatory … environment") | **At risk** | Arizona already requires some middle housing. R22 p2 summarises A.R.S. §9-462.13 as "duplexes through fourplexes and townhouses on single-family lots within a mile of the central business district and in 20% of new developments over 10 acres (due Jan. 1, 2026)", alongside a 75,000-population threshold. R22 is a commercial secondary source, and the city-size threshold is hard to attribute from its table layout; G3, the bill text, is still to get. The baseline must include this current law, or Scenario 2 double-counts homes that are already legal. |
| 5 | Rung 1: ADUs | SCN-1: "Model the effect of allowing one ADU on parcels with existing single-family buildings. Assume detached and semi-detached ADUs of at least 600 square feet are allowed, and no additional parking is required." | **Within**, with the same baseline caveat | R22 p2 summarises A.R.S. §9-461.18 as "One attached and one detached ADU per single-family lot" in larger cities. The baseline should reflect it. |
| 6 | "A 50% fee cut lowers costs by $25,000 a home" | SCN-5: "For comparability across submissions, Teams should assume development fees total $50,000 per unit across all major fee categories." | **Within** | $50,000 × 50% = $25,000. Local Arizona fee schedules can be a sensitivity case, but not a replacement. |
| 7 | "Builders provide spaces that pay for themselves" | SCN-4 (above) | **Within** in principle; **at risk** on parameters | It answers the question asked. But it needs a stated rule, cited costs, and the lender-parking point. R1 p6: "lenders have historically required high parking ratios". R5 p11 is for *structured* parking: "$29,000 in Phoenix" per above-ground space. Small infill projects mostly use surface parking, which costs mainly land. JUDGE-M2 "Validity of parameter choices" applies. |
| 8 | Transit "possible later" | SCOPE-3 (at least three of five) | **Within** | Four scenarios exceed the minimum. |
| 9 | Results "by county and city type, not by lot" | SCOPE-1: "…should aggregate them to the state level." AVOID-1: "State- or region-level breadth and policy relevance will be prioritized over parcel-level granularity." | **Within** | |
| 10 | Results "in homes a year and over five years" | SCOPE-4: "Teams should assume a five year time horizon." | **Within** | |
| 11 | The outcome is called "homes" | SCOPE-5: "…may choose the housing outcome they model (e.g., permits, starts, completions, or housing stock growth), but must clearly define and justify that choice." | **At risk** | Option D never says which outcome. The calibration data (Census permits, city ADU permits) points to **permits**. That should be stated and justified. |
| 12 | Ranges from input uncertainty; drivers; an ADU findings section | SCOPE-6 (changes vs baseline; drivers; sensitivity; "What the model cannot tell policymakers"). AVOID-4: "…estimates, ranges, or sensitivity analyses rather than single-point forecasts" | **Within** as planned | |
| 13 | Harvard GSD cost breakdowns as an input | AVOID-3, DATA-7 ("Ideally, datasets … free of use restrictions"); JUDGE-M2 | **At risk** | R1 is a graduate studio chapter. Its pro formas are "meant for illustrative purposes only" and are set in Cambridge, MA and Burlington, VT (R1 p16–17). Its tables are images, not data. It is a framework, not an Arizona parameter source. |
| 14 | City impact-fee schedules as inputs | DATA-1: "…an automated data acquisition process that retrieves all required datasets from their authoritative source…" | **At risk** | Fee schedules are PDFs. Using SCN-5's fixed $50,000 avoids the problem for the scenario; local schedules would be a documented manual extra. |
| 15 | Arizona only | JUDGE-P4: "…ability to apply their methodology to states with less complete data will be judged more favorably…"; JUDGE-R3: "ability to plug in alternative datasets" | **At risk** | Option D's cost inputs are Arizona-specific and its calibration leans on city ADU records. There is no stated path to a state with thinner data. |
| 16 | No machine learning; a line-by-line cost model | AVOID-2; JUDGE-T1 ("Assumptions, model architecture, and logic are clearly defined and interpretable") | **Within** and a strength | This is where 30% of the score sits. |
| 17 | Effort 18–24 working days | DEL-1: "It must be functional, not a mockup." | **At risk** | About 17 working days remain before the December 10 freeze, and about 21 before the deadline. The upper half of the estimate misses the freeze. |
| 18 | "The commercial audience" (rung 3) | No requirement | **Outside** (not a requirement) | This is a team intention. It is legitimate for life after the competition, but it shouldn't decide competition scope. |

**A gap in the YAML (to propose, not to change here).** The YAML's SCN-2 entry quotes only the first sentence of Scenario 2. The Handbook (p.2–3) goes on: "This scenario reflects the 'gentle density' reforms (e.g., townhouses, 2–6-unit multifamily buildings)…". It also lets teams assume that setback and lot coverage rules don't constrain 2–6 units. That text affects how townhouses are treated, so it is worth proposing as an addition to the YAML. Even with it, townhouses count under Scenario 2 only as 2–6 units on a parcel currently restricted to single-family use, not as 30–100-home developments.

**What the framework says.** R1 defines missing middle as building types: "duplexes, triplexes, fourplexes, townhouses, and small courtyard apartments" (R1 p5). It also proposes "as of right" pre-approval of "duplexes, triplexes, fourplexes, townhouses, and courtyard apartments" (R1 p8). Townhouses and courtyard buildings fit the framework; a 30–100-home development of them is a site-scale project. The framework therefore supports rung 3's building types, but not its project size.

---

## Q2. Two options

Both options keep cost at the center ("does it pencil?"), keep the ADU work, and stay at state level. They differ in what the core engine is.

### Option D refined (the smallest changes that fix the findings)

**For a judge (summary).** HousingCast asks a simple question for each kind of new home in Arizona: does a typical project cover its costs at local rents and prices? Each policy changes named costs or makes a home type legal. The tool counts how many more homes would be permitted over five years, statewide and by county, with a range.

**What changes from Option D:**

1. **Rename and re-scope rung 3.** It becomes "other new housing": single-family detached homes and 5+ unit apartments. It is no longer described as missing middle. Its only job is to carry the parking and fee scenarios across *all* new residential development (finding 2). It uses two simple prototypes rather than 30–100-home site plans.
2. **Put current Arizona law in the baseline:** the ADU law (§9-461.18) and the middle housing law (§9-462.13), once verified against the bill text (G3). Scenario 2 then measures only the increase beyond current law (finding 4).
3. **Declare the outcome: building permits, in units.** The justification: it matches the Census Building Permits Survey and the city ADU records we calibrate against, and it is the earliest observable sign of production (finding 11).
4. **Use R1 as the framework and R3 as the template, not as Arizona numbers.** R3's prototypes give the structure: unit sizes, parking per unit, and "Total impact fees, connection, and capacity charges of $40,000/unit" (R3 p5). Arizona values come from data we hold (findings 13 and 14).
5. **Bracket the step from "pays off" to permits with the uptake evidence we have** (see the evidence below), and report a range rather than a single calibrated share.
6. **Cut scope to fit the freeze.** No transit. A short ADU findings section (about one page in DEL-6, not a chapter).
7. **Add a plug-in note for JUDGE-P4.** All inputs sit in one parameters file. A state with thinner data can run on national defaults (Census permits, ACS rents, SCN-5's fixed $50,000 fee).

**Scenarios modelled (statewide, by county and city type):** baseline, SCN-1 ADU, SCN-2 middle housing (2–6 units, up to three stories), SCN-4 parking, SCN-5 fees, and combinations of them (the policy interactions).

**Requirement mapping:**

- SCN-1 through rung 1; SCN-2 through rung 2; SCN-4 and SCN-5 across rungs 1–3.
- SCOPE-1 to SCOPE-6.
- AVOID-1, AVOID-2 and AVOID-4.
- JUDGE-T1 to T5 (a cost model explained line by line).
- JUDGE-M1 (economic logic).
- JUDGE-P1 and P2 (drivers and the assumptions that matter).

**Remaining risks:**

- JUDGE-P4 is only partly met, because Arizona is the only state shown.
- The step from feasible to permitted rests on a thin evidence base.
- The parking parameters for surface parking.
- The schedule: still tight (below).

**Value after the competition.** High for the original audience. The per-project "does it pencil?" calculator for rungs 1–2 is the product a small developer, a nonprofit or an apartment association would use. R3 p7 notes that construction costs are "a barrier to entry for aspiring developers without any recent experience", which a shared cost table helps with. ShortStack (W2, R11) shows a market for a replicable middle-housing product.

**Supporting references, by Harvard GSD category:**

- **PK:** R5 p11 ($29,000 per above-ground structured space in Phoenix); R5 p32 (Phoenix minimum 1.5 spaces per apartment unit); R1 p5–6.
- **LOT / COV:** R28 p4 (Houston cut the minimum lot size from 5,000 to 3,500 sq ft in 1998 and allowed lots down to an average of 1,400 sq ft); R1 p6–7.
- **FAR:** R7 p2 (Portland: four units on most lots, six with affordability; a sliding FAR scale).
- **BC:** R3 p10–13 (3+ unit buildings fall under the costlier commercial code; Memphis and North Carolina reforms); R1 p8; R6 p2–3.
- **DR:** R21 p5 (Arizona zoning applications: 30 days to completeness, then 180 days to decide); R22 p1–3.
- **DEV:** R3 p3, p8–9; R1 p14.
- **PEN:** R3 p10 (most prototypes don't pencil; the for-sale duplex does best); R3 p12 (the effect of an impact-fee cut on IRR); R1 p22 (rents would have to rise 159% to 382%).
- **PPP:** R8 p3 (Portland's SDC and HOLTE programs).

**Uptake evidence for the step from "pays off" to permits** (source claims):

- Portland permitted "over 1,400 ADU and middle housing units between August 1, 2021 and June 30, 2024 in single-dwelling zones" (R8 p2).
- Minneapolis approved "65 duplexes and 20 triplexes" from January 2020 to June 2022 (R2 p5).

These bracket a strong and a weak response to similar legalisation. Our Mesa and Tempe ADU records add the Arizona ADU point.

**Missing evidence:**

- The bill text of the Arizona middle housing and ADU laws (G3).
- Arizona construction costs per square foot by building type. Census permit values are a proxy; *Assumption:* they are usable after dividing by units.
- Surface-parking costs.
- A sourced range for the share of feasible projects that get built.
- Terner Labs simulator runs for Phoenix, Tucson and Flagstaff (W3), as an outside check.

**Data needs:**

- **Held:** Census permits by place (West and Midwest), ACS rents and values, the Gazetteer, Arizona city data, Mesa and Tempe ADU permits.
- **To get, free:** Freddie Mac mortgage rates and HUD Fair Market Rents.
- **To get, documents:** G3.

**Feasibility** (*Assumption:* rough working days):

| Work | Days |
|---|---|
| Cost engine with five prototypes | 5–6 |
| Baseline with current law | 1–2 |
| Uptake bracket and calibration | 3–4 |
| Statewide totals and ranges | 2–3 |
| Dashboard | 3 |
| Write-up | 2 |
| **Total** | **16–20** |

- **By December 1:** the engine and the baseline exist, and the requirements review can run against real outputs.
- **By December 10:** reachable only at the low end of the estimate.
- **By December 16:** reachable, with little slack.

**Reuse:**

- The ADU ingest (`src/housing_model/ingest/adu_permits.py`), the Census permit downloads, the dashboard server and mock-up, and the provenance and references tooling.
- The test suite and agents.
- The Option D write-up structure.

### Plan E (from scratch): "What moves Arizona's housing production, and why"

Designed in the order you asked: (a) requirements and weights, (b) taking it to real projects after the competition, (c) the references by Harvard GSD category.

**For a judge (summary).** HousingCast starts from what Arizona actually permits each year: how many homes, of what building type, in which county. It then shows how each policy changes the cost or legality of building each type, and what that does to permits over five years, with a range. Every step is one line of arithmetic, linked to its source. The same tool runs for any state using national data alone. Arizona is the worked example with richer local data.

**(a) Built around the requirements and weights:**

- **Production backbone (SCOPE-2, SCOPE-3, SCOPE-5).** The baseline is Census Building Permits Survey units by county and structure type (1, 2, 3–4, 5+), projected five years with a range. The outcome is permits, defined and justified the same way as in D refined. Every scenario changes the *same* totals, so the baseline and the scenarios are consistent (JUDGE-M4).
- **Two kinds of scenario mechanics, each a few lines:**
  - **Cost scenarios (SCN-4, SCN-5, and the state-specific one):** a policy changes the cost per unit for each structure type, using the same prototype cost tables as D refined. For example, SCN-5: $25,000 off a cost per unit taken from Census permit value per unit. Permits respond through one documented response range. *Assumption:* a supply-response range from the literature, which is **not yet among our references** (see missing evidence).
  - **New-type scenarios (SCN-1, SCN-2):** eligible single-family parcels (by county, from ACS housing counts) × the share where the prototype pencils × an uptake rate bracketed by Portland and Minneapolis (R8 p2, R2 p5) and Mesa and Tempe. *Assumption:* parcel counts come from ACS single-family detached units, not parcel files. This keeps to AVOID-1.
- **A state-specific scenario (SCOPE-7): faster permitting.** Arizona has legislated deadlines: refunds of review fees when a city misses its own published time frame (R22 p1–3), and the 30- and 180-day zoning clocks (R21 p5). R25 gives the only causal estimate in our references of what permitting costs: preapproved land sells at a 50% premium, "$48 per square foot … approximately 36 percent of construction cost", and preapproval raises completion within four years by 10 percentage points (R25 p1, p4). That is Los Angeles, so it would be an upper bound here, stated as such. It is optional, done only if time allows.
- **Transparency (30%):** a "lever card" for each of the nine Harvard GSD categories, saying for each whether it is **modelled, a sensitivity only, or not modelled**, and why. This answers JUDGE-T2 ("what data was available in that state, what data was used") and JUDGE-P3 ("What the model cannot say") in one visible place.
- **Replicability (25%) and JUDGE-P4:** a national default mode (Census permits by county, ACS, SCN-5's fixed $50,000) runs any state, and Arizona adds local layers. The demonstration is one thin-data state run on defaults alone. *Assumption:* the Census county permit files cover all states; this needs a check.
- **Usability (20%):** one comparison screen, with the baseline against each scenario and pairs of scenarios, by county. This addresses JUDGE-U2 ("Ease of scenario comparison").
- **Methods (15%) and Policy (10%):** feasibility from R3's structure; financing rates as a sensitivity, because the checkpoint discussion asked whether fees matter less than financing. R4 p3 and R3 p8 describe financing as a binding barrier for small projects.

**(b) After the competition.** The same cost tables power a site-level "does it pencil?" calculator for duplex to sixplex and townhouse rows, the product described in D refined, built in phase 2 without changing the engine. The county production view is what a state agency or an apartment association would watch. The lever cards turn into a checklist for a city deciding which reform to try first. The Terner Labs simulator (W3) covers Phoenix, Tucson and Flagstaff and is a natural outside check or partner reference. Cascadia Partners' statewide middle housing feasibility work (W1) is the closest professional equivalent and a model for the deliverable.

**(c) References by Harvard GSD category, and how Plan E uses each:**

| Category | References (page) | Role in Plan E |
|---|---|---|
| PK Parking | R5 p11, p32; R1 p5–6; R3 p5 (parking per unit by prototype) | Modelled (SCN-4) |
| LOT Minimum lot size | R28 p1, p4; R1 p6–7 | Lever card; townhouse prototype; not a scenario |
| COV Lot coverage and setbacks | R1 p7 | Lever card; not constraining in SCN-2 (Handbook text, see the YAML gap) |
| FAR Floor area and density | R7 p2; R8 p2–3; R2 p5 | Modelled through SCN-2 legality and uptake |
| BC Building code | R3 p10–13; R6 p2–3; R26 p10 | Cost premium for 3+ units in the prototypes; lever card for single-stair |
| DR Development review | R21 p5; R22 p1–3; R25 p1, p4; R2 p11 | State-specific scenario (optional) |
| DEV Developer pool | R3 p3, p8–9; R1 p14; R4 p3; R11 p1; W2 | Lever card; audience for phase 2 |
| PPP Public-private partnership | R12 p3 (Oregon LIFT); R13 p2 (Portland bond: 1,859 affordable homes); R8 p3 | Lever card; not modelled |
| PEN Making it pencil | R3 p2, p10, p12; R1 p16–22; R27 p1–2 (fee deferral); W1; W3 | The cost core; fee deferral and financing as sensitivities |

**Risks:**

- **The supply-response range has no source yet.** This is the biggest risk: if no defensible range turns up, the cost scenarios rest on an assumption, which is a JUDGE-M2 risk.
- **ACS counts stand in for parcels,** which is coarse. It is fine for AVOID-1, but it needs stating.
- **It moves further from the team's "developer pro forma" picture.** The pro forma remains, but as a translator rather than the headline.
- **It is new framing late in the schedule.**

**Missing evidence:**

- Housing supply response to cost (elasticity) estimates.
- Arizona statute text (G3).
- Confirmation that the Census county permit files cover all states.
- Terner simulator runs (W3).
- Surface-parking costs.

**Data needs:** the Census Building Permits Survey *county* files (national, free; the place files we hold are West and Midwest only), ACS (held), the Gazetteer (held), Mesa and Tempe ADU records (held), and Freddie Mac rates (free).

**Feasibility** (*Assumption:* rough working days):

| Work | Days |
|---|---|
| Backbone and baseline | 3 |
| Prototype cost tables | 3–4 |
| Scenario mechanics | 3 |
| Uptake bracket | 2 |
| Lever cards | 1 |
| National default run plus one thin-data state | 1–2 |
| Dashboard | 3 |
| Write-up | 2 |
| **Total** | **18–20** |

The core without the optional state-specific scenario and without the second state is about 14–16.

- **By December 1:** the backbone, baseline and two scenarios exist.
- **By December 10:** the core fits.
- **By December 16:** reachable with the optional items.

**Reuse:** the same as D refined. Census permits, ACS, the Gazetteer and the Arizona city data are already the backbone. The ADU ingest feeds the uptake bracket. The dashboard, provenance, references, tests and agents all carry over.

---

## Side by side

| | Option D (as written) | **Option D refined** | **Plan E** |
|---|---|---|---|
| Rung 3 / SCN-2 | At risk (labelling) | Fixed: renamed "other new housing" | Not applicable: structure types, not rungs |
| Parking and fees across all new housing (SCOPE-3, SCN-4) | At risk | Fixed through rung 3 prototypes | Fixed by design (production backbone) |
| Current Arizona law in the baseline (SCOPE-2) | Not addressed | Yes | Yes |
| Outcome defined (SCOPE-5) | No | Permits | Permits |
| Scenarios | 4 | 4 | 4, plus 1 optional state-specific |
| JUDGE-P4 (thin-data states) | At risk | Partly (a parameters note) | Strong (a national default run) |
| Transparency (30%) | Strong | Strong | Strongest (lever cards plus one-line steps) |
| Replicability (25%) | Medium | Medium | High |
| Biggest evidence gap | Arizona cost inputs | Feasible-to-permitted share | Supply-response range |
| Value after the competition | High | High (the calculator is the core) | High (the calculator is phase 2 on the same tables) |
| Effort (working days, estimate) | 18–24 | 16–20 | 18–20 (core 14–16) |
| Fits the December 10 freeze | Unlikely | Only at the low end | Core fits |

## Recommendation (with uncertainty)

**Lean towards Plan E, with D refined's per-project calculator kept as the planned next phase.** The confidence is moderate.

**Why:**

- It fixes the two real drifts (rung 3 and statewide aggregation) by design rather than by patching.
- It scores better on the two heaviest criteria (Transparency 30%, Replicability 25%) and on JUDGE-P4.
- Its core fits before the freeze.

**What would change this:**

- **The deciding check, about two days:** whether we can source a defensible supply-response range for Plan E's cost scenarios. If we can't, Plan E's cost scenarios rest on an assumption, and D refined is the safer choice, because its feasible-to-permitted step is at least bracketed by observed uptake.
- **The team's weighting.** If the team weighs the commercial pro forma product above competition fit, D refined keeps that at the center, and the gap in score is probably small.
- **Calendar slippage.** Both estimates are rough, and neither has slack for a second state *and* the state-specific scenario.

**Before choosing, either way:**

1. Get the Arizona statute text (G3) and confirm the baseline law.
2. Run the Terner Labs simulator (W3) for Phoenix and Tucson on a duplex and a fourplex, and record the inputs and outputs in `docs/references/notes/` as an outside check.
3. Propose adding the rest of the Handbook's Scenario 2 text to the YAML.
