"""Tests that the challenge-requirements check catches each broken rule and renders the requirement pages reliably.

HousingCast tracks every requirement of the housing challenge, copied word for word from the
organizers' Official Rules and Participant Handbook (two PDFs), in YAML files under
docs/challenge-requirements/. scripts/checks/check_requirements.py checks those files and writes
the Markdown pages the team and judges read (decision log D-055 to D-075).

If one of these tests fails, a requirement could be lost, mislabelled or shown with a stale
status without anyone noticing.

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
# Every rule test starts from the real, passing files and changes one thing, so a failure points
# at exactly one rule.

def errors_for(mutate):
    """Return the structure errors after mutate(data) changes a deep copy of the real data (the real files are never touched)."""
    data = copy.deepcopy(REAL)
    mutate(data)
    return cr.check_structure(data)


def req(data, rid):
    """Return the requirement with ID rid in challenge_requirements.yaml."""
    return next(r for r in data["requirements"]["requirements"] if r["id"] == rid)


def status(data, rid):
    """Return the status.yaml entry for requirement rid."""
    return next(s for s in data["status"]["status"] if s["id"] == rid)


def seg(data, doc, n):
    """Return segment n (a sentence, list item or heading) of doc ("handbook" or "rules") in coverage.yaml."""
    return data["coverage"]["segments"][doc][n]


# --- Rules: each test breaks one rule ---
# One class per source file; each test names the rule it breaks and the error it expects.

class RealDataTests(unittest.TestCase):
    """Check that the committed source files pass, and render the same way twice."""

    # The requirement files as committed today have no structure problems.
    def test_the_committed_files_pass(self):
        self.assertEqual(cr.check_structure(copy.deepcopy(REAL)), [])

    # Building the requirements page and the coverage page twice from the same files gives
    # identical text, so a stale page can be detected by comparing.
    def test_rendering_is_deterministic(self):
        self.assertEqual(cr.render(copy.deepcopy(REAL)), cr.render(copy.deepcopy(REAL)))
        self.assertEqual(cr.format_coverage(REAL["coverage"]), cr.format_coverage(copy.deepcopy(REAL["coverage"])))


class RuleTestCase(unittest.TestCase):
    """Shared base for the rule tests: assertReports checks that breaking one rule produces the expected error."""

    def assertReports(self, mutate, fragment):
        """Check that some error contains the text fragment after mutate breaks a copy of the data."""
        errors = errors_for(mutate)
        self.assertTrue(any(fragment in e for e in errors), f"expected {fragment!r} in {errors}")


class ChallengeRequirementsFileTests(RuleTestCase):
    """Check the rules for challenge_requirements.yaml, the word-for-word list of requirements."""

    # The eligibility gate GATE-1 listed twice is reported as a duplicate ID.
    def test_duplicate_id(self):
        self.assertReports(lambda d: d["requirements"]["requirements"].append(copy.deepcopy(req(d, "GATE-1"))),
                           "duplicate id GATE-1")

    # A requirement labelled with a kind that does not exist ("optional") is reported.
    def test_unknown_kind(self):
        self.assertReports(lambda d: req(d, "GATE-1").update(kind="optional"), "kind 'optional'")

    # GATE-1 is a gate, but its basis cites rule K5 ("should"), which is for another kind:
    # reported, because the basis must justify the kind.
    def test_basis_must_name_a_rule_for_its_kind(self):
        self.assertReports(lambda d: req(d, "GATE-1").update(basis="K5: should"), "basis must start with a kind rule")

    # Writing our own status ("met") into the organizers' requirements file is reported: our
    # tracking belongs in status.yaml.
    def test_tracking_fields_belong_in_status_yaml(self):
        self.assertReports(lambda d: req(d, "GATE-1").update(status="met"), "belong in status.yaml")

    # An ID such as MISC-1 that fits no section of the requirements page is reported.
    def test_id_outside_known_sections(self):
        self.assertReports(lambda d: req(d, "GATE-1").update(id="MISC-1"), "does not belong to a known section")


class StatusFileTests(RuleTestCase):
    """Check the rules for status.yaml, our own record of where each requirement stands."""

    # A status that is not on the allowed list ("done" instead of "met") is reported.
    def test_unknown_status(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(status="done"), "status 'done'")

    # A check method other than ci, agent or human ("robot") is reported.
    def test_unknown_check(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(check=["robot"]), "must be a non-empty subset")

    # Swapping the first two entries is reported: status.yaml must follow the requirements'
    # order, so the two files can be read side by side.
    def test_same_ids_in_the_same_order(self):
        def swap(d):
            """Swap the first two status entries."""
            s = d["status"]["status"]
            s[0], s[1] = s[1], s[0]
        self.assertReports(swap, "same IDs as challenge_requirements.yaml, in the same order")

    # A recheck interval of 0 days is reported: it must be at least 1.
    def test_recheck_days_must_be_positive_whole_number(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(recheck_days=0), "recheck_days must be a whole number")

    # A recheck interval on an item only CI checks is reported: rechecks are for a person.
    def test_recheck_days_only_for_human_checks(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(check=["ci"], recheck_days=7),
                           "recheck_days is only for items a person checks")

    # An empty reminder is reported: a reminder printed on every test run must say something.
    def test_remind_must_be_a_sentence(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(remind=""), "remind must be a non-empty sentence")

    # A milestone dated "Dec 1" instead of YYYY-MM-DD is reported.
    def test_milestone_date_must_be_a_date(self):
        self.assertReports(lambda d: d["status"].setdefault("milestones", []).append({"date": "Dec 1", "what": "x"}),
                           "is not YYYY-MM-DD")

    # Assigning PRIN-1 to an AI reviewer agent that has no definition file is reported.
    def test_reviewer_needs_an_agent_definition(self):
        self.assertReports(lambda d: status(d, "PRIN-1").update(reviewer="no-such-agent"), "has no definition in .claude/agents/")

    # Naming a reviewer agent on GATE-1, which no agent checks, is reported.
    def test_reviewer_only_for_agent_checks(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(reviewer="methods-reviewer"), "reviewer is only for items checked by an agent")

    # Evidence pointing at a file that does not exist is reported.
    def test_missing_evidence_path(self):
        self.assertReports(lambda d: status(d, "GATE-1").update(evidence=["no/such/file.md"]), "does not exist")

    # Evidence in the git-ignored outputs/ folder is reported, because a fresh copy of the
    # repository would not have it (needs git; the folder is created if missing).
    @unittest.skipUnless(IN_GIT_REPO, "needs a git repository")
    def test_git_ignored_evidence_path(self):
        os.makedirs(os.path.join(cr.ROOT, "outputs"), exist_ok=True)
        self.assertReports(lambda d: status(d, "GATE-1").update(evidence=["outputs"]), "git-ignored")

    # Marking PRIN-1 as checked by CI when no test is named after it is reported.
    def test_ci_mark_needs_a_test_named_after_the_id(self):
        self.assertReports(lambda d: status(d, "PRIN-1").update(check=["ci"]), "PRIN-1: marked `ci` but no test")

    # GATE-5 has a test named after it, so marking it as checked only by a person is reported.
    def test_a_test_named_after_an_id_needs_a_ci_mark(self):
        self.assertReports(lambda d: status(d, "GATE-5").update(check=["human"]), "GATE-5: a test is named after it")


class CoverageFileTests(RuleTestCase):
    """Check the rules for coverage.yaml, which accounts for every sentence of the two PDFs."""

    # A Handbook sentence that is both excluded and mapped to GATE-1 is reported: each sentence
    # is either included or excluded, never both.
    def test_needs_exactly_one_of_ids_or_excluded(self):
        self.assertReports(lambda d: seg(d, "handbook", 4).update(ids=["GATE-1"]), "exactly one of ids or excluded")

    # Excluding a sentence under a category that is not defined ("misc") is reported.
    def test_undefined_category(self):
        self.assertReports(lambda d: seg(d, "handbook", 4).update(excluded="misc"), "'misc' is not defined")

    # Mapping a sentence to a requirement that does not exist (GATE-99) is reported.
    def test_unknown_requirement_in_a_segment(self):
        self.assertReports(lambda d: seg(d, "handbook", 2).update(ids=["GATE-99"]), "unknown requirement GATE-99")

    # If no sentence of either PDF maps to PRIN-4 any more, PRIN-4 is reported: it may not
    # come from the documents at all.
    def test_every_requirement_traces_to_a_sentence(self):
        def unmap(d):
            """Point every segment mapped only to PRIN-4 at PRIN-1 instead."""
            for e in d["coverage"]["segments"]["handbook"] + d["coverage"]["segments"]["rules"]:
                if e.get("ids") == ["PRIN-4"]:
                    e["ids"] = ["PRIN-1"]
        self.assertReports(unmap, "PRIN-4: no sentence in coverage.yaml maps to it")

    # An exclusion category defined in two sentences is reported: each must be exactly one.
    def test_category_definition_is_one_sentence(self):
        def two(d):
            """Give the first exclusion category a two-sentence definition."""
            d["coverage"]["exclusions"]["categories"][0]["definition"] = "One sentence. Two sentences."
        self.assertReports(two, "must be exactly one sentence")

    # Removing the name of the person who reviewed the exclusions is reported.
    def test_review_sign_off_required(self):
        self.assertReports(lambda d: d["coverage"]["exclusions"].pop("reviewed_by"), "reviewed by is required")

    # A Rules segment numbered 99 where 3 is expected is reported.
    def test_segments_numbered_in_order(self):
        self.assertReports(lambda d: seg(d, "rules", 3).update(n=99), "numbered 0, 1, 2")


class TemplateGuidanceFileTests(RuleTestCase):
    """Check the rules for template_guidance.yaml, what the organizers' starter template adds beyond the PDFs."""

    def guidance(self, d, gid):
        """Return the template_guidance.yaml entry with ID gid."""
        return next(e for e in d["guidance"]["guidance"] if e["id"] == gid)

    # Linking template item TG-1 to a requirement that does not exist (GATE-99) is reported.
    def test_unknown_requirement_link(self):
        self.assertReports(lambda d: self.guidance(d, "TG-1").update(relates_to=["GATE-99"]), "unknown requirement GATE-99")

    # An ID that is not in the form TG-n ("TG-one") is reported.
    def test_id_format(self):
        self.assertReports(lambda d: self.guidance(d, "TG-1").update(id="TG-one"), "unique TG-n")

    # A template item quoting a file that does not exist is reported.
    def test_missing_source_file(self):
        self.assertReports(lambda d: self.guidance(d, "TG-1").update(source="docs/NOPE.md"), "source file does not exist")


# --- PDF fingerprints ---
# If the organizers change a PDF, its fingerprint changes and the requirements must be reviewed
# again by hand (D-075); these tests stage that with a stand-in file.

class FingerprintTests(unittest.TestCase):
    """Check the fingerprint rules on a stand-in PDF in a temporary folder."""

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
        """Run check_documents with the CI environment variable set (ci=True) or unset; return (errors, notes)."""
        env = {"CI": "true"} if ci else {}
        with mock.patch.dict(os.environ, env, clear=False):
            if not ci:
                os.environ.pop("CI", None)
            return cr.check_documents(self.data)

    # An unchanged PDF matches its pinned fingerprint: no errors, no notes.
    def test_matching_pdf_passes(self):
        self.assertEqual(self.run_check(), ([], []))

    # The organizers change the PDF: one error, which asks for the requirements to be re-reviewed.
    def test_changed_pdf_fails_and_asks_for_a_re_review(self):
        with open(self.pdf, "wb") as f:
            f.write(b"%PDF-1.7 changed by the organizers")
        errors, _ = self.run_check()
        self.assertEqual(len(errors), 1)
        self.assertIn("re-review", errors[0])

    # On a team member's computer, a missing PDF is an error, so the check is never silently skipped.
    def test_missing_pdf_fails_on_your_own_computer(self):
        os.remove(self.pdf)
        errors, notes = self.run_check()
        self.assertEqual(len(errors), 1)
        self.assertIn("PDF not found", errors[0])

    # In a fresh copy of the repository, which has no folder for the PDFs because they are never committed,
    # a missing PDF is only a note, so a judge running the Test command sees it pass.
    def test_missing_pdf_is_a_note_in_a_fresh_copy(self):
        self.data["requirements"]["documents"][0]["local_copy"] = os.path.join(self.tmp.name, "source", "rules.pdf")
        errors, notes = self.run_check()
        self.assertEqual(errors, [])
        self.assertIn("fingerprint check skipped", notes[0])

    # In CI, where the PDFs are not committed, a missing PDF is only a note.
    def test_missing_pdf_is_skipped_in_ci(self):
        os.remove(self.pdf)
        errors, notes = self.run_check(ci=True)
        self.assertEqual(errors, [])
        self.assertIn("fingerprint check skipped", notes[0])


class RealDocumentTests(unittest.TestCase):
    """Check the real challenge PDFs, when they are on this machine."""

    # The organizers' Official Rules and Handbook saved on this computer still match their
    # pinned fingerprints (skipped where the PDFs are absent, as in CI).
    def test_local_challenge_pdfs_match_their_fingerprints(self):
        data = cr.load()
        docs = data["requirements"]["documents"]
        if not all(os.path.exists(os.path.join(cr.ROOT, d["local_copy"])) for d in docs):
            self.skipTest("the challenge PDFs are not on this machine (expected in CI)")
        self.assertEqual(cr.check_documents(copy.deepcopy(data))[0], [])


if __name__ == "__main__":
    unittest.main()
