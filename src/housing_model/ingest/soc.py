"""Reads the Census Survey of Construction microdata: new single-family homes, their prices and lots.

The Survey of Construction follows a sample of new single-family homes from permit to sale. Its
public-use file has one row per home: the Census division it was built in, when it sold, the sale
price, the value of its finished lot, its floor area and a weight for how many homes it stands for.
scripts/get_data.sh downloads it into data/raw/census_soc/. The cost engine uses it as a check on the
pro forma: what new homes actually sell for, and what share of the price is the lot, which shows how
much is left for soft costs and the builder's margin. The file is national, by division, so nothing
here is specific to a state.
"""

import openpyxl

# Census divisions, as the file codes them (DIV).
DIVISIONS = {"1": "New England", "2": "Middle Atlantic", "3": "East North Central", "4": "West North Central",
             "5": "South Atlantic", "6": "East South Central", "7": "West South Central", "8": "Mountain",
             "9": "Pacific"}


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
