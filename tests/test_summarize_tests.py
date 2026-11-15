"""Tests that the end-of-run summary sorts the open challenge requirements correctly and lists the coming deadlines (D-079).

After every test run, scripts/checks/summarize_tests.py reads the "skipped" messages that
tests/test_challenge_requirements.py writes for requirements no test can settle (a person must
check them, they wait on the model, or they apply once the repository is public) and prints
them grouped, with a countdown to the challenge's deadlines.

These tests feed it sample log lines and dates. If one fails, an open requirement could be
missing from the summary or a deadline shown wrongly.

Run from the repository root:
    python3 -m unittest tests.test_summarize_tests
"""
import datetime
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "checks"))
import summarize_tests  # noqa: E402


class ParseTests(unittest.TestCase):
    """Check how the skip messages in a unittest log are grouped by what they need."""

    # One log line of each kind (to check, known gap, pending the model, once public, at
    # freeze, before public) plus a passing test: each requirement lands in its own group with
    # its message, and GATE-7 can appear in two groups.
    def test_groups_each_kind_of_skip(self):
        log = [
            "test_GATE_7_x (m.C) ... skipped 'GATE-7 you check (partial): export the SBOM'",
            "test_DISC_1_x (m.C) ... skipped 'DISC-1 known gap (not_met): placeholders'",
            "test_SCOPE_1_x (m.C) ... skipped \"SCOPE-1 pending: needs the model's results\"",
            "test_GATE_6_x (m.C) ... skipped 'GATE-6 once public (not_met): make it public'",
            "test_GATE_7_x (m.C) ... skipped 'GATE-7 at freeze (partial): export the SBOM'",
            "test_PROC_6_x (m.C) ... skipped 'PROC-6 before public (partial): decide on the PDFs'",
            "test_LIC_1_x (m.C) ... ok",
        ]
        g = summarize_tests.parse(log)
        self.assertEqual(g["you check"], [("GATE-7", "export the SBOM")])
        self.assertEqual(g["at freeze"], [("GATE-7", "export the SBOM")])
        self.assertEqual(g["before public"], [("PROC-6", "decide on the PDFs")])
        self.assertEqual(g["known gap"], [("DISC-1", "placeholders")])
        self.assertEqual(g["pending"], [("SCOPE-1", "needs the model's results")])
        self.assertEqual(g["once public"], [("GATE-6", "make it public")])

    # Test totals and a skip message that names no requirement are not open requirements.
    def test_ignores_other_lines(self):
        g = summarize_tests.parse(["Ran 3 tests", "OK (skipped=1)", "test_a (m.C) ... skipped 'no reason here'"])
        self.assertEqual(sum(len(v) for v in g.values()), 0)


class CountdownTests(unittest.TestCase):
    """Check the COMING UP list of key dates and milestones."""

    # On 13 November 2026, the past coding-period start is dropped, the team's go-public
    # milestone comes first, and the submission deadline and demo-round notice (official
    # dates, written with extra words around them) follow in date order.
    def test_only_future_dates_soonest_first_official_marked(self):
        key_dates = {"coding_period_start": "2026-10-14", "submission_deadline": "2026-12-16 23:59 ET",
                     "demo_round_notice": "on or about 2027-01-18"}
        milestones = [{"date": "2026-12-07", "what": "go public"}]
        got = summarize_tests.upcoming(key_dates, milestones, datetime.date(2026, 11, 13))
        self.assertEqual([(str(d), label, off) for d, label, off in got], [
            ("2026-12-07", "go public", False),
            ("2026-12-16", "submission deadline", True),
            ("2027-01-18", "demo round notice", True),
        ])

    # A milestone due today is still listed.
    def test_today_counts_as_upcoming(self):
        got = summarize_tests.upcoming({}, [{"date": "2026-12-01", "what": "review"}], datetime.date(2026, 12, 1))
        self.assertEqual(len(got), 1)


if __name__ == "__main__":
    unittest.main()
