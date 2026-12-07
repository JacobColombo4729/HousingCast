"""Say what each model setting rests on: a notebook, a published source or a challenge rule (D-174).

Background: HousingCast claims its notebooks are the foundation of the model. Every setting the model reads
lives in config/parameters.yaml with a `source` and a `why` line. This script reads them and decides which of three
foundations it names, without any extra tagging:

  notebook   a notebook in notebooks/ that computes the value or tests it across its range; the notebook
             must exist and name the setting
  published  a numbered reference (docs/references/references.yaml) cited with a page, table or section;
             a reference found by AI must have been checked by a person
  rule       a challenge requirement, by its ID

A setting with none of these has no foundation, and tests/test_foundation.py fails. The Audit tab lists every
setting with its foundation (scripts/audit_tests.py).

Usage: python scripts/checks/foundation.py   (prints each setting and its foundation; exits 1 if any has none)
"""
import glob
import json
import os
import re
import sys

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PARAMETERS = os.path.join(ROOT, "config", "parameters.yaml")
REFERENCES = os.path.join(ROOT, "docs", "references", "references.yaml")
REQUIREMENTS = os.path.join(ROOT, "docs", "challenge-requirements", "challenge_requirements.yaml")
NOTEBOOKS = os.path.join(ROOT, "notebooks")
NOTEBOOK = re.compile(r"notebooks/(\d\d)_|[Nn]otebooks? (\d{1,2})\b")
REFERENCE = re.compile(r"\bR(\d+)\b")
LOCATOR = re.compile(r"\bR\d+\s*(?:\(|,)?\s*(?:p{1,2}\.?\s*\d|table|section|glossary|chapter|figure)|"
                     r"\bR\d+[^.;]{0,70}?\b(?:table|section|glossary|chapter)\b", re.I)


def notebook_texts(folder=NOTEBOOKS):
    """Return each notebook's number with all of its cells' text, code and markdown, joined.

    Args:
        folder: The notebooks folder.

    Returns:
        A dict from the two-digit number (e.g. "05") to (file name, text).
    """
    out = {}
    for path in sorted(glob.glob(os.path.join(folder, "*.ipynb"))):
        name = os.path.basename(path)
        with open(path, encoding="utf-8") as handle:
            cells = json.load(handle)["cells"]
        out[name[:2]] = (name, "\n".join("".join(c["source"]) for c in cells))
    return out


def foundations(parameters=None, references=None, requirement_ids=None, notebooks=None):
    """Classify every setting by what it rests on.

    Args:
        parameters: The settings (default: config/parameters.yaml).
        references: Reference entries by ID, e.g. {"R5": {...}} (default: docs/references/references.yaml).
        requirement_ids: The challenge requirements' IDs, or a dict from ID to its words (default: from
            challenge_requirements.yaml).
        notebooks: From notebook_texts() (default: read notebooks/).

    Returns:
        A list, in file order, of {"setting", "label", "value", "unit", "source", "foundation" (notebook,
        published, rule or none), "basis" (a short plain description), "problems" (list)}.
    """
    if parameters is None:
        with open(PARAMETERS, encoding="utf-8") as handle:
            parameters = yaml.safe_load(handle)["parameters"]
    if references is None:
        with open(REFERENCES, encoding="utf-8") as handle:
            references = {r["id"]: r for r in yaml.safe_load(handle)["references"]}
    if requirement_ids is None:
        with open(REQUIREMENTS, encoding="utf-8") as handle:
            requirement_ids = {r["id"]: " ".join(r.get("quote", "").split()) for r in yaml.safe_load(handle)["requirements"]}
    notebooks = notebook_texts() if notebooks is None else notebooks
    out = []
    for name, entry in parameters.items():
        text = f"{entry.get('source') or ''} {entry.get('why') or ''}"
        row = {"setting": name, "label": entry.get("label"), "value": entry.get("value"), "unit": entry.get("unit"),
               "source": text, "foundation": "none", "basis": "", "problems": []}
        numbers = [a or b.zfill(2) for a, b in NOTEBOOK.findall(text)]
        named = [n for n in dict.fromkeys(numbers) if n in notebooks and name in notebooks[n][1]]
        if named:
            row["foundation"] = "notebook"
            row["basis"] = "; ".join(re.sub(r"^#\s*(\d+)\.\s*", r"Notebook \1: ", notebooks[n][1].split("\n", 1)[0]).strip() for n in named)
        else:
            for n in dict.fromkeys(numbers):
                if n not in notebooks:
                    row["problems"].append(f"names notebook {n}, which does not exist")
                else:
                    row["problems"].append(f"names notebook {int(n)}, which does not mention {name}")
        cited = [f"R{n}" for n in dict.fromkeys(REFERENCE.findall(text))]
        good = []
        for ref in cited:
            entry_ref = references.get(ref)
            if entry_ref is None:
                row["problems"].append(f"cites {ref}, which is not in the reference list")
            elif entry_ref.get("found_by") == "ai" and not entry_ref.get("checked_by"):
                row["problems"].append(f"cites {ref}, found by AI and not yet checked by a person")
            else:
                good.append(ref)
        if row["foundation"] == "none" and good:
            if LOCATOR.search(text):
                row["foundation"] = "published"
                row["basis"] = "Published: " + "; ".join(
                    ", ".join(str(x) for x in (references[r].get("publisher"), references[r].get("year")) if x) or r for r in good)
            else:
                row["problems"].append("cites a reference without a page, table or section")
        rules = [r for r in re.findall(r"\b[A-Z]{2,6}-[A-Z]?\d+\b", text) if r in requirement_ids]
        if row["foundation"] == "none" and rules:
            words = requirement_ids if isinstance(requirement_ids, dict) else {}
            row["foundation"] = "rule"
            row["basis"] = "Challenge rule: " + "; ".join(words.get(r) or r for r in rules)
        if row["foundation"] != "none":
            row["problems"] = [p for p in row["problems"] if "does not mention" not in p or row["foundation"] != "notebook"]
        out.append(row)
    return out


def main():
    """Print each setting with its foundation; exit 1 if any setting has none or a problem."""
    failed = False
    for row in foundations():
        bad = row["foundation"] == "none"
        failed = failed or bool(bad)
        print(f"{'FAIL' if bad else 'ok  '} {row['setting']}: {row['basis'] or 'no foundation'}"
              + (f" ({'; '.join(row['problems'])})" if row["problems"] else ""))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
