"""Count how many new ADUs Arizona cities permitted each year, from their building-permit records.

Background: an accessory dwelling unit (ADU) is a second, smaller home on a lot that
already has a house, often called a casita or guest house in Arizona. Arizona's HB 2720
(Laws 2024, ch. 196) requires larger cities to allow them, so the number of ADU permits
is how HousingCast sees whether such a reform adds homes. Cities publish every building
permit they issue, but the text search that downloads them also catches pools, repairs,
new houses with a casita option and many other permits that are not new ADUs.

What this code does: it reads the candidate permits downloaded by
scripts/fetch_az_adu_permits.py (one per line of a CSV; street addresses already replaced
by an anonymous `site_key`), reads each permit's category and description, sorts it into
exactly one outcome, removes repeat permits for the same project, and writes the ADU
counts per city and year. Why it matters: these counts are the observed ADU numbers the
model and dashboard rest on, so every rule that drops a permit is listed here.

Each permit gets exactly one outcome (the `reason` column), tested in this order:

1. not_issued        No issue date (applied for, never issued).
2. non_residential   A commercial or service permit (Mesa COM/SVC; commercial
                     categories), such as an assisted-living building.
3. park_model        A park model, mobile or manufactured home placement.
4. no_adu_term       No ADU wording ("ADU", "accessory dwelling", "casita",
                     "guest house", "guest quarters") and not in an ADU
                     category. Catches "ADULT", "GUEST BATH" and similar.
5. ancillary_permit  A water, sewer, paving, electrical, plumbing, mechanical,
                     solar, pool, fence, sign or similar permit. These often
                     mention the casita but are not the building permit.
6. demolition        Demolishes or removes an ADU.
7. new_home          A new single-family house that includes a casita
                     (often a builder option). Not an ADU added to an
                     existing home. Wording where the new thing is the
                     ADU itself ("new guest house") is not a new home.
                     Includes builder master plans and "optional" casitas.
8. existing_adu_work Repairs, alterations or additions to an ADU that already
                     exists ("addition to existing casita"), or no wording
                     that creates a unit.
9. counted           An ADU permit, classified as detached, attached,
                     conversion or unspecified.

Counted permits are then de-duplicated: at the same property (`site_key`), a
later ADU permit issued within DEDUP_WINDOW_DAYS of the last counted one is
treated as the same project (revisions, re-issues, split permits) and marked
duplicate. A second ADU at the same property after that window counts again,
since HB 2720 allows more than one ADU per lot. Exact duplicate permit numbers
are dropped first.

Run:
    PYTHONPATH=src python3 -m housing_model.ingest.adu_permits IN_DIR OUT_DIR

Writes OUT_DIR/az_adu_permit_decisions.csv (one row per permit) and
OUT_DIR/az_adu_permits_by_city_year.csv (counts).
"""

import csv
import datetime
import glob
import os
import re
import sys
from collections import defaultdict

# --- Settings and the wording patterns behind each decision ---
# Each rule in the docstring above is a regular expression here, kept together so a reader can
# check the wording that sends a permit to each outcome without reading the logic.

DEDUP_WINDOW_DAYS = 540  # about 18 months

# Patterns are matched against upper-cased text: the description, or "category | subcategory".
ADU_TERMS = re.compile(
    r"\bADUS?\b|ACCESSORY\s+DWELLING|CASITAS?\b|GUEST\s*HOUSES?\b|GUEST\s+QUARTERS?\b"
)
ADU_CATEGORY = re.compile(r"GUEST\s*HOUSE|ACCESSORY\s+DWELLING|\bADU\b")
ANCILLARY = re.compile(
    r"WATER|SEWER|PAVING|ELECTRIC|PLUMB|MECHANICAL|\bMEP\b|SOLAR|PHOTOVOLTAIC|POOL|SPA\b|"
    r"FENCE|WALL\b|SIGN\b|FIRE|UTILITY|RIGHT.OF.WAY|ENCROACH|DRIVEWAY|GRADING|HVAC|ROOF"
)
DEMOLITION = re.compile(r"\b(DEMO|DEMOLISH|DEMOLITION|REMOVE|REMOVAL)\b")
NEW_HOME_CATEGORY = re.compile(r"NEW\s+SINGLE\s+FAMILY|\(SFR\)|SINGLE\s+FAMILY\s+\((?:DETACHED|ATTACHED)\)")
PARK_MODEL = re.compile(r"PARK\s+MODEL|MOBILE\s+HOME|MANUFACTURED\s+HOME|\(MBL\)|RV\s+PARK")
NON_RESIDENTIAL = re.compile(r"^(COM|SVC)\b|\bCOM\s*\(|COMMERCIAL")
BUILDER_HOME = re.compile(r"MASTER\s*PLAN|\bOPT(?:ION|IONAL)?\b\.?|\bMODEL\s+HOME|\b(?:ONE|TWO|SINGLE|1|2)[- ]STORY\b[^.;]{0,40}\b(?:RESIDENCE|DWELLING|SFR|HOME)\b")
EXISTING_ADU = re.compile(r"\b(?:TO|OF|ON|AT|FOR|IN|WITHIN)\s+(?:THE\s+|AN\s+|AN\s+)?EXISTING\s+(?:DETACHED\s+|ATTACHED\s+)?(?:CASITA|GUEST|ADU|ACCESSORY)")
ADDS_TO_HOME = re.compile(r"\bEXISTING\b|\bADDITION\b|\bCONVER(?:T|TING|SION)\b")
NEW_HOME_TEXT = re.compile(
    r"\bNEW\b[^.;]{0,80}?(?<!GUEST )\b(RESIDENCE|HOME|HOUSE|SFR|SINGLE[- ]FAMILY\s+(?:HOME|RESIDENCE|DWELLING))\b"
    r"|\bCUSTOM\s+HOME\b|^\W*SINGLE[- ]FAMILY\s+(?:RESIDENCE|HOME|DWELLING)\b"
)
# "NEW CASITA", "NEW 768 SF DETACHED ACCESSORY DWELLING UNIT": the new thing is the ADU itself.
ADU_IS_SUBJECT = re.compile(r"\bNEW\b\W+(?:(?!RESIDENCE|HOME|SFR|DWELLING\b)[^\W_]+\W+){0,3}?(?:ADUS?\b|ACCESSORY\s+DWELLING|CASITA|GUEST\s*(?:HOUSE|QUARTER))")
CREATES_UNIT = re.compile(
    r"\b(NEW|CONSTRUCT|CONSTRUCTION|BUILD|BUILT|ADD|ADDING|ADDITION|CONVERT|CONVERTING|"
    r"CONVERSION|CREATE|CREATING|ERECT)\b|REPLACE(?:D)?\s+WITH"
)
CONVERSION = re.compile(r"\bCONVER(T|TING|SION)\b|GARAGE\s+INTO")
ATTACHED = re.compile(r"\bATTACHED\b")
DETACHED = re.compile(r"\bDETACHED\b")

# Output columns: one row per permit in the decisions file, and the order of the count columns.
DECISION_COLUMNS = [
    "city", "permit_number", "issued_date", "year", "decision", "reason",
    "adu_type", "site_key", "duplicate_of", "category", "subcategory", "description",
]
COUNT_TYPES = ["detached", "attached", "conversion", "unspecified"]
EXCLUSION_REASONS = ["not_issued", "non_residential", "park_model", "no_adu_term", "ancillary_permit", "demolition",
                     "new_home", "existing_adu_work"]


# --- Decide one permit ---
# The nine-step rule from the module docstring, applied to a single permit on its own, so each
# outcome can be tested with one real permit description.

def classify(row):
    """Decide whether one building permit is a new ADU, and if so which type.

    Args:
        row: One permit as a dict with the candidate columns (`issued_date`, `category`,
            `subcategory`, `description`).

    Returns:
        A pair (reason, adu_type). reason is one of the nine outcomes in the module docstring;
        adu_type is "detached", "attached", "conversion" or "unspecified" for a counted permit,
        and "" otherwise.
    """
    text = (row.get("description") or "").upper()
    category = f"{row.get('category') or ''} | {row.get('subcategory') or ''}".upper()
    in_adu_category = bool(ADU_CATEGORY.search(category))

    # Steps 1 to 6 in the module docstring: clear-cut exclusions.
    if not row.get("issued_date"):
        return "not_issued", ""
    if NON_RESIDENTIAL.search(category):
        return "non_residential", ""
    if PARK_MODEL.search(category) or PARK_MODEL.search(text):
        return "park_model", ""
    if not (in_adu_category or ADU_TERMS.search(text)):
        return "no_adu_term", ""
    if not in_adu_category and ANCILLARY.search(category):
        return "ancillary_permit", ""
    if DEMOLITION.search(text) and not CREATES_UNIT.search(text):
        return "demolition", ""
    # Step 7: a new home that includes a casita, unless the ADU itself is what is new.
    subject = ADU_IS_SUBJECT.search(text)
    home = NEW_HOME_TEXT.search(text)
    # "New house ... and new guest house": the house comes first, so it is a new-home permit.
    adu_is_subject = bool(subject) and not (home and home.start() < subject.start())
    if not in_adu_category and re.search(r"MASTER\s*PLAN", text):
        return "new_home", ""
    if not in_adu_category and not adu_is_subject:
        if NEW_HOME_TEXT.search(text) or BUILDER_HOME.search(text):
            return "new_home", ""
        if NEW_HOME_CATEGORY.search(category) and not ADDS_TO_HOME.search(text):
            return "new_home", ""
    # Step 8: work on an ADU that already exists, or wording that creates no unit.
    if not in_adu_category and EXISTING_ADU.search(text):
        return "existing_adu_work", ""
    if not in_adu_category and not CREATES_UNIT.search(text):
        return "existing_adu_work", ""

    # Step 9: counted; classify the type of ADU.
    if CONVERSION.search(text):
        adu_type = "conversion"
    elif DETACHED.search(text) or (in_adu_category and not ATTACHED.search(text)):
        adu_type = "detached"
    elif ATTACHED.search(text) or "ADDITION" in category:
        adu_type = "attached"
    else:
        adu_type = "unspecified"
    return "counted", adu_type


# --- De-duplicate and count ---
# One ADU project can produce several permits (revisions, re-issues, split permits), so repeats
# are removed before the permits are added up per city and year.

def _date(value):
    """A YYYY-MM-DD string as a date, or None if empty."""
    return datetime.date.fromisoformat(value) if value else None


def decide(rows):
    """Give every downloaded permit its outcome, and mark repeat permits for the same ADU project.

    Exact repeats of a permit number in the same city are dropped first. Among counted permits,
    a later one at the same property (`site_key`) within DEDUP_WINDOW_DAYS of the last counted
    one becomes "duplicate" with reason "same_project".

    Args:
        rows: Permits as dicts with the candidate columns, from every city.

    Returns:
        One dict per unique permit with the DECISION_COLUMNS; `decision` is "counted",
        "excluded" or "duplicate".
    """
    # Drop exact duplicate permit numbers (same city), keeping the first.
    seen, unique = set(), []
    for r in rows:
        key = (r["city"], r["permit_number"])
        if key in seen:
            continue
        seen.add(key)
        unique.append(r)

    # Classify each permit.
    out = []
    for r in unique:
        reason, adu_type = classify(r)
        out.append({
            "city": r["city"], "permit_number": r["permit_number"],
            "issued_date": r.get("issued_date", ""),
            "year": (r.get("issued_date") or "")[:4],
            "decision": "counted" if reason == "counted" else "excluded",
            "reason": reason, "adu_type": adu_type, "site_key": r.get("site_key", ""),
            "duplicate_of": "", "category": r.get("category", ""),
            "subcategory": r.get("subcategory", ""), "description": r.get("description", ""),
        })

    # Mark later permits at the same property within the window as the same project.
    last_counted = {}
    for d in sorted((d for d in out if d["decision"] == "counted"),
                    key=lambda d: (d["issued_date"], d["permit_number"])):
        if not d["site_key"]:  # no address or parcel: cannot be matched, so always counted
            continue
        site = (d["city"], d["site_key"])
        prev = last_counted.get(site)
        if prev and (_date(d["issued_date"]) - _date(prev["issued_date"])).days <= DEDUP_WINDOW_DAYS:
            d["decision"], d["reason"], d["duplicate_of"] = "duplicate", "same_project", prev["permit_number"]
            continue
        last_counted[site] = d
    return out


def count(decisions):
    """Add up the permit outcomes into one line per city and year.

    Permits without an issue date have no year and are left out of the counts.

    Args:
        decisions: The per-permit dicts returned by decide().

    Returns:
        A list of dicts sorted by city and year, each with the ADU total, the total per ADU
        type, the duplicates, the number excluded for each reason and all candidate permits.
    """
    table = defaultdict(lambda: defaultdict(int))
    for d in decisions:
        if not d["year"]:
            continue
        t = table[(d["city"], d["year"])]
        t["candidate_permits"] += 1
        if d["decision"] == "counted":
            t["adu_total"] += 1
            t[d["adu_type"]] += 1
        elif d["decision"] == "duplicate":
            t["duplicates"] += 1
        else:
            t[f"excluded_{d['reason']}"] += 1
    rows = []
    for (city, year), t in sorted(table.items()):
        row = {"city": city, "year": year, "adu_total": t["adu_total"]}
        row.update({k: t[k] for k in COUNT_TYPES})
        row["duplicates"] = t["duplicates"]
        row.update({f"excluded_{k}": t[f"excluded_{k}"] for k in EXCLUSION_REASONS})
        row["candidate_permits"] = t["candidate_permits"]
        rows.append(row)
    return rows


# --- Read the candidate files and write the results ---
# The command-line entry point, run by hand after get_data.sh has downloaded the permits (the
# command is in the module docstring). design/build_dashboard_data.py calls decide() and count()
# directly instead.

def run(in_dir, out_dir):
    """Turn every city's downloaded permit file into the per-permit outcomes and the yearly ADU counts.

    Reads every *_adu_candidates.csv in in_dir and writes az_adu_permit_decisions.csv and
    az_adu_permits_by_city_year.csv to out_dir. Exits with an error if no candidate file is found.

    Returns:
        A pair (decisions, counts): the lists returned by decide() and count().
    """
    rows = []
    for path in sorted(glob.glob(os.path.join(in_dir, "*_adu_candidates.csv"))):
        with open(path, newline="", encoding="utf-8") as f:
            rows.extend(csv.DictReader(f))
    if not rows:
        sys.exit(f"error: no *_adu_candidates.csv files in {in_dir}")
    decisions = decide(rows)
    counts = count(decisions)
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "az_adu_permit_decisions.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=DECISION_COLUMNS)
        w.writeheader()
        w.writerows(decisions)
    with open(os.path.join(out_dir, "az_adu_permits_by_city_year.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(counts[0].keys()))
        w.writeheader()
        w.writerows(counts)
    return decisions, counts


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("usage: python3 -m housing_model.ingest.adu_permits IN_DIR OUT_DIR")
    _, counts = run(sys.argv[1], sys.argv[2])
    for r in counts:
        print(r["city"], r["year"], r["adu_total"])
