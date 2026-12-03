"""Turns a reform into added homes permitted over five years, and into the legislator's and developer's returns.

D-132 sets the method; every number comes from config/parameters.yaml or the caller. Two kinds of
scenario:

  newly allowed homes  (ADUs, SCN-1; 2-6 homes on single-family lots, SCN-2): single-family homes the
                       reform newly reaches x the yearly uptake rate per 1,000 x the ramp, summed over the
                       horizon. A county where the typical project pays for itself (D-128) gets the
                       central rate, one where it falls short the low rate (D-133).
  a cost cut           (fees, SCN-5): the baseline's permits x the supply response x the saving as a share
                       of a new home's price. Published supply elasticities describe the housing stock over
                       decades; applying them to yearly permits for five years is a short-run translation,
                       stated as an assumption (D-132, R43, R44).

Nothing here names a state; results are by county and add up to the state (D-136).
"""


def ramp(first_year_share, horizon, full_by_year=4):
    """The share of the full yearly uptake reached in each year after a reform (D-133).

    Args:
        first_year_share: The share reached in year one (uptake_ramp_first_year_share).
        horizon: Years modelled.
        full_by_year: The year the full rate is reached; equal steps between.

    Returns:
        A list of shares, one per year.
    """
    if not 0 < first_year_share <= 1:
        raise ValueError("first_year_share must be above 0 and at most 1")
    steps = max(full_by_year - 1, 1)
    return [min(1.0, first_year_share + (1 - first_year_share) * (year - 1) / steps) for year in range(1, horizon + 1)]


def uptake_rate(pays_for_itself, setting):
    """The uptake rate a county gets: central where the typical project pays for itself, else low (D-132).

    Args:
        pays_for_itself: True, False, or None when there is no result (the county lacks the data to test it) (low is used, the cautious
            choice, and the caller flags the county).
        setting: The parameter entry ({"value", "low", "high"}).

    Returns:
        New homes a year per 1,000 newly eligible single-family homes.
    """
    return setting["value"] if pays_for_itself is True else setting["low"]


def newly_allowed_homes(eligible_homes, rate_per_1000, shares):
    """Added homes built over the horizon where a reform newly allows a home type.

    Args:
        eligible_homes: Single-family homes the reform newly reaches.
        rate_per_1000: Homes a year per 1,000 eligible homes, once uptake has built up.
        shares: The ramp (ramp()).

    Returns:
        Homes over the horizon.
    """
    return eligible_homes * rate_per_1000 / 1000 * sum(shares)


def cost_cut_homes(baseline_homes, saving, price, response):
    """Added homes permitted over the horizon when a cost falls (D-132).

    Args:
        baseline_homes: Homes the baseline expects over the horizon.
        saving: Dollars saved per home.
        price: A new home's price.
        response: Percent change in permits per percent change in what a builder earns over cost.

    Returns:
        Added homes over the horizon.
    """
    if price <= 0:
        raise ValueError("price must be positive")
    return baseline_homes * response * saving / price


def property_taxes(homes, value_per_home, rate):
    """Property taxes a year the added homes add back, once built (gross, at least: D-129).

    Args:
        homes: Added homes.
        value_per_home: Each home's value.
        rate: The county's effective rate (its state's where flagged or unreliable, D-135).

    Returns:
        Dollars a year.
    """
    return homes * value_per_home * rate


def state_total(county_rows, key):
    """A state's figure as the sum of its counties' (D-136).

    Args:
        county_rows: One dict per county.
        key: The figure to add.

    Returns:
        The sum, skipping counties without the figure.
    """
    return sum(row[key] for row in county_rows if row.get(key) is not None)


def weighted_median(values, weights):
    """The median of values, each counted by its weight; missing values and weights are skipped.

    Args:
        values: Numbers (None or NaN skipped).
        weights: Matching weights, such as eligible homes.

    Returns:
        The weighted median, or None if nothing is left.
    """
    data = sorted((v, w) for v, w in zip(values, weights) if v == v and v is not None and w == w and w and w > 0)
    total, running = sum(w for _, w in data), 0
    for v, w in data:
        running += w
        if running >= total / 2:
            return v
    return None


def scenario_homes(eligible_homes, pays_for_itself, setting, shares):
    """Added homes where a reform newly allows a home type, by whether the typical project pays (D-132).

    Where it pays, the central rate builds up along the ramp. Where it does not (or has no result),
    the low rate is already an early-year level, so it is held flat, not ramped again.

    Args:
        eligible_homes: Single-family homes the reform newly reaches.
        pays_for_itself: True, False or None.
        setting: The uptake parameter ({"value", "low", "high"}).
        shares: The ramp (ramp()).

    Returns:
        Homes over the horizon.
    """
    if pays_for_itself is True:
        return newly_allowed_homes(eligible_homes, setting["value"], shares)
    return newly_allowed_homes(eligible_homes, setting["low"], [1.0] * len(shares))


def scenario_homes_high(eligible_homes, pays_for_itself, setting, shares):
    """The high case of scenario_homes (D-158): the high rate where the typical project pays, the low rate elsewhere.

    The same rule as the central case, so the range moves only the rate, not which counties build.

    Args:
        eligible_homes: Single-family homes the reform newly reaches.
        pays_for_itself: True, False or None.
        setting: The uptake parameter ({"value", "low", "high"}).
        shares: The high case's ramp (ramp()).

    Returns:
        Homes over the horizon.
    """
    return scenario_homes(eligible_homes, pays_for_itself, {"value": setting["high"], "low": setting["low"]}, shares)


def net_public_cost_of_fee_cut(baseline_homes, extra_homes, saving, fee_still_paid=None):
    """Fees the public forgoes over the horizon, net (D-132).

    The cut forgoes the saving on every home the baseline expects; the added homes would not exist
    without the cut and still pay the rest of the fee, which offsets part of it.

    Args:
        baseline_homes: Homes the baseline expects over the horizon.
        extra_homes: Homes the cut adds.
        saving: Dollars cut per home.
        fee_still_paid: Dollars each home still pays after the cut; the saving when None (a half cut,
            the challenge's benchmark).

    Returns:
        Dollars.
    """
    still = saving if fee_still_paid is None else fee_still_paid
    return saving * baseline_homes - still * extra_homes



def fee_cut_under_other_baseline(counties, other_baseline, saving, fee_still_paid):
    """The fee cut's results if the baseline came from another method (Research Table 8, notebook 14; review M3).

    The fee cut's added units scale with each county's baseline (cost_cut_homes() is linear in it), so each county's
    added units are rescaled by its baseline under the other method over its baseline under the one used.

    Args:
        counties: {county: (baseline over the horizon, the fee cut's added units)} under the method used.
        other_baseline: {county: baseline over the horizon} under the other method (missing counties count as 0).
        saving: Dollars cut per home.
        fee_still_paid: Dollars each added home still pays.

    Returns:
        A dict with "baseline", "added", "public_cost" and "cost_per_added" (gross of what is paid back).
    """
    base = sum(other_baseline.get(c, 0.0) for c in counties)
    added = sum(homes * other_baseline.get(c, 0.0) / b for c, (b, homes) in counties.items() if b)
    public = net_public_cost_of_fee_cut(base, added, saving, fee_still_paid)
    return {"baseline": base, "added": added, "public_cost": public, "cost_per_added": public / added if added else None}
