# Data Provenance

Document every dataset your tool uses. The code license does **not** relicense data—each dataset carries its own terms, and you are responsible for them. Do not commit raw or large data to the repository; describe how to obtain it here and keep only small samples in `data/sample/`.

# Dataset Inventory

Complete one row per dataset.

| Dataset | Source | Version / vintage | Access date | License / terms | Category |
| ------- | ------ | ----------------- | ----------- | --------------- | -------- |
| Building Permits Survey, places, annual | U.S. Census Bureau, [https://www2.census.gov/econ/bps/Place/](https://www2.census.gov/econ/bps/Place/) | 2010-2025 annual files (West and Midwest regions) | 2026-11-09 | Public domain (U.S. federal government work) | public |
| Building Permits Survey, counties, annual (every state) | U.S. Census Bureau, [https://www2.census.gov/econ/bps/County/](https://www2.census.gov/econ/bps/County/) | 2010-2025 annual files | 2026-11-17 | Public domain (U.S. federal government work) | public |
| American Community Survey 5-year estimates (selected tables) | U.S. Census Bureau, [https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/](https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/) | 2020-2024 5-year release | 2026-11-19 | Public domain (U.S. federal government work) | public |
| Gazetteer place files (city locations), Arizona and New Mexico | U.S. Census Bureau, [https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/](https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/) | 2024 | 2026-11-17 | Public domain (U.S. federal government work) | public |
| Arizona city and town data (population and finances) | League of Arizona Cities and Towns, [https://www.azleague.org/199/Arizona-City-Town-Data](https://www.azleague.org/199/Arizona-City-Town-Data) | Version current at the access date | 2026-11-09 | No licence stated; kept out of git and used for derived values only until reuse terms are confirmed | third-party |
| Mesa building permits (ADU candidates) | City of Mesa, Arizona (open data portal), [https://data.mesaaz.gov/resource/m2kk-w2hz.json](https://data.mesaaz.gov/resource/m2kk-w2hz.json) | All permits available at the access date | 2026-11-09 | To confirm (City of Mesa open data terms) | third-party |
| Tempe building permits (ADU candidates) | City of Tempe, Arizona (open data, ArcGIS), [https://services.arcgis.com/lQySeXwbBg53XWDi/arcgis/rest/services/building_permits/FeatureServer/0](https://services.arcgis.com/lQySeXwbBg53XWDi/arcgis/rest/services/building_permits/FeatureServer/0) | All permits available at the access date | 2026-11-09 | To confirm (City of Tempe open data terms) | third-party |
| Survey of Construction public-use microdata (new single-family homes) | U.S. Census Bureau, [https://www.census.gov/construction/chars/microdata.html](https://www.census.gov/construction/chars/microdata.html) | 2023, 2024 and 2025 annual files, with the variables guide | 2026-11-18 | Public domain (U.S. federal government work) | public |
| Residential land prices for counties, ZIP codes and census tracts | Federal Housing Finance Agency (Davis, Larson, Oliner and Shui), [https://fhfa.gov/research/papers/wp1901](https://fhfa.gov/research/papers/wp1901) | June 2024 file (appraisal data from 2012) | 2026-11-17 | No licence stated (U.S. federal agency publication; described as experimental) | public |
| Primary Mortgage Market Survey (weekly mortgage rates) | Freddie Mac, [https://www.freddiemac.com/pmms](https://www.freddiemac.com/pmms) | Weekly since 1971, as of the access date | 2026-11-17 | Use with attribution; the file may not be altered (Freddie Mac's page); full terms to confirm | third-party |
| Housing Element Annual Progress Report, Table A2 (housing projects by jurisdiction) | California Department of Housing and Community Development (via data.ca.gov), [https://data.ca.gov/dataset/housing-element-annual-progress-report-apr-data-by-jurisdiction-and-year](https://data.ca.gov/dataset/housing-element-annual-progress-report-apr-data-by-jurisdiction-and-year) | All reporting years at the access date; addresses, names and coordinates dropped at download | 2026-11-17 | No licence specified; the dataset page says no restrictions on public use | state-provided |
| Seattle permits that create or demolish homes, since 1990 | City of Seattle (via data.gov), [https://catalog.data.gov/dataset/residential-building-permits-issued-and-final-since-1990](https://catalog.data.gov/dataset/residential-building-permits-issued-and-final-since-1990) | 1990 to the latest quarter at the access date; addresses dropped at download | 2026-11-17 | Open Data Commons Public Domain Dedication and License (PDDL) | public |
| us-atlas map boundaries (states and counties, TopoJSON) | Mike Bostock (us-atlas, via jsDelivr), from U.S. Census Bureau cartographic boundary files, [https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/](https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/) | us-atlas 3.0.1 (Census 2017 cartographic boundaries, 1:10,000,000) | 2026-11-18 | ISC (us-atlas); the underlying Census boundaries are public domain | third-party |
| Maricopa County Assessor Residential Master (Arizona layer) | Maricopa County Assessor's Office (open data portal, MaricopaAssessorGIS), [https://data-maricopa.opendata.arcgis.com/](https://data-maricopa.opendata.arcgis.com/) | Current tax year at the access date; each parcel's last recorded sale; parcels built 2000 or later kept; owners' names and addresses dropped at download, parcel numbers replaced by a one-way key | 2026-11-18 | No licence stated; provided "as is" under the Assessor's disclaimer (users to verify before relying on it) | state-provided |
| Rental Housing Finance Survey, public-use file | U.S. Census Bureau and U.S. Department of Housing and Urban Development, [https://www.census.gov/programs-surveys/rhfs/data/puf.html](https://www.census.gov/programs-surveys/rhfs/data/puf.html) | 2024 survey (financial figures for calendar year 2023), revised release of 2026 | 2026-11-19 | Public domain (U.S. federal government work) | public |
| Home Mortgage Disclosure Act (HMDA) data, loan-level public file | Federal Financial Institutions Examination Council and Consumer Financial Protection Bureau, [https://ffiec.cfpb.gov/data-browser/](https://ffiec.cfpb.gov/data-browser/) | 2022 to 2025 loan records, originated loans on 2 to 24 home buildings in the configured states; applicants' demographic fields dropped at download | 2026-11-19 | Public domain (U.S. federal government work) | public |
<!-- Rows generated by scripts/build_provenance.py from config/datasets.yaml; do not edit by hand. -->

Categories:

- **Public** — nationally available public datasets (e.g., Census/ACS, BLS).
- **State-provided** — datasets supplied by participating states for the challenge.
- **Third-party** — commercial, nonprofit, academic, or online sources.
- **Team-created** — datasets you built or materially modified.

# Cleaning and Preparation

[For each dataset, describe the cleaning, joining, filtering, or transformation steps you applied, and any assumptions those steps embed.]

# Known Limitations

[Coverage gaps, staleness, geographic mismatches, or quality issues a user should know about.]

# Restricted, Sensitive, or Personal Data

[State whether any dataset involves individuals, households, addresses, facilities, or restricted records. If you used de-identified or aggregated data, describe the method and any re-identification or small-cell risk. Do not use sensitive, confidential, or restricted-use data unless the [Challenge Handbook](https://housingchallenge.turnout.rocks/handbook.html) and the [Official Rules](https://housingchallenge.turnout.rocks/rules.html) expressly permit it and you can document that permission.]
