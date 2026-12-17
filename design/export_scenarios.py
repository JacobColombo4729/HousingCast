#!/usr/bin/env python3
"""Write the scenario results from notebook 12 into the dashboard's data folder (D-138).

Background: notebook 12 (notebooks/12_scenarios.ipynb) assembles the data for each county and runs
the three benchmark scenarios with the tested functions in src/housing_model/ (scenarios.py,
projects.py, baseline.py). This script runs the same code from src/housing_model/assemble.py and writes what the
dashboard's Results tab shows to design/mockups/v5/data/scenarios.js. Why it matters: the page shows
the model's own numbers, not numbers computed in the browser, and a rerun refreshes them.

Usage:
    python3 design/export_scenarios.py
"""

import contextlib
import datetime
import io
import json
import math
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "design", "mockups", "v5", "data", "scenarios.js")
ROUGH_DIR = os.path.join(ROOT, "design", "mockups", "v5", "data", "rough")


# The challenge's own words for each benchmark scenario (Participant Handbook, benchmark scenarios 1, 2 and 5).
TITLES = {"fee": "Development fee reduction", "mid": "Missing middle: 2 to 6 units per lot", "adu": "Accessory dwelling units"}
CHALLENGE = {
    "fee": "Model the effect of reducing total development fees (planning, environmental review, building, and impact fees) "
           "by 50% across all major fee categories. For comparability across submissions, Teams should assume development "
           "fees total $50,000 per unit across all major fee categories.",
    "mid": "Model the effect of allowing 2\u20136 dwelling units on parcels currently restricted to single-family use, with "
           "building heights up to three stories.",
    "adu": "Model the effect of allowing one ADU on parcels with existing single-family buildings. Assume detached and "
           "semi-detached ADUs of at least 600 square feet are allowed, and no additional parking is required."}


def run_model():
    """Run the scenario assembly in src/housing_model/assemble.py (the code of notebook 12) and return its results."""
    sys.path.insert(0, os.path.join(ROOT, "src"))
    from housing_model import assemble
    with contextlib.redirect_stdout(io.StringIO()):
        return assemble.build()


def fee_cities(abbr, fips):
    """The names of the cities whose fees stand for a county (D-150), or None in a state without local fees."""
    from housing_model import fees, settings
    local = settings.load_pack(abbr).get("local_fees")
    return [c["name"] for c in fees.county_cities(local, fips[2:])] if local else None


def city_house_fees(abbr, fips, construction):
    """Each of a county's own cities and the central fees it charges a new house (notebook 19), or None.

    For the Pro Forma's Fees menu; None where no city's fee schedule is in the model.
    """
    from housing_model import fees, settings
    local = settings.load_pack(abbr).get("local_fees")
    if not local:
        return None
    out = [[c["name"], clean(fees.house_fees(c, construction)["total"], 0)] for c in fees.county_cities(local, fips[2:])
           if fips[2:] in local.get("counties", {})]
    return out or None


def house_fee_parts(abbr, fips, construction):
    """Each of a county's own cities' central fees on a new house by category (notebook 19), or None.

    For the Pro Forma's breakdown; None where no city's fee schedule is in the model.
    """
    from housing_model import fees, settings
    local = settings.load_pack(abbr).get("local_fees")
    if not local or fips[2:] not in local.get("counties", {}):
        return None
    keys = ("water_sewer", "other", "building", "environmental", "planning", "total")
    return [[c["name"], {k: clean(fees.house_fees(c, construction)[k], 0) for k in keys}] for c in fees.county_cities(local, fips[2:])]


def project_parts(c, ns):
    """The parts behind the Pro Forma's lines for one county, as the model computes them (src/housing_model/assemble.py).

    Land is the typical lot's size times its land value per square foot; construction is a size in square feet times
    a cost per square foot; an ADU's value is the loan its net rent carries; a 2-6 unit building's value is its lenders'
    value raised toward newer homes' rents. None where an input is missing.
    """
    from housing_model import projects
    P = lambda key: ns["params"][key]["value"]
    house_sqft, adu_sqft, adu_ratio = P("new_home_square_feet"), P("adu_size_square_feet"), P("adu_cost_ratio")
    if any(v != v or v is None for v in (c["lot value"], c["lot square feet"], c["construction per house"])):
        return None
    factor = 1 + P("new_home_value_share_of_premium") * (c["new-unit premium"] - 1)
    out = {"lot_sqft": clean(c["lot square feet"], 0), "land_per_sqft": clean(c["lot value"] / c["lot square feet"], 4),
           "lot_source": c["lot source"], "house_sqft": clean(house_sqft, 0),
           "cost_per_sqft": clean(c["construction per house"] / house_sqft, 4), "adu_sqft": clean(adu_sqft, 0),
           "adu_ratio": clean(adu_ratio, 3), "value_factor": clean(factor, 6)}
    if c.get("ADU cost") == c.get("ADU cost") and c["rent, 1 bedroom"] == c["rent, 1 bedroom"]:
        rent = c["rent, 1 bedroom"] * factor
        test = projects.adu_loan_room(rent, c["vacancy"], P("operating_cost_single_home"), c["tax rate"], c["ADU cost"], ns["MORTGAGE"])
        out["adu_value"] = {"rent": clean(rent, 2), "vacancy": clean(c["vacancy"], 4), "operating": clean(P("operating_cost_single_home"), 0),
                            "tax": clean(c["tax rate"] * c["ADU cost"], 2), "net_rent": clean(test["net_rent"], 2),
                            "rate": clean(ns["MORTGAGE"], 6), "years": 30}
    return out


def house_fee_range(abbr, exposure):
    """The lowest and highest central fees a new house pays among the state's own cities (notebook 19), or None."""
    from housing_model import fees, settings
    local = settings.load_pack(abbr).get("local_fees")
    if not local:
        return None
    home = {name: county for county, names in local.get("counties", {}).items() for name in names}
    fips = settings.load_pack(abbr)["state"]["fips"]
    totals = [fees.house_fees(city, exposure.loc[fips + home[key], "construction per house"])["total"]
              for key, city in local["cities"].items() if key in home]
    return [clean(min(totals), 0), clean(max(totals), 0)] if totals else None


def clean(value, digits=3):
    """A JSON-safe number: None for missing values, floats rounded to digits places."""
    if value is None:
        return None
    if isinstance(value, bool):
        return value
    try:
        number = float(value)
    except (TypeError, ValueError):
        return value
    if math.isnan(number):
        return None
    return round(number, digits)


KEY_OF = {"Fee cut": "fee", "2-6 homes": "mid", "ADUs": "adu"}
# The simulation's inputs in plain words, for the Simulator's state card (G4, D-161).
INPUT_WORDS = {"supply_response_to_cost": "how much building responds to a lower cost",
               "fee_cut_land_absorption": "how much of the cut land prices absorb",
               "adu_uptake": "how fast homeowners build ADUs",
               "middle_housing_uptake": "how fast builders use 2-6 unit lots",
               "uptake_ramp_first_year_share": "how much uptake reaches in its first year",
               "uptake_years_to_full_effect": "how many years uptake takes to build up",
               "adu_share_new_homes": "how many ADU permits are new housing units",
               "new_home_value_share_of_premium": "what new units are worth",
               "soft_cost_share": "soft costs",
               "baseline miss": "how far the baseline forecast misses"}


def code_test(c, abbr, fips, ns, places):
    """The building-code test for one county (notebook 24): {"drop_parts", "code_test"}, each None where it does not apply.

    drop_parts splits the change in margin per unit from a duplex to a triplex into value, construction and land
    (building_code.drop_parts). code_test applies only where the state pack says its middle-housing law bars the
    commercial code (settings.commercial_code_barred_from) and the county has a municipality that large: the covered
    cities, their share of the county's single-family homes, and each size's margin at the duplex's construction cost.
    """
    from housing_model import building_code
    soft = ns["params"]["soft_cost_share"]["value"]
    sizes = {h: {p: c.get(f"{p}, {h} homes") for p in ("value", "land", "construction")} for h in range(2, 7)}
    sizes = {h: s for h, s in sizes.items() if all(v == v and v is not None for v in s.values())}
    if 2 not in sizes or 3 not in sizes:
        return {"drop_parts": None, "code_test": None}
    parts = {k: clean(v) for k, v in building_code.drop_parts(sizes[2], sizes[3], soft).items()}
    mid = next(r["settings"] for r in ns["packs"][abbr]["reforms"] if r["type"] == "middle_housing")
    threshold = mid.get("commercial_code_barred_from")
    if not threshold:
        return {"drop_parts": parts, "code_test": None}
    big = places[(places["fips"] == fips) & (places["population"] >= threshold) & ~places["NAME"].str.contains(" CDP,")]   # municipalities only
    if big.empty:
        return {"drop_parts": parts, "code_test": None}
    names = sorted(big["NAME"].str.replace(r" (city|town),.*$", "", regex=True))
    return {"drop_parts": parts,
            "code_test": {"cities": names, "share": clean(big["single-family homes"].sum() / c["single-family homes"], 4),
                          "margin": {str(h): clean(m) for h, m in building_code.margins_at_duplex_cost(sizes, soft).items()}}}


def parking_of(ns, fips, abbr=None):
    """The parking reform's results for a county (fips), or summed for a state (abbr), by case and building type."""
    t = ns["parking_table"]
    if len(t):
        t = t[t["fips"] == fips] if fips else t[t["state"] == abbr]
    if not len(t):
        return None
    out = {}
    for case, rows in t.groupby("case"):
        if fips:
            out[case] = {r["type"]: {"spaces": clean(r["spaces"], 4), "share": clean(r["share dropped"], 4), "cost_per_space": clean(r["cost per space"]),
                                     "saving": clean(r["saving"]), "price": clean(r["price"]), "units": clean(r["units"]), "added": clean(r["added"])}
                         for _, r in rows.iterrows()}
        else:
            by = rows.groupby("type")[["units", "added"]].sum()
            out[case] = {"added": clean(rows["added"].sum()), "by_type": {k: {"units": clean(v["units"]), "added": clean(v["added"])} for k, v in by.iterrows()}}
    if not fips:
        # Coverage (notebook 34): the baseline's units in 2+ unit buildings in the counties with a result, and in the state.
        from housing_model import baseline
        multi = sum(r["horizon"] for r in baseline.for_state(abbr, os.path.join(ROOT, "data", "raw", "census_bps_county"))["counties"] if r["type"] != "1")
        out["coverage"] = {"units": clean(t[t["case"] == "central"]["units"].sum()), "state_units": clean(multi)}
    return out


def fee_setting_of(ns, abbr):
    """The fee cut's saving per home and the fee each added home still pays, from the state pack."""
    f = ns["fee_setting"][abbr]
    return f["benchmark_fee"] * f["benchmark_cut"], f["benchmark_fee"] - f["benchmark_fee"] * f["benchmark_cut"]


def main():
    """Run the model and write the dashboard's scenario files."""
    from housing_model import metro, settings, simulation
    methods = settings.load_methods()
    runs = methods["simulation"]["draws"]
    # Metro size by county (review M4, D-166): for reporting only, so the model's numbers do not depend on it.
    rucc_file = os.path.join(ROOT, methods["metro_size"]["file"])
    if not os.path.exists(rucc_file):
        sys.exit(f"missing {methods['metro_size']['file']}: run scripts/get_data.sh")
    codes, groups = metro.read_codes(rucc_file), methods["metro_size"]["groups"]
    ns = run_model()
    res, roi, exposure, sensitivity, state = ns["res"], ns["roi"], ns["exposure"], ns["sensitivity"], ns["state"]
    out = {"built": datetime.date.today().isoformat(),
           "commit": subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip(),
           "states": {}}
    for abbr, fips in ns["STATES"].items():
        rows = roi[roi["state"] == abbr]
        totals = state.loc[abbr]
        scenarios = []
        e = exposure[exposure["state"] == abbr]
        thousands = lambda n: f"{round(n / 1000):,},000"
        applied = {
            "fee": "Every new housing unit pays $25,000 in fees instead of $50,000.",
            "mid": (f"Reaches about {thousands(e['eligible, 2-6 homes'].sum())} single-family homes"
                    + (": every one except lots within a mile of downtown in cities over 75,000, where state law (HB 2721) already allows 2 to 4 units."
                       if e["covered by HB 2721 (at most)"].sum() > 0 else ", all of the state's (no state middle housing law yet).")),
            "adu": (f"Reaches about {thousands(e['eligible, ADUs'].sum())} single-family homes"
                    + (" in cities and towns of 75,000 or fewer; state law (HB 2720, HB 2928) already allows ADUs in larger cities and on county land."
                       if e["eligible, ADUs"].sum() < e["single-family homes"].sum() else ", all of the state's (no state ADU law yet)."))}
        for key, label, column in (("fee", "Fee cut (SCN-5)", "Fee cut"), ("mid", "2-6 homes (SCN-2)", "2-6 homes"), ("adu", "ADUs (SCN-1)", "ADUs")):
            row = rows[rows["scenario"] == label].iloc[0]
            scenarios.append({"key": key, "label": TITLES[key], "challenge": CHALLENGE[key], "applied": applied[key],
                              # The simulation's middle and 10th to 90th percentiles (G4, D-161), and the result with every input
                              # central with each percentile as a multiple of it, which the Simulator applies to its dials' result.
                              "central": clean(totals[f"{column}, central"]), "low": clean(totals[f"{column}, low"]), "high": clean(totals[f"{column}, high"]),
                              "inputs_central": clean(totals[f"{column}, inputs central"]),
                              "sim": {k: clean(v, 6) for k, v in simulation.ratios(
                                  {"p10": totals[f"{column}, low"], "p50": totals[f"{column}, central"], "p90": totals[f"{column}, high"]},
                                  totals[f"{column}, inputs central"]).items()},
                              "share_largest": clean(ns["LARGEST"][abbr][column], 4),
                              "public_cost": clean(row["public cost, 5 years"]), "cost_per_extra_home": clean(row["public cost per added home"]),
                              "taxes_a_year": clean(row["property taxes a year, at least"]), "developer_per_home": clean(row["developer, $ per home"]),
                              # What the added units pay back within the five years (E11), and the public cost net of it.
                              "revenue": clean(row["revenue, 5 years"]), "construction_tax": clean(row["construction tax, 5 years"]),
                              "property_tax": clean(row["property tax, 5 years"]), "fees_paid": clean(row["fees paid, 5 years"]),
                              "net_cost": clean(row["net public cost, 5 years"]), "net_per_extra_home": clean(row["net public cost per added home"])})
        rev = ns["rev"]
        revenue_per_unit = lambda f: {key: [clean(rev.loc[f, f"{label}, construction tax"] + rev.loc[f, f"{label}, fees paid"]), clean(rev.loc[f, f"{label}, property tax a year"])]
                                      for key, label in (("fee", "Fee cut"), ("mid", "2-6 homes"), ("adu", "ADUs"))}
        params_value = lambda key: ns["params"]["new_home_value_share_of_premium"][key]
        counties, unattributed = {}, None
        pl = ns["places"]
        pl = pl[(pl["fips"].notna()) & pl["population"].notna() & pl["single-family homes"].notna()]
        city_homes = {f: list(zip(g["population"], g["single-family homes"])) for f, g in pl.groupby("fips")}
        adu_law = next(r["settings"] for r in ns["packs"][abbr]["reforms"] if r["type"] == "adu_extension")
        for f, c in exposure[exposure["state"] == abbr].iterrows():
            if f.endswith("000"):
                # Permits not tied to a county: in the state's totals, so the Policy tab's dials need them too.
                unattributed = {"baseline": clean(res.loc[f, "baseline, 5 years"]), "fee_homes": clean(res.loc[f, "Fee cut, central"]),
                                "path": [clean(v, 6) for v in ns["BASE_PATH"].get(f, [])],
                           # Each city's population and single-family homes, for the ADU law's city-size dial (not drawn).
                           "places": [[clean(p, 0), clean(h, 0)] for p, h in city_homes.get(f, [])],
                                "tax_rate": clean(c["tax rate"], 9), "new_home_value": clean(c["new-home value"]),
                                "fee_price": clean(c["fee price, all types"]), "rev": revenue_per_unit(f)}
                continue
            counties[f] = {"name": c["county"], "metro": metro.group_of(codes.get(f), groups), "single_family": clean(c["single-family homes"]),
                           # A 1-bedroom's monthly rent, utilities out: what an ADU earns (Research 6.5 compares counties).
                           "rent_1br": clean(c.get("rent, 1 bedroom")),
                           "eligible_adu": clean(c["eligible, ADUs"]), "eligible_mid": clean(c["eligible, 2-6 homes"]),
                           "adu_room": clean(c["ADU room after soft costs"]), "mid_room": clean(c["2-6 best room after soft costs"]),
                           # After fees (D-150), beside the before-fees results: what each project would pay in its
                           # county's cities today; None in states without local fees.
                           "adu_fees": clean(c.get("ADU fees")), "adu_fees_low": clean(c.get("ADU fees, low")), "adu_fees_high": clean(c.get("ADU fees, high")),
                           "adu_room_after_fees": clean(c.get("ADU room after fees")), "mid_room_after_fees": clean(c.get("2-6 best room after fees")),
                           "mid_best_size_after_fees": clean(c.get("2-6 best size after fees")),
                           "fee_cities": fee_cities(abbr, f),
                           # What each of the county's own cities charges a new house (notebook 19), for the Pro Forma's
                           # Fees menu; the model's results stay on the challenge's benchmark.
                           "house_fees_by_city": city_house_fees(abbr, f, exposure.loc[f, "construction per house"]),
                           "mid_fees": {str(h): clean(c.get(f"fees, {h} homes")) for h in range(2, 7) if c.get(f"fees, {h} homes") == c.get(f"fees, {h} homes")},
                           # The favorable value as a multiple of the central one, for the best case's test of which projects pay (D-158).
                           "value_lift_high": clean((1 + params_value("high") * (c["new-unit premium"] - 1)) / (1 + params_value("value") * (c["new-unit premium"] - 1)), 6),
                           "mid_best_size": clean(c.get("2-6 best size")), "values_from": c.get("HMDA from") if isinstance(c.get("HMDA from"), str) else None,
                           "adu_homes": clean(res.loc[f, "ADUs, central"]), "mid_homes": clean(res.loc[f, "2-6 homes, central"]),
                           "fee_homes": clean(res.loc[f, "Fee cut, central"]), "baseline": clean(res.loc[f, "baseline, 5 years"]),
                           "tax_rate": clean(c["tax rate"], 9), "new_home_value": clean(c["new-home value"]),
                           # The price the fee cut's saving is set against: each building type's value, never below
                           # its cost (D-144), blended by the county's baseline mix (D-145); and what the hover box flags.
                           "fee_price": clean(c["fee price, all types"]), "house_price": clean(c["fee-cut price"]),
                           "value_below_cost": bool(c["value below cost"]), "lot_from_state": bool(c["lot from state"]), "lot_source": c.get("lot source") if isinstance(c.get("lot source"), str) else None, "lot_sqft": clean(c.get("lot square feet")), "cost_from_state": bool(c["cost from state"]),
                           "apartment_share": clean(c["apartment share"]),
                           # Per added unit, by reform: [paid once when built (construction tax + city fees), property tax a year] (E11).
                           "rev": revenue_per_unit(f),
                           # Housing units a year under current law, and whether each kind pays for itself (for the Policy tab's dials).
                           "path": [clean(v, 6) for v in ns["BASE_PATH"].get(f, [])],
                           # The baseline method's own estimate of 2025 (the smoothed last year), which the
                           # Simulator map measures change from (D-142).
                           "level": clean(ns["BASE_LEVEL"].get(f), 3),
                           # Each city's population and single-family homes, for the ADU law's city-size dial (not drawn).
                           "places": [[clean(p, 0), clean(h, 0)] for p, h in city_homes.get(f, [])],
                           "adu_pays": None if c["ADU pays"] != c["ADU pays"] else bool(c["ADU pays"]),
                           "mid_pays": None if c["2-6 pays"] != c["2-6 pays"] else bool(c["2-6 pays"]),
                           # The pieces of each size's room, for the duplex-to-triplex breakdown (notebook 12, section 4b).
                           "sizes": {str(h): {p: clean(c.get(f"{p}, {h} homes")) for p in ("value", "land", "construction", "soft costs", "measured")}
                                     for h in range(2, 7) if f"value, {h} homes" in c and c.get(f"value, {h} homes") == c.get(f"value, {h} homes")},
                           # The building-code test (notebook 24, review E2): the duplex-to-triplex drop split into its
                           # parts, and, where the state's middle-housing law bars the commercial code, each size's
                           # margin at the duplex's construction cost per unit.
                           **code_test(c, abbr, f, ns, pl),
                           # A new house and an ADU, for comparison (notebook 12, section 4b).
                           "house": {p: clean(c.get(f"{p}, house")) for p in ("value", "land", "construction", "soft costs")},
                           "adu": {p: clean(c.get(f"{p}, ADU")) for p in ("value", "land", "construction", "soft costs")},
                           # The parts behind the Pro Forma's lines, for its breakdown; states with state and local data only.
                           **({} if ns["packs"][abbr].get("rough") else {
                               "parts": project_parts(c, ns),
                               "house_fee_parts_by_city": house_fee_parts(abbr, f, exposure.loc[f, "construction per house"])}),
                           # Removing parking minimums (PARKING-REDUCTION; notebook 12, section 4c): by case and building
                           # type, spaces required, share dropped, cost per space, saving and price per unit, and units
                           # under current law and added; None where the pack has no city parking codes for the county.
                           "parking": parking_of(ns, f)}
        sens = sensitivity[sensitivity["state"] == abbr]
        permits_a_year = ns["by_type"].loc[abbr]
        fee = ns["fee_setting"][abbr]
        # The fee cut under the national baseline method, beside the state's own, where they differ (Research Table 8;
        # notebook 14; review M3): every county's added units rescaled by its baseline under each method.
        other = {f: v for f, v in ns["OTHER_BASE"].items() if f.startswith(fips)}
        baseline_check = None
        if other:
            from housing_model import scenarios as engine
            own = {f: (res.loc[f, "baseline, 5 years"], res.loc[f, "Fee cut, central"]) for f in res.index[res["state"] == abbr]}
            saving = fee_setting_of(ns, abbr)
            low_share, high_share = totals["Fee cut, low"] / totals["Fee cut, central"], totals["Fee cut, high"] / totals["Fee cut, central"]
            check = {}
            for label, base_of in (("used", {f: b for f, (b, _) in own.items()}), ("national", other)):
                r = engine.fee_cut_under_other_baseline(own, base_of, saving[0], saving[1])
                check[label] = {"baseline": clean(r["baseline"]), "fee_added": clean(r["added"]), "fee_low": clean(r["added"] * low_share),
                                "fee_high": clean(r["added"] * high_share), "public_cost": clean(r["public_cost"]),
                                "cost_per_added": clean(r["cost_per_added"])}
            baseline_check = check
        out["states"][fips] = {"abbr": abbr, "rough": bool(ns["packs"][abbr].get("rough")),
                               # Whether the state pack adds its own revenue rules (a construction sales tax, its own property tax formula).
                               "own_revenue": bool(ns["packs"][abbr].get("revenue")),
                               # What a new house pays in fees in the state's own cities (lowest and highest city, central case),
                               # beside the challenge's $50,000 benchmark (notebook 19); None without local fees.
                               "house_fees": house_fee_range(abbr, exposure),
                               # What the state already spends per new unit it helps build, for scale beside the fee cut (E11 step 3b).
                               "spending_context": [{**c, "per_unit": clean(c["dollars"] / c["units"])} for c in ns["packs"][abbr].get("spending_context", [])], "baseline": clean(totals["baseline, 5 years"]), "scenarios": scenarios, "counties": counties, "baseline_check": baseline_check,
                               # Each metro-size group's part of the state's results (review M4, D-166).
                               "metro_size": [{k: (clean(v, 4) if isinstance(v, float) else v) for k, v in r.items()} for r in metro.summarize(counties)],
                               # Removing parking minimums, the state's total by case and building type (None without city codes).
                               "parking": parking_of(ns, None, abbr),
                               # What the simulation adds (notebook 12, section 6a): its runs, the fee cut's net cost per added
                               # unit across them, and for each reform the inputs that move it most, in plain words.
                               "simulation": {"runs": runs,
                                              "fee_net_per_unit": {k: clean(v) for k, v in ns["INSIGHTS"][abbr]["fee_net_per_unit"].items()},
                                              "fee_net_over_1m": clean(ns["INSIGHTS"][abbr]["fee_net_over_1m"], 4),
                                              "drivers": {key: [[INPUT_WORDS.get(n, n), clean(r, 3)] for n, r in ns["INSIGHTS"][abbr]["drivers"][column]]
                                                          for key, column in (("fee", "Fee cut"), ("mid", "2-6 homes"), ("adu", "ADUs"))},
                                              # The share of each result's spread each input accounts for on its own, largest first.
                                              "variance_shares": {key: [[INPUT_WORDS.get(n, n), clean(sh, 3)] for n, sh in ns["INSIGHTS"][abbr]["variance_shares"][column]]
                                                                  for key, column in (("fee", "Fee cut"), ("mid", "2-6 homes"), ("adu", "ADUs"))},
                                              # The fee cut at fixed supply responses, every other input drawn, with the leader rule at each (review M2).
                                              "supply_checks": [{"label": c["label"], "value": clean(c["value"], 3), "reference": c["reference"],
                                                                 "added": {k: clean(v) for k, v in c["added"].items()},
                                                                 "net_per_unit": {k: clean(v) for k, v in c["net_per_unit"].items()},
                                                                 "leader": KEY_OF.get(c["leader"]), "most_by_middle": KEY_OF.get(c["most_by_middle"])}
                                                                for c in ns["INSIGHTS"][abbr]["supply_checks"]]},
                               # The challenge's fee per home and the share cut, from the state pack (Project tab).
                               "fee": {"benchmark": clean(fee["benchmark_fee"]), "cut": clean(fee["benchmark_cut"]), "shares": fee.get("category_shares")},
                               "unattributed": unattributed,
                               # Current ADU law: cities over this population already allow ADUs (None: no state ADU law yet).
                               "adu_law": {"cities_over": adu_law.get("current_threshold"), "unincorporated": bool(adu_law.get("current_unincorporated"))},
                               "permits_a_year": {k: clean(v) for k, v in permits_a_year.items()},
                               "small_building_ratio": {str(h): clean(v) for h, v in ns["SMALL_BUILDING_RATIO"][abbr].items()},
                               "sensitivity": [{"scenario": r["scenario"], "input": r["input"], "low": clean(r["low"]),
                                                "central": clean(r["central"]), "high": clean(r["high"])} for _, r in sens.iterrows()]}
    # The assumptions behind the numbers, from config/parameters.yaml and the notebook, for the
    # "How we calculated these numbers" and "Assumptions and limitations" sections.
    params = ns["params"]
    names = ["adu_uptake", "middle_housing_uptake", "uptake_ramp_first_year_share", "supply_response_to_cost", "soft_cost_share",
             "soft_cost_share_single_family", "adu_size_square_feet", "adu_cost_ratio", "new_home_square_feet",
             "operating_cost_single_home", "new_home_value_share_of_premium", "lender_min_loans", "horizon_years",
             "uptake_years_to_full_effect", "adu_share_new_homes", "fee_cut_land_absorption",
             "middle_housing_home_square_feet", "parking_share_dropped", "surface_parking_square_feet_per_space"]
    out["assumptions"] = {n: {k: clean(params[n].get(k)) if k in ("value", "low", "high") else params[n].get(k)
                              for k in ("value", "low", "high", "unit", "label", "source")} for n in names}
    first = ns["DIVISION"][next(iter(ns["STATES"]))]   # the division of the first state run (Arizona's: Mountain)
    out["inputs"] = {"mortgage_rate": clean(ns["MORTGAGE"]), "division_sale": clean(ns["division_sale"][first]),
                     "division_acs": clean(ns["division_acs"][first])}
    if os.environ.get("HOUSINGCAST_STATES"):
        # Rough states (no current housing laws added): one file each, loaded by the page only when picked.
        os.makedirs(ROUGH_DIR, exist_ok=True)
        for fips, state in out["states"].items():
            with open(os.path.join(ROUGH_DIR, f"{state['abbr']}.js"), "w", encoding="utf-8") as f:
                f.write("/* Generated by design/export_scenarios.py (HOUSINGCAST_STATES). Do not edit. */\n")
                f.write(f"(window.SCENARIOS_EXTRA = window.SCENARIOS_EXTRA || {{}})[{json.dumps(fips)}] = ")
                json.dump(state, f, separators=(",", ":"))
                f.write(";\n")
            print(f"wrote {os.path.relpath(f.name, ROOT)}")
        return
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("/* Generated by design/export_scenarios.py from src/housing_model/assemble.py (notebook 12). Do not edit. */\n")
        f.write("window.SCENARIOS = ")
        json.dump(out, f, separators=(",", ":"))
        f.write(";\n")
    print(f"wrote {os.path.relpath(OUT, ROOT)}")


if __name__ == "__main__":
    main()
