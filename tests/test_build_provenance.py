"""Tests that the table of where our data come from is built correctly from the dataset list and the download log.

docs/DATA_PROVENANCE.md lists every dataset HousingCast uses, with its publisher, release, access
date and licence, so a reader can trace every number to its source. scripts/build_provenance.py writes one row per dataset in config/datasets.yaml into
docs/DATA_PROVENANCE.md, with the access date taken from the most recent download in the log that
scripts/get_data.sh writes. These tests check the date matching, the row format, that the template's
own table header is kept, and that the committed table matches the dataset list (D-105). If one
fails, the provenance table would show a wrong or stale download date, or have drifted from the list.

Run from the repository root:
    python3 -m unittest tests.test_build_provenance
"""

import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts"))
import build_provenance as bp  # noqa: E402

# A made-up Census permits dataset whose files are a whole folder (data/raw/bps/).
DATASET = {"name": "Permits", "publisher": "Census", "url": "https://x.gov/", "files": "data/raw/bps/",
           "vintage": "2024", "license": "Public domain", "category": "public"}


class AccessDateTests(unittest.TestCase):
    """Check that each dataset gets the date of its most recent download, and only its own files count."""

    # Two files in the Census permits folder were downloaded on different days and a file in
    # another folder later still: the dataset's date is the later of its own two (2026-11-09).
    def test_latest_download_in_the_dataset_folder(self):
        dates = {"data/raw/bps/a.txt": "2026-11-08", "data/raw/bps/b.txt": "2026-11-09",
                 "data/raw/other/c.txt": "2026-11-12"}
        self.assertEqual(bp.dataset_date(DATASET, dates), "2026-11-09")

    # A dataset that is one file (Mesa's permits) takes that file's date, not the date of
    # Tempe's file saved beside it.
    def test_a_single_file_dataset_matches_only_that_file(self):
        single = dict(DATASET, files="data/raw/az/mesa.csv")
        dates = {"data/raw/az/mesa.csv": "2026-11-09", "data/raw/az/tempe.csv": "2026-11-10"}
        self.assertEqual(bp.dataset_date(single, dates), "2026-11-09")

    # A file downloaded twice appears twice in the log: the later download (2026-11-10) wins,
    # written as a plain date.
    def test_reads_the_log(self):
        with tempfile.NamedTemporaryFile("w", suffix=".tsv", delete=False) as f:
            f.write("downloaded_utc\tfile\turl\tsha256\n"
                    "2026-11-08T17:58:15Z\tdata/raw/bps/a.txt\thttps://x\tabc\n"
                    "2026-11-10T09:00:00Z\tdata/raw/bps/a.txt\thttps://x\tdef\n")
        try:
            self.assertEqual(bp.access_dates(f.name), {"data/raw/bps/a.txt": "2026-11-10"})
        finally:
            os.unlink(f.name)

    # On a computer that never ran get_data.sh (such as CI) there is no log: no dates, no error.
    def test_no_log_gives_no_dates(self):
        self.assertEqual(bp.access_dates("/no/such/log.tsv"), {})


class TableTests(unittest.TestCase):
    """Check that rows are written under the template's header and replace the old rows."""

    # The template's placeholder row "[name] | [org] ..." is replaced by the real dataset row,
    # the template's header stays, and building the table a second time changes nothing.
    def test_render_replaces_rows_and_keeps_the_header(self):
        text = f"# Dataset Inventory\n\n{bp.HEADER}\n{bp.SEPARATOR}\n| [name] | [org] | x | y | z | w |\n\nCategories:\n"
        out = bp.render(text, [DATASET], {"Permits": "2026-11-09"})
        self.assertIn(bp.HEADER, out)
        self.assertNotIn("[name]", out)
        self.assertIn("| Permits | Census, [https://x.gov/](https://x.gov/) | 2024 | 2026-11-09 | Public domain | public |", out)
        self.assertEqual(bp.render(out, [DATASET], {"Permits": "2026-11-09"}), out)

    # Without a download log, the access date already written in the table is read back, so
    # a rebuild in CI does not erase it.
    def test_dates_are_kept_without_a_log(self):
        text = f"{bp.HEADER}\n{bp.SEPARATOR}\n" + bp.row(DATASET, "2026-11-09") + "\n"
        self.assertEqual(bp.current_dates(text, [DATASET]), {"Permits": "2026-11-09"})

    # The table committed in docs/DATA_PROVENANCE.md is up to date with config/datasets.yaml,
    # so the --check run passes.
    def test_committed_table_matches_the_dataset_list(self):
        self.assertEqual(bp.main(["build_provenance.py", "--check"]), 0)


if __name__ == "__main__":
    unittest.main()
