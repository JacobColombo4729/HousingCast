# Priority queue

Everything the team plans to do, most important first, small tasks included. Larger tasks are broken into
numbered steps. Keep it current: update it in the same commit whenever a task is finished, added or
reprioritised, and place each new idea where it belongs by its importance and what it depends on (D-108,
D-149). Finished tasks are removed; the decision log keeps the record.

**What's next.** The task under **Next** is the answer to "What's next?": exactly one task, the first step
of the most important work that can start now. When it is done, the following step takes its place.

**Review actions.** The actions after the November 22 audit (`docs/reviews/ACTIONS_2026-11-22.md`) live here as
queue items tagged `[review B1]` and so on (see "Review actions" below); the file keeps the review, its "done when" tests and the team's
Status for each. Work on a tagged item only once the team marks it Agreed or Changed there; a Rejected one is
struck out here with the reason.

**Deadlines:** Dec 1 full requirements review · Dec 7 repository public · Dec 10 feature freeze ·
Dec 12 early submission target · **Dec 16, 11:59 pm ET submission deadline**

## Next

**Finish v5 (Jacob, 2026-12-20): one item per branch, in this order.** The v6 redesign is paused; v5 is the product.
From the v5 UI/UX audit of 2026-12-20. Done 2026-12-20: Simulator accessibility (the map and reform cards no longer nest controls; the details toggles and tick boxes are 24 px).

1. **Phone overflow.** The Simulator (2 px) and Evidence (15 px) pages scroll sideways at 390 px wide.
2. **Audit opens on the last run.** The tab shows "481 tests: 481 not run" on opening; show the saved full run instead (481 passed, 2026-12-20).
3. **Typed result on Home.** "$10,600-$16,300 fees on a new infill house" is typed in `pages.js`; read it from the data, per the rule that no result is typed in page code.

**W4-W5 stay open** (Jacob, 2026-12-02: Home's layout stays as it is for now). Next: Priority 2. Done 2026-12-03: the notebook refresh (item 3 below; branch `review/notebook-refresh`): every Findings section states the current run, without dated notes or superseded records; "margin" for "room"; New Mexico only as a comparison state. Done 2026-12-02: New Mexico runs on national data like every state but Arizona (D-169; branch `review/national-data-nm`). Then, each on its own branch: the Simulator's "Metro size" filter (D-166; branch review/metro-filter, done 2026-12-02); later the brief per county and a stronger Evidence tab (more figures from the sources already gathered, without overwhelming). The plan for Jack: `planning/plan_v5/notes/2026-11-28_actions_plan_for_jack.md`. Working rule D-160:
one item per branch and pull request.

Done 2026-12-02: W2-W3 (D-168): one story about public cost ("what the public gives up or gets back per added unit"; "city fees forgone" for the fee cut; "That money moves to builders, landowners and buyers", never "not money lost"); Permavia removed for A.R.S. 9-835 (R103); Gabriel and Kung's citable June 2024 version (R51, 11.9% to 33.0%) and Manville et al. 2023 (R104) on approval time; `tests/test_wording.py` refuses the old citations.

### Added 2026-12-03 (Jacob decides later; raise again soon)

1. **E2 building-code test: headline and wording (Jacob). Decided 2026-12-03: not a headline; a supporting finding in the Results tab's HB 2721 line and a paragraph in Research 6.4, in words only (the test's figures stay in notebook 24; a table on the site would need the test in the export pipeline).** Notebook 24 and `planning/plan_v5/notes/2026-12-03_E2_building_code_test.md`: where A.R.S. § 9-462.13 bars the commercial code, triplexes pay in Yuma (+$5,517 a unit) and about break even in Maricopa (−$265, from −$84,972); Pima and Coconino stay short; the duplex stays the best size, so the 2-6 units result does not change. To decide: whether it becomes a headline (paper, Results tab, policy document), and its wording. The Results tab line on HB 2721 ("could narrow the jump where it applies") is the natural place to update once decided. Read with it the breakdown (notebook 24, "What makes up the drop"): in Maricopa construction with its soft costs is 73% of the duplex-to-triplex drop, lower value per unit 42%, cheaper land −15%; so the honest line is "cost is most of the cliff, not all of it."
2. **After the freeze: find out what drives the triplex cliff (Jacob decides whether).** Notebook 24 assumes the whole 43% construction jump is the commercial code. Ways to test it, strongest first: (a) write down, then later run, a before-and-after test of cost per unit in 3-4 unit permits, covered cities (75,000 or more) against smaller ones, from January 1, 2026; check first that it reads nothing from the blind-test cities before Jack confirms the predictions; (b) check whether Arizona cities set permit values from the ICC building valuation table, whose apartment and house rates differ, which could make part of the jump a valuation artifact; (c) check whether units in 3-4 unit buildings are larger; (d) check whether the lender values for 3-unit buildings come mostly from older buildings, which would understate a new triplex's value; (e) ask Mark or a builder for a triplex priced under each code (expert questions already ask).

### Jack's review 01B (2026-12-03): the list

Jack's answers and Jacob's decisions, December 3. Jacob decided: the honesty lines and the fee card (Jack 2e, 2f) and S1's middle path go ahead without the call.

**Tonight (small, decided):**

1. **Honesty lines (W5).** *Done 2026-12-03.* Home and the paper's conclusion: each reform adds only 0.4-2.4% to what Arizona builds anyway, and our own tests say the estimates are probably low. Figures read from the data.
2. **Fee card leads with the net figure** *Done 2026-12-03.* (about $1.2 million of city fees forgone per added unit); the payback moves into the detail.
3. **S1: national-data states.** *Done 2026-12-03 (`review/s1-national-states`): the reform cards, chart, bracket and rankings are hidden outside Arizona; the map keeps every view, labelled national data (Jacob, for Jack to review); the county table drops the reform columns; sanity check found the yearly range runs mostly upward (low about 5% under the middle, high about 50% over) and in Texas tops its record (333,900 a year against 265,955 in 2021): to discuss with Jack.* *Band test done 2026-12-03 (D-170): the national bands are now centred; Texas's top is still about 4% above its record.* Every state but Arizona shows its baseline and whether a typical project pays, labelled "national data only"; reform verdicts (units added, rankings) hidden. One switch. Then check 2-3 states' baselines against their actual permits.
4. **Payback, one definition.** *Done 2026-12-03.* Home ($200.9 million: taxes plus the $25,000 fee each added unit still pays) and Table 6 ($84.1 million: taxes only) use the same definition everywhere.
5. **Home's range sentence:** *Done 2026-12-03.* "low to high setting of every assumption" becomes the 10,000-run simulation.
6. **ADU card line:** *Done 2026-12-03.* the typical newly allowed lot (towns of 75,000 or fewer), weighted by those lots, so it does not seem to contradict Maricopa's +$14,000.
7. **Record year source:** *Done 2026-12-03.* 90,851 (2005), the sum of Census's county permit files, named on the page (Adam had 88,759 for 2004 from another series).
8. **About tab:** *Done 2026-12-03.* remove The Turnout and Arnold Ventures (K3); fix the cut-off "the repository is public;" sentence.
9. **K4:** *Done 2026-12-03.* remove the e-mail address from `planning/plan_v4/notes/2026-11-09_D17_records_requests.md`; leave the git history alone.
10. **E1b dropped, with the reason:** *Done 2026-12-03.* our notes already hold Phoenix ADU counts (Nov 9: 398 certificates of occupancy, 2024 to February 2026; Nov 24: 61 ADU-like matches). Update ACTIONS E1b.
11. **Done (2026-12-08): the fee cut's cost per added unit is the simulation's middle everywhere.** About $1.20 million (80% range $851,000 to $2.03 million) on Home, Results, the Simulator (scaled with the dials, as its range is), Research, the policy document and notebooks 12 and 22; one helper, `feeNetMiddle` in core.js. The Simulator's worked arithmetic (project.js) still shows the computation at central inputs.

**Next (by December 4-6):**

0. **Rebuild every national-data state** with `bash scripts/build_rough_states.sh` (Jacob; their bands changed with D-170; only New Mexico's files are committed).

12. **E1a: the Scottsdale predictions file** *Done: committed (401d503) and merged; Jack counts December 5-6.* (due December 4; drafted December 4 on `review/e1a-scottsdale-predictions`: BLIND-SCOTTSDALE in `config/preregistration.yaml`, notebook 25; waiting on Jacob's check of R87-R89, the commit and push, then Jack's confirmation): ADU and guest-house permits combined; baseline 2022-24, test year 2025, 2026 a labelled check; low, middle and high (80%) for the added count; the "law did nothing" prediction; the pass mark; county-to-Scottsdale steps (eligible lots, uptake, ramp) each sourced; Ordinance 4687; the exact rule for which permits count. Jack pulls Scottsdale's open-data permit table (layer 12; not the Building Permit Reports page, which cannot identify ADUs) and holds back 2025 onward until he confirms.
13. **E1c** (read-only re-screen of the other covered cities) and **E1d** (write the ZIP test's rules; build only if time allows). *Done: the screen (docs/BLIND_TEST_CITY_SCREEN.md, Scottsdale only) and the ZIP test's rules (ZIP-TEST in config/preregistration.yaml); the ZIP test's build waits on time.*
14. **Audit tab content:** *Done (D-172, `review/audit-tests`): the test suite by category, run from the page, results file and PDF.* Rerun commands, the run stamp, which notebook makes which figure; replaces "Full audit coming soon".
15. **F4 appendix:** list the changes made after seeing results, including the switch to the simulation, the range rebuild, and the national bands centred by the pre-registered band test (D-170).
16. **K5:** confirm no noncommercial-only data ships. **Done 2026-12-05:** every source's terms read on the publisher's page and recorded in `config/datasets.yaml`; none restricts our use (Mesa open licence, Tempe CC BY 4.0).
17. **F1 (if it fits):** a labelled second column halving Arizona's actual fees beside the $50,000 benchmark; otherwise a sentence and a next-steps entry.
18. **Done (D-178): Next steps, a section on the About tab:** parking minimums, the ZIP-code test, economic scenarios, comparing two projects, the developer's side of the bond comparison, the house already on the lot, city and county operating costs, and affordability. The three "Coming" placeholders (Simulator, Pro Forma, Results) were removed.
19. **Written deliverables:** page-count check and polish of the Overview (25 pages) and Policy Comparison (4 pages); export the SBOM again.
20. **Figures and tables in the notebooks** (the nine Research figures first).

**For the call with Jack:**

21. The blind test, start to finish: who does each step by when (proposal: predictions Dec 4; Jack confirms Dec 5; Jack pulls and counts 2025, Dec 5-6; compare Dec 6; written up Dec 7-8); how to word a fail; what to say if zero is inside our range.
22. Placeholders: bond yields, comparing two projects, the economic scenarios: finish or move to next steps.
23. The share of ADUs that are new housing units: keep 100% (no source) or lower it (v4 used 85%, also unsourced); a change is disclosed under F4.
24. Owners and dates for the Overview, Policy Comparison, deck and video.

### Added 2026-12-03 (site plain-text branch)

1. **Done: one middle everywhere** (see item 11 above).
2. **The ranking rule's "leading group" (done on `review/site-plain-text`):** two reforms that each clearly beat the third, but not each other, now "tie for the lead" on Home and Research, instead of "no clear leader". Still to align: notebook 12's supply checks (and so assemble.py), which use the old single-leader rule; the policy document has no leader wording.

### Blind test: every place it touches (Jacob, 2026-12-03; keep current)

When the blind test (E1a-E1d) moves, update each of these together. Add a line whenever a new place mentions it.

- **Rules:** `config/preregistration.yaml` (the ZIP test's rules, E1d; the predictions file, E1a: BLIND-SCOTTSDALE, and ADU-CHECK pointing to it).
- **City screen:** `docs/BLIND_TEST_CITY_SCREEN.md` (E1c). **Counts:** `config/blind/scottsdale_counts.csv` and its README.
- **Queue and review:** `docs/reviews/ACTIONS_2026-11-28.md` E1a-E1d; this file's `[review B1]` lines; `planning/plan_v5/notes/2026-11-24_B1_blind_test_cities_proposal.md`.
- **Research tab (`design/mockups/v5/js/research.js`):** the abstract's placeholder ("the out-of-sample ADU test"); gap G8 (the out-of-sample ADU test) and G3 (event study of HB 2720) with Figure 8's placeholder in section 7; the paragraph saying the blind test "is still to come"; the gaps note that "blind-test cities stay closed".
- **Notebooks:** notebook 20 (leave one precedent out) calls itself evidence for the blind test; notebook 25 (`25_scottsdale_blind_test.ipynb`) holds the prediction now and gets the results section once Jack has counted.
- **Guides:** `docs/guide/CORE_QUESTION.md`, `docs/guide/KEY_DECISIONS.md`, `docs/guide/GLOSSARY.md`.
- **Code:** `src/housing_model/blind.py` and `tests/test_blind.py`.
- **Requirements:** `docs/challenge-requirements/status.yaml` (evidence for the validation requirement).
- **Results (D-179):** scored from the counts (`housing_model.blind.score`) into the site's data; shown on Home, the Audit tab, Research (abstract, 6.1, 7.6, 8.1, conclusion), Research 2, both generated documents and notebook 25.

### Added with the Audit tab's test suite (D-172)

0b. **Done (D-178): the ZIP-code test is on the Next steps section** (About tab) beside parking: rules written in advance (ZIP-TEST in `config/preregistration.yaml`), not run before the freeze.
0a. **Done: every Findings number traced (D-176).** `python scripts/checks/findings.py` reports 0 untraced (81 on the first run). The last 16 are now printed by their notebooks (1, 4, 5, 9, 11, 13, 15) or fixed where stale: notebook 5's New Mexico premium alone is 2.17 (was 2.19; pooled 1.54, was 1.55 in one place); notebook 17 drops New Mexico (no longer built in) and now names 6 Arizona counties where 2-6 pays (was 4). Notebook 22 now times property tax as the model does (ramp where projects pay, flat where not, each county's own path), so its payback equals notebook 12's: $20,289 per added unit for 2-6, $8,742 for ADUs.

0. **Parking (Jack, 2026-12-07; D-174):** dropped for the submission; its three placeholders are removed from `config/parameters.yaml` (values kept in `planning/future_work.md`). Still to do: the Next steps page with parking first (item 18), and one limitation line in the Policy Comparison and Research that small buildings' surface parking is not counted. The next full rebuild drops the three from Research's Appendix F (site data still lists them until then).

1. **At the freeze:** open the Audit tab from `bash scripts/run.sh`, press Run all and Rerun the notebooks, and commit the results file (`design/mockups/v5/data/audit_results.js`) so the submission ships with its last full run (the final rebuild refreshes the tab's list of tests).
2. **Node for the Simulator dial tests.** *Done (D-173, `review/dials-engine`): the dial tests run the page's JavaScript in V8 through the mini-racer package (ISC, about 20 MB), which setup installs; no separate Node install.*
3. **Optional:** give the roughly 40 tests that borrow their class's description a comment of their own, so each row on the Audit tab says exactly what it checks.

### Added 2026-12-05 (requirements review)

1. **Before submission:** fill Data Provenance's three template sections (Cleaning and Preparation, Known Limitations, Restricted or Personal Data; DATA-2); team names in `NOTICE` and the README's Team section (TG-44, DEL-5; names from Jacob); remove the template's opening instructions from both written deliverables (DEL-4, DEL-6).
2. **After the challenge, if HousingCast is used commercially:** read every dataset's terms again (`config/datasets.yaml`) and the county assessors' commercial-purpose rules (A.R.S. § 39-121.03) before that use. The terms were checked on 2026-12-05 for non-commercial research only (`docs/DISCLOSURES.md`).

### Added 2026-12-02 (Jacob's requests and what this session's checks found)

1. **New Mexico becomes a national-data state like every other state but Arizona (Jacob, 2026-12-02; branch `review/national-data-nm`).** Remove its state pack (`config/states/NM.yaml`, its state laws) so it runs on the same national-data path as Texas or Kansas, labelled "National data"; take New Mexico out of Home, Research, Pro Forma (Arizona only, which also fixes national-data states appearing there once loaded in the Simulator, such as Texas) and the policy document; update the notebooks and tests that compare Arizona with New Mexico; a new decision reverses D-111. **Keep New Mexico's two data files committed** as the one national-data example that ships with the repository (the others are built locally by `scripts/build_rough_states.sh`, D-140), so a judge who clones the repo can open a state with less complete data (JUDGE-P4, Rules §8: methods applied to states with less complete data are judged more favorably).
2. **Rewrite the Research tab in Jacob's own words (Jacob).** The tab is AI-drafted; after the Research sweep fills its gaps, Jacob rewrites it section by section. Keep every figure read from the data (D-165) and every claim cited; Claude can check each rewritten section against the numbers and sources.
3. **Refresh the notebook findings and wording before submission (Jacob: must do).** Some notebook findings still give older figures and say "room"; bring each Findings section up to the current run and say "margin per unit" (D-167). The site and documents are already current (D-165).
4. **README polish before submission.** The starter template's instructions are still in it ("Fill in the exact commands a stranger would run..."); the Team section is a placeholder; "held at its average of the last three years" is out of date for Arizona (fading trend, D-157); it says 26 public datasets (now 27).
5. **Still open from earlier:** tell Jack and Adam that D-164 reverses M1's rule; Jack's confirmation for the Scottsdale blind test (E1a: city, years, pass mark) is overdue; review item R0 (read-only check of the November 22 items).
6. **"Arizona on national data alone": decide where it goes (recurring; raise from time to time, Jacob, 2026-12-02).** Run Arizona a second time through the national-data path (no state laws, city fees, local land sales or Arizona tax rules; the national baseline method) and compare its three results with the full model's, every input central, to show how far off the national-data states may be (JUDGE-P4). Suggested places, not decided:
   - **Research, section 7 (validation):** a short subsection, "Arizona on national data alone: how far off the national-data states may be", with a three-row table (reform, full model, national data alone, difference) and a paragraph on why each differs (for example, ADUs far too high because national data does not know a state's ADU law). The main home if any.
   - **Simulator:** one grey line on the side card of a national-data state only, from the data, e.g. "How far off can national data be? We ran Arizona on national data alone and compared it with its full model: the fee cut comes out within X%, 2-6 units Y% higher, ADUs Z times higher, because national data does not know a state's ADU law (Research 7.5)."
   - **Policy document,** under "What the Tool Cannot Say": "States without their own data. Every state but Arizona runs on national data alone. Run that way, Arizona's own results change by: fee cut {x}, 2-6 units {y}, ADUs {z}. Treat other states' ADU and 2-6 results as upper bounds where state law already allows some."
   - Not on Home. Notebook 15 already found Arizona's ADU result about 9.1 times higher without its state laws. Builds on item 1's single national path.

**Lower priority:**

7. **The Simulator's "Economic scenario" buttons** (Unfavorable / Baseline / Favorable): removed and listed under Next steps (D-178, 2026-12-09; replaces "stay disabled and marked coming", 2026-12-02).
8. **Review W4 and W5 stay open** (Jacob, 2026-12-02): Home's layout is unchanged. Proposals made and set aside: W4, cards trimmed to number, range and one line, with the three bullets behind a toggle and one verdict sentence; W5, the two findings ("each reform adds 0.4% to 2.4% to what Arizona builds anyway"; "tested on four places that changed their laws, the uptake rates give 0.31 to 0.58 of what they measured", notebook 20) on Home or only in the Research conclusion.

Jacob, on GitHub (no queue item needed): branch protection on main (require a pull request and the CI "test" check); close Dependabot's five version-update pull requests, pandas with "ignore this major version" (no Dependabot alerts are open). Done: the one-page PDF for stakeholders.

Done 2026-12-02: W1, "margin per unit" replaces "room" everywhere readers see it (D-167); `tests/test_wording.py`.

Done 2026-12-02: M4, the typical project labelled with its weighting and given by metro size (D-166): large metros, smaller metros and rural, from the USDA's 2023 Rural-Urban Continuum Codes; Research 6.5 and Table 11 discuss the groups and Pima; every count of counties says the lots and units they hold; `tests/test_typical_label.py` and `tests/test_metro.py`.

Done 2026-12-01: M3, one model run for every number (D-165): `scripts/rebuild.sh` after any model change; a test
fails on a typed result, a stale document or two run stamps.
Done 2026-11-30: ranges from forecasts made since 2013 (D-164; reverses M1's "keep every past year": tell Jack and
Adam). Arizona's range 180,100 to 290,400, under its record.
Done 2026-11-30: the cone and the state brief (D-163): each year's band from past misses that many years ahead; the
Simulator's sidebar chart opens the state's full five-year forecast.
Done 2026-11-30: M2, the fee cut's cost with its 80% range, as a transfer, and at published supply responses
(D-162; at Saiz's and Wheaton's Phoenix values the fee cut leads).
Done 2026-11-28: M1, the baseline range from the statewide total's past misses, with the record year shown beside
it (notebook 1; Arizona 38,100 to 98,600 a year against its record of 90,851 in 2005, the reason shown on the site).
Done 2026-11-28: G4, the simulation (D-161): 10,000 runs drawing every uncertain input at once; every result leads
with the middle and shows the 10th to 90th percentile. Arizona: 2-6 units 5,580, fee cut 4,840, ADUs 870.

`[review B1]` (the blind-test cities, E2 step 2) waits on Jack's and Luke's reply to the 2026-11-24 proposal.

## Review actions (a queue of their own)

The actions after the November 22 audit, in the order their checkpoints set (`docs/reviews/ACTIONS_2026-11-22.md`).
**"What's next in actions?"** is answered from this list: the first item not done whose Status is Agreed or
Changed; if none is agreed yet, the first item not done, with its Status. Status comes from the actions file;
each line points to where the work sits in this queue.

| Order | Action | Status | Where in this queue |
| --- | --- | --- | --- |
| 1 | `[review B1]` Lock blind-test predictions (before any new city records arrive) | Open | Next (E2 step 2); D2 |
| 2 | `[review B2]` Pre-register a check that can run now | Done (2026-11-22) | E2 step 0 |
| 3 | `[review S1]` Scenario results only for reviewed states | Open; conflicts with D-155 | D5; task 14 |
| 4 | `[review F1]` Real fees beside the benchmark | Open | E12 step 1 |
| 5 | `[review F2]` Cost per added home as a range | Open | E12 step 2 |
| 6 | `[review F3]` One headline baseline | Open | E12 step 3 |
| 7 | `[review F4]` Disclose changes made after results were seen | Open | E12 step 4 |
| 8 | `[review K1]` Disclosure about the pre-commit tests | Open | Small task 24 |
| 9 | `[review K2]` SBOM, and its check in the test script | Open | Small task 25 |
| 10 | `[review K3]` Sponsor's name | Open | Before December 1 |
| 11 | `[review K4]` Email address in the records-request note | Open | Small task 27 |
| 12 | `[review K5]` Terms of the six "to confirm" sources | Done 2026-12-05 | Small task 29 |
| 13 | `[review K6]` Typed page numbers from data | Open | Before December 1 |
| 14 | `[review K7]` Unused seed; ranges called "bounds" | Open | Small task 26 |
| 15 | `[review K8]` County permit years | Open | Small task 21 |
| 16 | `[review K9]` README team, provenance placeholders, deployment note | Open | Small task 34 |
| 17 | `[review K10]` Requirement statuses | Open | Before December 1 |
| 18 | `[review C1]` Model run with the code cost jump removed (by the freeze) | Open | E6 step 1b |
| 19 | ~~`[review P1]` Parking scenario~~ | **Dropped** (D-174) | D4; task 12 |

When the team sets a Status in the actions file, change it here in the same commit.

## Essentials (Jacob, 2026-11-21)

What matters most right now. National-data states can keep wide ranges; **Arizona's estimates should be
tightened so they are more reliable**, with evidence, not by narrowing ranges by hand.

**E1. A fee cut that follows the challenge's scenario to the letter** (L4). *Claude, Jacob.*
1. Source the split of the $50,000 across planning, environmental review, building and impact fees in
   Arizona. **Drafted for Phoenix (2026-11-21):** impact fees are 70-82% of a new house's fees, building
   12-29%, planning and environmental review a few percent; totals about $10,700-$46,100, below the Handbook's
   $50,000 (note in `planning/plan_v5/notes/`). Jacob checked the sources (2026-11-21). Tucson drafted (about $12,400-$22,500 a house, $16,700 typical;
   2026-11-21); Mesa about $12,500 a house, mostly its $9,528 water and sewer capacity fee (Ordinance 5970,
   R79); its last impact fee ended July 27, 2026 (R80, R81). Gaps listed in the note; R59-R84 checked by Jacob (2026-11-22).
2-3. **Done (2026-11-21, notebook 19, D-150):** infill house fees $10,600 (Phoenix) to $16,300 (Tucson), 70-79%
   impact fees; land share by fee mix 23-42%; SB 1162's review clock costs about $2,000-$2,800 in interest;
   ch. 121's deferral saves $240-$410; Terner's Tucson response per dollar is several times ours (to E3). Still
   open: ask Mark Stapp whether Arizona has any state environmental review like CEQA.
4-6. **Done (2026-11-21, D-151):** the fee cut keeps the single 20% land share, with the by-type share as a
   robustness check (Arizona's fee cut 11,900 instead of 15,530 homes, still the most); a cut dial for each fee
   category on the fee card; "How we calculated" and the paper's section 7.3 updated.

**E2. Test the model on data it was not built from** (L5, D2; Jacob's top priority). The baseline is already
tested out of sample (148,464 past five-year forecasts across every county); **no reform estimate is yet**.
*Jacob, Claude.*
0. `[review B2]` **Done (2026-11-22, notebook 20, rule LOO-PRECEDENT committed before the run):** passes, narrowly. Held
   out in turn, California is predicted at 1.03 times what it measured, Seattle 0.59, Minneapolis 1.98 (just
   inside a factor of two), Portland 0.43 (missed); 3 of 4 inside the rebuilt range. For context, the model's
   own rates carried onto each window give 0.31-0.58 of what each place measured: the ADU and middle housing
   uptake is probably on the low side (for D-133's review).
   Census permits undercount ADUs and middle housing (Portland's 2-4 home permits fell to 34 in 2025 while the
   city reported over 1,400 middle housing and ADU homes), so compare against each city's own counts where the
   notebooks have them.
0b. **Leave one precedent out, version 2: more places** (after the blind-test cities are set). A separate run;
   version 1's result stays as recorded. Name every new place, its window and the rule in
   `config/preregistration.yaml` (LOO-PRECEDENT-2) before computing any new place's rate. First from data in hand:
   California's cities one by one from the HCD file (one state law, so they count as one place in the pass rule),
   and California's SB 9 (lot splits and duplexes) if the HCD file records it, as a second middle-housing
   precedent with very low uptake (Paavo Monkkonen). If enough places of each type, test ADUs and 2-6 homes
   separately (Portland's and Minneapolis's misses point to separate rates). *Claude.*
0c. **Version 3: other reforms with published counts.** Each needs a new data source and a licence check:
   other Oregon cities under HB 2001 (2019), Austin's HOME rules (2023), Raleigh's missing middle (2021),
   Montgomery County, Maryland's ADUs (2019), Auckland (2016, R35). Named and pre-registered before their rates
   are computed, as for version 2. *Claude, Jacob checks each source.*
1. Ask Mark Stapp which Arizona cities covered by HB 2720 already allowed ADUs before it.
2. Choose three or four covered cities whose permit data no one has opened (candidates: Chandler, Gilbert,
   Scottsdale, Glendale) and the years to test.
3. Write the test, measure and pass mark into `config/preregistration.yaml` (ADU-CHECK) and fill the
   placeholders in `docs/guide/CORE_QUESTION.md` (which cities, what pass mark, by when).
4. Commit the model's predictions for those cities before anyone downloads their permits.
5. Get the permits (open data or records requests).
6. Compare and report the result, whichever way it comes out.

**E3. The supply response, which sets most of the fee cut's range** (L1, D3). *Claude, Jacob.*
1. A one-page brief from our references (R31 Saiz, R32 Baum-Snow and Han, R43, R44): which kind of estimate
   fits a five-year statewide forecast. Add the direct evidence on responses to a cost on building, which is
   what a fee is: inclusionary zoning cut building 28% in California (R52); in New York, a 20% cut in
   construction costs raises the floor area added by 2060 by 15%, about 0.75 per 1%, inside our 0.3 to 1.6
   range but over 40 years, not five (R54). Terner's Tucson fee result (R55) can be put in the same units
   using our builder room. **Drafted (2026-11-24):** `planning/plan_v5/notes/2026-11-24_E3_supply_response_brief.md`.
   A short-run flow response like R43's fits best; the range's ends borrow stock elasticities; the flow evidence
   fits the central 1.0 but says the response is front-loaded, and one simulation (R55) is far higher. No change to the model; follow-ups listed in the note. A person checks it.
1b. **Terner's fee scenario, Arizona (done 2026-11-24):** only Tucson is public; apartments, implied 1.6-4.4 (W3.md,
   TERNER-FEE).
1c. **Our own supply curve, every state (pre-registered as SUPPLY-CURVE, 2026-11-24).** County-year permits against
   last year's builder margin (FHFA value less land less declared cost), 2012-2024: one slope from every U.S. county
   for every state, and Arizona's own slope as a layer beside it. **Done (2026-11-24, notebook 21, D-156):** every
   U.S. county 0.43 (0.32-0.54), now the model's value for every state; Arizona's own counties too uncertain
   (-0.11, -0.87 to 0.65), so Arizona uses it. Next: an Arizona fit by ZIP code (Maricopa, Pima), pre-registered first.
2. **Done (2026-11-22):** Jacob checked R29-R32, R34 and R35. Still to check: R33 and R36 (not on the dashboard).
3. Ask Leah Brooks or Paavo Monkkonen the sharper question: is a metro-level, long-run response like Saiz's
   Phoenix 1.61 more fitting than a neighbourhood-level, short-run 0.3? (Expert question 4, task 19.)
4. Record the answer as a dated source; narrow the range only if the evidence supports it.

**E4. The land-price share, which rests on a handful of studies** (L2, D3). *Claude.*
1. **Done (D-151):** in "Which inputs move each result most" (80% / none: 3,880 to 19,410 homes in Arizona).
2. By fee type: **done in notebook 19** (23-42% by city fee mix); entering it in the model is E1 step 4's decision.
3. Ask a land economist (expert question 18).

**E5. Middle-housing uptake, which comes from out-of-state cities** (L3). *Claude, Jacob.*
0. **First (Jacob, 2026-11-25: the range is unacceptable).** The high rate, 2.7 (Portland, R9 p5), counts ADUs and
   middle housing together. Count Portland's middle housing alone from its report's breakdown by type, express it
   per 1,000 newly eligible lots a year, and set the high from middle-housing precedents only (with step 5's).
1. Source Paavo's SB 9 evidence (about 20 projects in its first year, with an owner-occupancy rule) as
   support for the low end.
2. In a notebook, consider tying uptake to whether the typical project pays for itself in each county.
3. **The house already on the lot.** *Done 2026-12-09 (notebook 26; Research 6.3, G11): counting the median house, no county's 2-6 unit building pays; the model is unchanged, the result read as the upper end. Next step: a switch priced on the cheapest houses.* The 2-6 home project counts only the lot's land value
   (`small_building_rooms`, `src/housing_model/projects.py:383`), as if the lot were empty. Rollet (R54) finds
   the cost of replacing an existing building is the main brake on redevelopment. In notebook 11, test adding
   the existing house's value above its land, plus a sourced demolition cost, and see how the share of
   counties where a 2-6 home project pays changes. A decision before it enters the model.
4. Check whether Arizona's adopted building codes move buildings of 5 or more homes to the commercial code
   (the model prices 5-6 home buildings like 3-4); ask Mark Stapp.
5. Cross-check against broad upzonings elsewhere: Auckland's 2016 upzoning (about 21,800 more homes in five
   years, R35) as a high-end precedent, converted to homes a year per 1,000 newly eligible homes; Chicago
   (R34) and New York (R54: 9% of new capacity built in ten years on ripe parcels, about 3% under a uniform
   upzoning) as cautions that little gets built where prices are low, which supports the rule of the low
   rate where projects do not pay. Also Terner's Tucson forecast (R55): about 225 more homes a year on
   single-family lots under a six-home rule, roughly 2 a year per 1,000 single-family lots (an estimate from
   its parcel shares, to be checked), near our high end.
6. Update notebooks 6 and 12 and the parameters with what holds up.

**E6. Arizona's current law, completed** (Jacob: three laws look thin). The model's current law has HB 2720,
HB 2721 and HB 2928 plus three local ADU reforms (`config/states/AZ.yaml`, `config/reform_events.yaml`). *Claude,
Jacob checks each law.*
1. **HB 2721's other provisions** (A.R.S. 9-462.13, R30): cities covered may not require the commercial building
   code (or sprinklers) for middle housing, and may require at most one parking space a home. Save the statute
   and session law (R30, G3); decide with Mark Stapp whether the duplex-to-triplex cost jump should shrink where
   HB 2721 applies (the model's cost ratio comes from permits before it), and record its parking cap in the
   baseline for the parking scenario.
1b. `[review C1]` **Run the model with the cost jump removed where HB 2721 applies** (by the freeze). A sensitivity,
   labelled as a test and not a forecast: drop the jump in cost per home at three or more homes, only in places
   A.R.S. 9-462.13 covers (cities of 75,000 or more), and report by county whether triplexes to sixplexes then pay
   for themselves. If they do, the possible headline is that building codes matter more than zoning in Arizona.
   *Claude; the team decides whether it becomes a headline and its wording.* Mark Stapp's questions 13 and 14.
2. **Laws 2026, chapter 121 (HB 2946, R76):** Arizona's new development fee law: fees deferred to the certificate
   of occupancy, ADU fees capped at 25% of a house's (non-water) and incremental water and sewer demand, no fee
   differences by home size, water and sewer growth fees after 2026 under the impact fee statute. Saved, effective
   September 12, 2026 (R77, R78). **Done (D-150):** in current law (`AZ-2026-HB2946`); its ADU cap prices the
   ADU's after-fees line; its deferral valued in notebook 19. Still to read
   Laws 2026, ch. 71 (SB 1566, malicious delay in residential construction) and ch. 123 (HB 2999,
   infrastructure finance districts).
3. **SB 1162 (2024, R21): done (D-150).** In current law (`AZ-2024-SB1162`); its review clock valued in notebook
   19. It also requires cities of 30,000 or more to report housing applications, permits and certificates of
   occupancy to the Arizona Department of Housing every year from 2025 (A.R.S. 9-469): a lead for Arizona's own
   permit counts (E2, E7 step 3).
4. **Search for other Arizona laws since 2019** that change what can be built or what it costs (lot splits,
   impact-fee limits, permit review by licensed professionals, rental limits in A.R.S. 9-500.39, others); each
   read on azleg.gov before it is entered; Mark Stapp confirms the list.
5. Verify Queen Creek's and Phoenix's ADU reform dates (flagged in `config/states/AZ.yaml`).
6. Each law gets an entry in `config/reform_events.yaml` with its citation; the state pack, the Simulator's
   state card and the paper's Table 1 then update.

**E7. Tighter Arizona ranges, from evidence** (Jacob: a must). Narrower only where evidence supports it; some
steps may widen a range, and that is reported. *Claude, Jacob.*
1. Uncertainty by simulation (build task 9, step 2) in place of all-low and all-high corners.
2. The supply response narrowed by evidence (E3), the input that sets most of the fee cut's range.
3. Arizona's own uptake evidence: Mesa's and Tempe's 2026 ADU permits when published; Phoenix's (2023),
   Tucson's (2022) and Queen Creek's (2015) local ADU reforms. **First check whether these are candidate cities
   for the blind test (D2); do not open their permit data until D2 is decided.**
4. Values for 2-6 home buildings measured in more counties (lenders' records; Maricopa's assessor file).
5. Calibrate the baseline's statewide ranges to their stated coverage (they held 64-75% against 80%).
6. Report each range before and after in the paper (Section 7), with what moved it.

**E8. Arizona's layer on the national engine: its own calculations and its own inputs** (Jacob). The national
engine runs for every state; Arizona adds calculations the national engine does not have, and replaces national
inputs with Arizona evidence. Each is a switch on top of the engine (off, Arizona runs like any state), one
formula a sentence long, shown as an "Arizona:" line in "How we calculated", with a notebook first (Jacob,
2026-11-25: keep it from getting overly complex).

*Arizona calculations (Jacob, 2026-11-25; trimmed to two before the freeze):*
- A1. **Arizona's own baseline: done (2026-11-25, D-157).** The fading trend that forecast Arizona's counties
  best; the national 3-year average shown dotted as a check. Fee cut 5,680 (4,227-7,134).
- A2. **Revenue to the state and cities:** E11, next.
- A3. **The cost of waiting: moved to future work (Jacob, 2026-11-25),** a sentence in the paper instead (small: the
  zoning reforms skip the rezoning clock, and $2,000-$2,800 changes no county's verdict). Was: interest carried during SB 1162's review clock and saved
  by Laws 2026 ch. 121's fee deferral, as a cost line in each pro forma (valued in notebook 19, $2,000-$2,800
  and $240-$410 a home; not yet in the engine).
- A4. Water (assured water supply, replenishment costs) and A5. city-level geography: future work
  (`planning/future_work.md`), too large before the freeze.
- A6. The building-code jump removed where HB 2721 applies: E6 step 1b (`[review C1]`, Open).

*Arizona inputs:* Fees are now Arizona's own (D-150);
construction costs (permit-declared values), lot values (FHFA), soft costs and 2-6 home values (lenders' records,
scaled from the state in many counties) still run on national formulas. Replace each with Arizona evidence where
it exists, keeping the national formula as the fallback for every other state. *Claude, Jacob.*
0. **The layer itself, done (2026-11-22, D-154):** `cost_layer` in the state pack, `housing_model.local_layer`,
   the override in notebook 12 and `assemble.py`, `lot_source` in the export, a hover note, and the Land row of
   "How we calculated" (Research Appendix A and Home). First entry: Maricopa's land (step 2), kept as a sensitivity
   row (middle housing 2,919 with sales land against 5,240 with FHFA's) until a second source agrees; FHFA stays central.
1. Construction: Pima's replacement cost per square foot by number of units (29,062 buildings), ICC's ratio
   between houses and small apartments, and QCEW's Arizona-to-U.S. construction pay, against the Census declared
   values and the 0.44 and 0.63 small-building ratios (notebooks 05, 07). Estimate 1.5 days.
2. Land: **Maricopa done** (D-154); Pima needs more sales matched to lot sizes (11 kept of 16,150 empty-land sales).
3. Soft costs: an Arizona source for small builders (Mark Stapp; builders' associations).
4. 2-6 home values: Maricopa's 2,904 and Pima's 801 sales of 2-4 home buildings, per home, in place of lenders'
   values scaled from the state (notebooks 16, 11; with E7 step 4). Estimate 1.5 days.
4b. Rents: HUD's rents by ZIP and Zillow's rent index, for the ZIP codes where newly allowed lots are, and
   1-bedroom rents for ADUs (notebooks 08, 09). Estimate 1.5 days.
4c. New-home value: Maricopa and Pima sales joined to year built, extending notebook 05's Maricopa check.
4d. Soft costs and margin: NAHB's shares of a new home's price to bound the soft-cost share (notebook 05).
5. Notebook first, in the notebook that already owns each input, under a section "Arizona's own evidence"
   (construction and new-home value: 05; small buildings: 07; rents: 08, 09; apartment values: 16); a new
   notebook only for a question none of them asks. Then the state pack and `assemble.py`; report what each
   change moves.
6. **Data downloaded (2026-11-22, `scripts/get_data.sh` section 12, `data/raw/az_cost_layer/`):** Maricopa
   sales affidavits (897,491 sales; names, addresses and deed numbers dropped; parcels keyed to join the
   Residential Master), Pima affidavits of sales 2023-2026 and its residential sales summaries 2022-2027, HUD
   Small Area Fair Market Rents FY2026, Zillow's rent index (AZ and NM), BLS QCEW construction pay 2024-2025,
   ICC Building Valuation Data (Feb 2023, the latest free) and NAHB's cost shares (2024). Not yet used.
   Added the same day (section 12g): Maricopa's Land Components (1,761,117 parcels: lot size, zoning,
   location, utilities; no values) and Pima's land values by parcel (122,013) and residential cost tables
   (29,062 buildings with the Assessor's replacement cost new, living area, units and grade; 63,592
   components). Pima's are tax-year 2027 notice files, so their coverage of all parcels is to check.
   Not available free: other counties' bulk sales (Pinal, Yavapai, Coconino: records requests or paid) and
   ADOR's screened affidavits (records request only). Paid sources are out (Jacob, 2026-11-22).

**E9. Better estimates for New Mexico and other thin-data states.** *Claude.*
1. Partial pooling: county inputs with little data (land, values, costs, rents) pulled toward their state's and
   Census division's figures in proportion to how little data they have (empirical Bayes), with the pull shown.
2. Uptake from the nearest comparable precedents (Mountain and West) instead of one national set, with a range.
3. New Mexico's own laws for its state pack (state ADU or zoning laws, Albuquerque's recent reforms), each
   verified before entry. Until then New Mexico is shaded "thin data" on the map (D-155).
4. Test: the baseline's out-of-sample coverage by state type (full model against limited sample), reported.
5. Mark on the dashboard what improved, so "Limited sample" stays honest.

**E10. The Evidence tab, filled out and current** (Jacob, 2026-11-22). It still shows the precedents as of
notebook 6. *Claude, Jacob reviews.*
1. Add Seattle to the uptake table (3.28 a year per 1,000 single-family homes, 2020-2025, notebook 20) and say
   which rates are gross totals and which are rises over a pre-reform level.
2. A card for the leave-one-out test (notebook 20, LOO-PRECEDENT): each held-out place's predicted against
   actual, the pass and its limits, and the context finding that the model's own rates run 0.31-0.58 of what
   each place measured. Later versions (E2 0b, 0c) add rows.
3. Mesa's and Tempe's rise measured both ways (0.35 combined, notebook 20; 0.44, D-133) until D-133's review
   settles it; Seattle's findings-card wording (small task 20).
4. The low-end precedents when sourced: California's SB 9 (E5 step 1), Chicago and New York (E5 step 5); and
   Auckland as the high end.
5. Every number read from data or a notebook, none typed by hand where data exists (as on Research).

**E11. Revenue to the state and cities, against the public cost** (Jacob, 2026-11-22; Arizona calculation A2, E8). For each reform over
2026-2030: what the added homes pay (city fees, from `fees.py`, and under the fee cut the half that remains),
construction sales tax (Arizona's prime contracting tax: 65% of the contract at the state's 5.6% plus county and
city rates, ADOR rate tables), and property taxes under Arizona's own formula (limited property value x assessment
ratio x published rates, rentals as class 4; moved here from `planning/future_work.md`, D-129), set against the public cost (fees
forgone) for a net figure. Counted only on added homes. Service costs for new residents are left out at first and
the result is labelled gross of them; state shared revenue (population-based) is left out because it moves money
between cities. *Claude; Jacob confirms the rates.*
1. **Done (2026-11-25, notebook 22):** Arizona's construction sales tax (R98), property tax by Arizona's formula (R99)
   and fees still paid, by county, in `housing_model.revenue` with tests and the state pack's `revenue`. Fee cut
   about $998,000 net per added home (gross $1.02 million); 2-6 homes return about $20,000 a home, ADUs $8,600.
   Jacob confirms the rates. Other states keep the national property tax (no construction tax).
2. **Done (2026-11-25):** `revenue.per_unit` and `ingest/ador_rates.py` with tests; notebook 12 (and so `assemble.py`)
   computes each county's revenue per added unit and each reform's revenue and net public cost; the export carries
   them, per county too, so the Simulator's dials recompute them at any setting (they match the engine at the
   defaults). Arizona uses its pack's `revenue` (city rates file named in the pack); other states keep fees and the
   national property tax. Arizona: fee cut about $998,000 net per added unit ($102 million back); 2-6 units pay back
   about $20,300 an added unit ($106 million), ADUs $8,700 ($9.5 million). The engine times each county's units as
   the scenarios build them (flat where projects do not pay), so the zoning figures are slightly above notebook 22's.
   Rates still to be confirmed by Jacob.
3. **Done (2026-11-25):** Home cards, Results cards ("Paid back within five years", "Net to the public") and
   limitation, the Simulator's headline, Research (abstract, preview, 4.5 with equation 4, Table 6, Rule 3, 7, 8.3,
   G12) and "How we calculated" (two rows, with the Arizona line); docs and notebook findings. The legislator
   description's rewording stays with step 5 (the team's decision).
3b. **Done 2026-11-25:** beside the fee cut's net cost per added unit (Home, Results fee card, Research section 7,
   How we calculated, the comparison doc): Arizona's programs at about $216,000 to $334,000 per new unit they help
   build (R100, R101, checked by Jacob), from the pack's `spending_context`. Arizona Is Home is left out: it helps
   buyers, not new units. Original plan: **Context for the cost per added home (Jacob, 2026-11-25: important).** The fee cut's net public cost, about
   $1 million per added home, is huge and means little alone. Set it beside what Arizona already spends per home
   it helps build or buy: the State Housing Trust Fund (a record $150 million one-time deposit in 2023, otherwise
   capped at $2.5 million a year), the state and federal low-income housing tax credits, and "Arizona Is Home"
   (down payment and rate help for middle-income first-time buyers). Find each programme's dollars and homes from
   ADOH's reports and allocation lists, compute dollars per home, and show the comparison wherever the net cost
   per added home appears (Home, Results, Research, the fee card). Pairs with `[review F1]` (real fees beside the
   $50,000 benchmark, which is why the number is so large) and `[review F2]` (the cost per added home as a range).
   Each figure sourced and checked by a person (D-112). *Claude researches; Jacob checks.*
4. **Left out for now (Jacob, 2026-11-25).** Service costs for new residents: a rough check (about $7,500 a unit a
   year, unsourced) moves the fee cut's net cost about 1.5% but could roughly halve the zoning reforms' returns; done
   fairly it also needs what residents pay (sales and income tax, state shared revenue), and most residents of new
   units move from elsewhere in the state. The dashboard keeps saying the net figure is gross of services.
5. Update `docs/guide/CORE_QUESTION.md` if the team adopts the reworded question (proposed 2026-11-22).

**E12. Framing fixes from the review** (`[review F1]` to `[review F4]`; by December 1; each pending the team's decision). *Claude;
the team decides each item's wording.*
1. `[review F1]` **Real fees beside the benchmark.** Keep the challenge's run ($50,000 cut by half) and add one that halves
   Arizona's actual fees (Phoenix, Tucson and Mesa schedules in `config/states/AZ.yaml`), side by side on Results
   and in Table 8, with the ranking under both. The fee cut leads mostly because of the $50,000; Arizona's infill
   houses pay $10,600-$16,300 (notebook 19). Team: how to fill counties with no schedule; the headline.
2. `[review F2]` **Cost per added home as a range, with its reason.** About home price ÷ (supply response × the share
   builders keep): $430,000 at a response of 1.0, roughly $270,000 to $1.4 million across 0.3 to 1.6. Show the
   range and the derivation; give each supply-response source (R31, R32) a basis field (stock or flow) and a page.
   Folds in M3 of the November 18 actions.
3. `[review F3]` **One headline baseline.** Table 8 shows 282,600 (national method) and 236,500 (Arizona's best fit); one
   leads, the other gets a sentence. State the ranges' target coverage against the tests (37-55%, 70-87%,
   64-75%). Team: which leads, and whether to widen.
4. `[review F4]` **Disclose changes made after results were seen.** Plain text for the write-up on the baseline method
   changes (D-142, D-143) and the "leads" rule written after Arizona's results (`docs/guide/CORE_QUESTION.md`).
   Team: the final wording.

Not essential, if time: public sentiment analysis (`planning/future_work.md`).

## Team decisions

Decisions only the team can make. Several tasks wait on them.

- **D1. Confirm the core question and its judging rules** (`docs/guide/CORE_QUESTION.md`, D-147); then
  task 23 follows. *Team.*
- `[review B1]` **D2. The ADU blind test:** which cities, what pass mark, by when (E2). Jack confirms the predictions
  file before any of that data exists on disk. *Jacob, team.*
- **D3. The fee cut's two key inputs:** whether we stand behind the supply response (0.3 to 1.6) and the
  land-price share (0 to 0.8), and which experts to ask (E3, E4). *Team.*
- ~~`[review P1]` **D4. A fourth scenario: parking**~~ **Dropped for the submission (D-174, 2026-12-07).** (only after B1, reusing `homes_that_fit` with sourced lot and
  space sizes). Jacob's direction (2026-11-21): implement it (build task 12). Team to
  confirm. Terner (R55) supplies how much parking builders provide without minimums (about 0.75 spaces a home,
  0.5 near transit) and finds Tucson's largest gain after middle housing comes from removing minimums (35%).
  *Team.*
- `[review S1]` **D5. The other 49 states.** The review asks for scenario results in Arizona and New Mexico only,
  the rest a labelled portability demo; Jacob reverted that on 2026-11-23 and kept their results with their labels
  (D-155); New Mexico has no current-law events encoded yet. For this week's call (Jack). *Jacob, team.*
- **D7. Set each review action's Status** in `docs/reviews/ACTIONS_2026-11-22.md` (Agreed, Changed or Rejected).
  *Team.*
- **D6. How we present HousingCast beside the Terner Simulator** (R55, W3). The challenge's scenarios mirror
  Terner's Tucson brief. Jacob's direction (2026-11-21): the Terner Simulator as the foundation, our
  simulator "inspired by" it. Applied in the Audit tab ("Our foundation: the Terner Housing Policy
  Simulator") and on the Simulator, scoped to "the foundation for its design":
  we took its kind of engine (whether a project pencils) and its map design (D-111, D-139) and built our
  own, open and statewide, around the core question (the real cash value of each reform). Not "rebuilt": we
  never had or reused its code or model. "Foundation" is kept to the design, and "baseline" is not
  used for Terner: in the Handbook it means the current-law scenario. The Handbook favours state-level breadth over
  "Parcel-level precision" (What to Avoid). Record as a decision once agreed. *Team.*

## Build before the freeze (December 10)

1. **F1. The judges' check** (Jacob's idea; the top new feature). The Audit tab (a blank placeholder after
   Pro Forma) and one command, that a judge runs to see the numbers hold up, built so the tests are not
   biased toward our numbers. *Claude, Jacob.*
   1. Two kinds of check, labelled: consistency (the screen shows what the model computed; the model
      rebuilds from raw public data) and reality (the model against things we did not build).
   2. Start from public data: download (`get_data.sh`), rebuild, compare with the screen.
   3. Check against outside sources: inputs against their published figures, with source and page; the
      baseline's backtest scores for every method, not only the winner; Terner's Tucson figures (R55), with the gap
      reported, not explained away.
   4. Show what does not pass, in amber with a reason: the baseline's ranges held 64-75%, not 80%; the fee
      cut's ranking is not robust; the ADU rate comes from two cities.
   5. Prove the tests came first: git dates for each check and pass mark; say so where a check was written
      after results.
   6. Let the judge choose: any county, every step with its source; change any assumption and watch the
      results move.
2. **F3. Verification, presented the way the host judges software** (`docs/guide/HOST.md`). The challenge's
   host, The Turnout, runs a software verification program (RABET-V) and writes for government buyers:
   independent evidence over self-description, testing on every change, knowing what is in the system,
   disclosed AI use. Show our evidence in those terms; never claim RABET-V verification. *Claude, Jacob.*
   1. Confirm CI runs the full test suite on every push and passes (`.github/workflows/ci.yml`); settle task
      24 (the local-hook claim).
   2. One page of evidence laid out like their scored procurement section (W14): internal testing (unit and
      regression tests, dependency checks), external testing (CodeQL, secret scanning), and review of
      organization, architecture and dependencies (review agents, SBOM, licence check), each line linked to
      its evidence. Decide where it lives (a new page, or sections of README and DISCLOSURES).
   3. After the SBOM re-export (task 25), record a dependency check against known vulnerabilities (Dependabot)
      on that page; decide whether to also offer a CycloneDX copy (W16), without adding a dependency.
   4. `docs/DISCLOSURES.md`: answer W9's AI questions: which AI tools were allowed and how (governance,
      design, implementation), how AI-written code was tested and reviewed (verification), and whether
      project data went to train outside systems.
   5. Results and assumptions also as machine-readable files with a documented layout (JSON or CSV), so an
      agency can reuse them (interoperability, W8, W6).
3. **F4. Check every change against the host's values** (`docs/guide/HOST.md`). *Claude, Jacob.*
   1. A `host-alignment` review agent in `.claude/agents/`: reads HOST.md and checks the disclosures, the
      verification evidence (F3), security settings, README and the dashboard's claims against what The
      Turnout values; writes its reviews to `docs/reviews/`; scheduled in `config/agent_schedule.yaml`.
   2. A test (`tests/test_host_alignment.py`) for what can be checked mechanically: every page in HOST.md is
      listed in `references.yaml`; DISCLOSURES answers each AI question in F3 step 4; every evidence link on
      the verification page points to a file that exists; CI runs the tests on every push.
   3. Before the freeze, reread The Turnout's blog for new posts and add any to HOST.md, dated.
4. ~~**F5. Documented outside review by the experts.**~~ **Dropped 2026-12-09 (Jacob): no time before the deadline; G15 removed from Research.** Mark Stapp (Arizona) and one or two field experts
   (Paavo Monkkonen, Leah Brooks, Amy Tomasso, Greg Miller) review the tool, and the review is recorded.
   Experts review methods, Arizona realism and usability; they are not security testers, and the external
   security testing stays CodeQL, Dependabot and secret scanning (the site is static, with no server). *Jacob,
   Claude.*
   1. A one-page review guide and form in `docs/reviews/external/`: 30-60 minutes; can a policymaker without
      a technical background tell what the tool does, what it assumes and what it cannot tell them (the
      Handbook's own test); does any number look wrong for Arizona; would you brief a legislator with it.
   2. Send it with the dashboard link; ask permission before naming a reviewer.
   3. Record each review, dated: what they found and what we changed in response.
   4. Link the reviews from the verification page (F3 step 2) as external review of method and usability.
5. **A non-specialist test of the Simulator** (Usability, 20%). The Handbook's test is that "a policymaker
   without a technical background should understand what your tool does, what it assumes, and what it
   cannot tell them." Keep every view; test whether a newcomer finds the answer. *Jacob, Claude.*
   1. Five minutes each with two or three people outside housing: can they say what the tool does, one
      assumption and one thing it cannot tell them? Record the answers.
   2. Only if they get lost: a "Start here" path (a one-sentence answer per reform, then a guided walk
      through Does it pencil?, Gap to break-even and Drivers), without removing any view or dial.
6. **The data behind each state, and Arizona's current economy** (Jacob). Judges should see what went into each
   state's numbers. Transparency is 30% of the score. *Claude, Jacob.*
   1. **Every state's card on the Simulator** lists the data it uses: for "Limited sample" states the national
      datasets (Census permits, ACS, FHFA land prices, the Survey of Construction, HMDA), each with its year and
      link; for Arizona and New Mexico also their own sources (state laws, city ADU permits). Read from
      `config/datasets.yaml` and the state packs through the dashboard data, not typed.
   2. **An expanded view** when the sources do not fit the card: a "Show all sources" link opens a card beneath the
      state view, the way "How well does this baseline forecast?" does (`design/mockups/v5/js/policy.js`).
   3. **Arizona's current economic conditions:** sourced articles and data on today's market (mortgage rates,
      permits falling since 2022, home prices and sales, construction costs, population growth), from public
      sources such as the Census Bureau, the Federal Reserve (FRED), Arizona's Office of Economic Opportunity
      and ASU research centres; each added to `references.yaml` and the implementation map.
   4. Use them in the paper's Section 2 (a "Current economic conditions" subsection) and as context for the
      baseline; the same for New Mexico, briefly.
7. **Pro Forma: compare two projects** (after E1 step 5, so the fee lines by category are in). A "Coming"
   note is on the tab now. *Claude.*
   1. A Compare switch: columns A and B, each with its own state, county and project, and B minus A; default
      the same county, status quo against the fee reduction (the core question's developer side).
   2. The line-by-line table and side-by-side bars on one scale; each side's added homes permitted and cost
      per added home below.
   3. Both sides saved in the address, so a comparison can be shared (useful for F5's expert review).
   4. Notes where the comparison needs care: an ADU is judged differently from a house; a "Limited sample"
      state is labelled; borrowed county figures keep their flags; a note when both place and project differ.
   5. Tests and a browser check; replace the "Coming" note.
8. **Notebook 18: HousingCast beside the Terner Simulator** (R55, D6). Fills the Audit tab's Tucson table
   (`design/mockups/v5/js/pages.js`, `RENDER.audit`) from a notebook, not typed figures. *Claude.*
   1. Terner's Tucson results as percentage changes, with what they count (multifamily market-rate homes in
      the city, a steady-state forecast).
   2. Ours for Pima County (fee cut, 2-6 homes) as percentage changes, with what they count (every home
      permitted in the county, over five years with the ramp).
   3. The gaps, explained by those differences or left open; not explained away.
   4. Write the results into the dashboard data (`design/build_dashboard_data.py`) and the Audit table.
9. **Research paper: the statistics and writing it is missing** (the Research tab, `design/mockups/v5/js/research.js`).
   The Research tab is a working paper on Arizona; its placeholders (the `GAPS` list, shown as Appendix D) are
   the research still to do. Update the paper whenever results, data or these gaps change. *Claude, Jacob.*
   1. **Event study of HB 2720 (G3):** ADU permits in Mesa and Tempe against comparable Arizona cities the law
      does not cover; difference-in-differences with an event-study plot, 95% confidence intervals, a
      pre-trend test and placebo dates, in a notebook. Only data already opened; the blind-test cities stay
      closed.
   2. **Done 2026-11-28 (D-161), as 10th/50th/90th percentiles (D-159).** **Uncertainty by simulation (G4):** draw every uncertain input from a stated distribution over its range;
      report 5th, 50th and 95th percentiles and the probability each reform leads (judging rule 1) and is
      cheapest per added home, in notebook 12 or a new notebook; replaces the all-low and all-high corners in
      the paper's figures.
   3. **Room and permits in Arizona (G9):** notebook 13's test for Arizona's counties and cities, with standard
      errors and the small-sample caveat.
   4. **Net public cost as the core question defines it (G12):** property taxes netted against the cost over a
      stated horizon, with the cost of services.
   5. **Writing:** authors, literature review with each source checked by a person (G16), policy implications
      and conclusion once steps 1-4 are in.
10. **Statistical analysis notebooks beside the exploratory ones** (Jacob). Each exploratory notebook gets a
   companion that tests its main claim, with standard errors or confidence intervals, and the paper cites both.
   *Claude.*
   1. Notebook 01 (baseline): forecast comparison tests between methods (Diebold-Mariano) and interval coverage
      tests.
   2. Notebook 02 (cost and price): the 0.66 rank correlation with a bootstrapped confidence interval, and a
      regression of permits on the price-cost gap with controls.
   3. Notebooks 03-04 (uptake and reform outcomes): an event study or synthetic control for each precedent
      (task 11), in place of before-and-after averages.
   4. Notebook 06 (supply response): a table of published estimates converted to one scale, with a pooled
      estimate and its spread (E3).
   5. Notebooks 11-12 (does it pencil; the scenarios): bootstrap of room per home and the simulation of
      uncertainty (task 9, step 2).
   6. Notebook 13 for Arizona (task 9, step 3); the HB 2720 event study (task 9, step 1).
11. **Evidence tab: more reform precedents, each analysed** (Jacob: our evidence looks light). *Claude, Jacob.*
   1. **Houston's minimum lot size reform** (R28): in 1998 the minimum fell from 5,000 to 3,500 square feet inside
      the I-610 Loop (down to an average of 1,400 with conditions), and in 2013 it was extended to all land with
      city sewer service; nearly 80,000 houses have been built on small lots. The 2013 extension falls inside our
      permit data: a notebook comparing Houston's single-family permits with other large Texas cities' around
      2013 (synthetic control or difference-in-differences, with confidence intervals). Informs 2-6 homes and lot
      splits.
   2. **Texas suburbs** (R33, Gray and Furth 2019): builders seek 5,000-7,000 square foot lots that zoning rarely
      allows. Check whether Texas's 2025 lot-size law for large cities passed and when it applies (to verify); if
      so, a forward test.
   3. **Precedents already in `config/reform_events.yaml`,** each with an event study: Seattle ADUs (2019), Oregon
      HB 2001 and Portland's Residential Infill Project (2021), Minneapolis parking (2015, 2021), California ADU
      laws (2017, 2020) and AB 2097 (2023); plus Auckland (R35) and Chicago (R34).
   4. The Evidence tab: one card per precedent with the reform, the years, an outcome chart, the effect with
      its interval, and which model input it informs.
   5. The paper's Section 7 and the implementation map updated.
12. ~~`[review P1]` **Parking scenario**~~ **Dropped for the submission (D-174, 2026-12-07); kept in `planning/future_work.md`.** (D4: Jacob's direction to implement.) The challenge's
   scenario 4: reduce or remove parking minimums, stating what parking builders provide anyway. *Claude, Jacob.*
   1. Inputs: where minimums bind (`parking_binding_share`), the cost saved per home (surface and structured,
      notebook 05), `surface_parking_paving_cost_per_space` (still to source); builders still provide about
      0.75 spaces a home, 0.5 near transit (R55).
   2. Current law: HB 2721 already caps middle housing at one space a home (E6 step 1); Tempe's Culdesac (W5)
      shows a development agreement can waive parking.
   3. The model: the cost saved per home through the same response as the fee cut, plus land freed for homes on
      the lot where parking takes space (`homes_that_fit`); tests.
   4. Evidence: Minneapolis (2015, 2021) and California AB 2097 (2023) from `config/reform_events.yaml`; the UCLA
      parking study; Terner's Tucson forecast (35%) as a benchmark.
   5. The dashboard (scenario menu, cards, Pro Forma) and the paper (a fourth row in Table 6).
   6. Ask Culdesac for its cost per home and what it saved on parking.
13. **"Important design considerations" in the Research tab:** what shapes real outcomes beyond the model's
   numbers, and how the model treats each. *Jacob decides the wording; Claude drafts.*
   1. Neighbours' opposition and local implementation of state laws (Paavo Monkkonen; R53: about 80% of 199
      California cities planned most new housing in their least affluent neighbourhoods).
   2. "Poison pills" that block a reform in practice: owner-occupancy rules, parking, building codes; and
      the routes around them, such as stacked ADUs on hillside lots (W4).
   3. The building-code jump at 5+ homes.
   4. Fees as one lump sum, and the cost of delay in approvals.
   5. Broad against targeted upzoning, and land prices.
   6. Demand: most Americans aspire to a single-family home, and there is a stigma against middle housing.
14. `[review S1]` **Demo of the other 49 states (D5).** The labels are in ("Limited sample", "Forecast, limited sample").
   *Claude, Jacob.*
   1. List which inputs are Arizona-only and which results they feed, for the hover text.
   2. Show the team, ending with: is the label enough?
15. **Research topics:** sections in the Research tab on residential infill, upzoning and AMI (area median
   income: what the new homes would cost as a share of local incomes). *Jacob, Claude.*
   1. Decide the scope and sources of each with Jacob.
   2. AMI: download HUD Income Limits (`scripts/get_data.sh`), then the rents and prices needed to pencil as
      a share of area median income, in a notebook (D-115).
   3. Residential infill and upzoning: what the model and the references already say, and what to add.
   4. Write the sections.
16. **Cash value against bond yields** (from Luke). *Policymaker side done 2026-12-09 (notebook 29; Research 8.2, G13), with the two yields typed from H.15 and the Bond Buyer index (not downloaded by script); the Pro Forma's "Coming" placeholder was removed and the developer side moved to the Next steps page (item 18), 2026-12-09.* Why put money into this rather than somewhere safe?
   Placeholders marked "Coming" are in Research's results and on the Pro Forma. *Jacob, Claude.*
   1. Decide the comparison with Jacob: for the developer, the typical project's return on cost against a
      Treasury or municipal bond yield; for the policymaker, the fees forgone per added home against what
      the money would earn, or cost to borrow, in bonds.
   2. Download Treasury yields by script (public, free).
   3. A notebook, then the model, then fill the placeholders.
17. **F2. "What would it take?"** A reverse calculator: a legislator picks a goal and sees the fee cut that
   reaches it and its public cost per home; a developer sees the gap that keeps a typical project from
   paying for itself and what closes it. Every answer carries a range; best for the fee cut; one reform at a
   time. After E1 and D3. *Claude, Jacob.*
18. **Floor area ratio, next steps.** The dial (D-148, notebook 17) acts as a cliff because the model has one
   typical lot per county. *Claude, Jacob.*
   1. A person checks R50 (floor area per home).
   2. Consider a range of lot sizes per county, or city-level lots.
   3. Consider a cap on ADU size.
## Small, any time

19. **Update the expert questions** (`planning/expert_questions.md`): question 1 still quotes old uptake
   rates (now ADU 1.7, range 0.44-2.6; middle housing 0.8, range 0.2-2.7); question 4 gets E3's sharper
   wording; new for Mark Stapp: how much room HB 2720 and HB 2721 give cities to delay or narrow them, and
   the 5+ home building code (E5). *Claude.*
20. **Seattle on the findings card:** "roughly tripled" (`design/mockups/v5/js/pages.js`, card 04) against
    notebook 4's 250 to 900 a year (about 3.6 times). *Claude.*
21. `[review K8]` **County permit years:** `config/datasets.yaml` and `docs/DATA_PROVENANCE.md` say 2010-2025; the files
    are 2000-2025 (`scripts/get_data.sh:70`). *Claude.*
22. **The builder-margin figure** "about 2%" (`docs/MODEL_AND_ASSUMPTIONS.md:78`) has no notebook behind it:
    compute it in a notebook or remove it. *Claude.*
23. **The core question's judging rules (D-147)** applied in `docs/POLICY_SCENARIO_COMPARISON.md` and
    `docs/MODEL_AND_ASSUMPTIONS.md`, and the Home tab's heading brought in line, once D1 is confirmed.
    *Claude.*
24. `[review K1]` **Make `docs/DISCLOSURES.md:18` true.** It says the full test suite runs before every commit; recent
    commits were tested in parts with the hook skipped. Reword it, or always run the full suite. *Team.*
25. `[review K2]` **Export a fresh SBOM from GitHub** (also add `check_sbom.py` to `scripts/test.sh` and note the
    ISC, PSF-2.0 and Unlicense dependencies in the disclosures) and run `scripts/checks/check_sbom.py`; the Nov 14 export lacks four
    Python packages and lists two removed JavaScript ones. *Jacob.*
26. `[review K7]` **Leftovers** (the seed is K7): the unused `typical_homes` in `design/build_dashboard_data.py` and the
    unused seed in `config/preregistration.yaml`; where ranges come from low and high corners, call them "bounds". *Claude.*
27. `[review K4]` **The email address** (never clean git history without Jack's approval) at `planning/plan_v4/notes/2026-11-09_D17_records_requests.md:48`: keep or
    remove. *Jacob.*
28. **The v4 page** is still served by the local server (`scripts/serve_dashboard.py`) with placeholder
    numbers: keep or stop serving. *Jacob.*
29. `[review K5]` **Done 2026-12-05.** **Confirm data terms** for 13 of 25 datasets (League, Mesa, Tempe, FHFA, California HCD, Maricopa
    Assessor's three files, Pima Assessor's two, Zillow, ICC, NAHB) and Freddie Mac's full terms (`config/datasets.yaml`).
    *Jacob.*
30. **Fill the missing links** in `docs/references/references.yaml` and write notes for the key references,
    including the papers from Paavo Monkkonen's office hours: save Rollet's PDF (R54), find a citable version
    of Gabriel and Kung (R51, marked preliminary) and have a person check R34 and R35. Get R56 (car-free survey)
    and R57 (Terner's methodology). *Claude, Jacob.*
31. **Approve two additions to the requirements file:** the Handbook's "methodology-agnostic" passage and
    the rest of Scenario 2's text. *Jacob.*
32. **Remove the old HousingCast2 folder** from the Claude session's connected folders. *Jacob.*

33. **County map label:** say on the Simulator's county map that counties sum to the statewide total shown above
    (the Handbook asks for statewide impacts; smaller geography may be shown if it aggregates to the state). *Claude.*

33b. **Done 2026-11-25: Census wording pass** (Jacob). "Home" replaced with the Census Bureau's wording across the
    dashboard, docs, README, notebook README and the current findings of notebooks 12, 21 and 22: "housing unit"
    on first mention or where "unit" alone could be unclear, "unit" / "per unit" after that and in tight spaces;
    "ADU" stays "ADU"; "single-family homes" stays (a building type); "2-6 homes" became "2-6 units". The separate
    "We define a home as..." lines were dropped, since the Census term needs no definition. Unchanged: old decision-log
    entries, dated findings, quotes, reference titles, data-source descriptions (e.g. "owner-occupied homes") and
    code names (e.g. `developer_per_home`).

## Write-up and deliverables

34. `[review K9]` **Template documents** (with a short note on the deployment setup): Data Provenance's cleaning, limitations and sensitive-data sections (they fail
    the template check from Dec 10); the README's Team section; keep the two write-ups in step with the
    model; one page on adding a new state; a 50-state baseline table. *Jacob, Claude.*
35. **Slide deck (DEL-2) and demo video (DEL-3).** *Jacob, Claude.*

## Supporting work (alongside the build)

36. **Distiller S3, S6-S9** (`docs/reviews/`): leftovers (for example the duplicated `AN\s+` in
    `adu_permits.py`), `serve_dashboard.py` guards, retiring the v1-v3 mockups, a repository map in the
    README. *Claude.*
37. **Agents not yet written:** drift guard (checks changes against the core question, TG-45, TG-46);
    reviewers for a policymaker reader, data and legal/disclosure; a mock judging panel; a figure checker
    (overlaps F1); a data scout; a rules watcher. *Claude.*
37b. **A public-funding scenario (nice to have; Jacob, 2026-11-25).** A fourth kind of reform beside the challenge's:
    public money set aside for middle housing, as in Oregon (R12, the LIFT programme) or through Arizona's State
    Housing Trust Fund and tax credits, and Phoenix's free pre-approved plans for middle housing. Homes added per
    dollar, compared with the zoning reforms and the fee cut. Needs a source for how many homes a dollar of
    subsidy adds (not only funds). After E11 step 3b, which gathers the per-home spending it would use. *Claude.*

## Before December 1

- `[review K3]` **Remove the sponsor's name** from `design/mockups/v5/js/pages.js` (Official Rules 14c). *Claude.*
- `[review K6]` **Generate the numbers typed into page text from data,** with a test that compares page figures
  with the data (see E10 step 5). *Claude.*
- `[review K10]` **Update the 11 requirement checks** that now pass but show an old status (DATA-2, DEL-4 to DEL-6,
  DISC-1 to DISC-4, LIC-5, TG-17, TG-44). *Claude.*

38. **Full requirements review:** run `/run-agent all` and review every requirement's status. *Jacob, Claude.*

## Before December 7 (going public)

39. **Pre-publication sweep, then the final PROC-6 pass:** re-run gitleaks over the full history and check
    everything committed since November 13. *Claude, Jacob.*
40. **Make the repository public; turn on secret scanning and push protection; confirm CodeQL runs
    clean** (GATE-3, GATE-4, GATE-6). *Jacob.*

## Before December 10 (freeze)

41. **Fresh-clone replicator:** follow only the README on a clean machine. *Claude.*
42. **Freeze checks:** SBOM against the manifests (DEL-7), disclosures against the SBOM (DISC-4), page and
    slide counts. *Claude, Jacob.*

## Known limitations

The model's biggest weaknesses today, most important first. The fee-cut and middle-housing ranges are low
and high cases, not 80% ranges: only better evidence on the inputs narrows them.

- **L1. The supply response sets most of the fee cut's range.** Its ends come from studies of different
  things: 0.3 short-run and neighbourhood-level, 1.6 long-run and metro-level. Checked by Jacob (2026-11-22).
  (E3.)
- **L2. The land-price share (0 to 0.8) rests on a handful of studies,** and is missing from the
  sensitivity table. (E4.)
- **L3. Middle-housing uptake (0.2 to 2.7) comes from out-of-state cities,** so its range is the widest
  (Arizona: 2,184 to 21,822). (E5.)
- **L4. Fees are one lump sum,** not split into the challenge's four categories. (E1.)
- **L5. Nothing has been tested on data the model was not built from.** (E2.)

`planning/future_work.md` holds two to-dos not yet scheduled here, public sentiment analysis (wanted in
the research, and perhaps elsewhere) and parking, along with ideas set aside for after the competition.
