"""Tests for the dashboard's local server (scripts/serve_dashboard.py).

The server is the tool's front door: it must serve the dashboard and the decision log and nothing
else, so a crafted address cannot read other files on the computer. These tests check the path
allowlist with ordinary paths and with the usual tricks (../, an encoded %2e%2e, a sibling folder
whose name starts the same way), that the security policy allows connections only to the
server itself, and that the one program it runs (the Audit tab's test runner) runs only with a known
scope and only when the dashboard itself asks.
"""

import http.client
import importlib.util
import json
import os
import tempfile
import threading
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


class RunnerTests(unittest.TestCase):
    """Check what the server will run for the Audit tab."""

    # Only the fixed runner with a known scope: anything that could add arguments or name another program is refused.
    def test_only_known_scopes_build_a_command(self):
        allowed = {"all", "category:model", "test:test_fees.FeeTests.test_flat"}
        command = serve.runner_command("category:model", allowed)
        self.assertEqual(command[1:], [serve.RUNNER, "--run", "category:model", "--record", serve.RESULTS_FILE])
        for scope in (None, "", "all;rm -rf /", "all --save", "test:a b", "../x", "category:Model", ["all"], "category:data"):
            with self.subTest(scope=scope):
                self.assertIsNone(serve.runner_command(scope, allowed))

    # The scopes come from the test catalog itself: every category, and a test the catalog lists.
    def test_catalog_lists_the_scopes(self):
        scopes = serve.catalog_scopes()
        self.assertIn("all", scopes)
        self.assertIn("category:model", scopes)
        self.assertTrue(any(s.startswith("test:test_serve_dashboard.") for s in scopes))


class ContentTypeTests(unittest.TestCase):
    """Check that a response's content type comes only from the fixed table."""

    # Known extensions get their type; anything else, or a name built to inject a header, gets the safe default.
    def test_types_come_from_the_table(self):
        self.assertEqual(serve.content_type("/x/index.html"), "text/html; charset=utf-8")
        self.assertEqual(serve.content_type("/x/app.JS"), "text/javascript; charset=utf-8")
        for path in ("/x/file", "/x/a.exe", "/x/a.html\r\nSet-Cookie: x"):
            with self.subTest(path=path):
                self.assertEqual(serve.content_type(path), "application/octet-stream")


class SessionTests(unittest.TestCase):
    """Check that the server keeps this session's results from the runner's lines."""

    # A start line marks the run as going, each result is kept with the run's commit, and the end line clears it.
    def test_lines_are_kept(self):
        saved = serve.session_view()
        try:
            serve.note_line(json.dumps({"type": "start", "scope": "all", "ids": ["a", "b"], "commit": "c1", "started": "t"}))
            serve.note_line(json.dumps({"type": "result", "id": "a", "status": "passed", "seconds": 0.1, "reason": ""}))
            view = serve.session_view()
            self.assertEqual(view["running"]["ids"], ["b"])
            self.assertEqual(view["results"]["a"]["commit"], "c1")
            serve.note_line("not json")
            serve.note_line(json.dumps({"type": "end"}))
            self.assertIsNone(serve.session_view()["running"])
        finally:
            serve.SESSION.clear()
            serve.SESSION.update(saved)


class LiveServerTests(unittest.TestCase):
    """Start the server on a spare port and send it real requests."""

    @classmethod
    def setUpClass(cls):
        """Start the server in a background thread on a port the system picks."""
        os.environ["HC_QUIET"] = "1"
        cls.server = serve.Server(("127.0.0.1", 0), serve.Handler)
        cls.port = cls.server.server_address[1]
        cls.old_port, serve.PORT = serve.PORT, cls.port
        cls.folder = tempfile.TemporaryDirectory()   # runs record here, not in the dashboard's real results file
        cls.old_results, serve.RESULTS_FILE = serve.RESULTS_FILE, os.path.join(cls.folder.name, "audit_results.js")
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        """Stop the server and restore the port setting."""
        cls.server.shutdown()
        cls.server.server_close()
        serve.PORT = cls.old_port
        serve.RESULTS_FILE = cls.old_results
        cls.folder.cleanup()

    def request(self, method, path, headers=None):
        """Send one request addressed to 127.0.0.1 and return (status, body)."""
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=120)
        conn.request(method, path, headers=headers or {})
        answer = conn.getresponse()
        body = answer.read()
        conn.close()
        return answer.status, body

    # A run asked for without the dashboard's header, or from another website, is refused before anything runs.
    def test_runs_only_for_the_dashboard(self):
        path = "/api/tests/run?scope=all"
        self.assertEqual(self.request("POST", path)[0], 403)
        self.assertEqual(self.request("POST", path, {"X-HousingCast": "run", "Origin": "https://example.com"})[0], 403)
        self.assertEqual(self.request("POST", path, {"X-HousingCast": "run", "Sec-Fetch-Site": "cross-site"})[0], 403)

    # A bad scope gets 400 and any other POST address gets 405.
    def test_bad_requests_are_refused(self):
        headers = {"X-HousingCast": "run"}
        self.assertEqual(self.request("POST", "/api/tests/run?scope=all%20--save", headers)[0], 400)
        self.assertEqual(self.request("POST", "/api/tests/run?scope=all&scope=all", headers)[0], 400)
        self.assertEqual(self.request("POST", "/api/other", headers)[0], 405)

    # The dashboard's request for one test streams a start line, its result and the totals, and records the result.
    def test_dashboard_runs_one_test(self):
        origin = f"http://127.0.0.1:{self.port}"
        status, body = self.request("POST", "/api/tests/run?scope=test:test_audit_tests.NameTests.test_readable",
                                    {"X-HousingCast": "run", "Origin": origin, "Sec-Fetch-Site": "same-origin"})
        self.assertEqual(status, 200)
        lines = [json.loads(line) for line in body.decode().splitlines()]
        self.assertEqual([line["type"] for line in lines], ["start", "result", "end"])
        self.assertEqual(lines[1]["status"], "passed")
        with open(serve.RESULTS_FILE, encoding="utf-8") as handle:
            self.assertIn("test_audit_tests.NameTests.test_readable", handle.read())
        status, body = self.request("GET", "/api/tests/session")
        session = json.loads(body)
        self.assertEqual(session["results"]["test_audit_tests.NameTests.test_readable"]["status"], "passed")
        self.assertIsNone(session["running"])

    # The catalog of tests is served as JSON, grouped by category.
    def test_catalog_is_listed(self):
        status, body = self.request("GET", "/api/tests")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)[0]["id"], "foundation")


if __name__ == "__main__":
    unittest.main()
