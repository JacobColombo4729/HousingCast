"""Tests that check_sbom.py reads the SBOM and our manifests and reports any difference (D-086)."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "checks"))
import check_sbom  # noqa: E402


def sbom(*purls):
    """A minimal SPDX SBOM listing one package per package URL (purl)."""
    return {"packages": [{"externalRefs": [{"referenceType": "purl", "referenceLocator": p}]} for p in purls]}


class SbomTests(unittest.TestCase):
    """Reading the SBOM and the manifests, and comparing them."""

    def test_reads_pip_and_npm_and_skips_actions(self):
        got = check_sbom.sbom_packages(sbom("pkg:pypi/PyYAML@6.0.3", "pkg:npm/%40mlc-ai/web-llm@0.2.86",
                                            "pkg:githubactions/actions/checkout@7.%2A.%2A"))
        self.assertEqual(got, {("pypi", "pyyaml", "6.0.3"), ("npm", "@mlc-ai/web-llm", "0.2.86")})

    def test_reports_missing_and_extra(self):
        missing, extra = check_sbom.compare({("npm", "d3", "7.9.0"), ("pypi", "openpyxl", "3.1.5")},
                                            {("npm", "d3", "7.9.0"), ("pypi", "pypdfium2", "5.13.0")})
        self.assertEqual(missing, [("pypi", "openpyxl", "3.1.5")])
        self.assertEqual(extra, [("pypi", "pypdfium2", "5.13.0")])

    def test_wrong_version_counts_as_missing_and_extra(self):
        missing, extra = check_sbom.compare({("npm", "d3", "7.9.0")}, {("npm", "d3", "7.9.1")})
        self.assertEqual((len(missing), len(extra)), (1, 1))

    def test_manifests_are_read(self):
        got = check_sbom.manifest_packages()
        self.assertIn(("pypi", "pyyaml", "6.0.3"), got)
        self.assertIn(("npm", "d3", "7.9.0"), got)


if __name__ == "__main__":
    unittest.main()
