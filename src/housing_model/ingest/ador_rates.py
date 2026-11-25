"""Reads the Arizona Department of Revenue's transaction privilege tax rate table: each city's rate.

scripts/get_data.sh (section 13) downloads ADOR's rate table into data/raw/az_revenue/. Each row is one
region (a city, town or county, by a code) and one business code (015 is prime contracting) with its rate in
percent. City and town rows have two-letter region codes; county rows are longer. The state pack names the
file and the business code (`revenue.city_rates` in config/states/AZ.yaml), so nothing here is hard-wired.
"""
import csv


def read_city_rates(path, business_code):
    """City and town rates for one business code.

    Args:
        path: The rate table (CSV, as ADOR publishes it).
        business_code: The business code to keep, e.g. "015" (prime contracting).

    Returns:
        {city name, upper case: rate in percent}.
    """
    with open(path, encoding="utf-8-sig", newline="") as f:
        return {r["RegionName"].upper(): float(r["TaxRate"]) for r in csv.DictReader(f)
                if r["BusinessCode"] == business_code and len(r["RegionCode"]) == 2}
