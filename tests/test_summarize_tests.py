"""Tests for scripts/summarize_tests.py (D-079)."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts"))
import summarize_tests  # noqa: E402


class ParseTests(unittest.TestCase):
    def test_groups_each_kind_of_skip(self):
        log = [
            "test_GATE_7_x (m.C) ... skipped 'GATE-7 you check (partial): export the SBOM'",
            "test_DISC_1_x (m.C) ... skipped 'DISC-1 known gap (not_met): placeholders'",
            "test_SCOPE_1_x (m.C) ... skipped \"SCOPE-1 pending: needs the model's results\"",
            "test_LIC_1_x (m.C) ... ok",
        ]
        g = summarize_tests.parse(log)
        self.assertEqual(g["you check"], [("GATE-7", "export the SBOM")])
        self.assertEqual(g["known gap"], [("DISC-1", "placeholders")])
        self.assertEqual(g["pending"], [("SCOPE-1", "needs the model's results")])

    def test_ignores_other_lines(self):
        g = summarize_tests.parse(["Ran 3 tests", "OK (skipped=1)", "test_a (m.C) ... skipped 'no reason here'"])
        self.assertEqual(sum(len(v) for v in g.values()), 0)


if __name__ == "__main__":
    unittest.main()
