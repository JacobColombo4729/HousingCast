# D17: Arizona city ADU permit data

**Date:** November 9, 2026 · **Type:** research findings · **Task:** A1 D17 (Arizona city ADU permit data) · **Status:** two cities usable from open data; the rest need records requests or reports

## Short answer

Two of Arizona's large cities publish keyless, permit-level data that can identify ADUs over several years: **Mesa** (from 2003) and **Tempe** (from 2019). The three cities that matter most for the evidence (**Phoenix, Tucson and Queen Creek**) do not publish usable ADU permit histories, so they need records requests or city reports.

All counts below are **preliminary keyword matches**, not clean ADU counts. They need the classification and de-duplication rules in "What the counts need before use".

## City by city

| City | Source | Coverage | How ADUs appear | Usable? |
|---|---|---|---|---|
| **Mesa** | Socrata, [Building Permits (Commercial, Residential and Signs)](https://data.mesaaz.gov/Development-Services/Building-Permits-Commercial-Residential-and-Signs-/m2kk-w2hz) (`m2kk-w2hz`), keyless API | 2003 to today; 157,000 permits | A dedicated **"Guesthouse"** work type (detached ADUs), plus attached ADUs and garage conversions described in the work description under Additions or Remodels | **Yes** |
| **Tempe** | ArcGIS, "Permits Issued by Building Safety" (`building_permits` feature service), keyless | 2019 to today; 20,795 permits | No ADU category; found by description ("accessory dwelling", "casita", "guest house") | **Yes**, with careful filtering |
| **Phoenix** | Open data portal has only a 2023 copy of federal (HUD) totals. A city map service ("Planning_Permit", layer 1) has permits from 2015 to today, but only 63,794 records, clearly a subset, with 61 ADU-like matches | — | Not usable for citywide counts. **Records request needed.** Known figure: 398 ADU certificates of occupancy since 2024 (Arizona Republic, February 2026) |
| **Tucson** | City map service "PermitsCode", layer 85 (Residential Building), keyless | Layer spans 1997 to today, but the **"Residential ADU - Casitas"** category holds only 76 permits, almost all 2025-2026: the current permit system only | Dedicated category, recent years only | **Partly.** History from 2022-2024 needs a records request. Known figure: **28 casita/ADU permits issued in 2023** ([2023 Year in Review](https://www.tucsonaz.gov/Departments/Planning-Development-Services/PDSD-News/2023-Year-In-Review)) |
| **Queen Creek** | Not checked yet | — | — | Known figure: more than 800 ADUs since 2015 (mayor, via the Arizona Republic). **Ask the town** |
| **Scottsdale** | Open data lists "Planning and Development Building Permits" (`OpenData_Tabular`, layer 12), but the service refused automated requests (HTTP 403) | — | — | **Retry**, or download through the portal in a browser |
| Chandler, Gilbert, Glendale, Peoria | No permit dataset found through their portals' search | — | — | Records requests if needed |

### Preliminary yearly counts (keyword matches, not yet cleaned)

**Mesa:** "Guesthouse" work type (detached ADUs), and ADU descriptions within Additions or Remodels (attached ADUs and conversions):

| Year | 2015 | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 | 2026* |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Guesthouse | 1 | 1 | 5 | 8 | 17 | 4 | 20 | 14 | 16 | 26 | 36 | 24 |
| Additions/remodels | 6 | 9 | 11 | 6 | 14 | 8 | 11 | 13 | 18 | 12 | 28 | 18 |

**Tempe:** all ADU-term matches, before removing water, paving and new-house permits:

| Year | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 | 2026* |
|---|---|---|---|---|---|---|---|---|
| Matches | 7 | 14 | 18 | 8 | 9 | 12 | 29 | 48 |

\*2026 is a partial year (to early November).

Both cities rise sharply in 2025, the first full year after HB 2720's January 1, 2025 compliance deadline. This is a first look, not a finding.

## What the counts need before use

1. **Exclude new houses sold with an optional casita.** Builders' new single-family permits often mention a casita ("a 1 car garage or casita in Cadence"). These are not ADUs added to existing homes.
2. **Count each ADU once.** One ADU project can produce several permits (building, water meter, paving). In Tempe, water and paving permits mention the casita too. Following A3's "one fact, one record" rule, group permits by parcel and address and count one ADU per project.
3. **Classify each ADU** as detached, attached or conversion, so the measure matches across cities.
4. **Choose the measure:** permits issued (matches the plan's outcome) rather than completions; record certificates of occupancy separately where available (Mesa and Tempe both have a CO date).
5. **Check the terms of use.** Mesa's portal says "See Terms of Use"; Tempe's terms are not yet checked. Use derived counts only until confirmed.

## Next steps

1. **Add Mesa and Tempe to `scripts/get_data.sh`** (keyless queries, ADU-related records only) and write the classification and de-duplication rules above.
2. **Records requests** to Phoenix, Tucson and Queen Creek for ADU permits by year since 2015. Plan v3 already scheduled Arizona records requests; these three are the priority.
3. **Scottsdale:** retry the permit service, or download it manually.
4. **Tucson:** read the 2024 Year in Review and the March 2023 one-year review for 2022 and 2024 counts (the 2024 page link returned "not found").
5. The **League's casita survey** (requested November 9) may cover several of these cities at once.

## Sources

- [Mesa: Building Permits (Commercial, Residential and Signs)](https://data.mesaaz.gov/Development-Services/Building-Permits-Commercial-Residential-and-Signs-/m2kk-w2hz)
- [Tempe open data: Permits Issued by Building Safety](https://data.tempe.gov/)
- [Phoenix open data: Phoenix, AZ Building Permit Data](https://phoenixopendata.com/dataset/phoenix-az-building-permit-data)
- [Phoenix map service: Planning_Permit](https://maps.phoenix.gov/pub/rest/services/Public/Planning_Permit/MapServer)
- [Tucson map service: PermitsCode](https://gis.tucsonaz.gov/arcgis/rest/services/PublicMaps/PermitsCode/MapServer)
- [Tucson: 2023 Year in Review](https://www.tucsonaz.gov/Departments/Planning-Development-Services/PDSD-News/2023-Year-In-Review)
- [Scottsdale open data](https://data.scottsdaleaz.gov/)
