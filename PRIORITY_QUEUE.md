# Priority queue

Everything the team plans to do, most important first. Updated whenever a task is added, finished or
reprioritised (D-108); finished tasks are removed, and the decision log keeps the record. Each task says
who does it and what it depends on.

**Deadlines:** Dec 1 full requirements review · Dec 7 repository public · Dec 10 feature freeze ·
Dec 12 early submission target · **Dec 16, 11:59 pm ET submission deadline**

## Now

1. **Confirm D-111 at today's team meeting.** *Team.* If the meeting changes the direction or its wording,
   record a new entry that amends D-111.
2. **Add the national files to `scripts/get_data.sh` and `config/datasets.yaml`.** The probe has now
   downloaded and opened them (D-114): Census county permits for every state, ACS for New Mexico, the
   Survey of Construction, FHFA land prices, California's progress report Table A2, Seattle's permits.
   *Claude.*
3. **Check the AI-found references** (R29 to R36, listed as "not yet checked" in
   `docs/references/REFERENCES.md`): open each, confirm it says what we use it for, record `checked_by`
   (D-112). R31 and R32 come first: the engine needs a sourced supply-response range. *Team.*

## Build (Plan E, D-111), in this order

4. **Finish the three analysis notebooks** (`notebooks/`, D-113): write each one's findings, and record the
   baseline range, the cost-and-price check and the uptake range in `config/parameters.yaml`, citing the
   notebook. Statistical methods with uncertainty, not machine learning. *Claude, Jacob.*
5. **National core, run end to end for New Mexico.** *Claude.* Baseline permits by county and structure
   type, projected five years with a range; the pro forma as a function of one project's inputs; the
   parking and fee scenarios applied to all new housing. Needs task 2's county files. The model reads
   `config/states/` and `config/parameters.yaml` only; `tests/test_settings.py` keeps state names out of
   model code.
6. **The Arizona layer.** *Claude.* Current law in the baseline (HB 2720, HB 2721, HB 2928 in
   `config/reform_events.yaml`), local data (Mesa and Tempe permits, League city data), and the ADU and
   2-6 home middle housing scenarios beyond current law.
7. **Fill the assumptions still marked "To source"** in `config/parameters.yaml`: the supply-response
   range (task 3), surface-parking cost per space (FHFA land prices), and new-type uptake rates from the
   precedents (Portland, Minneapolis, California, Seattle). *Claude, Jacob.*
8. **The three views in the dashboard:** policy (results by county, with ranges), evidence (named
   precedents, why, and before-and-after outcomes from California and Seattle, Core under D-114), project
   (the typical project behind each number, read-only). *Claude.*
9. **Policy-first and affordability (D-115):** each scenario opens with problem, lever and result; the fee
   benchmark beside real fees halved (Phoenix first); rents and prices needed to pencil as a share of area
   median income (add HUD Income Limits to the probe and `get_data.sh`); savings per home in perspective;
   the uptake ramp; results by place type; the weakest assumption named. Then, if time: results against
   Arizona cities' published housing need (SB 1162), and a held-out California uptake test. *Claude, Jacob.*
10. **Pre-register, then run the ADU check:** write the pass mark into a new version of
   `config/preregistration.yaml` (D-111 retires plan v4's hypotheses), commit it, then test the model on
   Arizona cities or years it has not seen (Phoenix, Tucson, Queen Creek, or permits issued after the
   model is fixed). *Jacob, Claude.*
11. **Tests of the core logic** with known answers and limiting cases (GATE-2, AVOID-5, JUDGE-M5), and a
   "which assumptions matter most" sensitivity view. *Claude.*
12. **Write-up:** one page on adding a new state; then the template documents (MODEL_AND_ASSUMPTIONS,
    POLICY_SCENARIO_COMPARISON, DATA_PROVENANCE's cleaning and limitations sections, the rest of
    DISCLOSURES, the README description), the slide deck (DEL-2) and the demo video (DEL-3). *Jacob, Claude.*

## Supporting work (alongside the build)

13. **Drift guard agent.** *Claude.* Checks each change against the requirements, `CLAUDE.md`, the design
    principles and the pull request template; takes TG-45 and TG-46.
14. **Distiller S3: remove leftovers, and the standalone fixes.** *Claude.* Dead "discrepancies" code and an
    unused function, a stale header; the duplicated `AN\s+` regex in `adu_permits.py`; `serve_dashboard.py`
    (allowlist folder-separator guard, negative Content-Length, non-object JSON body); the `--check` help
    text in `check_requirements.py`; the `filters.txt` default in `get_data.sh`; the ACS file name that
    `build_mockup_data.py` expects but `get_data.sh` does not write; Oregon's compliance dates shown as
    Python text in the dashboard data.
15. **Distiller S4: the in-browser AI becomes a placeholder.** *Claude.* Tag the commit first; remove the
    AI code, the model download routes and the vendored web-llm library (D-102).
16. **Distiller S6, S7, S8, S9.** *Claude.* Retire the v1-v3 mockups (tagged); a repository map in the
    README, linking `docs/guide/`; drop the generated STATUS.md; data years and states set in one place.
17. **Reviewer agents:** policymaker reader (PRIN-1, 2, 5; DEL-6; JUDGE-T5, U1, U2, U3, U5), data reviewer
    (DATA-2, 3; JUDGE-T2, T3), legal and disclosure reviewer (LEGAL-2, 4, 6; DEL-4), then the mock judging
    panel (all JUDGE items, with the official weights), and the figure checker (every number traced to a
    source). *Claude.*
18. **Data scout agent:** finds outcome data after past reforms (city permit records, state reports) and
    the national files other states need. *Claude.*
19. **Rules watcher agent:** compares the live Official Rules and Handbook pages with our pinned copies
    weekly, so LEGAL-11's check is automatic. *Claude.*
20. **Full requirements review (December 1):** run `/run-agent all` and review every requirement's status.
    *Jacob, Claude.*

## Before December 7 (going public)

21. **Pre-publication sweeper agent, then the final PROC-6 pass:** re-run gitleaks over the full history
    and check everything committed since November 13. *Claude, Jacob.*
22. **Make the repository public; turn on secret scanning and push protection; confirm CodeQL runs
    clean** (GATE-3, GATE-4, GATE-6). *Jacob.*

## Before December 10 (freeze)

23. **Fresh-clone replicator agent:** follows only the README on a clean machine. *Claude.*
24. **Submission packager agent, then the freeze checks:** export the SBOM and run `check_sbom.py`
    (DEL-7); compare the disclosures with it (DISC-4); page and slide counts. *Claude, Jacob.*

## Small, any time

25. **Confirm the data terms** of the Mesa and Tempe permit data and the League of Arizona Cities
    spreadsheet (`config/datasets.yaml`). *Jacob.*
26. **Fill the missing links** in `docs/references/references.yaml` (entries marked "link to add"), and write
    notes for the key references in `docs/references/notes/`. *Claude.*
27. **Decide P-20** (an extra state scenario) in the decision log. *Jacob.*
28. **Remove the old HousingCast2 folder** from the Claude session's connected folders. *Jacob.*
29. **Approve two additions to the requirements file** (`challenge_requirements.yaml`): the Handbook's
    "methodology-agnostic" passage, and the rest of Scenario 2's text (the townhouse example and the
    setback and lot coverage assumption). Found missing in the November 15 drift check. *Jacob.*
