"""Reads the Census Survey of Construction microdata: new single-family homes, their prices and lots.

The Survey of Construction follows a sample of new single-family homes from permit to sale. Its
public-use file has one row per home: the Census division it was built in, when it sold, the sale
price, the value of its finished lot, its floor area and a weight for how many homes it stands for.
scripts/get_data.sh downloads it into data/raw/census_soc/. The cost engine uses it as a check on the
pro forma: what new homes actually sell for, and what share of the price is the lot, which shows how
much is left for soft costs and the builder's margin. Houses a contractor builds on the owner's land
carry a contract price without land, which shows how construction cost per square foot changes with
size (notebook 7). The file is national, by division, so nothing
here is specific to a state.
"""

import openpyxl

# Census divisions, as the file codes them (DIV).
DIVISIONS = {"1": "New England", "2": "Middle Atlantic", "3": "East North Central", "4": "West North Central",
             "5": "South Atlantic", "6": "East South Central", "7": "West South Central", "8": "Mountain",
             "9": "Pacific"}

# The states in each division, by abbreviation (Census Bureau, "Census Regions and Divisions of the
# United States"). Used to find a state's division and to weight division-wide figures by state.
DIVISION_STATES = {
    "1": ["CT", "ME", "MA", "NH", "RI", "VT"], "2": ["NJ", "NY", "PA"], "3": ["IL", "IN", "MI", "OH", "WI"],
    "4": ["IA", "KS", "MN", "MO", "NE", "ND", "SD"],
    "5": ["DE", "DC", "FL", "GA", "MD", "NC", "SC", "VA", "WV"], "6": ["AL", "KY", "MS", "TN"],
    "7": ["AR", "LA", "OK", "TX"], "8": ["AZ", "CO", "ID", "MT", "NV", "NM", "UT", "WY"],
    "9": ["AK", "CA", "HI", "OR", "WA"]}


def division_of(abbr):
    """Return the Census division code ("1" to "9") of a state, by its two-letter abbreviation."""
    return next(code for code, states in DIVISION_STATES.items() if abbr in states)


def read_sold_homes(path, division=None, sale_years=None):
    """Read the new single-family homes that have sold, with their price, lot value and floor area.

    Args:
        path: The microdata spreadsheet (.xlsx), whose first row names the columns.
        division: A division code to keep, such as "8" for Mountain; None keeps all.
        sale_years: Years of sale to keep, such as {2024, 2025}; None keeps all.

    Returns:
        A list of dicts with division, sale_year, sale_price, lot_value (None when not reported),
        square_feet and weight. Homes not yet sold, or with no price or floor area, are left out.
    """
    book = openpyxl.load_workbook(path, read_only=True, data_only=True)
    lines = book.worksheets[0].iter_rows(values_only=True)
    column = {name: i for i, name in enumerate(next(lines))}
    homes = []
    for values in lines:
        sale = str(values[column["SALE"]] or "0")
        price, area = values[column["SLPR"]] or 0, values[column["SQFS"]] or 0
        if sale == "0" or not price or not area:
            continue
        if division is not None and str(values[column["DIV"]]) != division:
            continue
        if sale_years is not None and int(sale[:4]) not in sale_years:
            continue
        homes.append({"division": str(values[column["DIV"]]), "sale_year": int(sale[:4]), "sale_price": price,
                      "lot_value": values[column["LOTV"]] or None, "square_feet": area,
                      "weight": values[column["WEIGHT"]]})
    book.close()
    return homes


def read_contractor_built(path, start_year=None):
    """Read houses built by a general contractor on the owner's land, with their contract price and floor area.

    The contract price is what the owner agreed to pay the general contractor, so it excludes land.
    Census caps extreme values for privacy (within each division, the top 3% and bottom 1% of prices;
    the top and bottom 1% of floor areas) and flags each changed value; capped is True when either the
    price or the floor area was changed.

    Each yearly file holds every house still in the survey that year, so a house appears in several
    files. Pass start_year as the file's own year to take each house once, from the year it started.

    Args:
        path: The microdata spreadsheet (.xlsx), whose first row names the columns.
        start_year: Keep only houses started in this year; None keeps all.

    Returns:
        A list of dicts with division, start_year, contract_price, square_feet, weight and capped.
        Houses with no contract price or floor area are left out.
    """
    book = openpyxl.load_workbook(path, read_only=True, data_only=True)
    lines = book.worksheets[0].iter_rows(values_only=True)
    column = {name: i for i, name in enumerate(next(lines))}
    houses = []
    for values in lines:
        if str(values[column["CAT"]]) != "2":
            continue
        price, area = values[column["CONPR"]] or 0, values[column["SQFS"]] or 0
        started = str(values[column["STRT"]] or "0")
        if not price or not area or started == "0":
            continue
        if start_year is not None and int(started[:4]) != start_year:
            continue
        houses.append({"division": str(values[column["DIV"]]), "start_year": int(started[:4]),
                       "contract_price": float(price), "square_feet": float(area),
                       "weight": float(values[column["WEIGHT"]]),
                       "capped": str(values[column["CONPR_F"]]) == "1" or str(values[column["SQFS_F"]]) == "1"})
    book.close()
    return houses
