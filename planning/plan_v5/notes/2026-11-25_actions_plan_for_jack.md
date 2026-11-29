# Review actions: the plan to present to Jack

The actions after the November 22 audit (`docs/reviews/ACTIONS_2026-11-22.md`), gone through one by one by Jacob
with Claude on 2026-11-25, to present to Jack at a meeting. Each item records Jacob's position and what we plan to
do. Nothing here is acted on until the meeting; afterwards the actions file's Status column is set (Agreed, Changed
or Rejected) from what is agreed. This replaces the December 1 decision sheet
(`2026-11-25_dec1_decision_sheet.md`), which had two items wrong (B2 and S1, below).

**Status in this plan:** *Ready* (Jacob's position is settled, to present) · *To discuss* (not yet gone through).

## B1. The blind test: Ready

Jacob's decisions (2026-11-25), from the November 24 proposal
(`2026-11-24_B1_blind_test_cities_proposal.md`):

| Choice | Decision | Why |
| --- | --- | --- |
| City | **Scottsdale only.** Goodyear dropped. | Scottsdale has a dedicated ADU permit type and five guest-house types, so ADUs are counted exactly. Goodyear could only be found by matching words in free text, so a miss there could be the matching, not the model. |
| Prior rule | A city qualifies if, before HB 2720, no unit on a single-family lot could be rented separately from the main house. | Scottsdale allowed guest houses only, not rentable, with shared utilities. |
| Measure | **ADU and guest-house permits combined** (ACCESSORY DWELLING UNIT and the five GUEST HOUSE types). ADUs alone and guest houses alone reported as checks. | Some units that would have been guest houses become ADUs once ADUs are allowed; counting ADUs alone would credit the law with them. |
| Test year | **2025** (permits issued). 2026 so far reported beside it, labelled a check. Baseline years 2022-2024. | 2025 is a full year on Scottsdale's old permit system. Permits from its new system (from January 6, 2026) may not reach the open table, so a 2026 shortfall could be the system, not the model. |
| Pass | **Scottsdale's actual 2025 count falls inside the model's predicted low-to-high range.** Also reported, with no threshold: actual ÷ the middle prediction. | Tests the uncertainty the model states. A factor of two was considered and dropped as arbitrary. Two limits stated with the result: the range comes from setting every input low together and every input high together, not a probability; and one city's count varies by chance, so how far outside the range a miss falls is reported. |
| Lock | **Public lock, then tell the team.** Claude writes the predictions file and fills ADU-CHECK in `config/preregistration.yaml`; it is committed; Jacob pushes it to GitHub (a public timestamp) and emails Jack and Luke the commit link. Only then are Scottsdale's permit data downloaded or opened. Recorded as a decision and disclosed (F4). | Replaces "Jack confirms the file" with a timestamp anyone can check, so the test does not wait on a reply. Choices cannot change after the data are seen; a teammate's alternative can only be added as a second, labelled check. |
| Sources | Jacob checks R85-R92 (Scottsdale's code, the ARCHES brief, the data-portal pages) before the lock. | They are still marked "not yet checked: do not cite" (D-112). |

**Widened since (Jacob, 2026-11-28): more cities, in two blind tests (the table above is Scottsdale's part).** One city alone is thin. Every city,
year and rule below is decided and committed before any of its permit records are opened; screening uses each city's
code and its permit-type or field names only.

*Blind test 1, reforms that newly allowed ADUs (the main test; Jacob, 2026-11-28):* after a reform newly allows ADUs,
does the model predict the permits that follow? The model treats any such reform the same way (the lots it opens x the
uptake rate x the ramp from the reform's start), so HB 2720's cities and the local rules of Tucson and Phoenix answer
the same question.

| City | Reform | Baseline years (before the reform) | Test years |
| --- | --- | --- | --- |
| Scottsdale | HB 2720 (2025) | 2022-2024 | 2025 (2026 so far as a labelled check) |
| Tucson | Its own ADU rule (2022) | 2019-2021 | 2022 and 2024 (2023 is known: 28, the city's 2023 Year in Review) |
| Phoenix | Its own ADU rule (2023) | 2020-2022 | 2023 (from 2024 on is known: 398 certificates of occupancy, Arizona Republic) |

- Tucson and Phoenix: only if each city's data reach back to their baseline and test years (Tucson's older permit
  system; a complete Phoenix source), checked from field names only; otherwise that city drops out. Their local rules
  had their own conditions, which the model does not distinguish, so state-law cities and local-rule cities are also
  reported separately.
- Each city: inside its predicted 80% range or not, with actual / middle reported. **The three together:** a correct
  80% range would put about 2.4 of 3 inside; the test fails only if none lands inside (a correct range would do that
  less than 1% of the time). With three cities this overall rule is weak, so each city's result is reported on its own
  and the paper says so.
- **Cities screened and left out (Jacob, 2026-11-28):** of the HB 2720 cities never checked before, Flagstaff and
  Yuma allowed rentable ADUs before the law, Surprise and Buckeye allowed ADUs (renting not confirmed), and Peoria
  (guest houses only) has no confirmed permit data that identifies ADUs. Goodyear is out (free-text descriptions
  only).

*Blind test 2, where ADUs are built in Phoenix and Tucson (optional, about a day; dropped first if time runs short):*
in each city, ZIP codes with at least 500 single-family homes and most of their homes inside the city; the model's
"does an ADU pay here?" score from HUD's small-area rents against the county's building costs (within a city it ranks
ZIPs by rent), against ADU permits per 1,000 single-family homes in the years ADUs were legal (Tucson 2022-2025,
Phoenix 2023-2025; 2026 so far as a check). Passes if the scores and permit rates rank together positively at the 5%
level (one-sided) in both cities; one city is partial. The top third against the bottom third is reported too. Blind
because only totals were ever recorded; the 61 Phoenix matches in a partial city layer may have shown a few
addresses, stated in the write-up.

*Not planned:* Goodyear (dropped, Jacob 2026-11-28: no ADU permit type, so a miss could be the word matching rather than the model); Phoenix's and Tucson's 2025 totals (seen, so at most an out-of-sample check, not blind); Queen Creek's
own 2015 rule (its total since 2015 is known).

**What has been seen, for the record (D17 note, 2026-11-09):** Tucson's 76 casita permits (almost all 2025-2026) and
28 in 2023; Phoenix's 398 certificates of occupancy since 2024 and 61 matches in a partial layer; Queen Creek's
"more than 800 since 2015". None of it was used in the model, whose ADU uptake comes from Mesa and Tempe.

**When (Jacob, 2026-11-26):** after the simulation, so the predicted range for Scottsdale is the simulated 80% range,
the range the model actually publishes, not today's all-low and all-high corners. Until the lock, nobody downloads or
opens Scottsdale's permit records (hard rule 4, extended to Scottsdale). Fallback: if the simulation is not done by
December 4, lock with today's ranges and say so.

**For Jack:** agree to the public lock in place of his confirmation, or confirm the file himself at the meeting.

## B2. A check that can run now: Ready (done)

**What happened:** the leave-one-out rule (LOO-PRECEDENT) was written and committed before the run, and notebook 20
ran it: each of Portland, Minneapolis, California and Seattle predicted from the others. It passed narrowly: 3 of 4
within a factor of two, 3 of 4 inside the rebuilt range. The Research tab reports it.

**Plan:** mark B2 done. The original run stays the official result, because the rule was locked before it ran;
changing its inputs now that the outcome is known would no longer be a fair test. The write-up notes that Portland's
figure counts ADUs and middle housing together (found 2026-11-25, D-158), which the rule's rationale already flags
("the precedents measure different things"). No second run (Jacob, 2026-11-25).

## S1. Scenario results only for reviewed states: Ready (kept as decided)

**What we did instead (D-153, D-155):** Research and Home show Arizona only. In the Simulator, every other state
keeps its scenario results with the labels it already had ("Limited sample: national data only", "Forecast, limited
sample", and the note that without the state's housing laws a result is likely too high where the state already
allows the reform); New Mexico has its own shade on the map ("Thin data example").

**Why:** those states run on national data alone, and the labels already say so; they show the tool runs anywhere.
Hiding them (tried 2026-11-22) and marking them "illustrative" with a banner and dashed cards (tried 2026-11-23)
were both reverted: the original labelling was enough. **Plan:** no change; set S1 to Changed, pointing to D-153 and
D-155.

## P1. The parking scenario: Ready

**Plan:** agree, as a **full forecast** to the same standard as the other reforms (a range, in the ranking, every
input sourced; Jacob, 2026-11-25). It reuses the fee cut's chain with one new input: added units = baseline x supply
response x saving / price, where saving = share of new units where the minimum binds x spaces no longer required x
cost per space. One new row in "How we calculated", a parameter block, a Research section beside the fee cut's.

**Evidence to find:** Arizona cities' current minimums for new houses and small multifamily (Phoenix, Tucson, Mesa
codes; HB 2721's one-space cap for middle housing; whether HB 2720 limits ADU parking); parking builders provide with
no minimum (Terner R55: about 0.75 a unit, 0.5 near transit; Buffalo 2017, Minneapolis 2021, San Diego); the share of
new units where the minimum binds (Arizona's new houses mostly come with garages by market demand, so it may bind
mostly on infill and small multifamily); cost per space (UCLA R5 p11, $29,000 structured in Phoenix; land under a
surface space $1,100-$1,800, notebook 5; paving still to find). Outside check: Terner's Tucson result, compared,
never tuned to.

**Order (sequential, Jacob 2026-11-25; the simulation first after the proposals are finished, Jacob 2026-11-26):**
1. the simulation, for the three current reforms; 2. the blind-test lock, with the simulated range (the review's
condition for parking); 3. parking, start to finish (evidence, forecast, added to the simulation, dashboard and
Research); 4. the paper with all four reforms. Jacob may note easy sources (cities' current minimums) during step 2.

## The simulation (queue E7 step 1; settles K7, feeds F3): Ready

**Plan (Jacob, 2026-11-25):** replace the all-low and all-high corners with a Monte Carlo simulation, built
before parking (P1's order).

| Choice | Decision |
| --- | --- |
| Inputs drawn | Every input with a sourced range. Fee cut: supply response, the share absorbed by land prices (0 to 0.8; today fixed at 0.2 in the range and shown only as a sensitivity), the baseline. ADUs and 2-6 units: uptake rate, ramp, value of new housing, soft costs. Parking's inputs join when it is built. |
| Spread of each input | **Measured inputs from their measured spread:** the supply response from its regression's standard error (a bell curve around 0.43). **Judgment inputs from triangles:** lowest at the low value, peaking at the central, zero at the high (uptake, ramp, land share, value, soft costs). |
| Draws per run | **One draw per input per run for the whole state**, not one per county: the uncertainty is about the parameter, which applies everywhere; county-by-county draws would cancel out and make ranges falsely tight. |
| Forecast error | **The baseline's own error is added**, drawn from its measured backtest misses (Arizona's method typically misses by about 0.34 on its counties; the statewide misses measured the same way). The fee cut's added units scale with the baseline, so it belongs in its range. |
| Inputs moving together | Independent, except value and rent, which one value setting already drives together. Stated as a simplification. |
| Range reported | **80%, one band** (Jacob, 2026-11-26; D-159): the 10th to 90th percentile of runs, the pre-registered level, with the reason stated (below). |
| Comparing reforms | One line such as "the fee cut adds more units than 2-6 buildings in X% of runs". |
| Draws and seed | 10,000, with the seed already in `config/preregistration.yaml` (20261216). K7: keep the seed. |
| Simulator | The same draws in the page (about 2,000, instant), so its range matches the engine; the existing test checks they agree. |
| Not drawn | Whether the formulas themselves are right (model uncertainty): the blind test and the leave-one-out check test those, and the paper says so. |

**Expected effect:** the zoning ranges narrow (all inputs at their extremes together is rare). The fee cut's range
likely **widens**, because the land share and the baseline's error come in; that is the honest range.

**Why 80% and not 95% (D-159), to state in Research and How we calculated:** these are forecast ranges, not tests of
whether an effect exists. 95% is the convention for confidence intervals, where the aim is to rule out chance before
claiming an effect; for forecasts, 80% is a standard level (with 95%, one of the two that widely used forecasting
software, such as R's forecast package, shows by default), because it gives the band a planner can act on; a 95%
range is about 1.5 times as wide. It was fixed before any result was seen (pre-registration, November 11), and it can
be checked: with about a dozen past forecasts per place, the backtests can tell whether a range holds about 80% of the
time, which they could not at 95%. The supply response keeps its registered 90% interval (an estimate, not a
forecast).

**Where it appears (with the simulation):**
- *Full defence:* Research, where the ranges are first explained (section 4.6, beside the judging rules) and in 7.1
  with the backtest coverage; How we calculated, a new "Ranges" row (how the simulation builds them, the 80% level and
  why); `docs/MODEL_AND_ASSUMPTIONS.md`.
- *One line:* "80% range: the actual should land inside about four times in five. 80% is the usual level for
  forecasts; 95% is for testing whether an effect exists." In the Simulator's chart legend (now "Shaded: 80% range")
  and its baseline panel; as a hover note on "range" in the Home and Results cards and the Simulator's headline;
  `docs/POLICY_SCENARIO_COMPARISON.md` and the README.
- *Label only:* every place a range is shown says "80% range", not "range" (Home and Results cards, the Simulator's
  headline and context line).

**To disclose (F4):** the ranges' method changes after results were seen; if the ranking rule uses "leads in X% of
runs", that is a change too.

## F1. Real fees beside the $50,000 benchmark: Ready

**Plan (Jacob, 2026-11-25):** agree. Keep the challenge's run ($50,000 cut by half) as the headline, since the
challenge requires it, and add a run that halves Arizona's actual fees (Phoenix, Tucson and Mesa schedules in the
state pack; infill houses pay $10,600-$16,300, notebook 19), shown side by side on Results and in Research with the
ranking under both. Counties without their own cities' schedules use the average of the three cities, the rule the
"after fees" lines already use (D-150), labelled as an assumption. One plain sentence beside the headline: at
Arizona's actual fees the same cut adds about N units and ranks as it does.

**Expected (rough, before building):** the fee cut adds about 1,200-1,900 units instead of 5,680, likely below 2-6
units at central settings; the cost per added unit stays about the same (a smaller cut gives up proportionally
fewer fees but adds proportionally fewer units); the total public cost falls to about a quarter. About a day, part
of finishing the fee analysis before the paper.

## F2. Cost per added unit as a range, with its reason: Ready

**Plan (Jacob, 2026-11-25):** agree. Show the net cost per added unit with its simulation range on Results and in
Research. The one-line derivation goes in "How we calculated" and Research 4.5: net cost per added unit is about the
price ÷ (supply response x share builders keep), less the fee each added unit still pays and what it pays back.
Central: about $360,000 ÷ (0.43 x 0.8) is about $1.04 million, less $25,000 still paid and about $18,000 paid back,
about $998,000. It does not depend on the size of the cut, and it is large because most of the cut goes to units
that would be built anyway. The supply response is labelled a yearly measure (notebook 21, D-156); the older studies
(R31, R32) stay as context, labelled long-run stock measures.

**Expected:** across the supply response alone, about $790,000 to $1.36 million; with the land share drawn in the
simulation, the 80% range is wider, mostly upward.

**Framing fixes, done 2026-11-25 (Jacob: "super misleading", fix now).** The fee cut's total was shown as a bare
"public cost" of $5.8 billion. It now leads with the net cost per added unit, and the total is labelled as what it
is: fees cities forgo over five years at the challenge's $50,000 benchmark, an upper bound (every unit permitted
anyway gets the cut, each charged a house's full fee, while Arizona's cities charge a new house $10,600-$16,300 and
apartments typically pay less per unit), and mostly city revenue moving to builders, landowners and buyers, not money
lost. On the Results fee card, its limitation, Research (Table 6 and its note, Table 8, section 4.5), How we
calculated and the comparison doc. The cities' range comes from the data (`house_fees` in the export), not typed.
Wherever the net cost per added unit appears (Results fee card, the Home summary, the Simulator's headline, Research
Rule 3, How we calculated), one short line now says why it is large: most of the cut goes to units that would be
built anyway, it does not depend on the fee level, and it is city revenue moving to builders, landowners and buyers.

## F3. One headline baseline: Ready

**Which baseline leads: settled (D-157).** Arizona's own method (the fading trend, 236,474 units over five years)
is the headline; the national method (282,635) is shown dotted with one sentence (Research Table 8).

**Range coverage (Jacob, 2026-11-26): the simulation replaces today's ranges; no separate shortfall edits.** Each
range aims to hold what happens 80% of the time (D-159).
In past tests the current ranges fell short: a county's own past forecasts 37-55%, pooled across counties 70-87%, the
statewide range we report 64-75%, all on the national method. Research section 7.1 already states this, which meets
the review's "coverage stated against its target" for now. The plan:
1. No interim edits: the simulation replaces today's ranges within days, so wording about the old ranges' shortfall
   would be rewritten at once.
2. The simulation draws the baseline's error from its measured misses, sizing the range to past errors.
3. Then test how often the simulated ranges, including Arizona's own method's, hold the actual in the backtest, and
   state that coverage beside the 80% target wherever a range is shown (Research 7.1, the Simulator's baseline
   panel, How we calculated). If it falls short, say so.

## F4. Disclose changes made after results were seen: Ready

**Plan (Jacob, 2026-11-26):** list every change that seeing a result prompted, not only the three the review names,
in a short appendix table in Research, with one sentence in Methods pointing to it ("Some modelling choices were
revised after we saw results; Appendix X lists each, what prompted it, and how it moved the results"). Claude drafts;
Jacob edits.

**Rule for what goes in:** was the change prompted by seeing a result? If yes, it is listed. Changes from new
evidence or a planned step are not, though two are named as done right: the measured supply response (its rule was
committed before the run) and the simulation (planned in the first pre-registration).

**Written in plain words, never decision numbers** (Jacob: a judge will not look them up). Each row says what changed,
what prompted it and how it moved the results. Draft rows (effects to be filled from the notebooks when written):

| What changed | What prompted it | Effect |
| --- | --- | --- |
| The baseline: a fading-trend method was added, then one method was chosen for every state (each county's average over its last three years, held steady) | How each method's past forecasts did against what actually happened, across every county | The national baseline used for every state |
| Arizona uses its own baseline method (the fading trend) instead of the national one | Its past forecasts missed least on Arizona's own counties | Arizona's five-year baseline 282,635 to 236,474 units; the fee cut 6,678 to 5,680 |
| The rule for calling a reform "the leader" (its low estimate must beat every other reform's central estimate) | Written after Arizona's results were known | Arizona has no clear leader under the rule; the ranking at central settings is given |
| The fee cut's saving is measured against each building type's price, never below its cost to build | Counties where the estimated value fell below the cost to build, which made the saving look too large (Apache's read as a 33% cut) | To fill from notebook 12 |
| The high uptake for 2-6 unit buildings uses Portland's middle housing alone, applied only where projects pay in the best case | The range looked too wide; checking it showed Portland's figure also counted ADUs, and the high rate was applied even where projects do not pay | Arizona's 2-6 high end 21,822 to 12,310 units |

## C1. Building codes, not zoning, as the block on middle housing: Ready

**Plan (Jacob, 2026-11-26):** agree, as a **sensitivity test regardless of what it shows** (the cost ratio without the
code is our assumption, not measured). The model's building cost per unit jumps at three units (0.44 of a new house
for a duplex, 0.63 for 3-4 units), measured from permits before HB 2721; part of the jump is likely the building code
(commercial code and fire sprinklers at three or more units), which A.R.S. 9-462.13 now bars for middle housing in
cities of 75,000 or more. The test sets the 3-4 unit cost ratio to the duplex's only where the law applies (the
covered cities' lots, from the shares the 2-6 scenario already computes), reruns whether projects pay, and reports
which counties flip. A notebook and a short results note, labelled a test, not a forecast. About half a day to a day,
after the simulation and before the paper.

**Where it shows (Jacob):** the Home tab and Research, possibly elsewhere (Results, the Pro Forma). If triplexes start
to pay, the finding is that the barrier is partly the building code, which Arizona has begun to remove; if not, an
obvious objection is ruled out.

## K1-K10. Cleanup before the repository is public: Ready (Jacob, 2026-11-26)

| Item | Plan |
| --- | --- |
| K1 | Reword the disclosure to match practice: "The full test suite runs before every commit, by the pre-commit hook or, where the hook was skipped, by hand in parts, and again on every push." (Many commits skipped the hook because the full suite exceeds the AI tool's time limit; the tests were run by hand in parts.) |
| K2 | Regenerate the software bill of materials and add its check to the test script. |
| K3 | Remove the sponsor's name from the About page (the Official Rules bar its use). |
| K4 | Remove the email line from the records-request note. It is a city's public records address, so git history is left alone (cleaning history would need Jack's approval). |
| K5 | Claude reads each of the seven terms pages (League of Arizona Cities and Towns, Mesa, Tempe, FHFA land prices, California HCD, the Maricopa Assessor, Freddie Mac) and drafts the table: the page, what it allows, the quoted clause. A person confirms each row against the page (a few minutes each), as for any AI-found source. |
| K6 | Generate the hand-typed figures in the page code from the data, with a test comparing them. |
| K7 | Keep the seed (the simulation uses it); no interim relabelling, since the simulation replaces today's ranges. |
| K8 | State the county permit years as 2000-2025 everywhere. |
| K9 | Claude drafts the README team section, the data provenance placeholders and a deployment note; Jacob, Jack and Luke each edit their own line. |
| K10 | Update the 11 requirement checks that now pass but show an old status. |

## The order of work, once agreed

Every item above is Ready (gone through by Jacob, 2026-11-25 and 26). After the meeting, the actions file's Status
column is set from what Jack agrees, and the work goes in this order:

1. **Cleanup for December 1 and the public repository (December 7):** K1-K10 (K5 needs a person to confirm Claude's
   readings; K9 needs each person's own line).
2. **The Monte Carlo simulation** (80% ranges, the reason stated; the fee cut's cost per added unit as a range, F2;
   the backtest coverage of the new ranges, F3).
3. **The blind-test lock** with the simulated range (B1; fallback December 4 with today's ranges), then the test.
4. **The fee analysis finished:** the real-fee run beside the benchmark (F1); the building-code test (C1).
5. **The parking forecast** (P1), start to finish.
6. **The paper** with all four reforms, including the appendix of changes made after results were seen (F4).
