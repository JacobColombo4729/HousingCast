#!/usr/bin/env python3
"""Check the challenge requirements and build their readable view.

Background: HousingCast is an entry in a housing-policy challenge whose organizers set the rules
in two PDFs, the Official Rules and the Participant Handbook. The team copied every requirement
from them word for word into YAML files, with our own record of where each one stands, so
nothing is missed. This script checks that those files are complete and consistent (every
sentence of the PDFs accounted for, every requirement traced to a sentence, the PDFs unchanged)
and writes the Markdown pages people read on GitHub. Why it matters: these pages are how the
team, and judges, see which requirements are met; the test suite runs this check on every run.

Three source files in docs/challenge-requirements/ (decision log D-055 to D-063):

    challenge_requirements.yaml  what the Official Rules and the Handbook say, and nothing else,
                       plus the ordered rules that decide each requirement's kind
    status.yaml        our tracking: status, evidence and notes for each requirement
    coverage.yaml      every sentence of both documents: included (mapped to the
                       requirements it supports) unless manually reviewed and placed
                       in one of the defined exclusion categories

plus one file that is NOT requirements:

    template_guidance.yaml  what the organizers' starter template adds beyond the two
                            documents, and where a template file disagrees with them

and four Markdown views generated from them, for reading on GitHub (never edit
these by hand): CHALLENGE_REQUIREMENTS.md (everything), STATUS.md, COVERAGE.md and
TEMPLATE_GUIDANCE.md.

Usage:

    python3 scripts/checks/check_requirements.py            # check, then rewrite the Markdown views
    python3 scripts/checks/check_requirements.py --check    # check only; fail if a Markdown view is stale (CI)

Checks:
  1. Structure: every item marked `ci` has a test named after its ID, and no
     test names an item not marked `ci` (D-074); unique IDs; allowed kinds; each basis cites a kind rule of the same
     kind; the same IDs in challenge_requirements.yaml and status.yaml; evidence paths exist;
     every coverage entry is either included (ids) or excluded with a defined
     category; every requirement traced to at least one sentence.
  2. The challenge PDFs in docs/challenge-requirements/source/ (git-ignored) still
     match the SHA-256 fingerprints in challenge_requirements.yaml. If the organizers
     change a document (Rules §22, LEGAL-11), the fingerprint changes and the check
     fails: the requirements and coverage must then be re-reviewed by hand. A missing
     PDF fails on a team member's computer, where the source/ folder exists; it is
     only a note in CI (the CI environment variable is set) and in a fresh copy of the
     repository, which has no source/ folder because the PDFs are never committed. (Quotes and coverage were verified against the
     PDFs' text during the November 13 review; that sentence-by-sentence comparison
     was retired once the review was done, D-075.)
  3. The Markdown views are exactly what the source files produce. Rendering is a
     pure function of the source files, so the same files always give the same views.

Exit code 0 when everything passes, 1 otherwise. Standard library plus PyYAML.
"""

import argparse
import datetime
import hashlib
import os
import re
import shutil
import subprocess
import sys

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIR = os.path.join(ROOT, "docs", "challenge-requirements")
FILES = {
    "requirements": os.path.join(DIR, "challenge_requirements.yaml"),
    "status": os.path.join(DIR, "status.yaml"),
    "coverage": os.path.join(DIR, "coverage.yaml"),
    "guidance": os.path.join(DIR, "template_guidance.yaml"),
}
VIEWS = {
    "requirements": os.path.join(DIR, "CHALLENGE_REQUIREMENTS.md"),
    "status": os.path.join(DIR, "STATUS.md"),
    "coverage": os.path.join(DIR, "COVERAGE.md"),
    "guidance": os.path.join(DIR, "TEMPLATE_GUIDANCE.md"),
}

KINDS = {"gate", "required", "scored", "guidance", "process"}
CHECKS = {"ci", "agent", "human"}
STATUSES = ["not_met", "not_started", "to_confirm", "partial", "met", "not_applicable", "retired"]
STATUS_LABEL = {
    "not_met": "Not met",
    "not_started": "Not started",
    "to_confirm": "To confirm",
    "partial": "Partly met",
    "met": "Met",
    "not_applicable": "n/a",
    "retired": "Retired",
}
SECTIONS = [  # (key, title, pattern an ID must match in full)
    ("PRIN", "Principles", r"PRIN-\d+"),
    ("SCOPE", "Scope", r"SCOPE-\d+"),
    ("SCN", "Benchmark scenarios", r"SCN-\d+"),
    ("AVOID", "What to avoid", r"AVOID-\d+"),
    ("DATA", "Data", r"DATA-\d+"),
    ("TECH", "Technical guidance", r"TECH-\d+"),
    ("LIC", "Licensing", r"LIC-\d+"),
    ("DISC", "Disclosures", r"DISC-\d+"),
    ("GATE", "Eligibility gates (pass/fail)", r"GATE-\d+"),
    ("DEL", "Deliverables", r"DEL-\d+"),
    ("ELIG", "Participant eligibility and teams", r"ELIG-\d+"),
    ("PROC", "Process", r"PROC-\d+"),
    ("LEGAL", "Legal terms that need action", r"LEGAL-\d+"),
    ("JUDGE-T", "Judging: Transparency & Explainability (30%)", r"JUDGE-T\d+"),
    ("JUDGE-R", "Judging: Replicability & Scalability (25%)", r"JUDGE-R\d+"),
    ("JUDGE-U", "Judging: Usability (20%)", r"JUDGE-U\d+"),
    ("JUDGE-M", "Judging: Methodological Soundness (15%)", r"JUDGE-M\d+"),
    ("JUDGE-P", "Judging: Policy Insight & Interpretation (10%)", r"JUDGE-P\d+"),
    ("JUDGE-W", "Judging: weights", r"JUDGE-W\d+"),
    ("JUDGE-TIE", "Judging: tie-break", r"JUDGE-TIE"),
]

# --- Load the source files ---
# All checks and views start from the same four parsed files.

def load():
    """Read the four source YAML files, parsed, as {"requirements", "status", "coverage", "guidance"}."""
    data = {}
    for key, path in FILES.items():
        with open(path, encoding="utf-8") as f:
            data[key] = yaml.safe_load(f)
    return data


# --- Build the STATUS.md and COVERAGE.md views ---
# The two simpler pages: our tracking of each requirement, and how every sentence of the PDFs
# was accounted for.

def _cell(text):
    """Return text made safe for one Markdown table cell (pipes escaped, line breaks removed)."""
    return str(text).replace("|", "\\|").replace("\n", " ")


STATUS_HEADER = ["ID", "Status", "Check", "Evidence", "As of", "Notes"]
STATUS_INTRO = """# Requirement status

<!-- Generated by scripts/checks/check_requirements.py from status.yaml. Do not edit by hand. -->

Our own tracking of where each requirement stands. Nothing here is a challenge requirement; the requirements themselves are in `challenge_requirements.yaml` (decision log D-056, D-063). To change a status, edit `status.yaml` and run `python3 scripts/checks/check_requirements.py`.

- **Status:** met, partial, not_met, not_started, to_confirm (a person must confirm a fact the repository cannot show), not_applicable or retired.
- **Check:** how it is verified: ci, agent or human.
- **Evidence:** files that show it, each in backticks; every path must exist.
- **As of:** the date the status was last checked."""


def format_status(st):
    """Return the text of STATUS.md: one table line per requirement with its status, check, evidence, date and notes, from status.yaml."""
    lines = [STATUS_INTRO, "", f"Updated: {st['updated']}", "", "| " + " | ".join(STATUS_HEADER) + " |",
             "|" + "---|" * len(STATUS_HEADER)]
    for s in st["status"]:
        lines.append("| " + " | ".join([
            s["id"], s["status"], ", ".join(s["check"]), ", ".join(f"`{p}`" for p in s["evidence"]),
            str(s["as_of"]), _cell(s.get("notes") or "")]) + " |")
    return "\n".join(lines) + "\n"


CATEGORY_HEADER = ["Category", "Code", "Definition"]
SEGMENT_HEADER = ["n", "Hash", "Included as", "Excluded as", "Linked", "Note", "Starts"]
DOC_TITLES = {"handbook": "Participant Handbook", "rules": "Official Rules"}
COVERAGE_INTRO = """# Coverage of the two documents

<!-- Generated by scripts/checks/check_requirements.py from coverage.yaml. Do not edit by hand. -->

Every sentence, list item and heading of the Official Rules and the Participant Handbook, accounted for in the manual review of November 13, 2026 (decision log D-056 to D-063, D-075). The hash and first words (Starts) identify each segment as it was read then. The checker no longer re-reads the PDFs' text: it checks their SHA-256 fingerprints, and if either document changes, the review must be redone for that document.

Each segment is either **included**, with the requirement IDs it supports, or **excluded** after manual review, with one category from the table below and, optionally, linked requirements.

Only the first words of each segment are stored: the documents are the organizers' copyright (D-002)."""


def format_coverage(cov):
    """Return the text of COVERAGE.md, from coverage.yaml: the exclusion categories, then one table per PDF with every segment (sentence, list item or heading)."""
    ex = cov["exclusions"]
    lines = [COVERAGE_INTRO, "", f"Version: {cov['version']} · Splitter: {cov['splitter']}", "",
             "## Exclusions", "", f"Rule: {ex['rule']}", "",
             f"Reviewed by: {ex['reviewed_by']} · Reviewed on: {ex['reviewed_on']}", "",
             "| " + " | ".join(CATEGORY_HEADER) + " |", "|" + "---|" * len(CATEGORY_HEADER)]
    for c in ex["categories"]:
        lines.append(f"| {_cell(c['group'])} | {c['code']} | {_cell(c['definition'])} |")
    for key, title in DOC_TITLES.items():
        lines += ["", f"## {title} ({key})", "", "| " + " | ".join(SEGMENT_HEADER) + " |",
                  "|" + "---|" * len(SEGMENT_HEADER)]
        for e in cov["segments"].get(key) or []:
            lines.append("| " + " | ".join([
                str(e["n"]), e["hash"], ", ".join(e.get("ids") or []), e.get("excluded", ""),
                ", ".join(e.get("see") or []), _cell(e.get("note", "")), _cell(e.get("starts", ""))]) + " |")
    return "\n".join(lines) + "\n"


def section_of(rid):
    """Return the (key, title) of the section a requirement ID belongs to, such as ("GATE", "Eligibility gates (pass/fail)") for GATE-3, or None."""
    for key, title, pattern in SECTIONS:
        if re.fullmatch(pattern, rid or ""):
            return key, title
    return None


def categories(data):
    """Return the categories a PDF sentence can be excluded under, in order (first listed wins), from coverage.yaml."""
    return (data["coverage"].get("exclusions") or {}).get("categories") or []


def codes(data):
    """Return the exclusion category codes, in order."""
    return [c["code"] for c in categories(data)]


# --- Check the structure of the source files ---
# Check 1 in the module docstring: the files agree with each other and follow their own rules.

def check_structure(data):
    """Find every structure problem across the source files (check 1 above).

    Args:
        data: The parsed source files from load().

    Returns:
        One readable message per problem.
    """
    # challenge_requirements.yaml: unique IDs, required fields, a kind and a basis that agree.
    errors = []
    req = data["requirements"]
    reqs = req.get("requirements") or []
    rules = {k["code"]: k["kind"] for k in req.get("kind_rules") or []}
    if not rules or set(rules.values()) - KINDS:
        errors.append("challenge_requirements.yaml: kind_rules must define codes for the allowed kinds")
    ids, idset = [r.get("id") for r in reqs], set()
    for rid in ids:
        if rid in idset:
            errors.append(f"challenge_requirements.yaml: duplicate id {rid}")
        idset.add(rid)
    for r in reqs:
        rid = r.get("id", "?")
        for field in ("source", "quote", "kind", "basis"):
            if not r.get(field):
                errors.append(f"challenge_requirements.yaml {rid}: missing {field}")
        extra = set(r) - {"id", "source", "quote", "kind", "basis"}
        if extra:
            errors.append(f"challenge_requirements.yaml {rid}: fields {sorted(extra)} belong in status.yaml")
        if r.get("kind") not in KINDS:
            errors.append(f"challenge_requirements.yaml {rid}: kind {r.get('kind')!r} not in {sorted(KINDS)}")
        code = str(r.get("basis", "")).split(":", 1)[0]
        if rules.get(code) != r.get("kind"):
            errors.append(f"challenge_requirements.yaml {rid}: basis must start with a kind rule for {r.get('kind')!r} (got {code!r})")
        if section_of(rid) is None:
            errors.append(f"challenge_requirements.yaml {rid}: id does not belong to a known section")

    # status.yaml: milestones, the same IDs in the same order, valid statuses and evidence.
    status = data["status"].get("status") or []
    for m in data["status"].get("milestones") or []:
        try:
            datetime.date.fromisoformat(str(m.get("date")))
        except ValueError:
            errors.append(f"status.yaml milestones: date {m.get('date')!r} is not YYYY-MM-DD")
        if not m.get("what"):
            errors.append(f"status.yaml milestones {m.get('date')}: needs what")
    if [s.get("id") for s in status] != ids:
        missing = idset - {s.get("id") for s in status}
        extra = {s.get("id") for s in status} - idset
        errors.append("status.yaml must list the same IDs as challenge_requirements.yaml, in the same order"
                      + (f"; missing {sorted(missing)}" if missing else "")
                      + (f"; unknown {sorted(extra)}" if extra else ""))
    for s in status:
        sid = s.get("id", "?")
        if s.get("status") not in STATUSES:
            errors.append(f"status.yaml {sid}: status {s.get('status')!r} not in {STATUSES}")
        if not s.get("check") or not set(s["check"]) <= CHECKS:
            errors.append(f"status.yaml {sid}: check {s.get('check')} must be a non-empty subset of {sorted(CHECKS)}")
        if not s.get("as_of"):
            errors.append(f"status.yaml {sid}: missing as_of")
        errors += _recheck_errors(s, f"status.yaml {sid}")
        errors += _reviewer_errors(s, f"status.yaml {sid}")
        for path in s.get("evidence") or []:
            if not os.path.exists(os.path.join(ROOT, path)):
                errors.append(f"status.yaml {sid}: evidence path does not exist: {path}")
            elif _ignored_by_git(path):
                errors.append(f"status.yaml {sid}: evidence path is git-ignored, so it is missing from a clean checkout: {path}")

    # coverage.yaml: defined exclusion categories, numbered segments, every requirement traced.
    exclusions = data["coverage"].get("exclusions") or {}
    for field in ("rule", "reviewed_by", "reviewed_on"):
        if not exclusions.get(field):
            errors.append(f"coverage.yaml: {field.replace('_', ' ')} is required")
    cats = categories(data)
    if not cats or any(not (c.get("group") and c.get("code") and c.get("definition")) for c in cats):
        errors.append("coverage.yaml: every exclusion category needs a category, code and definition")
    for c in cats:
        if len(re.findall(r"[.!?](?=\s|$)", str(c.get("definition", "")))) != 1:
            errors.append(f"coverage.yaml: the definition of `{c.get('code')}` must be exactly one sentence")
    allowed = set(codes(data))
    traced = set()
    for doc, entries in (data["coverage"].get("segments") or {}).items():
        numbering_ok = True
        for i, e in enumerate(entries or []):
            where = f"coverage.yaml {doc} n={e.get('n')}"
            if numbering_ok and e.get("n") != i:
                errors.append(f"{where}: segments must be numbered 0, 1, 2... in order (expected {i}; later numbers not checked)")
                numbering_ok = False
            has_ids, has_ex = bool(e.get("ids")), bool(e.get("excluded"))
            if has_ids == has_ex:
                errors.append(f"{where}: needs exactly one of ids or excluded")
            if has_ex and e["excluded"] not in allowed:
                errors.append(f"{where}: category {e['excluded']!r} is not defined under `exclusions`")
            if has_ids and e.get("note"):
                errors.append(f"{where}: notes are for exclusions only")
            for rid in (e.get("ids") or []) + (e.get("see") or []):
                if rid not in idset:
                    errors.append(f"{where}: unknown requirement {rid}")
            traced |= set(e.get("ids") or [])
    for rid in ids:
        if rid not in traced:
            errors.append(f"{rid}: no sentence in coverage.yaml maps to it, so it may not come from the documents")
    errors += check_guidance_structure(data, idset)
    errors += check_test_links(data, idset)
    return errors


# --- Helper checks: git-ignored paths, test names, reviewers, reminders, template guidance ---
# Smaller checks that check_structure() runs, each for one field or one rule (with its decision).

def _ignored_by_git(rel):
    """Return True if git ignores this path, so it would not exist in a clean checkout (False if git is not installed)."""
    git = shutil.which("git")
    if not git:
        return False
    out = subprocess.run([git, "check-ignore", "-q", rel], cwd=ROOT, capture_output=True)
    return out.returncode == 0


def check_test_links(data, idset):
    """Check that items marked `ci` and the tests named after them match one to one (D-074).

    Every requirement or template item marked `ci` has a test named after its ID
    (GATE-5 -> def test_GATE_5_...), and every such test names an item marked `ci`.
    The tests are found by searching the text of every tests/test_*.py file.

    Returns:
        One readable message per mismatch.
    """
    errors = []
    tests_dir = os.path.join(ROOT, "tests")
    text = ""
    if os.path.isdir(tests_dir):
        for name in sorted(os.listdir(tests_dir)):
            if name.startswith("test_") and name.endswith(".py"):
                with open(os.path.join(tests_dir, name), encoding="utf-8") as f:
                    text += f.read()
    items = [(s["id"], s.get("check") or [], "status.yaml") for s in data["status"].get("status") or []]
    items += [(e["id"], e.get("check") or [], "template_guidance.yaml") for e in data["guidance"].get("guidance") or []]
    for item_id, check, where in items:
        has_test = re.search(rf"\bdef test_{re.escape(item_id.replace('-', '_'))}_", text) is not None
        if "ci" in check and not has_test:
            errors.append(f"{where} {item_id}: marked `ci` but no test is named after it (def test_{item_id.replace('-', '_')}_...)")
        if has_test and "ci" not in check:
            errors.append(f"{where} {item_id}: a test is named after it, but its check does not include `ci`")
    return errors


def _reviewer_errors(entry, where):
    """Check an entry's reviewer field: which AI agent judges it (D-090).

    A reviewer is allowed only on items checked by an agent, and must have a definition in
    .claude/agents/ and an entry in config/agent_schedule.yaml (D-091).

    Returns:
        A list with at most one message; empty when there is no problem or no reviewer.
    """
    r = entry.get("reviewer")
    if not r:
        return []
    if "agent" not in (entry.get("check") or []):
        return [f"{where}: reviewer is only for items checked by an agent (check includes agent)"]
    if not os.path.exists(os.path.join(ROOT, ".claude", "agents", f"{r}.md")):
        return [f"{where}: reviewer {r!r} has no definition in .claude/agents/"]
    if r not in _scheduled_agents():
        return [f"{where}: reviewer {r!r} has no entry in config/agent_schedule.yaml"]
    return []


def _scheduled_agents():
    """Return the agent names in config/agent_schedule.yaml (D-091), or an empty set if the file is missing."""
    path = os.path.join(ROOT, "config", "agent_schedule.yaml")
    if not os.path.exists(path):
        return set()
    with open(path, encoding="utf-8") as f:
        return set(((yaml.safe_load(f) or {}).get("agents") or {}).keys())


def _recheck_errors(entry, where):
    """Check an entry's recheck_days and remind fields.

    recheck_days (D-080): a whole number of days, only on items a person checks.
    remind (D-081): a non-empty sentence printed by every test run.

    Returns:
        A list with at most one message.
    """
    if "remind" in entry and not (isinstance(entry["remind"], str) and entry["remind"].strip()):
        return [f"{where}: remind must be a non-empty sentence"]
    if "recheck_days" not in entry:
        return []
    r = entry["recheck_days"]
    if not isinstance(r, int) or isinstance(r, bool) or r < 1:
        return [f"{where}: recheck_days must be a whole number of days, at least 1"]
    if "human" not in (entry.get("check") or []):
        return [f"{where}: recheck_days is only for items a person checks (check includes human)"]
    return []


def check_guidance_structure(data, idset):
    """Check template_guidance.yaml, the record of what the organizers' starter template adds beyond the two PDFs.

    Each guidance (TG-n) and discrepancy (TD-n) entry needs a unique ID, a source file that
    exists and a quote, links to known requirements, a valid status and check, and (for
    guidance) evidence paths that exist in a clean checkout.

    Args:
        data: The parsed source files from load().
        idset: The requirement IDs from challenge_requirements.yaml.

    Returns:
        One readable message per problem.
    """
    errors = []
    g = data["guidance"]
    seen = set()
    for kind, prefix, link in (("guidance", "TG", "relates_to"), ("discrepancies", "TD", "conflicts_with")):
        for e in g.get(kind) or []:
            gid = e.get("id", "?")
            where = f"template_guidance.yaml {gid}"
            if not re.fullmatch(prefix + r"-\d+", str(gid)) or gid in seen:
                errors.append(f"{where}: id must be a unique {prefix}-n")
            seen.add(gid)
            if not e.get("quote") or not e.get("source"):
                errors.append(f"{where}: needs a source and a quote")
            elif not os.path.exists(os.path.join(ROOT, e["source"])):
                errors.append(f"{where}: source file does not exist: {e['source']}")
            if not e.get(link):
                errors.append(f"{where}: needs {link}")
            for rid in e.get(link) or []:
                if rid not in idset:
                    errors.append(f"{where}: unknown requirement {rid}")
            if e.get("status") not in STATUSES:
                errors.append(f"{where}: status {e.get('status')!r} not in {STATUSES}")
            if not e.get("check") or not set(e["check"]) <= CHECKS:
                errors.append(f"{where}: check must be a non-empty subset of {sorted(CHECKS)}")
            errors += _recheck_errors(e, where)
            errors += _reviewer_errors(e, where)
            if kind == "guidance":
                for path in e.get("evidence") or []:
                    if not os.path.exists(os.path.join(ROOT, path)):
                        errors.append(f"{where}: evidence path does not exist: {path}")
                    elif _ignored_by_git(path):
                        errors.append(f"{where}: evidence path is git-ignored, so it is missing from a clean checkout: {path}")
    return errors


# --- Check against outside sources: the template's git history and the challenge PDFs ---
# Check 2 in the module docstring, plus the template quotes: the words we quote must still match
# what the organizers wrote.

def check_guidance_quotes(data):
    """Check that each template-guidance quote appears, word for word, in its template file as first committed.

    Spacing differences are ignored. Files whose commit git cannot show are skipped and noted.

    Returns:
        (errors, notes): readable messages; only errors fail the check.
    """
    g = data["guidance"]
    commit = str(g.get("template_commit", ""))
    errors, notes, cache = [], [], {}
    git = shutil.which("git")
    for e in (g.get("guidance") or []) + (g.get("discrepancies") or []):
        src = e.get("source", "")
        at = str(e.get("template_commit") or commit)
        key = f"{at}:{src}"
        if key not in cache:
            text = None
            if git and at:
                out = subprocess.run([git, "show", key], cwd=ROOT, capture_output=True, text=True)
                text = out.stdout if out.returncode == 0 else None
            cache[key] = text
        text = cache[key]
        if text is None:
            continue
        if re.sub(r"\s+", " ", e["quote"]).strip() not in re.sub(r"\s+", " ", text):
            errors.append(f"template_guidance.yaml {e['id']}: quote not found in {src} at commit {at}")
    missing = sorted(k for k, v in cache.items() if v is None)
    if missing:
        notes.append(f"template quotes not checked for {len(missing)} file(s): git history for commit {commit} not available")
    return errors, notes


def check_documents(data):
    """Check that the organizers' PDFs still match their pinned SHA-256 fingerprints, so a changed rule is noticed.

    A missing PDF is an error on a team member's computer, where its folder exists, so the check is never
    skipped there by accident. It is only a note in CI (where the CI environment variable is set) and in a
    fresh copy of the repository, which has no source/ folder because the organizers' PDFs are never committed.

    Returns:
        (errors, notes): readable messages; only errors fail the check.
    """
    errors, notes = [], []
    for doc in data["requirements"].get("documents") or []:
        path = os.path.join(ROOT, doc["local_copy"])
        if not os.path.exists(path):
            if os.environ.get("CI"):
                notes.append(f"{doc['key']}: no local copy in CI (expected); fingerprint check skipped")
            elif not os.path.isdir(os.path.dirname(path)):
                notes.append(f"{doc['key']}: no local copy (the organizers' PDFs are not part of the repository); "
                             "fingerprint check skipped")
            else:
                errors.append(f"{doc['key']}: PDF not found at {doc['local_copy']}. Put the organizers' PDF there "
                              "(the folder is git-ignored) so its fingerprint can be checked.")
            continue
        with open(path, "rb") as f:
            digest = hashlib.sha256(f.read()).hexdigest()
        if digest != doc["sha256"]:
            errors.append(f"{doc['key']}: PDF fingerprint {digest[:12]} differs from challenge_requirements.yaml "
                          f"({doc['sha256'][:12]}). The organizers may have changed the document (Rules §22, "
                          "LEGAL-11): re-review its requirements and coverage by hand, then update the fingerprint.")
    return errors, notes


# --- Build the CHALLENGE_REQUIREMENTS.md and TEMPLATE_GUIDANCE.md views ---
# The two main reading pages: every requirement with our status, and the template's extra guidance.

def esc(text):
    """Return text made safe for one Markdown table cell (same as _cell)."""
    return str(text).replace("|", "\\|").replace("\n", " ")


def render(data):
    """Return the text of CHALLENGE_REQUIREMENTS.md: every requirement with our status, plus coverage and kind rules.

    The page has a status count per kind, the coverage of each PDF, the exclusion categories,
    the rules that decide each requirement's kind, and then one table per section of requirements.
    """
    # Title and introduction.
    req = data["requirements"]
    reqs = req.get("requirements") or []
    status = {s["id"]: s for s in data["status"].get("status") or []}
    cov = data["coverage"]
    ledger = cov.get("segments") or {}
    docs = list(ledger)
    lines = [
        "# Challenge requirements",
        "",
        "<!-- Generated by scripts/checks/check_requirements.py. Do not edit by hand. -->",
        "",
        f"Requirements version {req.get('version')} · coverage version {cov.get('version')} · "
        f"status updated {data['status'].get('updated')} · decision log D-055 to D-058.",
        "",
        "Every requirement in the Official Rules and the Participant Handbook. The Official Rules prevail over "
        "the Handbook; both prevail over this page. **Quote, Source and Kind** come from the documents "
        "(`challenge_requirements.yaml`). **Status, Check and Notes are our own tracking** (`status.yaml`, also shown in `STATUS.md`); Check says how each requirement is verified: by CI, a review agent or a person.",
        "",
        "What the organizers' starter template adds beyond these documents is tracked separately, and is not "
        "requirements: see `TEMPLATE_GUIDANCE.md`.",
        "",
    ]
    for doc in req.get("documents") or []:
        lines.append(f"- [{doc['title']}]({doc['url']}) (printed {doc['printed']})")

    # Status at a glance: a count per status and kind.
    lines += ["", "## Status at a glance (our tracking)", "",
              "| Status | Gates | Required | Scored | Guidance | Process | Total |", "|---|---|---|---|---|---|---|"]
    kinds = {r["id"]: r["kind"] for r in reqs}
    for st in STATUSES:
        rows = [rid for rid in kinds if status[rid]["status"] == st]
        if rows:
            c = lambda k: sum(1 for rid in rows if kinds[rid] == k)
            lines.append(f"| {STATUS_LABEL[st]} | {c('gate')} | {c('required')} | {c('scored')} | {c('guidance')} | {c('process')} | {len(rows)} |")
    lines.append(f"| **All** | | | | | | **{len(reqs)}** |")
    open_gates = [r["id"] for r in reqs if r["kind"] == "gate" and status[r["id"]]["status"] != "met"]
    if open_gates:
        lines += ["", "**Open eligibility gates:** " + ", ".join(open_gates) + "."]

    # Coverage of the documents, the exclusion categories and the kind rules.
    lines += ["", "## Coverage of the documents", "",
              "Every sentence, list item and heading of both documents is accounted for in `coverage.yaml` (shown in `COVERAGE.md`): "
              "included and mapped to the requirements it supports, or excluded after manual review. The checker "
              "fails if a segment is neither included nor excluded with a defined category, if a requirement traces "
              "to no segment, or if either PDF's fingerprint changes.", "",
              "| Document | Sentences | Included | Excluded |", "|---|---|---|---|"]
    for key in docs:
        entries = ledger[key] or []
        mapped = sum(1 for e in entries if e.get("ids"))
        lines.append(f"| {key} | {len(entries)} | {mapped} | {len(entries) - mapped} |")

    exclusions = cov.get("exclusions") or {}
    lines += ["", "### Exclusions (manually reviewed)", "",
              f"{exclusions.get('rule', '')} Reviewed by {exclusions.get('reviewed_by', '?')} "
              f"(reviewed on: {exclusions.get('reviewed_on', '?')}).", "",
              "| Category | Code | Definition |", "|---|---|---|"]
    for c in categories(data):
        lines.append(f"| {c['group']} | {c['code']} | {esc(c['definition'])} |")

    lines += ["", "### How each requirement's kind is decided", "",
              "Applied to all the sentences mapped to a requirement; the first rule that fits wins. Each "
              "requirement's `basis` in `challenge_requirements.yaml` names the rule and the words that decided it.", "",
              "| Rule | Kind | Definition | Requirements |", "|---|---|---|---|"]
    for k in req.get("kind_rules") or []:
        n = sum(1 for r in reqs if str(r.get("basis", "")).startswith(k["code"] + ":"))
        lines.append(f"| {k['code']} | {k['kind']} | {esc(k['rule'])} | {n} |")

    # One table per section of requirements.
    for key, title, _ in SECTIONS:
        rows = [r for r in reqs if section_of(r["id"])[0] == key]
        if not rows:
            continue
        lines += ["", f"## {title}", "",
                  "| ID | Quote | Source | Kind | Status (ours) | Check (ours) | Notes (ours) |", "|---|---|---|---|---|---|---|"]
        for r in rows:
            s = status[r["id"]]
            lines.append(f"| {r['id']} | {esc(r['quote'])} | {esc(r['source'])} | {r['kind']} | "
                         f"{STATUS_LABEL.get(s['status'], s['status'])} | {', '.join(s.get('check') or [])} | "
                         f"{esc(s.get('notes') or '')} |")
    return "\n".join(lines) + "\n"


GUIDANCE_INTRO = """# Template guidance

<!-- Generated by scripts/checks/check_requirements.py from template_guidance.yaml. Do not edit by hand. -->

**These are not challenge requirements.** The requirements come only from the Official Rules and the Participant Handbook (`CHALLENGE_REQUIREMENTS.md`). These items come from the organizers' starter template, which the Handbook strongly recommends (TECH-1): its document templates, setup guide and examples. We track them because they show how the organizers expect the requirements to be met (decision log D-064).

Each quote is verbatim from the template file as first committed to this repository. Status, Check and Notes are our own tracking; Check says how each item is verified: by CI, a review agent or a person. To change one, edit `template_guidance.yaml` and run `python3 scripts/checks/check_requirements.py`."""


def format_guidance(g):
    """Return the text of TEMPLATE_GUIDANCE.md, from template_guidance.yaml: a status count, one table per template file, then the discrepancies."""
    items = g.get("guidance") or []
    lines = [GUIDANCE_INTRO, "", f"Version {g.get('version')} · updated {g.get('updated')} · template commit `{g.get('template_commit')}`",
             "", "## Status at a glance", "", "| Status | Items |", "|---|---|"]
    for st in STATUSES:
        n = sum(1 for e in items if e.get("status") == st)
        if n:
            lines.append(f"| {STATUS_LABEL[st]} | {n} |")
    lines.append(f"| **All** | **{len(items)}** |")
    sources = []
    for e in items:
        if e["source"] not in sources:
            sources.append(e["source"])
    for src in sources:
        lines += ["", f"## `{src}`", "", "| ID | Guidance (quote) | Relates to | Status | Check | Notes |", "|---|---|---|---|---|---|"]
        for e in items:
            if e["source"] == src:
                lines.append(f"| {e['id']} | {_cell(e['quote'])} | {', '.join(e.get('relates_to') or [])} | "
                             f"{STATUS_LABEL.get(e.get('status'), e.get('status'))} | {', '.join(e.get('check') or [])} | "
                             f"{_cell(e.get('notes') or '')} |")
    disc = g.get("discrepancies") or []
    if disc:
        lines += ["", "## Where a template file disagrees with the two documents", "",
                  "The Official Rules and the Handbook always win (PRIN-6).", "",
                  "| ID | File | Template says | Conflicts with | Status | Check | Notes |", "|---|---|---|---|---|---|---|"]
        for e in disc:
            lines.append(f"| {e['id']} | `{e['source']}` | {_cell(e['quote'])} | {', '.join(e.get('conflicts_with') or [])} | "
                         f"{STATUS_LABEL.get(e.get('status'), e.get('status'))} | {', '.join(e.get('check') or [])} | "
                         f"{_cell(e.get('notes') or '')} |")
    return "\n".join(lines) + "\n"


# --- Command line ---
# Runs checks 1 to 3 in order, then writes the views or (in CI) only reports whether they are stale.

def main():
    """Run every check, then write the Markdown views (or with --check, fail if any is stale).

    Returns:
        The exit code: 0 when everything passes, 1 otherwise.
    """
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--check", action="store_true", help="do not write; fail if CHALLENGE_REQUIREMENTS.md is stale")
    args = parser.parse_args()

    # Check the structure, the PDF fingerprints and the template quotes.
    data = load()
    errors = check_structure(data)
    doc_errors, notes = check_documents(data)
    errors += doc_errors
    guidance_errors, guidance_notes = check_guidance_quotes(data)
    errors += guidance_errors
    notes += guidance_notes

    def views(d):
        """Return all four Markdown views for the parsed source files d, as {view key: text}."""
        return {"requirements": render(d), "status": format_status(d["status"]),
                "coverage": format_coverage(d["coverage"]), "guidance": format_guidance(d["guidance"])}

    # Render twice to confirm the views are deterministic, then compare with the files on disk.
    generated = views(data)
    if views(load()) != generated:
        errors.append("rendering is not deterministic: two renders of the same files differ")
    for key, text in generated.items():
        path = VIEWS[key]
        rel = os.path.relpath(path, ROOT)
        current = open(path, encoding="utf-8").read() if os.path.exists(path) else None
        if current == text:
            continue
        if args.check:
            errors.append(f"{rel} is out of date: run scripts/checks/check_requirements.py")
        else:
            with open(path, "w", encoding="utf-8") as f:
                f.write(text)
            notes.append(f"wrote {rel}")

    for note in notes:
        print(f"note: {note}")
    for error in errors:
        print(f"error: {error}", file=sys.stderr)
    n = len(data["requirements"].get("requirements") or [])
    segs = sum(len(v or []) for v in (data["coverage"].get("segments") or {}).values())
    print(f"{n} requirements, {segs} document segments accounted for: {'OK' if not errors else f'{len(errors)} problem(s)'}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
