"""Tests that check_requirements.py catches each broken rule and renders the requirement views the same way twice
(scripts/checks/check_requirements.py; decision log D-055 to D-075).

- Rules: each test breaks one rule in a copy of the real data
  (challenge_requirements.yaml, status.yaml, coverage.yaml, template_guidance.yaml)
  and checks that the checker reports it.
- PDF fingerprints: the Official Rules and Handbook PDFs must match the SHA-256
  fingerprints pinned in challenge_requirements.yaml (D-075).

Run from the repository root:
    PYTHONPATH=src python3 -m unittest discover -s tests
"""

import copy
import hashlib
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts", "checks"))

import check_requirements as cr  # noqa: E402

REAL = cr.load()
IN_GIT_REPO = bool(shutil.which("git")) and subprocess.run(
    ["git", "rev-parse", "--is-inside-work-tree"], cwd=cr.ROOT, capture_output=True).returncode == 0


# --- Helpers: copy the real data, break one rule, and look up entries ---

def errors_for(mutate):
    """The structure errors after mutate(data) changes a deep copy of the real data."""
    data = copy.deepcopy(REAL)
    mutate(data)
    return cr.check_structure(data)


def req(data, rid):
    """The requirement with ID rid in challenge_requirements.yaml."""
    return next(r for r in data["requirements"]["requirements"] if r["id"] == rid)


def status(data, rid):
    """The status.yaml entry for rid."""
    return next(s for s in data["status"]["status"] if s["id"] == rid)


def seg(data, doc, n):
    """Segment n of doc ("handbook" or "rules") in coverage.yaml."""
    return data["coverage"]["segments"][doc][n]


# --- Rules: each test breaks one rule ---

class RealDataTests(unittest.TestCase):
    """The committed source files pass, and render the same way twice."""

    def test_the_committed_files_pass(self):
        self.assertEqual(cr.check_structure(copy.deepcopy(REAL)), [])

    def test_rendering_is_deterministic(self):
        self.assertEqual(cr.render(copy.deepcopy(REAL)), cr.render(copy.deepcopy(REAL)))
        self.assertEqual(cr.format_coverage(REAL["coverage"]), cr.format_coverage(copy.deepcopy(REAL["coverage"])))


class RuleTestCase(unittest.TestCase):
    """Base class: assertReports checks that breaking one rule produces the expected error."""

    def assertReports(self, mutate, fragment):
        """Assert that some error contains fragment after mutate breaks the data."""
        errors = errors_for(mutate)
        self.assertTrue(any(fragment in e for e in errors), f"expected {fragment!r} in {errors}")


class ChallengeRequirementsFileTests(RuleTestCase):
    """Rules for challenge_requirements.yaml."""

    def test_duplicate_id(self):
        self.assertReports(lambda d: d["requirements"]["requirements"].append(copy.deepcopy(req(d, "GATE-1"))),
                           "duplicate id GATE-1")

    def test_unknown_kind(self):
        self.assertReports(lambda d: req(d, "GATE-1").update(kind="optional"), "kind 'optional'")

    def test_basis_must_name_a_rule_for_its_kind(self):
        self.assertReports(lambda d: req(d, "GATE-1").update(basis="K5: should"), "basis must start with a kind rule")

    def test_tracking_fields_belong_in_status_yaml(self):
        self.assertReports(lambda d: req(d, "GATE-1").update(status="met"), "belong in status.yaml")

    def test_id_outside_known_sections(self):
        self.assertReports(lambda d: req(d, "GATE-1").update(id="MISC-1"), "does not belong to a known section")


class StatusFileTests(RuleTestCase):
    """Rules for status.yaml."""

    def test_unknown_status(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(status="done"), "status 'done'")

    def test_unknown_check(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(check=["robot"]), "must be a non-empty subset")

    def test_same_ids_in_the_same_order(self):
        def swap(d):
            """Swap the first two status entries."""
            s = d["status"]["status"]
            s[0], s[1] = s[1], s[0]
        self.assertReports(swap, "same IDs as challenge_requirements.yaml, in the same order")

    def test_recheck_days_must_be_positive_whole_number(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(recheck_days=0), "recheck_days must be a whole number")

    def test_recheck_days_only_for_human_checks(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(check=["ci"], recheck_days=7),
                           "recheck_days is only for items a person checks")

    def test_remind_must_be_a_sentence(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(remind=""), "remind must be a non-empty sentence")

    def test_milestone_date_must_be_a_date(self):
        self.assertReports(lambda d: d["status"].setdefault("milestones", []).append({"date": "Dec 1", "what": "x"}),
                           "is not YYYY-MM-DD")

    def test_reviewer_needs_an_agent_definition(self):
        self.assertReports(lambda d: status(d, "PRIN-1").update(reviewer="no-such-agent"), "has no definition in .claude/agents/")

    def test_reviewer_only_for_agent_checks(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(reviewer="methods-reviewer"), "reviewer is only for items checked by an agent")

    def test_missing_evidence_path(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(evidence=["no/such/file.md"]), "does not exist")

    @unittest.skipUnless(IN_GIT_REPO, "needs a git repository")
    def test_git_ignored_evidence_path(self):
        os.makedirs(os.path.join(cr.ROOT, "outputs"), exist_ok=True)
        self.assertReports(lambda d: status(d, "GATE-1").update(evidence=["outputs"]), "git-ignored")

    def test_ci_mark_needs_a_test_named_after_the_id(self):
        self.assertReports(lambda d: status(d, "PRIN-1").update(check=["ci"]), "PRIN-1: marked `ci` but no test")

    def test_a_test_named_after_an_id_needs_a_ci_mark(self):
        self.assertReports(lambda d: status(d, "GATE-5").update(check=["human"]), "GATE-5: a test is named after it")


class CoverageFileTests(RuleTestCase):
    """Rules for coverage.yaml."""

    def test_needs_exactly_one_of_ids_or_excluded(self):
        self.assertReports(lambda d: seg(d, "handbook", 4).update(ids=["GATE-1"]), "exactly one of ids or excluded")

    def test_undefined_category(self):
        self.assertReports(lambda d: seg(d, "handbook", 4).update(excluded="misc"), "'misc' is not defined")

    def test_unknown_requirement_in_a_segment(self):
        self.assertReports(lambda d: seg(d, "handbook", 2).update(ids=["GATE-99"]), "unknown requirement GATE-99")

    def test_every_requirement_traces_to_a_sentence(self):
        def unmap(d):
            """Point every segment mapped only to PRIN-4 at PRIN-1 instead."""
            for e in d["coverage"]["segments"]["handbook"] + d["coverage"]["segments"]["rules"]:
                if e.get("ids") == ["PRIN-4"]:
                    e["ids"] = ["PRIN-1"]
        self.assertReports(unmap, "PRIN-4: no sentence in coverage.yaml maps to it")

    def test_category_definition_is_one_sentence(self):
        def two(d):
            """Give the first exclusion category a two-sentence definition."""
            d["coverage"]["exclusions"]["categories"][0]["definition"] = "One sentence. Two sentences."
        self.assertReports(two, "must be exactly one sentence")

    def test_review_sign_off_required(self):
        self.assertReports(lambda d: d["coverage"]["exclusions"].pop("reviewed_by"), "reviewed by is required")

    def test_segments_numbered_in_order(self):
        self.assertReports(lambda d: seg(d, "rules", 3).update(n=99), "numbered 0, 1, 2")


class TemplateGuidanceFileTests(RuleTestCase):
    """Rules for template_guidance.yaml."""

    def guidance(self, d, gid):
        """The template_guidance.yaml entry with ID gid."""
        return next(e for e in d["guidance"]["guidance"] if e["id"] == gid)

    def test_unknown_requirement_link(self):
        self.assertReports(lambda d: self.guidance(d, "TG-1").update(relates_to=["GATE-99"]), "unknown requirement GATE-99")

    def test_id_format(self):
        self.assertReports(lambda d: self.guidance(d, "TG-1").update(id="TG-one"), "unique TG-n")

    def test_missing_source_file(self):
        self.assertReports(lambda d: self.guidance(d, "TG-1").update(source="docs/NOPE.md"), "source file does not exist")


# --- PDF fingerprints ---

class FingerprintTests(unittest.TestCase):
    """The fingerprint check, on a stand-in PDF in a temporary folder."""

    def setUp(self):
        """Write a stand-in PDF and pin its SHA-256."""
        self.tmp = tempfile.TemporaryDirectory()
        self.pdf = os.path.join(self.tmp.name, "rules.pdf")
        with open(self.pdf, "wb") as f:
            f.write(b"%PDF-1.7 original")
        self.data = {"requirements": {"documents": [{
            "key": "rules", "local_copy": self.pdf,
            "sha256": hashlib.sha256(b"%PDF-1.7 original").hexdigest()}]}}

    def tearDown(self):
        """Delete the temporary folder."""
        self.tmp.cleanup()

    def run_check(self, ci=False):
        """Run check_documents with the CI environment variable set (ci=True) or unset."""
        env = {"CI": "true"} if ci else {}
        with mock.patch.dict(os.environ, env, clear=False):
            if not ci:
                os.environ.pop("CI", None)
            return cr.check_documents(self.data)

    def test_matching_pdf_passes(self):
        self.assertEqual(self.run_check(), ([], []))

    def test_changed_pdf_fails_and_asks_for_a_re_review(self):
        with open(self.pdf, "wb") as f:
            f.write(b"%PDF-1.7 changed by the organizers")
        errors, _ = self.run_check()
        self.assertEqual(len(errors), 1)
        self.assertIn("re-review", errors[0])

    def test_missing_pdf_fails_on_your_own_computer(self):
        os.remove(self.pdf)
        errors, notes = self.run_check()
        self.assertEqual(len(errors), 1)
        self.assertIn("PDF not found", errors[0])

    def test_missing_pdf_is_skipped_in_ci(self):
        os.remove(self.pdf)
        errors, notes = self.run_check(ci=True)
        self.assertEqual(errors, [])
        self.assertIn("fingerprint check skipped", notes[0])


class RealDocumentTests(unittest.TestCase):
    """The real challenge PDFs, when they are on this machine."""

    def test_local_challenge_pdfs_match_their_fingerprints(self):
        data = cr.load()
        docs = data["requirements"]["documents"]
        if not all(os.path.exists(os.path.join(cr.ROOT, d["local_copy"])) for d in docs):
            self.skipTest("the challenge PDFs are not on this machine (expected in CI)")
        self.assertEqual(cr.check_documents(copy.deepcopy(data))[0], [])


if __name__ == "__main__":
    unittest.main()
