"""Tests for the Audit tab's test runner (scripts/audit_tests.py) and its categories (config/audit.yaml).

The Audit tab lets a reader rerun the project's tests from the dashboard. These tests check that every
test file sits in exactly one category, that each test gets a readable name and a description, that the
runner accepts only the scopes it knows (the local server passes the page's request straight to it),
that a run reports one line per result, and that the saved list of tests is current and holds no results.
"""

import glob
import importlib.util
import io
import json
import os
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("audit_tests", os.path.join(ROOT, "scripts", "audit_tests.py"))
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


class CategoryTests(unittest.TestCase):
    """Check config/audit.yaml against the test files."""

    # Every file in tests/ appears in exactly one category, and every module named there exists.
    def test_every_test_file_in_one_category(self):
        named = [m for cat in audit.load_config() for m in cat["modules"]]
        files = sorted(os.path.basename(f)[:-3] for f in glob.glob(os.path.join(ROOT, "tests", "test_*.py")))
        self.assertEqual(sorted(named), files)
        self.assertEqual(len(named), len(set(named)))

    # Every category has a name and a one-sentence intro, and every check names a script that exists.
    def test_categories_are_complete(self):
        for cat in audit.load_config():
            with self.subTest(category=cat["id"]):
                self.assertTrue(cat["name"] and cat["intro"].endswith("."))
                for check in cat.get("checks", []):
                    script = check["command"][0]
                    self.assertTrue(script == "-m" or os.path.exists(os.path.join(ROOT, script)), script)

    # Every test gets a one-line name and a description, so no row on the Audit tab is blank.
    def test_every_test_is_named_and_described(self):
        for cat in audit.catalog():
            for item in cat["items"]:
                with self.subTest(item=item["id"]):
                    self.assertTrue(item["name"])
                    self.assertTrue(item["description"], "add a comment above the test or a class docstring")


    # Every test file has a short heading, and no heading, name or description shows a decision number.
    def test_headings_and_no_decision_numbers(self):
        import re
        titles = audit.load_titles()
        for cat in audit.catalog():
            for item in cat["items"]:
                with self.subTest(item=item["id"]):
                    if item["kind"] == "test":
                        self.assertIn(item["id"].split(".")[0], titles)
                    for field in ("name", "description", "group"):
                        self.assertIsNone(re.search(r"\bD-\d+", item[field]), item[field])


    # Every test listed as needing the downloaded data exists, and is tagged in the catalog.
    def test_needs_data_entries_exist(self):
        items = [i for c in audit.catalog() for i in c["items"]]
        for entry in audit.load_needs_data():
            with self.subTest(entry=entry):
                tagged = [i for i in items if audit.needs_data(i["id"], {entry})]
                self.assertTrue(tagged and all(i["needs_data"] for i in tagged))


    # Every key formula named exists, and in a split category every test is either a key formula or a simple check.
    def test_key_formulas(self):
        key = audit.load_key_formulas()
        items = {i["id"]: i for c in audit.catalog() for i in c["items"]}
        self.assertTrue(key <= set(items), sorted(key - set(items)))
        for cat in audit.catalog():
            for item in cat["items"]:
                if cat["id"] in ("model", "blind-test") and item["kind"] == "test":
                    self.assertEqual(item["weight"], "key" if item["id"] in key else "simple")


class NameTests(unittest.TestCase):
    """Check the readable names and descriptions."""

    # test_trend_is_capped reads "Trend is capped".
    def test_readable(self):
        self.assertEqual(audit.readable("test_trend_is_capped"), "Trend is capped")
        self.assertEqual(audit.readable("test_SCOPE_1"), "SCOPE 1")
        self.assertEqual(audit.readable("test_attached_adu"), "Attached ADU")

    # The comment above a test, across several lines and above a decorator, is its description.
    def test_comment_above_is_the_description(self):
        source = ("class T:\n    \"\"\"Class doc.\"\"\"\n\n    # First line\n    # second line.\n"
                  "    @staticmethod\n    def test_a():\n        pass\n\n    def test_b():\n        pass\n")
        import ast
        tree = ast.parse(source)
        funcs = [n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)]
        lines = source.splitlines()
        self.assertEqual(audit.comment_above(lines, funcs[0]), "First line second line.")
        self.assertEqual(audit.comment_above(lines, funcs[1]), "")

    # Decision numbers and review codes are dropped from what the page shows.
    def test_plain_drops_references(self):
        self.assertEqual(audit.plain("The cap holds (D-143), as planned."), "The cap holds, as planned.")
        self.assertEqual(audit.plain("Review M3: one run."), "one run.")
        self.assertEqual(audit.plain("Fees (src/x.py, review E2) add up."), "Fees add up.")
        self.assertEqual(audit.plain("Counties add up (SCOPE-1): Arizona's do."), "Counties add up: Arizona's do.")

    # A requirement test's skip message says when it is due and how far along, without codes.
    def test_explain_skip(self):
        self.assertEqual(audit.explain_skip("LEGAL-3 at freeze (partial): compare the SBOM (DEL-7)"),
                         "Due at the code freeze (partly done): compare the SBOM")
        self.assertEqual(audit.explain_skip("DEL-2 pending: no deck yet"), "Waiting on work still to do: no deck yet")

    # A requirement's test is named in plain words and carries the requirement's own words and source.
    def test_requirement_tests_show_the_requirement(self):
        items = {i["id"]: i for c in audit.catalog() for i in c["items"]}
        item = next(i for k, i in items.items() if k.endswith("test_SCOPE_1_results_add_up_to_the_state"))
        self.assertEqual(item["name"], "Results add up to the state")
        self.assertTrue(item["quote"] and item["source"].startswith("Official Rules"))


class ScopeTests(unittest.TestCase):
    """Check that only known scopes run."""

    # Malformed scopes and scopes naming nothing are refused before anything runs.
    def test_unknown_scopes_are_refused(self):
        cats = audit.catalog()
        for scope in ("", "everything", "test:os.system", "category:../x", "test:a b", "check:nope", "category:nope"):
            with self.subTest(scope=scope):
                with self.assertRaises(ValueError):
                    audit.select(cats, scope)

    # Run all includes every test, the slow notebook rerun too; the notebooks' slow scope runs only that.
    def test_run_all_includes_slow_tests(self):
        cats = audit.catalog()
        everything = audit.select(cats, "all")
        self.assertEqual(len(everything), sum(len(c["items"]) for c in cats))
        slow = audit.select(cats, "slow:notebooks")
        self.assertTrue(slow and all(i["slow"] for i in slow))


class RunTests(unittest.TestCase):
    """Run one real test and check the lines and the saved file."""

    ID = "test_audit_tests.NameTests.test_readable"

    # A run prints a start line, one result line and an end line with the totals.
    def test_run_reports_each_result(self):
        out = io.StringIO()
        results = audit.run("test:" + self.ID, out=out)
        lines = [json.loads(line) for line in out.getvalue().splitlines()]
        self.assertEqual([line["type"] for line in lines], ["start", "result", "end"])
        self.assertEqual(lines[1]["id"], self.ID)
        self.assertEqual(results[self.ID]["status"], "passed")
        self.assertEqual(lines[2]["passed"], 1)
        self.assertIn("commit", lines[0])

    # On the Audit tab a skipped test fails: a data test says to download the data, a requirement says when it is due.
    def test_skips_count_as_failures(self):
        class Two(unittest.TestCase):
            def test_data(self):
                self.skipTest("needs data/raw/x; run scripts/get_data.sh")

            def test_requirement(self):
                self.skipTest("DEL-2 pending: no deck yet")
        seen = {}
        listed = {f"{Two.__module__}.{Two.__qualname__}.test_data"}
        for name in ("test_data", "test_requirement"):
            Two(name).run(audit.StreamResult(lambda i, st, why: seen.update({i.rsplit(".", 1)[1]: (st, why)}), listed))
        self.assertEqual(seen["test_data"][0], "failed")
        self.assertTrue(seen["test_data"][1].startswith("Needs the data download"))
        self.assertEqual(seen["test_requirement"], ("failed", "Waiting on work still to do: no deck yet"))

    # A test whose subtests fail (one notebook among many) is reported once, as failed, naming the subtest.
    def test_failed_subtests_are_reported(self):
        class Two(unittest.TestCase):
            def test_parts(self):
                for n in (1, 2):
                    with self.subTest(part=n):
                        self.assertEqual(n, 1)
        seen = []
        Two("test_parts").run(audit.StreamResult(lambda *r: seen.append(r)))
        self.assertEqual(len(seen), 1)
        self.assertEqual(seen[0][1], "failed")
        self.assertIn("part=2", seen[0][2])

    # Recording keeps an earlier result for a test not run this time, drops tests that no longer exist, and stamps the file.
    def test_record_keeps_earlier_results(self):
        keep = "test_audit_tests.NameTests.test_comment_above_is_the_description"
        new = {"status": "passed", "seconds": 0.0, "reason": "", "commit": "abc", "started": "2026-12-04T10:00:00"}
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "audit_results.js")
            old = {"results": {keep: {"status": "passed", "started": "2026-01-01T09:00:00"}, "gone.Test.test_x": {"status": "failed"}}}
            with open(path, "w", encoding="utf-8") as handle:
                handle.write("window.AUDIT_RESULTS = " + json.dumps(old) + ";\n")
            audit.record({RunTests.ID: new}, path=path)
            saved = audit.read_js(path, "AUDIT_RESULTS")
        self.assertEqual(saved["results"][keep]["started"], "2026-01-01T09:00:00")
        self.assertEqual(saved["results"][RunTests.ID]["commit"], "abc")
        self.assertNotIn("gone.Test.test_x", saved["results"])
        self.assertEqual((saved["commit"], saved["updated"]), ("abc", "2026-12-04T10:00:00"))

    # The saved list of tests matches the tests as they are now, and holds no results.
    def test_saved_list_is_current(self):
        saved = audit.read_saved()
        self.assertIsNotNone(saved, "run: python scripts/audit_tests.py --save")
        ids = lambda cats: [i["id"] for c in cats for i in c["items"]]  # noqa: E731
        self.assertEqual(ids(saved["categories"]), ids(audit.catalog()), "run: python scripts/audit_tests.py --save")
        self.assertNotIn("results", saved)

    # Saving writes the catalog with its date and commit.
    def test_save_writes_the_catalog(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "audit.js")
            audit.save(path=path)
            saved = audit.read_saved(path)
        self.assertEqual(len(saved["categories"]), len(audit.load_config()))
        self.assertIn("date", saved["saved"])

if __name__ == "__main__":
    unittest.main()
