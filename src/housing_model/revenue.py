"""Revenue to the state and its local governments from added homes, under a state's own tax rules (E11).

The national engine counts one stream back to the public, property taxes at a county's effective rate from
the Census (D-129). A state pack can describe its own rules instead (Arizona's, `revenue` in its pack):

- **Construction sales tax.** Arizona taxes building through its prime contracting tax: a share of the
  contract (65%) at the state and county rate plus the rate of the city where the home is built. A county's
  city rate is the average of its cities' rates weighted by the homes each permits; homes permitted outside
  any city pay none.
- **Property tax.** Assessed value = limited property value x the assessment ratio (10% for homes, owned or
  rented); the tax is assessed value x the county's average rate per $100. A new home's limited value is its
  value x the county's ratio of limited to full cash value.

Collected over the scenario's five years: the construction tax when a home is built; property tax from the
year after it is permitted. Nothing here names a state; the rules and rates come from the pack and from data.
"""


def city_rate_by_county(place_rows, city_rates):
    """Each county's city construction tax rate: its cities' rates weighted by the homes they permit.

    Args:
        place_rows: Census place permit rows (ingest.census_permits.read_place_files), with place,
            county_fips and units.
        city_rates: {city name, upper case: rate in percent}.

    Returns:
        {county_fips: rate in percent}; homes in places with no city rate (unincorporated areas) count at 0.
    """
    totals, taxed = {}, {}
    for r in place_rows:
        name = r["place"].upper()
        for suffix in (" TOWN", " CITY"):
            if name.endswith(suffix) and name[: -len(suffix)] in city_rates:
                name = name[: -len(suffix)]
        totals[r["county_fips"]] = totals.get(r["county_fips"], 0) + r["units"]
        taxed[r["county_fips"]] = taxed.get(r["county_fips"], 0) + r["units"] * city_rates.get(name, 0.0)
    return {c: taxed[c] / totals[c] for c in totals if totals[c]}


def construction_tax(contract, state_county_rate, city_rate, taxable_share):
    """Construction sales tax on one home: contract x taxable share x (state and county rate + city rate).

    Args:
        contract: What building the home costs (its construction), dollars.
        state_county_rate: The state and county rate, percent.
        city_rate: The city rate, percent (0 outside any city).
        taxable_share: The share of the contract taxed (0.65 in Arizona).

    Returns:
        Dollars.
    """
    return contract * taxable_share * (state_county_rate + city_rate) / 100


def property_tax_a_year(value, limited_to_full, assessment_ratio, rate_per_100):
    """Property tax on one home for a year: value x limited-to-full ratio x assessment ratio x rate / 100.

    Args:
        value: The home's value (full cash value), dollars.
        limited_to_full: The county's ratio of limited property value to full cash value.
        assessment_ratio: Share of the limited value assessed (0.10 for homes in Arizona).
        rate_per_100: The county's average tax rate per $100 of assessed value.

    Returns:
        Dollars a year.
    """
    return value * limited_to_full * assessment_ratio * rate_per_100 / 100


def tax_years(yearly_homes):
    """Home-years of property tax collected within the horizon, when homes pay from the year after permit.

    Args:
        yearly_homes: Homes added in each year of the horizon.

    Returns:
        Sum over years t of homes added in t x years left after t.
    """
    n = len(yearly_homes)
    return sum(h * (n - 1 - t) for t, h in enumerate(yearly_homes))


def per_unit(construction_tax_per_unit, property_tax_a_year, fees_paid, shares):
    """What one added unit pays back within the horizon, on average over when the units are permitted.

    Args:
        construction_tax_per_unit: Construction sales tax on one unit, paid when it is built (0 where none).
        property_tax_a_year: Property tax on one unit for a year, paid from the year after it is permitted.
        fees_paid: City fees one added unit pays.
        shares: How the added units spread over the horizon's years (any scale: a ramp or a baseline path).

    Returns:
        {"construction tax", "property tax", "fees paid", "total"}: dollars per added unit within the horizon;
        "property tax a year": the yearly tax once built.
    """
    total = sum(shares)
    prop = property_tax_a_year * tax_years(shares) / total if total else 0.0
    return {"construction tax": construction_tax_per_unit, "property tax": prop, "fees paid": fees_paid,
            "total": construction_tax_per_unit + prop + fees_paid, "property tax a year": property_tax_a_year}
