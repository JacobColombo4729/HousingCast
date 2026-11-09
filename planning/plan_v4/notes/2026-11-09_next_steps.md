# Next steps

**Date:** November 9, 2026 · **Type:** action list · **Key deadline:** CP1, Wednesday, November 12

Priority order. Task IDs refer to the plan v4 addenda: D (A1), T (A2), N (A3), V (A5).

---

## Today or tomorrow (Nov 9-10)

1. **Commit the work.** Still uncommitted:
   - `scripts/get_data.sh`
   - the v3 addendum's Parts G and H
   - all of `planning/plan_v4/`, including the design notes

   Commit them before anything else, on a branch if you prefer to review first.
2. **Send plan v4 to the team.** Include the PDF and the two summaries.
   - The team email drafted on November 8 is **out of date**: it proposed California as one training state among several, and California is now a test state only.
   - Rewrite it around the v4 framing: California as a test, Arizona's early adopters, the four gates, and target-adaptive weighting.
3. **Sort the 24 decisions** into "decide Wednesday" and "can wait for CP2". Wednesday needs only the ones that block work starting next week:
   - project structure and state roles;
   - California's role;
   - the H1-H6 pass marks and gate tolerances;
   - the visual direction;
   - owners.

## Before CP1 (Nov 10-12)

4. **D16: Arizona's early adopters.** Confirm which Arizona cities legalized ADUs locally before HB 2720, and when. This is the single finding most likely to change the ADU evidence.
5. **Draft `config/preregistration.yaml`** with the H1-H6 pass marks, the gate tolerances and the influence thresholds. They must be committed *before* any test runs, or the pre-registration claim falls apart.
6. **D6: the reform-event table.** Each **verify** date (Oregon, Utah, New Hampshire, Seattle, Washington, Colorado and the others) needs a statute or ordinance citation.
7. **Send Arizona records requests and interview requests.** Plan v3 scheduled these for November 5 and 7. If they haven't gone out, they are the most time-sensitive item: city responses take weeks, and the HB 2720 test (H3) depends on them.
8. **V1: choose the visual direction** and make the first dashboard mockups. That includes setting up `design/`.

## A risk to check early

**D3, the earlier Census ACS vintages, may not work with the download script as written.** The script uses the Census's newer "table-based" summary files, which may only go back a few years. The 2015-2019 and 2012-2016 vintages, needed to measure conditions before most training reforms, may exist only in the older format. If so, D3 needs a separate download path. Check this before D3 is promised for November 12.

## Next week (Nov 12-18)

- **D2:** expand the ACS to NV, UT, ID, CO and WA. This is one setting in the script.
- **D5 and D7:** parse the permit files into the city-by-year table, with stable place IDs over time.
- **N8:** canonical keys and source precedence, applied to our own data first.
- **D17 and D18:** find city ADU permit data (Arizona, Portland, Seattle, Spokane).
- **T1:** `scripts/test.sh`, the CI workflow, and the README's setup, run and test commands, which are still template placeholders.

## Loose ends

- **`data copy/`:** it duplicates `data/raw/` and is untracked. Decide whether to keep it as the reference copy or delete it once the team is satisfied.
- **Arizona statute PDFs:** decide whether they stay tracked in git or are added to `.gitignore`.

## Suggested start

Begin with **item 4 (D16)** and the **ACS vintage check**. Both are research that can start now, and both could change Wednesday's decisions.
