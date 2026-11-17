"""Tests that the reading list is checked for mistakes and printed the same way in every view.

docs/references/references.yaml lists every reference once, with its place, its Harvard GSD missing
middle categories and the benchmark scenarios it informs. scripts/build_references.py prints that list by
category, by place and by scenario into docs/references/REFERENCES.md. These tests check that mistakes in
the list are caught (a repeated ID, an unknown category, a saved document with no file), that a document
appears under every category it is tagged with, and that the committed page matches the list (D-110).
"""

import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts"))
import build_references as br  # noqa: E402

LABELS = {"PK": "Parking", "FAR": "Floor Area Ratio (FAR) and Density"}


def ref(**changes):
    """Return one valid reference entry, with any fields changed."""
    r = {"id": "R1", "kind": "document", "title": "Parking costs", "publisher": "UCLA", "year": 2026,
         "file": "national/x.pdf", "link": "https://x.org", "place": "national", "tags": ["PK", "FAR"],
         "scenarios": ["parking"], "status": "saved", "note": ""}
    r.update(changes)
    return r


class ListCheckTests(unittest.TestCase):
    """Check that mistakes in references.yaml are reported before the page is written."""

    # A valid entry produces no problems.
    def test_valid_entry(self):
        self.assertEqual(br.problems(LABELS, [ref()]), [])

    # Two entries with the same ID, an unknown category and scenario, and a saved document without a file
    # are each reported.
    def test_mistakes_are_reported(self):
        found = br.problems(LABELS, [ref(), ref(tags=["XX"], scenarios=["roads"], file=None)])
        joined = " ".join(found)
        for words in ("ID used twice", "unknown category 'XX'", "unknown scenario 'roads'", "needs its file"):
            self.assertIn(words, joined)

    # An unknown place is reported.
    def test_unknown_place(self):
        self.assertTrue(any("place" in p for p in br.problems(LABELS, [ref(place="mars")])))

    # Who found a reference must be the team or AI, so the checking rule can tell them apart.
    def test_unknown_finder(self):
        self.assertTrue(any("found_by" in p for p in br.problems(LABELS, [ref(found_by="robot")])))


class PageTests(unittest.TestCase):
    """Check what the generated page contains."""

    # A document tagged with two categories appears under both, and under its place and scenario.
    def test_document_appears_in_every_view(self):
        text = br.render(LABELS, [ref()])
        self.assertEqual(text.count("[Parking costs](https://x.org)"), 4)
        for heading in ("### Parking", "### Floor Area Ratio (FAR) and Density", "### National",
                        "### Parking requirements"):
            self.assertIn(heading, text)

    # A reference an AI found is listed as not to be cited until a person has checked it, and leaves
    # that list once someone records that they checked it (D-112).
    def test_ai_found_reference_waits_for_a_person(self):
        self.assertIn("## Not yet checked: do not cite", br.render(LABELS, [ref(found_by="ai")]))
        checked = br.render(LABELS, [ref(found_by="ai", checked_by="A. Person, 2026-11-17")])
        self.assertNotIn("## Not yet checked", checked)

    # A reference without a link says so, so missing links are easy to find.
    def test_missing_link_is_flagged(self):
        self.assertIn("link to add", br.render(LABELS, [ref(link="")]))

    # The committed REFERENCES.md matches references.yaml.
    def test_committed_page_matches_the_list(self):
        self.assertEqual(br.main(["build_references.py", "--check"]), 0)


if __name__ == "__main__":
    unittest.main()
