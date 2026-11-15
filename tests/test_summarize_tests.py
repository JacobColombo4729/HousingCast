"""Tests that summarize_tests.py groups the skip messages in a test log and lists the coming dates (D-079)."""
import datetime
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "checks"))
import summarize_tests  # noqa: E402


class ParseTests(unittest.TestCase):
    """Grouping the skip messages in a unittest log by kind."""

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

    def test_ignores_other_lines(self):
        g = summarize_tests.parse(["Ran 3 tests", "OK (skipped=1)", "test_a (m.C) ... skipped 'no reason here'"])
        self.assertEqual(sum(len(v) for v in g.values()), 0)


class CountdownTests(unittest.TestCase):
    """The COMING UP list of key dates and milestones."""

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

    def test_today_counts_as_upcoming(self):
        got = summarize_tests.upcoming({}, [{"date": "2026-12-01", "what": "review"}], datetime.date(2026, 12, 1))
        self.assertEqual(len(got), 1)


if __name__ == "__main__":
    unittest.main()
