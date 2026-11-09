# Data

Do **not** commit raw or large data to this repository. The root `.gitignore` already ignores everything in `data/` except this README and the `sample/` folder.

## How to obtain the data

Run from the repo root. No accounts or API keys are needed:

```bash
scripts/get_data.sh            # downloads anything missing into data/raw/
FORCE=1 scripts/get_data.sh    # re-downloads everything
```

| Folder | Dataset | How |
|---|---|---|
| `data/raw/census_bps/` | Census Building Permits Survey, annual place files, West (`we`, AZ/CA/OR) and Midwest (`mw`, MN) regions, 2010-2025 | Automatic, no key |
| `data/raw/census_acs/` | ACS 5-year (2024) summary files: population, median home value, rent, income, tenure, units in structure; places in AZ/CA/MN/OR and counties in AZ. Joined into `acs5_2024_places_az_ca_mn_or_counties_az.csv` (estimate `_E` and margin of error `_M` columns); filtered source tables in `2024/` | Automatic, no key |
| `data/raw/ca_hcd_apr/` | California HCD Housing Element Annual Progress Report tables (A, A2, C-L), 2018-2025, with data dictionaries | Manual: download each table's CSV from https://www.hcd.ca.gov/apr (California Open Data) |

Year ranges can be changed with `BPS_START`, `BPS_END` and `ACS_YEAR`. Each automatic download is
recorded in `data/raw/download_log.tsv` (UTC time, URL, SHA-256) for the provenance doc.

## Sample data

Keep only small, shareable samples in `data/sample/` so tests and demos can run without the full datasets. Confirm that any sample you commit is permitted by that dataset's license and contains no sensitive or restricted records.

## Provenance

Full source, version, license, and cleaning details for every dataset go in [docs/DATA_PROVENANCE.md](../docs/DATA_PROVENANCE.md).
