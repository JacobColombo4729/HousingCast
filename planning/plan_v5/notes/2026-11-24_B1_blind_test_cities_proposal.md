# B1: which Arizona cities should the blind test use? (proposal for the team)

Review action B1 (`docs/reviews/ACTIONS_2026-11-22.md`), **status Open**; priority queue E2 step 2. Drafted
2026-11-24 by an AI tool (Claude) for Jacob. Every source below was found by AI and is **not yet checked: do
not cite** (R85-R92, D-112). No permit records for any city named here were downloaded or opened; only codes,
reports and data-portal descriptions were read.

## The decision

The blind test compares the model's predicted ADU permits with permits nobody on the team has seen. B1 asks
for Queen Creek, and Phoenix and Tucson years nobody has opened. Our earlier rule (D-026) tested HB 2720 only in cities that had **no ADU rule before it**; D-111
replaced it but keeps "cities and years the model hasn't seen", and the reason behind D-026 still holds.
The two conflict: Queen Creek (2015), Tucson (2022) and Phoenix (2023) all allowed ADUs before the law, so
part of the law's effect was already in place there. The review is also right that the team has seen
some of their recent data: our own D17 note (`planning/plan_v4/notes/2026-11-09_D17_arizona_adu_permit_data.md`)
records Tucson's 76 "Residential ADU - Casitas" permits, almost all 2025-2026, Phoenix's 61 ADU-like matches in
a partial city layer, and 398 Phoenix ADU certificates of occupancy since 2024 (Arizona Republic). Those years
are no longer blind.

## Proposed definition

A city **passes** if, before HB 2720, no unit on a single-family lot could be rented separately from the main
house. Guest houses that could not be rented do not count as a prior ADU rule. The ARCHES brief (R85, Table 1)
calls most guest-house rules "ADUs allowed", so each city is checked against its own code.

## Candidates

| City | Before HB 2720 | Passes? | Open permit data | Sources |
|---|---|---|---|---|
| Scottsdale | Guest houses only; not rentable; shared utilities | Yes | Open permit table with a permit type but no description (see below) | R86, R87, R88, R89 |
| Avondale | Guest houses in some zones; not rented, leased or sold separately | Yes (ARCHES disagrees on renting) | Monthly PDF and Excel reports; columns unknown (see below) | R86, R91 |
| Goodyear | Guest houses on lots of 15,000 sq ft or more; not rentable | Yes | Nightly permit map service with project name, description and unit count (see below) | R86, R92 |
| Glendale | ADU section in its January 2024 code; owner on site | No | Monthly PDFs | R90 |
| Gilbert | Rentable secondary units with full kitchens | No | Weekly PDFs, 2014-2018 only | R86 |
| Chandler | Casitas with no cooking facilities | Probably yes | None found | R86 |

## Can each city's data identify ADUs? (checked 2026-11-24, type names only)

Jacob ran the cities' own "distinct values" queries in a browser: lists of type names, with no permit rows and
no counts. Nothing else was opened.

- **Scottsdale: yes.** The open permit table (`OpenData_Tabular` layer 12, updated 2026-11-22) has a type
  **ACCESSORY DWELLING UNIT**, and five guest-house types: GUEST HOUSE, GUEST HOUSE - FAX PERMIT, GUEST HOUSE -
  STD PLAN, GUEST HOUSE GREEN and GUEST HOUSE MCD. (The city's permit report tool shows only 11 grouped types,
  which hid this.) Open questions, to settle without counts: whether permits from the new SPUR system
  (from January 6, 2026) flow into this table, and whether POOL HOUSE or SFR-DETACH STRUCTURE ever hold a
  dwelling.
- **Goodyear: not by type.** The ProjectName values are commercial and multifamily project names (offices,
  data centres, apartment garages); home permits appear to have none. Note that "Artesian Casitas" is an
  apartment complex, not ADUs. ADUs could only be found by matching words in the JobDescription text, which
  is possible only if the matching rule is written and committed before anyone reads the data.
- **Avondale: no.** No reports from before 2022 are posted, and opening a recent one would expose the test or
  baseline years. Dropped; no records requests (Jacob, 2026-11-24).

## Options

- **A (recommended): Scottsdale as the blind test.** Clean "before" (guest houses only, not rentable), unseen
  data, and dedicated ADU and guest-house permit types. One city only, so it is a check, not proof (D-111).
- **A+ : add Goodyear as a second check**, using a word-matching rule (for example "accessory dwelling", "ADU",
  "casita", "guest house" in the description, excluding new single-family homes and multifamily projects)
  committed with the predictions, before anyone opens the data. Weaker than a permit type.
- **B: the review's cities.** Queen Creek, Phoenix and Tucson have more ADUs, but the law's effect there is
  mixed with their own earlier rules, and Tucson's and Phoenix's recent years have been seen (above).
- **C: A as the test, B as a second, labelled check.** More evidence, but two pass marks to set now.

## Counting rule (decide before the data)

Avondale's HB 2720 ordinance counts guest houses permitted before November 18, 2024 as ADUs and bans new
guest houses (R91). Counting ADUs alone there would credit the law with units that would have been guest
houses anyway. Proposed: the **main measure is ADU and guest-house permits combined**, compared with
guest-house permits before the law; ADUs alone and guest houses alone are reported as checks. In
Scottsdale: ACCESSORY DWELLING UNIT plus the five GUEST HOUSE types listed above.

## Pass mark (candidate)

Scottsdale's combined permits for the test years fall **within a factor of two** of the model's middle
prediction, the same bar as LOO-PRECEDENT (`config/preregistration.yaml`). Goodyear, if used, is reported
separately with its own low, middle and high prediction. To fix before the data: the test years (proposed: permits issued
in 2025 and 2026, each city from its own compliance date) and the baseline years (2022-2024).

## Steps (no records requests)

1. Confirm each city's data can identify ADUs and guest houses from type lists (done, above).
2. A teammate checks R85-R92 (D-112).
3. The team decides the cities, the definition, the counting rule, the years and the pass mark; B1 becomes
   Agreed or Changed.
4. Claude drafts the predictions file and ADU-CHECK; Jack confirms; it is committed.
5. Only then is any of these cities' permit data downloaded or opened. Proposed: extend the actions file's
   hard rule 4 to the cities chosen here.

## For the team to decide

1. Option A, A+ (with Goodyear), B or C.
2. The "rentable separately" definition.
3. Combined ADU and guest-house permits as the main measure.
4. The test and baseline years, and the factor-of-two pass mark.
5. Who checks R85-R92.
