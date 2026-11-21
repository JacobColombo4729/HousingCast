# Priority queue

Everything the team plans to do, most important first, small tasks included. Larger tasks are broken into
numbered steps. Keep it current: update it in the same commit whenever a task is finished, added or
reprioritised, and place each new idea where it belongs by its importance and what it depends on (D-108,
D-149). Finished tasks are removed; the decision log keeps the record.

**What's next.** The task under **Next** is the answer to "What's next?": exactly one task, the first step
of the most important work that can start now. When it is done, the following step takes its place.

**Deadlines:** Dec 1 full requirements review · Dec 7 repository public · Dec 10 feature freeze ·
Dec 12 early submission target · **Dec 16, 11:59 pm ET submission deadline**

## Next

**E1, step 1: find how the $50,000 benchmark splits across the four fee categories in Arizona.** The
Handbook's fee scenario cuts development fees by 50% "across all major fee categories": planning,
environmental review, building and impact fees. Gather published Arizona figures for each category (Phoenix's
impact fee tables, R40, cover one; city fee schedules and fee studies for the others), each with its source.
Done when every category has a sourced figure or range for at least Phoenix, or is marked unsourced. *Claude,
Jacob checks the sources.*

## Essentials (Jacob, 2026-11-21)

What matters most right now. National-data states can keep wide ranges; **Arizona's estimates should be
tightened so they are more reliable**, with evidence, not by narrowing ranges by hand.

**E1. A fee cut that follows the challenge's scenario to the letter** (L4). *Claude, Jacob.*
1. Source the split of the $50,000 across planning, environmental review, building and impact fees in
   Arizona (the Next task).
2. A notebook: the four categories for Arizona, and where they differ in effect: the share that goes into
   land prices differs by fee type (R45, R46); planning and environmental review also cost time: in Los
   Angeles a 25% shorter approval time raised building by 11% to 26% (R51), a way to value the review
   categories beyond their dollar fee. Environmental review there means CEQA: a full Environmental Impact
   Report added about 504 days, lighter reviews none (R51). Check whether Arizona has any state review like
   CEQA (ask Mark Stapp); if not, say what the environmental review category means in Arizona.
3. Benchmark against Terner's Tucson forecast (R55): halving all four categories adds about 7% more
   multifamily homes, where fees are 3.1% of a $320,000 home (about $9,900, a fifth of the Handbook's
   $50,000). Compare our Pima County fee result, in our units.
4. The model: the categories in `config/parameters.yaml` and the state packs; the fee cut computed by
   category in `src/housing_model/scenarios.py`; tests; notebook 12 and `assemble.py` updated.
5. The dashboard: a dial for each category on the fee card; the fee lines on the Pro Forma; "How we
   calculated".
6. The write-ups and a decision-log entry.

**E2. Test the model on data it was not built from: the ADU blind test** (L5, D2). *Jacob, Claude.*
1. Ask Mark Stapp which Arizona cities covered by HB 2720 already allowed ADUs before it.
2. Choose three or four covered cities whose permit data no one has opened (candidates: Chandler, Gilbert,
   Scottsdale, Glendale) and the years to test.
3. Write the test, measure and pass mark into `config/preregistration.yaml` (ADU-CHECK) and fill the
   placeholders in `docs/guide/CORE_QUESTION.md` (which cities, what pass mark, by when).
4. Commit the model's predictions for those cities before anyone downloads their permits.
5. Get the permits (open data or records requests).
6. Compare and report the result, whichever way it comes out.

**E3. The supply response, which sets most of the fee cut's range** (L1, D3). *Claude, Jacob.*
1. A one-page brief from our references (R31 Saiz, R32 Baum-Snow and Han, R43, R44): which kind of estimate
   fits a five-year statewide forecast. Add the direct evidence on responses to a cost on building, which is
   what a fee is: inclusionary zoning cut building 28% in California (R52); in New York, a 20% cut in
   construction costs raises the floor area added by 2060 by 15%, about 0.75 per 1%, inside our 0.3 to 1.6
   range but over 40 years, not five (R54). Terner's Tucson fee result (R55) can be put in the same units
   using our builder room.
2. A person checks R31 and R32, and the rest of R29-R36 (D-112).
3. Ask Leah Brooks or Paavo Monkkonen the sharper question: is a metro-level, long-run response like Saiz's
   Phoenix 1.61 more fitting than a neighbourhood-level, short-run 0.3? (Expert question 4, task 9.)
4. Record the answer as a dated source; narrow the range only if the evidence supports it.

**E4. The land-price share, which rests on a handful of studies** (L2, D3). *Claude.*
1. Add it to the dashboard's "Which inputs move each result most" (`src/housing_model/assemble.py:295`,
   through notebook 12).
2. By fee type, within E1 step 2.
3. Ask a land economist (expert question 18).

**E5. Middle-housing uptake, which comes from out-of-state cities** (L3). *Claude, Jacob.*
1. Source Paavo's SB 9 evidence (about 20 projects in its first year, with an owner-occupancy rule) as
   support for the low end.
2. In a notebook, consider tying uptake to whether the typical project pays for itself in each county.
3. **The house already on the lot.** The 2-6 home project counts only the lot's land value
   (`small_building_rooms`, `src/housing_model/projects.py:383`), as if the lot were empty. Rollet (R54) finds
   the cost of replacing an existing building is the main brake on redevelopment. In notebook 11, test adding
   the existing house's value above its land, plus a sourced demolition cost, and see how the share of
   counties where a 2-6 home project pays changes. A decision before it enters the model.
4. Check whether Arizona's adopted building codes move buildings of 5 or more homes to the commercial code
   (the model prices 5-6 home buildings like 3-4); ask Mark Stapp.
5. Cross-check against broad upzonings elsewhere: Auckland's 2016 upzoning (about 21,800 more homes in five
   years, R35) as a high-end precedent, converted to homes a year per 1,000 newly eligible homes; Chicago
   (R34) and New York (R54: 9% of new capacity built in ten years on ripe parcels, about 3% under a uniform
   upzoning) as cautions that little gets built where prices are low, which supports the rule of the low
   rate where projects do not pay. Also Terner's Tucson forecast (R55): about 225 more homes a year on
   single-family lots under a six-home rule, roughly 2 a year per 1,000 single-family lots (an estimate from
   its parcel shares, to be checked), near our high end.
6. Update notebooks 6 and 12 and the parameters with what holds up.

Not essential, if time: public sentiment analysis (`planning/future_work.md`).

## Team decisions

Decisions only the team can make. Several tasks wait on them.

- **D1. Confirm the core question and its judging rules** (`docs/guide/CORE_QUESTION.md`, D-147); then
  task 13 follows. *Team.*
- **D2. The ADU blind test:** which cities, what pass mark, by when (E2). *Jacob, team.*
- **D3. The fee cut's two key inputs:** whether we stand behind the supply response (0.3 to 1.6) and the
  land-price share (0 to 0.8), and which experts to ask (E3, E4). *Team.*
- **D4. A fourth scenario, or stop at three.** Parking needs sourced inputs and how much parking builders
  would provide anyway (`planning/future_work.md`; P-20 in the decision log). Terner (R55) supplies that
  assumption (about 0.75 spaces a home, 0.5 near transit) and finds Tucson's largest gain after middle housing
  comes from removing parking minimums (35%). *Team.*
- **D5. The other 49 states:** keep, move or drop, after the demo (task 3). *Jacob, team.*

## Build before the freeze (December 10)

1. **F1. The judges' check** (Jacob's idea; the top new feature). The Audit tab (a blank placeholder after
   Pro Forma) and one command, that a judge runs to see the numbers hold up, built so the tests are not
   biased toward our numbers. *Claude, Jacob.*
   1. Two kinds of check, labelled: consistency (the screen shows what the model computed; the model
      rebuilds from raw public data) and reality (the model against things we did not build).
   2. Start from public data: download (`get_data.sh`), rebuild, compare with the screen.
   3. Check against outside sources: inputs against their published figures, with source and page; the
      baseline's backtest scores for every method, not only the winner; Terner's Tucson figures, with the gap
      reported, not explained away.
   4. Show what does not pass, in amber with a reason: the baseline's ranges held 64-75%, not 80%; the fee
      cut's ranking is not robust; the ADU rate comes from two cities.
   5. Prove the tests came first: git dates for each check and pass mark; say so where a check was written
      after results.
   6. Let the judge choose: any county, every step with its source; change any assumption and watch the
      results move.
2. **"Important design considerations" in the Research tab:** what shapes real outcomes beyond the model's
   numbers, and how the model treats each. *Jacob decides the wording; Claude drafts.*
   1. Neighbours' opposition and local implementation of state laws (Paavo Monkkonen; R53: about 80% of 199
      California cities planned most new housing in their least affluent neighbourhoods).
   2. "Poison pills" that block a reform in practice: owner-occupancy rules, parking, building codes; and
      the routes around them, such as stacked ADUs on hillside lots (W4).
   3. The building-code jump at 5+ homes.
   4. Fees as one lump sum, and the cost of delay in approvals.
   5. Broad against targeted upzoning, and land prices.
   6. Demand: most Americans aspire to a single-family home, and there is a stigma against middle housing.
3. **Demo of the other 49 states (D5).** The labels are in ("Limited sample", "Forecast, limited sample").
   *Claude, Jacob.*
   1. List which inputs are Arizona-only and which results they feed, for the hover text.
   2. Show the team, ending with: is the label enough?
4. **Research topics:** sections in the Research tab on residential infill, upzoning and AMI (area median
   income: what the new homes would cost as a share of local incomes). *Jacob, Claude.*
   1. Decide the scope and sources of each with Jacob.
   2. AMI: download HUD Income Limits (`scripts/get_data.sh`), then the rents and prices needed to pencil as
      a share of area median income, in a notebook (D-115).
   3. Residential infill and upzoning: what the model and the references already say, and what to add.
   4. Write the sections.
5. **Cash value against bond yields** (from Luke). Why put money into this rather than somewhere safe?
   Placeholders marked "Coming" are in Research's results and on the Pro Forma. *Jacob, Claude.*
   1. Decide the comparison with Jacob: for the developer, the typical project's return on cost against a
      Treasury or municipal bond yield; for the policymaker, the fees forgone per extra home against what
      the money would earn, or cost to borrow, in bonds.
   2. Download Treasury yields by script (public, free).
   3. A notebook, then the model, then fill the placeholders.
6. **F2. "What would it take?"** A reverse calculator: a legislator picks a goal and sees the fee cut that
   reaches it and its public cost per home; a developer sees the gap that keeps a typical project from
   paying for itself and what closes it. Every answer carries a range; best for the fee cut; one reform at a
   time. After E1 and D3. *Claude, Jacob.*
7. **Floor area ratio, next steps.** The dial (D-148, notebook 17) acts as a cliff because the model has one
   typical lot per county. *Claude, Jacob.*
   1. A person checks R50 (floor area per home).
   2. Consider a range of lot sizes per county, or city-level lots.
   3. Consider a cap on ADU size.
8. **Parking scenario,** only if D4 says yes (`planning/future_work.md`; `surface_parking_paving_cost_per_space`
   is still "To source"). Builders' parking without minimums: 0.75 a home, 0.5 near transit (R55). Culdesac
   (W5), about 760 homes on 17 acres with no resident parking, is the Arizona example; ask Culdesac for its
   construction cost per home and what it saved on parking. *Claude, Jacob.*

## Small, any time

9. **Update the expert questions** (`planning/expert_questions.md`): question 1 still quotes old uptake
   rates (now ADU 1.7, range 0.44-2.6; middle housing 0.8, range 0.2-2.7); question 4 gets E3's sharper
   wording; new for Mark Stapp: how much room HB 2720 and HB 2721 give cities to delay or narrow them, and
   the 5+ home building code (E5). *Claude.*
10. **Seattle on the findings card:** "roughly tripled" (`design/mockups/v5/js/pages.js`, card 04) against
    notebook 4's 250 to 900 a year (about 3.6 times). *Claude.*
11. **County permit years:** `config/datasets.yaml` and `docs/DATA_PROVENANCE.md` say 2010-2025; the files
    are 2000-2025 (`scripts/get_data.sh:70`). *Claude.*
12. **The builder-margin figure** "about 2%" (`docs/MODEL_AND_ASSUMPTIONS.md:78`) has no notebook behind it:
    compute it in a notebook or remove it. *Claude.*
13. **The core question's judging rules (D-147)** applied in `docs/POLICY_SCENARIO_COMPARISON.md` and
    `docs/MODEL_AND_ASSUMPTIONS.md`, and the Home tab's heading brought in line, once D1 is confirmed.
    *Claude.*
14. **Make `docs/DISCLOSURES.md:18` true.** It says the full test suite runs before every commit; recent
    commits were tested in parts with the hook skipped. Reword it, or always run the full suite. *Team.*
15. **Export a fresh SBOM from GitHub** and run `scripts/checks/check_sbom.py`; the Nov 14 export lacks four
    Python packages and lists two removed JavaScript ones. *Jacob.*
16. **Leftovers:** the unused `typical_homes` in `design/build_dashboard_data.py` and the unused seed in
    `config/preregistration.yaml`. *Claude.*
17. **The email address** at `planning/plan_v4/notes/2026-11-09_D17_records_requests.md:48`: keep or
    remove. *Jacob.*
18. **The v4 page** is still served by the local server (`scripts/serve_dashboard.py`) with placeholder
    numbers: keep or stop serving. *Jacob.*
19. **Confirm data terms** for 6 of 16 datasets (League, Mesa, Tempe, FHFA, California HCD, Maricopa
    Assessor) and Freddie Mac's full terms (`config/datasets.yaml`). *Jacob.*
20. **Fill the missing links** in `docs/references/references.yaml` and write notes for the key references,
    including the papers from Paavo Monkkonen's office hours: save Rollet's PDF (R54), find a citable version
    of Gabriel and Kung (R51, marked preliminary) and have a person check R34 and R35. Get R56 (car-free survey)
    and R57 (Terner's methodology). *Claude, Jacob.*
21. **Approve two additions to the requirements file:** the Handbook's "methodology-agnostic" passage and
    the rest of Scenario 2's text. *Jacob.*
22. **Remove the old HousingCast2 folder** from the Claude session's connected folders. *Jacob.*

## Write-up and deliverables

23. **Template documents:** Data Provenance's cleaning, limitations and sensitive-data sections (they fail
    the template check from Dec 10); the README's Team section; keep the two write-ups in step with the
    model; one page on adding a new state; a 50-state baseline table. *Jacob, Claude.*
24. **Slide deck (DEL-2) and demo video (DEL-3).** *Jacob, Claude.*

## Supporting work (alongside the build)

25. **Distiller S3, S6-S9** (`docs/reviews/`): leftovers (for example the duplicated `AN\s+` in
    `adu_permits.py`), `serve_dashboard.py` guards, retiring the v1-v3 mockups, a repository map in the
    README. *Claude.*
26. **Agents not yet written:** drift guard (checks changes against the core question, TG-45, TG-46);
    reviewers for a policymaker reader, data and legal/disclosure; a mock judging panel; a figure checker
    (overlaps F1); a data scout; a rules watcher. *Claude.*

## Before December 1

27. **Full requirements review:** run `/run-agent all` and review every requirement's status. *Jacob, Claude.*

## Before December 7 (going public)

28. **Pre-publication sweep, then the final PROC-6 pass:** re-run gitleaks over the full history and check
    everything committed since November 13. *Claude, Jacob.*
29. **Make the repository public; turn on secret scanning and push protection; confirm CodeQL runs
    clean** (GATE-3, GATE-4, GATE-6). *Jacob.*

## Before December 10 (freeze)

30. **Fresh-clone replicator:** follow only the README on a clean machine. *Claude.*
31. **Freeze checks:** SBOM against the manifests (DEL-7), disclosures against the SBOM (DISC-4), page and
    slide counts. *Claude, Jacob.*

## Known limitations

The model's biggest weaknesses today, most important first. The fee-cut and middle-housing ranges are low
and high cases, not 80% ranges: only better evidence on the inputs narrows them.

- **L1. The supply response sets most of the fee cut's range.** Its ends come from studies of different
  things: 0.3 short-run and neighbourhood-level, 1.6 long-run and metro-level. Not yet checked by a person.
  (E3.)
- **L2. The land-price share (0 to 0.8) rests on a handful of studies,** and is missing from the
  sensitivity table. (E4.)
- **L3. Middle-housing uptake (0.2 to 2.7) comes from out-of-state cities,** so its range is the widest
  (Arizona: 2,184 to 21,822). (E5.)
- **L4. Fees are one lump sum,** not split into the challenge's four categories. (E1.)
- **L5. Nothing has been tested on data the model was not built from.** (E2.)

`planning/future_work.md` holds two to-dos not yet scheduled here, public sentiment analysis (wanted in
the research, and perhaps elsewhere) and parking, along with ideas set aside for after the competition.
