"""Uncertainty by simulation: every uncertain input drawn at once, many times (G4, D-161).

The low and high cases set inputs one at a time, or all to one end together, which is less likely than
1 in 10 and gives no stated chance. Here each run draws every uncertain input from its own range, and
each reform's 10th, 50th and 90th percentiles over the runs are its range and middle (80%, D-159).

  measured inputs   a normal curve with the published estimate and interval (the supply response,
                    notebook 21: 0.43, 90% interval 0.32 to 0.54);
  inputs we set     a triangle from the parameter's low, central (the peak) and high values;
  the baseline      one of every state's past five-year forecasts' actual-over-forecast ratios for its
                    total (review M1), drawn at random, so the fee cut carries the baseline's own miss.

One draw per input per run applies statewide: the evidence behind each range is not county by county.
Nothing here names a state; the caller passes the inputs (notebooks/12_scenarios.ipynb).
"""
import math

import numpy as np

from housing_model import scenarios

# A two-sided interval's z score: 90% -> 1.645, 95% -> 1.960 (the normal curve's quantile).
Z = {0.80: 1.2816, 0.90: 1.6449, 0.95: 1.9600}


def normal(rng, setting, interval, n):
    """Draw a measured input from a normal curve: its estimate, with the spread its interval implies.

    Args:
        rng: A numpy Generator.
        setting: The parameter entry ({"value", "low", "high"}), low and high being the interval's ends.
        interval: The interval's coverage (0.90 for a 90% interval).
        n: Draws.

    Returns:
        An array of n draws.
    """
    sd = (setting["high"] - setting["low"]) / 2 / Z[interval]
    return rng.normal(setting["value"], sd, n)


def triangle(rng, setting, n):
    """Draw an input we set (config: judgment) from a triangle: lowest at low, peak at the central value, highest at high.

    Args:
        rng: A numpy Generator.
        setting: The parameter entry ({"value", "low", "high"}).
        n: Draws.

    Returns:
        An array of n draws; the central value every time when low equals high.
    """
    low, mode, high = setting["low"], setting["value"], setting["high"]
    if not low <= mode <= high:
        raise ValueError("a triangle needs low <= value <= high")
    return np.full(n, float(mode)) if low == high else rng.triangular(low, mode, high, n)


def nearest(draws, cases):
    """Snap each draw to the nearest of the cases the model has already computed.

    Args:
        draws: An array of draws.
        cases: {label: value} of the computed cases (for example the value of new housing's three cases).

    Returns:
        An array of labels, one per draw.
    """
    labels, values = list(cases), np.array(list(cases.values()), dtype=float)
    return np.array(labels, dtype=object)[np.abs(np.asarray(draws)[:, None] - values[None, :]).argmin(axis=1)]


def ramp_sums(first_year_share, years_to_full, horizon):
    """The ramp's sum over the horizon for each run's first-year share and years to full effect.

    Returns:
        An array: the sum of scenarios.ramp() per run.
    """
    return np.array([sum(scenarios.ramp(f, horizon, y)) for f, y in zip(first_year_share, years_to_full)])


def uptake_runs(eligible, room, case, rate, low_rate, ramp_sum, horizon):
    """Added homes over the horizon in each run, where a reform newly allows a home type (scenario_homes()).

    In each run, a county builds at that run's rate along that run's ramp where its typical project
    pays for itself in that run's case, and at the low rate held flat elsewhere (D-132, D-133).

    Args:
        eligible: Eligible single-family homes per county (array).
        room: {case label: array of each county's room after costs in that case} (NaN: no result, the county lacks the data to test it).
        case: Each run's case label (nearest()).
        rate: Each run's uptake rate per 1,000 (array).
        low_rate: The low rate (fixed).
        ramp_sum: Each run's ramp sum (ramp_sums()).
        horizon: Years.

    Returns:
        An array of homes, one per run.
    """
    eligible = np.nan_to_num(np.asarray(eligible, dtype=float))
    out = np.zeros(len(case))
    for label, values in room.items():
        runs = case == label
        if not runs.any():
            continue
        pays = np.nan_to_num(np.asarray(values, dtype=float), nan=-1.0) >= 0
        out[runs] = (eligible[pays].sum() * rate[runs] * ramp_sum[runs] + eligible[~pays].sum() * low_rate * horizon) / 1000
    return out


def fee_cut_runs(central_homes, response, central_response, absorbed, central_absorbed, baseline_ratio):
    """Added homes from the fee cut in each run, scaled from its central result (cost_cut_homes() is linear).

    Args:
        central_homes: Added homes with every input at its central value.
        response: Each run's supply response (array).
        central_response: The central supply response.
        absorbed: Each run's share of the cut absorbed by land prices (array).
        central_absorbed: The central share.
        baseline_ratio: Each run's actual-over-forecast ratio for the baseline (array).

    Returns:
        An array of homes, one per run.
    """
    if central_response <= 0 or central_absorbed >= 1:
        raise ValueError("the central response must be positive and the central absorbed share below 1")
    return central_homes * (response / central_response) * ((1 - absorbed) / (1 - central_absorbed)) * baseline_ratio


def percentiles(runs, shares=(10, 50, 90)):
    """The 10th, 50th and 90th percentiles of the runs (the range and middle, D-159).

    Returns:
        A dict {"p10", "p50", "p90"}.
    """
    values = np.percentile(np.asarray(runs, dtype=float), shares)
    return {f"p{s}": float(v) for s, v in zip(shares, values)}


def share_largest(runs):
    """How often each reform adds the most units across the runs.

    Args:
        runs: {reform: array of homes}, the arrays from the same runs.

    Returns:
        {reform: share of runs in which it adds the most}.
    """
    names = list(runs)
    stacked = np.vstack([np.asarray(runs[k], dtype=float) for k in names])
    winners = stacked.argmax(axis=0)
    return {k: float(np.mean(winners == i)) for i, k in enumerate(names)}


def ratios(summary, central):
    """Each percentile as a multiple of the result with every input central, for scaling (the Simulator).

    Returns:
        A dict {"p10", "p50", "p90"}; 1.0 each when the central result is zero.
    """
    if not central or math.isnan(central):
        return {k: 1.0 for k in summary}
    return {k: v / central for k, v in summary.items()}


def rank_correlation(x, y):
    """How closely two sets of runs move together, by rank (Spearman): +1 together, -1 opposite, 0 unrelated.

    Used to say which input moves a result most when every input varies at once.

    Returns:
        A float; 0.0 when either set does not vary.
    """
    x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
    if x.std() == 0 or y.std() == 0:
        return 0.0
    rx, ry = np.argsort(np.argsort(x)).astype(float), np.argsort(np.argsort(y)).astype(float)
    return float(np.corrcoef(rx, ry)[0, 1])


def drivers(inputs, runs, top=3):
    """The inputs whose draws move a result most, by the size of their rank correlation with it.

    Args:
        inputs: {input name: array of draws}, from the same runs.
        runs: The result's array of runs.
        top: How many to return.

    Returns:
        [(input name, rank correlation)], the largest in size first.
    """
    found = [(name, rank_correlation(draws, runs)) for name, draws in inputs.items()]
    return sorted(found, key=lambda item: -abs(item[1]))[:top]


def variance_shares(inputs, runs, bins=20):
    """How much of a result's spread each input accounts for on its own (first-order Sobol indices).

    For each input the runs are sorted by its draws and split into bins of equal count; the variance of the
    result's mean across those bins, over the result's total variance, is the share of the spread that input
    explains by itself. Shares add to 1 or less: what is left comes from inputs acting together.

    Args:
        inputs: {input name: array of draws}, from the same runs.
        runs: The result's array of runs.
        bins: How many equal-count bins to sort each input's runs into.

    Returns:
        [(input name, share)], the largest share first; every share 0.0 when the result does not vary.
    """
    y = np.asarray(runs, dtype=float)
    total = y.var()
    found = []
    for name, draws in inputs.items():
        x = np.asarray(draws, dtype=float)
        if total == 0 or x.std() == 0:
            found.append((name, 0.0))
            continue
        means = [y[part].mean() for part in np.array_split(np.argsort(x, kind="stable"), bins)]
        found.append((name, float(np.var(means) / total)))
    return sorted(found, key=lambda item: -item[1])


def fee_cut_cost_runs(baseline_homes, added_homes, saving, fee_still_paid, paid_back_per_unit=0.0):
    """The fee cut's net public cost per added unit in each run (scenarios.net_public_cost_of_fee_cut()).

    Args:
        baseline_homes: Each run's baseline over the horizon (array).
        added_homes: Each run's added homes (array).
        saving: Dollars cut per home.
        fee_still_paid: Dollars each added home still pays.
        paid_back_per_unit: What each added unit pays back within the horizon (taxes and fees).

    Returns:
        An array of dollars per added unit, NaN where a run adds none.
    """
    added = np.asarray(added_homes, dtype=float)
    cost = saving * np.asarray(baseline_homes, dtype=float) - fee_still_paid * added
    with np.errstate(divide="ignore", invalid="ignore"):
        return np.where(added > 0, cost / added - paid_back_per_unit, np.nan)
