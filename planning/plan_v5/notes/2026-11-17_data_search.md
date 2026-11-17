# Data search, November 17, 2026

A web search for data the engine could use, run once web search was turned on for the organization. It
covers the three gaps in plan v5 (supply response, Arizona costs and land, outcomes after reforms) and the
data behind our key studies. Downloads were still blocked from Claude's sessions, so nothing here has been
downloaded by the probe script: every source below is **level 1 (found)** in the data inventory's terms,
except where a page or table was read in full. Run `scripts/explore/probe_data_availability.py` on a Mac
to take them to level 2. AI-found sources stay unchecked until a person opens them (D-112).

## The engine's biggest gap: how much building responds

| Source | What it holds | Access | Use |
|---|---|---|---|
| Saiz (2010), *Quarterly Journal of Economics* 125(3), Table VI, p.1283 (R31) | Housing supply elasticity for 95 metro areas: Phoenix-Mesa 1.61, Tucson 1.42, Albuquerque 2.11, Las Vegas 1.39, Portland 1.07, Minneapolis-St. Paul 1.45; population-weighted average 1.75 (p.1281) | Published table; read in full from a third-party copy of the article | A metro-level range for `supply_response_to_cost`, once a person checks it against the journal |
| Baum-Snow and Han (2024), "The Microgeography of Housing Supply", *Journal of Political Economy* 132(6), 1897-1946 (R32) | Neighbourhood-level supply elasticities; units about 0.3 and floor space about 0.5 on average, varying more within metros than between them, larger farther from downtown | Replication package on Harvard Dataverse (doi:10.7910/DVN/LFGAAW); its file list and terms were not read | A finer, lower range; check whether the package includes tract estimates |

**What this means.** The two studies bracket the response widely: about 1.4 to 1.6 for Arizona metros
(Saiz, metro-wide, price response) against about 0.3 for housing units (Baum-Snow and Han, neighbourhood,
units). The engine should carry that range, not pick one, and the sensitivity view will show how much the
results depend on it.

## Arizona costs, land and fees

| Source | What it holds | Access | Use |
|---|---|---|---|
| FHFA residential land prices (Davis, Larson, Oliner and Shui) | Land prices and land's share of home value for counties, ZIP codes and census tracts; files dated October 2020 and June 2024 | Free XLSX downloads; labelled experimental, no licence stated | Land cost in the pro forma; the surface-parking cost (land per space) |
| Rider Levett Bucknall quarterly construction cost report (the source of R5's figures) | Cost per square foot by building type for 17 U.S. cities, including Phoenix | Free PDF, no registration seen; terms not stated; city tables not yet read | Construction cost by building type for Arizona |
| City of Phoenix impact fee schedules, effective June 23, 2025 | Total impact fees per home by service area: single-family $5,806 to $34,907; multifamily $2,534 to $17,084 | Public PDF, read in full | A local sensitivity case beside the challenge's fixed $50,000 |
| Maricopa County Assessor data downloads | Over a dozen bulk files, including residential property data and parcel maps; launched about March 2026 | Free (commercial users file a public-records form); fields and licence not stated | Eligible single-family lots and lot sizes for Maricopa, if fields allow |
| Pima County GIS open data | Parcel layers | Open data portal; not read | Eligible lots for Pima |

## Outcomes after reforms (the evidence view)

| Source | What it holds | Access | Use |
|---|---|---|---|
| Seattle permits that create or demolish homes, since 1990 | Units added or removed by housing type, per permit, updated quarterly | Free CSV and more; Public Domain Dedication (PDDL) | A project-level precedent: Seattle's 2019 ADU reform |
| Metropolitan Council (Twin Cities) residential permits | Permits by community and housing type | Minnesota Geospatial Commons; not read | Minneapolis and suburbs after the 2040 plan |
| California HCD annual progress report data | 12 tables by jurisdiction, address and parcel level, 2018-2022 stated | Free CSV; "no restrictions on public use" | Fuller precedents (ADUs, SB 9) |
| Portland permits | Searchable on PortlandMaps; new permit dashboards (July 2025) | No bulk open-data download found | Report figures (R9) remain the source |
| Phoenix building permits | Phoenix's open data portal lists only HUD's summary counts (SOCDS) | No city permit-level file found | Phoenix ADU records still need a records request |
| Tucson building permits | Individual permit pages on the city's permit site | No bulk download found | Tucson ADU records still need a records request |

## New Mexico's current law (the thin-data state)

New Mexico HB 17 (2026), "Accessory Dwelling Units in Certain Areas", failed (postponed indefinitely). An
earlier bill, HB 554 (2025), was found but its outcome was not checked. On present evidence New Mexico has no
statewide ADU or middle housing law, so its baseline has no reform events; confirm before relying on it.

## Downloaded and opened (later on November 17)

Once network access was opened for Claude's sessions, the probe ran from the shell on the user's computer
(inventory column "probed from": device VM, open network). What the key files hold:

| Source | Level | What the file holds |
|---|---|---|
| Census permits by county, 2024 | 3 cleared | Every county by building type; 15 Arizona and 19 New Mexico counties |
| California progress report Table A2 | 2 fetched | **Project level**: jurisdiction, year, parcel number, address, unit category (single-family detached and attached, ADU, 2 to 4, 5+, mobile home), units by income level at entitlement, permit and completion, with dates, and demolished units |
| Seattle permits since 1990 | 3 cleared | 6,889 permits: new, demolished and net units, dwelling type, permit value, application, issue and final dates |
| FHFA land prices (June 2024 file) | 2 fetched | Land value (standardized quarter-acre lot and per acre), land share of property value, by state, county (132 Arizona county-years), tract (3,212 Arizona tract-years) and ZIP code, 2012 onward |
| RLB cost report, Q2 2025 | 2 fetched | Hard construction cost per square foot, Phoenix: multifamily $190 to $285; single-family $200 to $540; ground-level parking structure $55 to $110; basement parking $85 to $165 |
| Survey of Construction, 2025 | 2 fetched | 25,247 sampled new single-family homes: sale price, floor area, lot, census division and more |
| BLS QCEW, Maricopa County | 3 cleared | Employment and wages by industry, including construction |
| Freddie Mac mortgage rates | 2 fetched | Weekly rates since 1971 |
| Baum-Snow and Han replication package | 3 cleared | 48 files, CC0; outputs for the paper's tables inside `analyze_replication.zipx` (180 MB), not yet opened |

Still only found: HUD Fair Market Rents (the site challenges automated downloads), Characteristics of New
Housing, FHFA House Price Index, Phoenix and Tucson permits, Maricopa and Pima parcels (download pages
reached, files not yet identified), the Twin Cities permits, the Terner simulator outputs. Refused: BLS
materials prices (HTTP 403), Queen Creek's site, GTFS.

**Checks against earlier figures.** Phoenix ground-level parking at $55 to $110 per square foot, times 330
square feet a space, is about $18,000 to $36,000 a space, matching the $29,000 the UCLA study reports from
the next quarter's report (R5 p11).

## Not yet searched

- Construction cost data from NAHB's cost-of-construction survey.
- Rent data beyond HUD (for example, Apartment List's free rent estimates and their terms).
- Arizona cities' implementation of HB 2720 and HB 2721.
- Houston's permit or appraisal data.

## Sources

- Saiz (2010): https://www.almendron.com/tribuna/wp-content/uploads/2017/07/the-quarterly-journal-of-economics-2010-saiz-1253-96.pdf
- Baum-Snow and Han (2024): https://ideas.repec.org/a/ucp/jpolec/doi10.1086-728110.html
- FHFA land prices: https://fhfa.gov/research/papers/wp1901
- RLB cost report: https://www.rlb.com/americas/insight/rlb-construction-cost-report-north-america-q2-2025/
- Phoenix impact fees: https://web-prod.phoenix.gov/content/dam/phoenix/pddsite/documents/impact-fees/2025-if-update/fee-schedules-by-land-use.pdf
- Maricopa Assessor: https://mcassessor.maricopa.gov/faq/data_sales/
- Seattle permits: https://catalog.data.gov/dataset/residential-building-permits-issued-and-final-since-1990
- Metropolitan Council permits: https://gisdata.mn.gov/id/dataset/us-mn-state-metc-econ-residential-building-permts
- Phoenix open data: https://phoenixopendata.com/dataset/phoenix-az-building-permit-data
- New Mexico HB 17: https://policyrisk.com/state-bill/NM-HB17-2026
