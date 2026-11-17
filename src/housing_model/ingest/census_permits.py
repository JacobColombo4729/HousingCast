"""Reads the Census Bureau's annual building permit files into one row per place, year and building type.

The Census Building Permits Survey counts the new homes each city and town authorizes every year,
split by the size of the building: one-unit buildings (a single-family house, and also each
townhouse), two-unit buildings, three- and four-unit buildings, and buildings of five or more
units. For each it reports buildings, homes (units) and the construction value builders declared.
scripts/get_data.sh downloads one file per region and year into data/raw/census_bps/.

This module turns those files into plain rows the analysis and the model can use, for whichever
states are asked for. The files carry no state-specific logic, so the same reader serves every
state.
"""

import csv
import os
import re

# Building types in the order the files list them; each has three columns: buildings, units, value.
TYPES = ("1", "2", "3-4", "5+")
# Place files start the twelve type columns after 17 columns describing the place.
FIRST_TYPE_COLUMN = 17
FILE_NAME = re.compile(r"^[a-z]{2}(\d{4})a\.txt$")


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
    rows = []
    for name in sorted(os.listdir(folder)):
        match = FILE_NAME.match(name)
        if not match or (years is not None and int(match.group(1)) not in years):
            continue
        with open(os.path.join(folder, name), encoding="latin-1", newline="") as source:
            # The first two lines are column headings.
            for fields in list(csv.reader(source))[2:]:
                if len(fields) < FIRST_TYPE_COLUMN + 12 or fields[1].strip() not in state_fips:
                    continue
                rows.extend(_type_rows(int(match.group(1)), fields))
    return rows


def _type_rows(year, fields):
    """Split one place's line into a row per building type."""
    out = []
    for i, kind in enumerate(TYPES):
        start = FIRST_TYPE_COLUMN + 3 * i
        buildings, units, value = (float(fields[start + k] or 0) for k in range(3))
        out.append({
            "year": year, "state_fips": fields[1].strip(), "county_fips": fields[3].strip(),
            "place": fields[16].strip(), "type": kind,
            "buildings": int(buildings), "units": int(units), "value": value,
        })
    return out
