# Data

Do **not** commit raw or large data to this repository. The root `.gitignore` already ignores everything in `data/` except this README and the `sample/` folder.

It also keeps `DATA_SOURCES.md`, the organizers' list of data sources, tracked.

## How to obtain the data

Run from the repo root. No accounts or API keys are needed:

```bash
scripts/get_data.sh            # downloads anything missing into data/raw/
FORCE=1 scripts/get_data.sh    # re-downloads everything
```

Requires bash, curl, python3 (standard library only) and `shasum` or `sha256sum`. A full run takes under a minute on a typical connection.

| Folder | Dataset | How |
|---|---|---|
| `data/raw/census_bps/` | Census Building Permits Survey, annual place files, 2010-2025, for the West (`we`), Midwest (`mw`) and Northeast (`ne`) regions: every state in those regions (34 states). In New England, permits are issued by towns, identified by the `FIPS MCD` code | Automatic |
| `data/raw/census_acs/` | ACS 5-year (2020-2024) summary files: population (B01003), median household income (B19013), tenure (B25003), units in structure (B25024), median rent (B25064), median home value (B25077). Kept: places in AZ, CA, MN and OR; counties in AZ; towns (county subdivisions) in CT, ME, NH and VT. Filtered tables in `2024/`, joined into one CSV per filter set with estimate (`_E`) and margin of error (`_M`) columns | Automatic |
| `data/raw/census_gazetteer/` | Census [Gazetteer](https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html) place files (2024): each place's GEOID, name, land area and internal point (latitude and longitude). Arizona only by default. Used to place cities on maps | Automatic |
| `data/raw/league_city_town/` | League of Arizona Cities and Towns, [Arizona City & Town Data](https://www.azleague.org/199/Arizona-City-Town-Data): one row per Arizona city and town with the 2024 Census population estimate, county, legislative district, incorporation date, services (including wastewater) and finances | Automatic |
| `data/raw/az_city_permits/` | Building permits that mention ADUs, casitas or guest houses, from the open data portals of **Mesa** (2003 onward) and **Tempe** (2019 onward). Addresses, parcels, coordinates, applicant and contractor details are dropped at download; each property is replaced by an anonymous `site_key`. Cleaned into ADU counts by city and year by `src/housing_model/ingest/adu_permits.py` (see below) | Automatic |
| `data/raw/ca_hcd_apr/` | California HCD Housing Element Annual Progress Report tables (A, A2, C-L), 2018-2025, with data dictionaries. Used only for the California test (H5) | Manual: download each table's CSV from https://www.hcd.ca.gov/apr (California Open Data) |

### Settings

Environment variables change what is downloaded:

| Setting | Default | Meaning |
|---|---|---|
| `DATA_DIR` | `data/raw` | Where files go |
| `BPS_START`, `BPS_END` | `2010`, `2025` | Permit years |
| `BPS_REGIONS` | `West Midwest Northeast` | Census regions for permit files |
| `ACS_YEAR` | `2024` | ACS 5-year end year (table-based releases only; see notes) |
| `ACS_TABLES` | the six tables above | ACS detailed tables |
| `ACS_PLACE_STATES` | `AZ CA MN OR` | States whose places are kept |
| `ACS_COUNTY_STATES` | `AZ` | States whose counties are kept |
| `ACS_COUNTY_SUBDIVISION_STATES` | `CT ME NH VT` | States whose towns are kept |
| `GAZ_YEAR` | `2024` | Gazetteer year |
| `GAZ_STATES` | `04` | State FIPS codes for Gazetteer place files |
| `LEAGUE_URL` | the League's XLSX link | Source of the city and town data |

The ACS filters in use are recorded in `census_acs/<year>/filters.txt`. If they change, the ACS files are filtered again, so they never go stale.

### Provenance and checksums

Each automatic download is appended to `data/raw/download_log.tsv` with its UTC time, file path, source URL and SHA-256. The log is append-only: when a file is downloaded or filtered again, a new line is added and older lines remain as history, so **the newest entry for a file is the one that describes it.** For ACS files, the checksum is of the filtered file that is kept, not the national source file. Joined ACS CSVs are derived from the logged tables and have no entries of their own.

### Notes for users of these files

- **BPS place files** have three header lines (two header rows and a blank row). `Number of Months Rep` is `0` when Census imputed the whole year; keep it as an imputation flag. Columns ending `rep` are reported-only counts.
- **BPS counts by building type do not identify ADUs or most middle housing.** Use total units across states; ADU counts come from city and state sources.
- **Joining BPS to ACS:** places join on `1600000US` + state FIPS + place FIPS. Arizona county unincorporated areas join to ACS counties (`0500000US04xxx`). **New England towns join on state plus the MCD code**, not the full county-subdivision ID: Connecticut replaced its counties with planning regions, so older permit files carry old county codes.
- **ACS vintages:** the 2020-2024 files describe conditions after most training reforms. The 2015-2019 vintage exists only as a Census "prototype" with a CSV geography file, and 2012-2016 only in the older sequence-based format; neither is supported by the script yet. The Census Data API is not used because it now requires a key.
- **League city and town data:** the League updates the file without notice, so a later download may differ; the log records which version was used. No license is stated, so it stays out of git and only derived values (population, legislative district, wastewater service) are used until reuse terms are confirmed.

### Clean ADU counts for Arizona cities

The city permit files are *candidates*: anything mentioning an ADU, casita or guest house. To turn them into ADU counts by city and year:

```bash
PYTHONPATH=src python3 -m housing_model.ingest.adu_permits data/raw/az_city_permits data/derived
PYTHONPATH=src python3 -m unittest discover -s tests     # tests for the rules
```

This writes `data/derived/az_adu_permit_decisions.csv` (every permit, with its decision and reason) and `data/derived/az_adu_permits_by_city_year.csv` (counts, split into detached, attached, conversion and unspecified ADUs, with the number of permits excluded for each reason). The rules exclude permits that were never issued, commercial and park-model permits, ancillary permits (water, paving, electrical and similar), demolitions, new houses that include a casita, and work on existing ADUs; then each ADU project at the same property is counted once. Permit descriptions are free text and occasionally contain names, so the decisions file stays local; only counts should be published. A spot check of 40 counted permits found about 90% to be genuine new ADUs.

## Sample data

Keep only small, shareable samples in `data/sample/` so tests and demos can run without the full datasets. Confirm that any sample you commit is permitted by that dataset's license and contains no sensitive or restricted records.

## Provenance

Full source, version, license, and cleaning details for every dataset go in [docs/DATA_PROVENANCE.md](../docs/DATA_PROVENANCE.md).
