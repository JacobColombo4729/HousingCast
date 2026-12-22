#!/usr/bin/env python3
"""Fill the model's results into the written deliverables (review M3: one model run for every number).

docs/templates/ holds each document with its model results as {placeholders}; this script fills them from the same
generated data the dashboard reads (design/mockups/v5/data/), so a rebuild updates the documents too, and
tests/test_one_run.py fails if a committed document differs from what this script would write.

Run: python3 scripts/build_docs.py  (scripts/rebuild.sh runs it after the model and the site data).
"""
import json
import math
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "design", "mockups", "v5", "data")
TEMPLATES = os.path.join(ROOT, "docs", "templates")
OUT = os.path.join(ROOT, "docs")


def load(name):
    """Read one generated data file (window.X = {...};) as a dict."""
    with open(os.path.join(DATA, name), encoding="utf-8") as f:
        text = f.read()
    if name == "scenarios.js":
        return json.loads(text[text.index("=", text.index("window")) + 1:].strip().rstrip(";"))
    return json.loads(text[text.index("] = ") + 4:].strip().rstrip(";"))


def load_site():
    """Read the site file (window.SITE = {...};) as a dict."""
    with open(os.path.join(DATA, "site.js"), encoding="utf-8") as f:
        text = f.read()
    return json.loads(text[text.index("{"):text.rstrip().rstrip(";").rindex("}") + 1])


def blind_values():
    """The Scottsdale blind test's result, as scored from the counts (site.js; notebook 25)."""
    b = load_site().get("blind")
    if not b:
        return {"blind_sentence": "The blind test, Scottsdale's 2025 ADU and guest-house permits predicted before anyone opened them (notebook 25), is still to be counted.",
                "blind_mid": "n/a", "blind_lo": "n/a", "blind_hi": "n/a", "blind_added": "n/a", "blind_where": "n/a", "blind_verdict": ""}
    where = "inside" if b["inside"] else b["side"]
    swing = "more than" if b["added"] > b["spread_high"] else "within"
    verdict = ("By its rule the test passes." if b["inside"] else
               f"By its rule the test fails; the model is not changed to fit it, and the ADU estimate may run {'high' if b['side'] == 'below' else 'low'} in cities like Scottsdale.")
    return {"blind_mid": f"{b['middle']:.1f}", "blind_lo": f"{b['low']:.1f}", "blind_hi": f"{b['high']:.1f}",
            "blind_added": f"{b['added']:.1f}", "blind_where": where,
            "blind_verdict": (", so by its own rule the test passes." if b["inside"] else
                              f", so by its own rule the test fails. We did not change the model to fit it; the result suggests the ADU estimate "
                              f"may run {'high' if b['side'] == 'below' else 'low'} in cities like Scottsdale."),
            "blind_sentence": (f"The blind test, Scottsdale's 2025 ADU and guest-house permits predicted before anyone on the team opened them "
                               f"(middle {b['middle']:.1f} added, 80% range {b['low']:.1f} to {b['high']:.1f}), came in {where} the range: Scottsdale added "
                               f"{b['added']:.1f}, {b['share_of_middle'] * 100:.0f}% of the middle, {swing} the 2022-2024 years' own swings "
                               f"({b['spread_low']:.1f} to +{b['spread_high']:.1f}) (`config/preregistration.yaml`, BLIND-SCOTTSDALE; notebook 25). {verdict}")}


def r50(v):
    """Housing units exactly as the site writes them (core.js r50): the nearest 50 from 1,000, else the nearest 10."""
    step = 50 if abs(v) >= 1000 else 10
    return f"{math.floor(v / step + 0.5) * step:,}"


def r100(v):
    """Dollars per unit as the site writes them: to the nearest 100, with thousands separators."""
    return f"{int(v / 100 + 0.5) * 100:,}"


def usd(v):
    """Dollars: millions to two decimals, else to the nearest thousand."""
    return f"${v / 1e6:.2f} million" if v >= 1e6 else f"${int(v / 1000 + 0.5) * 1000:,}"


def usd_big(v):
    """Large totals: billions to one decimal, else millions to the nearest million."""
    return f"${v / 1e9:.1f} billion" if v >= 1e9 else f"${v / 1e6:.0f} million"


def pays_in(counties, room, lots):
    """Counties where the typical project pays, with the share of lots and units they hold (review M4; core.js paysIn)."""
    every = list(counties.values())
    priced = [c for c in every if c.get(room) is not None]
    paying = [c for c in priced if c[room] >= 0]

    def share(part, whole, key):
        total = sum(c.get(key) or 0 for c in whole)
        return f"{math.floor(100 * sum(c.get(key) or 0 for c in part) / total + 0.5):.0f}%" if total else "n/a"

    return (f"{len(paying)} of {len(priced)} counties, which hold {share(paying, priced, lots)} of the newly allowed lots "
            f"and {share(paying, every, 'baseline')} of the units permitted")


def values():
    """Every model result the documents quote, by placeholder name, from the generated data."""
    S = load("scenarios.js")
    out = {"run": f"{S['built']}, commit {S['commit']}", **blind_values()}
    for fips, ab in (("04", "az"),):
        st = S["states"][fips]
        sc = {x["key"]: x for x in st["scenarios"]}
        sim = st.get("simulation") or {}
        out[f"base_{ab}"] = r50(st["baseline"])
        out[f"base_year_{ab}"] = r50(st["baseline"] / 5)
        out[f"base_national_{ab}"] = r50(st["baseline_check"]["national"]["baseline"])
        for key in ("fee", "mid", "adu"):
            x = sc[key]
            out[f"{key}_{ab}"], out[f"{key}_lo_{ab}"], out[f"{key}_hi_{ab}"] = r50(x["central"]), r50(x["low"]), r50(x["high"])
            out[f"{key}_share_{ab}"] = f"{x['share_largest'] * 100:.0f}%"
            if x["net_per_extra_home"] is not None and x["net_per_extra_home"] < 0:
                out[f"{key}_back_{ab}"] = f"${r100(-x['net_per_extra_home'])}"
                out[f"{key}_back_total_{ab}"] = usd_big(x["revenue"])
        for key in ("fee", "adu", "mid"):
            x = sc[key]
            out[f"{key}_inputs_central_{ab}"] = r50(x["inputs_central"])
            out[f"{key}_gap_{ab}"] = f"{abs(x['central'] / x['inputs_central'] - 1) * 100:.0f}%" if x.get("inputs_central") else "n/a"
        for kind, room, lots in (("mid", "mid_room", "eligible_mid"), ("adu", "adu_room", "eligible_adu")):
            out[f"{kind}_pays_{ab}"] = pays_in(st["counties"], room, lots)
        fee = sc["fee"]
        out[f"fee_pct_{ab}"] = f"{fee['central'] / st['baseline'] * 100:.1f}%"
        out[f"fee_one_in_{ab}"] = f"{st['baseline'] / fee['central']:.0f}"
        r = sim.get("fee_net_per_unit") or {}
        # The simulation's middle, so the figure and its 80% range come from the same runs (decided 2026-12-05).
        out[f"fee_net_{ab}"] = usd(r.get("p50", fee["net_per_extra_home"]))
        out[f"fee_forgone_{ab}"] = usd_big(fee["public_cost"])
        out[f"fee_net_lo_{ab}"], out[f"fee_net_hi_{ab}"] = usd(r.get("p10", 0)), usd(r.get("p90", 0))
        out[f"fee_over_1m_{ab}"] = f"{sim.get('fee_net_over_1m', 0) * 100:.0f}%"
        published = {c["reference"]: c for c in sim.get("supply_checks", []) if c.get("reference")}
        for ref, name in (("R95", "wheaton"), ("R31", "saiz")):
            if ref in published:
                out[f"{name}_net_{ab}"] = usd(published[ref]["net_per_unit"]["p50"])
                out[f"{name}_added_{ab}"] = r50(published[ref]["added"]["p50"])
        # Parking, also modeled where a city's parking code was read: the state's added units, as Pro Forma's state row
        # shows them (to the unit), and the counties with a result.
        parked = [c for c in st["counties"].values() if c.get("parking")]
        out[f"parking_{ab}"] = f"{math.floor(sum(p['added'] for c in parked for p in c['parking']['central'].values()) + 0.5):,}"
        names = [c["name"].replace(" County", "") for c in parked]
        out[f"parking_where_{ab}"] = ", ".join(names[:-1]) + " and " + names[-1] if len(names) > 1 else (names[0] if names else "no county")
        # Every input's one-at-a-time swing (notebook 12, section 7), as a table: added units with that input at its low
        # and high end, every other input central.
        reform = {"fee cut": "Reform 1: Fee reduction", "2-6": "Reform 2: 2 to 6 units", "ADU": "Reform 3: ADUs"}
        rows = sorted(st.get("sensitivity", []), key=lambda r: (list(reform).index(r["scenario"]), -(r["high"] - r["low"])))
        out[f"sens_table_{ab}"] = "\n".join(["| Reform | Input (low / high) | Low end | Every input central | High end |", "| --- | --- | --- | --- | --- |"] +
            [f"| {reform[r['scenario']]} | {r['input']} | {r50(r['low'])} | {r50(r['central'])} | {r50(r['high'])} |" for r in rows])
        # The worked example: Maricopa County, the typical projects and their results, as the Pro Forma tab shows them.
        mc = st["counties"].get(f"{fips}013")
        if mc:
            usd0 = lambda v: ("-$" if v < 0 else "$") + f"{abs(math.floor(v + 0.5)):,}"
            for kind, p in (("house", mc["house"]), ("adu", mc["adu"]), ("duplex", mc["sizes"]["2"])):
                for part in ("land", "construction", "soft costs", "value"):
                    out[f"mc_{kind}_{part.split()[0]}"] = usd0(p[part])
                out[f"mc_{kind}_total"] = usd0(p["land"] + p["construction"] + p["soft costs"])
                out[f"mc_{kind}_margin"] = usd0(p["value"] - p["land"] - p["construction"] - p["soft costs"])
            out["mc_baseline"] = r50(mc["baseline"])
            out["mc_fee_homes"], out["mc_mid_homes"], out["mc_adu_homes"] = r50(mc["fee_homes"]), r50(mc["mid_homes"]), r50(mc["adu_homes"])
            out["mc_eligible_mid"], out["mc_eligible_adu"] = r50(mc["eligible_mid"]), r50(mc["eligible_adu"])
            out["mc_fee_price"] = usd0(mc["fee_price"])
            out["mc_parking"] = f"{math.floor(sum(x['added'] for x in mc['parking']['central'].values()) + 0.5):,}" if mc.get("parking") else "none"
        # The state's split of the benchmark fee into the challenge's four categories (notebook 19).
        shares = st.get("fee", {}).get("shares", {})
        for cat in ("impact", "building", "environmental", "planning"):
            out[f"fee_share_{cat}_{ab}"] = f"{shares.get(cat, 0) * 100:.0f}%"
        sens = {(row["scenario"], row["input"].split(" (")[0]): row for row in st.get("sensitivity", [])}
        for (scn, name), key in ((("2-6", "uptake rate"), "uptake_mid"), (("ADU", "uptake rate"), "uptake_adu"),
                                 (("2-6", "value of new housing"), "value_mid"), (("fee cut", "supply response"), "response_fee"),
                                 (("fee cut", "share into land prices"), "land_fee")):
            row = sens.get((scn, name))
            if row:
                out[f"{key}_lo_{ab}"], out[f"{key}_hi_{ab}"] = r50(row["low"]), r50(row["high"])
    return out


def render(name, vals=None):
    """One document, filled from the data."""
    with open(os.path.join(TEMPLATES, name), encoding="utf-8") as f:
        return f.read().format_map(vals or values())


def main():
    """Write every document in docs/templates/ to docs/, filled from the data."""
    vals = values()
    for name in sorted(os.listdir(TEMPLATES)):
        if name.endswith(".md"):
            with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
                f.write(render(name, vals))
            print(f"wrote docs/{name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
