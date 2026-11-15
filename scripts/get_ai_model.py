"""Download an in-browser AI model for the dashboard (D-048, D-049).

Background: the HousingCast dashboard has an optional AI assistant that answers questions about
the forecasts. It runs entirely in the reader's web browser (using the WebLLM library and the
computer's graphics chip through WebGPU), so no question or figure is ever sent to an AI
company. For that, a small open-licensed language model must first be saved on the computer.
This script fetches one such model and checks every file. Why it matters: it is the only part of
the AI setup that touches the internet, so it is kept small, limited to a fixed list of models
and websites, and checked against published fingerprints.

The usual way is the dashboard itself: AI setup -> Download, which asks
scripts/serve_dashboard.py to run install() below. From a terminal:

    python3 scripts/get_ai_model.py --list
    python3 scripts/get_ai_model.py Qwen3-1.7B-q4f16_1-MLC

This is the only part of the AI setup that uses the internet, and it sends nothing but file
requests for public files. It downloads the model's weights and tokenizer from the model's
public Hugging Face repository (mlc-ai/<model>) and its WebGPU library from the URL in the
vendored WebLLM 0.2.86 config, into ai_models/ (git-ignored). Each weight file is checked
against the SHA-256 Hugging Face publishes for it. It writes ai_models/<model>/MANIFEST.json
with each file's size and SHA-256; a model counts as installed only once that file exists.

Only the models in MODELS can be downloaded, and only from HOSTS. Standard library only.
"""

import argparse
import hashlib
import json
import os
import re
import shutil
import sys
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "ai_models")
WEBLLM = os.path.join(ROOT, "design", "mockups", "vendor", "web-llm-0.2.86.js")
MODELS = {   # small models with permissive licenses (must match BROWSER_MODELS in design/mockups/v4/js/llm.js)
    "Qwen3-0.6B-q4f16_1-MLC": "Apache-2.0",
    "Qwen3-1.7B-q4f16_1-MLC": "Apache-2.0",
    "Qwen3-4B-q4f16_1-MLC": "Apache-2.0",
    "Phi-4-mini-instruct-q4f16_1-MLC": "MIT",
    "SmolLM2-1.7B-Instruct-q4f16_1-MLC": "Apache-2.0",
}
HOSTS = {"huggingface.co", "raw.githubusercontent.com"}   # the only hosts a download starts from
UA = {"User-Agent": "housingcast-get-ai-model"}


# --- Where each file comes from ---
# Works out, before anything is downloaded, which files make up a model and where each one is
# allowed to come from.

class Cancelled(Exception):
    """Raised inside install() when the person cancels the download."""


def record(model_id):
    """Look up where a model's files and its WebGPU library are published, in the copy of WebLLM 0.2.86 we ship.

    Returns:
        (the model's Hugging Face address, the full address of its WebGPU library).

    Raises:
        ValueError: If WebLLM 0.2.86 does not list the model.
    """
    with open(WEBLLM, encoding="utf-8", errors="ignore") as f:
        t = f.read()
    prefix = re.search(r'modelLibURLPrefix\s*=\s*"([^"]+)"', t).group(1)
    version = re.search(r'modelVersion\s*=\s*"([^"]+)"', t).group(1)
    i = t.find(f'model_id: "{model_id}"')
    if i < 0:
        raise ValueError(f"{model_id} is not in WebLLM 0.2.86's model list")
    block = t[t.rfind("{", 0, i):t.find("}", i)]
    model_url = re.search(r'model:\s*"([^"]+)"', block).group(1)
    lib = re.search(r'model_lib:\s*modelLibURLPrefix\s*\+\s*modelVersion\s*\+\s*"([^"]+)"', block).group(1)
    return model_url, prefix + version + lib


def _open(url):
    """Open an https address for reading, refusing plain http and any website not in HOSTS (60-second timeout)."""
    if urllib.parse.urlparse(url).hostname not in HOSTS or not url.startswith("https://"):
        raise ValueError(f"refusing to download from {url}")
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60)


def _inside(base, rel):
    """Return the full path of rel under base, refusing names that would escape base (such as ../).

    Raises:
        ValueError: For an unsafe file name.
    """
    full = os.path.realpath(os.path.join(base, rel))
    if not full.startswith(os.path.realpath(base) + os.sep):
        raise ValueError(f"unsafe file name: {rel}")
    return full


def is_installed(model_id):
    """Return True once the model's MANIFEST.json exists (written only after every file is checked)."""
    return os.path.isfile(os.path.join(OUT, model_id, "MANIFEST.json"))


def plan(model_id):
    """List every file to download for one model, from its Hugging Face file list, plus its WebGPU library.

    Hidden files and the README are skipped. The library is saved in ai_models/libs/.

    Returns:
        (files, model address, library address), where files is a list of (address, local
        path, size or None, SHA-256 or None), the library last.

    Raises:
        ValueError: For a model not in MODELS.
    """
    if model_id not in MODELS:
        raise ValueError(f"choose one of: {', '.join(MODELS)}")
    model_url, lib_url = record(model_id)
    repo = model_url.split("huggingface.co/")[1].strip("/")
    with _open(f"https://huggingface.co/api/models/{repo}?blobs=true") as r:
        siblings = json.load(r)["siblings"]
    dest = os.path.join(OUT, model_id)
    out = []
    for s in siblings:
        name = s["rfilename"]
        if name.startswith(".") or name == "README.md":
            continue
        lfs = s.get("lfs") or {}
        out.append((f"https://huggingface.co/{repo}/resolve/main/{urllib.parse.quote(name)}", _inside(dest, name),
                    s.get("size"), lfs.get("sha256")))
    lib_name = lib_url.rsplit("/", 1)[1]
    out.append((lib_url, _inside(os.path.join(OUT, "libs"), lib_name), None, None))
    return out, model_url, lib_url


# --- Download, check and remove models ---
# The steps that change the computer: they check free space first and leave no half-installed
# model behind.

def install(model_id, progress=None, cancel=None):
    """Download one model into ai_models/, checking each file's SHA-256 where Hugging Face publishes one.

    Refuses to start without room for the model plus 10% and 200 MB. On failure or cancel,
    the model's partial files are removed and the error is raised again.

    Args:
        model_id: One of MODELS.
        progress: Called with a dict (file, i, n, bytes, total) as the download goes.
        cancel: Checked during the download; returning True stops it.

    Returns:
        The manifest written to ai_models/<model>/MANIFEST.json: licence, sources, and each
        file's size and SHA-256.
    """
    progress = progress or (lambda p: None)
    cancel = cancel or (lambda: False)
    files, model_url, lib_url = plan(model_id)
    total = sum(f[2] or 0 for f in files)
    os.makedirs(OUT, exist_ok=True)
    free = shutil.disk_usage(OUT).free
    if total and free < total * 1.1 + 200e6:  # a margin of 10% plus 200 MB
        raise ValueError(f"not enough disk space: needs about {total/1e9:.1f} GB, {free/1e9:.1f} GB free")
    dest = os.path.join(OUT, model_id)
    manifest = {"model": model_id, "license": MODELS[model_id], "source": model_url, "lib_source": lib_url, "files": {}}
    done, tmp = 0, None
    try:
        for i, (url, path, size, sha) in enumerate(files, 1):
            name = os.path.relpath(path, dest)
            progress({"file": name, "i": i, "n": len(files), "bytes": done, "total": total})
            os.makedirs(os.path.dirname(path), exist_ok=True)
            h, got, tmp = hashlib.sha256(), 0, path + ".part"
            with _open(url) as r, open(tmp, "wb") as f:
                while chunk := r.read(1 << 20):
                    if cancel():
                        raise Cancelled()
                    f.write(chunk)
                    h.update(chunk)
                    got += len(chunk)
                    progress({"file": name, "i": i, "n": len(files), "bytes": done + got, "total": max(total, done + got)})
            if sha and h.hexdigest() != sha:
                os.remove(tmp)
                raise ValueError(f"{name} failed its checksum; nothing was installed")
            os.replace(tmp, path)
            done += got
            manifest["files"][name] = [got, h.hexdigest()]
        manifest["lib"] = os.path.basename(files[-1][1])
        with open(os.path.join(dest, "MANIFEST.json"), "w") as f:
            json.dump(manifest, f, indent=1)
    except BaseException:
        if tmp and os.path.exists(tmp):
            os.remove(tmp)
        shutil.rmtree(dest, ignore_errors=True)
        raise
    return manifest


def remove(model_id):
    """Delete an installed model's folder (only for models in MODELS)."""
    if model_id not in MODELS:
        raise ValueError("unknown model")
    shutil.rmtree(os.path.join(OUT, model_id), ignore_errors=True)


# --- Command line ---
# The terminal way to do what the dashboard's AI setup does.

def main():
    """List the models (with --list or no model named), or download one and print each file as it starts."""
    ap = argparse.ArgumentParser(description="Download an in-browser AI model for the HousingCast dashboard.")
    ap.add_argument("model", nargs="?")
    ap.add_argument("--list", action="store_true", help="list the models you can download")
    a = ap.parse_args()
    if a.list or not a.model:
        for m, lic in MODELS.items():
            print(f"{m:40} {lic:11} {'installed' if is_installed(m) else ''}")
        return
    last = [None]

    def show(p):
        """Print a line when a new file starts downloading."""
        if p["file"] != last[0]:
            last[0] = p["file"]
            print(f"[{p['i']}/{p['n']}] {p['file']}")
    try:
        m = install(a.model, show)
    except (ValueError, OSError) as e:
        sys.exit(f"error: {e}")
    total = sum(s for s, _ in m["files"].values())
    print(f"done: {a.model}, {len(m['files'])} files, {total/1e9:.2f} GB in ai_models/")


if __name__ == "__main__":
    main()
