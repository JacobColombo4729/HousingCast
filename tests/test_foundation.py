"""Tests that every model setting rests on a notebook, a published source or a challenge rule.

HousingCast's claim is that its notebooks are the foundation of the model. scripts/checks/foundation.py reads
each setting's source line in config/parameters.yaml and says what it rests on: a notebook that computes or
tests it (and names it), a reference cited with a page, table or section (checked by a person if AI found it),
or a challenge requirement. These tests fail for any setting with no foundation, and check the classifier on
small made-up cases.
"""

import importlib.util
import os
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("foundation", os.path.join(ROOT, "scripts", "checks", "foundation.py"))
foundation = importlib.util.module_from_spec(spec)
spec.loader.exec_module(foundation)

NOTEBOOKS = {"05": ("05_costs.ipynb", "Measures soft_share from permits.")}
REFS = {"R1": {"id": "R1", "found_by": "team"}, "R2": {"id": "R2", "found_by": "ai", "checked_by": ""},
        "R3": {"id": "R3", "found_by": "ai", "checked_by": "Jacob, 2026-11-22"}}


def classify(entry, name="soft_share"):
    """Classify one made-up setting against the made-up notebooks and references above."""
    return foundation.foundations({name: dict(entry, label="Estimated", value=1)}, REFS, {"SCOPE-4"}, NOTEBOOKS)[0]


class SettingsTests(unittest.TestCase):
    """Check the real settings file."""

    # Every setting the model reads rests on a notebook, a checked published source or a challenge rule.
    def test_every_setting_has_a_foundation(self):
        for row in foundation.foundations():
            with self.subTest(setting=row["setting"]):
                self.assertNotEqual(row["foundation"], "none", "; ".join(row["problems"]) or "no foundation named")


class ClassifierTests(unittest.TestCase):
    """Check how a source line is read, on made-up settings."""

    # A notebook counts only if it exists and names the setting.
    def test_notebook_must_name_the_setting(self):
        self.assertEqual(classify({"source": "notebooks/05_costs.ipynb"})["foundation"], "notebook")
        self.assertEqual(classify({"source": "notebooks/05_costs.ipynb"}, name="other")["foundation"], "none")
        self.assertEqual(classify({"source": "notebook 9"})["foundation"], "none")

    # A reference needs a page, table or section, and a reference AI found needs a person's check.
    def test_published_source_needs_a_locator_and_a_check(self):
        self.assertEqual(classify({"source": "R1 p22"})["foundation"], "published")
        self.assertEqual(classify({"source": "R3 (table 4)"})["foundation"], "published")
        self.assertEqual(classify({"source": "R1"})["foundation"], "none")
        self.assertEqual(classify({"source": "R2 p5"})["foundation"], "none")
        self.assertEqual(classify({"source": "R9 p5"})["foundation"], "none")

    # A challenge requirement by its ID is a foundation; a made-up ID is not.
    def test_challenge_rule(self):
        self.assertEqual(classify({"source": "Challenge requirement SCOPE-4"})["foundation"], "rule")
        self.assertEqual(classify({"source": "Requirement XYZ-9"})["foundation"], "none")


if __name__ == "__main__":
    unittest.main()
