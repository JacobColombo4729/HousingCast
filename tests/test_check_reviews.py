"""Tests that check_reviews.py accepts well-formed review files and reports each kind of mistake (D-090)."""
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "checks"))
import check_reviews as cr  # noqa: E402


class ReviewFileTests(unittest.TestCase):
    """Each review format: verdicts, proposals (distiller) and changes (commenter)."""

    def setUp(self):
        """Create a temporary repository with one agent definition and one evidence file."""
        self.tmp = tempfile.TemporaryDirectory()
        self.root = self.tmp.name
        os.makedirs(os.path.join(self.root, ".claude", "agents"))
        open(os.path.join(self.root, ".claude", "agents", "methods-reviewer.md"), "w").close()
        open(os.path.join(self.root, "MODEL.md"), "w").close()
        self.path = os.path.join(self.root, "docs", "reviews", "2026-11-14", "methods-reviewer.yaml")
        self.assigned = {"methods-reviewer": ["SCN-1", "SCN-2"]}

    def tearDown(self):
        """Delete the temporary repository."""
        self.tmp.cleanup()

    def review(self, **changes):
        """A valid verdicts review, with any top-level fields replaced by changes."""
        r = {"reviewer": "methods-reviewer", "date": "2026-11-14", "commit": "54e1d8f", "summary": "Fine.",
             "items": [{"id": "SCN-1", "verdict": "meets", "evidence": ["MODEL.md:3"], "reasoning": "Stated."},
                       {"id": "SCN-2", "verdict": "cannot_assess", "evidence": [], "reasoning": "No model yet."}]}
        r.update(changes)
        return r

    def problems(self, review):
        """The problems check_review finds in review."""
        return cr.check_review(self.path, review, self.assigned, self.root)

    def test_valid_review(self):
        self.assertEqual(self.problems(self.review()), [])

    def test_missing_assigned_item(self):
        r = self.review(items=self.review()["items"][:1])
        self.assertTrue(any("SCN-2 is assigned" in p for p in self.problems(r)))

    def test_unassigned_item(self):
        r = self.review()
        r["items"].append({"id": "GATE-1", "verdict": "meets", "evidence": ["MODEL.md"], "reasoning": "x"})
        self.assertTrue(any("GATE-1 is not assigned" in p for p in self.problems(r)))

    def test_bad_verdict_and_missing_evidence(self):
        r = self.review()
        r["items"][0].update(verdict="great", evidence=["nope.md"])
        found = self.problems(r)
        self.assertTrue(any("verdict 'great'" in p for p in found))
        self.assertTrue(any("nope.md" in p and "does not exist" in p for p in found))

    def test_partly_needs_a_fix(self):
        r = self.review()
        r["items"][0]["verdict"] = "partly"
        self.assertTrue(any("needs at least one fix" in p for p in self.problems(r)))

    def test_date_and_reviewer_must_match(self):
        found = self.problems(self.review(date="2026-11-15", reviewer="someone"))
        self.assertTrue(any("does not match the folder" in p for p in found))
        self.assertTrue(any("does not match the file name" in p for p in found))

    def test_proposals_format(self):
        open(os.path.join(self.root, ".claude", "agents", "distiller.md"), "w").close()
        path = os.path.join(self.root, "docs", "reviews", "2026-11-14", "distiller.yaml")
        good = {"reviewer": "distiller", "date": "2026-11-14", "commit": "54e1d8f", "summary": "Map.",
                "proposals": [{"id": "S1", "title": "t", "concept": "c", "files": ["MODEL.md"], "change": "merge",
                               "proposal": "p", "why_simpler": "w", "what_it_costs": "x", "risk": "low",
                               "protects": [], "decision": "pending"}]}
        self.assertEqual(cr.check_review(path, good, {}, self.root), [])
        good["proposals"][0].update(change="delete", decision="maybe", files=["gone.py"])
        found = cr.check_review(path, good, {}, self.root)
        self.assertEqual(len(found), 3, found)

    def test_proposals_format_2(self):
        open(os.path.join(self.root, ".claude", "agents", "distiller.md"), "w").close()
        os.makedirs(os.path.join(self.root, "docs", "standards"), exist_ok=True)
        with open(os.path.join(self.root, "docs", "standards", "DESIGN_PRINCIPLES.md"), "w") as f:
            f.write("### DP-1 · Necessary\n### DP-4 · Seams\n")
        path = os.path.join(self.root, "docs", "reviews", "2026-11-14", "distiller.yaml")
        p = {"id": "S1", "title": "t", "concept": "c", "files": ["MODEL.md"], "change": "synthesize",
             "proposal": "p", "why_simpler": "w", "what_it_costs": "x", "risk": "low", "protects": [],
             "decision": "pending", "essence": "One loader for every state.", "principles": ["DP-4"],
             "axis": "state", "references": ["MODEL.md"]}
        r = {"reviewer": "distiller", "date": "2026-11-14", "commit": "54e1d8f", "summary": "Map.",
             "format": 2, "proposals": [p]}
        self.assertEqual(cr.check_review(path, r, {}, self.root), [])
        p.update(principles=["DP-9"], axis=None, references=[], essence="")
        self.assertEqual(len(cr.check_review(path, r, {}, self.root)), 4)

    def test_changes_format(self):
        open(os.path.join(self.root, ".claude", "agents", "commenter.md"), "w").close()
        path = os.path.join(self.root, "docs", "reviews", "2026-11-14", "commenter.yaml")
        r = {"reviewer": "commenter", "date": "2026-11-14", "commit": "54e1d8f", "summary": "Done.",
             "branch": "chore/comments-2026-11-14", "changes": [{"file": "MODEL.md", "what": "headers"}]}
        self.assertEqual(cr.check_review(path, r, {}, self.root), [])
        r["changes"].append({"file": "gone.py", "what": "x"})
        self.assertEqual(len(cr.check_review(path, r, {}, self.root)), 1)

    def test_assignments(self):
        got = cr.assignments([{"id": "A", "reviewer": "x"}, {"id": "B"}, {"id": "C", "reviewer": "x"}])
        self.assertEqual(got, {"x": ["A", "C"]})


if __name__ == "__main__":
    unittest.main()
