"""Summarize a verbose unittest log: what you still need to check, what needs work, what waits on the model.

Usage: python scripts/checks/summarize_tests.py LOGFILE   (scripts/test.sh calls this; D-079, D-081, D-082)
Reads the skip messages written by tests/test_challenge_requirements.py, plus
docs/challenge-requirements/ for reminders, milestones, key dates and items no
automated test covers.
"""
import datetime
import os
import re
import sys

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REQ = os.path.join(ROOT, "docs", "challenge-requirements")
# One skip message from tests/test_challenge_requirements.py: "<ID> <kind> (<status>): <message>".
SKIP = re.compile(r"\.\.\. skipped ['\"](\S+) (pending|you check|before public|once public|at freeze|known gap)(?: \((\w+)\))?: (.*)['\"]\s*$")
DONE = ("met", "not_applicable", "retired")
DATE = re.compile(r"\d{4}-\d{2}-\d{2}")


# --- Read the test log and the requirement files ---

def _load(name):
    """The parsed YAML file docs/challenge-requirements/<name>."""
    with open(os.path.join(REQ, name), encoding="utf-8") as f:
        return yaml.safe_load(f)


def parse(lines):
    """Group skip messages by kind: {"you check": [(id, message)], "once public": [...], ...}."""
    groups = {"you check": [], "before public": [], "once public": [], "at freeze": [], "known gap": [], "pending": []}
    for line in lines:
        m = SKIP.search(line)
        if m:
            rid, kind, _status, msg = m.groups()
            groups[kind].append((rid, msg))
    return groups


# --- Key dates and milestones ---

def upcoming(key_dates, milestones, today):
    """[(date, label, official)] for dates from today on, soonest first."""
    items = []
    for key, value in (key_dates or {}).items():
        m = DATE.search(str(value))
        if m:
            items.append((datetime.date.fromisoformat(m.group()), key.replace("_", " "), True))
    for ms in milestones or []:
        items.append((datetime.date.fromisoformat(str(ms["date"])), ms["what"], False))
    return sorted(i for i in items if i[0] >= today)


def countdown(key_dates, milestones, today):
    """Lines for COMING UP: each upcoming date, its label and the days left."""
    parts = []
    for d, label, official in upcoming(key_dates, milestones, today):
        tag = " [official]" if official else ""
        parts.append(f"  {d:%b} {d.day:<2}  {label}{tag} ({(d - today).days} days)")
    return parts


# --- Print the summary ---

def main(log_path, today=None):
    """Print the end-of-run summary for the unittest log at log_path."""
    # --- Gather the open requirements, gates and reminders ---
    today = today or datetime.date.today()
    with open(log_path, encoding="utf-8") as f:
        groups = parse(f)
    st_file = _load("status.yaml")
    status = st_file["status"]
    guidance = _load("template_guidance.yaml")["guidance"]
    reqs = _load("challenge_requirements.yaml")
    key_dates = reqs.get("key_dates")
    gate_ids = {r["id"] for r in reqs["requirements"] if r.get("kind") == "gate"}  # GATE-8 is kind process
    gates = [s["id"] for s in status if s["id"] in gate_ids and s["status"] not in DONE]
    human_only = [s["id"] for s in status if "human" in s["check"] and "ci" not in s["check"] and s["status"] not in DONE]
    reminders = [(e["id"], e["remind"]) for e in status + guidance if e.get("remind")]

    def mark(rid):
        """The requirement ID, with * when it is an eligibility gate still open."""
        return f"{rid} *" if rid in gates else rid

    def block(title, items):
        """Print a titled list of (ID, message) pairs with its count."""
        print(f"\n{title} ({len(items)})")
        for rid, msg in items:
            print(f"  {mark(rid):<11} {msg}")

    # --- Dates, reminders and the test results that need a person ---
    print("\n== Summary: no failures.")
    dates = countdown(key_dates, st_file.get("milestones"), today)
    if dates:
        print("\nCOMING UP")
        print("\n".join(dates))
    if reminders:
        print(f"\nREMINDERS ({len(reminders)})")
        for rid, text in reminders:
            print(f"  {rid:<11} {text}")
    block("TO CHECK", groups["you check"])
    block("KNOWN GAPS", groups["known gap"])
    pend = groups["pending"]
    print(f"\nPENDING THE MODEL ({len(pend)}): " + ", ".join(rid for rid, _ in pend))
    # --- Agent reviews that are due (D-091) ---
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import agent_schedule
    agent_items = [x for x in status + guidance if "agent" in x["check"] and x["status"] not in DONE]
    unassigned = [x["id"] for x in agent_items if not x.get("reviewer")]
    rows = agent_schedule.status(ROOT, today)
    due = [name for name, _, reasons in rows if reasons]
    print(f"\nAGENT REVIEWS ({len(due)} due; run with /run-agent <agent>, /run-agent due or /run-agent all)")
    for name, last, reasons in rows:
        n = sum(1 for x in agent_items if x.get("reviewer") == name)
        state = "DUE: " + "; ".join(reasons) if reasons else "up to date"
        items = f"{n} open item(s), " if n else ""
        print(f"  {name:<22} {items}last review {last or 'never'}; {state}")
    if unassigned:
        print(f"  no reviewer yet ({len(unassigned)}): " + ", ".join(unassigned))
    with open(os.path.join(ROOT, "config", "agent_schedule.yaml"), encoding="utf-8") as f:
        pending = [u for u in (yaml.safe_load(f) or {}).get("unwatched") or [] if u.get("until")]
    if pending:
        print(f"  paths no agent watches yet ({len(pending)}), waiting for: "
              + ", ".join(sorted({u["until"] for u in pending})))
    # --- Requirements no test covers, then the later checklists ---
    print(f"\nNOT TESTED BY THIS RUN ({len(human_only)}): open requirements that need judgment rather than a test, "
          "such as eligibility, legal terms, and judging criteria like interface clarity or policy insight. "
          "Nothing to do now; you review them at the full requirements review (Dec 1). "
          "Each one's status: docs/challenge-requirements/STATUS.md")
    block("BEFORE GOING PUBLIC", groups["before public"])
    block("ONCE PUBLIC", groups["once public"])
    block("AT CODE FREEZE", groups["at freeze"])
    print("\nEligibility gates not yet met (Rules 7d), marked *: " + (", ".join(gates) or "none"))


if __name__ == "__main__":
    main(sys.argv[1])
