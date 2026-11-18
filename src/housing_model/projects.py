"""Builds the typical project for each building type in each county, and prices it with the pro forma.

The cost engine asks one question per county and building type: does a typical new project pay for
itself? This module turns free national data into that typical project's inputs (land, construction,
fees, soft costs and what the homes are worth) and runs it through proforma.pencil. The policy view
uses the result to scale scenarios; the project view shows it line by line (D-111).

Where each input comes from (notebook 5, D-119):
  construction  the value builders declare per home on Census permits (county files), over FHFA's
                typical floor area, so a cost per square foot;
  land          FHFA's typical lot times the county's land value per square foot;
  value         the ACS median home value times the new-home premium (new homes sell for more than
                the typical existing home; the premium comes from the Survey of Construction);
  fees, soft costs and the margin a builder needs come from config/parameters.yaml.

Every input comes from the caller as plain numbers; nothing here names a state.
"""

from collections import defaultdict

from housing_model import proforma

KINDS = ("single_family",)   # building types priced so far; ADUs and 2 to 6 homes follow


def declared_cost_per_home(rows, first_year, end_year):
    """Average the construction value builders declare per home, by county and building type.

    Args:
        rows: County permit rows from ingest.census_permits.read_county_files, each with county_fips,
            year, type ("1", "2", "3-4" or "5+"), units and value.
        first_year: The first year averaged.
        end_year: The year after the last one averaged.

    Returns:
        {county code: {building type: dollars per home}}, for counties and types with homes permitted.
    """
    sums = defaultdict(lambda: defaultdict(lambda: [0, 0]))
    for r in rows:
        if first_year <= r["year"] < end_year and r["units"]:
            pair = sums[r["county_fips"]][r["type"]]
            pair[0] += r["value"]
            pair[1] += r["units"]
    return {c: {t: value / units for t, (value, units) in types.items() if units} for c, types in sums.items()}


def new_home_premium(new_home_price, counties):
    """How much more a new home sells for than the typical existing home.

    Args:
        new_home_price: The median sale price of new single-family homes in the region.
        counties: (median home value, number of homes) for each county the price covers.

    Returns:
        The new-home price over the home-weighted median value of existing homes.

    Raises:
        ValueError: If no county has homes.
    """
    homes = sum(h for _, h in counties)
    if not homes:
        raise ValueError("no homes to weight the median values by")
    return new_home_price / (sum(v * h for v, h in counties) / homes)


def typical_project(kind, county, params, premium):
    """The inputs of a typical new project of one kind in one county, or None if an input is missing.

    Args:
        kind: A building type in KINDS.
        county: The county's data: declared_per_home ({building type: dollars}), home_sqft and
            lot_sqft (FHFA), land_per_sqft (FHFA) and median_value (ACS).
        params: config/parameters.yaml, as settings.load_parameters returns it.
        premium: The new-home premium (new_home_premium).

    Returns:
        A dict of proforma.FIELDS, or None when the county lacks a needed input.

    Raises:
        ValueError: If kind is not in KINDS.
    """
    if kind not in KINDS:
        raise ValueError(f"unknown building type: {kind}")
    declared = (county.get("declared_per_home") or {}).get("1")
    needed = (declared, county.get("home_sqft"), county.get("lot_sqft"), county.get("land_per_sqft"), county.get("median_value"))
    if not all(needed):
        return None
    return {
        "homes": 1, "home_square_feet": county["home_sqft"],
        "construction_cost_per_square_foot": declared / county["home_sqft"],
        "land_cost": county["lot_sqft"] * county["land_per_sqft"],
        "fees_per_home": params["fee_per_unit"]["value"],
        "parking_spaces_per_home": 0, "parking_cost_per_space": 0,   # a house's own driveway or garage is in its construction value
        "soft_cost_share": params["soft_cost_share_single_family"]["value"],
        "value_per_home": county["median_value"] * premium,
        "required_margin": params["required_margin"]["value"],
    }


def typical_projects(counties, params, premium):
    """Price every county's typical project of every kind.

    Args:
        counties: {county code: county data, as typical_project takes it}.
        params: config/parameters.yaml.
        premium: The new-home premium.

    Returns:
        {county code: {kind: {"inputs": the project, "lines": proforma.pencil's result}}}; a county
        or kind missing an input is left out.
    """
    out = {}
    for c, county in counties.items():
        for kind in KINDS:
            project = typical_project(kind, county, params, premium)
            if project:
                out.setdefault(c, {})[kind] = {"inputs": project, "lines": proforma.pencil(project)}
    return out


def pencil_share(projects, kind, weights):
    """The share of homes in counties where the typical project of one kind pencils.

    Args:
        projects: What typical_projects returned.
        kind: A building type.
        weights: {county code: weight}, such as homes or permits.

    Returns:
        The weighted share from 0 to 1, or None if no priced county has weight.
    """
    priced = {c: p[kind]["lines"]["pencils"] for c, p in projects.items() if kind in p and weights.get(c)}
    total = sum(weights[c] for c in priced)
    return sum(weights[c] for c, ok in priced.items() if ok) / total if total else None
