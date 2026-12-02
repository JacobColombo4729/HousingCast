# How we plan to use each new reference

For every reference added since November 21, 2026: what we take from it, where it goes in HousingCast, and
the priority-queue task that carries it. The reference itself (title, link, local copy, longer note) is in
[`references.yaml`](../references.yaml); the work is in [`planning/priority_queue.md`](../../../planning/priority_queue.md).

**When adding a reference:** add its entry to `references.yaml`, run `scripts/build_references.py`, add a
row here, and put any work it creates into the priority queue. A reference with no row here has no plan yet.

Kinds of use: **model** (changes a calculation), **check** (a benchmark our numbers are compared against,
in the Audit tab or a notebook), **input** (a cited assumption), **context** (the write-up or the Research
tab only), **presentation** (how we present the work).

| Ref | What we take from it | Use | Where | Queue | Status |
| --- | --- | --- | --- | --- | --- |
| R51 Gabriel and Kung (2024) | 25% shorter, less variable approval time raises housing production 11.9-33.0% (Los Angeles); a full CEQA review adds about 504 days; lighter reviews none | model | Value review time in the fee cut's planning and environmental review categories | E1 step 2 | Planned; needs Arizona review times and a citable version |
| R52 Kouchekinia | Inclusionary zoning, a cost on building, cut new construction 28% (California) | check | Supply-response brief | E3 step 1 | Planned |
| R53 Barrall and Monkkonen | About 80% of 199 California cities plan new homes in their least affluent areas | context | Research: design considerations | Task 13 | Planned |
| R54 Rollet | The cost of replacing an existing building is the main brake; 9% of new capacity built in ten years (3% if uniform); little where prices are low; 20% lower costs, 15% more floor area added (about 0.75 per 1%) | model, check | The house already on the lot in the 2-6 home pro forma (notebook 11, then `projects.py`); supply-response and uptake checks | E5 step 3; E3 step 1; E5 step 5 | Planned; PDF still to save |
| R55 Terner Tucson brief | The challenge's scenarios mirror it; Tucson: fees 3.1% of $320,000, halving them +7%; six homes a lot +51%; transit +30%; no parking minimums +35% (builders still provide 0.75 a home) | check, input, presentation | Fee-cut benchmark; uptake cross-check; parking assumption; transit definition; Audit tab: HousingCast's starting point and the comparison (drafted; numbers from notebook 18) | E1 step 3; E5 step 5; D4; task 12; F1 step 3; task 8 (notebook 18); D6 | Audit section drafted |
| R56 ASU car-free survey | About half of Americans open to car-free living | context | Parking; public sentiment | Task 30 (get it) | To get |
| R57 Terner 2022 Los Angeles brief | The Simulator's method | context | Understand R55 before comparing | Task 30 (get it) | To get |
| R34 Freemark (updated) | Chicago: land values rose, building did not, in the short run | check | Uptake caution | E5 step 5 | Planned; a person checks it |
| R35 Auckland (updated) | About 21,800 more homes in five years after a broad upzoning | check | High-end uptake precedent | E5 step 5 | Planned; a person checks it |
| R58-R75 Phoenix, Tucson, Pima County and Mesa fee documents | Each city's fees for a new house by the Handbook's four categories | input | E1 fee split note; E1 step 2 notebook; Simulator sources (Economics) | E1 steps 1-2 | Read; a person checks them |
| R76 Laws 2026, ch. 121 (HB 2946) | ADU fees capped (water and sewer at incremental demand; others the lesser of 25% or the house's share); fees deferrable to 15 days after occupancy; no size or bedroom tiers for new schedules; growth water and sewer fees after 2026 under the impact fee statute; effective September 12, 2026 | model, input | Current law (Arizona pack); ADU pro forma fee line; E1 deferral (financing cost); Simulator sources (State law) | E6 step 2; E1 step 2 | Saved; a person checks it |
| R77 Senate fact sheet, HB 2946 | Plain-language provisions; effective on the general effective date | context | Cite beside R76 | E6 step 2 | Saved |
| R78 General effective dates | 2026 session laws take effect September 12, 2026 | input | Date ch. 121 enters current law | E6 step 2 | Saved |
| R79 Mesa Ordinance 5970 | Capacity fee by meter: $9,528 for 3/4-inch; only new or upsized meters pay (an ADU on the house's meter pays none); full price from July 1, 2026 | model, input | Mesa's fees in the E1 notebook; ADU and 2-6 home pro forma (meter sharing); Simulator sources (Economics) | E1 steps 1-2 | Saved; a signed copy to get |
| R80 Mesa minutes, August 17, 2026 | Approves the July 27, 2026 minutes: the vote removing the public safety impact fee is on record | input | Mesa impact fees $0 | E1 step 1 | Saved |
| R81 Open Publica transcript (secondary) | Item 6-a passed on the July 27 consent agenda | context | Lead to the official minutes; not cited | E1 step 1 | Saved |
| R82 Citizen Portal (secondary) | Mesa will study new impact fees under the 2012 law | context | Note a possible future fee in the write-up | E1 step 1 | Saved |
| R83 Utility Cost Guide (secondary) | $460 meter installation for a 3/4-inch meter | input (to confirm) | Mesa's connection cost until the city's schedule is saved | E1 step 1 | Saved; primary to get |
| R84 Mesa minutes, September 11, 2025 | About $9,500 a 3/4-inch meter, mid-range in Arizona; old impact fees $4,879 ($7,734 with inflation) | check | Mesa's fee against neighbours and its own history | E1 step 2 | Read from pasted text; save the PDF |
| R85-R92 Blind-test city rules and permit data | Which candidate cities had a rentable ADU rule before HB 2720 (Scottsdale, Avondale, Goodyear: guest houses only; Glendale, Gilbert: yes); Avondale folds guest houses into ADUs; what each city's permit data can show | check | Blind-test city choice and guest-house counting rule (team proposal); notebook 20 version 2 | E2 step 2 (`[review B1]`, Open) | Saved; a person checks them |
| R93 Louie, Mondragon and Wieland | Measured supply elasticities do not predict cities' quantity growth (2000-2020) | context, check | E3 brief: a reason to keep the supply response's range wide | E3 steps 1, 3-4 | Saved; a person checks it |
| R94-R97 Glaeser and Gyourko; Wheaton and others; Saks; Murphy and Shaheen | Phoenix and Tucson supply responses (1980-2014) and how far Phoenix's has fallen since; the debate over whether measured elasticities predict building | check, context | E3 brief; notebook 06 "then and now"; Research 5.3; the published-responses table | E3 steps 1, 1b, 4 | Saved; checked by Jacob 2026-11-24 |
| R98-R99 ADOR rate tables and assessment roll | Construction sales tax rates by county and city; property tax rates, assessment ratio and limited-to-full ratios by county | model, input | Arizona's revenue rules (state pack `revenue`, `housing_model.revenue`, notebook 22) | E11 steps 1-3 | Saved; a person checks them |
| W3 Terner Simulator | Interactive version of R55 | check | Record inputs and outputs in `notes/W3.md` when used | F1 step 3 | When used |
| W4 Stacked hillside ADUs | Three 1,200 sq ft ADUs on one San Diego slope lot | context | Research: design considerations | Task 13 | Planned |
| W5 Culdesac Tempe | About 760 homes on 17 acres, no resident parking, on light rail; Tempe normally requires about one space a bedroom | context, check | Arizona parking example; ask for its cost per home and parking savings | Task 12; D4 | Planned |
| W6-W16 The Turnout (host) | Values independent, continuous verification; SBOMs and provenance; machine-readable documentation; disclosed AI use; what a government buyer scores | presentation | [`docs/guide/HOST.md`](../../guide/HOST.md); verification page; DISCLOSURES; machine-readable results; a review agent and test; expert review | F3; F4; F5; task 24; task 25 | Planned |
