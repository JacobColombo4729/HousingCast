"""The blind ADU test's prediction for one city (review E1a, BLIND-SCOTTSDALE in config/preregistration.yaml).

The model's ADU reform turns a newly allowed lot into ADUs a year through an uptake rate that builds up over the
first years (scenarios.ramp). The blind test asks whether that machinery, tuned only on Mesa and Tempe, predicts a
city it has not seen. For a city whose ADU law took effect at the start of a year, the first year's added ADUs are its
single-family homes × the uptake rate × the first year's share of the full rate. The uptake rate and the first-year
share are drawn together, as the simulation draws them (simulation.triangle), so the prediction carries an 80% range.
"""

import numpy as np

from housing_model import simulation


def predict_added_adus(single_family, uptake, first_year_share, draws, seed, years=2):
    """Predict the ADUs a newly covered city adds in each of its first years, with an 80% range.

    Args:
        single_family: The city's single-family homes (one-unit detached and attached, ACS).
        uptake: The adu_uptake setting ({"low", "value", "high"}): ADUs a year per 1,000 newly eligible
            single-family homes once uptake has built up.
        first_year_share: The uptake_ramp_first_year_share setting ({"low", "value", "high"}).
        draws: How many simulated runs.
        seed: The random seed, so every run gives the same numbers.
        years: How many first years to predict (the second year is a labelled check, not a test).

    Returns:
        A list, one dict per year, with "central" (every input at its central value) and "p10", "p50", "p90" over the
        runs; year two's share is one step of the four-year ramp above the first (scenarios.ramp).
    """
    rng = np.random.default_rng(seed)
    rate = simulation.triangle(rng, uptake, draws)
    first = simulation.triangle(rng, first_year_share, draws)
    out = []
    for year in range(years):
        share = first + (1 - first) * year / 3
        central_share = first_year_share["value"] + (1 - first_year_share["value"]) * year / 3
        runs = single_family * rate * share / 1000
        p10, p50, p90 = np.percentile(runs, [10, 50, 90])
        out.append({"year": year + 1, "central": single_family * uptake["value"] * central_share / 1000,
                    "p10": float(p10), "p50": float(p50), "p90": float(p90)})
    return out
