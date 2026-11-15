"""Download the building permits from Mesa and Tempe, Arizona, that might be for new ADUs.

Background: an accessory dwelling unit (ADU) is a second, smaller home on a lot that already
has a house, often called a casita or guest house in Arizona. Mesa and Tempe publish every
building permit they issue on free, public open-data websites, so HousingCast can see how
many ADUs are actually being built.

What this script does: it asks each city's website, page by page, for every permit whose
text mentions an ADU, casita or guest house, keeps the columns the cleaning step needs,
replaces addresses with an anonymous key, and saves one CSV file per city. Why it matters:
these files are the raw evidence for the ADU counts; src/housing_model/ingest/adu_permits.py
turns them into counts.

Called by scripts/get_data.sh; uses the Python standard library only. To run it by hand:

    python3 -I scripts/fetch_az_adu_permits.py OUT_DIR

Writes one CSV per city to OUT_DIR:
    mesa_adu_candidates.csv    Mesa, Socrata dataset m2kk-w2hz (2003-)
    tempe_adu_candidates.csv   Tempe, ArcGIS "building_permits" layer (2019-)

The filter is deliberately broad ("casita", "accessory dwelling", "ADU",
"guest") so that the cleaning rules in src/housing_model/ingest/adu_permits.py,
not the download, decide what counts as an ADU.

Privacy: street addresses, parcel numbers, coordinates, applicant and
contractor details are dropped here. Each property is replaced by `site_key`,
the first 16 hex characters of SHA-256("<city>|<normalized address or
parcel>"), which is enough to count each ADU project once without storing
where it is.
"""

import csv
import hashlib
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

# --- Data sources and the columns we keep ---
# Where each city's permits live, the text search sent to each, and the columns kept, so a
# reader can check exactly what is asked for and what is stored.

USER_AGENT = "HousingCast data download (open-source research project)"
PAGE = 2000  # records per request

MESA_URL = "https://data.mesaaz.gov/resource/m2kk-w2hz.json"
MESA_WHERE = (
    "upper(type_of_work) like '%GUEST%' OR "
    "upper(description_of_work) like '%CASITA%' OR "
    "upper(description_of_work) like '%ACCESSORY DWELL%' OR "
    "upper(description_of_work) like '%ADU%' OR "
    "upper(description_of_work) like '%GUEST%'"
)
MESA_KEEP = [
    "permit_number", "issued_date", "finaled_date", "cofo_date", "status",
    "permit_type", "type_of_work", "description_of_work",
    "total_square_feet", "number_of_dwelling_units", "new_residential_permit",
]

TEMPE_URL = ("https://services.arcgis.com/lQySeXwbBg53XWDi/arcgis/rest/services/"
             "building_permits/FeatureServer/0/query")
TEMPE_TEXT_FIELDS = ["Description", "Type", "PermitClass", "PermitType", "PermitTypeDesc"]
TEMPE_WHERE = " OR ".join(
    f"UPPER({f}) LIKE '%{t}%'"
    for f in TEMPE_TEXT_FIELDS
    for t in ("CASITA", "ACCESSORY DWELL", "ADU", "GUEST")
)
TEMPE_KEEP = [
    "PermitNum", "IssuedDate", "CompletedDate", "COIssuedDate", "StatusCurrent",
    "Type", "PermitClass", "PermitType", "PermitTypeDesc", "Description",
    "TotalSqFt", "HousingUnits", "Zone",
]

COLUMNS = [
    "city", "permit_number", "issued_date", "completed_date", "co_date", "status",
    "category", "subcategory", "description", "square_feet", "dwelling_units",
    "site_key", "source",
]


# --- Shared helpers ---
# Small tools both city downloads use: a patient web request, the anonymous property key and
# a common date format.

def get_json(url, params, tries=4):
    """Ask a city's open-data website for one page of records, retrying if the request fails.

    Waits 2, 4 and 6 seconds between attempts and re-raises the last error after `tries` attempts.

    Args:
        url: The website's query address.
        params: The query settings, added to the address.
        tries: How many attempts to make before giving up.

    Returns:
        The decoded JSON response.
    """
    full = url + "?" + urllib.parse.urlencode(params)
    for attempt in range(tries):
        try:
            req = urllib.request.Request(full, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=120) as resp:
                return json.load(resp)
        except Exception:
            if attempt == tries - 1:
                raise
            time.sleep(2 * (attempt + 1))


def site_key(city, *candidates):
    """Give a property an anonymous, stable key, so its permits can be matched without storing where it is.

    Args:
        city: The city name, mixed into the hash so equal addresses in two cities differ.
        *candidates: Identifiers in order of preference (parcel number, address); the first
            one that is not empty after removing everything but letters and digits is used.

    Returns:
        The first 16 hex characters of SHA-256("<city>|<identifier>"), or "" if all are empty.
    """
    for value in candidates:
        norm = re.sub(r"[^A-Z0-9]", "", str(value or "").upper())
        if norm:
            return hashlib.sha256(f"{city}|{norm}".encode()).hexdigest()[:16]
    return ""


def day(value):
    """Write a permit date the same way for both cities, as YYYY-MM-DD.

    Mesa sends ISO timestamps and Tempe sends milliseconds since 1970 (read as UTC); an empty
    value becomes "".
    """
    if value in (None, ""):
        return ""
    if isinstance(value, (int, float)):
        return time.strftime("%Y-%m-%d", time.gmtime(value / 1000))
    return str(value)[:10]


# --- Download each city, page by page ---
# Each city runs different software (Mesa: Socrata, Tempe: ArcGIS), so each has its own
# function that maps the city's fields onto the shared COLUMNS.

def fetch_mesa():
    """Download every Mesa permit that might be an ADU, with the parcel and address replaced by site_key.

    Returns:
        A list of dicts with the shared COLUMNS, requested PAGE records at a time.
    """
    rows, offset = [], 0
    select = ",".join(MESA_KEEP + ["parcel_number", "property_address"])
    while True:
        batch = get_json(MESA_URL, {"$select": select, "$where": MESA_WHERE,
                                    "$order": "permit_number", "$limit": PAGE,
                                    "$offset": offset})
        for r in batch:
            rows.append({
                "city": "Mesa",
                "permit_number": r.get("permit_number", ""),
                "issued_date": day(r.get("issued_date")),
                "completed_date": day(r.get("finaled_date")),
                "co_date": day(r.get("cofo_date")),
                "status": r.get("status", ""),
                "category": r.get("permit_type", ""),
                "subcategory": r.get("type_of_work", ""),
                "description": (r.get("description_of_work") or "").replace("\n", " ").strip(),
                "square_feet": r.get("total_square_feet", ""),
                "dwelling_units": r.get("number_of_dwelling_units", ""),
                "site_key": site_key("Mesa", r.get("parcel_number"), r.get("property_address")),
                "source": "data.mesaaz.gov m2kk-w2hz",
            })
        if len(batch) < PAGE:
            return rows
        offset += PAGE


def fetch_tempe():
    """Download every Tempe permit that might be an ADU, with the address replaced by site_key.

    Returns:
        A list of dicts with the shared COLUMNS, requested PAGE records at a time.

    Raises:
        RuntimeError: If Tempe's website answers with an error.
    """
    rows, offset = [], 0
    out_fields = ",".join(TEMPE_KEEP + ["OriginalAddress1"])
    while True:
        data = get_json(TEMPE_URL, {"where": TEMPE_WHERE, "outFields": out_fields,
                                    "orderByFields": "OBJECTID", "returnGeometry": "false",
                                    "resultOffset": offset, "resultRecordCount": PAGE,
                                    "f": "json"})
        if "error" in data:
            raise RuntimeError(f"Tempe query failed: {data['error']}")
        feats = data.get("features", [])
        for f in feats:
            a = f["attributes"]
            rows.append({
                "city": "Tempe",
                "permit_number": a.get("PermitNum") or "",
                "issued_date": day(a.get("IssuedDate")),
                "completed_date": day(a.get("CompletedDate")),
                "co_date": day(a.get("COIssuedDate")),
                "status": a.get("StatusCurrent") or "",
                "category": a.get("Type") or "",
                "subcategory": a.get("PermitTypeDesc") or a.get("PermitType") or "",
                "description": (a.get("Description") or "").replace("\n", " ").strip(),
                "square_feet": a.get("TotalSqFt") if a.get("TotalSqFt") is not None else "",
                "dwelling_units": a.get("HousingUnits") if a.get("HousingUnits") is not None else "",
                "site_key": site_key("Tempe", a.get("OriginalAddress1")),
                "source": "data.tempe.gov building_permits",
            })
        if not data.get("exceededTransferLimit") and len(feats) < PAGE:
            return rows
        offset += len(feats)


# --- Write the CSV files ---
# Saving happens last and all at once, so an interrupted download never leaves a half-written file.

def write(path, rows):
    """Save one city's permits as a CSV sorted by issue date, replacing the old file only once the new one is complete."""
    tmp = path + ".part"
    with open(tmp, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS)
        w.writeheader()
        w.writerows(sorted(rows, key=lambda r: (r["issued_date"], r["permit_number"])))
    os.replace(tmp, path)


def main():
    """Download Mesa's and then Tempe's candidate permits into OUT_DIR, one CSV file per city.

    Exits with a usage message if OUT_DIR is missing, and with an error if a city returns no records.
    """
    if len(sys.argv) != 2:
        sys.exit("usage: fetch_az_adu_permits.py OUT_DIR")
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for name, fetch in (("mesa", fetch_mesa), ("tempe", fetch_tempe)):
        rows = fetch()
        if not rows:
            sys.exit(f"error: no {name} records returned")
        write(os.path.join(out, f"{name}_adu_candidates.csv"), rows)
        print(f"    {name}: {len(rows)} candidate permits")


if __name__ == "__main__":
    main()
