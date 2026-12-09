"""Check that GitHub's list of the software packages HousingCast uses matches the packages we pin (GATE-7, DEL-7; D-086).

Background: HousingCast relies on outside software packages, Python ones listed with exact
versions in requirements.txt and JavaScript ones in package-lock.json (our "manifests"). GitHub
can export a software bill of materials (SBOM): a standard list of every package a repository
depends on. The challenge asks for an SBOM, so this script confirms that GitHub's list and our
own agree, package by package and version by version. Why it matters: a mismatch means the SBOM
we hand in would describe software we do not actually use.

Usage: python3 scripts/checks/check_sbom.py [SBOM_FILE]   (default: sbom.json or SBOM.json in the repo root)

Export the SBOM from GitHub: Insights, Dependency graph, Export SBOM (SPDX JSON). The file is
committed as SBOM.json, and tests check it against the manifests (DEL-7). Every package pinned in requirements.txt and package-lock.json must appear in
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
# Both sides are turned into the same form, a set of (type, name, version), so they can be compared.

def manifest_packages(root=ROOT):
    """Collect every package we pin, from requirements.txt and package-lock.json.

    Python names are lower-cased with "_" written as "-", the way the SBOM writes them.

    Returns:
        A set of ("pypi" or "npm", name, version).
    """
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
    """Collect the Python and JavaScript packages listed in GitHub's SBOM export.

    Reads each package's package URL (purl); other types, such as GitHub Actions, are skipped.

    Args:
        sbom: The SBOM file's contents, in the SPDX JSON format.

    Returns:
        A set of ("pypi" or "npm", name, version).
    """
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
# A package at a different version counts on both sides: missing at our version, extra at theirs.

def compare(expected, listed):
    """Compare the packages we pin with the packages GitHub's SBOM lists.

    Returns:
        A pair of sorted lists: packages missing from the SBOM, and packages in the
        SBOM that no manifest pins.
    """
    return sorted(expected - listed), sorted(listed - expected)


# --- Command line ---
# Finds the exported file, prints every difference for a person, and sets the exit code.

def main(argv):
    """Find the SBOM file, print every package missing or extra, and return the exit code.

    Args:
        argv: The command-line arguments; argv[1], if given, is the SBOM file's path.

    Returns:
        0 when the SBOM and the manifests match, 1 when they differ or no SBOM file is found.
    """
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
