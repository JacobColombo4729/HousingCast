# Decisions needed before December 1 (review actions, November 22)

**Superseded (2026-11-25) by `2026-11-25_actions_plan_for_jack.md`.** Two rows below are wrong: B2's check was already
run (notebook 20, passed narrowly) and S1 was already decided by D-155.

For Jack and Luke, from Jacob. Drafted by Claude on 2026-11-25. Every item below is still **Open** in
`docs/reviews/ACTIONS_2026-11-22.md`; Claude acts on an item only once its Status there is Agreed, Changed or
Rejected. Each row gives what has moved since November 22, a recommendation, and the decision needed. Reply with
"agree", "change: ..." or "reject" per item.

## Decisions with a choice in them

| Item | What has moved since Nov 22 | Recommendation | Decision needed |
| --- | --- | --- | --- |
| **F1** Real fees beside the $50,000 benchmark | Nothing. Arizona's infill houses pay $10,600-$16,300 in Phoenix, Tucson and Mesa (notebook 19), so the benchmark run is three to five times real fees. | Agree. Keep the challenge's run as the headline (it is required) and show the real-fee run beside it on Results and in Research, with the ranking under both. Counties with no fee schedule use the average of the three cities, labelled as an assumption. | How to fill counties with no schedule; whether the real-fee run is ever the headline. |
| **F2** Cost per added unit as a range | Largely answered. The supply response is now measured by us (0.43, 0.32-0.54; notebook 21, D-156) on yearly permits, so it is a flow and needs no conversion; R31 and R32 are now only context. The net cost per added unit is now netted against what the added units pay back (E11). Across 0.32-0.54 it runs about $790,000 to $1.36 million net (central $998,000); it is about the unit's price ÷ (supply response × the share builders keep), less what each added unit pays back. | Agree, narrowed: show the net cost per added unit with that range on Results and in Research, with the one-line derivation; record "flow" as the basis of the measured value. | The explainer wording. |
| **F3** One headline baseline | Answered by D-157: Arizona's own method (236,474 over five years) is the headline; the national method (282,635) is shown dotted with one sentence. Still open: stating what share of outcomes the ranges are meant to cover against what they covered in past tests (37-55%, 70-87% and 64-75%; the statewide baseline's 64-75% against an 80% target). | Agree, narrowed to the coverage statement: state each range's target and its tested coverage; widen the statewide baseline range to its target (E7 step 5) rather than leave it overstated. | Whether to widen to the target, or state the shortfall and keep the range. |
| **F4** Disclose changes made after results were seen | More to disclose: besides the baseline method changes (D-142, D-143) and the "leads" rule written after Arizona's results, Arizona's own baseline (D-157) was chosen after its backtest was seen. The measured supply response (D-156) was pre-registered first (SUPPLY-CURVE), so it is a counterexample worth naming. | Agree: Claude drafts the paragraph for the write-up, marked for a person to edit. | The final wording. |
| **S1** Scenario results only for reviewed states | Nothing. All 49 other states still show scenario results, labelled rough. | Agree: a `current_law_reviewed` flag in each state's pack, true for Arizona and New Mexico; other states keep baselines and costs, and their scenario results are labelled "portability demo, not reviewed". | Which states count as reviewed (Arizona and New Mexico, or Arizona alone). |
| **B2** A check that can run now | The rule (LOO-PRECEDENT, leave one precedent out, within a factor of two) was written on 2026-11-22 before any run, but is not yet confirmed. Its Portland rate counts ADUs and middle housing together, the same flaw now found in the missing middle range's high end. | Change: fix Portland's rate to middle housing alone first (queue item 2), then confirm the rule and run it. | Confirm the rule, with the Portland fix. |

## Cleanup with nothing to choose (mark Agreed so Claude can do them)

| Item | Status now | Note |
| --- | --- | --- |
| **K2** SBOM regenerated and checked in the test script | The files exist; the check is not yet in `scripts/test.sh`. | None to decide. |
| **K3** Sponsor's name off the site | Still on the About page ("sponsored by ..."). | None to decide. |
| **K6** Typed page figures generated from data | Several typed figures remain in the Research and Results code. | None to decide. |
| **K10** Requirement statuses | The tests report 11 checks now pass but still show their old status. | None to decide. |

## Cleanup with a small choice

| Item | Choice |
| --- | --- |
| **K1** Disclosure says tests gate every commit; many commits skipped the hook (tests were run by hand) | Wording: "The full test suite runs before every commit, by a pre-commit hook or by hand where the hook was skipped." |
| **K4** An email address in a records-request note (`planning/plan_v4/notes/2026-11-09_D17_records_requests.md:48`) | Remove the line (agree). Whether to clean git history is Jack's call; recommendation: leave history, since it is a city's public records address. |
| **K5** Six sources with unclear terms | A person reads each terms page; Claude lays out the table with URLs and a blank result column. |
| **K7** Unused random-simulation seed | Keep the seed: tighter ranges by simulation (E7 step 1) are next in the queue and will use it. Until then, call the current low-high ranges "bounds". |
| **K8** County permit years | State 2000-2025 everywhere (what is on disk); some pages still say 2010-2025. |
| **K9** README team section, data provenance placeholders, deployment note | Claude drafts; each of you edits your own line. |

Not due by December 1: B1 (waits on your reply to the November 24 proposal), P1 (after B1), C1 (by December 10).
