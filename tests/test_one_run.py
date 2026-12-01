"""Review M3: one model run for every number.

Three checks. The site's data and the model's results carry the same run stamp (date and commit), the one every page
shows at its foot. Every written deliverable built from a template (docs/templates/) matches what
scripts/build_docs.py would write from the current data, so a model change that was not rebuilt fails here. And no
current result figure is typed by hand in the site's code: each must be read from the data, so a rebuild updates it.
"""
import glob
import json
import os
import re
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V5 = os.path.join(ROOT, "design", "mockups", "v5")
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import build_docs  # noqa: E402


def data(name):
    """One generated data file (window.X = {...};) as a dict."""
    with open(os.path.join(V5, "data", name), encoding="utf-8") as f:
        text = f.read()
    if name in ("site.js", "scenarios.js"):
        start = text.index("=", text.index("window")) + 1
        return json.loads(text[start:].strip().rstrip(";"))
    return json.loads(text[text.index("] = ") + 4:].strip().rstrip(";"))


def shown(value):
    """The ways the site writes a result: to the nearest 10, 50 or 100, and in dollars as millions or billions."""
    v = abs(float(value))
    forms = {f"{int(v / step + 0.5) * step:,}" for step in (10, 50, 100) if v >= 1000}
    if v >= 1e6:
        forms |= {f"${v / 1e6:.2f} million", f"${v / 1e9:.1f} billion"}
    return forms


def results():
    """Every result figure in the data that a page might show, Arizona and New Mexico."""
    S = data("scenarios.js")
    out = set()
    for fips, ab in (("04", "az"), ("35", "nm")):
        st, sd = S["states"][fips], data(f"state_{ab}.js")
        out |= shown(st["baseline"])
        for x in st["scenarios"]:
            for key in ("central", "low", "high", "inputs_central", "public_cost", "net_per_extra_home", "revenue"):
                if isinstance(x.get(key), (int, float)):
                    out |= shown(x[key])
        for r in ((st.get("simulation") or {}).get("fee_net_per_unit") or {}).values():
            out |= shown(r)
        for check in (st.get("baseline_check") or {}).values():
            out |= set().union(*(shown(v) for v in check.values() if isinstance(v, (int, float))))
        total = sd["baseline"]["total"]
        out |= shown(total["low"]) | shown(total["high"]) | shown(total["central"])
        rc = sd["baseline"].get("range_checks") or {}
        for v in (rc.get("every_year") or {}).values():
            out |= shown(v)
    return out


class OneRunTests(unittest.TestCase):
    """Every number comes from the same, current model run."""

    def test_site_and_results_carry_one_run_stamp(self):
        site, scen = data("site.js"), data("scenarios.js")
        self.assertEqual((site["built"], site["commit"]), (scen["built"], scen["commit"]),
                         "the site's data and the model's results are from different runs: run scripts/rebuild.sh")

    def test_documents_match_the_data(self):
        templates = glob.glob(os.path.join(ROOT, "docs", "templates", "*.md"))
        self.assertTrue(templates)
        vals = build_docs.values()
        for path in templates:
            name = os.path.basename(path)
            with self.subTest(document=name):
                with open(os.path.join(ROOT, "docs", name), encoding="utf-8") as f:
                    self.assertEqual(f.read(), build_docs.render(name, vals),
                                     f"docs/{name} is not what the current data give: run scripts/rebuild.sh")

    def test_no_result_figure_is_typed_in_page_code(self):
        figures = results()
        self.assertTrue(figures)
        for path in sorted(glob.glob(os.path.join(V5, "js", "*.js"))):
            with open(path, encoding="utf-8") as f:
                text = f.read()
            for figure in sorted(figures):
                for m in re.finditer(r"(?<![\d,.])" + re.escape(figure) + r"(?![\d,])", text):
                    line = text.count("\n", 0, m.start()) + 1
                    self.fail(f"{os.path.basename(path)}:{line} types the result {figure}; read it from the data instead")


if __name__ == "__main__":
    unittest.main()
