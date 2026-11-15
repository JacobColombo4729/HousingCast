"""List which of HousingCast's AI reviewer agents are due to run again (D-091).

Background: HousingCast uses AI agents (Claude Code helpers defined in .claude/agents/, such as
the commenter and the code reviewer) that each review one part of the repository and write a
dated review file in docs/reviews/. config/agent_schedule.yaml says which files each agent
watches and how often it must look again.

What this script does: for every agent it reads the date and commit of its latest review, then
says the agent is due if it has never reviewed, if a watched file's code changed since that
commit, if the review is older than the agent's maximum age, or if a milestone date has passed.
Edits that change only comments do not make an agent due (D-099). coverage_problems() also
checks that every file in the repository is watched by an agent or listed as unwatched (D-093).
Why it matters: it keeps the reviews current without anyone tracking dates by hand;
scripts/checks/summarize_tests.py shows the same list in every test run.

Usage: python3 scripts/checks/agent_schedule.py          # list every agent and whether it is due
       python3 scripts/checks/agent_schedule.py --due    # names of due agents only, one per line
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
# The inputs every later step needs: the schedule, the list of files in the repository, and
# what each agent's instructions tell it to read.

def load_schedule(root=ROOT):
    """Return each agent's schedule entry from config/agent_schedule.yaml, as {agent name: entry}."""
    with open(os.path.join(root, "config", "agent_schedule.yaml"), encoding="utf-8") as f:
        return (yaml.safe_load(f) or {}).get("agents") or {}


def _matches(path, pattern):
    """Return True if path is the watched file, or lies inside the watched folder (a pattern ending in /)."""
    return path.startswith(pattern) if pattern.endswith("/") else path == pattern


def repo_files(root=ROOT):
    """Return the sorted list of files git tracks, plus new files it would track (those not git-ignored)."""
    out = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=root,
                         capture_output=True, text=True, check=True)
    return sorted(set(out.stdout.splitlines()))


def reading_list(agent_md):
    """Return the files and folders an agent's instructions tell it to read.

    These are the backticked paths in the "## What to read" section of the agent's definition,
    stopping at "For context only" (context reading need not be watched).

    Args:
        agent_md: The text of the agent's .claude/agents/<name>.md file.
    """
    text = agent_md.split("## What to read", 1)[-1].split("\n## ", 1)[0]
    text = text.split("For context only", 1)[0]
    return re.findall(r"`([^`\s]+(?:/|\.[A-Za-z]+))`", text)


# --- Coverage: every file has an agent or a reason it has none (D-093) ---
# Without this, a new file could sit outside every agent's watch and never be reviewed.

def coverage_problems(root=ROOT, files=None):
    """List the problems with how the agents' watched paths cover the repository (D-093).

    Every unwatched entry needs a reason; every watched path matches a file; no path is both
    watched and unwatched; each agent's reading list is inside its watched paths; and every
    file is watched by an agent or listed as unwatched, not both.

    Args:
        root: The repository root.
        files: The repository files to check; by default, those from repo_files().

    Returns:
        One readable message per problem; an empty list when the coverage is complete.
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
# The rules that turn an agent's last review, the changes since then and today's date into a
# list of reasons to run it again.

def last_review(name, root=ROOT):
    """Find an agent's most recent review in docs/reviews/.

    Returns:
        (date folder name, commit recorded in the review), or (None, None) if the agent has
        never written a review.
    """
    paths = sorted(glob.glob(os.path.join(root, "docs", "reviews", "*", f"{name}.yaml")))
    if not paths:
        return None, None
    with open(paths[-1], encoding="utf-8") as f:
        review = yaml.safe_load(f) or {}
    return os.path.basename(os.path.dirname(paths[-1])), str(review.get("commit") or "")


def only_comments_changed(path, commit, root=ROOT):
    """Return True if a code file differs from its version at commit only in comments and docstrings (D-099).

    Uses the comparison rules in check_comment_only.py. Returns False for any file type those
    rules do not cover (such as Markdown or YAML), for a deleted file, a file not in that commit,
    or a file that no longer parses.
    """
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
    """List the watched files whose code, not just comments, changed since a commit.

    Counts both committed changes and uncommitted ones in the working folder.

    Args:
        commit: The commit of the agent's last review.
        watches: The agent's watched paths.
        root: The repository root.

    Returns:
        The sorted file paths, or None if git cannot tell (for example, an unknown commit).
    """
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
    """Give the reasons an agent is due to run again; an empty list means it is not due.

    Args:
        entry: The agent's schedule entry (`max_age_days`, `milestones`).
        last_date: The date of its last review as YYYY-MM-DD, or None if never reviewed.
        changed: The files changed since that review, or None if unknown.
        today: Today's date.

    Returns:
        Readable reasons, such as "never reviewed" or "milestone 2026-12-01 passed".
    """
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
    """Work out, for every scheduled agent, when it last reviewed and why it is due.

    Agents with `trigger_on_change: false` are not made due by changed files.

    Returns:
        A list of (agent name, last review date or None, list of reasons due).
    """
    today = today or datetime.date.today()
    rows = []
    for name, entry in load_schedule(root).items():
        last_date, commit = last_review(name, root)
        on_change = entry.get("trigger_on_change", True)
        changed = changed_since(commit, entry.get("watches") or ["."], root) if last_date and on_change else []
        rows.append((name, last_date, reasons_due(entry, last_date, changed, today)))
    return rows


# --- Command line ---
# The two ways to print the result: a full table for people, or bare names for scripts.

def main(argv):
    """Print every agent and whether it is due, or with --due only the names of due agents; return 0."""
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
