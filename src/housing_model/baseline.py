"""Projects the homes each county would permit over the next five years under current law: the baseline.

Every policy scenario is measured against this baseline (challenge requirement SCOPE-2). One method
serves every state (D-143): each county's average over the last three years, held steady, the version that
forecast best across every county in the country (notebooks/14_baseline_window.ipynb). The versions tested
against it, whose scores are still reported for each state as evidence (D-116, D-142):

- **flat:** the average yearly number of homes over the last few years, held steady;
- **trend:** the growth (or decline) of recent years, fitted as a steady yearly rate and continued,
  capped so a boom or a bust cannot run away;
- **damped:** the same fitted trend, fading each year ahead (D-142), so a recent rise or fall is not
  assumed to run on unchanged for five years.

Two more versions exist only to be tested, and lost (notebooks/14_baseline_window.ipynb): **resistant**, a
trend whose slope is the median of every pair of years' growth, so one unusual year cannot tilt it; and
**from_last**, the fitted trend continued from the latest year's actual permits instead of the fitted line.

Each method comes in a few versions, differing in how many past years they look at; the versions are
fixed in advance in config/parameters.yaml, not tuned here. Every version is tested on history: standing
in each past year, it forecasts the next five years from the years before, and its forecast is compared
with what was actually permitted. The method used is set in config/parameters.yaml, not picked per state;
its own past misses set each county's range. The test covers forecasts made from 2009 onwards,
so it includes the recovery from the 2008 crash, the 2021 peak and the decline after it.

Census county files include a "Balance of State" line (county code 000) for areas no reporting county
covers; it is kept as its own row, so county rows add up to the state total.
"""

import math
import statistics
from collections import defaultdict

import numpy as np

from housing_model import settings
from housing_model.ingest.census_permits import TYPES, read_county_files


def percentile(values, share):
    """Return the value below which the given share of values falls, interpolating between neighbours.

    Args:
        values: Numbers in any order.
        share: Between 0 and 1, such as 0.1 for the 10th percentile.
    """
    ordered = sorted(values)
    position = share * (len(ordered) - 1)
    low = int(position)
    high = min(low + 1, len(ordered) - 1)
    return ordered[low] + (ordered[high] - ordered[low]) * (position - low)


def yearly_series(rows):
    """Add up permit rows into homes per year for each (county, building type), filling missing years with 0.

    Returns:
        A dict from (county_fips, type) to {year: homes}.
    """
    years = sorted({r["year"] for r in rows})
    series = defaultdict(lambda: dict.fromkeys(years, 0))
    for r in rows:
        series[(r["county_fips"], r["type"])][r["year"]] += r["units"]
    return dict(series)


def _fitted_trend(recent, cap):
    """Fit a steady yearly rate through the logarithm of recent homes; return (latest fitted log level, slope).

    A straight line through the logarithm of homes is a steady yearly rate of growth or decline. One is
    added so years with no homes can be logged; callers take it off again. The slope is capped.
    """
    logs = [math.log(h + 1) for h in recent]
    n = len(logs)
    mean_x, mean_y = (n - 1) / 2, sum(logs) / n
    spread = sum((x - mean_x) ** 2 for x in range(n))
    slope = sum((x - mean_x) * (y - mean_y) for x, y in enumerate(logs)) / spread if spread else 0.0
    slope = max(math.log(1 - cap), min(math.log(1 + cap), slope))
    return mean_y + slope * (n - 1 - mean_x), slope


def current_level(history, method, years, cap):
    """The method's own estimate of the latest year's homes: where its forecast starts from.

    For the flat methods this is the recent average; for the trend methods, the fitted line at the latest
    year. It smooths out one unusual year, so changes measured from it show the forecast's direction and
    not the luck of the last year (D-142).

    Args:
        history: Homes permitted each past year, oldest first.
        method: "flat", "trend" or "damped".
        years: How many of the latest years the method looks at.
        cap: The trend's yearly cap.
    """
    recent = history[-years:]
    if method == "flat":
        return sum(recent) / len(recent)
    return max(math.exp(_fitted_trend(recent, cap)[0]) - 1, 0.0)


def forecast(history, method, years, horizon, cap, damping=None):
    """Forecast the next years from a list of past yearly homes, oldest first.

    Args:
        history: Homes permitted each past year, oldest first.
        method: "flat", "trend", "damped", "resistant" or "from_last".
        years: How many of the latest years the method looks at.
        horizon: How many years ahead to forecast.
        cap: The largest yearly growth or decline the trend may continue, such as 0.15 for 15%.
        damping: For "damped", the share of each year's trend carried into the next, such as 0.8: the
            first year ahead moves by the full trend, the second by 0.8 of it, the third by 0.64, and so on.

    Returns:
        A list of forecast homes, one per year ahead.

    Raises:
        ValueError: For an unknown method.
    """
    recent = history[-years:]
    if method == "flat":
        return [sum(recent) / len(recent)] * horizon
    if method == "resistant":
        logs = [math.log(h + 1) for h in recent]
        n = len(logs)
        slopes = [(logs[j] - logs[i]) / (j - i) for i in range(n) for j in range(i + 1, n)]
        slope = max(math.log(1 - cap), min(math.log(1 + cap), statistics.median(slopes) if slopes else 0.0))
        level = statistics.median([y - slope * x for x, y in enumerate(logs)]) + slope * (n - 1)
        return [max(math.exp(level + slope * h) - 1, 0.0) for h in range(1, horizon + 1)]
    if method not in ("trend", "damped", "from_last"):
        raise ValueError(f"unknown baseline method {method!r}")
    level, slope = _fitted_trend(recent, cap)  # level: the fitted value for the latest year
    if method == "from_last":
        level = math.log(recent[-1] + 1)
    if method in ("trend", "from_last"):
        return [max(math.exp(level + slope * h) - 1, 0.0) for h in range(1, horizon + 1)]
    if damping is None:
        raise ValueError("the damped method needs a damping share")
    out, moved = [], 0.0
    for h in range(1, horizon + 1):
        moved += slope * damping ** (h - 1)
        out.append(max(math.exp(level + moved) - 1, 0.0))
    return out


def miss(actual, predicted):
    """How far a forecast missed, as the size of the logarithm of actual over forecast (0 is perfect).

    A miss of 0.1 is about 10% either way. One is added to both so counties with no homes count.
    """
    return abs(math.log((actual + 1) / (predicted + 1)))


def statewide_series(rows):
    """Add up county permit rows into each state's homes per year, by building type.

    Returns:
        A dict from (state_fips, type) to {year: homes}.
    """
    totals = defaultdict(lambda: defaultdict(int))
    for r in rows:
        totals[(r["state_fips"], r["type"])][r["year"]] += r["units"]
    return {key: dict(yearly) for key, yearly in totals.items()}


def past_forecasts(yearly, candidate, horizon, cap, first_origin):
    """List one series' past forecasts under one method: what it predicted and what happened.

    Args:
        yearly: {year: homes permitted}.
        candidate: The {"method", "years"} version.
        horizon: Years forecast from each starting year.
        cap: The trend's yearly cap.
        first_origin: The first year to stand in; later ones follow until the horizon runs out of data.

    Returns:
        A list of (starting year, forecast total, actual total) for the horizon after each start.
    """
    years = sorted(yearly)
    out = []
    for i, origin in enumerate(years):
        if origin < first_origin or i + 1 < candidate["years"] or i + horizon >= len(years):
            continue
        history = [yearly[y] for y in years[: i + 1]]
        predicted = sum(forecast(history, candidate["method"], candidate["years"], horizon, cap, candidate.get("damping")))
        actual = sum(yearly[y] for y in years[i + 1: i + 1 + horizon])
        out.append((origin, predicted, actual))
    return out


def past_yearly_forecasts(yearly, candidate, horizon, cap, first_origin):
    """List one series' past forecasts year by year: for each starting year, each year's forecast and actual.

    The same forecasts as past_forecasts(), kept for each year ahead instead of added up, so a range can
    widen with the years ahead as the misses do (the cone on the Simulator's chart).

    Returns:
        A list of (starting year, [forecast for each year ahead], [actual for each year ahead]).
    """
    years = sorted(yearly)
    out = []
    for i, origin in enumerate(years):
        if origin < first_origin or i + 1 < candidate["years"] or i + horizon >= len(years):
            continue
        history = [yearly[y] for y in years[: i + 1]]
        path = forecast(history, candidate["method"], candidate["years"], horizon, cap, candidate.get("damping"))
        out.append((origin, path, [yearly[y] for y in years[i + 1: i + 1 + horizon]]))
    return out


def yearly_ratios(series, candidate, horizon, cap, first_origin):
    """Past actual-over-forecast ratios for each year ahead, pooled over every series (every state's total).

    Returns:
        A list with one list of ratios per year ahead (first year first).
    """
    out = [[] for _ in range(horizon)]
    for yearly in series.values():
        for _, path, actual in past_yearly_forecasts(yearly, candidate, horizon, cap, first_origin):
            for i, (p, a) in enumerate(zip(path, actual)):
                if p > 0:
                    out[i].append(a / p)
    return out


def range_coverage(totals, candidate, horizon, cap, first_origin, start, checked_from, centred=False):
    """Check the five-year range out of sample against every state's total (review M1, D-164).

    For each total and each starting year from checked_from, the range is built only from forecasts made from
    start on whose outcome was already known in that year (10th to 90th percentile of their misses), and the
    actual five-year total is compared with it. An 80% range should hold about 80% of the time. With centred, the
    misses are divided by their median first, so the range sits around the forecast (BAND-TEST's band 2).

    Returns:
        A dict with "checked", "held", "above" and "below".
    """
    history = {key: past_forecasts(yearly, candidate, horizon, cap, first_origin) for key, yearly in totals.items()}
    checked = held = above = below = 0
    for key in totals:
        for origin, predicted, actual in history[key]:
            if origin < checked_from or predicted <= 0:
                continue
            known = [a / p for runs in history.values() for o, p, a in runs if start <= o and o + horizon <= origin and p > 0]
            if len(known) < 3:
                continue
            middle = percentile(known, 0.5) if centred else 1.0
            low, high = predicted * min(percentile(known, 0.1) / middle, 1.0), predicted * max(percentile(known, 0.9) / middle, 1.0)
            checked += 1
            held += low <= actual <= high
            above += actual > high
            below += actual < low
    return {"checked": checked, "held": held, "above": above, "below": below}


def yearly_coverage(totals, key, candidate, horizon, cap, first_origin, start, checked_from):
    """Check one total's yearly bands (the cone) out of sample: for each year ahead, how often the actual fell inside.

    Each band is built only from forecasts made from start on whose outcome that many years ahead was already
    known in the starting year (D-163, D-164).

    Returns:
        A list, one dict per year ahead, with "checked" and "held".
    """
    history = {k: past_yearly_forecasts(yearly, candidate, horizon, cap, first_origin) for k, yearly in totals.items()}
    out = [{"checked": 0, "held": 0} for _ in range(horizon)]
    for origin, path, actual in history[key]:
        if origin < checked_from:
            continue
        for i in range(horizon):
            known = [a[i] / p[i] for runs in history.values() for o, p, a in runs if start <= o and o + i + 1 <= origin and p[i] > 0]
            if len(known) < 3 or path[i] <= 0:
                continue
            out[i]["checked"] += 1
            out[i]["held"] += path[i] * min(percentile(known, 0.1), 1.0) <= actual[i] <= path[i] * max(percentile(known, 0.9), 1.0)
    return out


def partial_yearly_forecasts(yearly, candidate, horizon, cap, first_origin):
    """List one series' past forecasts year by year, keeping the years ahead that have happened.

    Like past_yearly_forecasts(), but a forecast made in the last few years is kept with only the years ahead
    whose actual permits are known (one to horizon), so recent forecasts can be checked on what has happened.

    Returns:
        A list of (starting year, [forecast for each known year ahead], [actual for each known year ahead]).
    """
    years = sorted(yearly)
    out = []
    for i, origin in enumerate(years):
        if origin < first_origin or i + 1 < candidate["years"] or i + 1 >= len(years):
            continue
        history = [yearly[y] for y in years[: i + 1]]
        path = forecast(history, candidate["method"], candidate["years"], horizon, cap, candidate.get("damping"))
        known = years[i + 1: i + 1 + horizon]
        out.append((origin, path[:len(known)], [yearly[y] for y in known]))
    return out


def band_test(totals, candidate, horizon, cap, first_origin, checked_from, last_origin, share=0.8):
    """Score three ways to draw a forecast's band, year by year, out of sample (BAND-TEST, preregistration).

    The forecast is the same in every band; only how its band is drawn from past misses differs:
    "today" (the 10th and 90th percentile actual-over-forecast ratios of forecasts whose full horizon was known),
    "centred" (the same ratios divided by their median) and "recent" (today's ratios plus those of forecasts made
    since, on each year ahead whose outcome was known). Each check uses only forecasts whose outcome was known in
    its starting year, and every band keeps the forecast inside it. A check is made only where every band has at
    least three past ratios, so the three bands are scored on the same checks.

    Args:
        totals: {key: {year: homes}}, every state's total (state_totals()).
        candidate: The method, such as {"method": "flat", "years": 3}.
        horizon: Years ahead (5).
        cap: The trend's yearly cap.
        first_origin: The first starting year whose outcome may feed a band (2013).
        checked_from: The first starting year checked.
        last_origin: The last starting year checked.
        share: The band's coverage (0.8 for an 80% band).

    Returns:
        {band: {"checked", "held", "above", "below", "interval_score"}}, the interval score as the mean of each
        check's (width + 2 / (1 - share) times the distance outside) over its forecast, so states of every size count
        alike.
    """
    tail = (1 - share) / 2
    history = {key: partial_yearly_forecasts(yearly, candidate, horizon, cap, first_origin) for key, yearly in totals.items()}
    stats = {band: {"checked": 0, "held": 0, "above": 0, "below": 0, "score": 0.0} for band in ("today", "centred", "recent")}
    for runs in history.values():
        for origin, path, actual in runs:
            if origin < checked_from or origin > last_origin:
                continue
            for i, (p, a) in enumerate(zip(path, actual)):
                if p <= 0:
                    continue
                full = [aa[i] / pp[i] for others in history.values() for o, pp, aa in others
                        if o + horizon <= origin and len(aa) == horizon and pp[i] > 0]
                recent = [aa[i] / pp[i] for others in history.values() for o, pp, aa in others
                          if o + i + 1 <= origin and len(aa) > i and pp[i] > 0]
                if len(full) < 3 or len(recent) < 3:
                    continue
                middle = percentile(full, 0.5)
                ratios = {"today": (percentile(full, tail), percentile(full, 1 - tail)),
                          "centred": (percentile(full, tail) / middle, percentile(full, 1 - tail) / middle),
                          "recent": (percentile(recent, tail), percentile(recent, 1 - tail))}
                for band, (low, high) in ratios.items():
                    lo, hi = p * min(low, 1.0), p * max(high, 1.0)
                    s = stats[band]
                    s["checked"] += 1
                    s["held"] += lo <= a <= hi
                    s["above"] += a > hi
                    s["below"] += a < lo
                    s["score"] += ((hi - lo) + (2 / (1 - share)) * (max(0.0, lo - a) + max(0.0, a - hi))) / p
    return {band: {"checked": s["checked"], "held": s["held"], "above": s["above"], "below": s["below"],
                   "interval_score": s["score"] / s["checked"] if s["checked"] else None} for band, s in stats.items()}


def chance_below(central, ratios, threshold, draws, seed):
    """How often a forecast total, scaled by a past miss drawn at random, falls below a threshold (Monte Carlo).

    Args:
        central: The forecast total.
        ratios: Past actual-over-forecast ratios to draw from.
        threshold: The total to compare with (for example the last five years' permits).
        draws: How many draws.
        seed: The random seed, so every run gives the same answer.

    Returns:
        The number of draws below the threshold.
    """
    if not ratios:
        return 0
    picks = np.random.default_rng(seed).choice(np.asarray(ratios, dtype=float), draws)
    return int((central * picks < threshold).sum())


def backtest(series, candidates, horizon, cap, first_origin, weighted=True):
    """Score each candidate method on history, standing in each past year and forecasting five ahead.

    Args:
        series: {key: {year: homes}} for every county and building type.
        candidates: A list of {"method", "years"} versions to score.
        horizon: Years forecast from each starting year.
        cap: The trend's yearly cap.
        first_origin: The first year to stand in; later ones follow until the horizon runs out of data.
        weighted: Weight each forecast's miss by its size (actual plus forecast), so the score reflects
            where most homes are built; False counts every county and type equally.

    Returns:
        A list of rows, one per candidate, with its typical miss, how many forecasts were scored, and
        per-key ratios of actual to forecast five-year totals (used for ranges).
    """
    results = []
    for candidate in candidates:
        total_miss, total_weight, scored = 0.0, 0.0, 0
        ratios = defaultdict(list)
        for key, yearly in series.items():
            for _, predicted, actual in past_forecasts(yearly, candidate, horizon, cap, first_origin):
                weight = actual + predicted if weighted else 1.0
                total_miss += miss(actual, predicted) * weight
                total_weight += weight
                scored += 1
                if predicted > 0:
                    ratios[key].append(actual / predicted)
        results.append({**candidate, "typical_miss": total_miss / total_weight if total_weight else 0.0,
                        "forecasts_scored": scored, "ratios": dict(ratios)})
    return results


def typical_miss(series, candidate, horizon, cap, origins, last_year, full_horizon_only=True):
    """Score one version on chosen starting years, as backtest() does, optionally on shorter horizons too.

    backtest() scores only forecasts with a full horizon of later years to check, so its last starting year
    is five years before the data end. With full_horizon_only False, forecasts made since are scored on the
    years that have happened (one to four), which is the only check on forecasts made inside the pandemic
    spike (notebooks/14_baseline_window.ipynb).

    Args:
        series: {key: {year: homes}}.
        candidate: The {"method", "years"} version (with "damping" for the damped method).
        horizon: The full horizon in years.
        cap: The trend's yearly cap.
        origins: The starting years to score; a series without the year is skipped.
        last_year: The latest year with data.
        full_horizon_only: Score only forecasts with the full horizon to check.

    Returns:
        The typical miss, weighted by size as in backtest().
    """
    total = weight = 0.0
    for yearly in series.values():
        years = sorted(yearly)
        for origin in origins:
            if origin not in yearly:
                continue
            i = years.index(origin)
            ahead = min(horizon, last_year - origin)
            if i + 1 < candidate["years"] or ahead < 1 or (full_horizon_only and ahead < horizon):
                continue
            history = [yearly[y] for y in years[: i + 1]]
            predicted = sum(forecast(history, candidate["method"], candidate["years"], ahead, cap, candidate.get("damping")))
            actual = sum(yearly[y] for y in years[i + 1: i + 1 + ahead])
            total += miss(actual, predicted) * (actual + predicted)
            weight += actual + predicted
    return total / weight if weight else 0.0


def national_series(rows):
    """Add up permit rows for every county in the country into homes per year, by (state, county, type).

    County codes repeat across states, so the state is kept in the key (yearly_series() alone would
    merge, say, every state's county 013).

    Returns:
        A dict from (state_fips, county_fips, type) to {year: homes}.
    """
    by_state = defaultdict(list)
    for r in rows:
        by_state[r["state_fips"]].append(r)
    return {(state,) + key: yearly for state, part in by_state.items() for key, yearly in yearly_series(part).items()}


def national_scores(folder, setup, horizon):
    """Score every baseline version on every county in the country: the test that chose the method (D-143).

    Args:
        folder: The folder of Census county files.
        setup: The baseline settings ("candidates", "trend_cap", "first_origin").
        horizon: Years ahead.

    Returns:
        A list of {"method", "years", ("damping",) "typical_miss", "forecasts_scored"}, one per version.
    """
    series = national_series(read_county_files(folder, None))
    rows = backtest(series, setup["candidates"], horizon, setup["trend_cap"], setup["first_origin"])
    return [{k: r[k] for k in ("method", "years", "damping", "typical_miss", "forecasts_scored") if k in r} for r in rows]


def state_totals(rows):
    """Add up county permit rows into each state's total homes per year, every building type together.

    Returns:
        A dict from (state_fips, "all") to {year: homes}; the "all" type lets pooled_ratios() pool every
        state's totals together.
    """
    totals = defaultdict(lambda: defaultdict(int))
    for r in rows:
        totals[(r["state_fips"], "all")][r["year"]] += r["units"]
    return {key: dict(yearly) for key, yearly in totals.items()}


def record_year(yearly):
    """The most homes a series has permitted in one year, and the year (the latest, if tied).

    Returns:
        (year, homes), or None for an empty series.
    """
    return max(yearly.items(), key=lambda item: (item[1], item[0])) if yearly else None


def check_range_against_record(high_per_year, record_homes, reason):
    """Refuse a yearly range whose top is above the state's record year unless a reason is given (review M1).

    Args:
        high_per_year: The top of the yearly range.
        record_homes: The most homes the state has permitted in one year.
        reason: The sentence shown beside the range when its top is above the record; empty or None if none.

    Raises:
        ValueError: The top is above the record and no reason is given.
    """
    if record_homes is not None and high_per_year > record_homes and not (reason or "").strip():
        raise ValueError(f"yearly range top {high_per_year:,.0f} is above the record {record_homes:,.0f} with no reason")


def building_type(key):
    """Return the building type of a series key: (county, type) for counties, or the type itself."""
    return key[1] if isinstance(key, tuple) else key


def pooled_ratios(ratios):
    """Pool past actual-over-forecast ratios across counties, by building type.

    One county has at most about a dozen past forecasts, too few to set a 10th to 90th percentile
    range that holds out of sample (notebooks/01_permits_baseline.ipynb); pooling every county's
    forecasts for the same building type gives hundreds.

    Args:
        ratios: {key: [ratios]} from backtest().

    Returns:
        {building type: [ratios]}.
    """
    pooled = defaultdict(list)
    for key, values in ratios.items():
        pooled[building_type(key)] += values
    return dict(pooled)


def coverage(series, choice, horizon, cap, first_origin, first_checked, pool=True, ranges_from=None):
    """Check the range out of sample: how often the actual total fell inside the range known at the time.

    For each series and each starting year from first_checked, the range is built only from forecasts
    whose outcome was already known in that year, as project() builds it, and the actual five-year
    total is compared with it. A 10th to 90th percentile range should hold the actual about 80% of the
    time.

    Args:
        series: {key: {year: homes}} to check.
        choice: The {"method", "years"} version.
        horizon: Years ahead.
        cap: The trend's yearly cap.
        first_origin: The first starting year whose outcome may feed a range.
        first_checked: The first starting year to check.
        pool: Build each range from every series of the same building type (True), or from the
            series' own past only (False).
        ranges_from: The series whose past forecasts set the ranges; the checked series when None
            (for example, county series can set the ranges for state totals).

    Returns:
        A dict with "checked" (forecasts with at least three earlier outcomes), "inside", "below",
        "above" and "share_inside".
    """
    source = series if ranges_from is None else ranges_from
    history = {key: past_forecasts(yearly, choice, horizon, cap, first_origin) for key, yearly in source.items()}
    counts = {"checked": 0, "inside": 0, "below": 0, "above": 0}
    for key, yearly in series.items():
        if pool:
            pool_keys = [k for k in history if building_type(k) == building_type(key)]
        else:
            pool_keys = [key] if key in history else []
        for origin, predicted, actual in past_forecasts(yearly, choice, horizon, cap, first_origin):
            if origin < first_checked or predicted <= 0:
                continue
            known = [a / p for k in pool_keys for o, p, a in history[k] if o + horizon <= origin and p > 0]
            if len(known) < 3:
                continue
            low = predicted * min(percentile(known, 0.1), 1.0)
            high = predicted * max(percentile(known, 0.9), 1.0)
            counts["checked"] += 1
            side = "below" if actual < low else "above" if actual > high else "inside"
            counts[side] += 1
    counts["share_inside"] = counts["inside"] / counts["checked"] if counts["checked"] else 0.0
    return counts


def project(yearly, choice, ratios, horizon, cap):
    """Project one county's yearly series with the chosen method, with a range from its past misses.

    Args:
        yearly: {year: homes permitted}.
        choice: The chosen {"method", "years"}.
        ratios: This series' past actual-over-forecast ratios for five-year totals under that method.
        horizon: Years ahead.
        cap: The trend's yearly cap.

    Returns:
        A dict with homes a year and over the horizon, each as low, central and high.
    """
    history = [yearly[y] for y in sorted(yearly)]
    path = forecast(history, choice["method"], choice["years"], horizon, cap, choice.get("damping"))
    central = sum(path)
    low_ratio, high_ratio = (percentile(ratios, 0.1), percentile(ratios, 0.9)) if len(ratios) >= 3 else (1.0, 1.0)
    low, high = central * min(low_ratio, 1.0), central * max(high_ratio, 1.0)
    return {
        "per_year_low": low / horizon, "per_year": central / horizon, "per_year_high": high / horizon,
        "horizon_low": low, "horizon": central, "horizon_high": high, "path": path,
        "level": current_level(history, choice["method"], choice["years"], cap),
    }


def ratios_or_pooled(ratios_by_type, kind):
    """Return one building type's past forecast ratios, or every type's pooled if it has fewer than three.

    A range needs at least three past forecasts; without this, a type with too little history got a
    range of zero width (the central value alone), which claims a precision the history cannot give.

    Args:
        ratios_by_type: {building type: [actual-over-forecast ratios]}.
        kind: The building type.

    Returns:
        A list of ratios.
    """
    own = ratios_by_type.get(kind, [])
    return own if len(own) >= 3 else [r for values in ratios_by_type.values() for r in values]


def for_state(abbr, folder, parameters=None, setup=None):
    """Build the baseline for one state: project with its method, and score every version on its history.

    The state's two-digit code comes from its state pack (config/states/), so the same code serves
    every state. Every state uses the national method (D-143) unless its state pack sets its own
    (baseline_method; Arizona, D-157), in which case the national method's path is kept as a check. The
    other versions' scores are reported beside it as evidence.

    Args:
        abbr: The state's abbreviation, such as "NM".
        folder: The folder of Census county files (data/raw/census_bps_county).
        parameters: The shared assumptions; read from config/parameters.yaml when None.
        setup: The baseline method and the versions to score; read from config/parameters.yaml when None.

    Returns:
        A dict with "backtest" (every version's score, the method used among them), "choice" (the method used),
        "national_choice", "national_check" (the national method's statewide path by type, or None when the state
        uses it), "national_check_counties" (each county's five-year total under the national method, or None), "counties"
        (one row per county and building type), "state" (one row per building type, projected
        from the state's own yearly totals, with a range from every state's past statewide forecasts), "total"
        (the state's total, every type together, with its range from every state's past misses for its total;
        the range to show, with "years", its band year by year), "brief" (the last five years, the last year and how many of
        the simulated totals fall below the last five years), "total_ratios" (those past actual-over-forecast ratios, for the simulation, D-161)
        and "record" (the state's record year and homes).
    """
    parameters = parameters or settings.load_parameters()
    setup = setup or settings.load_methods()["baseline"]
    horizon = int(parameters["horizon_years"]["value"])
    cap, first_origin = setup["trend_cap"], setup["first_origin"]
    # Methods are scored from first_origin; ranges come from forecasts made from range_first_origin on (D-164).
    range_origin = setup.get("range_first_origin", first_origin)
    fips = settings.load_pack(abbr)["state"]["fips"]
    rows = read_county_files(folder, {fips})
    if not rows:
        raise settings.SettingsError(f"no county permit files for {abbr} in {folder}; run scripts/get_data.sh")

    counties_series = yearly_series(rows)
    national_choice = dict(setup["method"])
    # A state pack may set its own method (Arizona, D-157); the national method is then kept as a check.
    own = (settings.load_pack(abbr).get("baseline_method") or {}).get("method")
    choice = dict(own) if own else national_choice
    versions = setup["candidates"] + ([] if choice in setup["candidates"] else [choice])
    tested = backtest(counties_series, versions, horizon, cap, first_origin)
    best = next(r for r in tested if {k: r[k] for k in ("method", "years", "damping") if k in r} == choice)

    # Ranges come from every county's past forecasts for the same building type, pooled: one county's
    # dozen forecasts gave ranges that held the actual only about half the time out of sample, pooled
    # ones about 70 to 90% (notebooks/01_permits_baseline.ipynb, D-118).
    ranges = pooled_ratios(best["ratios"] if range_origin == first_origin
                           else backtest(counties_series, [choice], horizon, cap, range_origin)[0]["ratios"])
    counties = []
    for key, yearly in sorted(counties_series.items()):
        counties.append({"county_fips": key[0], "type": key[1],
                         **project(yearly, choice, ratios_or_pooled(ranges, key[1]), horizon, cap)})

    # The state's central value is forecast from its own yearly totals, which are steadier than any
    # county. Its range comes from every state's past statewide forecasts for the same building type,
    # made with this state's method: county ratios applied to a state total gave ranges hundreds of
    # times the forecast, and one state's own dozen forecasts are too few. Out of sample, every
    # state's pooled ranges held Arizona's and New Mexico's statewide actuals 64-75% of the time
    # (notebooks/01_permits_baseline.ipynb, D-120).
    every_rows = read_county_files(folder, None)
    every_state = statewide_series(every_rows)
    national = pooled_ratios(backtest(every_state, [choice], horizon, cap, range_origin)[0]["ratios"])
    state_series = {kind: every_state.get((fips, kind), {}) for kind in TYPES}
    state = [{"type": kind, **project(state_series[kind], choice, ratios_or_pooled(national, kind), horizon, cap)}
             for kind in TYPES if state_series[kind]]
    # The state's central value is the sum of its counties (D-136), so scenario results built county by
    # county add up; the statewide projection sets the range around it, scaled to that sum.
    for row in state:
        county_sum = sum(c["horizon"] for c in counties if c["type"] == row["type"])
        scale = county_sum / row["horizon"] if row["horizon"] else 1.0
        for key in ("per_year_low", "per_year", "per_year_high", "horizon_low", "horizon", "horizon_high"):
            row[key] *= scale
        row["path"] = [v * scale for v in row["path"]]
        row["level"] = sum(c["level"] for c in counties if c["type"] == row["type"])
    # The statewide total's range (review M1): from every state's past misses for its total, all building types
    # together, not by adding each type's range, which assumes every type booms at once and put Arizona's yearly
    # top above its record. Scaled, like the types, to the sum of the counties.
    totals = state_totals(every_rows)
    total_ratios = pooled_ratios(backtest(totals, [choice], horizon, cap, range_origin)[0]["ratios"]).get("all", [])
    # States on the national method have their statewide bands centred on the forecast: the misses divided by their
    # median, as the simulation does. The pre-registered band test chose it (BAND-TEST, config/preregistration.yaml;
    # notebook 1, D-170): year by year it held closest to 80% out of sample. A state on its own method keeps raw misses.
    centre = not own
    middle = percentile(total_ratios, 0.5) if centre and total_ratios else 1.0
    band_ratios = [x / middle for x in total_ratios]
    total = project(totals[(fips, "all")], choice, band_ratios, horizon, cap)
    county_total = sum(c["horizon"] for c in counties)
    scale = county_total / total["horizon"] if total["horizon"] else 1.0
    for key in ("per_year_low", "per_year", "per_year_high", "horizon_low", "horizon", "horizon_high"):
        total[key] *= scale
    total["path"] = [v * scale for v in total["path"]]
    record = record_year(totals[(fips, "all")])
    # The range year by year (the cone): each year's band from every state's past misses that many years ahead,
    # around the year's forecast; the five-year range above stays the total's.
    yearly = [[x / (percentile(r, 0.5) if centre else 1.0) for x in r] if r else r
              for r in yearly_ratios(totals, choice, horizon, cap, range_origin)]
    total["years"] = [{"low": total["path"][i] * min(percentile(r, 0.1), 1.0), "high": total["path"][i] * max(percentile(r, 0.9), 1.0)}
                      if len(r) >= 3 else {"low": total["path"][i], "high": total["path"][i]}
                      for i, r in enumerate(yearly)]
    # The brief: how the five years compare with the last five, and how often a past miss would put them lower.
    own_total = totals[(fips, "all")]
    last = max(own_total)
    last5 = sum(own_total.get(y, 0) for y in range(last - horizon + 1, last + 1))
    sim = settings.load_methods().get("simulation", {"draws": 10000, "seed": 20261216})
    brief = {"runs": sim["draws"], "below": chance_below(total["horizon"], band_ratios, last5, sim["draws"], sim["seed"]),
             "last5": {"from": last - horizon + 1, "to": last, "homes": last5},
             "last_year": {"year": last, "homes": own_total[last], "previous": own_total.get(last - 1)}}
    scores = [{k: r[k] for k in ("method", "years", "damping", "typical_miss", "forecasts_scored") if k in r}
              for r in tested]
    check, check_counties = None, None
    if choice != national_choice:
        # Each county's five-year total under the national method, for the check table (Research Table 8, notebook 14).
        check_counties = {}
        for (c, k), s in counties_series.items():
            check_counties[c] = check_counties.get(c, 0.0) + project(s, national_choice, [], horizon, cap)["horizon"]
        # The national method's statewide path, by building type, scaled the same way: the check line on the chart.
        check = {}
        for kind in TYPES:
            paths = [project(s, national_choice, [], horizon, cap)["path"] for (c, k), s in counties_series.items() if k == kind]
            if paths:
                check[kind] = [sum(p[i] for p in paths) for i in range(horizon)]
    return {"backtest": scores, "choice": choice, "national_choice": national_choice, "national_check": check,
            "national_check_counties": check_counties,
            "counties": counties, "state": state, "total": total, "total_ratios": total_ratios, "brief": brief,
            "record": {"year": record[0], "homes": record[1]} if record else None}
