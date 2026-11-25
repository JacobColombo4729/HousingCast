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
| `data/raw/census_bps/` | Census Building Permits Survey, annual place files, 2010-2025, for the West (`we`) and Midwest (`mw`) regions: Arizona and New Mexico, and the reform precedents in California, Oregon, Washington and Minnesota | Automatic |
| `data/raw/census_bps_county/` | Census Building Permits Survey, annual county files for every state, 2000-2025. They include unincorporated land, so the baseline uses them (D-116) | Automatic |
| `data/raw/census_acs/` | ACS 5-year (2020-2024) summary files: population (B01003), median household income (B19013), median family income (B19113), tenure (B25003), units in structure (B25024), median rent (B25064), median home value (B25077). Kept: places in AZ, CA, MN, OR and NM; counties in AZ and NM. Joined into `acs5_2024_selected.csv` with estimate (`_E`) and margin of error (`_M`) columns | Automatic |
| `data/raw/census_gazetteer/` | Census [Gazetteer](https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html) place files (2024) for Arizona and New Mexico: each place's GEOID, name, land area and internal point. Used to place cities on maps | Automatic |
| `data/raw/league_city_town/` | League of Arizona Cities and Towns, [Arizona City & Town Data](https://www.azleague.org/199/Arizona-City-Town-Data): one row per Arizona city and town with population, county and services | Automatic |
| `data/raw/az_city_permits/` | Building permits that mention ADUs, casitas or guest houses, from the open data portals of **Mesa** (2003 onward) and **Tempe** (2019 onward). Addresses, parcels, coordinates, applicant and contractor details are dropped at download; each property is replaced by an anonymous `site_key`. Mesa and Tempe tune the model; they cannot test it (D-111) | Automatic |
| `data/raw/census_soc/` | Survey of Construction public-use microdata: new single-family homes' prices, sizes and construction costs | Automatic |
| `data/raw/fhfa_land/` | FHFA residential land prices by county, ZIP code and tract | Automatic |
| `data/raw/freddie_pmms/` | Freddie Mac Primary Mortgage Market Survey (weekly mortgage rates) | Automatic |
| `data/raw/ca_hcd_apr/` | California Annual Progress Reports, Table A2 (housing units permitted by jurisdiction, year and kind, 2018 onward), selected columns | Automatic |
| `data/raw/seattle_permits/` | Seattle permits that create or demolish housing units, since 1990, selected columns | Automatic |

Sources, licences and checksums for each are in `config/datasets.yaml` and `docs/DATA_PROVENANCE.md`.

### Settings

Environment variables change what is downloaded:

| Setting | Default | Meaning |
|---|---|---|
| `DATA_DIR` | `data/raw` | Where files go |
| `BPS_START`, `BPS_END` | `2010`, `2025` | Permit years (place files) |
| `BPS_REGIONS` | `West Midwest` | Census regions for place files; add `South` or `Northeast` for other states |
| `BPS_COUNTY_START` | `2000` | First year of county files |
| `ACS_YEAR` | `2024` | ACS 5-year end year (table-based releases only; see notes) |
| `ACS_TABLES` | the seven tables above | ACS detailed tables |
| `ACS_PLACE_STATES` | `AZ CA MN OR NM` | States whose places are kept |
| `ACS_COUNTY_STATES` | `AZ NM` | States whose counties are kept |
| `SOC_YEAR` | `2025` | Survey of Construction microdata year |
| `GAZ_YEAR` | `2024` | Gazetteer year |
| `GAZ_STATES` | `04 35` | State FIPS codes for Gazetteer place files |
| `LEAGUE_URL` | the League's XLSX link | Source of the city and town data |

The ACS filters in use are recorded in `census_acs/<year>/filters.txt`. If they change, the ACS files are filtered again, so they never go stale.

### Provenance and checksums

Each automatic download is appended to `data/raw/download_log.tsv` with its UTC time, file path, source URL and SHA-256. The log is append-only: when a file is downloaded or filtered again, a new line is added and older lines remain as history, so **the newest entry for a file is the one that describes it.** For ACS files, the checksum is of the filtered file that is kept, not the national source file. Joined ACS CSVs are derived from the logged tables and have no entries of their own.

### Notes for users of these files

- **BPS place files** have three header lines (two header rows and a blank row). `Number of Months Rep` is `0` when Census imputed the whole year; keep it as an imputation flag. Columns ending `rep` are reported-only counts.
- **BPS counts by building type do not identify ADUs or most middle housing.** Use total units across states; ADU counts come from city and state sources.
- **Joining BPS to ACS:** places join on `1600000US` + state FIPS + place FIPS; counties on `0500000US` + state and county FIPS.
- **ACS vintages:** The 2015-2019 vintage exists only as a Census "prototype" with a CSV geography file, and 2012-2016 only in the older sequence-based format; neither is supported by the script yet. The Census Data API is not used because it now requires a key.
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
