"""Summarize a verbose unittest log: what still needs a person, what needs work, what waits on the model.

Usage: python scripts/summarize_tests.py LOGFILE   (scripts/test.sh calls this; D-079)
Reads the skip messages written by tests/test_challenge_requirements.py and
docs/challenge-requirements/status.yaml for items no automated test covers.
"""
import os
import re
import sys

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = re.compile(r"\.\.\. skipped ['\"](\S+) (pending|you check|known gap)(?: \((\w+)\))?: (.*)['\"]\s*$")
DONE = ("met", "not_applicable", "retired")


def load_status():
    with open(os.path.join(ROOT, "docs/challenge-requirements/status.yaml"), encoding="utf-8") as f:
        return yaml.safe_load(f)["status"]


def parse(lines):
    """Group skip messages into {"you check": [(id, message)], "known gap": [...], "pending": [...]}."""
    groups = {"you check": [], "known gap": [], "pending": []}
    for line in lines:
        m = SKIP.search(line)
        if m:
            rid, kind, _status, msg = m.groups()
            groups[kind].append((rid, msg))
    return groups


def main(log_path):
    with open(log_path, encoding="utf-8") as f:
        groups = parse(f)
    status = load_status()
    gates = [s["id"] for s in status if s["id"].startswith("GATE-") and s["status"] not in DONE]
    human_only = [s["id"] for s in status if "human" in s["check"] and "ci" not in s["check"] and s["status"] not in DONE]

    def mark(rid):
        return f"{rid} *" if rid.startswith("GATE-") else rid

    def block(title, items):
        print(f"\n{title} ({len(items)})")
        for rid, msg in items:
            print(f"  {mark(rid):<11} {msg}")

    print("\n== Summary: no failures. Still open:")
    block("YOU CHECK: the automated part passes; a person confirms the rest, then marks it met in status.yaml",
          groups["you check"])
    block("KNOWN GAPS: work still to do", groups["known gap"])
    pend = groups["pending"]
    print(f"\nPENDING THE MODEL ({len(pend)}): " + ", ".join(rid for rid, _ in pend))
    print(f"\nNO AUTOMATED TEST, checked by a person ({len(human_only)}): see the Check column in "
          "docs/challenge-requirements/STATUS.md. Gates among them: "
          + (", ".join(g for g in gates if g in human_only) or "none"))
    print("\nEligibility gates not yet met (Rules 7d), marked *: " + (", ".join(gates) or "none"))


if __name__ == "__main__":
    main(sys.argv[1])
