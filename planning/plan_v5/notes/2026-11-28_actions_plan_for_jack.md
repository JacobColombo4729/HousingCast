# Review actions (November 28): the plan to present to Jack on Monday

Adam's revised actions file (`docs/reviews/ACTIONS_2026-11-28.md`) replaces the November 22 file. This note gives
Jacob's position on each item, in Adam's numbering, carrying over what was settled in
`2026-11-25_actions_plan_for_jack.md`. **Items marked "For Jack" differ from Adam's file or need Jack's decision on
Monday, November 30.** Nothing is acted on until the actions file's Status column is set (R0 excepted, which only
reads and reports).

## For Jack on Monday: the decisions in one place

| # | Item | Adam's file | Jacob's position |
| --- | --- | --- | --- |
| 1 | E1a pass mark and years | Scottsdale; baseline 2022-2024; test 2025; added count; inside the 80% range **and** closer to the model than to "no change" | Agree |
| 2 | E1b Phoenix 2024 | A second test if nobody has seen Phoenix's 2023 or 2024 counts | Drop: the November 9 note records 398 Phoenix ADU certificates of occupancy from 2024 to February 2026 (Arizona Republic), so 2024 is not unseen. Phoenix's records are also split between its old system (through May 2022) and ShapePHX. |
| 3 | G4 simulation: when | Priority 3, only if Priorities 1 and 2 are done | **First after Priority 1** (M1-M4, W1-W5), before Priority 2. It replaces every range, so the blind-test predictions (E1a) and the cost range (M2) should use it. Fallback: if not done by December 4, E1a locks with today's ranges. |
| 4 | G4 simulation: range level | 5th, 50th, 95th percentiles (a 90% band) | **80%** (10th to 90th), the pre-registered level (D-159): the usual level for forecasts, narrower, and checkable by our backtests. Adam's own E1a uses 80%. |
| 5 | Working rules (hard rule 3) | One item per branch and pull request; never commit to main; never skip the pre-commit tests | Agree, in full (see "Working rules" below) |
| 6 | W1 wording | "Money left per home" | Census wording: "margin per unit" |
| 7 | M2 program comparison | Fragile at published supply responses | Agree: show the published values (labelled long-run stock), soften "about four times", and say Arizona's programs fund income-restricted units |
| 8 | E1d ZIP test yardstick | Must beat rent alone and home value alone | Agree, but within a city the model's score ranks ZIPs exactly as rent does (building costs are county-wide), so it cannot beat rent alone as designed. The rules say so, or the score adds what rent lacks (lot size, land, home values). |
| 9 | Parking (G19) | Priority 4: do not start | Agree (reverses the November 26 plan for a full forecast) |

## Working rules (hard rule 3): Adam's rule, in full (Jacob, 2026-11-28)

One item per branch and pull request, never commit to main, never skip the pre-commit tests. In practice:
1. Claude creates the item's branch (for example `review/m1-baseline-range`), makes the changes there and runs the
   tests in parts, reporting the counts. The full suite (`scripts/test.sh`, which the hook runs) takes longer than the
   AI tool's time limit (it did not finish in 175 seconds on 2026-11-28), so Claude cannot run the hook itself.
2. Jacob commits on that branch in his own terminal, so the hook runs the full suite; if it fails, nothing is
   committed and Claude fixes the branch.
3. Jacob pushes the branch and opens the pull request on GitHub (Claude has no push access), then merges it.
4. The item's report-back goes in the pull request.
Why the full hook matters here: the test that runs every notebook top to bottom skips itself where the downloaded
data is absent, and GitHub's CI does not download it, so CI never runs the notebooks. Only the full hook on Jacob's
machine does. A shortened hook was considered and dropped for that reason (Jacob, 2026-11-28).
This replaces the earlier practice of committing straight to main with the hook skipped. The repository's working notes
(CLAUDE.md, which says Jacob works on main) are updated on the first branch. K1's disclosure then describes the earlier
commits honestly and the new practice.

## Order of work, once agreed

1. **R0** (read and report on the November 22 items; due Sunday): on hold until Jacob says go.
2. **Priority 1 by December 1:** M1, M2, M3, M4 and W1-W5.
3. **G4, the simulation** (Jacob: first after Priority 1).
4. **Priority 2 by December 4:** E1a (with the simulated range), E1c's table, E1d's rules, E2, E3, E4.
5. **Priority 3 by December 10, if time:** G3, G8b, G11.
6. **The paper**, with the disclosure appendix (carried from F4, below).

## R0. Account for the November 22 file
**Position:** agree; on hold (Jacob, 2026-11-28).

## Priority 1 (by December 1)

**M1. The baseline range must be possible.** Agreed by Jacob (2026-11-28; Jack to review). Why it tops the record:
the yearly range (36,501 to 107,165 around 47,295) is built for each building type from every state's past five-year
misses (10th and 90th percentiles, D-120), then the types' ends are added. Two things push the top up: the pooled
misses include the post-2009 rebound (forecasts made in 2009-2012 undershot badly; apartments' top is 3.08 times
their middle), and adding each type's 90th percentile assumes every type booms at once. Arizona's record in our Census
files is 90,851 (2005); Adam quotes 88,759 (2004), likely a different series. **Fix:** build the range from the
statewide total's past misses (the flaw corrected, and the input the simulation will draw from), keep every past year
(dropping the rebound would be tuning), show the record beside the range with one sentence if the top still exceeds
it, and add a test that refuses a yearly range above the state's record with no reason shown.

**M2. Cost per added unit as a range** (carries F2). Agree. Already settled: the range across 0.32-0.54 (about
$790,000 to $1.36 million), the one-line derivation (price ÷ (supply response x share builders keep)), and leading
with targeting ("most of the cut goes to units that would be built anyway"; done 2026-11-25). New: show it at the
published values (Saiz 2010, Phoenix 1.61; Wheaton et al. 2014, 1.01), labelled long-run stock measures, with the
ranking at each; soften the "about four times Arizona's programs" line and say those programs fund income-restricted
units.

**M3. One model run for every number** (carries K6). Agree. Research Table 8 still has typed values from an older run;
every result figure is generated from one run with a visible run stamp, and a test compares pages.

**M4. "Typical county" weighted by where units are built.** Agree. Label every "typical" figure with its weighting and
show Maricopa and Pima by name. Jacob's choice: weight by housing units, or show the two counties beside it.

## Priority 2 (by December 4)

**E1a. Scottsdale, the core blind test** (carries B1). Agree with Adam's design:
- Question: did the model predict HB 2720's effect where ADUs were new?
- Measure: ADU and guest-house permits together (guest houses have needed a deed restriction since January 2025).
- Baseline: the 2022-2024 average. Test year: 2025. 2026 to date as a labelled check (new permit system from January
  2026).
- Prediction: the **added** count (2025 minus the baseline), low, middle and high for an 80% range, from the
  simulation. Beside it, "the law did nothing": zero added, with the baseline's year-to-year spread.
- Pass: inside the model's 80% range **and** closer to the model's middle than to zero. If zero lies inside the model's
  range, the file says before the run that the test cannot tell the model from "no change".
- Written before any data: how the county model becomes a Scottsdale number (eligible single-family lots, uptake rate,
  first-year ramp, each sourced); Ordinance 4687 (September 30, 2025) noted as widening where ADUs are allowed inside
  the test year; model version, commit and date; ADU-CHECK filled in.
- Custody: Luke pulls the file and holds back the 2025 rows until the predictions are committed and Jack confirms.
  (Replaces the November 26 idea of a public lock in place of Jack's confirmation.)

**E1b. Phoenix 2024.** For Jack: drop (see the table above).

**E1c. Re-screen ten cities, read only.** Agree. A first pass (2026-11-28, web sources, to be checked against each
city's code and the ARCHES brief): Glendale and Gilbert allowed rentable units before HB 2720; Flagstaff and Yuma
allowed rentable ADUs; Surprise and Buckeye allowed ADUs (renting not confirmed); Chandler had no open permit data;
Avondale had no reports before 2022; Goodyear's permits have no ADU type, only descriptions; Peoria allowed guest
houses only, permit data unconfirmed. Adam's description search ("casita", "guest house", "ADU") could bring back
cities that failed only on data, with the word-matching accuracy problem stated.

**E1d. The ZIP test's rules, written down now.** Agree, with the rent caveat (table item 8). Tucson 2022-2025, Phoenix
late 2023-2025 (ShapePHX only), 2026 as a check; positive rank correlation at the one-sided 5% level in each city;
yardsticks rent alone and home value alone; top third against bottom third. Nothing built or run (that is G8b).

**E2. The building-code test** (carries C1). Agree, as settled: a sensitivity regardless of the result, on Home and in
Research.

**E3. Side by side with Terner's Tucson forecast.** Agree: Pima County's results as percentage changes beside
Terner's (fees about 7% more apartments; up to six units a lot about 51%), with what each tool counts differently.

**E4. Arizona's fees by category, and the real-fee run** (carries F1). Agree, as settled: the benchmark stays the
headline, the real-fee run beside it; counties without a schedule use the three cities' average (D-150), labelled.

## Priority 3 (by December 10, if time)

**G3. Event study of HB 2720** (Mesa and Tempe against cities the law does not cover). Agree if time.
**G4. The simulation.** For Jack: moved up (table items 3 and 4). Design as settled on November 26: measured inputs
from their measured spread (the supply response), judgment inputs from triangles, one statewide draw per input per
run, the baseline's own error added, 10,000 draws with the pre-registered seed, the corner bounds kept beside it.
**G8b. Build and run the ZIP test.** Agree if time; scores committed before any location is read.
**G11. The house already on the lot.** Agree if time (queue E5 step 3).

## Priority 4: not before the freeze
Agree: G12 (service costs; already left out, D-158's queue note), G13, G14, G18, and G19 (parking), on a short "next
steps" page.

## Wording (with Priority 1)

- **W1.** "Room per unit" becomes "margin per unit" (Census wording, not "per home").
- **W2.** One story about public cost: "fees cities give up per added unit", plus one line on where the money goes;
  remove "net public cost" and "not money lost" from the same sentence.
- **W3.** Replace Permavia (2026) and Gabriel and Kung (2023); a person reads each replacement first.
- **W4.** Home's first screen: the three result cards and one verdict sentence; caveats open on click.
- **W5.** On Home and in the conclusion: each reform adds 0.5% to 2.4% to what Arizona builds anyway, and the
  leave-one-out test suggests the estimates run low (0.31 to 0.58 of what places measured).

## Carried from November 26, not in Adam's file

- **Disclosure appendix (was F4):** every change a result prompted, in plain words, in the paper.
- **Cleanup before the repository is public (K1-K5, K7-K10):** as settled; R0 reports where each stands.
