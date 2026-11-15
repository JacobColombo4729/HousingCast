"""Tests that agent_schedule.py finds which agents are due, ignores comment-only edits and gives every file
an owner (scripts/checks/agent_schedule.py; D-091, D-093, D-099).
"""
import datetime
import os
import subprocess
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "checks"))
import agent_schedule as s  # noqa: E402

TODAY = datetime.date(2026, 11, 20)
ENTRY = {"max_age_days": 7, "milestones": ["2026-12-01"]}


class DueTests(unittest.TestCase):
    """When an agent is due: never reviewed, files changed, too old, or a milestone passed."""

    def test_never_reviewed_is_due(self):
        self.assertEqual(s.reasons_due(ENTRY, None, [], TODAY), ["never reviewed"])

    def test_recent_and_unchanged_is_not_due(self):
        self.assertEqual(s.reasons_due(ENTRY, "2026-11-18", [], TODAY), [])

    def test_changed_files_make_it_due(self):
        got = s.reasons_due(ENTRY, "2026-11-18", ["src/a.py", "src/b.py", "config/x.yaml", "tests/t.py"], TODAY)
        self.assertEqual(got, ["changed since last review: src/a.py, src/b.py, config/x.yaml and 1 more"])

    def test_too_old_is_due(self):
        self.assertIn("last review 9 days ago (every 7 days)", s.reasons_due(ENTRY, "2026-11-11", [], TODAY))

    def test_milestone_passed_since_last_review(self):
        got = s.reasons_due(ENTRY, "2026-11-30", [], datetime.date(2026, 12, 1))
        self.assertEqual(got, ["milestone 2026-12-01 passed"])

    def test_unknown_changes_are_due(self):
        self.assertEqual(s.reasons_due(ENTRY, "2026-11-18", None, TODAY),
                         ["cannot tell what changed since the last review"])

    def test_scope_only_agents_ignore_changes(self):
        self.assertFalse(s.load_schedule()["distiller"].get("trigger_on_change", True))

    def test_schedule_names_real_agents(self):
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        for name in s.load_schedule():
            self.assertTrue(os.path.exists(os.path.join(root, ".claude", "agents", f"{name}.md")), name)


class CommentOnlyTests(unittest.TestCase):
    """Edits that change only comments in code files do not make an agent due; other files always count (D-099)."""

    def test_comment_only_change_is_not_a_change(self):
        """The commenter's merged commit changed only comments in this file."""
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        if subprocess.run(["git", "cat-file", "-e", "89ce607"], cwd=root, capture_output=True).returncode != 0:
            self.skipTest("commit 89ce607 is not in this clone")
        self.assertTrue(s.only_comments_changed("src/housing_model/ingest/adu_permits.py", "89ce607"))

    def test_non_code_files_always_count(self):
        self.assertFalse(s.only_comments_changed("README.md", "HEAD"))


class OwnershipTests(unittest.TestCase):
    """Every file is watched by an agent or listed as unwatched (D-093)."""

    def test_every_file_has_an_owner_and_reading_lists_are_watched(self):
        problems = s.coverage_problems()
        self.assertEqual(problems, [], "\n" + "\n".join(problems))

    def test_reading_list_stops_at_context_only(self):
        md = "## What to read\n- `src/` and `docs/A.md`\n- For context only: `planning/`\n## Output\n`x.yaml`"
        self.assertEqual(s.reading_list(md), ["src/", "docs/A.md"])

    def test_matching(self):
        self.assertTrue(s._matches("src/a.py", "src/"))
        self.assertFalse(s._matches("srcx/a.py", "src/"))
        self.assertTrue(s._matches("README.md", "README.md"))


if __name__ == "__main__":
    unittest.main()
