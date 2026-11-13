"""Tests for how the requirements checker reads the challenge PDFs
(scripts/check_requirements.py, decision D-069).

Run from the repository root:
    PYTHONPATH=src python3 -m unittest discover -s tests
"""

import hashlib
import os
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))

import check_requirements as cr  # noqa: E402


class NormalizeTests(unittest.TestCase):
    def test_line_break_hyphen_marker_becomes_a_hyphen(self):
        # PDFium writes U+FFFE where a hyphenated word breaks across lines.
        self.assertEqual(cr.normalize("single￾spaced"), "single-spaced")

    def test_website_menu_is_removed_even_across_lines(self):
        text = "What to Avoid About Schedule FAQ\nRegister Handbook Official Rules Parcel-level precision."
        self.assertEqual(cr.normalize(text), "What to Avoid Parcel-level precision.")

    def test_page_breaks_and_curly_quotes(self):
        self.assertEqual(cr.normalize("“Teams”\fmust"), '"Teams" must')

    def test_text_without_menu_is_unchanged_apart_from_spacing(self):
        self.assertEqual(cr.normalize("About the  Challenge"), "About the Challenge")


class SegmentsTests(unittest.TestCase):
    def test_splits_sentences_and_checkboxes(self):
        parts = [t for _, t in cr.segments("Read this. Then that.☐ Item one")]
        self.assertEqual(parts, ["Read this.", "Then that.", "Item one"])

    def test_hash_is_first_12_hex_of_sha256(self):
        [(h, t)] = cr.segments("One sentence.")
        self.assertEqual(h, hashlib.sha256(t.encode()).hexdigest()[:12])


class MissingReaderTests(unittest.TestCase):
    """Without pypdfium2 the document checks fail locally and are skipped in CI."""

    def run_check(self, env):
        with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as f:
            f.write(b"not a real pdf")
            path = f.name
        self.addCleanup(os.remove, path)
        digest = hashlib.sha256(b"not a real pdf").hexdigest()
        data = {"requirements": {"documents": [{"key": "rules", "local_copy": path, "sha256": digest}]}}
        with mock.patch.dict(sys.modules, {"pypdfium2": None}), mock.patch.dict(os.environ, env, clear=True):
            return cr.check_documents(data)

    def test_error_on_own_computer(self):
        errors, notes, texts = self.run_check({})
        self.assertEqual(texts, {})
        self.assertTrue(any("pypdfium2 is not installed" in e for e in errors))

    def test_note_only_in_ci(self):
        errors, notes, texts = self.run_check({"CI": "true"})
        self.assertEqual(errors, [])
        self.assertTrue(any("pypdfium2 not installed in CI" in n for n in notes))


class LedgerTests(unittest.TestCase):
    """The PDFs, read with PDFium, give exactly the sentences recorded in coverage.yaml.
    Skipped when the git-ignored PDFs or pypdfium2 are not on this computer."""

    def test_pdf_segments_match_ledger(self):
        try:
            import pypdfium2  # noqa: F401
        except ImportError:
            self.skipTest("pypdfium2 not installed")
        data = cr.load()
        ledger = data["coverage"]["segments"]
        for doc in data["requirements"]["documents"]:
            path = os.path.join(cr.ROOT, doc["local_copy"])
            if not os.path.exists(path):
                self.skipTest(f"{doc['local_copy']} not present")
            with self.subTest(doc=doc["key"]):
                got = [h for h, _ in cr.segments(cr.pdf_text(path))]
                self.assertEqual(got, [e["hash"] for e in ledger[doc["key"]]])


if __name__ == "__main__":
    unittest.main()
