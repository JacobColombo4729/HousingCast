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
- sends a Content-Security-Policy that lets the page load code and connect only to this server;
  no CDN, no third-party API, no other site;
- answers GET /api/health so a second launch can tell the dashboard is already running.

The in-browser AI assistant it once served was removed (D-123); planning/future_work.md keeps the
idea. Standard library only.
"""

import argparse
import http.server
import json
import mimetypes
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

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/markdown; charset=utf-8", ".md")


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
        full = resolve(self.path)
        if not full:
            body = b"Not found (this server only serves the dashboard)."
            self._headers(404, "text/plain; charset=utf-8", len(body))
            if not head:
                self.wfile.write(body)
            return
        ctype = mimetypes.guess_type(full)[0] or "application/octet-stream"
        self._headers(200, ctype, os.path.getsize(full))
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

    do_POST = do_PUT = do_DELETE = do_PATCH = _refuse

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
