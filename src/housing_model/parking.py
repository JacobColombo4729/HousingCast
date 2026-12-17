"""The parking reform: what dropping parking minimums saves a builder, and the units that saving adds.

Rules fixed in advance (config/preregistration.yaml, PARKING-REDUCTION and its two amendments, 2026-12-16):

  share dropped   each place's reduction in spaces built against its former minimum (an increase counts as
                  0), its 10th, 50th and 90th percentiles over the places, divided by the ratio of reductions
                  in core areas to those elsewhere (parking_share_dropped in config/parameters.yaml).
  spaces          what each city requires per unit, by building type, from its code (the state pack's
                  local_parking); a county takes the mean of its cities (central), the lowest (low) and the
                  highest (high), as fees.county_fee combines city fees. Where a state law caps the
                  requirement for small buildings near downtown (Arizona's HB 2721), low is the cap, high the
                  city's figure, and central the city's figure weighted by the share of the city covered.
  cost per space  low and central: the land under a surface space at the county's land value per square
                  foot; high: an above-ground structured space at the state pack's figure.
  saving          spaces x share dropped x cost per space, per unit; houses are left out.
  added units     the baseline's units of each type x the supply response x saving / that type's price, the
                  fee cut's arithmetic (scenarios.cost_cut_homes); no share goes into land prices.
"""

import numpy as np

from . import scenarios

CASES = ("low", "central", "high")
KINDS = ("2", "3-4", "5+")


def share_dropped(changes, core_ratio, leave_out=()):
    """The share of required spaces builders drop, low, central and high (PARKING-REDUCTION rule).

    Args:
        changes: {place: percent change in spaces built against the former minimum}, e.g. {"Seattle": -40}.
        core_ratio: How much larger reductions are in core areas than elsewhere (1.7).
        leave_out: Places to leave out, for the check without one of them.

    Returns:
        {"low": share, "central": share, "high": share}, each from 0 to 1.
    """
    reductions = [max(0.0, -change) / 100 for place, change in changes.items() if place not in leave_out]
    if not reductions:
        raise ValueError("no places left")
    p10, p50, p90 = np.percentile(reductions, [10, 50, 90])
    return {"low": p10 / core_ratio, "central": p50 / core_ratio, "high": p90 / core_ratio}


def city_spaces(city, kind, case, coverage=0.0, cap=None):
    """Spaces one city requires per unit for a building type, in one case.

    Args:
        city: The city's entry in the pack's local_parking: {kind: spaces or [low, central, high]}, and
            "capped": the building types a state cap reaches in this city.
        kind: "2", "3-4" or "5+".
        case: "low", "central" or "high".
        coverage: The share of the city the cap reaches (an upper bound in Arizona).
        cap: Spaces per unit the state allows a city to require where the cap applies, or None.

    Returns:
        Spaces per unit.
    """
    value = city[kind]
    low, central, high = value if isinstance(value, (list, tuple)) else (value, value, value)
    figure = {"low": low, "central": central, "high": high}[case]
    if cap is None or kind not in city.get("capped", ()):
        return figure
    if case == "low":
        return min(cap, figure)
    if case == "central":
        return coverage * min(cap, central) + (1 - coverage) * central
    return figure


def county_spaces(local_parking, county, kind, case, coverage=None):
    """Spaces a county requires per unit: its cities combined as fees.county_fee combines city fees.

    Args:
        local_parking: The state pack's local_parking.
        county: Three-digit county code.
        kind: "2", "3-4" or "5+".
        case: "low", "central" or "high".
        coverage: {city key: share of the city the state cap reaches}.

    Returns:
        Spaces per unit, or None when no city's code stands for the county.
    """
    names = (local_parking.get("counties") or {}).get(county)
    if not names:
        return None
    cap = local_parking.get("state_cap")
    each = [city_spaces(local_parking["cities"][n], kind, case, (coverage or {}).get(n, 0.0),
                        cap["spaces"] if cap else None) for n in names]
    return min(each) if case == "low" else max(each) if case == "high" else sum(each) / len(each)


def cost_per_space(case, land_per_square_foot, square_feet_per_space, structured):
    """What a builder spends on one required space: the land under a surface space, or a structured one.

    Args:
        case: "low", "central" or "high".
        land_per_square_foot: The county's land value per square foot.
        square_feet_per_space: Land per surface space, aisles included.
        structured: An above-ground structured space (the high case).

    Returns:
        Dollars per space.
    """
    return structured if case == "high" else land_per_square_foot * square_feet_per_space


def county_result(units_by_kind, prices, spaces, share, cost, response):
    """Saving per unit and added units for one county in one case, by building type.

    Args:
        units_by_kind: {kind: units the baseline expects over the horizon}.
        prices: {kind: a new unit's price} (projects.prices_by_type).
        spaces: {kind: spaces required per unit}.
        share: The share of required spaces dropped.
        cost: Dollars per space.
        response: The supply response to cost.

    Returns:
        {kind: {"units": ..., "spaces": ..., "saving": ..., "price": ..., "added": ...}} for each kind
        with units, a price and a requirement.
    """
    out = {}
    for kind in KINDS:
        units, price, need = units_by_kind.get(kind, 0.0), prices.get(kind), spaces.get(kind)
        if not units or price is None or price != price or need is None:
            continue
        saving = need * share * cost
        out[kind] = {"units": units, "spaces": need, "saving": saving, "price": price,
                     "added": scenarios.cost_cut_homes(units, saving, price, response)}
    return out
