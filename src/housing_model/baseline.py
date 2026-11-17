"""Projects the homes each county would permit over the next five years under current law: the baseline.

Every policy scenario is measured against this baseline (challenge requirement SCOPE-2). The method is
deliberately simple so anyone can check it: for each county and building type (1, 2, 3-4 and 5+ units),
the central estimate is the average yearly number of homes permitted over the most recent years, held
flat. The range is this method's own track record: for each of the past years, how far the actual
number landed from the average of the years before it (the forecast this method would have made then).
The 10th and 90th percentiles of those ratios, applied to the central estimate, give the low and high
ends. How many years go into each is set in config/parameters.yaml, not here.

Census county files include a "Balance of State" line (county code 000) for areas no reporting county
covers; it is kept as its own row, so county rows add up to the state total.
"""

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


def project(yearly, recent_years, range_years, horizon_years):
    """Project one yearly series forward: a flat central estimate and a range from the method's past misses.

    Args:
        yearly: {year: homes permitted}.
        recent_years: How many of the latest years the central estimate averages.
        range_years: How many past years are scored to set the range.
        horizon_years: How many years ahead to project.

    Returns:
        A dict with homes a year (low, central, high) and over the horizon (low, central, high).
    """
    ordered = [yearly[y] for y in sorted(yearly)]
    central = sum(ordered[-recent_years:]) / len(ordered[-recent_years:])
    # Score the method on each past year: actual homes over the average of the years just before it.
    ratios = []
    for t in range(max(recent_years, len(ordered) - range_years), len(ordered)):
        before = sum(ordered[t - recent_years:t]) / recent_years
        if before > 0:
            ratios.append(ordered[t] / before)
    low_ratio, high_ratio = (percentile(ratios, 0.1), percentile(ratios, 0.9)) if ratios else (1.0, 1.0)
    low, high = central * min(low_ratio, 1.0), central * max(high_ratio, 1.0)
    return {
        "per_year_low": low, "per_year": central, "per_year_high": high,
        "horizon_low": low * horizon_years, "horizon": central * horizon_years, "horizon_high": high * horizon_years,
    }


def for_state(abbr, folder, parameters=None):
    """Build the baseline for one state, by county and building type, and for the state as a whole.

    The state's two-digit code comes from its state pack (config/states/), so the same code serves
    every state.

    Args:
        abbr: The state's abbreviation, such as "NM".
        folder: The folder of Census county files (data/raw/census_bps_county).
        parameters: The shared assumptions; read from config/parameters.yaml when None.

    Returns:
        A dict with "counties" (a list of rows, one per county and building type) and "state"
        (one row per building type, projected from the state's own yearly totals).
    """
    parameters = parameters or settings.load_parameters()
    recent = int(parameters["baseline_recent_years"]["value"])
    span = int(parameters["baseline_range_years"]["value"])
    horizon = int(parameters["horizon_years"]["value"])
    fips = settings.load_state(abbr)["state"]["fips"]
    rows = read_county_files(folder, {fips})
    if not rows:
        raise settings.SettingsError(f"no county permit files for {abbr} in {folder}; run scripts/get_data.sh")

    counties = []
    for (county, kind), yearly in sorted(yearly_series(rows).items()):
        counties.append({"county_fips": county, "type": kind, **project(yearly, recent, span, horizon)})

    # The state's range is read from its own yearly totals: adding up counties' percentiles would not
    # give the state's percentile, because counties' good and bad years do not all coincide.
    statewide = defaultdict(lambda: defaultdict(int))
    for r in rows:
        statewide[r["type"]][r["year"]] += r["units"]
    state = [{"type": kind, **project(statewide[kind], recent, span, horizon)} for kind in TYPES]
    return {"counties": counties, "state": state}
