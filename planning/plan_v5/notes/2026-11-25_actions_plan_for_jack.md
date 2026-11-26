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

**Order (sequential, Jacob 2026-11-25):** 1. the blind-test lock (the review's condition); 2. the simulation, for
the three current reforms; 3. parking, start to finish (evidence, forecast, added to the simulation, dashboard and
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
| Range reported | The middle 80% of runs, the target the backtests measure against (F3), so the claim can be checked. |
| Comparing reforms | One line such as "the fee cut adds more units than 2-6 buildings in X% of runs". |
| Draws and seed | 10,000, with the seed already in `config/preregistration.yaml` (20261216). K7: keep the seed. |
| Simulator | The same draws in the page (about 2,000, instant), so its range matches the engine; the existing test checks they agree. |
| Not drawn | Whether the formulas themselves are right (model uncertainty): the blind test and the leave-one-out check test those, and the paper says so. |

**Expected effect:** the zoning ranges narrow (all inputs at their extremes together is rare). The fee cut's range
likely **widens**, because the land share and the baseline's error come in; that is the honest range.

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

## Items to go through

| Item | Status |
| --- | --- |
| F3. One headline baseline | To discuss |
| F4. Disclose changes made after results were seen | To discuss |
| C1. Building codes, not zoning, as the block on middle housing | To discuss |
| K1-K10. Cleanup before the repository is public | To discuss |
