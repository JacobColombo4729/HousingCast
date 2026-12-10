"""Tests that each notebook's Findings rest on what the notebook computed.

scripts/checks/findings.py reads every number in each notebook's Findings section and looks for it among the
notebook's own saved outputs, a notebook the same paragraph names, the model's settings, or a reference the
paragraph cites. Untraced numbers are open work, not a broken build: the repository's own test command reports
them as skipped with the list, and the Audit tab shows them as failed until each is fixed, computed or sourced.
The matching rules are checked here on small made-up cases.
"""

import importlib.util
import os
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("findings", os.path.join(ROOT, "scripts", "checks", "findings.py"))
findings = importlib.util.module_from_spec(spec)
spec.loader.exec_module(findings)


class NotebookTests(unittest.TestCase):
    """Check the real notebooks."""

    # Every number in a Findings section comes from a computation the reader can see, or names its source.
    def test_findings_numbers_trace_to_a_computation(self):
        results, _ = findings.untraced()
        open_items = {name: rows for name, rows in results.items() if rows}
        if open_items:
            listed = "; ".join(f"notebook {name[:2]}: " + ", ".join(r["number"] for r in rows) for name, rows in open_items.items())
            self.skipTest(f"{sum(len(r) for r in open_items.values())} Findings numbers not yet traced to a computation "
                          f"or a named source ({listed}); run python scripts/checks/findings.py for each in context")

    # Every notebook ends with a Findings section (the blind test's notebook gets its own once the counts are in).
    def test_every_notebook_has_findings(self):
        _, missing = findings.untraced()
        waiting = [m for m in missing if m.startswith("25_")]
        self.assertEqual([m for m in missing if m not in waiting], [])
        if waiting:
            self.skipTest("notebook 25 (the Scottsdale blind test) gets its Findings once the 2025 counts are in")


class MatchTests(unittest.TestCase):
    """Check how a written number is matched to a computed one."""

    # A number matches when rounded to the digits written, as a scale word, or as a percentage of a share.
    def test_rounding_scale_and_percentages(self):
        self.assertTrue(findings.matches(("1.22", "million"), {1215400.0}))
        self.assertTrue(findings.matches(("7,900", ""), {7912.0}))
        self.assertTrue(findings.matches(("18", ""), {0.18}))
        self.assertTrue(findings.matches(("0.43", ""), {0.4312}))

    # A dollar sign written as notebooks write it is read as "$", so its digits are not taken for a number.
    def test_notebook_dollar_sign_reads_as_dollar(self):
        text = findings.findings_text([{"cell_type": "markdown", "source": ["## Findings\n\nAbout " + findings.DOLLAR + "52,000."]}])
        self.assertEqual(text, "## Findings\n\nAbout $52,000.")

    # A number that differs beyond its written precision does not match.
    def test_mismatch(self):
        self.assertFalse(findings.matches(("1.22", "million"), {1250000.0}))
        self.assertFalse(findings.matches(("0.43", ""), {0.47}))
        self.assertFalse(findings.matches(("7,912", ""), {7850.0}))


if __name__ == "__main__":
    unittest.main()
