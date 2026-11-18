"""Reads FHFA's residential land prices for counties: what land costs, lot sizes and home values.

The Federal Housing Finance Agency publishes experimental estimates of what the land under
single-family homes is worth, for every county, ZIP code and census tract (Davis, Larson, Oliner and
Shui). scripts/get_data.sh downloads the spreadsheet into data/raw/fhfa_land/. Its county
cross-section sheet gives, for each county, land value per acre as it is, land value for a standard
quarter-acre lot, land's share of a home's value, the typical lot size and interior floor area, and
the typical property value. The cost engine uses them for land in the pro forma and for the cost of a
surface parking space, which is mostly the value of the land it takes. Nothing here is specific to a
state: the caller says which states to keep.
"""

import openpyxl

SHEET = "Cross-Section Counties"
# The sheet's columns, in order, under the names the model uses.
COLUMNS = ("state", "county", "fips", "land_value_quarter_acre", "land_value_per_acre", "land_share",
           "lot_square_feet", "interior_square_feet", "property_value_standardized", "property_value")
SQUARE_FEET_PER_ACRE = 43560


def read_counties(path, state_fips):
    """Read the county cross-section for some states.

    Args:
        path: The FHFA land price spreadsheet (.xlsx).
        state_fips: A set of two-digit state codes to keep, such as {"04", "35"}.

    Returns:
        A list of dicts, one per county, with the keys in COLUMNS (fips as a five-digit string,
        county_fips as its last three digits) and land_value_per_square_foot. Counties with no land
        value are left out.

    Raises:
        ValueError: If the spreadsheet has no county cross-section sheet.
    """
    book = openpyxl.load_workbook(path, read_only=True, data_only=True)
    sheet = next((s for s in book.worksheets if s.title.strip() == SHEET), None)
    if sheet is None:
        raise ValueError(f"{path} has no sheet named {SHEET!r}")
    rows = []
    for values in sheet.iter_rows(values_only=True):
        if not values or not isinstance(values[2], (int, float)):
            continue  # title and header lines
        row = dict(zip(COLUMNS, values[: len(COLUMNS)]))
        fips = f"{int(row['fips']):05d}"
        if fips[:2] not in state_fips or not row["land_value_per_acre"]:
            continue
        row.update(fips=fips, state_fips=fips[:2], county_fips=fips[2:],
                   land_value_per_square_foot=row["land_value_per_acre"] / SQUARE_FEET_PER_ACRE)
        rows.append(row)
    book.close()
    return rows
