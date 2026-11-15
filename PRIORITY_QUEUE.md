# Priority queue

Everything the team plans to do, most important first. Updated whenever a task is added, finished or
reprioritised (D-108); finished tasks are removed, and the decision log keeps the record. Each task says
who does it and what it depends on.

**Deadlines:** Dec 1 full requirements review · Dec 7 repository public · Dec 10 feature freeze ·
Dec 12 early submission target · **Dec 16, 11:59 pm ET submission deadline**

## Now

1. **Write plan v5 (the new project direction).** *Jacob.* Blocks the model and most of the model-dependent
   work below. Goes in `planning/plan_v5/` (see `planning/README.md`); decisions into the decision log.
2. **Distiller S3: remove leftovers, and the standalone fixes.** *Claude.* Dead "discrepancies" code and an
   unused function, a stale header; the duplicated `AN\s+` regex in `adu_permits.py`; `serve_dashboard.py`
   (allowlist folder-separator guard, negative Content-Length, non-object JSON body); the `--check` help
   text in `check_requirements.py`; the `filters.txt` default in `get_data.sh`; the ACS file name that
   `build_mockup_data.py` expects but `get_data.sh` does not write; Oregon's compliance dates shown as
   Python text in the dashboard data.
3. **Distiller S4: the in-browser AI becomes a placeholder.** *Claude.* Tag the commit first; remove the
   AI code, the model download routes and the vendored web-llm library (D-102).
4. **Distiller S6, S7, S8.** *Claude.* Retire the v1-v3 mockups (tagged); a repository map in the README,
   linking `docs/guide/`; drop the generated STATUS.md (three requirement views instead of four).
5. **Drift guard agent.** *Claude.* Checks each change against the requirements, `CLAUDE.md`, the design
   principles and the pull request template; takes TG-45 and TG-46. Most useful the sooner it exists.

## Before December 1 (full requirements review)

6. **Reviewer agents:** policymaker reader (PRIN-1, 2, 5; DEL-6; JUDGE-T5, U1, U2, U3, U5), data reviewer
   (DATA-2, 3; JUDGE-T2, T3), legal and disclosure reviewer (LEGAL-2, 4, 6; DEL-4), then the mock judging
   panel (all JUDGE items, with the official weights). *Claude.*
7. **Data scout agent.** *Claude, with Jacob's input:* the "other classifications" it should search
   beyond other states, and the new data sources to add.
8. **Rules watcher agent:** compares the live Official Rules and Handbook pages with our pinned copies
   weekly, so LEGAL-11's check is automatic. *Claude.*
9. **Run the full agent suite** (`/run-agent all`) and review every requirement's status. *Jacob, Claude.*

## The model (with plan v5)

10. **Build the model with transparency designed in:** one assumptions file (`config/parameters.yaml`,
    every value with a range, source and reason) that the model reads and the assumptions table is
    generated from; Observed / Estimated / Assumed labels on every number; a "which assumptions matter
    most" sensitivity view; "what this model cannot tell you" stated up front; reproducibility receipts.
11. **Modularity proved by tests:** a plug-in test that runs the model on a small made-up second state from
    configuration alone, and a test that no state-specific values live in model code (JUDGE-R2, R3).
12. **Tests of the core logic** with known answers and limiting cases (GATE-2, AVOID-5, JUDGE-M5).
13. **Distiller S9:** data years and states set in one place.
14. **Figure checker agent:** every number in the documents and dashboard traced to a source.
15. **Fill the template documents:** MODEL_AND_ASSUMPTIONS, POLICY_SCENARIO_COMPARISON, DATA_PROVENANCE's
    cleaning and limitations sections, the rest of DISCLOSURES, the README description; then the slide deck
    (DEL-2) and demo video (DEL-3).

## Before December 7 (going public)

16. **Pre-publication sweeper agent, then the final PROC-6 pass:** re-run gitleaks over the full history
    and check everything committed since November 13. *Claude, Jacob.*
17. **Make the repository public; turn on secret scanning and push protection; confirm CodeQL runs
    clean** (GATE-3, GATE-4, GATE-6). *Jacob.*

## Before December 10 (freeze)

18. **Fresh-clone replicator agent:** follows only the README on a clean machine. *Claude.*
19. **Submission packager agent, then the freeze checks:** export the SBOM and run `check_sbom.py`
    (DEL-7); compare the disclosures with it (DISC-4); page and slide counts. *Claude, Jacob.*

## Small, any time

20. **Confirm the data terms** of the Mesa and Tempe permit data and the League of Arizona Cities
    spreadsheet (`config/datasets.yaml`). *Jacob.*
21. **Fill the missing links** in `docs/references/references.yaml` (entries marked "link to add"), and write
    notes for the key references in `docs/references/notes/`. *Claude.*
22. **Decide P-20** (an extra state scenario) in the decision log. *Jacob.*
23. **Remove the old HousingCast2 folder** from the Claude session's connected folders. *Jacob.*
