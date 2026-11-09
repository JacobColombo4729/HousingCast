# Next steps

**Date:** November 9, 2026 (updated the same evening; replaces the morning version) · **Type:** action list · **Next checkpoint:** CP1, Wednesday, November 12

Task IDs refer to the plan v4 addenda: D (A1), T (A2), N (A3), V (A5).

---

## How the work runs now

Jacob is doing all of the development. Jack and Luke are mostly unavailable; when they are, they are brought up to date and say what they want changed.

So decisions do not wait for meetings:

- **Decide and record.** Make each decision when the work needs it, and add it to a **decision log** (`planning/plan_v4/notes/decision_log.md`): date, decision, why, alternatives considered, and how hard it would be to reverse.
- **Catch-up digest.** When Jack or Luke are available, send one short digest: what was built, what was decided (from the log) and what is waiting on them. Their changes go back into the log as new, dated entries.
- **Checkpoints are self-checks.** CP1, CP2 and CP3 stay as dates for checking progress against the plan, not meetings.
- **One exception, the pre-registered pass marks:** they must be committed before any test runs. If the team later wants different ones, that is a new, dated entry saying what changed and why; the original stays in the history.

---

## Before CP1 (Nov 10-12)

1. **Send the three records requests** (Jacob, about 20 minutes). City data exports take weeks, so every day of delay pushes back the Arizona test (H3). Drafts: [2026-11-09_D17_records_requests.md](2026-11-09_D17_records_requests.md).
2. **Start the decision log** and record the open CP1 decisions (Claude can draft). Plan v4 lists 24; D16 and D3 added more:
   - model HB 2720 as a *loosening* of existing ADU rules, not a legalization;
   - label every reform event "legalized" or "loosened";
   - inventory small cities' current ADU rules;
   - use the 2015-2019 Census data, and decide how to handle 2012-2016.

   Only the decisions that block next week's work need settling now; the rest go in the log as "pending".
3. **Draft and commit `config/preregistration.yaml`** (Claude can draft; Jacob sets the numbers): pass marks for H1-H6, data-gate tolerances and influence thresholds. Commit before any test runs.
4. **D6: the reform-event table with citations** (Claude can research). Every reform date still marked "verify" needs a statute or ordinance citation, including the three Arizona early adopters' ordinances.
5. **V1: choose the dashboard's visual direction** (Jacob decides; Claude can mock up options). Set up `design/` with the first mockups.
6. **First catch-up digest for Jack and Luke** (Claude can draft), to send whenever they are available. It replaces the out-of-date November 8 email (which still had California as a training state) and covers plan v4, California as a test, the D16 and D17 findings, and the decision log.

## Next week (Nov 12-18)

- **T1: tests, CI and the README's run commands.** Real tests now exist (27 for the ADU rules); wiring them into `scripts/test.sh` and a CI workflow is a quick win toward the "automated tests" eligibility requirement.
- **D3: 2015-2019 Census support in `get_data.sh`.** A small change to read the prototype's CSV geography file.
- **D2: expand the Census data to NV, UT, ID, CO and WA.** One setting in the script.
- **D5 and D7: build the city-by-year permit table,** with stable place IDs across years.
- **D18: ADU counts outside Arizona** (Portland, Seattle, Spokane) for the multi-state evidence.
- **D17 follow-ups:** retry Scottsdale's permit data, and read Tucson's other annual reports for its 2022 and 2024 counts.

## Waiting on replies

| Request | Sent | Follow up |
|---|---|---|
| League of Arizona Cities and Towns: casita survey and spreadsheet reuse terms | Nov 9 | Around Nov 16 |
| Phoenix, Tucson, Queen Creek records requests | Not yet | About two weeks after sending |

## Loose ends

- Decide whether the Arizona statute PDFs stay tracked in git or are added to `.gitignore`.
- **Plan v4 is partly out of date:** D16 found that Arizona's ADU reform was a loosening, not a legalization. Once that decision is in the log, the plan should be updated to match.

## Suggested order

Today: send the records requests (Jacob) while Claude drafts the decision log and the preregistration file. Then D6 and the visual direction before Wednesday, and the catch-up digest whenever Jack and Luke are next available.
