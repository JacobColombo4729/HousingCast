"""What a city charges a new home in fees, by the Handbook's four categories, and the "after fees" line (D-150).

Background: the challenge's fee scenario cuts "total development fees (planning, environmental review,
building, and impact fees)" and fixes them at $50,000 a home. What Arizona cities charge is less and varies
by category (E1, planning/plan_v5/notes/2026-11-21_E1_fee_split_phoenix.md). The ADU and 2-6 home results
are measured before fees (D-128); this module prices the fees those projects would pay, so an "after fees"
line can stand beside them without changing them.

Arizona's Laws 2026, chapter 121 (HB 2946, effective September 12, 2026) caps what a city may charge an
accessory dwelling unit (A.R.S. 9-463.05(U)): water and wastewater fees at the ADU's incremental demand,
other development fees at the lesser of 25% of the total development fees or the share a single-family home
pays for the same services. Mesa charges its water and wastewater capacity fee only on a new or upsized
meter (Ordinance 5970, sec. C and K), so an ADU on the house's meter pays none there.

A city's fees come from the state pack's local_fees (config/states/AZ.yaml): each category as
[low, central, high]; building fees as a share of construction value, since permits are priced by valuation.
Nothing here names a state or city.
"""

CASES = ("low", "central", "high")
ADU_OTHER_CAP = 0.25   # A.R.S. 9-463.05(U)(2), Laws 2026, ch. 121


def house_fees(city, construction, case="central"):
    """The fees a new house pays in one city, by category.

    Args:
        city: One city from local_fees: water_sewer, other_development, building_share, environmental,
            planning, each [low, central, high].
        construction: The house's construction value (what building permits are priced on).
        case: "low", "central" or "high".

    Returns:
        {"impact": water and sewer plus other development fees, "water_sewer": ..., "other": ...,
         "building": ..., "environmental": ..., "planning": ..., "total": ...}.
    """
    i = CASES.index(case)
    water, other = city["water_sewer"][i], city["other_development"][i]
    out = {"water_sewer": water, "other": other, "impact": water + other,
           "building": city["building_share"][i] * construction,
           "environmental": city["environmental"][i], "planning": city["planning"][i]}
    out["total"] = out["impact"] + out["building"] + out["environmental"] + out["planning"]
    return out


def adu_fees(city, adu_construction, demand_share, case="central"):
    """The fees an ADU pays in one city under Laws 2026, ch. 121's cap, by category.

    Water and wastewater: the ADU's incremental demand, taken as demand_share of a house's fee, or none
    where the city charges only a new or upsized meter (shared_meter_pays_water_sewer false). Low assumes
    the ADU shares the house's meter and pays none. Other development fees: the lesser of 25% of a house's
    development fees and the house's own other fees. Building fees by the ADU's valuation; an ADU sits on
    an existing lot, so planning and environmental review are none except in the high case.

    Args:
        city: One city from local_fees.
        adu_construction: The ADU's construction value.
        demand_share: Its water and sewer demand over a house's (an assumption; D-150).
        case: "low", "central" or "high".

    Returns:
        The same keys as house_fees.
    """
    i = CASES.index(case)
    house_water, house_other = city["water_sewer"][i], city["other_development"][i]
    free_on_shared_meter = city.get("shared_meter_pays_water_sewer") is False
    water = 0.0 if (case == "low" or free_on_shared_meter) else house_water * demand_share
    other = min(ADU_OTHER_CAP * (house_water + house_other), house_other)
    out = {"water_sewer": water, "other": other, "impact": water + other,
           "building": city["building_share"][i] * adu_construction,
           "environmental": city["environmental"][i] if case == "high" else 0.0,
           "planning": city["planning"][i] if case == "high" else 0.0}
    out["total"] = out["impact"] + out["building"] + out["environmental"] + out["planning"]
    return out


def small_building_fees(city, construction_per_home, homes, case="central"):
    """Fees per home in a building of 2-6 homes in one city.

    Each home pays a house's water, sewer and other development fees (a separate meter each: sharing a
    larger meter costs as much, since meter fees rise with capacity); building fees by each home's
    valuation; a building's planning and environmental fees are shared among its homes.

    Args:
        city: One city from local_fees.
        construction_per_home: Construction value per home.
        homes: Homes in the building.
        case: "low", "central" or "high".

    Returns:
        The same keys as house_fees, per home.
    """
    out = house_fees(city, construction_per_home, case)
    out["environmental"] /= homes
    out["planning"] /= homes
    out["total"] = out["impact"] + out["building"] + out["environmental"] + out["planning"]
    return out


def county_cities(local_fees, county):
    """The cities whose fees stand for a county: those listed for it, or every city (D-150)."""
    names = local_fees.get("counties", {}).get(county) or list(local_fees["cities"])
    return [local_fees["cities"][n] for n in names]


def county_fee(local_fees, county, price, case="central"):
    """One fee for a county from its cities: the lowest in the low case, the highest in the high, else the mean.

    Args:
        local_fees: The state pack's local_fees.
        county: Three-digit county code.
        price: A function city -> total fees (for example lambda c: adu_fees(c, cost, share, case)["total"]).
        case: "low", "central" or "high".

    Returns:
        Dollars, or None when the pack has no local fees.
    """
    if not local_fees:
        return None
    totals = [price(c) for c in county_cities(local_fees, county)]
    return min(totals) if case == "low" else max(totals) if case == "high" else sum(totals) / len(totals)


def absorbed_share(by_category, land_shares):
    """The share of a fee saving that goes into land prices, weighted by how much each category is.

    Args:
        by_category: {category: dollars}, such as house_fees' water_sewer, other, building, environmental, planning.
        land_shares: {category: share of that category's saving taken by higher land prices}.

    Returns:
        A share from 0 to 1; 0 when there are no fees.
    """
    total = sum(by_category[k] for k in land_shares)
    return sum(by_category[k] * land_shares[k] for k in land_shares) / total if total else 0.0


def interest_cost(amount, annual_rate, months):
    """Simple interest on an amount held for some months: what paying later saves, or waiting costs.

    Used for paying fees at the certificate of occupancy instead of at the permit (Laws 2026, ch. 121)
    and for the carrying cost of land during review.
    """
    return amount * annual_rate * months / 12
