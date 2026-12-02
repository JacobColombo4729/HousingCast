#!/usr/bin/env bash
# Download every public dataset HousingCast uses. No accounts or API keys.
#
# Background: HousingCast forecasts new homes from public data: the Census Bureau's
# Building Permits Survey (BPS: how many new homes each city and county permits each
# year), the American Community Survey (ACS: population, income, rents and housing
# by place), Census Gazetteer coordinates, the League of Arizona Cities and Towns'
# city data, building permits for accessory dwelling units (ADUs: small second
# homes on a lot) from Mesa and Tempe, and the inputs the cost engine needs (D-114):
# new-home prices and sizes (Survey of Construction), land prices (FHFA), mortgage
# rates (Freddie Mac), and outcomes after past reforms (California's housing
# reports, Seattle's permits). The data are not committed to git (the
# challenge forbids bulk data in the repository), so this script fetches them all,
# keeps only the states we use, and logs where each file came from. Why it matters:
# anyone can rebuild our data from the original sources with one command.
#
#   scripts/get_data.sh            # download anything missing into data/raw/
#   FORCE=1 scripts/get_data.sh    # re-download everything
#
# Settings (environment variables):
#   DATA_DIR           where files go                    (default: data/raw)
#   FORCE              1 = re-download existing files    (default: 0)
#   BPS_START/BPS_END  Building Permits Survey years     (default: 2010/2025)
#   BPS_REGIONS        BPS regional place files          (default: every region, so any state works)
#                      (county files cover every state and are always downloaded)
#   BPS_COUNTY_START   first year of county files        (default: 2000; the baseline is tested
#                      on a full boom, bust and recovery, D-116)
#   ACS_YEAR           ACS 5-year end year               (default: 2024)
#   ACS_TABLES         ACS detailed tables               (default: see below)
#   ACS_PLACE_STATES   states whose places are kept      (default: every state and DC)
#   ACS_COUNTY_STATES  states whose counties are kept    (default: every state and DC)
#   SOC_YEARS          Survey of Construction microdata years (default: "2023 2024 2025")
#   GAZ_YEAR           Census Gazetteer year for place coordinates (default: 2024)
#   GAZ_STATES         state FIPS codes for Gazetteer place files (default: every state and DC)
#   LEAGUE_URL         League of Arizona Cities and Towns city and town data
#                      (default: the League's "Arizona City & Town Data" XLSX)
#   US_ATLAS_VERSION   us-atlas map boundaries version     (default: 3.0.1)
#
# The ACS filters in use are recorded in census_acs/<year>/filters.txt. If they
# change, the ACS files are filtered again so they never go stale.
#
# Every download is appended to $DATA_DIR/download_log.tsv with its UTC time,
# file path, source URL and SHA-256 (for docs/DATA_PROVENANCE.md). For ACS
# files, the checksum is of the filtered file that is kept, not the national
# source file.
#
# Requires: bash, curl, python3 (standard library only), and shasum or sha256sum.
set -euo pipefail

# --- Settings ---
# Every default can be overridden from the environment (see the list above).
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DATA_DIR="${DATA_DIR:-$ROOT/data/raw}"
case "$DATA_DIR" in /*) ;; *) DATA_DIR="$ROOT/$DATA_DIR" ;; esac
FORCE="${FORCE:-0}"
BPS_START="${BPS_START:-2010}"
BPS_END="${BPS_END:-2025}"
BPS_REGIONS="${BPS_REGIONS:-Northeast Midwest South West}"
ACS_YEAR="${ACS_YEAR:-2024}"
# b19113 is median family income, the measure HUD's area median income starts from (D-115).
ACS_TABLES="${ACS_TABLES:-b01003 b19013 b19113 b25003 b25004 b25024 b25031 b25036 b25064 b25058 b25077 b25103 b25107 b25111 b25127}"
# Every state and DC, so any state works out of the box (rough until its current housing laws are added).
ALL_STATES="AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY"
ALL_STATE_FIPS="01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56"
ACS_PLACE_STATES="${ACS_PLACE_STATES:-$ALL_STATES}"
ACS_COUNTY_STATES="${ACS_COUNTY_STATES:-$ALL_STATES}"
SOC_YEARS="${SOC_YEARS:-2023 2024 2025}"
HMDA_YEARS="${HMDA_YEARS:-2022 2023 2024 2025}"
HMDA_STATES="${HMDA_STATES:-$ALL_STATES}"
BPS_COUNTY_START="${BPS_COUNTY_START:-2000}"

GAZ_YEAR="${GAZ_YEAR:-2024}"
GAZ_STATES="${GAZ_STATES:-$ALL_STATE_FIPS}"
LEAGUE_URL="${LEAGUE_URL:-https://azleague.org/DocumentCenter/View/1599/CITY_AND_TOWN_DATA}"

BPS_BASE="https://www2.census.gov/econ/bps/Place"
ACS_BASE="https://www2.census.gov/programs-surveys/acs/summary_file/${ACS_YEAR}/table-based-SF"

# --- Check the tools and start the download log ---
# Stop early with a clear message if a required tool is missing, before anything is downloaded.
LOG="$DATA_DIR/download_log.tsv"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

command -v curl >/dev/null || { echo "error: curl is required" >&2; exit 1; }
command -v python3 >/dev/null || { echo "error: python3 is required" >&2; exit 1; }
# Print a file's SHA-256, using whichever checksum tool is installed.
# Arguments:
#   $1: the file.
# Outputs:
#   The SHA-256 in hex.
if command -v sha256sum >/dev/null; then sha() { sha256sum "$1" | cut -d' ' -f1; }
elif command -v shasum >/dev/null; then sha() { shasum -a 256 "$1" | cut -d' ' -f1; }
else echo "error: sha256sum or shasum is required" >&2; exit 1; fi

mkdir -p "$DATA_DIR"
[ -s "$LOG" ] || printf 'downloaded_utc\tfile\turl\tsha256\n' > "$LOG"

# --- Helpers ---
# Small steps every dataset below repeats: record, decide, download.

# Print a path as it is recorded in the log: relative to the repo root when inside it.
# Arguments:
#   $1: an absolute path.
relpath() { case "$1" in "$ROOT"/*) echo "${1#"$ROOT"/}" ;; *) echo "$1" ;; esac; }

# Append a downloaded file's UTC time, path, source address and SHA-256 to the download log.
# Arguments:
#   $1: the saved file.
#   $2: the address it came from.
log() {
  printf '%s\t%s\t%s\t%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$(relpath "$1")" "$2" "$(sha "$1")" >> "$LOG"
}

# Decide whether a file should be downloaded (again).
# Arguments:
#   $1: the file.
# Returns:
#   0 (true) if FORCE=1 or the file is missing or empty; 1 otherwise.
need() {
  [ "$FORCE" = "1" ] || [ ! -s "$1" ]
}

# Download a file with up to 3 retries, saving to a .part file and renaming it only once
# complete, so an interrupted download never looks finished.
# Arguments:
#   $1: the address.
#   $2: where to save it.
fetch() {
  curl -fsSL --retry 3 --retry-delay 2 -o "$2.part" "$1"
  mv "$2.part" "$2"
}

# --- 1. Census Building Permits Survey: annual place files ---
# How many new homes each city and town permitted each year: the history the forecasts
# start from. One file per region and year.
echo "== Census Building Permits Survey, ${BPS_START}-${BPS_END} (${BPS_REGIONS})"
mkdir -p "$DATA_DIR/census_bps"
for year in $(seq "$BPS_START" "$BPS_END"); do
  for region in $BPS_REGIONS; do
    case "$region" in
      West) prefix=we ;; Midwest) prefix=mw ;; South) prefix=so ;; Northeast) prefix=ne ;;
      *) echo "error: unknown BPS region '$region'" >&2; exit 1 ;;
    esac
    dest="$DATA_DIR/census_bps/${prefix}${year}a.txt"
    url="$BPS_BASE/${region}%20Region/${prefix}${year}a.txt"
    if need "$dest"; then
      echo "  $(relpath "$dest")"
      fetch "$url" "$dest"
      log "$dest" "$url"
    fi
  done
done

# --- 2. American Community Survey 5-year summary files ---
# The national files are large (the geography file alone is ~90 MB), so each is
# streamed through a filter and only the selected geographies are kept: places and
# counties in the chosen states, and every state and the nation as a whole (a few dozen
# rows), so a state's figures can be compared with its region's (notebook 5).
echo "== ACS 5-year ${ACS_YEAR}: places in ${ACS_PLACE_STATES}; counties in ${ACS_COUNTY_STATES}; every state; the nation"
ACS_DIR="$DATA_DIR/census_acs/$ACS_YEAR"
mkdir -p "$ACS_DIR"
changed=0

# Re-filter everything if the geography filters differ from the last run.
# A download with no filters.txt counts as having used places in AZ CA MN OR,
# counties in AZ (older runs also kept towns in CT, ME, NH and VT).
filters="places=${ACS_PLACE_STATES}|counties=${ACS_COUNTY_STATES}|states=all|nation"
stale=0
if [ -s "$ACS_DIR/geos.txt" ] && [ "$(cat "$ACS_DIR/filters.txt" 2>/dev/null || echo "places=AZ CA MN OR|counties=AZ|county_subdivisions=")" != "$filters" ]; then
  echo "  geography filters changed; filtering ACS files again"
  stale=1
fi

# The geography list, filtered to the chosen places and counties.
geos="$ACS_DIR/geos.txt"
geos_url="$ACS_BASE/documentation/Geos${ACS_YEAR}5YR.txt"
if [ "$stale" = "1" ] || need "$geos"; then
  echo "  $(relpath "$geos")"
  fetch "$geos_url" "$TMP/geos_full.txt"
  python3 -I - "$TMP/geos_full.txt" "$geos.part" "$ACS_PLACE_STATES" "$ACS_COUNTY_STATES" <<'PY'
import sys
src, dest = sys.argv[1], sys.argv[2]
places, counties = (set(a.split()) for a in sys.argv[3:5])
with open(src, encoding="utf-8") as f, open(dest, "w", encoding="utf-8", newline="\n") as out:
    ix = {k: i for i, k in enumerate(f.readline().rstrip("\n").split("|"))}
    out.write("GEO_ID|STUSAB|SUMLEVEL|NAME\n")
    n = 0
    for line in f:
        r = line.rstrip("\n").split("|")
        if r[ix["COMPONENT"]] != "00":
            continue
        lvl, st = r[ix["SUMLEVEL"]], r[ix["STUSAB"]]
        if (lvl == "160" and st in places) or (lvl == "050" and st in counties) or lvl in ("040", "010"):
            out.write("|".join([r[ix["GEO_ID"]], st, lvl, r[ix["NAME"]]]) + "\n")
            n += 1
if n == 0:
    sys.exit("error: no geographies matched the state filters")
print(f"    kept {n} geographies")
PY
  mv "$geos.part" "$geos"
  printf '%s\n' "$filters" > "$ACS_DIR/filters.txt"
  log "$geos" "$geos_url"
  changed=1
fi

# Each ACS table, streamed and filtered to the geographies kept above.
for table in $ACS_TABLES; do
  dest="$ACS_DIR/${table}.dat"
  url="$ACS_BASE/data/5YRData/acsdt5y${ACS_YEAR}-${table}.dat"
  if [ "$changed" = "1" ] || need "$dest"; then
    echo "  $(relpath "$dest")"
    curl -fsSL --retry 3 --retry-delay 2 "$url" | python3 -I -c '
import sys
keep = {l.split("|", 1)[0] for l in open(sys.argv[1], encoding="utf-8")}
inp = sys.stdin.buffer
out = open(sys.argv[2], "wb")
out.write(inp.readline())  # header row
n = 0
for line in inp:
    if line.split(b"|", 1)[0].decode() in keep:
        out.write(line); n += 1
out.close()
if n == 0:
    sys.exit("error: no rows matched in " + sys.argv[2])
' "$geos" "$dest.part"
    mv "$dest.part" "$dest"
    log "$dest" "$url"
    changed=1
  fi
done

# Joined table: one row per geography, estimate (_E) and margin of error (_M)
# columns from every table. Derived from the files above, so not logged. Its name stays
# the same whichever states are kept (they are recorded in filters.txt), so the code
# that reads it never needs a state list in a file name.
joined="$DATA_DIR/census_acs/acs5_${ACS_YEAR}_selected.csv"
# Also rebuilt when a table is newer than it (a run stopped part-way leaves the join stale).
if [ "$changed" = "1" ] || need "$joined" || [ -n "$(find "$ACS_DIR" -name '*.dat' -newer "$joined" 2>/dev/null)" ]; then
  echo "  $(relpath "$joined")"
  # shellcheck disable=SC2086
  python3 -I - "$geos" "$joined.part" $(for t in $ACS_TABLES; do echo "$ACS_DIR/$t.dat"; done) <<'PY'
import csv, sys
geos, dest, tables = sys.argv[1], sys.argv[2], sys.argv[3:]
rows = [l.rstrip("\n").split("|") for l in open(geos, encoding="utf-8")]
header, order = rows[0], [r[0] for r in rows[1:]]
data = {r[0]: list(r) for r in rows[1:]}
for path in tables:
    lines = [l.rstrip("\n").split("|") for l in open(path, encoding="utf-8")]
    cols = lines[0][1:]
    header += cols
    vals = {r[0]: r[1:] for r in lines[1:]}
    for g in order:
        data[g] += vals.get(g, [""] * len(cols))
with open(dest, "w", encoding="utf-8", newline="") as f:
    w = csv.writer(f)
    w.writerow(header)
    w.writerows(data[g] for g in order)
PY
  mv "$joined.part" "$joined"
fi

# --- 3. Census Gazetteer place files (coordinates) ---
# One row per place: GEOID (state + place FIPS, matching the permit and ACS
# files), name, land area and an internal point (latitude, longitude).
echo "== Census Gazetteer places ${GAZ_YEAR} (states ${GAZ_STATES})"
mkdir -p "$DATA_DIR/census_gazetteer"
for st in $GAZ_STATES; do
  dest="$DATA_DIR/census_gazetteer/${GAZ_YEAR}_gaz_place_${st}.txt"
  url="https://www2.census.gov/geo/docs/maps-data/data/gazetteer/${GAZ_YEAR}_Gazetteer/${GAZ_YEAR}_gaz_place_${st}.txt"
  if need "$dest"; then
    echo "  $(relpath "$dest")"
    fetch "$url" "$dest"
    log "$dest" "$url"
  fi
done

# --- 3b. League of Arizona Cities and Towns: city and town data ---
# One row per Arizona city and town: 2024 Census population estimate, county,
# legislative district, incorporation date, services (including wastewater) and
# finances. Source page: https://www.azleague.org/199/Arizona-City-Town-Data
# The League updates the file without notice, so a later download may differ;
# the log records which version was used. No license is stated: keep it out of
# git and use derived values only until reuse terms are confirmed.
echo "== League of Arizona Cities and Towns: city and town data"
mkdir -p "$DATA_DIR/league_city_town"
league="$DATA_DIR/league_city_town/city_and_town_data.xlsx"
if need "$league"; then
  echo "  $(relpath "$league")"
  fetch "$LEAGUE_URL" "$league"
  log "$league" "$LEAGUE_URL"
fi

# --- 4. Arizona city ADU permits (Mesa, Tempe open data) ---
# Candidate permits mentioning ADUs, casitas or guest houses, from each city's
# keyless open data API. Addresses, parcels, coordinates, applicant and
# contractor details are dropped at download (see the script). The cities
# update these daily, so FORCE=1 refreshes them; the log records each version.
# Clean ADU counts: PYTHONPATH=src python3 -m housing_model.ingest.adu_permits \
#   data/raw/az_city_permits data/derived
echo "== Arizona city ADU permits (Mesa, Tempe)"
AZP="$DATA_DIR/az_city_permits"
if need "$AZP/mesa_adu_candidates.csv" || need "$AZP/tempe_adu_candidates.csv"; then
  python3 -I "$ROOT/scripts/fetch_az_adu_permits.py" "$AZP"
  log "$AZP/mesa_adu_candidates.csv" "https://data.mesaaz.gov/resource/m2kk-w2hz.json"
  log "$AZP/tempe_adu_candidates.csv" "https://services.arcgis.com/lQySeXwbBg53XWDi/arcgis/rest/services/building_permits/FeatureServer/0"
fi

# --- 5. Census Building Permits Survey: annual county files, every state ---
# The same counts as the place files, by county, for the whole country, including
# unincorporated land the place files miss. The baseline for any state (D-111).
echo "== Census Building Permits Survey, counties, ${BPS_COUNTY_START}-${BPS_END}"
mkdir -p "$DATA_DIR/census_bps_county"
for year in $(seq "$BPS_COUNTY_START" "$BPS_END"); do
  dest="$DATA_DIR/census_bps_county/co${year}a.txt"
  url="https://www2.census.gov/econ/bps/County/co${year}a.txt"
  if need "$dest"; then
    echo "  $(relpath "$dest")"
    fetch "$url" "$dest"
    log "$dest" "$url"
  fi
done

# --- 6. Cost engine inputs: new homes, land prices, mortgage rates ---
# The Survey of Construction's sampled new single-family homes (sale price, size, region),
# FHFA's land prices by county and tract, and Freddie Mac's weekly mortgage rates. Each
# is one file, except the survey: one per year, since more years mean more small houses
# to measure (notebook 7). Freddie Mac asks for attribution and forbids altering its file.
echo "== Survey of Construction ${SOC_YEARS}; FHFA land prices; Freddie Mac mortgage rates"
soc_pairs=""
for year in $SOC_YEARS; do
  soc_pairs="$soc_pairs census_soc/soc${year: -2}.xlsx|https://www.census.gov/construction/chars/xls/soc${year: -2}.xlsx"
done
for pair in $soc_pairs \
  "census_soc/socmicro_variables.xls|https://www.census.gov/construction/chars/xls/socmicro_variables.xls" \
  "fhfa_land/land-prices_2024_20_june.xlsx|https://www.fhfa.gov/document/land-prices_2024_20_june.xlsx" \
  "freddie_pmms/historicalweeklydata.xlsx|https://www.freddiemac.com/pmms/docs/historicalweeklydata.xlsx"; do
  dest="$DATA_DIR/${pair%%|*}"
  url="${pair#*|}"
  if need "$dest"; then
    echo "  $(relpath "$dest")"
    mkdir -p "$(dirname "$dest")"
    fetch "$url" "$dest"
    log "$dest" "$url"
  fi
done

# --- 7. Outcomes after past reforms: California housing reports, Seattle permits ---
# California's Table A2 lists every housing project each city reports, by home type
# (single-family, ADU, 2 to 4, 5+), with units at approval, permit and completion. The
# file is about 300 MB, so it is streamed and only the columns the model uses are kept;
# street addresses, project names, coordinates and notes are dropped, and the parcel
# number becomes a one-way key (site_key) that can still link a project across years.
# Seattle's permits list homes added and removed per permit since 1990 (public domain);
# addresses are dropped the same way.
echo "== Outcomes after reforms: California HCD Table A2; Seattle permits"
mkdir -p "$DATA_DIR/ca_hcd_apr" "$DATA_DIR/seattle_permits"
apr="$DATA_DIR/ca_hcd_apr/table_a2_selected.csv"
apr_url="https://data.ca.gov/dataset/81b0841f-2802-403e-b48e-2ef4b751f77c/resource/fe505d9b-8c36-42ba-ba30-08bc4f34e022/download/tablea2.csv"
sea="$DATA_DIR/seattle_permits/permits_selected.csv"
sea_url="https://data-seattlecitygis.opendata.arcgis.com/api/download/v1/items/b15bb712fa0a4f4c9862a78e6d7da513/csv?layers=0"
# Stream a CSV from standard input, keep the named columns and turn an identifying column
# into a one-way key. Arguments: the output file, the identifying columns (comma-separated,
# joined to make the key), then the columns to keep.
select_csv() {
  python3 -I -c '
import csv, hashlib, io, sys
dest, key_cols, keep = sys.argv[1], sys.argv[2].split(","), sys.argv[3:]
rows = csv.DictReader(io.TextIOWrapper(sys.stdin.buffer, encoding="utf-8-sig", errors="replace"))
if rows.fieldnames is None or not set(keep) <= set(rows.fieldnames):
    sys.exit("error: expected columns missing; the source may have changed (or is still being generated)")
with open(dest, "w", newline="", encoding="utf-8") as out:
    w = csv.writer(out)
    w.writerow(["site_key"] + keep)
    n = 0
    for r in rows:
        ident = "|".join(r.get(c, "") for c in key_cols)
        # No identifier (for example a blank parcel number): no key, so unrelated rows never match.
        key = hashlib.sha256(ident.encode()).hexdigest()[:16] if r.get(key_cols[-1], "").strip() else ""
        w.writerow([key] + [r[c] for c in keep])
        n += 1
print(f"    kept {n} rows")
' "$@"
}
if need "$apr"; then
  echo "  $(relpath "$apr")"
  curl -fsSL --retry 3 --retry-delay 2 "$apr_url" | select_csv "$apr.part" JURIS_NAME,APN \
    JURIS_NAME CNTY_NAME YEAR UNIT_CAT TENURE ENT_APPROVE_DT1 NO_ENTITLEMENTS \
    BP_VLOW_INCOME_DR BP_VLOW_INCOME_NDR BP_LOW_INCOME_DR BP_LOW_INCOME_NDR BP_MOD_INCOME_DR BP_MOD_INCOME_NDR \
    BP_ABOVE_MOD_INCOME BP_ISSUE_DT1 NO_BUILDING_PERMITS CO_ISSUE_DT1 NO_OTHER_FORMS_OF_READINESS INFILL_UNITS \
    DEM_DES_UNITS
  mv "$apr.part" "$apr"
  log "$apr" "$apr_url"
fi
if need "$sea"; then
  echo "  $(relpath "$sea")"
  # Seattle's site builds the export on request; if it is not ready, run this script again later.
  curl -fsSL --retry 3 --retry-delay 2 "$sea_url" | select_csv "$sea.part" "Project Address" \
    "Permit Number" "Permit Stage" "Type of Permit" "New Units Permitted" "Demolished Units Permitted" \
    "Net Units Permitted" "Type of Dwelling Unit per Code" "Issued Date" "Year Issued" "Final Date" "Year Finaled"
  mv "$sea.part" "$sea"
  log "$sea" "$sea_url"
fi

# --- 8. Map boundaries: us-atlas (Census cartographic boundary files as TopoJSON) ---
# State and county outlines for the dashboard maps. us-atlas repackages the Census Bureau's
# 1:10,000,000 cartographic boundary files (public domain) as TopoJSON (ISC licence); the version
# is pinned so the maps never change under us. design/build_dashboard_data.py reads them.
US_ATLAS_VERSION="${US_ATLAS_VERSION:-3.0.1}"
echo "== Map boundaries: us-atlas ${US_ATLAS_VERSION}"
mkdir -p "$DATA_DIR/us_atlas"
for f in states-10m.json counties-10m.json; do
  dest="$DATA_DIR/us_atlas/$f"
  url="https://cdn.jsdelivr.net/npm/us-atlas@${US_ATLAS_VERSION}/$f"
  if need "$dest"; then
    echo "  $(relpath "$dest")"
    fetch "$url" "$dest"
    log "$dest" "$url"
  fi
done

# --- 9. Arizona layer: Maricopa County Assessor's Residential Master ---
# For every residential parcel in Maricopa County: year built, living area, use code and the
# last recorded sale's price and date (Assessor's open data portal, CSV collection published by
# MaricopaAssessorGIS; provided "as is"). Used to check new-home values against actual sales
# (notebook 5). The file also lists owners' names and addresses: they are never written to
# disk. Only parcels built in 2000 or later are kept, and the parcel number becomes a one-way
# key, as for California and Seattle above.
echo "== Maricopa County Assessor: Residential Master (Arizona layer)"
mkdir -p "$DATA_DIR/maricopa_assessor"
mcao="$DATA_DIR/maricopa_assessor/residential_selected.csv"
mcao_url="https://www.arcgis.com/sharing/rest/content/items/e22983d41d91490d90965544b718a120/data"
if need "$mcao"; then
  echo "  $(relpath "$mcao")"
  fetch "$mcao_url" "$TMP/mcao.zip"
  python3 -I - "$TMP/mcao.zip" "$mcao.part" <<'PY'
import csv, hashlib, io, sys, zipfile
src, dest = sys.argv[1], sys.argv[2]
keep = ["ConstructionYear", "TotalLivingSqFt", "PUC", "Class", "ProportionComplete", "StoryCount", "SalePrice", "SaleDate"]
with zipfile.ZipFile(src) as z:
    name = next(n for n in z.namelist() if n.endswith("Residential_Master.txt"))
    rows = csv.DictReader(io.TextIOWrapper(z.open(name), encoding="latin-1"), delimiter="|")
    if rows.fieldnames is None or not set(keep + ["ParcelNumber"]) <= set(rows.fieldnames):
        sys.exit("error: expected columns missing; the Assessor's file may have changed")
    n = 0
    with open(dest, "w", newline="", encoding="utf-8") as out:
        w = csv.writer(out)
        w.writerow(["site_key"] + keep)
        for r in rows:
            year = (r.get("ConstructionYear") or "")[:4]
            if not year.isdigit() or int(year) < 2000:
                continue
            key = hashlib.sha256(r["ParcelNumber"].encode()).hexdigest()[:16] if r["ParcelNumber"].strip() else ""
            w.writerow([key] + [r[c] for c in keep])
            n += 1
print(f"    kept {n} parcels built 2000 or later")
PY
  mv "$mcao.part" "$mcao"
  log "$mcao" "$mcao_url"
fi

# --- 10. Rental Housing Finance Survey 2024 (Census and HUD) public-use file ---
# One row per sampled rental property, national: rent collected, operating costs, the owner's
# estimate of market value, property taxes (in brackets) and size. Used for the cap rate and
# operating cost dials (notebook 9, D-125). No names or addresses; public file.
echo "== Rental Housing Finance Survey 2024 public-use file"
mkdir -p "$DATA_DIR/rhfs"
rhfs="$DATA_DIR/rhfs/rhfspuf2024.csv"
rhfs_url="https://www2.census.gov/programs-surveys/rhfs/data/public-use-files/2024/rhfspuf2024.csv"
if need "$rhfs"; then
  echo "  $(relpath "$rhfs")"
  fetch "$rhfs_url" "$rhfs"
  log "$rhfs" "$rhfs_url"
fi

# --- 11. Home Mortgage Disclosure Act (HMDA) loan records, 2-24 home buildings ---
# Mortgages lenders made (action taken 1) on buildings of 2, 3, 4 and 5-24 homes, from the
# FFIEC/CFPB Data Browser. Kept: the year, county, number of homes, occupancy (investor or
# not), loan purpose, construction method, loan amount and the property value the lender
# relied on. Applicants' demographic fields are dropped at download. Used for the value per
# home of small rental buildings, a measured check on the cap rate dial (notebook 11, D-125).
echo "== HMDA loan records, 2-24 home buildings, ${HMDA_YEARS} (${HMDA_STATES})"
mkdir -p "$DATA_DIR/hmda"
hmda_states="$(echo "$HMDA_STATES" | tr ' ' ',')"
for year in $HMDA_YEARS; do
  dest="$DATA_DIR/hmda/hmda_${year}_2to24_homes.csv"
  url="https://ffiec.cfpb.gov/v2/data-browser-api/view/csv?years=${year}&states=${hmda_states}&total_units=2,3,4,5-24&actions_taken=1"
  if need "$dest"; then
    echo "  $(relpath "$dest")"
    curl -fsSL --retry 3 --retry-delay 2 "$url" | python3 -I -c '
import csv, sys
keep = ["activity_year", "state_code", "county_code", "total_units", "occupancy_type", "loan_purpose",
        "business_or_commercial_purpose", "construction_method", "loan_amount", "property_value"]
reader = csv.DictReader(sys.stdin)
with open(sys.argv[1], "w", newline="") as out:
    writer = csv.DictWriter(out, fieldnames=keep)
    writer.writeheader()
    n = 0
    for row in reader:
        writer.writerow({k: row[k] for k in keep}); n += 1
if n == 0:
    sys.exit("error: no HMDA rows for " + sys.argv[1])
' "$dest.part"
    mv "$dest.part" "$dest"
    log "$dest" "$url"
  fi
done

# --- 12. Arizona cost layer (queue E8): sales, rents, wages, published cost shares ---
# Inputs for a more detailed Arizona layer on top of the national cost engine. Personal fields are
# never written to disk: buyers' and sellers' names and addresses and deed numbers are dropped, and
# parcel numbers become the same one-way key as section 9, so sales join the Residential Master.
# No city permit records are downloaded here (the Arizona blind test, D-111).
UA="Mozilla/5.0 (HousingCast data script)"
AZ_COUNTY_FIPS="04001 04003 04005 04007 04009 04011 04012 04013 04015 04017 04019 04021 04023 04025 04027"
QCEW_YEARS="${QCEW_YEARS:-2024 2025}"
PIMA_SALE_YEARS="${PIMA_SALE_YEARS:-2023 2024 2025 2026}"
mkdir -p "$DATA_DIR/az_cost_layer"/{maricopa_sales,pima_sales,hud_safmr,zillow_zori,qcew,icc_bvd,nahb_cost}

# 12a. Maricopa County Assessor: sales affidavits (every recorded sale; free on the Data Downloads page).
echo "== Maricopa County Assessor: sales affidavits"
mcs="$DATA_DIR/az_cost_layer/maricopa_sales/maricopa_sales.csv"
mcs_url="https://www.arcgis.com/sharing/rest/content/items/f3484c72a938497286adc4e5de7e9963/data"
if need "$mcs"; then
  echo "  $(relpath "$mcs")"
  curl -fsSL --retry 3 --retry-delay 2 -A "$UA" -o "$TMP/mcs.zip" "$mcs_url"
  python3 -I - "$TMP/mcs.zip" "$mcs.part" <<'PY'
import csv, hashlib, io, sys, zipfile
src, dest = sys.argv[1], sys.argv[2]
keep = ["SALEDATE_MMYYYY", "SALEPRICE", "DEEDTYPE", "PROPERTYTYPECODE", "PROPERTYTYPEDESCRIPTION", "SITUSCITY",
        "SITUSZIP", "FINANCETYPECODE", "PARTIALINTERESTINDICATOR", "MULTIPARCELINDICATOR", "NUMBEROFPARCELS",
        "BUY_SELLRELATIONSHIPINDICATOR", "OWNEROCCUPANCYINDICATOR", "ASSESSORCODE", "ASSESSORCODEDESCRIPTION",
        "PERSONALPROPERTYINDICATOR"]
outer = zipfile.ZipFile(src)
inner = zipfile.ZipFile(io.BytesIO(outer.read(next(n for n in outer.namelist() if n.endswith(".zip")))))
rows = csv.DictReader(io.TextIOWrapper(inner.open("Data/Sales_Affidavits.txt"), encoding="latin-1"), delimiter="|")
if rows.fieldnames is None or not set(keep + ["PARCELNUMBER"]) <= set(rows.fieldnames):
    sys.exit("error: expected columns missing; the Assessor's file may have changed")
n = 0
with open(dest, "w", newline="", encoding="utf-8") as out:
    w = csv.writer(out)
    w.writerow(["site_key"] + keep)
    for r in rows:
        p = (r["PARCELNUMBER"] or "").strip()
        key = hashlib.sha256(p.encode()).hexdigest()[:16] if p else ""
        w.writerow([key] + [(r[c] or "").strip() for c in keep])
        n += 1
print(f"    kept {n} sales; names, addresses and deed numbers dropped")
PY
  mv "$mcs.part" "$mcs"
  log "$mcs" "$mcs_url"
fi

# 12b. Pima County Assessor: affidavits of sales by tax year, and its residential sales summaries.
echo "== Pima County Assessor: affidavits of sales and economic-district summaries"
for year in $PIMA_SALE_YEARS; do
  dest="$DATA_DIR/az_cost_layer/pima_sales/pima_sales_${year}.csv"
  url="https://www.asr.pima.gov/Downloads/Data/sales/${year}//SALE${year}.ZIP"
  if need "$dest"; then
    echo "  $(relpath "$dest")"
    curl -fsSL --retry 3 --retry-delay 2 -A "$UA" -o "$TMP/pima_sale.zip" "$url"
    python3 -I - "$TMP/pima_sale.zip" "$dest.part" <<'PY'
import csv, hashlib, io, sys, zipfile
src, dest = sys.argv[1], sys.argv[2]
z = zipfile.ZipFile(src)
name = next(n for n in z.namelist() if n.lower().endswith(".csv"))  # the zip also holds disclaim.txt
rows = csv.DictReader(io.TextIOWrapper(z.open(name), encoding="latin-1"))
if rows.fieldnames is None or "Parcel" not in rows.fieldnames or "SalePrice" not in rows.fieldnames:
    sys.exit("error: expected columns missing; the Assessor's file may have changed")
keep = [c for c in rows.fieldnames if c not in ("Parcel", "SequenceNum")]
n = 0
with open(dest, "w", newline="", encoding="utf-8") as out:
    w = csv.writer(out)
    w.writerow(["site_key"] + keep)
    for r in rows:
        p = (r["Parcel"] or "").strip()
        w.writerow([hashlib.sha256(p.encode()).hexdigest()[:16] if p else ""] + [(r[c] or "").strip() for c in keep])
        n += 1
print(f"    kept {n} sales; parcel numbers keyed one way")
PY
    mv "$dest.part" "$dest"
    log "$dest" "$url"
  fi
done
for name in 2022_SfrTwnMedSaleValue 2023_Residential_EcoDist_Stats 2024_Residential_EcoDist_Stats \
            2025_Residential_EcoDist_Stats 2026_Residential_EcoDist_Stats 2027_Residential_EcoDist_Stats; do
  dest="$DATA_DIR/az_cost_layer/pima_sales/pima_${name}.pdf"
  url="https://www.asr.pima.gov/Downloads/PropData/${name}.pdf"
  if need "$dest"; then
    echo "  $(relpath "$dest")"
    curl -fsSL --retry 3 --retry-delay 2 -A "$UA" -o "$dest.part" "$url" && mv "$dest.part" "$dest" && log "$dest" "$url"
  fi
done

# 12c. HUD Small Area Fair Market Rents, FY2026, by ZIP code area (HUD's open data portal).
echo "== HUD Small Area Fair Market Rents"
safmr="$DATA_DIR/az_cost_layer/hud_safmr/hud_safmr_fy2026.csv"
safmr_url="https://hudgis-hud.opendata.arcgis.com/api/download/v1/items/6458c67bad2a4cc7aa97514ef7ba8a0e/csv?layers=1"
if need "$safmr"; then
  echo "  $(relpath "$safmr")"
  curl -fsSL --retry 3 --retry-delay 2 -A "$UA" -o "$safmr.part" "$safmr_url"
  mv "$safmr.part" "$safmr"
  log "$safmr" "$safmr_url"
fi

# 12d. Zillow Observed Rent Index (ZORI), smoothed, all homes, by ZIP and county; configured states only.
echo "== Zillow Observed Rent Index"
for geo in Zip County; do
  dest="$DATA_DIR/az_cost_layer/zillow_zori/zillow_zori_$(echo "$geo" | tr "[:upper:]" "[:lower:]").csv"
  url="https://files.zillowstatic.com/research/public_csvs/zori/${geo}_zori_uc_sfrcondomfr_sm_month.csv"
  if need "$dest"; then
    echo "  $(relpath "$dest")"
    curl -fsSL --retry 3 --retry-delay 2 -A "$UA" "$url" | python3 -I -c '
import csv, sys
r = csv.reader(sys.stdin); header = next(r)
col = header.index("State")
with open(sys.argv[1], "w", newline="") as out:
    w = csv.writer(out); w.writerow(header); n = 0
    for row in r:
        if row[col] in ("AZ", "NM"):
            w.writerow(row); n += 1
if n == 0:
    sys.exit("error: no Arizona or New Mexico rows")
print(f"    kept {n} rows (AZ, NM)")
' "$dest.part"
    mv "$dest.part" "$dest"
    log "$dest" "$url"
  fi
done

# 12e. BLS Quarterly Census of Employment and Wages: construction pay in Arizona's counties, the state and the U.S.
echo "== BLS QCEW: construction employment and pay"
for year in $QCEW_YEARS; do
  dest="$DATA_DIR/az_cost_layer/qcew/qcew_construction_${year}.csv"
  if need "$dest"; then
    echo "  $(relpath "$dest")"
    : > "$dest.part"
    for area in US000 04000 $AZ_COUNTY_FIPS; do
      url="https://data.bls.gov/cew/data/api/${year}/a/area/${area}.csv"
      curl -fsSL --retry 3 --retry-delay 2 -A "$UA" "$url" | python3 -I -c '
import csv, os, sys
keep = {"10", "23", "236", "2361", "236115", "236116", "236117", "236118", "238"}
r = csv.DictReader(sys.stdin)
cols = ["area_fips", "own_code", "industry_code", "year", "disclosure_code", "annual_avg_estabs",
        "annual_avg_emplvl", "total_annual_wages", "annual_avg_wkly_wage", "avg_annual_pay"]
new = os.path.getsize(sys.argv[1]) == 0
with open(sys.argv[1], "a", newline="") as out:
    w = csv.writer(out)
    if new:
        w.writerow(cols)
    for row in r:
        if row["industry_code"] in keep and row["own_code"] in ("0", "5"):
            w.writerow([row[c] for c in cols])
' "$dest.part"
    done
    mv "$dest.part" "$dest"
    log "$dest" "https://data.bls.gov/cew/data/api/${year}/a/area/{US000,04000,${AZ_COUNTY_FIPS// /,}}.csv"
  fi
done

# 12f. Published cost shares: ICC Building Valuation Data (Feb 2023, the latest ICC posts free) and
# NAHB's Cost of Constructing a Home (2024 survey). National; used for ratios and shares only.
echo "== ICC Building Valuation Data and NAHB Cost of Constructing a Home"
for pair in "icc_bvd/icc_bvd_feb2023.pdf https://www.iccsafe.org/wp-content/uploads/BVD-BSJ-FEB23.pdf" \
            "nahb_cost/nahb_cost_of_constructing_2024.pdf https://nahb.org/-/media/AB4EFC742624475A97A0A62189986FF8.ashx"; do
  set -- $pair
  dest="$DATA_DIR/az_cost_layer/$1"
  if need "$dest"; then
    echo "  $(relpath "$dest")"
    curl -fsSL --retry 3 --retry-delay 2 -A "$UA" -o "$dest.part" "$2" && mv "$dest.part" "$dest" && log "$dest" "$2"
  fi
done

# 12g. Land and building cost by parcel: Maricopa's Land Components (lot size, zoning, location and
# utilities, no values) and Pima's land values by parcel and residential cost tables (the Assessor's
# replacement cost new for each building and its components). Appraisers' names and phone numbers in
# Pima's land file are dropped; parcel numbers become the one-way key used above.
echo "== Maricopa Land Components; Pima land values and residential cost tables"
mkdir -p "$DATA_DIR/az_cost_layer"/{maricopa_land,pima_cost}
mlc="$DATA_DIR/az_cost_layer/maricopa_land/maricopa_land_components.csv"
mlc_url="https://www.arcgis.com/sharing/rest/content/items/efa5c41c405e432e9162459ad2589d16/data"
if need "$mlc"; then
  echo "  $(relpath "$mlc")"
  curl -fsSL --retry 3 --retry-delay 2 -A "$UA" -o "$TMP/mlc.zip" "$mlc_url"
  python3 -I - "$TMP/mlc.zip" "$mlc.part" <<'PY'
import csv, hashlib, io, sys, zipfile
src, dest = sys.argv[1], sys.argv[2]
rows = csv.DictReader(io.TextIOWrapper(zipfile.ZipFile(src).open("Data/Land_Components.txt"), encoding="latin-1"), delimiter="|")
if rows.fieldnames is None or "PARCELNUMBER" not in rows.fieldnames or "LANDSQUAREFEET" not in rows.fieldnames:
    sys.exit("error: expected columns missing; the Assessor's file may have changed")
keep = [c for c in rows.fieldnames if c != "PARCELNUMBER"]
n = 0
with open(dest, "w", newline="", encoding="utf-8") as out:
    w = csv.writer(out)
    w.writerow(["site_key"] + keep)
    for r in rows:
        p = (r["PARCELNUMBER"] or "").strip()
        w.writerow([hashlib.sha256(p.encode()).hexdigest()[:16] if p else ""] + [(r[c] or "").strip() for c in keep])
        n += 1
print(f"    kept {n} parcels")
PY
  mv "$mlc.part" "$mlc"
  log "$mlc" "$mlc_url"
fi
for spec in "Land27 PARCEL APPRAISER,PHONE" "CostResBldg27 PARID -" "CostResComp27 PARID -"; do
  set -- $spec
  dest="$DATA_DIR/az_cost_layer/pima_cost/pima_$(echo "$1" | tr "[:upper:]" "[:lower:]").csv"
  url="https://www.asr.pima.gov/Downloads/Data/realprop/2027/noticeval/$1.ZIP"
  if need "$dest"; then
    echo "  $(relpath "$dest")"
    curl -fsSL --retry 3 --retry-delay 2 -A "$UA" -o "$TMP/pima_cost.zip" "$url"
    python3 -I - "$TMP/pima_cost.zip" "$dest.part" "$2" "$3" <<'PY'
import csv, hashlib, io, sys, zipfile
src, dest, parcel, drop = sys.argv[1], sys.argv[2], sys.argv[3], set(sys.argv[4].split(",")) - {"-"}
z = zipfile.ZipFile(src)
name = next(n for n in z.namelist() if n.lower().endswith(".csv"))
reader = csv.reader(io.TextIOWrapper(z.open(name), encoding="latin-1"))
header = [h.strip() for h in next(reader)]
if parcel not in header:
    sys.exit("error: expected columns missing; the Assessor's file may have changed")
keep = [i for i, h in enumerate(header) if h != parcel and h not in drop]
pi = header.index(parcel)
n = 0
with open(dest, "w", newline="", encoding="utf-8") as out:
    w = csv.writer(out)
    w.writerow(["site_key"] + [header[i] for i in keep])
    for row in reader:
        if len(row) < len(header):
            continue
        p = row[pi].strip()
        w.writerow([hashlib.sha256(p.encode()).hexdigest()[:16] if p else ""] + [row[i].strip() for i in keep])
        n += 1
print(f"    kept {n} rows")
PY
    mv "$dest.part" "$dest"
    log "$dest" "$url"
  fi
done

# --- 13. Arizona revenue (queue E11): the state's transaction privilege tax rates, every city ---
# ADOR's rate table as a CSV: state, county and city rates by business code. The model uses Contracting - Prime
# (015) to tax the construction of added homes (housing_model.revenue). Public, no key.
echo "== ADOR transaction privilege tax rate table"
mkdir -p "$DATA_DIR/az_revenue"
tpt="$DATA_DIR/az_revenue/tpt_rates_2026-11-01.csv"
tpt_url="https://azdor.gov/sites/default/files/document/TPT_RATETABLE_ALL_11012026.csv"
if need "$tpt"; then
  echo "  $(relpath "$tpt")"
  curl -fsSL --retry 3 --retry-delay 2 -A "$UA" -o "$tpt.part" "$tpt_url"
  mv "$tpt.part" "$tpt"
  log "$tpt" "$tpt_url"
fi

# --- 14. USDA ERS Rural-Urban Continuum Codes, 2023 (review M4: "Metro size") ---
# One code per county (1-9): 1-3 metro counties by their metro area's population (1: 1 million or more;
# 2: 250,000 to 1 million; 3: under 250,000), 4-9 nonmetro. Based on the 2020 Census and OMB's 2023 metro
# areas. HousingCast groups counties as large metros (1), smaller metros (2-3) and rural (4-9). Public domain.
echo "== USDA ERS Rural-Urban Continuum Codes 2023"
mkdir -p "$DATA_DIR/usda_rucc"
rucc="$DATA_DIR/usda_rucc/2023-rural-urban-continuum-codes.csv"
rucc_url="https://ers.usda.gov/media/5768/2023-rural-urban-continuum-codes.csv?v=67081"
if need "$rucc"; then
  echo "  $(relpath "$rucc")"
  curl -fsSL --retry 3 --retry-delay 2 -A "$UA" -o "$rucc.part" "$rucc_url"
  mv "$rucc.part" "$rucc"
  log "$rucc" "$rucc_url"
fi

echo "Done. Download log: $(relpath "$LOG")"
