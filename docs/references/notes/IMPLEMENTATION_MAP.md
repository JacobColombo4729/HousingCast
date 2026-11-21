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
| R51 Gabriel and Kung | 25% shorter approval time raises building 11-26% (Los Angeles); a full CEQA review adds about 504 days; lighter reviews none | model | Value review time in the fee cut's planning and environmental review categories | E1 step 2 | Planned; needs Arizona review times and a citable version |
| R52 Kouchekinia | Inclusionary zoning, a cost on building, cut new construction 28% (California) | check | Supply-response brief | E3 step 1 | Planned |
| R53 Barrall and Monkkonen | About 80% of 199 California cities plan new homes in their least affluent areas | context | Research: design considerations | Task 13 | Planned |
| R54 Rollet | The cost of replacing an existing building is the main brake; 9% of new capacity built in ten years (3% if uniform); little where prices are low; 20% lower costs, 15% more floor area added (about 0.75 per 1%) | model, check | The house already on the lot in the 2-6 home pro forma (notebook 11, then `projects.py`); supply-response and uptake checks | E5 step 3; E3 step 1; E5 step 5 | Planned; PDF still to save |
| R55 Terner Tucson brief | The challenge's scenarios mirror it; Tucson: fees 3.1% of $320,000, halving them +7%; six homes a lot +51%; transit +30%; no parking minimums +35% (builders still provide 0.75 a home) | check, input, presentation | Fee-cut benchmark; uptake cross-check; parking assumption; transit definition; Audit tab: HousingCast's starting point and the comparison (drafted; numbers from notebook 18) | E1 step 3; E5 step 5; D4; task 12; F1 step 3; task 8 (notebook 18); D6 | Audit section drafted |
| R56 ASU car-free survey | About half of Americans open to car-free living | context | Parking; public sentiment | Task 30 (get it) | To get |
| R57 Terner 2022 Los Angeles brief | The Simulator's method | context | Understand R55 before comparing | Task 30 (get it) | To get |
| R34 Freemark (updated) | Chicago: land values rose, building did not, in the short run | check | Uptake caution | E5 step 5 | Planned; a person checks it |
| R35 Auckland (updated) | About 21,800 more homes in five years after a broad upzoning | check | High-end uptake precedent | E5 step 5 | Planned; a person checks it |
| W3 Terner Simulator | Interactive version of R55 | check | Record inputs and outputs in `notes/W3.md` when used | F1 step 3 | When used |
| W4 Stacked hillside ADUs | Three 1,200 sq ft ADUs on one San Diego slope lot | context | Research: design considerations | Task 13 | Planned |
| W5 Culdesac Tempe | About 760 homes on 17 acres, no resident parking, on light rail; Tempe normally requires about one space a bedroom | context, check | Arizona parking example; ask for its cost per home and parking savings | Task 12; D4 | Planned |
| W6-W16 The Turnout (host) | Values independent, continuous verification; SBOMs and provenance; machine-readable documentation; disclosed AI use; what a government buyer scores | presentation | [`docs/guide/HOST.md`](../../guide/HOST.md); verification page; DISCLOSURES; machine-readable results; a review agent and test; expert review | F3; F4; F5; task 24; task 25 | Planned |
