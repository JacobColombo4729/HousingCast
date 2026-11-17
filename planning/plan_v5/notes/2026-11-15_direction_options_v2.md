# HousingCast: direction options v2 (drift check, data probe, tool proposal)

November 15, 2026 · For the team's discussion. **No decision is recorded here.** · Entry due December 16

This note follows the structure of `docs/audit/OPTIONS_NOTE_2_2026-11-11.md`. It adds a drift check of Option D, a check of what data we can actually get, and a proposal for the tool to build.

- **Detail.** Per-dataset detail is in `2026-11-15_data_inventory.csv`, written by `scripts/explore/probe_data_availability.py`. The longer earlier analysis is in `2026-11-15_direction_options.md`.
- **Sources and assumptions.** Source claims cite a reference ID and PDF page, or an inventory row. Our assumptions are marked *Assumption*. Effort figures are rough estimates.
- **Time left** (*Assumption:* counting working days from November 16, with November 26–27 off): about 10 working days to the December 1 requirements review, 17 to the December 10 feature freeze, and 21 to the December 16 deadline.

## 0. Summary

**Recommendation: Plan E, built as one engine with three views.** The engine is a simplified pro forma per building type and county, policy rules as named settings, and outcomes from past reforms. The views:

- a **policy view**: statewide and county estimates with ranges;
- an **evidence view**: the named precedents behind each estimate;
- a **project view**: the typical project behind each number, line by line.

**What the data supports:**

- **The policy view: supported.** Census permits by structure type with reported value, and ACS rents and values, are held. Arizona's ADU and middle housing statutes were read in full.
- **The project view (read-only): supported** from the same data.
- **The evidence view: partly supported.** Portland and Minneapolis report figures and our Mesa and Tempe ADU records are held. The permit files we hold **cannot** show a reform's effect, because townhouses and many plexes are counted as one-unit buildings (§3). Project-level California data exists but wasn't downloaded.

**Confidence: moderate.** Downloads were blocked from this session (§3), and no sourced range yet links a cost change to a change in permits.

**What would change it.** If no such range can be found, Option D refined is safer.

## 1. What the team wants

1. Show what moves the needle, with traceable evidence. "It doesn't move the needle" is a valid finding.
2. Cost is how policy turns into homes: a project gets built when it pencils.
3. Look beyond ADUs, to missing middle projects.
4. Policies interact, so combinations matter.
5. Value beyond the competition, validated with real users before building too far.
6. **New:** position the tool deliberately against existing feasibility simulators such as the Terner Labs tool, which other teams are likely to imitate.
7. **New:** lead to a product for real missing middle projects after the competition.

None of these are challenge requirements.

## 2. Has Option D drifted?

| Part of Option D | Requirement and exact words | Rating | Reason |
|---|---|---|---|
| Rung 3: "Townhome and courtyard developments, about 30 to 100 homes" | SCN-2: "Model the effect of allowing 2–6 dwelling units on parcels currently restricted to single-family use, with building heights up to three stories." | **At risk** | It is mapped correctly to the parking and fee scenarios. But Option D's title calls the whole ladder "missing middle", so it reads as a Scenario 2 answer, which it isn't. |
| Parking and fee effects computed for the ladder only | SCOPE-3: "…a baseline scenario plus at least three of the five benchmark policy scenarios … aggregated to the state level"; SCOPE-2: baseline "models housing production under the current regulatory and economic environment"; SCN-4: parking "for new residential development"; SCN-5: "$50,000 per unit" | **At risk** | It misses most production. Arizona 2025: 33,371 one-unit and 16,691 units in 5+ unit buildings, against 1,470 in 2–4 unit buildings (inventory: permits by place). |
| Baseline under current Arizona law | SCOPE-2 (above) | **At risk** | Cities over 75,000 must already allow one attached and one detached ADU with no added parking (A.R.S. 9-461.18). Cities of 75,000 or more must allow duplexes to fourplexes and townhouses within a mile of downtown and in 20% of new developments over ten acres (A.R.S. 9-462.13). Both were read in full (inventory). Ignoring this double-counts the scenarios' effect. |
| Outcome called "homes" | SCOPE-5: "…must clearly define and justify that choice." | **At risk** | Never defined. Permits fit our data, with the townhouse caveat in §3. |
| Arizona only | JUDGE-P4: "…ability to apply their methodology to states with less complete data will be judged more favorably…" | **At risk** | No path to a thin-data state. |
| 18–24 working days | DEL-1: "It must be functional, not a mockup." | **At risk** | About 17 working days remain before the freeze. |
| "The commercial audience" | None | **Outside** (not a requirement) | A team intention, not a scope driver. |

Rungs 1 and 2, the $25,000 fee cut, ranges and county-level reporting are **within**.

**YAML gaps.** The YAML leaves out the Handbook's "methodology-agnostic" passage (Handbook p.1). It also leaves out the rest of the Scenario 2 text ("e.g., townhouses, 2–6-unit multifamily buildings"; setbacks and lot coverage need not constrain). Both are worth proposing as YAML additions.

## 3. Data availability at a glance

**How it was checked.** The probe script ran in the shell on your computer, which reaches only allowlisted hosts. Every download was refused (a proxy 403), and the cloud workspace has the same allowlist. Held files were opened and checked. Some sources were then read with a web-reading tool, with your approval. Web search is off for this session.

- **Level 2: held and opened, or read in full.**
  - Census permits by place, 2010–2025, by structure type with reported value: 104 Arizona places and 29 in New Mexico. Arizona 2025 average value per unit: one-unit $310,273; two-unit $137,492; 3–4 unit $188,373; 5+ unit $170,199.
  - The 2024 county permit file (15 Arizona counties).
  - ACS rents, values and units in structure for 482 Arizona places and counties.
  - The Gazetteer and League city data.
  - Mesa (2,319) and Tempe (268) permit records.
  - Portland report figures (R8–R10).
  - The Arizona ADU and middle housing statutes.
- **Level 1: confirmed on the web, not downloaded.**
  - The Survey of Construction (direct file `soc25.xlsx`).
  - Characteristics of New Housing.
  - HUD Fair Market Rents.
  - FHFA House Price Index.
  - Freddie Mac rates.
  - California annual progress report data: 12 CSV tables, address and parcel granularity, 2018–2022, "no restrictions on public use". The building table's download redirected off-site, so its columns are unconfirmed.
  - The National Zoning Atlas (Arizona not covered).
  - BLS wages (the site refuses automated reading).
- **Not reached:** Maricopa and Pima parcels, Phoenix, Tucson and Queen Creek permits, Portland and Minneapolis permit portals, Oregon's HB 2001 list, BLS materials prices, and GTFS transit feeds.
- **Paid or manual.** RSMeans is paid. City fee schedules are PDFs.
- **Evidence gap.** No supply-response estimate in our references, and none could be searched for.

**Two findings that shape the tool:**

1. **The permit files can't see middle housing reforms.** Portland legalised middle housing in August 2021. Its units in 2–4 unit buildings were 228 (2019), 67, 97, 49, 70, 65, and 34 (2025), while one-unit permits rose to 877 in 2023 (inventory: reform cities). Portland's own report counts more than 1,400 ADU and middle housing units between August 2021 and June 2024 (R9 p5), and notes that plexes and cottage clusters are "commonly labeled as single family or townhouse in the permitting system" (R9 p65). Census counts townhouses as one-unit buildings. So reform outcomes need city records or reports, not Census structure-type counts.
2. **Arizona law already covers much of two scenarios.**
   - In cities over 75,000, the ADU scenario is largely current law, so its effect falls mainly on smaller cities.
   - Middle housing rules already cap parking at one space per unit and bar commercial building code requirements (A.R.S. 9-462.13). That removes the code cost premium that keeps 3+ unit buildings from penciling in California (R3 p10–13), and gives the project view an Arizona-specific advantage to show.

**Finest level of detail available.** For outcomes: city totals by type (reports), with California addresses at level 1. For comparables: Portland averages only (R8 p3; R9 p5). Portland's project-level prices came from Multiple Listing Service data (R9 p64), which is restricted.

## 4. The proposed tool

**Method.** One engine:

- **Policy rules** as named settings per jurisdiction: units allowed, where they are allowed, parking, fees, size caps, city-size thresholds.
- **A simplified pro forma** written as a function of one project's inputs: land, construction, fees, parking, financing, rents or prices. It is anchored to Census reported value per unit and ACS rents and values.
- **Outcomes after past reforms,** kept at the finest level each source gives.

How the scenarios work:

- **Baseline:** county permits by structure type, projected five years with a range.
- **Cost scenarios** (parking, fees): change the cost per unit for every structure type.
- **New-type scenarios** (ADUs, 2–6 units): eligible single-family homes × the share where a typical project pencils × uptake ranges from precedents.
- **Combinations** run through the same calculation.

The method fits the requirements: a baseline plus four scenarios aggregated to state level, every step explainable (Transparency, 30%), and national files as defaults so it runs in a thin-data state (Replicability, 25%; JUDGE-P4).

**Interface: three views, each with its purpose and data verdict.**

| View | What the user sees and does | Purpose | Data verdict |
|---|---|---|---|
| **Policy view** | Picks a state and policies, and sees extra permits over five years by county, with a range, against the baseline | Answers the challenge's question for policymakers and judges | **Supported:** permits (place and county), ACS, statutes for the baseline |
| **Evidence view** | Sees the named reforms behind each uptake range, why they were chosen, and what happened there | Original purpose (being the tool that shows "what gets built") is weakened, because Terner already estimates that. **Reframed:** show *which* precedents and *why*, where Terner uses one fitted probability. It also shows why official counts miss reforms (finding 1) | **Partly supported:** Portland and Minneapolis report figures (R9 p5; R2 p5) and Mesa and Tempe records are held; California project data is at level 1 |
| **Project view** (read-only) | Opens the typical project behind any county number and sees every cost and revenue line, including Arizona's code and parking limits | Transparency: no number without its working | **Supported:** reported value, ACS and statute parameters, all held or read |

**How it relates to our goals after the competition:**

- **Project view → a site calculator.** Developers enter their own costs, rents and site. It needs no parcel data, and developers trust their own costs over published ones (R3 p7). **Supported today.**
- **Policy rules → a "what can I build here?" library.** The Arizona statutes are at level 2. City zoning was not reached, and the National Zoning Atlas lacks Arizona, so it would start hand-built for a few cities. **Partly supported.**
- **Evidence view → a precedent and comparables pack for lenders,** addressing the scarcity of comps (R3 p6) and lender caution (R4 p3). Precedents are **partly supported**. Project-level comparables are **not supported**: they need MLS data or partners (R9 p64).
- **Policy view →** used by state agencies, apartment associations and advocates choosing which reform to push.
- **The competition build must now:**
  - write the pro forma as a function of one project;
  - store rules per jurisdiction;
  - keep outcome records at source detail.
- **Demand from developers is unconfirmed.** Validate with two or three small developers or nonprofit builders before building the calculator (intention 5).

**Comparison with the Terner Labs tool,** confirmed from its dashboard page, 2026-11-15:

- **Engine.** Similar. Terner runs a pro forma, multiplies the units by a probability of development fitted to past data, and reports expected units per year. Ours also pairs a pro forma with a likelihood of building. Being similar is fine here: it is a sound method.
- **Scenarios.** Similar. Terner offers Missing Middle, Transit Upzoning, Parking Reduction, Fee Reduction and all combined, under three economic scenarios, and covers Tucson.
- **Geography and data.** Different. Terner runs on parcels and sums citywide, which needs parcel and zoning data city by city. Ours runs statewide on free national files, in any state.
- **Evidence.** Different. Terner shows one fitted probability. Ours names the precedents behind each range.
- **Openness and the path to projects.** Our code is open source, and the project view turns into a calculator on the same code. Neither is confirmed for Terner.

We should not claim to be the only tool that estimates what gets built.

**Limits.**

- It can't say which parcels or neighbourhoods get homes.
- Uptake rests on a few precedents, mostly report totals.
- The cost-to-permits response is unsourced.
- Census counts misclassify middle housing, so the baseline for that type is uncertain.

**Alternative: a reform-event econometric model,** in its best light. California's progress report data covers hundreds of jurisdictions with address-level records, 2018–2022. It could estimate ADU and small multi-unit uptake before and after state reforms with real statistical ranges, giving the strongest possible evidence base, and a judge favourite under Methods. It becomes the better choice if the California building table confirms project-level unit categories and permit dates, *and* no cost-to-permits range can be sourced. The held Census files can't support it (finding 1).

## 5. The options

### Option D refined (smallest changes to Option D)

- **(a) Requirements and weights.**
  - **Scenarios:** ADUs, missing middle, parking and fees, statewide by county.
  - **Changes from Option D:** rung 3 renamed "other new housing" (single-family and 5+ unit prototypes); current Arizona law in the baseline; outcome defined as permits.
  - **At risk:** the thin-data state preference (Arizona only, with a plug-in note).
- **(b) Value after the competition.**
  - **The calculator is the core:** the ladder's pro formas are the project view, so the calculator comes first.
  - **The path:** competition model → calculator → Arizona rules library.
  - **Must build now:** the three design rules in §4.
  - **Limits:** Arizona inputs travel poorly to other states, and developer demand is unconfirmed.
- **(c) References by Harvard GSD category.**
  - **PK:** R5 p11, p32 (Phoenix $29,000 per structured space; 1.5 spaces per apartment unit).
  - **LOT:** R28 p4.
  - **FAR:** R7 p2.
  - **BC:** R3 p10–13.
  - **DR:** R21 p5, R22 p1–3.
  - **DEV:** R3 p3, p8.
  - **PEN:** R3 p5, p10–12; R1 p16–22.
  - **PPP:** R8 p3.
- **(d) Data availability.**
  - **Held or read (level 2):** permits and reported value, ACS, statutes, Mesa and Tempe, Portland figures.
  - **Level 1:** Freddie Mac rates.
  - **Gaps:** Phoenix and Tucson outcomes not reached; Arizona construction cost rests on reported value (*Assumption:* usable as a proxy).
  - **No blocking gap.**
- **Tool.** The three-view tool, Arizona only. The policy view and project view lead; the evidence view is small.
- **Effort:** 16–20 working days, a rough estimate. By December 1, the engine and baseline. By December 10, done only at the low end. By December 16, done with little slack.
- **Reuse:** the ADU ingest and classifier (its misclassification handling matters, given finding 1), the permit and ACS downloads, the dashboard, provenance, tests and agents.

### Plan E (designed to fit)

- **(a) Requirements and weights.**
  - **Scenarios:** baseline plus ADUs, missing middle, parking and fees, all changing the same county permit totals, so baseline and scenarios are consistent.
  - **Optional sixth:** Arizona permitting speed (R21 p5; R22 p1–3; R25 p1, p4, used as an upper bound).
  - **Lever cards:** one per Harvard GSD category, stating whether it is modelled, a sensitivity only, or not modelled.
  - **Thin-data state:** New Mexico run on national files.
- **(b) Value after the competition.**
  - **Broadest audience:** the policy view serves agencies and associations in any state.
  - **The path:** the calculator and rules library come second, on the same code.
  - **Must build now:** the three design rules.
  - **Limits:** less Arizona depth at first; developer demand unconfirmed.
- **(c) References by Harvard GSD category.** The same as D refined, plus:
  - **DR:** R25 p1, p4.
  - **BC:** R6 p2–3.
  - **PPP:** R12 p3, R13 p2.
  - **DEV:** R4 p3, R11 p1.
  - **PEN:** R27 p1–2 (fee deferral sensitivity).
- **(d) Data availability.**
  - **Level 2:** place and county permits (county files for all states read for 2024), Arizona ACS, statutes.
  - **Level 1, needed:** New Mexico ACS, the Survey of Construction.
  - **Optional:** California progress report data, for a stronger evidence view.
  - **Blocking gap:** none found.
  - **Methodological gap:** the cost-to-permits range.
- **Tool.** The three-view tool as in §4.
- **Effort:** a core of 14–16 working days, and 18–20 with the permitting scenario and the New Mexico run (rough estimates). By December 1, the backbone, baseline and two scenarios. By December 10, the core and all three views. By December 16, the optional items.
- **Reuse:** the same as D refined.

## 6. Side by side

| | Option D refined | **Plan E** |
|---|---|---|
| Drift findings fixed | Yes, by patching | Yes, by design |
| Scenarios | 4 | 4, plus 1 optional |
| States with less complete data | Plug-in note only | New Mexico run on national data |
| Data readiness | Held data suffices | Needs New Mexico ACS lifted to level 2 |
| Views emphasised | Project, then policy | Policy, evidence and project equally |
| Path after the competition | Calculator first | Statewide view first, calculator second |
| Similarity to the Terner Labs tool | Similar engine, Arizona only | Similar engine; state level, national data, named precedents, open |
| Effort (working days, rough) | 16–20 | 14–16 core, 18–20 full |
| Fits the December 10 freeze | Only at the low end | Core fits |

## 7. Recommendation

Plan E with the three-view tool fixes the drift by design. It fits the data we can actually get: county-level federal files and statutes, not parcels. It scores best on Transparency, Replicability and states with less complete data, and its core fits before the freeze.

The three views also give the clearest contrast with the Terner Labs tool:

- the same sound engine, but statewide on free data;
- named precedents instead of one fitted probability;
- every project's working visible.

The confidence is moderate. Downloads were blocked here, the evidence view rests on a few report totals, and the cost-to-permits range is unsourced. If that range can't be found, Option D refined is the safer choice. If California's building table proves project-level, the reform-event model becomes a serious alternative for the evidence base.

## 8. Before deciding

1. On a Mac with open internet, run `python3 scripts/explore/probe_data_availability.py --where "Mac"`, and open California's progress report Table A2 to confirm its columns.
2. Find two or three published supply-response estimates and add them to `references.yaml`.
3. Propose the two YAML additions in §2, and check Arizona's city-size thresholds (over 75,000 for ADUs; 75,000 or more for middle housing) against the baseline.
