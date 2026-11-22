"""Leave one precedent out: test the uptake rates on reforms they were not built from (queue E2 step 0).

The uptake rates come from a handful of past reforms (Portland, Minneapolis, Seattle, California, and Mesa and
Tempe's first year). Each precedent is measured over its own window after its reform, so a window that covers
only the first years sits low on the ramp. To compare them, each measured rate is turned into the rate once
uptake has built up, by dividing by the average ramp share over its window. To test one precedent, it is left
out: the rate is rebuilt from the others (their median, with the ramp's first-year share from the other ramp
precedents), carried back onto the held-out place's own window, and compared with what it measured.

The pass rule is written before the run, in config/preregistration.yaml (LOO-PRECEDENT).
"""
from statistics import median

from .scenarios import ramp

FACTOR = 2.0   # a held-out precedent passes when the prediction is within this factor of what it measured


def window_share(first_year_share, months, full_by_year=4):
    """The average share of the full yearly uptake over the first months after a reform.

    Args:
        first_year_share: The share reached in year one.
        months: Length of the window, from the reform's first month.
        full_by_year: The year the full rate is reached (scenarios.ramp).

    Returns:
        The month-weighted average of the ramp's yearly shares over the window.
    """
    if months <= 0:
        raise ValueError("months must be positive")
    years = -(-months // 12)
    shares = ramp(first_year_share, years, full_by_year)
    weights = [min(12, months - 12 * i) for i in range(years)]
    return sum(s * w for s, w in zip(shares, weights)) / months


def built_up_rate(measured_rate, first_year_share, months, full_by_year=4):
    """The rate once uptake has built up, from a rate measured over a window after the reform.

    Args:
        measured_rate: Homes a year per 1,000 single-family homes, averaged over the window.
        first_year_share: The share reached in year one.
        months: Length of the window, from the reform's first month.
        full_by_year: The year the full rate is reached.

    Returns:
        measured_rate divided by the window's average ramp share.
    """
    return measured_rate / window_share(first_year_share, months, full_by_year)


def first_year_share_without(ramp_shares, left_out, default):
    """The ramp's first-year share rebuilt without one precedent: the mean of the others measured.

    Args:
        ramp_shares: {precedent name: first-year share it measured}.
        left_out: The precedent held out.
        default: Used when no other precedent measured a ramp.
    """
    rest = [v for k, v in ramp_shares.items() if k != left_out]
    return sum(rest) / len(rest) if rest else default


def leave_one_out(precedents, ramp_shares, targets, default_share=0.25, full_by_year=4):
    """Hold out each target precedent in turn and predict it from the others.

    Args:
        precedents: List of {"name", "rate", "months"}: the measured rate (homes a year per 1,000
            single-family homes, averaged over the window) and the window's length in months.
        ramp_shares: {precedent name: first-year share it measured}.
        targets: Names of the precedents to hold out (each must be in precedents).
        default_share: First-year share when no other precedent measured one.
        full_by_year: As in window_share.

    Returns:
        One dict per target: the first-year share used, the others' built-up rates, the rebuilt central
        (median), low and high (smallest and largest), the predicted and actual rates over the target's
        window, the ratio predicted / actual, whether it is within FACTOR, and whether the actual is inside
        the low-high range carried onto its window.
    """
    by_name = {p["name"]: p for p in precedents}
    results = []
    for name in targets:
        target = by_name[name]
        share = first_year_share_without(ramp_shares, name, default_share)
        others = {p["name"]: built_up_rate(p["rate"], share, p["months"], full_by_year)
                  for p in precedents if p["name"] != name}
        values = list(others.values())
        central, low, high = median(values), min(values), max(values)
        w = window_share(share, target["months"], full_by_year)
        predicted, actual = central * w, target["rate"]
        ratio = predicted / actual if actual else float("inf")
        results.append({"held out": name, "first-year share": share, "others built up": others,
                        "central": central, "low": low, "high": high, "window share": w,
                        "predicted": predicted, "actual": actual, "ratio": ratio,
                        "within factor": 1 / FACTOR <= ratio <= FACTOR,
                        "inside range": low * w <= actual <= high * w})
    return results


def verdict(results, need_within=3, need_inside=3):
    """The overall result under the rule written before the run (LOO-PRECEDENT).

    Args:
        results: From leave_one_out.
        need_within: Held-out precedents that must be predicted within FACTOR.
        need_inside: Held-out precedents whose actual must fall inside the rebuilt range.

    Returns:
        {"within": count, "inside": count, "pass": bool}.
    """
    within = sum(r["within factor"] for r in results)
    inside = sum(r["inside range"] for r in results)
    return {"within": within, "inside": inside, "pass": within >= need_within and inside >= need_inside}
