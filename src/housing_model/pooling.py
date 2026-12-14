"""Pool rates measured in several places into one, with the spread between places (POOLED-UPTAKE).

A random-effects meta-analysis on log rates: each place's rate has its own sampling error, from its unit counts,
and places also differ from one another; the DerSimonian-Laird method estimates that difference (tau squared)
and weights each place by both. The prediction interval is where a new place's rate would fall.
"""
import math

# One-sided 0.90 quantiles of Student's t, by degrees of freedom: the 80% prediction interval's multiplier.
T90 = {1: 3.078, 2: 1.886, 3: 1.638, 4: 1.533, 5: 1.476, 6: 1.440, 7: 1.415, 8: 1.397, 9: 1.383, 10: 1.372}
Z90 = 1.6449   # two-sided 90% interval of a normal


def log_rate_error(n_after, n_before=0.0, k=0.0):
    """The standard error of a log rate from its unit counts, a count's error being its square root.

    A gross count N gives 1 / sqrt(N). A rise, N_after less N_before scaled to the window (k = the window's
    length over the baseline's), gives sqrt(N_after + N_before * k^2) / (N_after - N_before * k).

    Args:
        n_after: Units counted in the window.
        n_before: Units counted in the baseline years (0 for a gross count).
        k: The window's length over the baseline's.

    Returns:
        The standard error, or None when the count or rise is zero or less (no log rate).
    """
    rise = n_after - n_before * k
    if rise <= 0:
        return None
    return math.sqrt(n_after + n_before * k * k) / rise


def dersimonian_laird(log_rates, errors):
    """Pool log rates by random effects (DerSimonian and Laird, 1986).

    Args:
        log_rates: Each place's log rate.
        errors: Each place's standard error, in the same order.

    Returns:
        {"pooled": pooled log rate, "error": its standard error, "tau2": the between-place variance,
         "i2": the share of the spread that is between places (0 to 1), "places": how many}.
    """
    if len(log_rates) != len(errors) or len(log_rates) < 2:
        raise ValueError("needs two or more places, each with an error")
    w = [1 / e ** 2 for e in errors]
    fixed = sum(wi * y for wi, y in zip(w, log_rates)) / sum(w)
    q = sum(wi * (y - fixed) ** 2 for wi, y in zip(w, log_rates))
    df = len(log_rates) - 1
    tau2 = max(0.0, (q - df) / (sum(w) - sum(wi ** 2 for wi in w) / sum(w)))
    w_re = [1 / (e ** 2 + tau2) for e in errors]
    pooled = sum(wi * y for wi, y in zip(w_re, log_rates)) / sum(w_re)
    return {"pooled": pooled, "error": math.sqrt(1 / sum(w_re)), "tau2": tau2,
            "i2": max(0.0, (q - df) / q) if q > 0 else 0.0, "places": len(log_rates)}


def intervals(pool):
    """The pooled rate, its 90% confidence interval and the 80% prediction interval for a new place, as rates.

    The prediction interval is the pooled log rate plus or minus t(0.90, places - 2) times
    sqrt(tau^2 + the pooled rate's variance) (Higgins, Thompson and Spiegelhalter, 2009).

    Args:
        pool: The result of dersimonian_laird(); needs three or more places.

    Returns:
        {"rate", "ci_low", "ci_high", "pi_low", "pi_high"}, back from logs.
    """
    df = pool["places"] - 2
    if df not in T90:
        raise ValueError("needs 3 to 12 places")
    m, se = pool["pooled"], pool["error"]
    spread = T90[df] * math.sqrt(pool["tau2"] + se ** 2)
    return {"rate": math.exp(m), "ci_low": math.exp(m - Z90 * se), "ci_high": math.exp(m + Z90 * se),
            "pi_low": math.exp(m - spread), "pi_high": math.exp(m + spread)}
