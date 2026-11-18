"""Projects the homes each county would permit over the next five years under current law: the baseline.

Every policy scenario is measured against this baseline (challenge requirement SCOPE-2). Two simple
methods are tried, and the data decide between them (D-116):

- **flat:** the average yearly number of homes over the last few years, held steady;
- **trend:** the growth (or decline) of recent years, fitted as a steady yearly rate and continued,
  capped so a boom or a bust cannot run away.

Each method comes in a few versions, differing in how many past years they look at; the versions are
fixed in advance in config/parameters.yaml, not tuned here. Every version is then tested on history:
standing in each past year, it forecasts the next five years from the years before, and its forecast
is compared with what was actually permitted. The version with the smallest typical miss leads; its own
past misses on each county set that county's range. The test covers forecasts made from 2009 onwards,
so it includes the recovery from the 2008 crash, the 2021 peak and the decline after it.

Census county files include a "Balance of State" line (county code 000) for areas no reporting county
covers; it is kept as its own row, so county rows add up to the state total.
"""

import math
from collections import defaultdict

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


def forecast(history, method, years, horizon, cap):
    """Forecast the next years from a list of past yearly homes, oldest first.

    Args:
        history: Homes permitted each past year, oldest first.
        method: "flat" or "trend".
        years: How many of the latest years the method looks at.
        horizon: How many years ahead to forecast.
        cap: The largest yearly growth or decline the trend may continue, such as 0.15 for 15%.

    Returns:
        A list of forecast homes, one per year ahead.

    Raises:
        ValueError: For an unknown method.
    """
    recent = history[-years:]
    if method == "flat":
        return [sum(recent) / len(recent)] * horizon
    if method != "trend":
        raise ValueError(f"unknown baseline method {method!r}")
    # A straight line through the logarithm of homes is a steady yearly rate of growth or decline.
    # One is added so years with no homes can be logged; it is taken off again below.
    logs = [math.log(h + 1) for h in recent]
    n = len(logs)
    mean_x, mean_y = (n - 1) / 2, sum(logs) / n
    spread = sum((x - mean_x) ** 2 for x in range(n))
    slope = sum((x - mean_x) * (y - mean_y) for x, y in enumerate(logs)) / spread if spread else 0.0
    slope = max(math.log(1 - cap), min(math.log(1 + cap), slope))
    level = mean_y + slope * (n - 1 - mean_x)  # the fitted value for the latest year
    return [max(math.exp(level + slope * h) - 1, 0.0) for h in range(1, horizon + 1)]


def miss(actual, predicted):
    """How far a forecast missed, as the size of the logarithm of actual over forecast (0 is perfect).

    A miss of 0.1 is about 10% either way. One is added to both so counties with no homes count.
    """
    return abs(math.log((actual + 1) / (predicted + 1)))


def backtest(series, candidates, horizon, cap, first_origin):
    """Score each candidate method on history, standing in each past year and forecasting five ahead.

    Args:
        series: {key: {year: homes}} for every county and building type.
        candidates: A list of {"method", "years"} versions to score.
        horizon: Years forecast from each starting year.
        cap: The trend's yearly cap.
        first_origin: The first year to stand in; later ones follow until the horizon runs out of data.

    Returns:
        A list of rows, one per candidate, with its weighted typical miss, how many forecasts were
        scored, and per-key ratios of actual to forecast five-year totals (used for ranges).
    """
    results = []
    for candidate in candidates:
        total_miss, total_weight, scored = 0.0, 0.0, 0
        ratios = defaultdict(list)
        for key, yearly in series.items():
            years = sorted(yearly)
            for i, origin in enumerate(years):
                if origin < first_origin or i + 1 < candidate["years"] or i + horizon >= len(years):
                    continue
                history = [yearly[y] for y in years[: i + 1]]
                predicted = sum(forecast(history, candidate["method"], candidate["years"], horizon, cap))
                actual = sum(yearly[y] for y in years[i + 1: i + 1 + horizon])
                # Bigger counties weigh more, so the score reflects where most homes are built.
                weight = actual + predicted
                total_miss += miss(actual, predicted) * weight
                total_weight += weight
                scored += 1
                if predicted > 0:
                    ratios[key].append(actual / predicted)
        results.append({**candidate, "typical_miss": total_miss / total_weight if total_weight else 0.0,
                        "forecasts_scored": scored, "ratios": dict(ratios)})
    return results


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
    path = forecast(history, choice["method"], choice["years"], horizon, cap)
    central = sum(path)
    low_ratio, high_ratio = (percentile(ratios, 0.1), percentile(ratios, 0.9)) if len(ratios) >= 3 else (1.0, 1.0)
    low, high = central * min(low_ratio, 1.0), central * max(high_ratio, 1.0)
    return {
        "per_year_low": low / horizon, "per_year": central / horizon, "per_year_high": high / horizon,
        "horizon_low": low, "horizon": central, "horizon_high": high, "path": path,
    }


def for_state(abbr, folder, parameters=None, setup=None):
    """Build the baseline for one state: test the methods on its history, then project with the best.

    The state's two-digit code comes from its state pack (config/states/), so the same code serves
    every state, and each state's history chooses its own method.

    Args:
        abbr: The state's abbreviation, such as "NM".
        folder: The folder of Census county files (data/raw/census_bps_county).
        parameters: The shared assumptions; read from config/parameters.yaml when None.
        setup: The baseline methods to try; read from config/parameters.yaml when None.

    Returns:
        A dict with "backtest" (every candidate's score), "choice" (the method used), "counties"
        (one row per county and building type) and "state" (one row per building type, projected
        from the state's own yearly totals).
    """
    parameters = parameters or settings.load_parameters()
    setup = setup or settings.load_methods()["baseline"]
    horizon = int(parameters["horizon_years"]["value"])
    cap, first_origin = setup["trend_cap"], setup["first_origin"]
    fips = settings.load_state(abbr)["state"]["fips"]
    rows = read_county_files(folder, {fips})
    if not rows:
        raise settings.SettingsError(f"no county permit files for {abbr} in {folder}; run scripts/get_data.sh")

    counties_series = yearly_series(rows)
    tested = backtest(counties_series, setup["candidates"], horizon, cap, first_origin)
    best = min(tested, key=lambda r: r["typical_miss"])
    choice = {"method": best["method"], "years": best["years"]}

    counties = []
    for key, yearly in sorted(counties_series.items()):
        counties.append({"county_fips": key[0], "type": key[1],
                         **project(yearly, choice, best["ratios"].get(key, []), horizon, cap)})

    # The state's range is read from its own yearly totals: adding up counties' percentiles would not
    # give the state's percentile, because counties' good and bad years do not all coincide.
    statewide = defaultdict(lambda: defaultdict(int))
    for r in rows:
        statewide[r["type"]][r["year"]] += r["units"]
    state_series = {kind: dict(statewide[kind]) for kind in TYPES}
    state_ratios = backtest(state_series, [choice], horizon, cap, first_origin)[0]["ratios"]
    state = [{"type": kind, **project(state_series[kind], choice, state_ratios.get(kind, []), horizon, cap)}
             for kind in TYPES]
    scores = [{k: r[k] for k in ("method", "years", "typical_miss", "forecasts_scored")} for r in tested]
    return {"backtest": scores, "choice": choice, "counties": counties, "state": state}
