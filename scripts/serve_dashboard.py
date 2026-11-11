"""Serve the HousingCast dashboard on this computer only, locked down (D-048).

    python3 scripts/serve_dashboard.py            # opens the dashboard in your browser
    (or double-click "Start HousingCast.command" on a Mac, "Start HousingCast.bat" on Windows)
    python3 scripts/serve_dashboard.py --port 8765

Why a server: AI features handle data that may be confidential, so the page must be
technically unable to send anything off this computer. Browsers enforce that through a
Content-Security-Policy header, which a page opened straight from disk can't have. This
server:

- listens on 127.0.0.1 only (not reachable from other computers), and answers only requests
  addressed to 127.0.0.1 or localhost (so another website can't reach it by renaming itself);
- makes one kind of outbound connection, only when you click Download in AI setup: it
  downloads a model on the fixed list in scripts/get_ai_model.py from Hugging Face and
  GitHub, sending nothing but requests for those public files (D-049). The page itself
  still can't connect anywhere but this server and Ollama;
- accepts download, cancel and remove requests only from the dashboard's own pages (it
  checks the Origin header and requires JSON, which other websites can't send here);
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
import importlib.util
import json
import mimetypes
import os
import posixpath
import sys
import threading
import urllib.parse
import urllib.request
import webbrowser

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
_spec = importlib.util.spec_from_file_location("get_ai_model", os.path.join(ROOT, "scripts", "get_ai_model.py"))
GET = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(GET)
PORT = 8765
# One model download at a time, run by this server when the page asks (D-049).
JOB = {"state": "idle", "model": None, "file": "", "i": 0, "n": 0, "bytes": 0, "total": 0, "error": ""}
JOB_LOCK = threading.Lock()
CANCEL = threading.Event()


def _download(model):
    def progress(p):
        JOB.update(p)
    try:
        GET.install(model, progress, CANCEL.is_set)
        JOB.update(state="done", error="")
    except GET.Cancelled:
        JOB.update(state="cancelled", error="")
    except Exception as e:   # network, disk, checksum: report it to the page
        JOB.update(state="error", error=str(e) or e.__class__.__name__)


def start_download(model):
    with JOB_LOCK:
        if JOB["state"] == "running":
            return "another download is running"
        if model not in GET.MODELS:
            return "unknown model"
        CANCEL.clear()
        JOB.update(state="running", model=model, file="", i=0, n=0, bytes=0, total=0, error="")
        threading.Thread(target=_download, args=(model,), daemon=True).start()
    return None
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


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128   # the default (5) makes macOS reset connections when the page loads its ~30 files at once
    daemon_threads = True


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

    def _json(self, status, obj):
        body = json.dumps(obj).encode()
        self._headers(status, "application/json", len(body))
        self.wfile.write(body)

    def _local_host(self):
        return self.headers.get("Host", "") in (f"127.0.0.1:{PORT}", f"localhost:{PORT}")

    def do_GET(self, head=False):
        if not self._local_host():
            self._headers(421, length=0)
            return
        if self.path in ("/", ""):
            self._headers(302, length=0)
            return
        if self.path.split("?")[0] == "/api/models/progress":
            body = json.dumps(dict(JOB, models=installed())).encode()
            self._headers(200, "application/json", len(body))
            if not head:
                self.wfile.write(body)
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
        """Model download, cancel and remove: only from the dashboard's own pages."""
        origin = self.headers.get("Origin", "")
        ok = (self._local_host() and origin in (f"http://127.0.0.1:{PORT}", f"http://localhost:{PORT}")
              and self.headers.get("Content-Type", "").split(";")[0].strip() == "application/json")
        path = self.path.split("?")[0]
        if not ok or path not in ("/api/models/install", "/api/models/cancel", "/api/models/remove"):
            self._headers(403 if path.startswith("/api/") else 405, length=0)
            return
        try:
            n = int(self.headers.get("Content-Length") or 0)
            req = json.loads(self.rfile.read(min(n, 4096)) or b"{}")
        except ValueError:
            return self._json(400, {"error": "bad request"})
        model = req.get("model")
        if path == "/api/models/install":
            err = start_download(model)
            return self._json(409 if err else 202, {"error": err} if err else {"started": model})
        if path == "/api/models/cancel":
            CANCEL.set()
            return self._json(200, {"cancelling": JOB["state"] == "running"})
        if JOB["state"] == "running" and JOB["model"] == model:
            return self._json(409, {"error": "that model is downloading"})
        try:
            GET.remove(model)
        except ValueError as e:
            return self._json(400, {"error": str(e)})
        return self._json(200, {"removed": model})

    def do_PUT(self):
        self._headers(405, length=0)

    do_DELETE = do_PATCH = do_PUT

    def log_message(self, fmt, *args):
        if os.environ.get("HC_QUIET"):
            return
        sys.stderr.write("%s %s\n" % (self.log_date_time_string(), fmt % args))


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--no-open", action="store_true", help="don't open the dashboard in the browser")
    args = ap.parse_args()
    global PORT
    PORT = args.port
    url = f"http://127.0.0.1:{args.port}/design/mockups/v4/index.html"
    try:
        srv = Server(("127.0.0.1", args.port), Handler)
    except OSError:
        # Port taken: if it's HousingCast already running (a second double-click), just open it.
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
    print("The page can connect only to this server and to Ollama on this computer. Press Ctrl+C or close this window to stop.", flush=True)
    if not args.no_open:
        threading.Timer(0.5, webbrowser.open, (url,)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
