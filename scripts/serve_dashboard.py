"""Serve the HousingCast dashboard on this computer only, locked down (D-048, D-123).

Background: the HousingCast dashboard is a set of web pages (design/mockups/v5/) that show the
housing forecasts and let a reader try statewide policy scenarios. This script is what
`bash scripts/run.sh` starts: a small web server that only this computer can reach. Why it
matters: it is the tool's front door, and the security rules below guarantee the page cannot send
anything to another website.

    python3 scripts/serve_dashboard.py            # opens the dashboard in your browser
    (or: bash scripts/run.sh, or make run)
    python3 scripts/serve_dashboard.py --port 8765

The pages also open straight from disk. The server adds a Content-Security-Policy header, which
a page opened from disk can't have, so the browser itself stops the page from connecting
anywhere. This server:

- listens on 127.0.0.1 only (not reachable from other computers), and answers only requests
  addressed to 127.0.0.1 or localhost (so another website can't reach it by renaming itself);
- makes no outbound connections of its own;
- serves only an allowlist of paths: the mockups and the decision log, read-only (GET and HEAD);
- runs one fixed program on request, the Audit tab's test runner (scripts/audit_tests.py), with a
  scope it checks first, one run at a time, and only for a request from the dashboard itself (D-172):
  GET /api/tests lists the tests, POST /api/tests/run?scope=... runs them, streams the results and
  records them in the dashboard's results file, the only file a request can change. The server also
  keeps this session's results in memory (GET /api/tests/session), so a refreshed page keeps them and
  a newly started server begins with none;
- sends a Content-Security-Policy that lets the page load code and connect only to this server;
  no CDN, no third-party API, no other site;
- answers GET /api/health so a second launch can tell the dashboard is already running.

The in-browser AI assistant it once served was removed (D-123); planning/future_work.md keeps the
idea. Standard library only.
"""

import argparse
import datetime
import http.server
import re
import subprocess
import json
import os
import posixpath
import sys
import threading
import urllib.parse
import urllib.request
import webbrowser

# --- Security settings: what the page may load and connect to ---
# The browser enforces these headers on every response, so they are the real limit on where the
# page can send data.

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
START = "/design/mockups/v5/index.html"

CSP = "; ".join([
    "default-src 'self'",
    "script-src 'self'",                          # no inline or remote scripts
    "style-src 'self' 'unsafe-inline'",           # inline style attributes only; styles can't send data
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",                         # the only place the page may send or fetch anything
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
])
HEADERS = {
    "Content-Security-Policy": CSP,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), usb=(), serial=(), bluetooth=()",
    "Cache-Control": "no-store",
}
# URL prefix -> directory or file on disk. Nothing outside these is served.
ALLOW = {
    "/design/mockups/": os.path.join(ROOT, "design", "mockups"),
    "/planning/decision_log.md": os.path.join(ROOT, "planning", "decision_log.md"),
}
PORT = 8765
# The Audit tab's test runner: the only program the server runs, with the only arguments it accepts.
RUNNER = os.path.join(ROOT, "scripts", "audit_tests.py")
RESULTS_FILE = os.path.join(ROOT, "design", "mockups", "v5", "data", "audit_results.js")  # where runs are recorded
SCOPE = re.compile(r"^(all|category:[a-z-]+|slow:[a-z-]+|test:[A-Za-z0-9_.]+|check:[a-z-]+)$")
RUN_HEADER = "X-HousingCast"  # the page sends it; another website can't without the browser asking us first
RUN_LOCK = threading.Lock()   # one test run at a time
# This server session's test results, kept in memory only: a refreshed page reads them back, a new server starts empty.
SESSION = {"server_started": "", "runs": [], "results": {}, "running": None}
SESSION_LOCK = threading.Lock()

# Content types by file extension, from this fixed table only, so no part of a request can reach a response header.
CONTENT_TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
                 ".css": "text/css; charset=utf-8", ".md": "text/markdown; charset=utf-8",
                 ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png"}


def content_type(path):
    """Return the Content-Type for a file on the allowlist: from CONTENT_TYPES by its extension, else a safe default.

    Args:
        path: The file's path.

    Returns:
        A content type from the fixed table, or "application/octet-stream".
    """
    return CONTENT_TYPES.get(os.path.splitext(path)[1].lower(), "application/octet-stream")


# --- Map URL paths to files on the allowlist ---
# Only the dashboard and the decision log can be fetched; every other path, including tricks such
# as ../ or %2e%2e, finds nothing.

def resolve(path):
    """Return the file on disk for a requested web address path, or None if it is not on the allowlist.

    A folder maps to its index.html. The path is decoded and normalized first, and the result
    must stay inside the allowed folder (with its separator, so a sibling folder whose name
    starts the same way does not count).

    Args:
        path: The request path, such as "/design/mockups/v5/index.html?x=1".

    Returns:
        An absolute file path, or None.
    """
    path = posixpath.normpath(urllib.parse.unquote(path.split("?", 1)[0]))
    for prefix, target in ALLOW.items():
        if os.path.isfile(target):
            if path == prefix:
                return target
            continue
        if path.startswith(prefix) or path == prefix.rstrip("/"):
            rel = path[len(prefix):] if path.startswith(prefix) else ""
            root = os.path.realpath(target)
            full = os.path.realpath(os.path.join(root, rel))
            if os.path.isdir(full):
                full = os.path.join(full, "index.html")
            if (full == root or full.startswith(root + os.sep)) and os.path.isfile(full):
                return full
    return None


def project_python():
    """Return the Python to run the tests with: the project's .venv from setup.sh if present, else this one."""
    venv = os.path.join(ROOT, ".venv", "bin", "python")
    return venv if os.access(venv, os.X_OK) else sys.executable


def catalog_scopes():
    """Return every scope the test catalog allows: "all", each category (and its slow tests), each test and each check.

    Returns:
        A set of scope strings, empty if the catalog cannot be listed.
    """
    try:
        done = subprocess.run([project_python(), RUNNER, "--list"], cwd=ROOT, capture_output=True, text=True, timeout=120)
        cats = json.loads(done.stdout) if done.returncode == 0 else []
    except (OSError, ValueError, subprocess.SubprocessError):
        return set()
    scopes = {"all"}
    for cat in cats:
        scopes |= {"category:" + cat["id"], "slow:" + cat["id"]}
        scopes |= {"test:" + item["id"] if item["kind"] == "test" else item["id"] for item in cat["items"]}
    return scopes


def runner_command(scope, allowed=None):
    """Return the command that runs the Audit tab's tests for a scope, or None if the scope is not allowed.

    The scope must match the pattern and be one the catalog lists; the command carries the catalog's own copy of
    it, never the text the page sent.

    Args:
        scope: What the page asked to run, e.g. "all", "category:model" or "test:test_fees.FeeTests.test_flat".
        allowed: The scopes to accept (default: catalog_scopes()).

    Returns:
        The argument list for subprocess (the fixed runner, never a shell), or None. The runner records the
        results in the dashboard's results file (design/mockups/v5/data/audit_results.js) when the run ends.
    """
    if not isinstance(scope, str) or not SCOPE.match(scope):
        return None
    for known in sorted(catalog_scopes() if allowed is None else allowed):
        if known == scope:
            return [project_python(), RUNNER, "--run", known, "--record", RESULTS_FILE]
    return None


def note_line(line):
    """Record one line of the runner's output in this session's results.

    Args:
        line: One JSON line from scripts/audit_tests.py (bytes or text): start, result or end.
    """
    try:
        msg = json.loads(line)
    except ValueError:
        return
    with SESSION_LOCK:
        if msg.get("type") == "start":
            run = {"scope": msg.get("scope"), "commit": msg.get("commit", ""), "started": msg.get("started", "")}
            SESSION["runs"].append(run)
            SESSION["running"] = dict(run, ids=list(msg.get("ids", [])))
        elif msg.get("type") == "result" and SESSION["running"]:
            run = SESSION["running"]
            SESSION["results"][msg["id"]] = {k: msg.get(k) for k in ("status", "seconds", "reason")} | \
                {"commit": run["commit"], "started": run["started"]}
            if msg["id"] in run["ids"]:
                run["ids"].remove(msg["id"])
        elif msg.get("type") == "end":
            SESSION["running"] = None


def session_view():
    """Return a copy of this session's results for the page: runs, results, and what is still running."""
    with SESSION_LOCK:
        return json.loads(json.dumps(SESSION))


class Server(http.server.ThreadingHTTPServer):
    """A threaded server that answers each request in its own thread."""

    request_queue_size = 128   # the default (5) makes macOS reset connections when the page loads its files at once
    daemon_threads = True


class Handler(http.server.BaseHTTPRequestHandler):
    """Answers each request: allowlisted files and the health check; nothing can be uploaded."""

    server_version = "HousingCastLocal"
    sys_version = ""  # leave the Python version out of the Server header

    def _headers(self, status, ctype=None, length=None, location=None):
        """Send the status line and the security headers, plus content type, length and redirect target if given."""
        self.send_response(status)
        for k, v in HEADERS.items():
            self.send_header(k, v)
        if ctype:
            self.send_header("Content-Type", ctype)
        if length is not None:
            self.send_header("Content-Length", str(length))
        if location:
            self.send_header("Location", location)
        self.end_headers()

    def _local_host(self):
        """Return True if the request is addressed to 127.0.0.1 or localhost on our port, so another website can't reach us by renaming itself."""
        return self.headers.get("Host", "") in (f"127.0.0.1:{PORT}", f"localhost:{PORT}")

    def _from_dashboard(self):
        """Return True if a run request comes from the dashboard on this server, not from another website.

        The page adds the X-HousingCast header, which a page on another site cannot send without the
        browser first asking this server (and it never says yes). The Origin and Sec-Fetch-Site
        headers, when the browser sends them, must name this server too.
        """
        origin = self.headers.get("Origin")
        own = (f"http://127.0.0.1:{PORT}", f"http://localhost:{PORT}")
        return (self.headers.get(RUN_HEADER) == "run" and (origin is None or origin in own)
                and self.headers.get("Sec-Fetch-Site", "same-origin") == "same-origin")

    def _json(self, status, data, head=False):
        """Send a JSON answer."""
        body = json.dumps(data).encode()
        self._headers(status, "application/json", len(body))
        if not head:
            self.wfile.write(body)

    def do_GET(self, head=False):
        """Answer a page or file request: the health check, a redirect from /, or an allowlisted file.

        Requests addressed to another host name get 421 and unknown paths get 404. With
        head=True only the headers are sent.
        """
        if not self._local_host():  # 421: the request was meant for another host name
            self._headers(421, length=0)
            return
        if self.path in ("/", ""):
            self._headers(302, length=0, location=START)
            return
        if self.path.split("?")[0] == "/api/health":
            body = json.dumps({"server": "housingcast-local", "csp": True}).encode()
            self._headers(200, "application/json", len(body))
            if not head:
                self.wfile.write(body)
            return
        if self.path.split("?")[0] == "/api/tests/session":  # this server session's results, for a refreshed page
            self._json(200, session_view(), head)
            return
        if self.path.split("?")[0] == "/api/tests":  # the catalog of tests, for the Audit tab
            done = subprocess.run([project_python(), RUNNER, "--list"], cwd=ROOT, capture_output=True, text=True, timeout=120)
            if done.returncode != 0:
                self._json(500, {"error": "could not list the tests"}, head)
                return
            body = done.stdout.encode()
            self._headers(200, "application/json", len(body))
            if not head:
                self.wfile.write(body)
            return
        full = resolve(self.path)
        if not full:
            body = b"Not found (this server only serves the dashboard)."
            self._headers(404, "text/plain; charset=utf-8", len(body))
            if not head:
                self.wfile.write(body)
            return
        self._headers(200, content_type(full), os.path.getsize(full))
        if not head:
            with open(full, "rb") as f:
                while chunk := f.read(1 << 20):
                    self.wfile.write(chunk)

    def do_HEAD(self):
        """Same as GET without the body."""
        self.do_GET(head=True)

    def _refuse(self):
        """Refuse any request that would change something: the dashboard is read-only."""
        self._headers(405, length=0)

    do_PUT = do_DELETE = do_PATCH = _refuse

    def do_POST(self):
        """Run the Audit tab's tests and stream one JSON line per result; refuse every other POST.

        Only POST /api/tests/run?scope=... is accepted, only from the dashboard itself, only with a scope
        the runner knows, and only when no other run is going. It runs the fixed test runner (no shell, no
        other program) and reads nothing from the request body. Each result is kept in this session's results;
        if the page goes away (a refresh), the run carries on and the reloaded page picks it up.
        """
        if not self._local_host():
            self._headers(421, length=0)
            return
        url = urllib.parse.urlsplit(self.path)
        if url.path != "/api/tests/run":
            self._refuse()
            return
        if not self._from_dashboard():
            self._headers(403, length=0)
            return
        scopes = urllib.parse.parse_qs(url.query).get("scope", [])
        command = runner_command(scopes[0]) if len(scopes) == 1 else None
        if not command:
            self._json(400, {"error": "unknown scope"})
            return
        if not RUN_LOCK.acquire(blocking=False):
            self._json(409, {"error": "a test run is already going"})
            return
        try:
            proc = subprocess.Popen(command, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                    stdin=subprocess.DEVNULL, env=dict(os.environ, PYTHONPATH=os.path.join(ROOT, "src")))
            self._headers(200, "application/x-ndjson")
            listening = True
            for line in proc.stdout:
                note_line(line)
                if listening:
                    try:
                        self.wfile.write(line)
                        self.wfile.flush()
                    except (BrokenPipeError, ConnectionResetError):
                        listening = False   # the page went away; finish the run so its results are kept
            proc.wait()
        finally:
            with SESSION_LOCK:
                SESSION["running"] = None
            RUN_LOCK.release()

    def log_message(self, fmt, *args):
        """Log each request to the terminal, unless HC_QUIET is set."""
        if os.environ.get("HC_QUIET"):
            return
        sys.stderr.write("%s %s\n" % (self.log_date_time_string(), fmt % args))


# --- Command line ---
# Starts the server and opens the browser; a second launch reuses the copy already running.

def main():
    """Start the server on 127.0.0.1 and open the dashboard, or open the copy already running.

    Exits with a message if the port is taken by another program.
    """
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--no-open", action="store_true", help="don't open the dashboard in the browser")
    args = ap.parse_args()
    global PORT
    PORT = args.port
    SESSION["server_started"] = datetime.datetime.now().isoformat(timespec="seconds")
    url = f"http://127.0.0.1:{args.port}{START}"
    try:
        srv = Server(("127.0.0.1", args.port), Handler)
    except OSError:
        # Port taken: if it's HousingCast already running (a second launch), just open it.
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{args.port}/api/health", timeout=3) as r:
                ours = json.load(r).get("server") == "housingcast-local"
        except (OSError, ValueError):
            ours = False
        if ours:
            print(f"HousingCast is already running: {url}")
            if not args.no_open:
                webbrowser.open(url)
            return
        sys.exit(f"Port {args.port} is in use by another program. Try: python3 scripts/serve_dashboard.py --port 8766")
    print(f"HousingCast is running on this computer only: {url}", flush=True)
    print("The page can connect only to this server. Press Ctrl+C or close this window to stop.", flush=True)
    if not args.no_open:
        threading.Timer(0.5, webbrowser.open, (url,)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
