"""Builds the typical project for each building type in each county, and prices it with the pro forma.

The cost engine asks one question per county and building type: does a typical new project pay for
itself? This module turns free national data into that typical project's inputs (land, construction,
fees, soft costs and what the homes are worth) and runs it through proforma.pencil. The policy view
uses the result to scale scenarios; the project view shows it line by line (D-111).

Where each input comes from (notebook 5, D-119):
  construction  the value builders declare per home on Census permits (county files), over FHFA's
                typical floor area, so a cost per square foot;
  land          FHFA's typical lot times the county's land value per square foot;
  value         a new house: anchored to actual sales (D-127, anchored_value); a home in a 2-6 home
                building: the value lenders relied on (HMDA, D-130, lender_values_by_size);
  fees          the challenge's benchmark from the state pack's fee_cut settings (one setting);
  soft costs and the margin a builder needs come from config/parameters.yaml.

Whether a project pays for itself is tested with each builder's costs and the return that builder needs (D-128): the room it leaves for fees, soft
costs and return, in dollars per home. The old new-home premium (new_home_premium) is kept only for the
design mockups; the cost engine does not use it.

Every input comes from the caller as plain numbers; nothing here names a state.
"""

from collections import defaultdict

from housing_model import proforma

KINDS = ("single_family",)   # the pro forma's typical house; ADUs and 2 to 6 homes are priced by adu_loan_room and small_building_rooms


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
    """How much more a new home sells for than the typical existing home (design mockups only).

    Superseded in the cost engine by anchored_value (D-127): pooling states overvalued Maricopa's new
    homes by 37% (notebook 5).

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


def typical_project(kind, county, params, premium=None, fee=None):
    """The inputs of a typical new project of one kind in one county, or None if an input is missing.

    Args:
        kind: A building type in KINDS.
        county: The county's data: declared_per_home ({building type: dollars}), home_sqft and
            lot_sqft (FHFA), land_per_sqft (FHFA), and new_home_value (anchored_value) or, for the
            design mockups only, median_value (ACS) to be multiplied by premium.
        params: config/parameters.yaml, as settings.load_parameters returns it.
        premium: The old new-home premium, used only when the county has no new_home_value.
        fee: Fees per home, the state pack's fee_cut benchmark_fee.

    Returns:
        A dict of proforma.FIELDS, or None when the county lacks a needed input.

    Raises:
        ValueError: If kind is not in KINDS.
    """
    if kind not in KINDS:
        raise ValueError(f"unknown building type: {kind}")
    if fee is None:
        raise ValueError("fee is required: the state pack's fee_cut benchmark_fee")
    declared = (county.get("declared_per_home") or {}).get("1")
    value = county.get("new_home_value") or (county.get("median_value") or 0) * (premium or 0)
    needed = (declared, county.get("home_sqft"), county.get("lot_sqft"), county.get("land_per_sqft"), value)
    if not all(needed):
        return None
    return {
        "homes": 1, "home_square_feet": county["home_sqft"],
        "construction_cost_per_square_foot": declared / county["home_sqft"],
        "land_cost": county["lot_sqft"] * county["land_per_sqft"],
        "fees_per_home": fee,
        "parking_spaces_per_home": 0, "parking_cost_per_space": 0,   # a house's own driveway or garage is in its construction value
        "soft_cost_share": params["soft_cost_share_single_family"]["value"],
        "value_per_home": value,
        "required_margin": params["required_margin"]["value"],
    }


def typical_projects(counties, params, premium=None, fee=None):
    """Price every county's typical project of every kind.

    Args:
        counties: {county code: county data, as typical_project takes it}.
        params: config/parameters.yaml.
        premium: The old new-home premium (design mockups only).
        fee: Fees per home (the state pack's fee_cut benchmark_fee).

    Returns:
        {county code: {kind: {"inputs": the project, "lines": proforma.pencil's result}}}; a county
        or kind missing an input is left out.
    """
    out = {}
    for c, county in counties.items():
        for kind in KINDS:
            project = typical_project(kind, county, params, premium, fee)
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


def anchored_value(division_sale, county_new_value, division_new_average):
    """A new house's value in a county, anchored to actual sales (D-127).

    Args:
        division_sale: The Survey of Construction's weighted median sale price of new single-family
            homes in the state's Census division.
        county_new_value: The county's ACS median value of owner-occupied homes built since 2020 (or its
            fallback: the median of all homes times the state's new-to-all ratio, notebook 5).
        division_new_average: The division's average of that ACS value, weighted by new owner homes.

    Returns:
        The division's sale price scaled by how the county's new homes compare with the division's.
    """
    if not division_new_average:
        raise ValueError("the division's average ACS new-home value is needed")
    return division_sale * county_new_value / division_new_average


def soft_costs(hard_costs, share):
    """Soft costs (design, permits, financing, overhead) when they are a share of total cost.

    Args:
        hard_costs: Land, construction and fees.
        share: Soft costs as a share of the total (config/parameters.yaml soft_cost_share).

    Returns:
        The soft costs in dollars.
    """
    if not 0 <= share < 1:
        raise ValueError("share must be at least 0 and below 1")
    return hard_costs * share / (1 - share)


def price_at_least_cost(value, land, construction, soft_share):
    """A new house's price for the fee cut's response: its estimated value, but never below its cost (D-144).

    Where builders keep building, a new house sells for at least what it costs: land, construction and
    soft costs. An estimated value below that is a measurement problem (in rural counties the owners'
    estimates behind it run low), and dividing a fee saving by it overstates the saving's share of the
    price: Apache County's $25,000 saving on a $76,800 value read as a 33% cut.

    Args:
        value: The estimated value of a new house (anchored_value()).
        land: The lot's value.
        construction: The declared construction cost.
        soft_share: Soft costs as a share of total cost for a production house.

    Returns:
        The larger of the value and land + construction + soft costs.
    """
    cost = land + construction + soft_costs(land + construction, soft_share)
    return max(value, cost)


def prices_by_type(house_price, values_by_size, lot_value, construction_per_house, ratio_by_size, apartment_construction,
                   small_soft_share, value_factor=1.0, apartment_margin=0.0):
    """A new home's price in each Census building type, for the fee cut's response (D-145).

    The fee cut saves the same dollars on every home, so its share of the price, and the response, is
    larger for a home in a smaller or cheaper building. Each type's price is its value, never below its cost
    to build (D-144): a house its own price; a home in a 2-unit or 3-4 unit building the lenders' value per
    home (raised by value_factor, as for the 2-6 scenario) or, without one, its cost; a home in a building of
    5 or more its cost to build, declared construction per home plus soft costs, raised by the margin a builder
    needs (no value source for apartments, and the land under one is not measured, so this price is still a
    floor).

    Args:
        house_price: A new house's price (price_at_least_cost()).
        values_by_size: {homes: lenders' value per home} for 2 to 4 homes; may be empty.
        lot_value: The typical single-family lot, shared among the homes on it.
        construction_per_house: Declared construction value of a new house.
        ratio_by_size: {homes: cost per home over a house's} for 2 to 4 homes.
        apartment_construction: Declared construction value per home in buildings of 5 or more.
        small_soft_share: Soft costs as a share of total cost for small buildings and apartments.
        value_factor: Multiplies the lenders' values (1 + share of the new-unit premium).
        apartment_margin: The margin a builder needs over cost (config/parameters.yaml required_margin).

    Returns:
        {"1": price, "2": price, "3-4": price, "5+": price}; a type without the data it needs is left out.
    """
    def small(homes):
        hard = lot_value / homes + construction_per_house * ratio_by_size[homes]
        cost = hard + soft_costs(hard, small_soft_share)
        value = values_by_size.get(homes)
        return cost if value is None or value != value else max(value * value_factor, cost)

    prices = {"1": house_price}
    if lot_value == lot_value and construction_per_house == construction_per_house:
        prices["2"] = small(2)
        prices["3-4"] = (small(3) + small(4)) / 2
    if apartment_construction == apartment_construction and apartment_construction:
        prices["5+"] = (apartment_construction + soft_costs(apartment_construction, small_soft_share)) * (1 + apartment_margin)
    return prices


def income_value(monthly_rent, vacancy, operating, tax_rate, cap_rate):
    """What an investor pays for a rental home: its net income a year divided by the cap rate (notebook 16).

    Property taxes are charged on the value itself, so they join the cap rate in the divisor:
    value = (rent x 12 x (1 - vacancy) - operating costs) / (cap rate + tax rate).

    Args:
        monthly_rent: Rent a month, without utilities.
        vacancy: The share of the year it is empty.
        operating: Operating costs a year, excluding property taxes.
        tax_rate: The county's effective property tax rate.
        cap_rate: Net income over price that investors accept, such as 0.055.

    Returns:
        The value in dollars (0 when costs exceed income).
    """
    if cap_rate + tax_rate <= 0:
        raise ValueError("cap rate plus tax rate must be positive")
    return max(monthly_rent * 12 * (1 - vacancy) - operating, 0.0) / (cap_rate + tax_rate)


def blended_price(baseline_by_type, prices):
    """One price for a county's mix of building types, so the fee cut's homes add up exactly (D-145).

    Added homes in each type are baseline × response × saving ÷ that type's price; their sum equals the
    county's whole baseline × response × saving ÷ this price (the baseline-weighted harmonic mean). Its
    property taxes also come out right: added homes × this price = response × saving × baseline, as the sum
    over types gives. A type without a price uses the house's.

    Args:
        baseline_by_type: {type: homes the baseline expects}.
        prices: {type: price} from prices_by_type(); must include "1".

    Returns:
        The blended price, or the house's price when the baseline is empty.
    """
    total = sum(baseline_by_type.values())
    weighted = sum(homes / prices.get(kind, prices["1"]) for kind, homes in baseline_by_type.items() if homes)
    return total / weighted if weighted else prices["1"]


def lender_values_by_size(loans, county, state, sizes=(2, 3, 4), min_loans=100, state_scale=1.0):
    """Value per home of investor-owned small buildings, by building size, from lenders' values (D-130).

    Args:
        loans: HMDA records as dicts with county_code (5 digits), state_code, homes (2, 3 or 4),
            occupancy_type ("3" is an investor) and property_value.
        county: The county's 5-digit code.
        state: The state's abbreviation (the fallback).
        sizes: Building sizes to value.
        min_loans: Loans of a size a county needs to use its own; otherwise the state's.
        state_scale: Multiplies the state's value when a county falls back to it: the county's median
            home value over the state's (D-137), so a cheaper county's small buildings are worth less.

    Returns:
        {size: {"value": median value per home, "loans": count, "from": "county" or "state"}}; a size
        with no loans anywhere in the state is left out.
    """
    def median(values):
        values = sorted(values)
        n = len(values)
        return values[n // 2] if n % 2 else (values[n // 2 - 1] + values[n // 2]) / 2

    out = {}
    for size in sizes:
        own = [l["property_value"] / size for l in loans if l["county_code"] == county and l["homes"] == size
               and l["occupancy_type"] == "3" and l["property_value"]]
        used, source = (own, "county") if len(own) >= min_loans else (
            [l["property_value"] / size for l in loans if l["state_code"] == state and l["homes"] == size
             and l["occupancy_type"] == "3" and l["property_value"]], "state")
        if used:
            out[size] = {"value": median(used) * (state_scale if source == "state" else 1.0), "loans": len(used), "from": source}
    return out


def extend_by_trend(values_by_size, sizes=(5, 6)):
    """Bracket the value per home of 5 and 6 home buildings from the trend across 2, 3 and 4 (D-130).

    HMDA reports 5-24 home buildings without their number of homes, so 5 and 6 cannot be measured.
    The low end continues value = a + b / homes fitted to the measured sizes; the high end is the
    largest measured size's value. Nothing guarantees the trend continues (expert question 2).

    Args:
        values_by_size: {homes: value per home} for at least two sizes.
        sizes: The sizes to bracket.

    Returns:
        {size: (low, high)}.
    """
    xs = [1 / h for h in values_by_size]
    ys = list(values_by_size.values())
    if len(xs) < 2:
        raise ValueError("at least two measured sizes are needed")
    mean_x, mean_y = sum(xs) / len(xs), sum(ys) / len(ys)
    b = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, ys)) / sum((x - mean_x) ** 2 for x in xs)
    a = mean_y - b * mean_x
    high = values_by_size[max(values_by_size)]
    return {h: (min(a + b / h, high), high) for h in sizes}


def adu_loan_room(monthly_rent, vacancy, operating, tax_rate, construction, mortgage_rate, years=30):
    """The homeowner's test for an ADU (D-128): the loan its rent can carry, less what it costs to build.

    Args:
        monthly_rent: Contract rent a month (utilities out).
        vacancy: The share of the year it is empty.
        operating: Operating costs a year, excluding property taxes.
        tax_rate: The county's effective property tax rate, charged on the construction cost.
        construction: What the ADU costs to build.
        mortgage_rate: The yearly loan rate.
        years: The loan's term.

    Returns:
        {"net_rent": a year, "loan_carried": dollars, "room": loan carried less construction}.
    """
    net = monthly_rent * 12 * (1 - vacancy) - operating - tax_rate * construction
    monthly = mortgage_rate / 12
    loan = net / 12 * (1 - (1 + monthly) ** -(years * 12)) / monthly
    return {"net_rent": net, "loan_carried": loan, "room": loan - construction}


def small_building_rooms(values_by_size, lot_value, construction_per_house, ratio_by_size, soft_share, value_factor=1.0):
    """Room per home in a 2-6 home building, by size, after land, construction and soft costs (D-128, D-130).

    Args:
        values_by_size: {homes: value per home} (lender_values_by_size, extend_by_trend).
        lot_value: The typical lot, shared among the homes.
        construction_per_house: Declared construction value of a new house.
        ratio_by_size: {homes: cost per home over a house's} (small_building_ratios).
        soft_share: Soft costs as a share of total cost.
        value_factor: Multiplies the value, for a new building (1 + share of the new-unit premium).

    Returns:
        {homes: room per home in dollars}.
    """
    rooms = {}
    for homes, value in values_by_size.items():
        hard = lot_value / homes + construction_per_house * ratio_by_size[homes]
        rooms[homes] = value * value_factor - hard - soft_costs(hard, soft_share)
    return rooms


def homes_that_fit(lot_sqft, floor_area_ratio, home_sqft, most=6):
    """How many homes of a given size fit on a lot under a floor area ratio cap, up to the law's limit.

    The floor area ratio (FAR) is a building's total floor area over its lot's area, so a cap allows
    lot area x FAR of floor. Used by the Simulator's floor area ratio dial for 2-6 homes per lot.

    Args:
        lot_sqft: The typical lot's area in square feet (FHFA).
        floor_area_ratio: The cap; None means no cap.
        home_sqft: Floor area per home (config/parameters.yaml middle_housing_home_square_feet).
        most: The most homes the law allows per lot.

    Returns:
        Whole homes that fit, from 0 to most. With no cap, or without a lot size, most.
    """
    if floor_area_ratio is None or not lot_sqft or not home_sqft:
        return most
    return max(0, min(most, int(lot_sqft * floor_area_ratio // home_sqft)))


def small_building_ratios(rows, state_fips, min_homes=500, kinds=("2", "3-4")):
    """Cost per home in 2-unit and 3-4 unit buildings over a one-unit home's, for a state (D-131).

    Each year's ratio is declared value per home over that of one-unit homes; the median year is used.
    A state that permitted fewer than min_homes of a type over the years uses the national figure.

    Args:
        rows: County permit rows for every state (read_county_files(folder, None)).
        state_fips: The state's two-digit code.
        min_homes: Homes of a type a state needs to use its own ratio.
        kinds: The building types to compute; "5+" gives apartments' ratio for the fee cut's prices (D-145).

    Returns:
        {"2": ratio, "3-4": ratio, "from": {"2": "state" or "national", "3-4": ...}}, one entry per kind.
    """
    def by_year(selected):
        sums = defaultdict(lambda: defaultdict(lambda: [0.0, 0]))
        for r in selected:
            pair = sums[r["year"]][r["type"]]
            pair[0] += r["value"]
            pair[1] += r["units"]
        return sums

    def median(values):
        values = sorted(values)
        n = len(values)
        return values[n // 2] if n % 2 else (values[n // 2 - 1] + values[n // 2]) / 2

    out, source = {}, {}
    national, state = by_year(rows), by_year([r for r in rows if r["state_fips"] == state_fips])
    for kind in kinds:
        homes = sum(state[y][kind][1] for y in state)
        use = state if homes >= min_homes else national
        ratios = [(use[y][kind][0] / use[y][kind][1]) / (use[y]["1"][0] / use[y]["1"][1])
                  for y in use if use[y][kind][1] and use[y]["1"][1]]
        out[kind], source[kind] = median(ratios), "state" if use is state else "national"
    out["from"] = source
    return out

