"""Tests that the starter-template check notices any change the template rules forbid.

Covers scripts/checks/check_template.py (decision D-071).

Run from the repository root:
    PYTHONPATH=src python3 -m unittest discover -s tests
"""

import datetime
import hashlib
import os
import sys
import tempfile
import unittest

import yaml

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts", "checks"))

import check_template as ct  # noqa: E402


class RepositoryTemplateTests(unittest.TestCase):
    """The real template files in this repository."""

    def test_template_files_in_this_repository_follow_their_policies(self):
        problems, _ = ct.check()
        self.assertEqual(problems, [])


class FillInParsingTests(unittest.TestCase):
    """Splitting a fill_in template into kept lines and placeholders."""

    def test_placeholders_links_and_comment_block(self):
        text = ("<!--\ndelete me\n-->\n# [Project name]\n## Data\n"
                "See [the rules](https://example.org) first.\n"
                "[Describe your data,\nacross two lines.]\nKeep this line.\n")
        keep, placeholders = ct.split_fill_in(text, skip_comment_block=True)
        self.assertEqual(keep, ["## Data", "See [the rules](https://example.org) first.", "Keep this line."])
        self.assertEqual(placeholders, ["# [Project name]", "[Describe your data,", "across two lines.]"])

    def test_in_order(self):
        self.assertIsNone(ct.in_order(["a", "c"], ["a", "b", "c"]))
        self.assertEqual(ct.in_order(["c", "a"], ["a", "b", "c"]), "a")


class CheckPolicyTests(unittest.TestCase):
    """Each policy (locked, add_only, fill_in, configured), on a temporary folder."""

    def setUp(self):
        """Create an empty temporary folder."""
        self.tmp = tempfile.TemporaryDirectory()
        self.root = self.tmp.name

    def tearDown(self):
        """Delete the temporary folder."""
        self.tmp.cleanup()

    def write(self, rel, text):
        """Write text to rel in the temporary folder; return its SHA-256."""
        path = os.path.join(self.root, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w") as f:
            f.write(text)
        return hashlib.sha256(text.encode()).hexdigest()

    def manifest(self, files, deadline="2026-12-10"):
        """Write a manifest listing files; return its path."""
        path = os.path.join(self.root, "manifest.yaml")
        with open(path, "w") as f:
            yaml.safe_dump({"template": {"repository": "t/t", "commit": "abc1234"},
                            "placeholder_deadline": deadline, "files": files}, f)
        return path

    def test_locked(self):
        h = self.write("L.md", "same\n")
        m = self.manifest([{"path": "L.md", "policy": "locked", "template_sha256": h}])
        self.assertEqual(ct.check(m, self.root)[0], [])
        self.write("L.md", "changed\n")
        self.assertIn("locked template file was changed", ct.check(m, self.root)[0][0])

    def test_missing_file(self):
        m = self.manifest([{"path": "gone.md", "policy": "locked", "template_sha256": "x"}])
        self.assertIn("missing", ct.check(m, self.root)[0][0])

    def test_add_only(self):
        self.write("a.txt", "one\nmine\ntwo\n")
        m = self.manifest([{"path": "a.txt", "policy": "add_only", "template_sha256": "x", "lines": ["one", "two"]}])
        self.assertEqual(ct.check(m, self.root)[0], [])
        self.write("a.txt", "two\none\n")
        self.assertIn("removed or reordered", ct.check(m, self.root)[0][0])

    def test_fill_in_and_placeholder_deadline(self):
        self.write("f.md", "# Title\n[Fill me]\nKeep.\n")
        entry = {"path": "f.md", "policy": "fill_in", "template_sha256": "x",
                 "keep": ["# Title", "Keep."], "placeholders": ["[Fill me]"]}
        m = self.manifest([entry])
        problems, notes = ct.check(m, self.root, today=datetime.date(2026, 12, 1))
        self.assertEqual(problems, [])
        self.assertIn("not yet replaced", notes[0])
        problems, _ = ct.check(m, self.root, today=datetime.date(2026, 12, 10))
        self.assertIn("after the 2026-12-10 deadline", problems[0])
        self.write("f.md", "# Title\nOur text.\nKeep.\n")
        self.assertEqual(ct.check(m, self.root, today=datetime.date(2026, 12, 10))[0], [])
        self.write("f.md", "# Title\nOur text.\nKept, but reworded.\n")
        self.assertIn("edited or removed", ct.check(m, self.root)[0][0])

    def test_configured(self):
        h = self.write("c.yml", "configured\n")
        m = self.manifest([{"path": "c.yml", "policy": "configured", "template_sha256": "x",
                            "sha256": h, "decision": "D-000"}])
        self.assertEqual(ct.check(m, self.root)[0], [])
        self.write("c.yml", "configured more\n")
        self.assertIn("beyond its recorded configuration", ct.check(m, self.root)[0][0])


if __name__ == "__main__":
    unittest.main()
