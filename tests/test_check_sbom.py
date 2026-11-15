"""Tests that the SBOM check spots any package that differs between GitHub's list and the packages we pin (D-086).

A software bill of materials (SBOM) is a standard list of every outside software package a
project uses; GitHub exports one for HousingCast. scripts/checks/check_sbom.py compares it with
the packages pinned in requirements.txt (Python) and package-lock.json (JavaScript).

These tests read small hand-made SBOMs and our real manifests, and check that packages missing
on either side, or at another version, are reported. If one fails, the SBOM we hand in could
list software we do not use, or leave some out, without anyone noticing.

Run from the repository root:
    python3 -m unittest tests.test_check_sbom
"""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "checks"))
import check_sbom  # noqa: E402


def sbom(*purls):
    """Build a minimal SBOM in GitHub's SPDX format, listing one package per package URL (purl) given."""
    return {"packages": [{"externalRefs": [{"referenceType": "purl", "referenceLocator": p}]} for p in purls]}


class SbomTests(unittest.TestCase):
    """Check reading the SBOM and the manifests, and comparing them."""

    # An SBOM listing PyYAML, the web-llm JavaScript package (its @ written as %40) and a
    # GitHub Action: the two packages are read with clean names, and the Action is skipped.
    def test_reads_pip_and_npm_and_skips_actions(self):
        got = check_sbom.sbom_packages(sbom("pkg:pypi/PyYAML@6.0.3", "pkg:npm/%40mlc-ai/web-llm@0.2.86",
                                            "pkg:githubactions/actions/checkout@7.%2A.%2A"))
        self.assertEqual(got, {("pypi", "pyyaml", "6.0.3"), ("npm", "@mlc-ai/web-llm", "0.2.86")})

    # We pin d3 and openpyxl; the SBOM lists d3 and pypdfium2: openpyxl is missing from the
    # SBOM and pypdfium2 is extra.
    def test_reports_missing_and_extra(self):
        missing, extra = check_sbom.compare({("npm", "d3", "7.9.0"), ("pypi", "openpyxl", "3.1.5")},
                                            {("npm", "d3", "7.9.0"), ("pypi", "pypdfium2", "5.13.0")})
        self.assertEqual(missing, [("pypi", "openpyxl", "3.1.5")])
        self.assertEqual(extra, [("pypi", "pypdfium2", "5.13.0")])

    # We pin d3 7.9.0 but the SBOM lists 7.9.1: reported once as missing and once as extra.
    def test_wrong_version_counts_as_missing_and_extra(self):
        missing, extra = check_sbom.compare({("npm", "d3", "7.9.0")}, {("npm", "d3", "7.9.1")})
        self.assertEqual((len(missing), len(extra)), (1, 1))

    # Our real requirements.txt and package-lock.json are read: PyYAML 6.0.3 and d3 7.9.0 are found.
    def test_manifests_are_read(self):
        got = check_sbom.manifest_packages()
        self.assertIn(("pypi", "pyyaml", "6.0.3"), got)
        self.assertIn(("npm", "d3", "7.9.0"), got)


if __name__ == "__main__":
    unittest.main()
