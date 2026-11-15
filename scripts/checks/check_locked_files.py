#!/usr/bin/env python3
"""Fail if any locked file has been edited, renamed or deleted.

Some documents in HousingCast are historical records that must never change, such as the
checkpoint audit of 11 November 2026 in docs/audit/. They are "locked": config/locked_files.yaml
lists each one with its SHA-256 hash (a fingerprint that changes if even one character of the
file changes) and the decision that locked it (decision log D-070).

This script recomputes each fingerprint and compares it with the pinned one. Why it matters:
the test suite and CI run it, so an accidental edit to a historical record is caught before it
is merged. Run from anywhere:

    python3 scripts/checks/check_locked_files.py

Exit code 0 when every locked file is present and unchanged, 1 otherwise.
Standard library plus PyYAML.
"""

import hashlib
import os
import sys

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MANIFEST = os.path.join(ROOT, "config", "locked_files.yaml")


# --- Compare each locked file with its pinned hash ---
# The check itself, separate from printing, so the tests can run it on a temporary folder.

def check(manifest_path=MANIFEST, root=ROOT):
    """Check that every locked file still exists and still has its pinned fingerprint.

    Also reports entries without a path, hash or decision, and files listed twice.

    Args:
        manifest_path: The list of locked files (config/locked_files.yaml by default).
        root: The folder the listed paths are relative to.

    Returns:
        One readable message per problem, with the command that restores an edited file;
        an empty list when every locked file is intact.
    """
    with open(manifest_path, encoding="utf-8") as f:
        manifest = yaml.safe_load(f) or {}
    problems, seen = [], set()
    for entry in manifest.get("locked") or []:
        rel, expected = entry.get("path"), entry.get("sha256")
        if not rel or not expected or not entry.get("decision"):
            problems.append(f"{manifest_path}: each entry needs path, sha256 and decision ({entry})")
            continue
        if rel in seen:
            problems.append(f"{rel}: listed twice")
        seen.add(rel)
        path = os.path.join(root, rel)
        if not os.path.isfile(path):
            problems.append(f"{rel}: locked file is missing (renamed or deleted)")
            continue
        with open(path, "rb") as f:
            actual = hashlib.sha256(f.read()).hexdigest()
        if actual != expected:
            problems.append(f"{rel}: locked file was edited (hash {actual[:12]}, expected {expected[:12]}); "
                            "restore it with: git checkout HEAD -- \"" + rel + "\"")
    return problems


# --- Command line ---
# Prints the result for people and sets the exit code that scripts/test.sh and CI rely on.

def main():
    """Print the problems and a one-line result; return the exit code (0 when all is intact, 1 otherwise)."""
    problems = check()
    for p in problems:
        print(f"error: {p}", file=sys.stderr)
    with open(MANIFEST, encoding="utf-8") as f:
        n = len((yaml.safe_load(f) or {}).get("locked") or [])
    print(f"{n} locked files checked: {'OK' if not problems else f'{len(problems)} problem(s)'}")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
