# Priority queue

Everything the team plans to do, most important first. Updated whenever a task is added, finished or
reprioritised (D-108); finished tasks are removed, and the decision log keeps the record. Each task says
who does it and what it depends on.

**Deadlines:** Dec 1 full requirements review · Dec 7 repository public · Dec 10 feature freeze ·
Dec 12 early submission target · **Dec 16, 11:59 pm ET submission deadline**

## Now

1. **Confirm D-111 at today's team meeting.** *Team.* If the meeting changes the direction or its wording,
   record a new entry that amends D-111.
2. **Check the AI-found references** (R29 to R36, listed as "not yet checked" in
   `docs/references/REFERENCES.md`): open each, confirm it says what we use it for, record `checked_by`
   (D-112). R31 and R32 come first: the engine needs a sourced supply-response range. *Team.*

## Build (Plan E, D-111), in this order

3. **Analysis notebooks** (`notebooks/`, D-113). Done: six notebooks with findings (baseline, cost and
   price, uptake, reform outcomes, building costs, supply response and uptake), values recorded in
   `config/parameters.yaml` (D-116 to D-120). Remaining: rerun and refresh the findings when data or
   methods change. *Claude, Jacob.*
4. **National core, run end to end for New Mexico.** *Claude.* Done so far: the county permit reader, the
   baseline (`baseline.py`, flat or trend chosen per state by a backtest, D-116) and the one-project pro forma (`proforma.py`), with tests, running for both states.
   Next: typical projects per building type and county from the data (declared construction costs, FHFA
   land, new-home values and soft costs by kind of project, D-119),
   then the parking and fee scenarios applied to all new housing. Also a **50-state baseline table**
   (each state's chosen method, typical miss and out-of-sample range check) for the write-up and the
   tool's checks: the evidence that the method runs anywhere (D-122). The model reads `config/states/` and
   `config/parameters.yaml` only; `tests/test_settings.py` keeps state names out of model code.
5. **The Arizona layer.** *Claude.* Current law in the baseline (HB 2720, HB 2721, HB 2928 in
   `config/reform_events.yaml`), local data (Mesa and Tempe permits, League city data), and the ADU and
   2-6 home middle housing scenarios beyond current law.
5b. **The legislator's and developer's ROI (D-126).** *Claude, Jacob.* Property taxes added back: county
   effective tax rates from ACS (median taxes paid ÷ median value), checked in a notebook first (D-124), then
   new homes × value × rate over five years; public cost of each reform (fee revenue given up for fee cuts);
   the developer's change in margin per home from the pro forma.
6. **Fill the assumptions still marked "To source"** in `config/parameters.yaml`: the supply-response
   range (task 3), surface-parking cost per space (FHFA land prices), and new-type uptake rates from the
   precedents (Portland, Minneapolis, California, Seattle). *Claude, Jacob.*
7. **The three views in the dashboard:** policy (results by county, with ranges), evidence (named
   precedents, why, and before-and-after outcomes from California and Seattle, Core under D-114), project
   (the typical project behind each number, read-only). *Claude.*
8. **Policy-first and affordability (D-115):** each scenario opens with problem, lever and result; the fee
   benchmark beside real fees halved (Phoenix first); rents and prices needed to pencil as a share of area
   median income (add HUD Income Limits to the probe and `get_data.sh`); savings per home in perspective;
   the uptake ramp; results by place type; the weakest assumption named. Then, if time: results against
   Arizona cities' published housing need (SB 1162), and a held-out California uptake test. *Claude, Jacob.*
9. **Pre-register, then run the ADU check:** fill in the version 2 draft of
   `config/preregistration.yaml` (D-117; version 1 is archived in `planning/plan_v4/`), confirm and commit it, then test the model on
   Arizona cities or years it has not seen (Phoenix, Tucson, Queen Creek, or permits issued after the
   model is fixed). *Jacob, Claude.*
10. **Tests of the core logic** with known answers and limiting cases (GATE-2, AVOID-5, JUDGE-M5), and a
   "which assumptions matter most" sensitivity view. *Claude.*
11. **Write-up:** one page on adding a new state; then the template documents (MODEL_AND_ASSUMPTIONS,
    POLICY_SCENARIO_COMPARISON, DATA_PROVENANCE's cleaning and limitations sections, the rest of
    DISCLOSURES, the README description), the slide deck (DEL-2) and the demo video (DEL-3). *Jacob, Claude.*

## Supporting work (alongside the build)

12. **Drift guard agent.** *Claude.* Checks each change against the requirements, `CLAUDE.md`, the design
    principles, the pull request template and the core question (`docs/guide/CORE_QUESTION.md`, D-126): does
    the change help show a policy's real cash value for the legislator or the developer? Takes TG-45 and TG-46.
13. **Distiller S3: remove leftovers, and the standalone fixes.** *Claude.* Dead "discrepancies" code and an
    unused function, a stale header; the duplicated `AN\s+` regex in `adu_permits.py`; `serve_dashboard.py`
    (allowlist folder-separator guard, negative Content-Length, non-object JSON body); the `--check` help
    text in `check_requirements.py`; the `filters.txt` default in `get_data.sh`; Oregon's compliance dates shown as
    Python text in the dashboard data.
14. ~~**Distiller S4: the in-browser AI.**~~ Done: removed entirely, with the idea kept in
    `planning/future_work.md` (D-123).
15. **Distiller S6, S7, S8, S9.** *Claude.* Retire the v1-v3 mockups (tagged); a repository map in the
    README, linking `docs/guide/`; drop the generated STATUS.md; data years and states set in one place.
16. **Reviewer agents:** policymaker reader (PRIN-1, 2, 5; DEL-6; JUDGE-T5, U1, U2, U3, U5), data reviewer
    (DATA-2, 3; JUDGE-T2, T3), legal and disclosure reviewer (LEGAL-2, 4, 6; DEL-4), then the mock judging
    panel (all JUDGE items, with the official weights), and the figure checker (every number traced to a
    source). *Claude.*
17. **Data scout agent:** finds outcome data after past reforms (city permit records, state reports) and
    the national files other states need. *Claude.*
18. **Rules watcher agent:** compares the live Official Rules and Handbook pages with our pinned copies
    weekly, so LEGAL-11's check is automatic. *Claude.*
19. **Full requirements review (December 1):** run `/run-agent all` and review every requirement's status.
    *Jacob, Claude.*

## Before December 7 (going public)

20. **Pre-publication sweeper agent, then the final PROC-6 pass:** re-run gitleaks over the full history
    and check everything committed since November 13. *Claude, Jacob.*
21. **Make the repository public; turn on secret scanning and push protection; confirm CodeQL runs
    clean** (GATE-3, GATE-4, GATE-6). *Jacob.*

## Before December 10 (freeze)

22. **Fresh-clone replicator agent:** follows only the README on a clean machine. *Claude.*
23. **Submission packager agent, then the freeze checks:** export the SBOM and run `check_sbom.py`
    (DEL-7); compare the disclosures with it (DISC-4); page and slide counts. *Claude, Jacob.*

## Small, any time

24. **Confirm the data terms** of the Mesa and Tempe permit data and the League of Arizona Cities
    spreadsheet (`config/datasets.yaml`). *Jacob.*
25. **Fill the missing links** in `docs/references/references.yaml` (entries marked "link to add"), and write
    notes for the key references in `docs/references/notes/`. *Claude.*
26. **Decide P-20** (an extra state scenario) in the decision log. *Jacob.*
27. **Remove the old HousingCast2 folder** from the Claude session's connected folders. *Jacob.*
28. **Approve two additions to the requirements file** (`challenge_requirements.yaml`): the Handbook's
    "methodology-agnostic" passage, and the rest of Scenario 2's text (the townhouse example and the
    setback and lot coverage assumption). Found missing in the November 15 drift check. *Jacob.*
