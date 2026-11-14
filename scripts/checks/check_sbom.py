"""Compare a GitHub SBOM export with our dependency manifests (GATE-7, DEL-7; D-086).

Usage: python3 scripts/checks/check_sbom.py [SBOM_FILE]   (default: sbom.json or SBOM.json in the repo root)

Export the SBOM from GitHub: Insights, Dependency graph, Export SBOM (SPDX JSON). The file is
git-ignored. Every package pinned in requirements.txt and package-lock.json must appear in
the SBOM at the same version; pip or npm packages in the SBOM but in neither manifest are
also reported. GitHub Actions and the repository itself are listed but not compared.
Exits 1 if anything is missing or extra. Standard library only.
"""
import json
import os
import re
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


# --- Read the packages from our manifests and from the SBOM ---

def manifest_packages(root=ROOT):
    """{("pypi"|"npm", name, version)} pinned in requirements.txt and package-lock.json."""
    found = set()
    with open(os.path.join(root, "requirements.txt"), encoding="utf-8") as f:
        for line in f:
            m = re.match(r"\s*([A-Za-z0-9_.\-]+)==([^\s;#]+)", line)
            if m:
                found.add(("pypi", m.group(1).lower().replace("_", "-"), m.group(2)))
    with open(os.path.join(root, "package-lock.json"), encoding="utf-8") as f:
        for key, pkg in json.load(f).get("packages", {}).items():
            if key:  # the "" entry is the project itself, not a dependency
                found.add(("npm", key.split("node_modules/")[-1], pkg.get("version", "")))
    return found


def sbom_packages(sbom):
    """{(type, name, version)} for pip and npm packages in an SPDX SBOM; other types are skipped."""
    found = set()
    for pkg in sbom.get("packages", []):
        for ref in pkg.get("externalRefs", []):
            if ref.get("referenceType") != "purl":
                continue
            m = re.match(r"pkg:(pypi|npm)/(.+)@([^?#]+)", ref["referenceLocator"])
            if m:
                kind, name, version = m.groups()
                name = urllib.parse.unquote(name)
                if kind == "pypi":
                    name = name.lower().replace("_", "-")
                found.add((kind, name, urllib.parse.unquote(version)))
    return found


# --- Compare the two lists ---

def compare(expected, listed):
    """(missing from the SBOM, in the SBOM but not in a manifest), each sorted."""
    return sorted(expected - listed), sorted(listed - expected)


# --- Command line ---

def main(argv):
    """Find the SBOM, print what is missing or extra, and return the exit code."""
    path = argv[1] if len(argv) > 1 else next(
        (os.path.join(ROOT, n) for n in ("sbom.json", "SBOM.json") if os.path.exists(os.path.join(ROOT, n))), None)
    if not path or not os.path.exists(path):
        print("error: no SBOM file; export it from GitHub (Insights, Dependency graph, Export SBOM) into the repo root")
        return 1
    with open(path, encoding="utf-8") as f:
        sbom = json.load(f)
    expected = manifest_packages()
    missing, extra = compare(expected, sbom_packages(sbom))
    created = sbom.get("creationInfo", {}).get("created", "unknown date")
    for kind, name, version in missing:
        print(f"missing from the SBOM: {kind} {name} {version}")
    for kind, name, version in extra:
        print(f"in the SBOM but not in a manifest: {kind} {name} {version}")
    if missing or extra:
        print(f"SBOM ({created}) does not match the manifests")
        return 1
    print(f"SBOM ({created}) lists all {len(expected)} packages in requirements.txt and package-lock.json: OK")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
