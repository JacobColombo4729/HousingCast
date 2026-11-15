"""Tests that the locked-file check notices a locked file being edited, renamed or deleted.

Some HousingCast documents are historical records, such as the 11 November 2026 checkpoint
audit, and must never change (decision D-070). scripts/checks/check_locked_files.py compares each
one with the SHA-256 fingerprint pinned in config/locked_files.yaml.

These tests first check the real locked files in this repository, then build a temporary folder
with one locked file and edit it, delete it, or break its list entry, expecting the check to
report each problem. If one fails, an edit to a historical record could go unnoticed.

Run from the repository root:
    PYTHONPATH=src python3 -m unittest discover -s tests
"""

import hashlib
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts", "checks"))

import check_locked_files as clf  # noqa: E402


class RepositoryLockTests(unittest.TestCase):
    """Check the real locked files in this repository."""

    # The audit records committed in docs/audit/ match their pinned fingerprints: no problems.
    def test_locked_files_in_this_repository_are_unchanged(self):
        self.assertEqual(clf.check(), [])


class CheckLogicTests(unittest.TestCase):
    """Check the rules themselves on a temporary folder with one locked file, so a failure can be staged safely."""

    def setUp(self):
        """Create a temporary folder with one file and a manifest pinning its hash."""
        self.tmp = tempfile.TemporaryDirectory()
        self.root = self.tmp.name
        os.makedirs(os.path.join(self.root, "locked"))
        self.file = os.path.join(self.root, "locked", "a.md")
        with open(self.file, "w") as f:
            f.write("original\n")
        digest = hashlib.sha256(b"original\n").hexdigest()
        self.manifest = os.path.join(self.root, "manifest.yaml")
        with open(self.manifest, "w") as f:
            f.write(f'locked:\n  - path: "locked/a.md"\n    sha256: "{digest}"\n    decision: D-000\n')

    def tearDown(self):
        """Delete the temporary folder."""
        self.tmp.cleanup()

    # A locked file nobody touched passes.
    def test_unchanged_file_passes(self):
        self.assertEqual(clf.check(self.manifest, self.root), [])

    # Adding one line to a locked file changes its fingerprint: exactly one "was edited" problem.
    def test_edited_file_fails(self):
        with open(self.file, "a") as f:
            f.write("edit\n")
        problems = clf.check(self.manifest, self.root)
        self.assertEqual(len(problems), 1)
        self.assertIn("was edited", problems[0])

    # A deleted (or renamed) locked file is reported as missing.
    def test_deleted_file_fails(self):
        os.remove(self.file)
        problems = clf.check(self.manifest, self.root)
        self.assertEqual(len(problems), 1)
        self.assertIn("missing", problems[0])

    # A list entry that names no decision is rejected: every lock must say which decision made it.
    def test_entry_without_decision_fails(self):
        with open(self.manifest, "w") as f:
            f.write('locked:\n  - path: "locked/a.md"\n    sha256: "abc"\n')
        self.assertIn("needs path, sha256 and decision", clf.check(self.manifest, self.root)[0])


if __name__ == "__main__":
    unittest.main()
