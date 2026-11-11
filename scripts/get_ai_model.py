"""Download an in-browser AI model for the dashboard, once (D-048).

    python3 scripts/get_ai_model.py --list
    python3 scripts/get_ai_model.py Qwen3-1.7B-q4f16_1-MLC

This is a one-time setup step that you run yourself; it is the only part of the AI setup
that uses the internet, and it sends nothing but file requests. It downloads the model's
weights and tokenizer from the model's public Hugging Face repository (mlc-ai/<model>) and
its WebGPU library from the URL in the vendored WebLLM 0.2.86 config, into ai_models/
(git-ignored). It writes ai_models/<model>/MANIFEST.json with each file's size and SHA-256.

After that, scripts/serve_dashboard.py serves the files from this computer, and the page
can't reach the internet at all. Standard library only.
"""

import argparse
import hashlib
import json
import os
import re
import sys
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
UA = {"User-Agent": "housingcast-get-ai-model"}


def record(model_id):
    """The model's URL and WebGPU library URL, read from the vendored WebLLM config."""
    with open(WEBLLM, encoding="utf-8", errors="ignore") as f:
        t = f.read()
    prefix = re.search(r'modelLibURLPrefix\s*=\s*"([^"]+)"', t).group(1)
    version = re.search(r'modelVersion\s*=\s*"([^"]+)"', t).group(1)
    i = t.find(f'model_id: "{model_id}"')
    if i < 0:
        sys.exit(f"error: {model_id} is not in WebLLM 0.2.86's model list")
    block = t[t.rfind("{", 0, i):t.find("}", i)]
    model_url = re.search(r'model:\s*"([^"]+)"', block).group(1)
    lib = re.search(r'model_lib:\s*modelLibURLPrefix\s*\+\s*modelVersion\s*\+\s*"([^"]+)"', block).group(1)
    return model_url, prefix + version + lib


def get(url, dest):
    tmp = dest + ".part"
    h = hashlib.sha256()
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r, open(tmp, "wb") as f:
        while chunk := r.read(1 << 20):
            f.write(chunk)
            h.update(chunk)
    os.replace(tmp, dest)
    return os.path.getsize(dest), h.hexdigest()


def main():
    ap = argparse.ArgumentParser(description="Download an in-browser AI model for the HousingCast dashboard.")
    ap.add_argument("model", nargs="?")
    ap.add_argument("--list", action="store_true", help="list the models you can download")
    a = ap.parse_args()
    if a.list or not a.model:
        for m, lic in MODELS.items():
            done = os.path.isfile(os.path.join(OUT, m, "MANIFEST.json"))
            print(f"{m:40} {lic:11} {'installed' if done else ''}")
        return
    if a.model not in MODELS:
        sys.exit(f"error: choose one of: {', '.join(MODELS)}")
    model_url, lib_url = record(a.model)
    repo = model_url.split("huggingface.co/")[1].strip("/")
    with urllib.request.urlopen(urllib.request.Request(f"https://huggingface.co/api/models/{repo}", headers=UA), timeout=60) as r:
        files = [s["rfilename"] for s in json.load(r)["siblings"] if not s["rfilename"].startswith(".") and s["rfilename"] != "README.md"]
    dest = os.path.join(OUT, a.model)
    os.makedirs(dest, exist_ok=True)
    os.makedirs(os.path.join(OUT, "libs"), exist_ok=True)
    manifest = {"model": a.model, "license": MODELS[a.model], "source": model_url, "lib_source": lib_url, "files": {}}
    for i, name in enumerate(files, 1):
        print(f"[{i}/{len(files)}] {name}")
        os.makedirs(os.path.dirname(os.path.join(dest, name)), exist_ok=True)
        manifest["files"][name] = get(f"https://huggingface.co/{repo}/resolve/main/{name}", os.path.join(dest, name))
    lib_name = lib_url.rsplit("/", 1)[1]
    print(f"library {lib_name}")
    manifest["lib"] = lib_name
    manifest["files"]["../libs/" + lib_name] = get(lib_url, os.path.join(OUT, "libs", lib_name))
    with open(os.path.join(dest, "MANIFEST.json"), "w") as f:
        json.dump(manifest, f, indent=1)
    total = sum(s for s, _ in manifest["files"].values())
    print(f"done: {a.model}, {len(manifest['files'])} files, {total/1e9:.2f} GB in ai_models/")


if __name__ == "__main__":
    main()
