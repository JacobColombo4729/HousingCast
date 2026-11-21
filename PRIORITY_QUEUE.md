# Priority queue

Everything the team plans to do, most important first. Updated whenever a task is added, finished or
reprioritised (D-108); finished tasks are removed, and the decision log keeps the record. Each task says
who does it and what it depends on. Last cleaned up 2026-11-21, after the status audit
(`docs/audit/STATUS_AUDIT_2026-11-20.md`).

**Deadlines:** Dec 1 full requirements review · Dec 7 repository public · Dec 10 feature freeze ·
Dec 12 early submission target · **Dec 16, 11:59 pm ET submission deadline**

## Team decisions

Decisions only the team can make, most important first. Several tasks below wait on them.

- **D1. Confirm the core question and its judging rules.** Jacob merged the research question into the core
  question, with the developer side and three judging rules (`docs/guide/CORE_QUESTION.md`, D-147). The team
  confirms or changes it; then the write-ups and the Home tab follow (task 14). *Team.*
- **D2. The ADU blind test.** Which unseen Arizona cities or years, and what pass mark, committed before
  anyone opens their permit data (task 3). Ask Mark Stapp which cities allowed ADUs before HB 2720. *Jacob, team.*
- **D3. The fee cut's two key inputs.** Whether we stand behind the supply response (0.3 to 1.6) and the
  land-price share (0 to 0.8), and which experts to ask (task 2). *Team.*
- **D4. A fourth scenario, or stop at three.** Parking needs sourced inputs and how much parking builders
  would provide anyway (`planning/future_work.md`; P-20 in the decision log is the related extra-scenario
  question). *Team.*
- **D5. The other 49 states.** Shown on a demo with a "National data only" label (task 4), then decided:
  keep, move or drop. *Jacob, team.*

## Essentials (Jacob, 2026-11-21)

What matters most right now. National-data states can keep wide ranges; **Arizona's estimates should be
tightened so they are more reliable**, with evidence, not by narrowing ranges by hand.

- **E1. A fee cut that follows the challenge's scenario to the letter.** The Handbook's scenario cuts total
  development fees by 50% "across all major fee categories": planning, environmental review, building and
  impact fees, at a benchmark of $50,000 a home. Model the four categories explicitly (task 11).
- **E2. Test the model on data it was not built from** (L5). The ADU blind test: which cities, what pass
  mark, by when (D2, task 3).
- **E3. The supply response,** which sets most of the fee cut's range (L1, task 2).
- **E4. The land-price share,** which rests on a handful of studies (L2, tasks 7 and 11).
- **E5. Middle-housing uptake,** which comes from out-of-state cities (L3, task 8).

Not essential, if time: public sentiment analysis (`planning/future_work.md`).

## Now

1. **Check the uncommitted notebook edits.** Notebooks 02 and 04-10 were saved on Nov 20 (18:15 UTC) with
   "homes" changed to "units" throughout, which left phrases like "one-unit unit". Not made by Claude; keep,
   fix or discard before the next commit. *Jacob.*
2. **The supply response (L1, D3).** A one-page brief from our references (R31 Saiz, R32 Baum-Snow and Han):
   which kind of estimate fits a five-year statewide forecast. Then a person checks R31 and R32 (and the rest
   of R29-R36, D-112), and we ask Leah Brooks or Paavo Monkkonen the sharper question: is a metro-level,
   long-run response like Saiz's Phoenix 1.61 more fitting than a neighbourhood-level, short-run 0.3?
   *Claude, Jacob.*
3. **Pre-register, then run the ADU check (D2).** Fill in `config/preregistration.yaml` (ADU-CHECK: test,
   measure, pass mark), commit the predictions before downloading the chosen cities' permits, then compare.
   *Jacob, Claude.*
4. **Demo of the other 49 states (D5).** The "National data only" banner, card tags and hover text are in,
   and the state list calls these states "limited example" (2026-11-21). Still to do: list which inputs are
   Arizona-only and which results they feed (for the hover text), then show the team, ending with: is the
   label enough? *Claude, Jacob.*
5. **Update the expert questions.** Question 1 still quotes old uptake rates (now ADU 1.7, range 0.44-2.6;
   middle housing 0.8, range 0.2-2.7). Question 4 gets the sharper wording from task 2. New for Mark Stapp:
   how much room HB 2720 and HB 2721 give cities to delay or narrow them, and whether Arizona's codes move
   5+ home buildings to the commercial code. *Claude, Jacob.*

## Build before the freeze (December 10)

6. **F1. The judges' check** (Jacob's idea; the top new feature). One command, or the dashboard's new
   Audit tab (a blank placeholder between Pro Forma and Evidence, added 2026-11-21), that a judge runs to see the numbers hold up, built so the tests are not biased toward our numbers:
   1. **Two kinds of check, labelled:** consistency (the screen shows what the model computed; the model
      rebuilds from raw public data) and reality (the model against things we did not build).
   2. **Start from public data:** download (`get_data.sh`), rebuild, compare with the screen.
   3. **Check against outside sources:** inputs against their published figures, with source and page; the
      baseline's backtest scores for every method, not only the winner; Terner's Tucson figures, with the gap
      reported, not explained away.
   4. **Show what does not pass,** in amber with a reason: the baseline's ranges held 64-75%, not 80%; the
      fee cut's ranking is not robust; the ADU rate comes from two cities.
   5. **Prove the tests came first:** git dates for each check and pass mark; say so where a check was
      written after results.
   6. **Let the judge choose:** any county, every step with its source; change any assumption and watch the
      results move.

   Builds on the existing tests and checks. *Claude, Jacob.*
7. **Sensitivity table: add the land-price share (L2).** "Which inputs move each result most" covers only
   the supply response for the fee cut (`src/housing_model/assemble.py:295`). *Claude.*
8. **Middle-housing uptake (L3).** Use Paavo's evidence for the low end (SB 9: about 20 projects in its
   first year, with an owner-occupancy rule); consider tying uptake to whether projects pay for themselves in
   each county; check the 5-6 home building-code jump (the model prices them like 3-4). *Claude, Jacob.*
9. **"Important design considerations" in the Research tab.** A new section on what shapes real outcomes
   beyond the model's numbers, and how the model treats each:
   - neighbours' opposition and local implementation of state laws (Paavo Monkkonen);
   - "poison pills" that block a reform in practice: owner-occupancy rules, parking, building codes;
   - the building-code jump at 5+ homes;
   - fees as one lump sum, and the cost of delay in approvals;
   - broad against targeted upzoning, and land prices;
   - demand: most Americans aspire to a single-family home, and there is a stigma against middle housing.

   Links to the public sentiment idea (`planning/future_work.md`). Wording decided by Jacob. *Jacob, Claude.*
10. **F2. "What would it take?"** A reverse calculator from the core question's two sides: a legislator picks
    a goal (for example 10,000 more homes by 2030) and sees the fee cut that reaches it and its public cost
    per home; a developer sees the gap that keeps a typical project from paying for itself and what closes it.
    Every answer carries a range; it works best for the fee cut; one reform at a time. After D3. *Claude, Jacob.*
11. **Fee categories (L4; essential, E1).** Split the $50,000 into the Handbook's four categories, planning,
    environmental review, building and impact fees, each cut by 50%, so the scenario matches the challenge
    exactly. Where the categories differ in effect, model it: the land-price share differs by fee type (R45,
    R46), and planning and environmental review also cost time (Gabriel and Kung). Needs a source for how
    the $50,000 splits across the four in Arizona (Phoenix impact fees, R40, cover one). *Claude, Jacob.*
12. **Parking scenario,** only if D4 says yes (`planning/future_work.md`; `surface_parking_paving_cost_per_space`
    is still "To source"). *Claude, Jacob.*
13. **Affordability, if time (D-115):** rents and prices needed to pencil as a share of area median income
    (HUD Income Limits, not yet downloaded); the fee benchmark beside real fees halved (Phoenix). Becomes
    the AMI part of task 13c. *Claude.*
13b. **Floor area ratio, next steps.** The dial is built for 2-6 homes (D-148, notebook 17), but it acts as a
    cliff because the model has one typical lot per county. A range of lot sizes per county, or city-level
    lots, would make it more telling; a cap on ADU size could follow. Have a person check R50. *Claude, Jacob.*
13c. **Research topics** (Jacob, 2026-11-21): sections in the Research tab on **residential infill**,
    **upzoning** and **AMI** (area median income: what the new homes would cost as a share of local
    incomes). Scope and sources to decide; overlaps tasks 9 and 13. *Jacob, Claude.*
13d. **Cash value against bond yields** (from Luke, mentor and teammate). Why should a policymaker or a
    developer put money into this rather than somewhere safe? Compare each reform's return with bond yields:
    for the developer, the typical project's return on cost against a Treasury or municipal bond yield; for
    the policymaker, the fees forgone per extra home against what the same money would earn, or cost to
    borrow, in bonds. Fits the core question's "real cash value". Placeholders marked "Coming" are on the
    dashboard: Research, Results (under the three reform cards) and Pro Forma (beside the typical house).
    Scope and sources to decide; Treasury yields are public and free to download by script. *Jacob, Claude.*

## Write-up and deliverables

14. **The core question's judging rules (D-147)** applied in `docs/POLICY_SCENARIO_COMPARISON.md` and
    `docs/MODEL_AND_ASSUMPTIONS.md`, and the Home tab's heading brought in line, once D1 is confirmed.
    *Jacob, Claude.*
15. **Template documents:** Data Provenance's cleaning, limitations and sensitive-data sections (they fail
    the template check from Dec 10); the README's Team section; keep `MODEL_AND_ASSUMPTIONS.md` and
    `POLICY_SCENARIO_COMPARISON.md` in step with the model; one page on adding a new state; a 50-state
    baseline table. *Jacob, Claude.*
16. **Slide deck (DEL-2) and demo video (DEL-3).** *Jacob, Claude.*

## Fixes from the status audit

17. **Make `docs/DISCLOSURES.md:18` true.** It says the full test suite runs before every commit; at least 4
    commits were tested in parts with the hook skipped. Reword it, or always run the full suite. *Team.*
18. **Export a fresh SBOM from GitHub** and run `scripts/checks/check_sbom.py`. The Nov 14 export lacks
    four Python packages and lists two removed JavaScript ones. *Jacob.*
19. **County permit years:** `config/datasets.yaml` and `docs/DATA_PROVENANCE.md` say 2010-2025; the files
    are 2000-2025 (`scripts/get_data.sh:70`). *Claude.*
20. **Seattle on the findings card:** "roughly tripled" (`design/mockups/v5/js/pages.js:117`) against
    notebook 4's 250 to 900 a year (about 3.6 times). *Claude.*
21. **The builder-margin figure** "about 2%" (`docs/MODEL_AND_ASSUMPTIONS.md:78`) has no notebook behind it:
    compute it in a notebook or remove it. *Claude.*
22. **The email address** at `planning/plan_v4/notes/2026-11-09_D17_records_requests.md:48`: keep or
    remove. *Jacob.*
23. **The v4 page** is still served by the local server (`scripts/serve_dashboard.py:71-74`) with
    placeholder numbers: keep or stop serving. *Jacob.*
24. **Leftovers:** the unused `typical_homes` in `design/build_dashboard_data.py:300` and the unused seed
    in `config/preregistration.yaml:22`. *Claude.*

## Supporting work (alongside the build)

25. **Distiller S3, S6-S9** (`docs/reviews/`): leftovers (for example the duplicated `AN\s+` in
    `adu_permits.py`), `serve_dashboard.py` guards, retiring the v1-v3 mockups, a repository map in the
    README. *Claude.*
26. **Agents not yet written:** drift guard (checks changes against the core question, TG-45, TG-46);
    reviewers for a policymaker reader, data and legal/disclosure; a mock judging panel; a figure checker;
    a data scout; a rules watcher. The figure checker overlaps F1. *Claude.*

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

## Small, any time

32. **Confirm data terms** for 6 of 16 datasets (League, Mesa, Tempe, FHFA, California HCD, Maricopa
    Assessor) and Freddie Mac's full terms (`config/datasets.yaml`). *Jacob.*
33. **Fill the missing links** in `docs/references/references.yaml` and write notes for the key references,
    including the papers from Paavo Monkkonen's office hours. *Claude.*
34. **Remove the old HousingCast2 folder** from the Claude session's connected folders. *Jacob.*
35. **Approve two additions to the requirements file:** the Handbook's "methodology-agnostic" passage and
    the rest of Scenario 2's text. *Jacob.*

## Known limitations

The model's biggest weaknesses today, most important first. The fee-cut and middle-housing ranges are low
and high cases, not 80% ranges: only better evidence on the inputs narrows them.

- **L1. The supply response sets most of the fee cut's range.** Its ends come from studies of different
  things: 0.3 short-run and neighbourhood-level, 1.6 long-run and metro-level. Not yet checked by a person.
  (Task 2.)
- **L2. The land-price share (0 to 0.8) rests on a handful of studies,** and is missing from the
  sensitivity table. (Task 7.)
- **L3. Middle-housing uptake (0.2 to 2.7) comes from out-of-state cities,** so its range is the widest
  (Arizona: 2,184 to 21,822). (Task 8.)
- **L4. Fees are one lump sum,** not split into the challenge's four categories. (Task 11.)
- **L5. Nothing has been tested on data the model was not built from.** (Task 3.)

`planning/future_work.md` holds two to-dos not yet scheduled here, public sentiment analysis (wanted in
the research, and perhaps elsewhere) and parking, along with ideas set aside for after the competition.
