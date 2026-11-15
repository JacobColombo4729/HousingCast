"""List which reviewer agents are due to run (D-091), from config/agent_schedule.yaml and docs/reviews/.

Usage: python3 scripts/checks/agent_schedule.py          # list every agent and whether it is due
       python3 scripts/checks/agent_schedule.py --due    # names of due agents only, one per line

scripts/checks/summarize_tests.py shows the same in every test run. Edits that change only comments
do not make an agent due (D-099). coverage_problems() checks that every file has an agent (D-093).
"""
import datetime
import glob
import os
import re
import subprocess
import sys

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # for check_comment_only


# --- Read the schedule and the repository files ---

def load_schedule(root=ROOT):
    """The agents section of config/agent_schedule.yaml: {agent name: entry}."""
    with open(os.path.join(root, "config", "agent_schedule.yaml"), encoding="utf-8") as f:
        return (yaml.safe_load(f) or {}).get("agents") or {}


def _matches(path, pattern):
    """True if path is the watched file, or lies inside the watched folder (a pattern ending in /)."""
    return path.startswith(pattern) if pattern.endswith("/") else path == pattern


def repo_files(root=ROOT):
    """Files git tracks or would track (not ignored)."""
    out = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=root,
                         capture_output=True, text=True, check=True)
    return sorted(set(out.stdout.splitlines()))


def reading_list(agent_md):
    """Backticked paths an agent definition lists under 'What to read', before the context-only line."""
    text = agent_md.split("## What to read", 1)[-1].split("\n## ", 1)[0]
    text = text.split("For context only", 1)[0]
    return re.findall(r"`([^`\s]+(?:/|\.[A-Za-z]+))`", text)


# --- Coverage: every file has an agent or a reason it has none (D-093) ---

def coverage_problems(root=ROOT, files=None):
    """List the problems with how the agents' watched paths cover the repository (D-093).

    Every file has an owner; watched paths exist; no path is both watched and unwatched;
    each agent's reading list is inside its watched paths.
    """
    with open(os.path.join(root, "config", "agent_schedule.yaml"), encoding="utf-8") as f:
        cfg = yaml.safe_load(f) or {}
    agents = cfg.get("agents") or {}
    unwatched = [u["path"] for u in cfg.get("unwatched") or []]
    files = repo_files(root) if files is None else files
    problems = []
    for u in cfg.get("unwatched") or []:
        if not u.get("reason"):
            problems.append(f"unwatched {u.get('path')}: needs a reason")
    for name, entry in agents.items():
        watches = entry.get("watches") or []
        for w in watches:
            if not any(_matches(f, w) for f in files):
                problems.append(f"{name} watches {w}, which matches no file")
            if w in unwatched:
                problems.append(f"{w} is both watched by {name} and listed as unwatched")
        md = os.path.join(root, ".claude", "agents", f"{name}.md")
        if os.path.exists(md):
            with open(md, encoding="utf-8") as f:
                for path in reading_list(f.read()):
                    if not any(_matches(path, w) or _matches(path + "/", w) for w in watches):
                        problems.append(f"{name} is told to read {path}, which it does not watch")
    for f in files:
        watched = [n for n, e in agents.items() if any(_matches(f, w) for w in e.get("watches") or [])]
        if not watched and not any(_matches(f, u) for u in unwatched):
            problems.append(f"{f}: no agent watches it and it is not listed under unwatched")
        if watched and any(_matches(f, u) for u in unwatched):
            problems.append(f"{f}: watched by {', '.join(watched)} but also listed under unwatched")
    return problems


# --- Decide which agents are due (D-091) ---

def last_review(name, root=ROOT):
    """(date string, commit) of the agent's latest review, or (None, None)."""
    paths = sorted(glob.glob(os.path.join(root, "docs", "reviews", "*", f"{name}.yaml")))
    if not paths:
        return None, None
    with open(paths[-1], encoding="utf-8") as f:
        review = yaml.safe_load(f) or {}
    return os.path.basename(os.path.dirname(paths[-1])), str(review.get("commit") or "")


def only_comments_changed(path, commit, root=ROOT):
    """True if a code file differs from its version at commit only in comments and docstrings (D-099)."""
    import check_comment_only
    normalize = check_comment_only.NORMALIZERS.get(os.path.splitext(path)[1])
    full = os.path.join(root, path)
    if normalize is None or not os.path.exists(full):
        return False
    before = subprocess.run(["git", "show", f"{commit}:{path}"], cwd=root, capture_output=True, text=True)
    if before.returncode != 0:
        return False
    with open(full, encoding="utf-8") as f:
        now = f.read()
    try:
        return normalize(before.stdout) == normalize(now)
    except SyntaxError:
        return False


def changed_since(commit, watches, root=ROOT):
    """Watched files whose content, not just comments, changed since commit; None if git cannot tell."""
    try:
        committed = subprocess.run(["git", "diff", "--name-only", f"{commit}..HEAD", "--", *watches],
                                   cwd=root, capture_output=True, text=True, check=True).stdout.split()
        local = subprocess.run(["git", "status", "--porcelain", "--", *watches],
                               cwd=root, capture_output=True, text=True, check=True).stdout.splitlines()
    except (OSError, subprocess.CalledProcessError):
        return None
    # Porcelain lines are "XY path": two status letters and a space before the file name.
    changed = set(committed) | {line[3:] for line in local if len(line) > 3}
    # Comment-only edits (for example the commenter's) do not make an agent due (D-099).
    return sorted(f for f in changed if not only_comments_changed(f, commit, root))


def reasons_due(entry, last_date, changed, today):
    """Why an agent is due (empty list: not due). changed is a list of files, or None if unknown."""
    if last_date is None:
        return ["never reviewed"]
    reasons = []
    if changed is None:
        reasons.append("cannot tell what changed since the last review")
    elif changed:
        shown = ", ".join(changed[:3]) + (f" and {len(changed) - 3} more" if len(changed) > 3 else "")
        reasons.append(f"changed since last review: {shown}")
    last = datetime.date.fromisoformat(last_date)
    age = (today - last).days
    if entry.get("max_age_days") and age > entry["max_age_days"]:
        reasons.append(f"last review {age} days ago (every {entry['max_age_days']} days)")
    for m in entry.get("milestones") or []:
        d = datetime.date.fromisoformat(str(m))
        if last < d <= today:
            reasons.append(f"milestone {d} passed")
    return reasons


def status(root=ROOT, today=None):
    """[(agent, last review date or None, reasons due)] for every scheduled agent."""
    today = today or datetime.date.today()
    rows = []
    for name, entry in load_schedule(root).items():
        last_date, commit = last_review(name, root)
        on_change = entry.get("trigger_on_change", True)
        changed = changed_since(commit, entry.get("watches") or ["."], root) if last_date and on_change else []
        rows.append((name, last_date, reasons_due(entry, last_date, changed, today)))
    return rows


# --- Command line ---

def main(argv):
    """Print every agent and whether it is due, or with --due only the due names; return 0."""
    rows = status()
    if "--due" in argv:
        for name, _, reasons in rows:
            if reasons:
                print(name)
        return 0
    for name, last, reasons in rows:
        print(f"{name:<24} last review: {last or 'never':<10}  " + ("DUE: " + "; ".join(reasons) if reasons else "up to date"))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
