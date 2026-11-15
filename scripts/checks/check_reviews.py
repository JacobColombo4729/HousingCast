"""Check the agent review files in docs/reviews/ (D-090).

Usage: python3 scripts/checks/check_reviews.py      (scripts/test.sh runs this)

Each docs/reviews/<YYYY-MM-DD>/<agent>.yaml must follow docs/reviews/README.md: the agent has a
definition in .claude/agents/ and the date matches the folder. Then, by format:
- verdicts (`items`): every item assigned to the reviewer in status.yaml or template_guidance.yaml
  appears exactly once with a valid verdict and, unless it is cannot_assess, evidence that exists;
- proposals (`proposals`, the distiller): each proposal is complete, with files that exist and a
  decision of pending, yes, no or later;
- changes (`changes`, the commenter): each change names a file that exists and says what was done.
"""
import datetime
import glob
import os
import re
import subprocess
import sys

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VERDICTS = ("meets", "partly", "does_not_meet", "cannot_assess")
CHANGES = ("cut", "merge", "synthesize", "restructure", "rename", "rewrite", "add")
AXES = ("state", "dataset", "scenario", "year", "outcome", "none")
NEEDS_REFERENCES = ("cut", "merge", "synthesize", "restructure", "rename")
RISKS = ("low", "medium", "high")
DECISIONS = ("pending", "yes", "no", "later")


# --- Check each review format ---

def _existed(path, commit, root):
    """True if path exists now, or existed at the commit a review recorded (files may move later)."""
    if os.path.exists(os.path.join(root, path)):
        return True
    if not commit:
        return False
    out = subprocess.run(["git", "cat-file", "-e", f"{commit}:{path}"], cwd=root, capture_output=True)
    return out.returncode == 0


def _paths_missing(paths, root, commit=None):
    """The paths (with any :line suffix dropped) that exist neither now nor at the review's commit."""
    return [p for p in paths if not _existed(str(p).split(":")[0], commit, root)]


def principle_ids(root):
    """DP-n IDs defined in docs/standards/DESIGN_PRINCIPLES.md (D-095)."""
    path = os.path.join(root, "docs", "standards", "DESIGN_PRINCIPLES.md")
    if not os.path.exists(path):
        return set()
    with open(path, encoding="utf-8") as f:
        return set(re.findall(r"^### (DP-\d+)", f.read(), re.M))


def check_proposals(rel, review, root):
    """Problems with a distiller review (proposals format, D-094; format 2 adds essence, principles, axis, references, D-095)."""
    problems = []
    v2 = review.get("format", 1) >= 2
    known = principle_ids(root) if v2 else set()
    proposals = review.get("proposals") or []
    if not proposals:
        problems.append(f"{rel}: proposals is empty")
    ids = [p.get("id") for p in proposals]
    for pid in sorted({i for i in ids if ids.count(i) > 1}, key=str):
        problems.append(f"{rel}: proposal {pid} appears more than once")
    for p in proposals:
        where = f"{rel} {p.get('id')}"
        for field in ("title", "concept", "proposal", "why_simpler", "what_it_costs"):
            if not str(p.get(field) or "").strip():
                problems.append(f"{where}: {field} is empty")
        if p.get("change") not in CHANGES:
            problems.append(f"{where}: change {p.get('change')!r} not in {CHANGES}")
        if p.get("risk") not in RISKS:
            problems.append(f"{where}: risk {p.get('risk')!r} not in {RISKS}")
        if p.get("decision") not in DECISIONS:
            hint = " (quote it: bare yes/no are read as true/false)" if isinstance(p.get("decision"), bool) else ""
            problems.append(f"{where}: decision {p.get('decision')!r} not in {DECISIONS}{hint}")
        if not p.get("files"):
            problems.append(f"{where}: needs at least one file")
        for m in _paths_missing(p.get("files") or [], root, str(review.get("commit") or "")):
            problems.append(f"{where}: file does not exist: {m}")
        if not v2:
            continue
        if not str(p.get("essence") or "").strip():
            problems.append(f"{where}: essence is empty (the one sentence the proposed shape captures)")
        cited = p.get("principles") or []
        if not cited:
            problems.append(f"{where}: cite at least one principle from docs/standards/DESIGN_PRINCIPLES.md")
        for c in cited:
            if c not in known:
                problems.append(f"{where}: unknown principle {c!r}")
        if p.get("change") in ("add", "synthesize") and p.get("axis") not in AXES:
            problems.append(f"{where}: an {p.get('change')} proposal needs an axis in {AXES}")
        if p.get("change") in NEEDS_REFERENCES and not p.get("references"):
            problems.append(f"{where}: a {p.get('change')} proposal must list every file that references what changes")
    return problems


def check_changes(rel, review, root):
    """Problems with a commenter review (changes format, D-094): each change needs an existing file and what was done."""
    problems = []
    changes = review.get("changes") or []
    for c in changes:
        if not c.get("file") or not str(c.get("what") or "").strip():
            problems.append(f"{rel}: each change needs a file and what was done")
        elif _paths_missing([c["file"]], root, str(review.get("commit") or "")):
            problems.append(f"{rel}: file does not exist: {c['file']}")
    return problems


# --- Check one review file ---

def assignments(status_entries):
    """{reviewer: [requirement IDs]} from status.yaml entries."""
    out = {}
    for s in status_entries:
        if s.get("reviewer"):
            out.setdefault(s["reviewer"], []).append(s["id"])
    return out


def check_review(path, review, assigned, root=ROOT):
    """Problems with one review file (a list of strings)."""
    problems = []
    rel = os.path.relpath(path, root)
    folder, name = os.path.basename(os.path.dirname(path)), os.path.splitext(os.path.basename(path))[0]
    who = review.get("reviewer")
    if who != name:
        problems.append(f"{rel}: reviewer {who!r} does not match the file name")
    if not os.path.exists(os.path.join(root, ".claude", "agents", f"{name}.md")):
        problems.append(f"{rel}: no agent definition .claude/agents/{name}.md")
    if str(review.get("date")) != folder:
        problems.append(f"{rel}: date {review.get('date')!r} does not match the folder {folder}")
    if not review.get("commit") or not re.fullmatch(r"[0-9a-f]{7,40}", str(review["commit"])):
        problems.append(f"{rel}: commit must be a git commit hash")
    if not str(review.get("summary") or "").strip():
        problems.append(f"{rel}: summary is empty")
    if "proposals" in review:
        return problems + check_proposals(rel, review, root)
    if "changes" in review:
        return problems + check_changes(rel, review, root)
    # The verdicts format: every assigned item exactly once, each with a verdict and evidence.
    items = review.get("items") or []
    ids = [i.get("id") for i in items]
    mine = assigned.get(name, [])
    for rid in sorted(set(mine) - set(ids)):
        problems.append(f"{rel}: {rid} is assigned to {name} but not reviewed")
    for rid in sorted(set(ids) - set(mine)):
        problems.append(f"{rel}: {rid} is not assigned to {name} in status.yaml or template_guidance.yaml")
    for rid in sorted({r for r in ids if ids.count(r) > 1}):
        problems.append(f"{rel}: {rid} appears more than once")
    for item in items:
        where = f"{rel} {item.get('id')}"
        verdict = item.get("verdict")
        if verdict not in VERDICTS:
            problems.append(f"{where}: verdict {verdict!r} not in {VERDICTS}")
        if not str(item.get("reasoning") or "").strip():
            problems.append(f"{where}: reasoning is empty")
        evidence = item.get("evidence") or []
        if verdict != "cannot_assess" and not evidence:
            problems.append(f"{where}: needs at least one evidence path")
        for p in _paths_missing(evidence, root, str(review.get("commit") or "")):
            problems.append(f"{where}: evidence path does not exist, now or at the reviewed commit: {p}")
        if verdict in ("partly", "does_not_meet") and not item.get("fixes"):
            problems.append(f"{where}: a {verdict} verdict needs at least one fix")
    return problems


def latest_reviews(root=ROOT):
    """{reviewer: latest review date as a string} from docs/reviews/."""
    latest = {}
    for path in glob.glob(os.path.join(root, "docs", "reviews", "*", "*.yaml")):
        day = os.path.basename(os.path.dirname(path))
        name = os.path.splitext(os.path.basename(path))[0]
        if day > latest.get(name, ""):
            latest[name] = day
    return latest


# --- Command line ---

def main(root=ROOT):
    """Check every review file under docs/reviews/; print problems and return the exit code."""
    req = os.path.join(root, "docs", "challenge-requirements")
    with open(os.path.join(req, "status.yaml"), encoding="utf-8") as f:
        entries = yaml.safe_load(f)["status"]
    with open(os.path.join(req, "template_guidance.yaml"), encoding="utf-8") as f:
        entries += yaml.safe_load(f)["guidance"]
    assigned = assignments(entries)
    paths = sorted(glob.glob(os.path.join(root, "docs", "reviews", "*", "*.yaml")))
    problems = []
    for path in paths:
        folder = os.path.basename(os.path.dirname(path))
        try:
            datetime.date.fromisoformat(folder)
        except ValueError:
            problems.append(f"{os.path.relpath(path, root)}: folder {folder} is not a YYYY-MM-DD date")
            continue
        with open(path, encoding="utf-8") as f:
            problems += check_review(path, yaml.safe_load(f) or {}, assigned, root)
    for p in problems:
        print(f"error: {p}")
    if problems:
        return 1
    print(f"{len(paths)} agent review file(s) checked: OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
