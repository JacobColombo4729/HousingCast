"""Tests that the provenance table is built correctly from the dataset list and the download log.

scripts/build_provenance.py writes one row per dataset in config/datasets.yaml into
docs/DATA_PROVENANCE.md, with the access date taken from the most recent download in the log that
scripts/get_data.sh writes. These tests check the date matching, the row format, that the template's
own table header is kept, and that the committed table matches the dataset list (D-105).
"""

import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts"))
import build_provenance as bp  # noqa: E402

DATASET = {"name": "Permits", "publisher": "Census", "url": "https://x.gov/", "files": "data/raw/bps/",
           "vintage": "2024", "license": "Public domain", "category": "public"}


class AccessDateTests(unittest.TestCase):
    """Check that each dataset gets the date of its most recent download, and only its own files count."""

    def test_latest_download_in_the_dataset_folder(self):
        dates = {"data/raw/bps/a.txt": "2026-11-08", "data/raw/bps/b.txt": "2026-11-09",
                 "data/raw/other/c.txt": "2026-11-12"}
        self.assertEqual(bp.dataset_date(DATASET, dates), "2026-11-09")

    def test_a_single_file_dataset_matches_only_that_file(self):
        single = dict(DATASET, files="data/raw/az/mesa.csv")
        dates = {"data/raw/az/mesa.csv": "2026-11-09", "data/raw/az/tempe.csv": "2026-11-10"}
        self.assertEqual(bp.dataset_date(single, dates), "2026-11-09")

    def test_reads_the_log(self):
        with tempfile.NamedTemporaryFile("w", suffix=".tsv", delete=False) as f:
            f.write("downloaded_utc\tfile\turl\tsha256\n"
                    "2026-11-08T17:58:15Z\tdata/raw/bps/a.txt\thttps://x\tabc\n"
                    "2026-11-10T09:00:00Z\tdata/raw/bps/a.txt\thttps://x\tdef\n")
        try:
            self.assertEqual(bp.access_dates(f.name), {"data/raw/bps/a.txt": "2026-11-10"})
        finally:
            os.unlink(f.name)

    def test_no_log_gives_no_dates(self):
        self.assertEqual(bp.access_dates("/no/such/log.tsv"), {})


class TableTests(unittest.TestCase):
    """Check that rows are written under the template's header and replace the old rows."""

    def test_render_replaces_rows_and_keeps_the_header(self):
        text = f"# Dataset Inventory\n\n{bp.HEADER}\n{bp.SEPARATOR}\n| [name] | [org] | x | y | z | w |\n\nCategories:\n"
        out = bp.render(text, [DATASET], {"Permits": "2026-11-09"})
        self.assertIn(bp.HEADER, out)
        self.assertNotIn("[name]", out)
        self.assertIn("| Permits | Census, [https://x.gov/](https://x.gov/) | 2024 | 2026-11-09 | Public domain | public |", out)
        self.assertEqual(bp.render(out, [DATASET], {"Permits": "2026-11-09"}), out)

    def test_dates_are_kept_without_a_log(self):
        text = f"{bp.HEADER}\n{bp.SEPARATOR}\n" + bp.row(DATASET, "2026-11-09") + "\n"
        self.assertEqual(bp.current_dates(text, [DATASET]), {"Permits": "2026-11-09"})

    def test_committed_table_matches_the_dataset_list(self):
        self.assertEqual(bp.main(["build_provenance.py", "--check"]), 0)


if __name__ == "__main__":
    unittest.main()
