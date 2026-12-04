"""The building-code test (review E2; notebook 24): 3-6 unit buildings priced at a duplex's construction cost per unit.

A unit in a building of three or more homes usually falls under the commercial building code, and builders declare it
at a higher construction cost per unit than a duplex unit. Arizona's middle-housing law (HB 2721, A.R.S. § 9-462.13)
bars municipalities of 75,000 or more from requiring the commercial code or fire sprinklers for middle housing. These
functions price each size at the duplex's construction cost per unit, with land, value and soft costs unchanged, and
split the drop in margin from a duplex to a triplex into its parts. A test, not a forecast: it assumes all of the
construction jump is the code.
"""

from housing_model import projects


def margins_at_duplex_cost(sizes, soft_share):
    """Each size's margin per unit with construction at the duplex's cost per unit.

    Args:
        sizes: {units: {"value", "land", "construction"}} per unit, with units 2 to 6 (2 required).
        soft_share: Soft costs as a share of total cost (config/parameters.yaml soft_cost_share).

    Returns:
        {units: margin per unit} for every size with a value.
    """
    duplex = sizes[2]["construction"]
    out = {}
    for units, s in sizes.items():
        if s.get("value") is None:
            continue
        hard = s["land"] + duplex
        out[units] = s["value"] - hard - projects.soft_costs(hard, soft_share)
    return out


def drop_parts(two, three, soft_share):
    """Split the change in margin per unit from a duplex to a triplex into value, construction and land.

    Construction and land carry their soft costs, so the three parts add up to the change in margin.

    Args:
        two: The duplex's {"value", "land", "construction"} per unit.
        three: The triplex's, the same keys.
        soft_share: Soft costs as a share of total cost.

    Returns:
        {"drop", "value", "construction", "land"}: the change in margin (negative when the triplex does worse) and
        each part's contribution to it, in dollars per unit.
    """
    k = projects.soft_costs(1.0, soft_share)
    value = three["value"] - two["value"]
    construction = -(three["construction"] - two["construction"]) * (1 + k)
    land = -(three["land"] - two["land"]) * (1 + k)
    return {"drop": value + construction + land, "value": value, "construction": construction, "land": land}
