"""Check that every number in each notebook's Findings comes from a computation (D-176).

Background: each analysis notebook ends with a Findings section written in words, and the site's text and the
written documents repeat those findings. A number typed into Findings can go stale when the analysis is rerun.
This script reads every number in each Findings section and looks for it among the numbers the notebook's own
saved outputs show (tables and printed values, as run by scripts/run_notebooks.py). A number may instead come
from a notebook the same paragraph names ("notebook 21"), from a model setting (config/parameters.yaml), or from
a published reference the same paragraph cites (R12). Years, and counts of one to twelve, are not checked.

Numbers that name a notebook, section, table, figure, step, reference or decision are not results and are skipped.
A number matches when it equals a computed value as written (its sign aside): rounded to the digits shown (1.22 million matches
1,215,400; 7,900 matches 7,912), within half a percent, or as a percentage of a share (18% matches 0.18). Numbers
the check cannot trace are listed, so a person can fix the text, add the computation, or name its source.

Usage: python scripts/checks/findings.py   (lists every untraced number; exits 1 if any)
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NOTEBOOKS = os.path.join(ROOT, "notebooks")
PARAMETERS = os.path.join(ROOT, "config", "parameters.yaml")
# A number as written in prose: optional $, digits with commas and decimals, optional %, optional scale word.
WRITTEN = re.compile(r"(?<![\w.])(\$?)(\d[\d,]*(?:\.\d+)?)(%?)(\s*(?:million|billion|thousand))?(?![\w])")
COMPUTED = re.compile(r"-?\d[\d,]*(?:\.\d+)?(?:e[-+]?\d+)?")
SCALE = {"million": 1e6, "billion": 1e9, "thousand": 1e3}
# How notebook text writes a dollar sign: an HTML entity in a span, so Jupyter, nbconvert and GitHub show "$" rather
# than reading the text between two dollar signs as a maths formula. Read back as "$" before numbers are matched.
DOLLAR = "<span>&#36;</span>"


def numbers_in(text):
    """Return every number in a piece of output text, as floats."""
    out = set()
    for match in COMPUTED.finditer(text):
        try:
            out.add(float(match.group(0).replace(",", "")))
        except ValueError:
            pass
    return out


def output_text(cells):
    """Return a notebook's saved outputs as text: printed values, plain tables, and HTML tables without tags."""
    parts = []
    for cell in cells:
        for out in cell.get("outputs", []):
            data = out.get("data", {})
            parts.append("".join(data.get("text/plain", out.get("text", ""))))
            parts.append(re.sub(r"<[^>]+>", " ", "".join(data.get("text/html", ""))))
    return " ".join(parts)


def findings_text(cells):
    """Return the notebook's Findings section (the markdown cell that opens with "## Findings"), or None."""
    for cell in cells:
        text = "".join(cell["source"])
        if cell["cell_type"] == "markdown" and text.startswith("## Findings"):
            return text.replace(DOLLAR, "$")
    return None


def matches(written, pool):
    """Return True if a written number equals one of the computed values, as written.

    Args:
        written: (digits as written, scale word or "") e.g. ("1.22", "million").
        pool: Computed values (floats).
    """
    digits, scale = written
    value = float(digits.replace(",", "")) * SCALE.get(scale.strip(), 1)
    multiplier = SCALE.get(scale.strip(), 1)
    if "." in digits:
        step = 10 ** -len(digits.split(".")[1]) * multiplier
    else:
        plain = digits.replace(",", "")
        zeros = len(plain) - len(plain.rstrip("0"))
        step = (10 ** zeros if zeros else 1) * multiplier
    units = (1e3, 1e6, 1e9) if multiplier > 1 else ()   # a table in thousands, millions or billions of dollars
    for computed in pool:
        for candidate in (abs(computed), abs(computed) * 100, *(abs(computed) * u for u in units)):   # sign aside
            if abs(candidate - value) <= step / 2 + 1e-9 or (value and abs(candidate - value) / abs(value) < 0.005):
                return True
    return False


def untraced(folder=NOTEBOOKS, parameters=PARAMETERS):
    """List, for every notebook, the Findings numbers no computation accounts for.

    Args:
        folder: The notebooks folder.
        parameters: The model settings file.

    Returns:
        (results, missing): results maps a notebook's file name to a list of {"number", "context"}; missing lists
        notebooks with no Findings section.
    """
    notebooks = {}
    for path in sorted(glob.glob(os.path.join(folder, "*.ipynb"))):
        with open(path, encoding="utf-8") as handle:
            notebooks[os.path.basename(path)] = json.load(handle)["cells"]
    computed = {name: numbers_in(output_text(cells)) for name, cells in notebooks.items()}
    by_number = {name[:2]: name for name in notebooks}
    with open(parameters, encoding="utf-8") as handle:
        settings = numbers_in(handle.read())
    results, missing = {}, []
    for name, cells in notebooks.items():
        text = findings_text(cells)
        if text is None:
            missing.append(name)
            continue
        results[name] = []
        for paragraph in text.split("\n\n"):
            cited = [by_number[n.zfill(2)] for n in re.findall(r"[Nn]otebooks? (\d{1,2})\b", paragraph) if n.zfill(2) in by_number]
            has_reference = re.search(r"\bR\d+\b", paragraph) is not None
            for match in WRITTEN.finditer(paragraph):
                digits = match.group(2).rstrip(",.")
                plain = digits.replace(",", "")
                if re.fullmatch(r"(19|20)\d\d", plain) or (plain.isdigit() and int(plain) <= 12):
                    continue
                if re.search(r"(?:[Nn]otebooks?|[Ss]ections?|[Tt]ables?|[Ff]igures?|[Ss]teps?|\bR|\bD-)\s*(?:\d+(?:,?\s+(?:and\s+)?|,))*$",
                             paragraph[max(0, match.start() - 25):match.start()]):
                    continue   # a notebook, section, table, figure, step, reference or decision number, not a result
                written = (digits, match.group(4) or "")
                if (matches(written, computed[name]) or any(matches(written, computed[c]) for c in cited)
                        or matches(written, settings) or has_reference):
                    continue
                context = paragraph[max(0, match.start() - 70):match.end() + 25].replace("\n", " ")
                results[name].append({"number": match.group(0).strip(), "context": context})
    return results, missing


def main():
    """Print every untraced Findings number, by notebook; exit 1 if any."""
    results, missing = untraced()
    count = sum(len(v) for v in results.values())
    for name, rows in results.items():
        for row in rows:
            print(f"{name}: {row['number']}  ...{row['context']}...")
    for name in missing:
        print(f"{name}: no Findings section")
    print(f"{count} untraced numbers; {len(missing)} notebooks without Findings")
    return 1 if count or missing else 0


if __name__ == "__main__":
    sys.exit(main())
