#!/usr/bin/env bash
# Download every public dataset HousingCast uses. No accounts or API keys.
#
# Background: HousingCast forecasts new homes from public data: the Census Bureau's
# Building Permits Survey (BPS: how many new homes each city and county permits each
# year), the American Community Survey (ACS: population, income, rents and housing
# by place), Census Gazetteer coordinates, the League of Arizona Cities and Towns'
# city data, and building permits for accessory dwelling units (ADUs: small second
# homes on a lot) from Mesa and Tempe. The data are not committed to git (the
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
#   BPS_REGIONS        BPS regional place files          (default: "West Midwest Northeast")
#   ACS_YEAR           ACS 5-year end year               (default: 2024)
#   ACS_TABLES         ACS detailed tables               (default: see below)
#   ACS_PLACE_STATES   states whose places are kept      (default: "AZ CA MN OR")
#   ACS_COUNTY_STATES  states whose counties are kept    (default: "AZ")
#   GAZ_YEAR           Census Gazetteer year for place coordinates (default: 2024)
#   GAZ_STATES         state FIPS codes for Gazetteer place files (default: "04")
#   LEAGUE_URL         League of Arizona Cities and Towns city and town data
#                      (default: the League's "Arizona City & Town Data" XLSX)
#   ACS_COUNTY_SUBDIVISION_STATES
#                      states whose county subdivisions (towns, summary level 060)
#                      are kept; use for states where towns issue permits
#                                                        (default: "CT ME NH VT")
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
BPS_REGIONS="${BPS_REGIONS:-West Midwest Northeast}"
ACS_YEAR="${ACS_YEAR:-2024}"
ACS_TABLES="${ACS_TABLES:-b01003 b19013 b25003 b25024 b25064 b25077}"
ACS_PLACE_STATES="${ACS_PLACE_STATES:-AZ CA MN OR}"
ACS_COUNTY_STATES="${ACS_COUNTY_STATES:-AZ}"
# No colon in ${...-...}: setting it to an empty value turns county subdivisions off.
ACS_COUNTY_SUBDIVISION_STATES="${ACS_COUNTY_SUBDIVISION_STATES-CT ME NH VT}"

GAZ_YEAR="${GAZ_YEAR:-2024}"
GAZ_STATES="${GAZ_STATES:-04}"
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
# streamed through a filter and only the selected geographies are kept.
echo "== ACS 5-year ${ACS_YEAR}: places in ${ACS_PLACE_STATES}; counties in ${ACS_COUNTY_STATES}; county subdivisions in ${ACS_COUNTY_SUBDIVISION_STATES:-none}"
ACS_DIR="$DATA_DIR/census_acs/$ACS_YEAR"
mkdir -p "$ACS_DIR"
changed=0

# Re-filter everything if the geography filters differ from the last run.
# A download with no filters.txt counts as having used places in AZ CA MN OR,
# counties in AZ and no county subdivisions.
filters="places=${ACS_PLACE_STATES}|counties=${ACS_COUNTY_STATES}|county_subdivisions=${ACS_COUNTY_SUBDIVISION_STATES}"
stale=0
if [ -s "$ACS_DIR/geos.txt" ] && [ "$(cat "$ACS_DIR/filters.txt" 2>/dev/null || echo "places=AZ CA MN OR|counties=AZ|county_subdivisions=")" != "$filters" ]; then
  echo "  geography filters changed; filtering ACS files again"
  stale=1
fi

# The geography list, filtered to the chosen places, counties and county subdivisions.
geos="$ACS_DIR/geos.txt"
geos_url="$ACS_BASE/documentation/Geos${ACS_YEAR}5YR.txt"
if [ "$stale" = "1" ] || need "$geos"; then
  echo "  $(relpath "$geos")"
  fetch "$geos_url" "$TMP/geos_full.txt"
  python3 -I - "$TMP/geos_full.txt" "$geos.part" "$ACS_PLACE_STATES" "$ACS_COUNTY_STATES" "$ACS_COUNTY_SUBDIVISION_STATES" <<'PY'
import sys
src, dest = sys.argv[1], sys.argv[2]
places, counties, cousubs = (set(a.split()) for a in sys.argv[3:6])
with open(src, encoding="utf-8") as f, open(dest, "w", encoding="utf-8", newline="\n") as out:
    ix = {k: i for i, k in enumerate(f.readline().rstrip("\n").split("|"))}
    out.write("GEO_ID|STUSAB|SUMLEVEL|NAME\n")
    n = 0
    for line in f:
        r = line.rstrip("\n").split("|")
        if r[ix["COMPONENT"]] != "00":
            continue
        lvl, st = r[ix["SUMLEVEL"]], r[ix["STUSAB"]]
        if (lvl == "160" and st in places) or (lvl == "050" and st in counties) or (lvl == "060" and st in cousubs):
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
# columns from every table. Derived from the files above, so not logged.
# Print a list of states in lower case with underscores, for the joined file's name.
# Arguments:
#   $1: the states, separated by spaces (for example "AZ CA").
lower() { echo "$1" | tr '[:upper:]' '[:lower:]' | tr ' ' '_'; }
joined="$DATA_DIR/census_acs/acs5_${ACS_YEAR}_places_$(lower "$ACS_PLACE_STATES")_counties_$(lower "$ACS_COUNTY_STATES")"
[ -n "$ACS_COUNTY_SUBDIVISION_STATES" ] && joined="${joined}_cousubs_$(lower "$ACS_COUNTY_SUBDIVISION_STATES")"
joined="${joined}.csv"
if [ "$changed" = "1" ] || need "$joined"; then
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

# --- 5. California HCD Annual Progress Reports (manual) ---
# California's housing department (HCD) publishes each city's yearly housing report, but
# only through its website, so this step prints instructions instead of downloading.
HCD="$DATA_DIR/ca_hcd_apr"
if [ ! -d "$HCD" ] || [ -z "$(ls -A "$HCD" 2>/dev/null)" ]; then
  echo "== California HCD Annual Progress Reports: manual step"
  echo "   Download each table's CSV (A, A2, C-L, 2018-2025) and data dictionaries"
  echo "   from https://www.hcd.ca.gov/apr into $(relpath "$HCD")/"
fi

echo "Done. Download log: $(relpath "$LOG")"
