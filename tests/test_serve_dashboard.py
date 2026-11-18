"""Tests for the dashboard's local server (scripts/serve_dashboard.py).

The server is the tool's front door: it must serve the dashboard and the decision log and nothing
else, so a crafted address cannot read other files on the computer. These tests check the path
allowlist with ordinary paths and with the usual tricks (../, an encoded %2e%2e, a sibling folder
whose name starts the same way), and that the security policy allows connections only to the
server itself.
"""

import importlib.util
import os
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("serve_dashboard", os.path.join(ROOT, "scripts", "serve_dashboard.py"))
serve = importlib.util.module_from_spec(spec)
spec.loader.exec_module(serve)


class ResolveTests(unittest.TestCase):
    """Check which addresses map to files."""

    def test_dashboard_and_decision_log_are_served(self):
        self.assertEqual(serve.resolve("/design/mockups/v5/index.html?x=1"),
                         os.path.realpath(os.path.join(ROOT, "design", "mockups", "v5", "index.html")))
        self.assertEqual(serve.resolve("/design/mockups/v5/"),
                         os.path.realpath(os.path.join(ROOT, "design", "mockups", "v5", "index.html")))
        self.assertEqual(serve.resolve("/planning/decision_log.md"), os.path.join(ROOT, "planning", "decision_log.md"))

    def test_everything_else_is_refused(self):
        for path in ("/README.md", "/design/mockups/../../README.md", "/design/mockups/%2e%2e/%2e%2e/README.md",
                     "/design/mockupsX/file", "/planning/decision_log.md/x", "/config/parameters.yaml",
                     "/design/mockups/v5/no-such-file.js"):
            with self.subTest(path=path):
                self.assertIsNone(serve.resolve(path))

    def test_policy_allows_only_this_server(self):
        self.assertIn("connect-src 'self'", serve.CSP)
        self.assertIn("script-src 'self'", serve.CSP)
        self.assertNotIn("unsafe-eval", serve.CSP)


if __name__ == "__main__":
    unittest.main()
