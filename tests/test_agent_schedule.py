"""Tests that the AI reviewer agents are called back at the right times, and that every file has an agent watching it.

HousingCast's AI agents (defined in .claude/agents/) each review part of the repository and
record a dated review in docs/reviews/. scripts/checks/agent_schedule.py says when each one is
due again: never reviewed, its files' code changed, its last review is too old, or a milestone
date passed (D-091). Edits to comments alone do not count as changes (D-099), and every file
must be watched by an agent or listed as unwatched (D-093).

These tests check each of those rules with fixed dates, and check the real schedule and
repository. If one fails, an agent could miss changes it should review, or a file could go
unreviewed.

Run from the repository root:
    python3 -m unittest tests.test_agent_schedule
"""
import datetime
import os
import subprocess
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "checks"))
import agent_schedule as s  # noqa: E402

# A fixed "today" and a schedule entry like the real ones: review weekly, and after 2026-12-01.
TODAY = datetime.date(2026, 11, 20)
ENTRY = {"max_age_days": 7, "milestones": ["2026-12-01"]}


class DueTests(unittest.TestCase):
    """When an agent is due: never reviewed, files changed, too old, or a milestone passed."""

    # An agent that has never written a review is due, for that reason alone.
    def test_never_reviewed_is_due(self):
        self.assertEqual(s.reasons_due(ENTRY, None, [], TODAY), ["never reviewed"])

    # Reviewed two days ago with nothing changed since: not due.
    def test_recent_and_unchanged_is_not_due(self):
        self.assertEqual(s.reasons_due(ENTRY, "2026-11-18", [], TODAY), [])

    # Four watched files changed since a recent review: due, and the reason names the first
    # three files and says "and 1 more".
    def test_changed_files_make_it_due(self):
        got = s.reasons_due(ENTRY, "2026-11-18", ["src/a.py", "src/b.py", "config/x.yaml", "tests/t.py"], TODAY)
        self.assertEqual(got, ["changed since last review: src/a.py, src/b.py, config/x.yaml and 1 more"])

    # The last review was 9 days ago but the agent must look again every 7 days: due.
    def test_too_old_is_due(self):
        self.assertIn("last review 9 days ago (every 7 days)", s.reasons_due(ENTRY, "2026-11-11", [], TODAY))

    # Reviewed on 30 November, and the 1 December milestone has now arrived: due.
    def test_milestone_passed_since_last_review(self):
        got = s.reasons_due(ENTRY, "2026-11-30", [], datetime.date(2026, 12, 1))
        self.assertEqual(got, ["milestone 2026-12-01 passed"])

    # When git cannot say what changed (for example, an unknown commit), the agent is due to be safe.
    def test_unknown_changes_are_due(self):
        self.assertEqual(s.reasons_due(ENTRY, "2026-11-18", None, TODAY),
                         ["cannot tell what changed since the last review"])

    # The distiller runs on its schedule only, so the real schedule turns off its
    # "due when files change" rule.
    def test_scope_only_agents_ignore_changes(self):
        self.assertFalse(s.load_schedule()["distiller"].get("trigger_on_change", True))

    # Every agent named in the real schedule has a definition file in .claude/agents/.
    def test_schedule_names_real_agents(self):
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        for name in s.load_schedule():
            self.assertTrue(os.path.exists(os.path.join(root, ".claude", "agents", f"{name}.md")), name)


class CommentOnlyTests(unittest.TestCase):
    """Edits that change only comments in code files do not make an agent due; other files always count (D-099)."""

    # The commenter's earlier commit 89ce607 changed only comments in adu_permits.py, so
    # that file counts as unchanged (skipped in a clone without that commit).
    def test_comment_only_change_is_not_a_change(self):
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        if subprocess.run(["git", "cat-file", "-e", "89ce607"], cwd=root, capture_output=True).returncode != 0:
            self.skipTest("commit 89ce607 is not in this clone")
        self.assertTrue(s.only_comments_changed("src/housing_model/ingest/adu_permits.py", "89ce607"))

    # A Markdown file such as README.md cannot be checked for comment-only edits, so it is
    # never treated as "only comments changed".
    def test_non_code_files_always_count(self):
        self.assertFalse(s.only_comments_changed("README.md", "HEAD"))


class OwnershipTests(unittest.TestCase):
    """Every file is watched by an agent or listed as unwatched (D-093)."""

    # In the real repository, every file has an agent or a listed reason it has none, and
    # every agent watches what it is told to read: no problems reported.
    def test_every_file_has_an_owner_and_reading_lists_are_watched(self):
        problems = s.coverage_problems()
        self.assertEqual(problems, [], "\n" + "\n".join(problems))

    # An agent told to read `src/` and `docs/A.md`, with `planning/` for context only: the
    # reading list is the first two, and paths in later sections are ignored.
    def test_reading_list_stops_at_context_only(self):
        md = "## What to read\n- `src/` and `docs/A.md`\n- For context only: `planning/`\n## Output\n`x.yaml`"
        self.assertEqual(s.reading_list(md), ["src/", "docs/A.md"])

    # A watched folder "src/" covers src/a.py but not srcx/a.py; a watched file matches only itself.
    def test_matching(self):
        self.assertTrue(s._matches("src/a.py", "src/"))
        self.assertFalse(s._matches("srcx/a.py", "src/"))
        self.assertTrue(s._matches("README.md", "README.md"))


if __name__ == "__main__":
    unittest.main()
