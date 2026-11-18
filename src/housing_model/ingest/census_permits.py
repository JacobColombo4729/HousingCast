"""Reads the Census Bureau's annual building permit files into one row per place or county, year and building type.

The Census Building Permits Survey counts the new homes each city and town authorizes every year,
split by the size of the building: one-unit buildings (a single-family house, and also each
townhouse), two-unit buildings, three- and four-unit buildings, and buildings of five or more
units. For each it reports buildings, homes (units) and the construction value builders declared.
scripts/get_data.sh downloads one file per region and year into data/raw/census_bps/.

There are two kinds of file: place files (one line per city or town, by region) and county files
(one line per county, every state, plus a "Balance of State" line, county code 000, that the Census
Bureau estimates for areas not covered by a reporting county). Both list the same twelve columns per
line; only the columns before them differ. This module turns either kind into plain rows the
analysis and the model can use, for whichever states are asked for. The files carry no
state-specific logic, so the same reader serves every state.
"""

import csv
import os
import re

# Building types in the order the files list them; each has three columns: buildings, units, value.
TYPES = ("1", "2", "3-4", "5+")
# Where each kind of file starts its twelve type columns, and where it keeps the county code and name.
# Place files describe the place in 17 columns; county files describe the county in 6.
LAYOUTS = {
    "place": {"first_type_column": 17, "county": 3, "name": 16, "file": re.compile(r"^(?:we|mw|so|ne)(\d{4})a\.txt$")},
    "county": {"first_type_column": 6, "county": 2, "name": 5, "file": re.compile(r"^co(\d{4})a\.txt$")},
}


def read_place_files(folder, state_fips, years=None):
    """Read every annual place file in a folder and keep the states asked for.

    Args:
        folder: The folder holding the downloaded files, such as data/raw/census_bps.
        state_fips: Two-digit state codes to keep, such as {"04", "35"}.
        years: Years to keep; all years when None.

    Returns:
        A list of dicts, one per place, year and building type, with year, state_fips,
        county_fips, place, type, buildings, units and value.
    """
    return _read(folder, "place", state_fips, years)


def read_county_files(folder, state_fips, years=None):
    """Read every annual county file in a folder and keep the states asked for.

    Args:
        folder: The folder holding the downloaded files, such as data/raw/census_bps_county.
        state_fips: Two-digit state codes to keep; every state when None.
        years: Years to keep; all years when None.

    Returns:
        A list of dicts, one per county, year and building type, with the same keys as
        read_place_files(); "place" holds the county's name.
    """
    return _read(folder, "county", state_fips, years)


def _read(folder, kind, state_fips, years):
    """Read one kind of file (place or county) for the states and years asked for."""
    layout = LAYOUTS[kind]
    rows = []
    for name in sorted(os.listdir(folder)):
        match = layout["file"].match(name)
        if not match or (years is not None and int(match.group(1)) not in years):
            continue
        with open(os.path.join(folder, name), encoding="latin-1", newline="") as source:
            # The first two lines are column headings.
            for fields in list(csv.reader(source))[2:]:
                if len(fields) < layout["first_type_column"] + 12 or (state_fips is not None and fields[1].strip() not in state_fips):
                    continue
                rows.extend(_type_rows(int(match.group(1)), fields, layout))
    return rows


def _type_rows(year, fields, layout):
    """Split one line into a row per building type."""
    out = []
    for i, kind in enumerate(TYPES):
        start = layout["first_type_column"] + 3 * i
        buildings, units, value = (float(fields[start + k] or 0) for k in range(3))
        out.append({
            "year": year, "state_fips": fields[1].strip(), "county_fips": fields[layout["county"]].strip(),
            "place": fields[layout["name"]].strip(), "type": kind,
            "buildings": int(buildings), "units": int(units), "value": value,
        })
    return out
