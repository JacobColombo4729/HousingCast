"""Review M2: the fee cut's cost per added unit is never shown without its 80% range.

Two checks. The data: every state whose fee cut has a net public cost carries the simulation's 10th, 50th and 90th
percentiles of that cost (notebook 12, section 6a), in order, with the figure shown inside them. The pages: wherever
the site's code writes that cost as a dollar figure, the same statement also writes its range. Text on a page can
still be checked only in review; these catch a figure that loses its range in the code or the data.
"""
import glob
import json
import os
import re
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V5 = os.path.join(ROOT, "design", "mockups", "v5")

# A positive net cost formatted for display: a formatting call (money, mil, r3, kk, k, fmt0, usd), perhaps through
# Math.round, applied straight to a net_per_extra_home. A minus sign before it means the reform pays back instead.
SHOWN = re.compile(r"\b(?:money|mil|r3|kk|k|fmt0|usd)\(\s*(?:Math\.round\(\s*)?(?<!-)(?:[A-Za-z_.]*net_per_extra_home\b|feeNetMiddle\(|feeMid\()")
# What counts as the range written beside it.
RANGE = re.compile(r"80% range|feeRange\b|feeR\b|fee_net_per_unit|rangeTxt")
WITHIN = 400   # characters after the figure in which its range must be written


def states(path):
    """The states in a generated scenarios file: {fips: state} (scenarios.js) or one state (data/rough/XX.js)."""
    with open(path, encoding="utf-8") as f:
        text = f.read()
    body = json.loads(text[text.index("=", text.index("window")) + 1:].strip().rstrip(";")) if "SCENARIOS =" in text \
        else json.loads(text[text.index("] = ") + 4:].strip().rstrip(";"))
    return body["states"] if "states" in body else {body.get("fips", path): body}


class DataTests(unittest.TestCase):
    """The exported data carry the range for every fee cut with a cost."""

    def test_every_fee_cost_has_its_range(self):
        files = [os.path.join(V5, "data", "scenarios.js")] + glob.glob(os.path.join(V5, "data", "rough", "[A-Z][A-Z].js"))
        checked = 0
        for path in files:
            for fips, st in states(path).items():
                fee = next((s for s in st["scenarios"] if s["key"] == "fee"), None)
                if not fee or not fee.get("net_per_extra_home") or fee["net_per_extra_home"] <= 0:
                    continue
                with self.subTest(state=st.get("abbr", fips)):
                    r = (st.get("simulation") or {}).get("fee_net_per_unit")
                    self.assertIsNotNone(r, "a fee cut's cost per added unit with no 80% range in the data")
                    self.assertLessEqual(r["p10"], r["p50"])
                    self.assertLessEqual(r["p50"], r["p90"])
                    self.assertLessEqual(r["p10"], fee["net_per_extra_home"])
                    self.assertLessEqual(fee["net_per_extra_home"], r["p90"])
                    checked += 1
        self.assertGreater(checked, 0)


class PageTests(unittest.TestCase):
    """The site's code writes the range wherever it writes the cost."""

    def test_every_shown_fee_cost_writes_its_range(self):
        found = 0
        for path in sorted(glob.glob(os.path.join(V5, "js", "*.js"))):
            if os.path.basename(path) in ("dials.js", "core.js"):   # the engine's mirror and helpers show no figure
                continue
            if os.path.basename(path) == "research.js":   # Research's text is frozen for the submission
                continue
            with open(path, encoding="utf-8") as f:
                text = f.read()
            for m in SHOWN.finditer(text):
                found += 1
                line = text.count("\n", 0, m.start()) + 1
                with self.subTest(file=os.path.basename(path), line=line):
                    self.assertRegex(text[m.start():m.end() + WITHIN], RANGE,
                                     "a fee cut's cost per added unit shown with no range beside it (review M2)")
        self.assertGreater(found, 0)

    def test_the_pattern_catches_a_bare_figure(self):
        bare = "cost of about ${money(Math.round(R.fee.net_per_extra_home/1000)*1000)} per added unit."
        self.assertRegex(bare, SHOWN)
        self.assertNotRegex(bare[SHOWN.search(bare).start():], RANGE)
        self.assertNotRegex("pays back ${money(Math.round(-s.net_per_extra_home/100)*100)}", SHOWN)


if __name__ == "__main__":
    unittest.main()
