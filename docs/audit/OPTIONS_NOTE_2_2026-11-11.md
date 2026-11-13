# HousingCast: directions after the November 11 checkpoint

November 11, 2026 · For the team's decision by Friday, November 13, and the meeting with the ASU real estate mentor · Entry due December 16 (about 24 working days)

This note stands on its own. It draws on the November 11 checkpoint discussion and on what the project holds today. The status audit (`STATUS_AUDIT_2026-11-11.md`) and the audit-based options note (`OPTIONS_NOTE_2026-11-11.md`) are unchanged; this note adds the team's intentions and proposes a fourth option. Effort figures are **rough estimates**.

## 1. What the team said it wants

The discussion converged on five intentions:

1. **Show what moves the needle, with traceable evidence.** The tool should help decision makers see which policies work, which don't, and how they interact. It should not claim to solve the housing problem. "This doesn't move the needle" is a valid finding.
2. **Cost is how policy turns into homes.** A builder, small or large, builds when the project pays for itself (when it "pencils"). Policies change costs and revenues. National conditions (interest rates, labor, materials) and local rules (fees, parking, permitting time) both feed into that.
3. **Look beyond ADUs.**
   - ADU owners are individual homeowners. They don't decide the way developers do, so ADU outcomes are hard to predict.
   - Some ADUs never become homes: they end up as offices or guest rooms.
   - Missing-middle projects (townhomes, courtyard apartments, multiplexes) deliver rental housing, involve larger investments, and draw on more research. That includes a Harvard Graduate School of Design study with project cost breakdowns.
4. **Policies interact.** Two modest policies together may matter more than either alone. Knowing which pairs reinforce each other is useful even without a precise count.
5. **Value beyond the competition.** Possible users include the apartment association, nonprofit developers using public money, and smaller firms without in-house data teams. Validate with real users before building too far.

**Constraints raised by the lead developer:**
- **Five fixed scenarios.** The challenge sets five scenarios; at least three must be covered.
- **ADUs are expected.** The judges likely expect ADU work, and most teams will focus on it.
- **Combining is hard.** Combining scenarios is difficult because they overlap.

### Two facts that shape every option

- **The challenge's missing-middle scenario is small buildings: 2 to 6 homes on lots now limited to one house, up to three stories.** The 30 to 100-unit townhome and courtyard developments discussed fall outside that definition. They connect to the challenge through the **fee** and **parking** scenarios instead.
- **The Arizona ADU test is no longer blind for Mesa and Tempe.** Their 2025 counts have been seen. Any option that keeps ADUs needs an honest way to use that data.

## 2. The options, with the intention behind each

**A. Stay ADU-led (the current plan).**
- **Intention:** learn from places that already reformed, then predict Arizona.
- **What it means:** model how local conditions shaped each place's response to an ADU reform, using evidence states (Oregon, Utah, Washington and others), and test on California.
- **Strengths:** a clear research story; work is already done.
- **Weak against the meeting's intentions:** it leans on homeowner behavior, and ADU permit data for the training states isn't held yet.
- **Estimate:** 18–25 working days.

**B. Full pivot to 30 to 100-unit projects.**
- **Intention:** a tool with commercial value in the larger development market.
- **What it means:**
  - Build a cost model: rent, debt costs, land, labor and materials.
  - Check it against projects that broke ground and ones that didn't.
  - Measure how much each policy shifts the number of projects that pay off.
- **Strengths:** strongest fit with intentions 2 and 5.
- **Weaknesses:**
  - It covers only the fee and parking scenarios well, since projects of this size aren't the challenge's missing middle.
  - It needs cost and project data the project doesn't hold.
  - It leaves out the ADU work.
- **Estimate:** 20–30 working days plus data risk.

**C. ADUs learned from reforms, plus a simple cost layer.**
- **Intention:** keep the research, add economics.
- **What it means:** option A's ADU model, plus a simple cost calculation for fees, parking and middle housing.
- **Strengths:** the broadest coverage.
- **Weaknesses:** two methods to build and explain; the cost layer is secondary, which undercuts intention 2.
- **Estimate:** 17–26 working days.

## 3. Proposed fourth option

### D. "Does it pencil?": missing middle across scales, with ADUs as the real-world check

This builds on the lead developer's idea of a missing-middle project with an ADU tie-in. It changes one thing about that idea. The ADU work doesn't stay a side chapter; it becomes **the evidence that the cost model predicts real building.**

**One transparent cost model for a ladder of project types,** with the same inputs at every scale:

| Rung | Project | How it connects to the challenge |
|---|---|---|
| 1 | ADU on a single-family lot | Scenario 1 (ADUs) |
| 2 | Duplex to sixplex on a single-family lot, up to three stories | **Scenario 2 (missing middle), as the challenge defines it** |
| 3 | Townhome and courtyard developments, about 30 to 100 homes | Scenarios 4 and 5 (parking, fees); the commercial audience |

**How it works:**
1. **The cost model.** For each rung and each Arizona city or county, the model asks whether a typical project covers its costs at local rents and values. Inputs:
   - land, construction and soft costs;
   - fees, parking and financing;
   - local rents and home values.

   Every input has a cited source and a range.
2. **Policy effects.** Each policy changes named inputs:
   - a 50% fee cut lowers costs by $25,000 a home;
   - lower parking minimums remove spaces that don't pay for themselves;
   - legalizing 2 to 6 homes makes rung 2 possible on lots where it wasn't.

   The model counts how many more projects pay off. **Combined policies run through the same calculation, so interactions come out naturally, without simply adding results.**
3. **From "pays off" to permits.** Not every project that pays off gets built. The share that does is estimated from real outcomes:
   - **ADUs in Arizona:** Mesa, Tempe, and Phoenix, Tucson and Queen Creek once records arrive.
   - **Middle housing in Oregon and Portland:** HB 2001 and Portland's Residential Infill Project, both already in the reform-event table.
   - **Census permits for 2-unit and 3–4-unit buildings by city.** These are already downloaded and include reported construction value, a free local cost signal.

   This is the ADU tie-in. Because the Mesa and Tempe data have been seen, they are used **openly to calibrate** this step, not as a blind test.
4. **Statewide results.** Results are given in homes a year and over five years, against the no-change baseline, with ranges from uncertainty in each input. They are reported by county and city type, not by lot. The challenge marks down lot-level precision.
5. **An ADU findings section.** It covers:
   - what happened after HB 2720;
   - what other states learned;
   - why ADU uptake is harder to predict than developer projects;
   - how the ADU and missing-middle results compare.

   This answers "here's what's going on with ADUs and how it compares to our project".

**Why D fits the team's intentions:**
- **Cost at the center (intention 2), stated plainly.** A cost model can be explained line by line. That suits transparency (30% of the score) and avoids "opaque machine learning", which the challenge marks down.
- **Interactions (intention 4).** Combined policies come out of the cost model directly.
- **Covers four of five scenarios:** ADUs, missing middle, parking and fees. Transit can be added later with the same engine and free transit-stop data.
- **Parking "built anyway".** The challenge asks how much parking builders would provide without a minimum. The cost model answers that directly: builders provide spaces that pay for themselves.
- **"Doesn't move the needle" is a reportable result (intention 1).** For example, the model can show whether a fee cut matters less than financing costs.
- **Uses the ADU work and the dashboard,** and serves the commercial audience at rung 3 (intention 5).

**What D drops or demotes:**
- The multi-state causal forest becomes a later extra, not the core. That removes the project's biggest data blocker: ADU permit data for the training states.
- The current hypotheses need a dated revision in the decision log.
- The top three hypotheses would be:
  1. Each policy changes project feasibility by a measurable, ranked amount.
  2. Some policy pairs reinforce each other.
  3. Feasibility predicts where small multi-unit buildings and ADUs actually get permitted.

**Main risk:** free, keyless Arizona cost inputs. Candidates to check in the first two days:
- Census permit construction values (held).
- ACS rents and home values (held).
- Freddie Mac mortgage rates and HUD Fair Market Rents (free downloads).
- City impact-fee schedules (public documents).
- The Harvard Graduate School of Design cost breakdowns, whose terms of use need checking.

If these fall short, D falls back to option C with the cost layer built first.

**Estimate:** 18–24 working days.
- Cost engine and inputs: 6–8.
- Calibration against ADU and middle-housing outcomes: 4–6.
- Statewide totals and ranges: 3–4.
- Dashboard: 3–4.
- Write-up: 2.

## 4. Side by side

| | A | B | C | **D** |
|---|---|---|---|---|
| Scenarios covered (of 5) | 3 | 2 well, 1–2 partly | 4 | **4** (transit possible) |
| Cost at the center | No | Yes | Partly | **Yes** |
| Policy interactions | Hard | Natural | Partly | **Natural** |
| Uses the ADU work | Fully | Little | Fully | **As calibration and a findings section** |
| Biggest data need | Training-state ADU permits | Cost and project data | Both | Arizona cost inputs |
| Easy to explain to judges | Medium | High | Medium | **High** |
| Value beyond the competition | Low | High | Medium | **High** |
| Effort (estimate, working days) | 18–25 | 20–30 | 17–26 | **18–24** |

## 5. Before Friday

1. **Check D's cost inputs (two days).** Can we source, for free and without an account, land, construction, fee, parking and financing inputs for Arizona? Can we use the Harvard Graduate School of Design figures? The answer decides between D and C.
2. **Decide H3.** Record that Mesa and Tempe data have been seen, and how they will be used.
3. **Pick a direction and record it** in the decision log, with the top three hypotheses.

## 6. Questions for the ASU real estate mentor

- Which Arizona cost sources do developers trust for land, construction and financing?
- At which project sizes do fees, parking and financing matter most?
- Are records available of projects that were proposed but never built?
- Who would use a tool like this: the apartment association, nonprofit developers, cities?
- Does the ADU-to-missing-middle comparison interest the judges and legislators he knows?
