#!/usr/bin/env python3
"""Check that the organizers' starter template files are intact (decision log D-071).

Background: the housing challenge's organizers gave every team a starter template repository
(a README, a submission checklist, CI settings and similar files). Teams may fill in its
placeholders and add to it, but must not remove or rewrite what the organizers wrote. This
script compares each template file in HousingCast with the organizers' version under the rule
(policy) recorded for it. Why it matters: it proves the submission still contains everything
the organizers require, and it runs in the test suite and CI.

Every file from the starter template (theturnout/housing-challenge-starter-template,
pinned in config/template_manifest.yaml) must still exist, and may change only as
its policy allows:

    locked      byte-for-byte unchanged
    add_only    every original line still present, in order; lines may be added
    fill_in     every original line that is not a [bracketed placeholder] still
                present, in order (spacing inside a line is ignored); placeholders
                may be replaced and new text added
    configured  changed only where the template says to configure it; pinned to
                the configured version, so any further change needs a decision

New files are always allowed. Usage:

    python3 scripts/checks/check_template.py               # check (CI runs this)
    python3 scripts/checks/check_template.py --pin DIR     # rebuild the manifest from a
                                                    # template clone (re-pinning
                                                    # needs a decision-log entry)

Unreplaced placeholders in fill_in files are reported; from the manifest's
`placeholder_deadline` (the feature freeze) they fail the check.

Exit code 0 when everything passes, 1 otherwise. Standard library plus PyYAML.
"""

import argparse
import datetime
import hashlib
import os
import re
import subprocess
import sys

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MANIFEST = os.path.join(ROOT, "config", "template_manifest.yaml")
POLICIES = {"locked", "add_only", "fill_in", "configured"}
LINK = re.compile(r"\[[^\]]*\]\([^)]*\)")


# --- Compare text line by line ---
# Small tools the policies share: a file fingerprint, a spacing-blind line form, splitting a
# template into fixed text and placeholders, and an in-order search.

def sha256(data):
    """Return the SHA-256 fingerprint of some bytes, as hex."""
    return hashlib.sha256(data).hexdigest()


def squash(line):
    """Return a line with leading and trailing spaces removed and every run of spaces collapsed to one, so spacing edits do not count."""
    return re.sub(r"\s+", " ", line).strip()


def split_fill_in(text, skip_comment_block=False):
    """Split a fill_in template into (kept lines, placeholder lines).

    A placeholder is any text in [square brackets] that is not a Markdown link;
    a placeholder can span several lines. With skip_comment_block, an HTML
    comment block (<!-- ... -->) is neither kept nor a placeholder: the README
    template tells teams to delete it. Empty lines are dropped and spacing is squashed.

    Returns:
        (lines that must stay, placeholder lines that teams should replace).
    """
    keep, placeholders = [], []
    in_placeholder = in_comment = False
    for raw in text.splitlines():
        line = squash(raw)
        if skip_comment_block and (in_comment or line.startswith("<!--")):
            in_comment = "-->" not in line
            continue
        if not line:
            continue
        bare = LINK.sub("", line)
        if in_placeholder or "[" in bare:
            placeholders.append(line)
            opened = bare.count("[") - bare.count("]")
            if in_placeholder:
                in_placeholder = "]" not in bare
            else:
                in_placeholder = opened > 0
            continue
        keep.append(line)
    return keep, placeholders


def in_order(needles, haystack):
    """Return the first required line not found, in order, among the current lines, or None if all are there.

    Args:
        needles: The lines that must appear, in this order.
        haystack: The file's current lines; other lines may sit between them.
    """
    it = iter(haystack)
    for needle in needles:
        if not any(needle == hay for hay in it):
            return needle
    return None


# --- Check each template file against its policy ---
# The check itself: each file in the manifest is held to its own policy.

def check(manifest_path=MANIFEST, root=ROOT, today=None):
    """Check every starter template file against its policy in the manifest.

    Placeholders not yet replaced are only notes until the manifest's `placeholder_deadline`;
    from that day they become a problem.

    Args:
        manifest_path: config/template_manifest.yaml by default.
        root: The repository root.
        today: The date to compare with the deadline; today by default.

    Returns:
        (problems, notes): readable messages; any problem fails the check.
    """
    with open(manifest_path, encoding="utf-8") as f:
        manifest = yaml.safe_load(f) or {}
    today = today or datetime.date.today()
    deadline = manifest.get("placeholder_deadline")
    if isinstance(deadline, str):
        deadline = datetime.date.fromisoformat(deadline)
    problems, notes, open_placeholders = [], [], 0
    for entry in manifest.get("files") or []:
        rel, policy = entry.get("path"), entry.get("policy")
        if policy not in POLICIES:
            problems.append(f"{rel}: unknown policy {policy!r}")
            continue
        path = os.path.join(root, rel)
        if not os.path.isfile(path):
            problems.append(f"{rel}: template file is missing; restore it from the template")
            continue
        with open(path, "rb") as f:
            data = f.read()
        if policy == "locked":
            if sha256(data) != entry["template_sha256"]:
                problems.append(f"{rel}: locked template file was changed; restore it from the template "
                                f"({manifest['template']['repository']} at commit {manifest['template']['commit'][:7]})")
        elif policy == "configured":
            if sha256(data) != entry["sha256"]:
                problems.append(f"{rel}: configured template file changed beyond its recorded "
                                f"configuration ({entry.get('decision')}); record a decision and update the manifest")
        elif policy == "add_only":
            current = data.decode("utf-8").splitlines()
            missing = in_order(entry["lines"], current)
            if missing is not None:
                problems.append(f"{rel}: a template line was removed or reordered: {missing!r}")
        elif policy == "fill_in":
            current = [squash(x) for x in data.decode("utf-8").splitlines() if squash(x)]
            missing = in_order(entry["keep"], current)
            if missing is not None:
                problems.append(f"{rel}: template text was edited or removed: {missing[:100]!r}")
            left = [p for p in entry.get("placeholders") or [] if p in current]
            if left:
                open_placeholders += len(left)
                notes.append(f"{rel}: {len(left)} template placeholder line(s) not yet replaced")
    if open_placeholders and deadline and today >= deadline:
        problems.append(f"{open_placeholders} template placeholder line(s) remain after the "
                        f"{deadline.isoformat()} deadline")
    return problems, notes


# --- Re-pin the manifest to a template clone ---
# Used only when the organizers update their template and a decision says to follow them.

def pin(template_dir, manifest_path=MANIFEST, root=ROOT):
    """Rebuild the manifest from a local copy (clone) of the organizers' template, keeping each file's policy and decision.

    New template files get the locked policy. Configured files are pinned to our current version.
    The manifest's comment header is kept and everything from "template:" on is rewritten.

    Returns:
        (the template's commit, the number of template files).
    """
    with open(manifest_path, encoding="utf-8") as f:
        old = yaml.safe_load(f) or {}
    commit = subprocess.run(["git", "rev-parse", "HEAD"], cwd=template_dir,
                            capture_output=True, text=True, check=True).stdout.strip()
    tracked = subprocess.run(["git", "ls-files"], cwd=template_dir,
                             capture_output=True, text=True, check=True).stdout.split()
    previous = {e["path"]: e for e in old.get("files") or []}
    files = []
    for rel in sorted(tracked):
        with open(os.path.join(template_dir, rel), "rb") as f:
            data = f.read()
        prev = previous.get(rel, {})
        entry = {"path": rel, "policy": prev.get("policy", "locked"), "template_sha256": sha256(data)}
        text = data.decode("utf-8")
        if entry["policy"] == "add_only":
            entry["lines"] = text.splitlines()
        elif entry["policy"] == "fill_in":
            entry["keep"], entry["placeholders"] = split_fill_in(text, prev.get("skip_comment_block", False))
            if prev.get("skip_comment_block"):
                entry["skip_comment_block"] = True
        elif entry["policy"] == "configured":
            with open(os.path.join(root, rel), "rb") as f:
                entry["sha256"] = sha256(f.read())
            entry["decision"] = prev.get("decision", "")
            entry["change"] = prev.get("change", "")
        files.append(entry)
    old["template"]["commit"] = commit
    old["files"] = files
    # Keep the manifest's comment header; rewrite everything from "template:" on.
    header = open(manifest_path, encoding="utf-8").read().split("\ntemplate:")[0]
    body = yaml.safe_dump({k: old[k] for k in ("template", "placeholder_deadline", "files")},
                          sort_keys=False, allow_unicode=True, width=1000)
    with open(manifest_path, "w", encoding="utf-8") as f:
        f.write(header + "\n" + body)
    return commit, len(files)


# --- Command line ---
# Runs the check (or the re-pin), prints the notes and problems, and sets the exit code CI relies on.

def main():
    """Check the template files, or re-pin the manifest with --pin; return the exit code (0 on success, 1 on any problem)."""
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--pin", metavar="TEMPLATE_DIR", help="rebuild the manifest from a template clone")
    args = parser.parse_args()
    if args.pin:
        commit, n = pin(args.pin)
        print(f"pinned {n} template files at commit {commit[:7]}; record a decision-log entry")
        return 0
    problems, notes = check()
    for n in notes:
        print(f"note: {n}")
    for p in problems:
        print(f"error: {p}", file=sys.stderr)
    with open(MANIFEST, encoding="utf-8") as f:
        count = len((yaml.safe_load(f) or {}).get("files") or [])
    print(f"{count} template files checked: {'OK' if not problems else f'{len(problems)} problem(s)'}")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
