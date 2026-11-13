#!/usr/bin/env python3
"""Check the challenge requirements and build their readable view.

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

    python3 scripts/check_requirements.py            # check, then rewrite the Markdown views
    python3 scripts/check_requirements.py --check    # check only; fail if a Markdown view is stale (CI)
    python3 scripts/check_requirements.py --coverage-report outputs/requirements_coverage.md
                                                     # also write a full-text view (local only;
                                                     # outputs/ is git-ignored)

Checks:
  1. Structure: unique IDs; allowed kinds; each basis cites a kind rule of the same
     kind; the same IDs in challenge_requirements.yaml and status.yaml; evidence paths exist;
     every coverage entry is either included (ids) or excluded with a defined
     category; every requirement traced to at least one sentence.
  2. Against the local PDFs in docs/challenge-requirements/source/ (git-ignored;
     missing PDFs fail on your own computer and are skipped only in CI, where the
     CI environment variable is set): checksums match; every
     quote appears word for word; the documents' sentences match coverage.yaml one
     for one, so a missing, new or changed sentence fails; every sentence inside a
     quote is mapped to it; and each category's
     guard holds (for example, only Glossary sentences may be `definition`). Reads the PDFs
     with pypdfium2 (Apache-2.0/BSD-3-Clause; see requirements.txt and decision D-069).
  3. The Markdown views are exactly what the source files produce. Rendering is a
     pure function of the source files, so the same files always give the same views.

Guards (enforced for excluded sentences when the PDFs are present):
  definition  only Glossary sentences, and every Glossary sentence
  faq         only FAQ sentences, and every FAQ sentence
  heading     at most 10 words, or website navigation text
  legal       Official Rules only
  platform    mentions the Platform;  mentors: mentions mentors
  party       names the Sponsor or Administrator or gives their address
  organizer   mentions the organizers or what they do
Excluded heading, platform, mentors, party and organizer sentences that contain
an obligation word (must, shall, should, required, may not, encouraged,
recommended, only) need a note saying why they are not requirements.

Exit code 0 when everything passes, 1 otherwise. Standard library plus PyYAML and
pypdfium2 (pip install -r requirements.txt).
"""

import argparse
import difflib
import hashlib
import os
import re
import shutil
import subprocess
import sys

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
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

# Words that make an exclusion need a written `note` (see the docstring).
TRIGGERS = re.compile(r"\b(must|shall|should|required|may not|must not|encouraged|recommended|only)\b", re.I)
NOTE_NOT_NEEDED = ("definition", "faq", "legal")  # categories whose wording often contains these words

# What each code's guard enforces (listed in the docstring).
ORGANIZER_WORDS = ("Sponsor", "Administrator", "judg", "Judg", "winner", "Winner", "prize", "Prize",
                   " win ", "demo", "presentation", "Period", "Request", "gallery", "report")


def guard(code, doc, index, text, sections):
    """Return an error message if the code's guard fails, else None."""
    gl, faq = sections.get("glossary", range(0)), sections.get("faq", range(0))
    if code == "definition":
        return None if doc == "handbook" and index in gl else "only Glossary sentences may be `definition`"
    if code == "faq":
        return None if doc == "handbook" and index in faq else "only FAQ sentences may be `faq`"
    if code == "heading":
        return None if (len(text.split()) <= 10 or "About Schedule FAQ" in text) else "`heading` must be at most 10 words, or navigation text"
    if code == "legal":
        return None if doc == "rules" else "`legal` applies to the Official Rules only"
    if code == "platform":
        return None if "Platform" in text else "`platform` must mention the Platform"
    if code == "mentors":
        return None if "mentor" in text else "`mentors` must mention mentors"
    if code == "party":
        return None if any(w in text for w in ("Arnold Ventures", "The Turnout", "Box 7316")) else "`party` must name the Sponsor or Administrator"
    if code == "organizer":
        padded = f" {text} "
        return None if any(w in padded for w in ORGANIZER_WORDS) else "`organizer` must mention the organizers or what they do"
    return None


# --------------------------------------------------------------- loading

def load():
    data = {}
    for key, path in FILES.items():
        with open(path, encoding="utf-8") as f:
            data[key] = yaml.safe_load(f)
    return data


# ------------------------------------------------------ Markdown views
# STATUS.md and COVERAGE.md are generated from status.yaml and coverage.yaml.

def _cell(text):
    return str(text).replace("|", "\\|").replace("\n", " ")


STATUS_HEADER = ["ID", "Status", "Check", "Evidence", "As of", "Notes"]
STATUS_INTRO = """# Requirement status

<!-- Generated by scripts/check_requirements.py from status.yaml. Do not edit by hand. -->

Our own tracking of where each requirement stands. Nothing here is a challenge requirement; the requirements themselves are in `challenge_requirements.yaml` (decision log D-056, D-063). To change a status, edit `status.yaml` and run `python3 scripts/check_requirements.py`.

- **Status:** met, partial, not_met, not_started, to_confirm (a person must confirm a fact the repository cannot show), not_applicable or retired.
- **Check:** how it is verified: ci, agent or human.
- **Evidence:** files that show it, each in backticks; every path must exist.
- **As of:** the date the status was last checked."""


def format_status(st):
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

<!-- Generated by scripts/check_requirements.py from coverage.yaml. Do not edit by hand. -->

Every sentence, list item and heading of the Official Rules and the Participant Handbook, accounted for (decision log D-056 to D-063). `scripts/check_requirements.py` splits each local PDF into segments the same way every time and compares them with `coverage.yaml` (shown below), in order, by hash. A new, changed or missing sentence fails the check.

Each segment is either **included**, with the requirement IDs it supports, or **excluded** after manual review, with one category from the table below and, optionally, linked requirements. Excluded heading, platform, mentors, party and organizer segments that contain an obligation word (must, shall, should, required, may not, encouraged, recommended, only) need a note saying why they are not requirements.

Only the first words of each segment are stored (Starts): the documents are the organizers' copyright (D-002). For a full-text view, run `python3 scripts/check_requirements.py --coverage-report outputs/requirements_coverage.md` (local only; `outputs/` is git-ignored).

Under splitter v1, Handbook segment 77 also held a note our team added to the PDF ("Can we use ... augmented ... computation?"). PDFium does not read annotations, so since splitter v2 (D-069) that segment holds only the Handbook's dataset list."""


def format_coverage(cov):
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
    """The (key, title) of the section an ID belongs to, or None."""
    for key, title, pattern in SECTIONS:
        if re.fullmatch(pattern, rid or ""):
            return key, title
    return None


def categories(data):
    """Exclusion categories, in order (first listed wins)."""
    return (data["coverage"].get("exclusions") or {}).get("categories") or []


def codes(data):
    return [c["code"] for c in categories(data)]


# ------------------------------------------------------ text segmentation
# Must stay identical to the splitter that built coverage.yaml ("splitter: v2":
# pdf_text below, then normalize and segments).
# Changing it changes every hash: bump the version and rebuild the ledger.

# The challenge website's menu, printed on each page; page furniture like the headers and footers.
SITE_MENU = re.compile(r"About\s+Schedule\s+FAQ\s+Register\s+Handbook\s+Official\s+Rules")


def pdf_text(path):
    """All the text of a PDF, page by page, read with PDFium (pypdfium2).
    Raises ImportError when pypdfium2 is not installed."""
    import pypdfium2
    pdf = pypdfium2.PdfDocument(path)
    try:
        pages = []
        for i in range(len(pdf)):
            page = pdf[i]
            textpage = page.get_textpage()
            pages.append(textpage.get_text_range())
            textpage.close()
            page.close()
        return "\f".join(pages)
    finally:
        pdf.close()


def normalize(text):
    """PDF text to a comparable form: no print headers or footers or website menu,
    straight quotes, single spaces, line-break hyphens joined."""
    text = text.replace("\f", "\n").replace("\ufffe", "-")  # PDFium marks a hyphen at a line break as U+FFFE
    text = SITE_MENU.sub(" ", text)
    text = re.sub(r"^\d+/\d+/\d+, .*$", " ", text, flags=re.M)
    text = re.sub(r"^https://\S+\s+\d+/\d+\s*$", " ", text, flags=re.M)
    for a, b in (("\u2019", "'"), ("\u2018", "'"), ("\u201c", '"'), ("\u201d", '"'), ("\ufb00", "ff")):
        text = text.replace(a, b)
    text = re.sub(r"\s+", " ", text)
    return re.sub(r"(\w)- (\w)", r"\1-\2", text).strip()


def segments(text):
    """Split normalized text into sentences, list items and headings."""
    parts = re.split(r'(?<=[.;:?!])\s+(?=[A-Z0-9☐("])|\s*☐\s*', normalize(text))
    out = []
    for part in parts:
        part = part.strip()
        if part:
            out.append((hashlib.sha256(part.encode()).hexdigest()[:12], part))
    return out


def handbook_sections(segs):
    """Index ranges of the Handbook's FAQ and Glossary, found from their titles."""
    starts = {name: next((i for i, (_, t) in enumerate(segs) if t.startswith(prefix)), None)
              for name, prefix in (("faq", "Frequently Asked Questions"), ("glossary", "Glossary"),
                                   ("checklist", "Submission Checklist"))}
    if None in starts.values():
        return {}
    return {"faq": range(starts["faq"], starts["glossary"]),
            "glossary": range(starts["glossary"], starts["checklist"])}


# -------------------------------------------------------- structure checks

def check_structure(data):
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

    status = data["status"].get("status") or []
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
        for path in s.get("evidence") or []:
            if not os.path.exists(os.path.join(ROOT, path)):
                errors.append(f"status.yaml {sid}: evidence path does not exist: {path}")
            elif _ignored_by_git(path):
                errors.append(f"status.yaml {sid}: evidence path is git-ignored, so it is missing from a clean checkout: {path}")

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
    return errors


# ------------------------------------------------- checks against the PDFs

def _ignored_by_git(rel):
    """True if git ignores this path, so it would not exist in a clean checkout."""
    git = shutil.which("git")
    if not git:
        return False
    out = subprocess.run([git, "check-ignore", "-q", rel], cwd=ROOT, capture_output=True)
    return out.returncode == 0


def check_guidance_structure(data, idset):
    """template_guidance.yaml: IDs, links to requirements, statuses, paths."""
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
            if kind == "guidance":
                for path in e.get("evidence") or []:
                    if not os.path.exists(os.path.join(ROOT, path)):
                        errors.append(f"{where}: evidence path does not exist: {path}")
                    elif _ignored_by_git(path):
                        errors.append(f"{where}: evidence path is git-ignored, so it is missing from a clean checkout: {path}")
    return errors


def check_guidance_quotes(data):
    """Each quote must appear in its template file as first committed. Returns (errors, notes)."""
    g = data["guidance"]
    commit = str(g.get("template_commit", ""))
    errors, notes, cache = [], [], {}
    git = shutil.which("git")
    for e in (g.get("guidance") or []) + (g.get("discrepancies") or []):
        src = e.get("source", "")
        if src not in cache:
            text = None
            if git and commit:
                out = subprocess.run([git, "show", f"{commit}:{src}"], cwd=ROOT, capture_output=True, text=True)
                text = out.stdout if out.returncode == 0 else None
            cache[src] = text
        text = cache[src]
        if text is None:
            continue
        if re.sub(r"\s+", " ", e["quote"]).strip() not in re.sub(r"\s+", " ", text):
            errors.append(f"template_guidance.yaml {e['id']}: quote not found in {src} at commit {commit}")
    missing = sorted(k for k, v in cache.items() if v is None)
    if missing:
        notes.append(f"template quotes not checked for {len(missing)} file(s): git history for commit {commit} not available")
    return errors, notes


def check_documents(data):
    """Returns (errors, notes, texts). Skips where the local PDFs are absent."""
    errors, notes, texts = [], [], {}
    try:
        import pypdfium2  # noqa: F401
        have_reader = True
    except ImportError:
        have_reader = False
    for doc in data["requirements"].get("documents") or []:
        path = os.path.join(ROOT, doc["local_copy"])
        if not os.path.exists(path):
            if os.environ.get("CI"):
                notes.append(f"{doc['key']}: no local copy in CI (expected); checks against the document skipped")
            else:
                errors.append(f"{doc['key']}: PDF not found at {doc['local_copy']}. Put the organizers' PDF there "
                              "(the folder is git-ignored); without it the quotes and coverage cannot be checked.")
            continue
        with open(path, "rb") as f:
            digest = hashlib.sha256(f.read()).hexdigest()
        if digest != doc["sha256"]:
            errors.append(f"{doc['key']}: local PDF checksum {digest} differs from challenge_requirements.yaml "
                          f"({doc['sha256']}). The organizers may have changed the document (Rules §22, "
                          "LEGAL-11): review the coverage differences, update the files, then the checksum.")
        if not have_reader:
            if os.environ.get("CI"):
                notes.append(f"{doc['key']}: pypdfium2 not installed in CI; checks against the document skipped")
            else:
                errors.append(f"{doc['key']}: pypdfium2 is not installed, so the PDF cannot be checked "
                              "(pip install -r requirements.txt)")
            continue
        texts[doc["key"]] = pdf_text(path)
    if not texts:
        return errors, notes, texts

    normalized = {k: normalize(t) for k, t in texts.items()}
    reqs = data["requirements"].get("requirements") or []
    if len(texts) == len(data["requirements"].get("documents") or []):  # quotes can come from either document
        for r in reqs:
            if not any(normalize(r["quote"]) in t for t in normalized.values()):
                errors.append(f"{r['id']}: quote not found word for word in the documents")

    ledger = data["coverage"].get("segments") or {}
    for key, text in texts.items():
        actual = segments(text)
        recorded = ledger.get(key) or []
        a_hashes, r_hashes = [h for h, _ in actual], [e.get("hash") for e in recorded]
        if a_hashes != r_hashes:
            matcher = difflib.SequenceMatcher(a=r_hashes, b=a_hashes, autojunk=False)
            for op, i1, i2, j1, j2 in matcher.get_opcodes():
                if op == "equal":
                    continue
                for e in recorded[i1:i2]:
                    errors.append(f"coverage {key}: sentence n={e['n']} ({e['starts']!r}...) is no longer in the document")
                for j in range(j1, j2):
                    errors.append(f"coverage {key}: unclassified sentence at position {j}: {actual[j][1][:160]!r}")
            continue
        sections = handbook_sections(actual) if key == "handbook" else {}
        if key == "handbook" and not sections:
            errors.append("coverage handbook: could not find the FAQ and Glossary sections")
        for (h, seg_text), e in zip(actual, recorded):
            code = e.get("excluded")
            if code:
                problem = guard(code, key, e["n"], seg_text, sections)
                if problem:
                    errors.append(f"coverage {key} n={e['n']}: {problem}")
                if not code.startswith(NOTE_NOT_NEEDED) and TRIGGERS.search(seg_text) and not e.get("note"):
                    errors.append(f"coverage {key} n={e['n']}: excluded sentence contains an obligation word; "
                                  "add a `note` saying why it is not a requirement, or include it")
            elif key == "handbook" and e["n"] in sections.get("glossary", range(0)):
                errors.append(f"coverage {key} n={e['n']}: Glossary sentences must be `definition`")
            if key == "handbook" and e["n"] in sections.get("faq", range(0)) and code != "faq":
                errors.append(f"coverage {key} n={e['n']}: FAQ sentences must be `faq`")
            for r in reqs:
                if len(seg_text) >= 20 and seg_text in normalize(r["quote"]) and r["id"] not in (e.get("ids") or []):
                    errors.append(f"coverage {key} n={e['n']}: sentence is part of {r['id']}'s quote but not mapped to it")
    return errors, notes, texts


# ------------------------------------------------------------- rendering

def esc(text):
    return str(text).replace("|", "\\|").replace("\n", " ")


def render(data):
    req = data["requirements"]
    reqs = req.get("requirements") or []
    status = {s["id"]: s for s in data["status"].get("status") or []}
    cov = data["coverage"]
    ledger = cov.get("segments") or {}
    docs = list(ledger)
    lines = [
        "# Challenge requirements",
        "",
        "<!-- Generated by scripts/check_requirements.py. Do not edit by hand. -->",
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

    # Coverage
    lines += ["", "## Coverage of the documents", "",
              "Every sentence, list item and heading of both documents is accounted for in `coverage.yaml` (shown in `COVERAGE.md`): "
              "included and mapped to the requirements it supports, or excluded after manual review. The checker "
              "fails if any sentence is unaccounted for, if a requirement traces to no sentence, or if a category's "
              "guard does not hold.", "",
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

<!-- Generated by scripts/check_requirements.py from template_guidance.yaml. Do not edit by hand. -->

**These are not challenge requirements.** The requirements come only from the Official Rules and the Participant Handbook (`CHALLENGE_REQUIREMENTS.md`). These items come from the organizers' starter template, which the Handbook strongly recommends (TECH-1): its document templates, setup guide and examples. We track them because they show how the organizers expect the requirements to be met (decision log D-064).

Each quote is verbatim from the template file as first committed to this repository. Status, Check and Notes are our own tracking; Check says how each item is verified: by CI, a review agent or a person. To change one, edit `template_guidance.yaml` and run `python3 scripts/check_requirements.py`."""


def format_guidance(g):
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


def coverage_report(data, texts):
    """Full-text view of the ledger, for local review only (contains document text)."""
    ledger = data["coverage"].get("segments") or {}
    lines = ["# Coverage report (local only; contains the documents' text; do not commit)", ""]
    for key, text in texts.items():
        lines += [f"## {key}", "", "| n | Classification | Text |", "|---|---|---|"]
        for (h, seg_text), e in zip(segments(text), ledger.get(key) or []):
            if e.get("ids"):
                target = ", ".join(e["ids"])
            else:
                target = e.get("excluded", "") + (f" (see {', '.join(e['see'])})" if e.get("see") else "")
                if e.get("note"):
                    target += f"; note: {e['note']}"
            lines.append(f"| {e['n']} | {esc(target)} | {esc(seg_text)} |")
        lines.append("")
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--check", action="store_true", help="do not write; fail if CHALLENGE_REQUIREMENTS.md is stale")
    parser.add_argument("--coverage-report", metavar="PATH", help="write a full-text coverage view (local only)")
    args = parser.parse_args()

    data = load()
    errors = check_structure(data)
    doc_errors, notes, texts = check_documents(data)
    errors += doc_errors
    guidance_errors, guidance_notes = check_guidance_quotes(data)
    errors += guidance_errors
    notes += guidance_notes

    def views(d):
        return {"requirements": render(d), "status": format_status(d["status"]),
                "coverage": format_coverage(d["coverage"]), "guidance": format_guidance(d["guidance"])}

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
            errors.append(f"{rel} is out of date: run scripts/check_requirements.py")
        else:
            with open(path, "w", encoding="utf-8") as f:
                f.write(text)
            notes.append(f"wrote {rel}")

    if args.coverage_report:
        if texts:
            path = os.path.join(ROOT, args.coverage_report)
            os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
            with open(path, "w", encoding="utf-8") as f:
                f.write(coverage_report(data, texts))
            notes.append(f"wrote {args.coverage_report}")
        else:
            notes.append("coverage report skipped: local PDFs or pypdfium2 not available")

    for note in notes:
        print(f"note: {note}")
    for error in errors:
        print(f"error: {error}", file=sys.stderr)
    n = len(data["requirements"].get("requirements") or [])
    segs = sum(len(v or []) for v in (data["coverage"].get("segments") or {}).values())
    print(f"{n} requirements, {segs} document sentences checked: {'OK' if not errors else f'{len(errors)} problem(s)'}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
