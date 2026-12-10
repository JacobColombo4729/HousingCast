# Which Arizona cities can the blind ADU test use? (review E1c)

Screened 2026-11-24 (six cities) and 2026-12-04 (the other five covered cities and a recheck of Chandler), read
only. Nobody on the team opened a permit record, count or date for any city below; only zoning codes, council
reports, the ARCHES brief and, on November 24, lists of permit-type names were read. Every source was found with
AI. Jacob has since checked R85-R92 (`docs/references/references.yaml`); the other links below are **not yet
checked: do not cite** until a person has read them.

## What a city needs

1. **Covered by HB 2720:** more than 75,000 people (ACS 2020-2024, table B01003).
2. **ADUs new under HB 2720:** before the law, no unit on a single-family lot could be rented separately from the
   main house. Guest houses that could not be rented do not count as a prior ADU rule. The ARCHES brief (R85,
   Table 1) calls most guest-house rules "ADUs allowed", so each city is checked against its own code.
3. **Permit data that can identify ADUs:** a permit type, checked from type-name lists only. Checked only where 2
   passes.
4. **Unseen:** nobody on the team has seen its ADU permit counts (Phoenix failed this, review E1b).

## Result

**Scottsdale is the only covered city the blind test uses** (`config/preregistration.yaml`, BLIND-SCOTTSDALE).

| City | Population | Before HB 2720 | ADUs new? | Permit data identifies ADUs? | Outcome | Sources |
| --- | --- | --- | --- | --- | --- | --- |
| Scottsdale | 243,821 | Guest houses only; not rentable; shared utilities | Yes | Yes: ACCESSORY DWELLING UNIT and five GUEST HOUSE permit types | **The blind test** | R86-R89 |
| Avondale | 92,477 | Guest houses in some zones; not rented, leased or sold separately | Yes (ARCHES disagrees on renting) | No: monthly reports, none posted from before 2022 | Dropped (Jacob, 2026-11-24) | R86, R91 |
| Goodyear | 107,645 | Not settled | Not settled | Only by matching words in descriptions; no ADU permit type | Ruled out (Jacob, 2026-12-04): no ADU permit type | R86 |
| Glendale | 252,833 | ADU section in its January 2024 code; owner on site | No | Not checked | Fails | R90 |
| Gilbert | 280,262 | Rentable secondary units with full kitchens | No | Not checked | Fails | R86 |
| Chandler | 280,136 | Casitas with no cooking until March 2024, when its own ADU code took effect | Probably no: rentable ADUs from March 2024, so 2025 is not a first year | Not checked | Fails (changed 2026-12-04 from "probably yes") | R86, [Chandler PLH24-0036 council memo](https://chandleraz.gov/sites/default/files/departments/development-services/City-of-Chandler-PLH24-0036-Council-Memo.pdf) |
| Flagstaff | 76,445 | ADU code since 2019; from 2021 the house and the ADU could both be rented long-term | No | Not checked | Fails | R85, [Flagstaff 2021 report](https://public.destinyhosted.com/flagsdocs/2021/PZ/20210526_1174/5495_REV_ADU_REPORT_PNZ_05122021_05262021.pdf), [Flagstaff 2024 report](https://public.destinyhosted.com/flagsdocs/2024/PZ/20240925_4130/8279_PZ-24-00134_PNZ_PH_Report_9.25.24.pdf) |
| Surprise | 154,948 | One ADU a lot in some zones (rural, low density, heritage, traditional neighbourhood), no rental restriction found | No: the law widened a rule that already existed | Not checked | Fails | R85, R86 |
| Yuma | 100,139 | An ADU rule with a recorded deed restriction before the law; no rental restriction found | Probably no | Not checked | Fails | R85, [Yuma ADU handout](https://yumaaz.gov/home/showpublisheddocument/7889/638469762260600000) |
| Buckeye | 104,923 | ADUs in some zones, no rental restriction found | Probably no (own code not yet read) | Not checked | Fails | R85 |
| Peoria | 196,906 | ADUs in some zones per ARCHES, no rental rule found; its code also has guest houses | Unclear | Not checked | Not pursued before the December 10 freeze: a second city would need its own committed prediction and Jack's count | R85, [Peoria zoning code, ch. 21](https://codelibrary.amlegal.com/codes/peoriaaz/latest/peoria_az/0-0-0-62384) |

Phoenix, Tucson and Queen Creek are not in this table: each allowed ADUs before HB 2720 (2023, 2022, 2015), and
Phoenix's and Tucson's recent counts have been seen (review E1b; `planning/plan_v5/notes/2026-11-24_B1_blind_test_cities_proposal.md`).

## What this means

One city and one year make the test a check, not proof. The screen shows the city was not picked for
convenience: of the eleven covered cities, Scottsdale is the one with a clean "before" (guest houses that could
not be rented), data that names ADUs, and counts nobody had seen. The ZIP-code test (review E1d, G8b) adds a
second kind of evidence from Phoenix and Tucson: where ADUs are built, not how many.
