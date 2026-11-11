"""Serve the HousingCast dashboard on this computer only, locked down (D-048).

    python3 scripts/serve_dashboard.py            # then open the printed address
    python3 scripts/serve_dashboard.py --port 8765

Why a server: AI features handle data that may be confidential, so the page must be
technically unable to send anything off this computer. Browsers enforce that through a
Content-Security-Policy header, which a page opened straight from disk can't have. This
server:

- listens on 127.0.0.1 only (not reachable from other computers);
- makes no outbound connections of any kind;
- serves only an allowlist of paths: the mockups, the decision log, and local AI model
  files from ai_models/ (downloaded beforehand by scripts/get_ai_model.py);
- sends a Content-Security-Policy that lets the page connect only to this server and to
  Ollama on this computer (127.0.0.1:11434 / localhost:11434), and load code only from
  this server; no CDN, no third-party API, no other site;
- answers GET /api/health so the page can confirm it is running under this policy (AI
  features stay off otherwise).

Standard library only.
"""

import argparse
import http.server
import json
import mimetypes
import os
import posixpath
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS = os.path.join(ROOT, "ai_models")
OLLAMA = "http://127.0.0.1:11434 http://localhost:11434"

CSP = "; ".join([
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",      # WebAssembly for the in-browser model; no inline or remote scripts
    "style-src 'self' 'unsafe-inline'",           # inline style attributes only; styles can't send data
    "img-src 'self' data: blob:",
    "font-src 'self'",
    f"connect-src 'self' {OLLAMA}",              # the only places the page may send or fetch anything
    "worker-src 'self' blob:",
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
# URL prefix -> directory on disk. Nothing outside these is served.
ALLOW = {
    "/design/mockups/": os.path.join(ROOT, "design", "mockups"),
    "/planning/plan_v4/notes/decision_log.md": os.path.join(ROOT, "planning", "plan_v4", "notes", "decision_log.md"),
}
mimetypes.add_type("application/wasm", ".wasm")
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/markdown; charset=utf-8", ".md")


def resolve(path):
    """Map a URL path to a file under an allowed root, or None."""
    path = posixpath.normpath(urllib.parse.unquote(path.split("?", 1)[0]))
    if path.startswith("/models/"):
        # WebLLM asks for <model>/resolve/main/<file>; files are stored as ai_models/<model>/<file>.
        rel = path[len("/models/"):].replace("/resolve/main/", "/")
        full = os.path.realpath(os.path.join(MODELS, rel))
        return full if full.startswith(os.path.realpath(MODELS) + os.sep) and os.path.isfile(full) else None
    for prefix, target in ALLOW.items():
        if path == prefix.rstrip("/") or path.startswith(prefix) or path == prefix:
            if os.path.isfile(target):
                return target if path == prefix else None
            rel = path[len(prefix):] if path.startswith(prefix) else ""
            full = os.path.realpath(os.path.join(target, rel))
            if os.path.isdir(full):
                full = os.path.join(full, "index.html")
            if full.startswith(os.path.realpath(target)) and os.path.isfile(full):
                return full
    return None


def installed():
    """Models downloaded by scripts/get_ai_model.py: {model_id: WebGPU library file name}."""
    out = {}
    if os.path.isdir(MODELS):
        for d in sorted(os.listdir(MODELS)):
            m = os.path.join(MODELS, d, "MANIFEST.json")
            if os.path.isfile(m):
                with open(m) as f:
                    out[d] = json.load(f).get("lib")
    return out


class Handler(http.server.BaseHTTPRequestHandler):
    server_version = "HousingCastLocal"
    sys_version = ""

    def _headers(self, status, ctype=None, length=None):
        self.send_response(status)
        for k, v in HEADERS.items():
            self.send_header(k, v)
        if ctype:
            self.send_header("Content-Type", ctype)
        if length is not None:
            self.send_header("Content-Length", str(length))
        self.end_headers()

    def do_GET(self, head=False):
        if self.path in ("/", ""):
            self._headers(302, length=0)
            return
        if self.path.split("?")[0] == "/api/health":
            body = json.dumps({"server": "housingcast-local", "csp": True, "models": installed()}).encode()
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
        size = os.path.getsize(full)
        self._headers(200, ctype, size)
        if not head:
            with open(full, "rb") as f:
                while chunk := f.read(1 << 20):
                    self.wfile.write(chunk)

    def do_HEAD(self):
        self.do_GET(head=True)

    def send_response(self, code, message=None):
        super().send_response(code, message)
        if code == 302:
            self.send_header("Location", "/design/mockups/v4/index.html")

    def do_POST(self):
        self._headers(405, length=0)

    do_PUT = do_DELETE = do_PATCH = do_POST

    def log_message(self, fmt, *args):
        if os.environ.get("HC_QUIET"):
            return
        sys.stderr.write("%s %s\n" % (self.log_date_time_string(), fmt % args))


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--port", type=int, default=8765)
    args = ap.parse_args()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    print(f"HousingCast is running on this computer only: http://127.0.0.1:{args.port}/design/mockups/v4/index.html")
    print("The page can connect only to this server and to Ollama on this computer. Press Ctrl+C to stop.")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
