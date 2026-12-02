"""Groups counties by metro size and sums each reform's results by group (review M4, D-166).

Background: a state's "typical" project and its count of counties where a project pays treat a rural county
like Maricopa. Grouping counties by the size of their metro area shows where a reform works. The groups come
from the USDA Economic Research Service's 2023 Rural-Urban Continuum Codes, one code per county, free for every
state (scripts/get_data.sh, section 14): codes 1 to 3 are metro counties by their metro area's population, 4 to 9
are nonmetro. Which codes make which group is set in config/parameters.yaml (methods.metro_size), not here.
"""
import csv
import io

from housing_model import scenarios

GROUPS = ("large", "smaller", "rural")


def read_codes(path):
    """Each county's 2023 Rural-Urban Continuum Code.

    Args:
        path: The ERS file (CSV in long form: FIPS, State, County_Name, Attribute, Value).

    Returns:
        {county FIPS, five digits: code 1-9}.
    """
    with open(path, "rb") as f:
        raw = f.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("cp1252")    # ERS writes county names such as "Doña Ana" in Windows encoding
    return {r["FIPS"].strip().zfill(5): int(float(r["Value"])) for r in csv.DictReader(io.StringIO(text, newline=""))
            if r["Attribute"].strip() == "RUCC_2023" and r["Value"].strip()}


def group_of(code, settings):
    """The metro-size group of one code.

    Args:
        code: A Rural-Urban Continuum Code, or None.
        settings: {group: [codes]} from methods.metro_size.groups.

    Returns:
        "large", "smaller" or "rural", or None if the code is missing or not listed.
    """
    return next((g for g in GROUPS if code is not None and code in settings.get(g, [])), None)


def summarize(counties):
    """Each group's share of the state and its reform results, from the county results.

    Args:
        counties: {fips: county} as the dashboard writes them, each with "metro", "baseline", "adu_homes",
            "mid_homes", "fee_homes", "adu_room", "mid_room", "eligible_adu" and "eligible_mid".

    Returns:
        [{"group", "counties", "units_share", "adu_homes", "mid_homes", "fee_homes", "adu_share", "mid_share",
          "fee_share", "adu_typical",
          "mid_typical", "adu_pays", "mid_pays", "adu_lots_paying", "mid_lots_paying"}], one per group with
        counties, in GROUPS order. Typical: the middle county weighted by the lots the reform newly allows
        (as the state's own figure). Lots paying: the share of the group's newly allowed lots in counties
        where the typical project pays. Homes are the county results with every input central; their shares
        of the state's county total are what the dashboard shows, since the state's headline is the
        simulation's middle, which does not split by county.
    """
    every = list(counties.values())
    total = sum(c.get("baseline") or 0 for c in every)
    rows = []
    for g in GROUPS:
        cs = [c for c in every if c.get("metro") == g]
        if not cs:
            continue
        row = {"group": g, "counties": len(cs),
               "units_share": sum(c.get("baseline") or 0 for c in cs) / total if total else None}
        for kind in ("adu", "mid", "fee"):
            row[f"{kind}_homes"] = sum(c.get(f"{kind}_homes") or 0 for c in cs)
            whole = sum(c.get(f"{kind}_homes") or 0 for c in every)
            row[f"{kind}_share"] = row[f"{kind}_homes"] / whole if whole else None
        for kind in ("adu", "mid"):
            room, lots = f"{kind}_room", f"eligible_{kind}"
            priced = [c for c in cs if c.get(room) is not None]
            row[f"{kind}_typical"] = scenarios.weighted_median([c[room] for c in priced], [c.get(lots) or 0 for c in priced])
            paying = [c for c in priced if c[room] >= 0]
            row[f"{kind}_pays"] = len(paying)
            all_lots = sum(c.get(lots) or 0 for c in priced)
            row[f"{kind}_lots_paying"] = sum(c.get(lots) or 0 for c in paying) / all_lots if all_lots else None
        rows.append(row)
    return rows
