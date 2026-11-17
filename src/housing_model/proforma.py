"""Works out whether one housing project pays for itself ("pencils"), line by line.

A builder goes ahead when what the finished homes are worth covers what they cost, with enough left
over to justify the risk. This module adds up one project's costs (land, construction, parking, fees
and soft costs such as design, permits and financing), compares them with the homes' value, and says
whether the margin clears the return a builder needs. It also gives the value per home at which the
project would just pencil, which the project view turns into a rent or price against local incomes.

It is written for one project's inputs on purpose (D-111): the model calls it with a typical project
for each building type and county, and after the competition a developer can call it with their own
numbers. Every input comes from the caller; nothing here is specific to a state.
"""

FIELDS = (
    "homes", "home_square_feet", "construction_cost_per_square_foot", "land_cost", "fees_per_home",
    "parking_spaces_per_home", "parking_cost_per_space", "soft_cost_share", "value_per_home", "required_margin",
)


def pencil(project):
    """Price one project and say whether it pencils.

    Args:
        project: A dict with every key in FIELDS. soft_cost_share is soft costs as a share of the
            total cost (for example 0.3); required_margin is the profit on cost a builder needs
            (for example 0.15).

    Returns:
        A dict of every cost and revenue line, the margin, whether it pencils, and the value per
        home at which it would just pencil.

    Raises:
        ValueError: If an input is missing or the soft cost share is not below 1.
    """
    missing = [f for f in FIELDS if f not in project]
    if missing:
        raise ValueError("missing inputs: " + ", ".join(missing))
    if not 0 <= project["soft_cost_share"] < 1:
        raise ValueError("soft_cost_share must be at least 0 and below 1")
    homes = project["homes"]
    land = project["land_cost"]
    construction = homes * project["home_square_feet"] * project["construction_cost_per_square_foot"]
    parking = homes * project["parking_spaces_per_home"] * project["parking_cost_per_space"]
    fees = homes * project["fees_per_home"]
    # Soft costs are a share of the whole budget, so they are grossed up from the other costs.
    hard_and_land = land + construction + parking + fees
    soft = hard_and_land * project["soft_cost_share"] / (1 - project["soft_cost_share"])
    total_cost = hard_and_land + soft
    total_value = homes * project["value_per_home"]
    margin = total_value / total_cost - 1
    break_even = total_cost * (1 + project["required_margin"]) / homes
    return {
        "land": land, "construction": construction, "parking": parking, "fees": fees, "soft_costs": soft,
        "total_cost": total_cost, "total_value": total_value, "margin": margin,
        "pencils": margin >= project["required_margin"], "break_even_value_per_home": break_even,
    }


def with_changes(project, **changes):
    """Return a copy of a project with some inputs changed, such as a policy's lower fees."""
    changed = dict(project)
    changed.update(changes)
    return changed
