"""The supply response, measured: how yearly building in a county moves with builders' margins (E3 step 1c).

Terner's simulator rests on one idea: the more profitable building is somewhere, the more likely homes get
built there (R57, W3). This module puts that idea in a form every county's public data can fit. For each
county and year it computes a builder's margin, what a typical home is worth less its land and less what it
costs to build, as a share of its value, and fits how the next year's permits rise and fall with it.

The fit is a Poisson regression with county and year fixed effects: each county is compared with itself
across years, and each year with the same year elsewhere, so a big county does not look responsive for
being big and a national boom does not count as a response. The slope is the supply response in the units
the fee cut uses: a saving s raises the margin by s / value, and permits change by about slope x that.

The method, the data and how the result is used are pre-registered in config/preregistration.yaml
(SUPPLY-CURVE) before any fit. Nothing here is specific to a state.
"""
import math
from collections import defaultdict

import numpy as np

Z90 = 1.6448536269514722   # the normal distribution's 95th percentile, for a 90% interval


def county_years(permit_rows, value_rows):
    """Join permits and FHFA values into one record per county and year, with the builder's margin.

    Args:
        permit_rows: Rows from ingest.census_permits.read_county_files() (one per county, year and type).
        value_rows: Rows from ingest.fhfa_land.read_county_panel() (one per county and year).

    Returns:
        A dict keyed by (fips, year) with units (all building types), cost (declared value per 1-unit
        home, None when the county permitted no 1-unit homes), value, land and margin
        ((value - land - cost) / value, None without a cost). "Balance of State" lines (county 000) are
        left out.
    """
    permits = defaultdict(lambda: {"units": 0, "one_units": 0, "one_value": 0.0})
    for r in permit_rows:
        if r["county_fips"] in ("", "000"):
            continue
        p = permits[(r["state_fips"] + r["county_fips"].zfill(3), r["year"])]
        p["units"] += r["units"]
        if r["type"] == "1":
            p["one_units"] += r["units"]
            p["one_value"] += r["value"]
    values = {(r["fips"], r["year"]): r for r in value_rows}
    out = {}
    for key, p in permits.items():
        v = values.get(key)
        cost = p["one_value"] / p["one_units"] if p["one_units"] else None
        rec = {"units": p["units"], "one_units": p["one_units"], "cost": cost,
               "value": v["property_value_standardized"] if v else None,
               "land": v["land_value_quarter_acre"] if v else None}
        rec["margin"] = ((rec["value"] - rec["land"] - cost) / rec["value"]
                         if v and cost is not None and rec["value"] else None)
        out[key] = rec
    return out


def lagged_panel(records, years, fips_prefixes=None, lag=1):
    """Pair each county-year's permits with the county's margin from the year before (or another lag).

    Args:
        records: The dict from county_years().
        years: The permit years to use, such as range(2013, 2025).
        fips_prefixes: Two-digit state codes to keep; every county when None.
        lag: Years between the margin and the permits; 1 (the pre-registered fit) or 0 (the same-year check).

    Returns:
        Four lists of equal length: permits (y), the lagged margin (x), county code (group) and year.
        County-years with no margin for the lagged year are left out.
    """
    y, x, g, t = [], [], [], []
    for (fips, year), rec in sorted(records.items()):
        if year not in years or (fips_prefixes is not None and fips[:2] not in fips_prefixes):
            continue
        prev = records.get((fips, year - lag))
        if prev is None or prev["margin"] is None:
            continue
        y.append(rec["units"]); x.append(prev["margin"]); g.append(fips); t.append(year)
    return y, x, g, t


def fit_poisson_fe(y, x, groups, times, tol=1e-10, max_iter=500):
    """Fit permits = exp(county effect + year effect + slope x margin), with errors clustered by county.

    Groups with no permits in any year carry no information about the slope and are dropped.

    Args:
        y: Counts (permits).
        x: The margin for each count.
        groups: The county of each count (clusters).
        times: The year of each count.
        tol: Convergence tolerance on the slope.
        max_iter: Most outer iterations.

    Returns:
        A dict with slope, se (clustered by county), low and high (90% interval), observations and
        groups.
    """
    y = np.asarray(y, float); x = np.asarray(x, float)
    groups = np.asarray(groups); times = np.asarray(times)
    keep_g = {gg for gg in set(groups.tolist()) if y[groups == gg].sum() > 0}
    keep = np.array([gg in keep_g for gg in groups.tolist()])
    y, x, groups, times = y[keep], x[keep], groups[keep], times[keep]
    gi = np.unique(groups, return_inverse=True)[1]; ti = np.unique(times, return_inverse=True)[1]
    ng, nt = gi.max() + 1, ti.max() + 1
    a, b, beta = np.zeros(ng), np.zeros(nt), 0.0
    ysum_g = np.bincount(gi, y, ng); ysum_t = np.bincount(ti, y, nt)
    for _ in range(max_iter):
        for _ in range(200):   # fixed effects given the slope (alternating closed-form updates)
            e = np.exp(b[ti] + beta * x)
            a_new = np.log(ysum_g / np.bincount(gi, e, ng))
            e = np.exp(a_new[gi] + beta * x)
            b_new = np.log(np.maximum(ysum_t, 1e-300) / np.bincount(ti, e, nt))
            done = max(np.abs(a_new - a).max(), np.abs(b_new - b).max()) < 1e-12
            a, b = a_new, b_new
            if done:
                break
        mu = np.exp(a[gi] + b[ti] + beta * x)
        xt = _partial_out(x, mu, gi, ti, ng, nt)
        hess = float((mu * xt * xt).sum())
        step = float(((y - mu) * xt).sum()) / hess
        beta += step
        if abs(step) < tol:
            break
    mu = np.exp(a[gi] + b[ti] + beta * x)
    xt = _partial_out(x, mu, gi, ti, ng, nt)
    hess = float((mu * xt * xt).sum())
    scores = np.bincount(gi, (y - mu) * xt, ng)
    se = math.sqrt(float((scores ** 2).sum()) / hess ** 2 * ng / (ng - 1)) if ng > 1 else float("nan")
    return {"slope": beta, "se": se, "low": beta - Z90 * se, "high": beta + Z90 * se,
            "observations": int(len(y)), "groups": int(ng)}


# The terms a fit with more than one can use (SUPPLY-CURVE-2), each from one county-year record. The price part
# and the cost part add up to the margin: (value - land) / value and -cost / value.
TERMS = {
    "margin": lambda r: r["margin"],
    "price part": lambda r: (r["value"] - r["land"]) / r["value"] if r["margin"] is not None else None,
    "cost part": lambda r: -r["cost"] / r["value"] if r["margin"] is not None else None,
    "margin squared": lambda r: r["margin"] ** 2 if r["margin"] is not None else None,
}


def lagged_terms(records, years, terms, fips_prefixes=None):
    """Pair each county-year's permits with several lagged terms (SUPPLY-CURVE-2).

    Args:
        records: The dict from county_years().
        years: The permit years to use.
        terms: A list of (name, lag) pairs, name one of TERMS, such as [("margin", 1), ("margin", 2)].
        fips_prefixes: Two-digit state codes to keep; every county when None.

    Returns:
        Four lists of equal length: permits (y), the terms (X, one list of values per row, in the order given),
        county code (group) and year. County-years missing any term are left out.
    """
    y, X, g, t = [], [], [], []
    for (fips, year), rec in sorted(records.items()):
        if year not in years or (fips_prefixes is not None and fips[:2] not in fips_prefixes):
            continue
        row = []
        for name, lag in terms:
            prev = records.get((fips, year - lag))
            row.append(TERMS[name](prev) if prev is not None else None)
        if any(v is None for v in row):
            continue
        y.append(rec["units"]); X.append(row); g.append(fips); t.append(year)
    return y, X, g, t


def fit_poisson_fe_terms(y, X, groups, times, tol=1e-10, max_iter=500):
    """Fit permits = exp(county effect + year effect + X @ slopes), with errors clustered by county.

    The same model as fit_poisson_fe() with several terms; with one term it gives the same slope.

    Args:
        y: Counts (permits).
        X: The terms, one list of values per count.
        groups: The county of each count (clusters).
        times: The year of each count.
        tol: Convergence tolerance on the slopes.
        max_iter: Most outer iterations.

    Returns:
        A dict with slopes, se, low and high (lists, 90% intervals), cov (the clustered covariance, a list of
        lists), observations and groups.
    """
    y = np.asarray(y, float); X = np.asarray(X, float)
    groups = np.asarray(groups); times = np.asarray(times)
    keep_g = {gg for gg in set(groups.tolist()) if y[groups == gg].sum() > 0}
    keep = np.array([gg in keep_g for gg in groups.tolist()])
    y, X, groups, times = y[keep], X[keep], groups[keep], times[keep]
    gi = np.unique(groups, return_inverse=True)[1]; ti = np.unique(times, return_inverse=True)[1]
    ng, nt, k = gi.max() + 1, ti.max() + 1, X.shape[1]
    a, b, beta = np.zeros(ng), np.zeros(nt), np.zeros(k)
    ysum_g = np.bincount(gi, y, ng); ysum_t = np.bincount(ti, y, nt)

    def effects(a, b, beta):
        xb = X @ beta
        for _ in range(200):   # fixed effects given the slopes (alternating closed-form updates)
            e = np.exp(b[ti] + xb)
            a_new = np.log(ysum_g / np.bincount(gi, e, ng))
            e = np.exp(a_new[gi] + xb)
            b_new = np.log(np.maximum(ysum_t, 1e-300) / np.bincount(ti, e, nt))
            done = max(np.abs(a_new - a).max(), np.abs(b_new - b).max()) < 1e-12
            a, b = a_new, b_new
            if done:
                break
        mu = np.exp(a[gi] + b[ti] + xb)
        Xt = np.column_stack([_partial_out(X[:, j].copy(), mu, gi, ti, ng, nt) for j in range(k)])
        return a, b, mu, Xt

    for _ in range(max_iter):
        a, b, mu, Xt = effects(a, b, beta)
        hess = (Xt * mu[:, None]).T @ Xt
        step = np.linalg.solve(hess, Xt.T @ (y - mu))
        beta = beta + step
        if np.abs(step).max() < tol:
            break
    a, b, mu, Xt = effects(a, b, beta)
    hess = (Xt * mu[:, None]).T @ Xt
    scores = np.column_stack([np.bincount(gi, (y - mu) * Xt[:, j], ng) for j in range(k)])
    inv = np.linalg.inv(hess)
    cov = inv @ (scores.T @ scores) @ inv * (ng / (ng - 1) if ng > 1 else float("nan"))
    se = np.sqrt(np.diag(cov))
    return {"slopes": beta.tolist(), "se": se.tolist(), "low": (beta - Z90 * se).tolist(),
            "high": (beta + Z90 * se).tolist(), "cov": cov.tolist(), "observations": int(len(y)), "groups": int(ng)}


def combination(fit, weights):
    """A weighted sum of a fit's slopes (such as their difference or their sum) with its 90% interval.

    Args:
        fit: A result of fit_poisson_fe_terms().
        weights: One weight per slope, such as [-1, 1] for the second less the first.

    Returns:
        A dict with value, se, low and high.
    """
    w = np.asarray(weights, float)
    value = float(w @ np.asarray(fit["slopes"]))
    se = math.sqrt(float(w @ np.asarray(fit["cov"]) @ w))
    return {"value": value, "se": se, "low": value - Z90 * se, "high": value + Z90 * se}


def margin_variation(records, years, fips_prefixes=None):
    """How much the lagged margin varies once each county's own level and each year's common movement are removed.

    The slope is measured only from this leftover variation, so a group of counties whose margins rise and
    fall together leaves little to measure from.

    Args:
        records: The dict from county_years().
        years: The permit years, as for lagged_panel().
        fips_prefixes: Two-digit state codes to keep; every county when None.

    Returns:
        A dict with leftover (the permit-weighted standard deviation after removing county and year
        effects) and total (the permit-weighted standard deviation before).
    """
    y, x, g, t = lagged_panel(records, years, fips_prefixes)
    x = np.asarray(x, float); w = np.asarray(y, float) + 1e-9
    gi = np.unique(g, return_inverse=True)[1]; ti = np.unique(t, return_inverse=True)[1]
    r = _partial_out(x, w, gi, ti, gi.max() + 1, ti.max() + 1)
    mean = np.average(x, weights=w)
    return {"leftover": float(np.sqrt((w * r * r).sum() / w.sum())),
            "total": float(np.sqrt((w * (x - mean) ** 2).sum() / w.sum()))}


def difference(fit_a, fit_b):
    """The difference between two slopes and its 90% interval, treating the fits as independent.

    Args:
        fit_a: A result of fit_poisson_fe().
        fit_b: Another result of fit_poisson_fe().

    Returns:
        A dict with difference (a minus b), se, low and high.
    """
    d = fit_a["slope"] - fit_b["slope"]
    se = math.sqrt(fit_a["se"] ** 2 + fit_b["se"] ** 2)
    return {"difference": d, "se": se, "low": d - Z90 * se, "high": d + Z90 * se}


def _partial_out(x, w, gi, ti, ng, nt, tol=1e-12, max_iter=1000):
    """Remove from x its weighted county and year means (weights w), by alternating projections."""
    r = x.copy()
    for _ in range(max_iter):
        r -= (np.bincount(gi, w * r, ng) / np.bincount(gi, w, ng))[gi]
        shift = (np.bincount(ti, w * r, nt) / np.bincount(ti, w, nt))[ti]
        r -= shift
        if np.abs(shift).max() < tol:
            break
    return r
