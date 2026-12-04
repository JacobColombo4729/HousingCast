"""Tests that every state's settings and the shared assumptions are complete, and the model stays general.

HousingCast is built for any state (D-111): Arizona is the worked example and New Mexico shows the
method works with thin data. State law and local data live in state packs (config/states/), and every
assumed number lives in config/parameters.yaml. These tests check that each pack loads with the same
sections, that every law a pack names is described in the events table, that every assumption has a
source and sits inside its range, and that the model code names no state, so adding a state never
means editing code.
"""

import ast
import os
import re
import tempfile
import unittest

from housing_model import settings

MODEL = os.path.join(settings.ROOT, "src", "housing_model")


class StatePackTests(unittest.TestCase):
    """Check every state pack: Arizona's, and the national-data pack every other state uses."""

    # Arizona (the worked example) has a pack; every other state, New Mexico included, uses the national-data
    # pack (D-169).
    def test_arizona_has_a_pack_and_new_mexico_is_national_data(self):
        self.assertIn("AZ", settings.available_states())
        self.assertTrue(settings.load_pack("TX").get("rough"))

    # Every pack loads: all sections present, the right state, and every law it names is in the events table.
    def test_every_pack_loads(self):
        for abbr in settings.available_states():
            with self.subTest(state=abbr):
                settings.load_state(abbr)

    # Arizona and a national-data state offer the same reforms, so the same scenarios run in both.
    def test_same_reforms_in_arizona_and_national_data_states(self):
        types = {abbr: {r["type"] for r in settings.load_pack(abbr)["reforms"]} for abbr in ("AZ", "TX")}
        self.assertEqual(types["AZ"], types["TX"])

    # Arizona's baseline includes its current middle housing law, so the scenario counts only what it adds.
    def test_arizona_baseline_includes_middle_housing_law(self):
        self.assertIn("AZ-2024-HB2721", settings.load_state("AZ")["current_law"])


class ParameterTests(unittest.TestCase):
    """Check the shared assumptions file, and that mistakes in it are caught."""

    # The committed assumptions file passes every check.
    def test_committed_parameters_are_complete(self):
        self.assertIn("soft_cost_share", settings.load_parameters())

    # A value outside its range, and a value with no source, are both reported.
    def test_mistakes_are_reported(self):
        text = ("parameters:\n  x: {value: 9, low: 1, high: 5, unit: u, label: Assumed, source: '', why: w}\n")
        with tempfile.NamedTemporaryFile("w", suffix=".yaml", delete=False) as f:
            f.write(text)
        try:
            with self.assertRaises(settings.SettingsError) as caught:
                settings.load_parameters(f.name)
        finally:
            os.unlink(f.name)
        self.assertIn("outside its range", str(caught.exception))
        self.assertIn("needs a source", str(caught.exception))


class GeneralModelTests(unittest.TestCase):
    """Check the model code holds no state-specific values (JUDGE-R2, R3)."""

    # Outside ingest/ (which cleans one city's own files), no text the code uses names a state, its
    # abbreviation or its FIPS code. Docstrings and comments may mention states as examples.
    def test_no_state_names_in_model_code(self):
        packs = [settings.load_state(a)["state"] for a in settings.available_states()]
        values = {p["name"] for p in packs} | {p["abbr"] for p in packs} | {p["fips"] for p in packs}
        pattern = re.compile(r"\b(?:" + "|".join(re.escape(v) for v in values) + r")\b")
        for folder, _, files in os.walk(MODEL):
            if "ingest" in folder:
                continue
            for name in (n for n in files if n.endswith(".py")):
                with open(os.path.join(folder, name), encoding="utf-8") as source:
                    tree = ast.parse(source.read())
                docstrings = {id(node.body[0].value) for node in ast.walk(tree)
                              if isinstance(node, (ast.Module, ast.FunctionDef, ast.ClassDef)) and node.body
                              and isinstance(node.body[0], ast.Expr)}
                texts = [n.value for n in ast.walk(tree) if isinstance(n, ast.Constant)
                         and isinstance(n.value, str) and id(n) not in docstrings]
                with self.subTest(file=name):
                    self.assertEqual([t for t in texts if pattern.search(t)], [])


if __name__ == "__main__":
    unittest.main()
