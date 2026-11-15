"""Tests that the locked-file check notices a locked file being edited, renamed or deleted.

Covers scripts/checks/check_locked_files.py (decision D-070).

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
    """The real locked files in this repository."""

    def test_locked_files_in_this_repository_are_unchanged(self):
        self.assertEqual(clf.check(), [])


class CheckLogicTests(unittest.TestCase):
    """The check itself, on a temporary folder with one locked file."""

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

    def test_unchanged_file_passes(self):
        self.assertEqual(clf.check(self.manifest, self.root), [])

    def test_edited_file_fails(self):
        with open(self.file, "a") as f:
            f.write("edit\n")
        problems = clf.check(self.manifest, self.root)
        self.assertEqual(len(problems), 1)
        self.assertIn("was edited", problems[0])

    def test_deleted_file_fails(self):
        os.remove(self.file)
        problems = clf.check(self.manifest, self.root)
        self.assertEqual(len(problems), 1)
        self.assertIn("missing", problems[0])

    def test_entry_without_decision_fails(self):
        with open(self.manifest, "w") as f:
            f.write('locked:\n  - path: "locked/a.md"\n    sha256: "abc"\n')
        self.assertIn("needs path, sha256 and decision", clf.check(self.manifest, self.root)[0])


if __name__ == "__main__":
    unittest.main()
