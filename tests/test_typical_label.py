"""Review M4: every "typical" project figure says how it is weighted, and is given by metro size.

The cards' typical ADU and 2-6 unit building is the middle county weighted by the lots each reform newly allows
(developer_per_home). That can sit far from where most units are built: Arizona's large cities already allow ADUs,
so most lots the ADU reform newly reaches are outside them. The check refuses a typical figure with no label saying
how it is weighted: on Home and Results the figure must come from core.js's typicalRoom(), which says "on a newly
allowed lot" and gives the figure by metro size; Research's tables must say how they are weighted.
"""
import os
import re
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = os.path.join(ROOT, "design", "mockups", "v5", "js")


def read(name):
    """One of the site's script files as text."""
    with open(os.path.join(JS, name), encoding="utf-8") as f:
        return f.read()


class TypicalLabelTests(unittest.TestCase):
    """The typical project's figure is always labelled with its weighting."""

    def test_helper_says_its_weighting_and_gives_metro_sizes(self):
        """typicalRoom() says the figure is for a newly allowed lot and gives it by metro size."""
        core = read("core.js")
        body = core[core.index("function typicalRoom"):]
        body = body[:body.index("\n}\n")]
        self.assertIn("on a newly allowed lot", body)
        self.assertIn("metro_size", body)

    def test_cards_use_the_helper(self):
        """On Home and Results, every zoning reform's developer figure goes through typicalRoom()."""
        for name in ("pages.js", "results.js"):
            for line in read(name).splitlines():
                if "developer_per_home" in line and not re.search(r'key\s*===?\s*"fee"', line):
                    self.fail(f"{name}: developer figure outside the fee cut without typicalRoom(): {line.strip()[:120]}")
                if "developer_per_home" in line:
                    self.assertIn("typicalRoom(", line, name)

    def test_research_tables_say_their_weighting(self):
        """Table 3 says it is unweighted and gives the weighted figure; Table 6's note says how its figure is weighted."""
        research = read("research.js")
        self.assertIn("Unweighted across counties: every county counts once", research)
        self.assertIn("Weighted instead by the lots each reform newly allows", research)
        self.assertIn("the middle county weighted by the lots the reform newly allows", research)

    def test_simulator_names_the_county_that_sets_the_typical_figure(self):
        """The Simulator outlines the typical county and says what it is weighted by (D-166)."""
        policy = read("policy.js")
        self.assertIn("function typicalCounty", policy)
        self.assertIn("lots the reform newly allows", policy)

    def test_no_unlabelled_typical_county(self):
        """The bare phrase "typical county" (no weighting said) appears nowhere on the site."""
        for name in os.listdir(JS):
            if name.endswith(".js"):
                self.assertNotIn("typical county", read(name), name)

    def test_county_counts_say_what_they_hold(self):
        """A count of counties where a project pays says the share of lots or units those counties hold."""
        texts = {name: read(name) for name in os.listdir(JS) if name.endswith(".js")}
        templates = os.path.join(ROOT, "docs", "templates")
        for name in os.listdir(templates):
            with open(os.path.join(templates, name), encoding="utf-8") as f:
                texts[name] = f.read()
        count = re.compile(r"(\d+|\$\{[^}]+\}) of (\d+|\$\{[^}]+\}|Arizona's \d+|[A-Z][a-z]+'s \d+) counties")
        for name, text in texts.items():
            for m in count.finditer(text):
                around = text[max(0, m.start() - 200):m.end() + 200]
                if re.search(r"\bpay", around):
                    self.assertIn("which hold", text[m.end():m.end() + 40], f"{name}: {around[150:330]}")


if __name__ == "__main__":
    unittest.main()
