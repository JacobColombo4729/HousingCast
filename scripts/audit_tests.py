"""List, run and save the results of the Audit tab's test suite: every unit test and every repository check.

Background: the dashboard's Audit tab lets a reader rerun the project's own tests, grouped into the
categories in config/audit.yaml. This script is the only thing the tab runs. It lists the tests (with a
one-line name and the comment that explains each), runs a chosen scope and prints one line of JSON per
result as each finishes, so the page can show progress. It also saves the list of tests (never results) to
the dashboard's data folder, so the tab can show every test before anything runs, even without the local
server. With --record it also keeps the latest result of every test in a small results file, stamped with the
commit and date of each run; the Audit tab shows that file and offers it for download (D-172).

Usage:
    python scripts/audit_tests.py --list                          the catalog, as JSON
    python scripts/audit_tests.py --run all                       every test and check (rerunning the notebooks takes minutes)
    python scripts/audit_tests.py --run category:model            one category
    python scripts/audit_tests.py --run slow:notebooks            only a category's slow tests (rerunning the notebooks)
    python scripts/audit_tests.py --run test:test_fees.FeeTests.test_flat   one test; check:style runs one check
    python scripts/audit_tests.py --save                          save the list of tests to design/mockups/v5/data/audit.js
    python scripts/audit_tests.py --run all --record              also record the results in design/mockups/v5/data/audit_results.js

Each result line is {"type": "result", "id", "status" (passed or failed), "seconds", "reason"}. Every test passes or
fails here: a test that unittest skips (a challenge requirement not yet met, or data not downloaded) counts as failed,
with the reason it gives. scripts/test.sh still treats skips as skips, so the repository's own checks are unchanged.
The first line ({"type": "start"}) gives the ids about to run, the commit and the time; the last ({"type": "end"})
the totals.
Run it with the project's Python (.venv/bin/python after scripts/setup.sh), as scripts/test.sh does.
"""
import argparse
import ast
import datetime
import importlib.util
import io
import json
import os
import re
import subprocess
import sys
import time
import traceback
import unittest

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TESTS = os.path.join(ROOT, "tests")
CONFIG = os.path.join(ROOT, "config", "audit.yaml")
SAVED = os.path.join(ROOT, "design", "mockups", "v5", "data", "audit.js")
RESULTS = os.path.join(ROOT, "design", "mockups", "v5", "data", "audit_results.js")
# A scope from the page: everything, one category, a category's slow tests, one test or one check.
SCOPE = re.compile(r"^(all|category:[a-z-]+|slow:[a-z-]+|test:[A-Za-z0-9_.]+|check:[a-z-]+)$")
# Internal references (decision numbers, review and queue items) the dashboard never shows (no D-numbers on the site).
REFS = r"(?:D-\d+|[Rr]eviews? [A-Z]\d+\w*|queue [A-Z]\d+\w*|G\d+\b)"
MAX_REASON = 4000
REQUIREMENTS = os.path.join(ROOT, "docs", "challenge-requirements")
# A requirement's test: test_SCOPE_1_results_add_up_to_the_state is requirement SCOPE-1, "Results add up to the state".
REQ_TEST = re.compile(r"^test_([A-Z]+)_([A-Z]?\d+[a-z]?)_(.+)$")
REQ_ID = r"\b[A-Z]{2,6}-[A-Z]?\d+[a-z]?\b"
# The requirement tests' skip messages (tests/test_challenge_requirements.py), said in plain words.
SKIP = re.compile(r"^(" + REQ_ID + r") (pending|you check|before public|once public|at freeze|known gap)(?: \((\w+)\))?: (.*)$", re.S)
WHEN = {"pending": "Waiting on work still to do", "you check": "A person must check this",
        "before public": "Due before the repository goes public", "once public": "Due once the repository is public",
        "at freeze": "Due at the code freeze", "known gap": "A known gap"}
SO_FAR = {"partial": "partly done", "not_met": "not done yet", "met": "done"}
# Abbreviations and place names written as they should be when a method name becomes a readable name.
ACRONYMS = {w.lower(): w for w in ("ADU", "ADUs", "SFR", "AI", "FHFA", "SBOM", "CI", "PDF", "PDFs", "ZIP", "HB", "ACS",
                                   "CSV", "URL", "API", "README", "SOC", "HMDA", "FIPS", "LIC", "TG", "NAHB", "ICC",
                                   "YAML", "ID", "IDs", "Mesa", "Tempe", "Arizona", "Texas", "Phoenix", "Tucson",
                                   "Scottsdale", "Pima", "Maricopa", "Census", "Terner", "Zillow", "Freddie", "Mac",
                                   "CodeQL", "Dependabot", "Apache", "GitHub", "Python")}  # characters of a failure's traceback kept, so one failure cannot flood the page


def load_config(path=CONFIG):
    """Read the categories from config/audit.yaml.

    Args:
        path: The configuration file.

    Returns:
        The list of category dicts (id, name, intro, modules, and optional checks and slow).
    """
    with open(path, encoding="utf-8") as handle:
        return yaml.safe_load(handle)["categories"]


def plain(text):
    """Drop internal references from a description: parentheses that cite decisions or reviews, and a "Review M3:" lead.

    Args:
        text: A comment or docstring.

    Returns:
        The text without decision numbers, review codes or requirement codes in parentheses, spaces tidied.
    """
    text = re.sub(r"\s*\([^()]*" + REFS + r"[^()]*\)", "", text)
    text = re.sub(r"^" + REFS + r"(?:\s+and\s+[A-Z]\d+)?:\s*", "", text)
    text = re.sub(r"\s*\((?:" + REQ_ID + r"(?:,\s*|\s+and\s+)?)+\)", "", text)  # requirement codes in parentheses
    text = re.sub(r"\s+([.,;:])", r"\1", text)
    return " ".join(text.split())


def load_requirements(folder=REQUIREMENTS):
    """Read every challenge requirement and template-guidance item: its words and where they come from.

    Args:
        folder: docs/challenge-requirements/.

    Returns:
        A dict from requirement id (e.g. "SCOPE-1", "TG-38") to {"quote", "source"}, the source in plain words.
    """
    out = {}
    with open(os.path.join(folder, "challenge_requirements.yaml"), encoding="utf-8") as handle:
        for req in yaml.safe_load(handle)["requirements"]:
            source = re.sub(r"\brules\b", "Official Rules", req.get("source", ""))
            out[req["id"]] = {"quote": req.get("quote", ""), "source": re.sub(r"\bhandbook\b", "Handbook", source)}
    with open(os.path.join(folder, "template_guidance.yaml"), encoding="utf-8") as handle:
        for item in yaml.safe_load(handle)["guidance"]:
            out[item["id"]] = {"quote": item.get("quote", ""), "source": "The organizers' starter template, " + item.get("source", "")}
    return out


def explain_skip(reason):
    """Say a requirement test's skip message in plain words: when it is due and how far along, without codes.

    "LEGAL-3 at freeze (partial): compare ... (DEL-7)" becomes "Due at the code freeze (partly done): compare ...".

    Args:
        reason: The skip message.

    Returns:
        The message in plain words; other messages lose only their internal references.
    """
    match = SKIP.match(reason.strip())
    if match:
        so_far = SO_FAR.get(match.group(3) or "", "")
        reason = WHEN[match.group(2)] + (f" ({so_far})" if so_far else "") + ": " + match.group(4)
    return plain(reason)


def readable(method):
    """Turn a test method's name into a one-line name: test_trend_is_capped becomes "Trend is capped".

    Args:
        method: The method name, starting with "test".

    Returns:
        The name with the "test_" prefix dropped, underscores as spaces and the first letter capitalized.
    """
    words = re.sub(r"^test_?", "", method).replace("_", " ").strip() or method
    words = " ".join(ACRONYMS.get(w.lower(), w) for w in words.split())
    return words[0].upper() + words[1:]


def comment_above(lines, node):
    """Return the comment lines written just above a function (and its decorators), joined into one paragraph.

    Args:
        lines: The file's source lines.
        node: The ast function node.

    Returns:
        The comment's text without the "#" marks, or "" if the line above is not a comment.
    """
    first = min([node.lineno] + [d.lineno for d in node.decorator_list]) - 2  # index of the line above
    found = []
    while first >= 0 and lines[first].strip().startswith("#"):
        found.insert(0, lines[first].strip().lstrip("#").strip())
        first -= 1
    return " ".join(found)


def comment_inside(lines, node):
    """Return the comment lines at the very top of a function's body, joined into one paragraph.

    Args:
        lines: The file's source lines.
        node: The ast function node.

    Returns:
        The comment's text without the "#" marks, or "" if the body does not start with a comment.
    """
    found, index = [], node.body[0].lineno - 2  # the line just before the first statement
    while index >= node.lineno and lines[index].strip().startswith("#"):
        found.insert(0, lines[index].strip().lstrip("#").strip())
        index -= 1
    return " ".join(found)


def describe_module(module):
    """Read one test file's classes and methods with their descriptions, without importing it.

    Args:
        module: The test module's name, e.g. "test_fees".

    Returns:
        A dict with the module's summary (the first paragraph of its docstring) and, for each test method,
        its id, class, readable name, description (the comment above it, else its docstring, else the
        comment opening its body, else the class's docstring) and line number.
    """
    path = os.path.join(TESTS, module + ".py")
    with open(path, encoding="utf-8") as handle:
        source = handle.read()
    tree, lines = ast.parse(source), source.splitlines()
    doc = (ast.get_docstring(tree) or "").split("\n\n")[0].replace("\n", " ").strip()
    tests = []
    for node in tree.body:
        if not isinstance(node, ast.ClassDef):
            continue
        class_doc = (ast.get_docstring(node) or "").strip()
        for item in node.body:
            if isinstance(item, ast.FunctionDef) and item.name.startswith("test"):
                text = (comment_above(lines, item) or (ast.get_docstring(item) or "").strip()
                        or comment_inside(lines, item) or class_doc)
                req = REQ_TEST.match(item.name)
                tests.append({"id": f"{module}.{node.name}.{item.name}", "class": node.name,
                              "name": readable("test_" + req.group(3)) if req else readable(item.name),
                              "requirement": f"{req.group(1)}-{req.group(2)}" if req else "",
                              "description": plain(text), "file": f"tests/{module}.py", "line": item.lineno})
    return {"summary": doc, "tests": tests}


def load_key_formulas(path=CONFIG):
    """Read which tests check the logic that shapes results (shown under Key formulas).

    Args:
        path: The configuration file.

    Returns:
        A set of test ids.
    """
    with open(path, encoding="utf-8") as handle:
        return set(yaml.safe_load(handle).get("key_formulas", []))


def load_needs_data(path=CONFIG):
    """Read which tests use the full downloaded data (whole classes or single tests).

    Args:
        path: The configuration file.

    Returns:
        A set of ids, each "module.Class" or "module.Class.method".
    """
    with open(path, encoding="utf-8") as handle:
        return set(yaml.safe_load(handle).get("needs_data", []))


def needs_data(test_id, listed):
    """Return True if a test, or its class, is listed as using the full downloaded data."""
    return test_id in listed or test_id.rsplit(".", 1)[0] in listed


def load_titles(path=CONFIG):
    """Read the short heading shown above each test file's tests on the Audit tab.

    Args:
        path: The configuration file.

    Returns:
        A dict from test module to its heading.
    """
    with open(path, encoding="utf-8") as handle:
        return yaml.safe_load(handle).get("titles", {})


def load_foundation():
    """Import scripts/checks/foundation.py, which says what each model setting rests on."""
    path = os.path.join(ROOT, "scripts", "checks", "foundation.py")
    spec = importlib.util.spec_from_file_location("foundation", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def catalog(config=None):
    """List every category with its tests and checks, in the order of config/audit.yaml.

    Args:
        config: The categories (default: read config/audit.yaml).

    Returns:
        A list of categories, each with id, name, intro and items; an item is a test or a check with id,
        kind ("test" or "check"), name, description, where it lives and whether it is slow.
    """
    out, titles, reqs, data, key = [], load_titles(), load_requirements(), load_needs_data(), load_key_formulas()
    for cat in config or load_config():
        slow = set(cat.get("slow", []))
        items = []
        for module in cat["modules"]:
            info = describe_module(module)
            for test in info["tests"]:
                is_slow = f"{module}.{test['class']}" in slow or test["id"] in slow
                item = {"id": test["id"], "kind": "test", "name": test["name"],
                        "description": test["description"], "group": titles.get(module, module),
                        "where": f"{test['file']}:{test['line']}", "slow": is_slow,
                        "needs_data": needs_data(test["id"], data)}
                if cat.get("split"):  # shown under Key formulas or Simple checks
                    item["weight"] = "key" if test["id"] in key else "simple"
                if test["requirement"] in reqs:  # the requirement's own words, so no one needs to look up its code
                    req = reqs[test["requirement"]]
                    item.update(requirement=test["requirement"], quote=" ".join(req["quote"].split()), source=req["source"])
                items.append(item)
        for check in cat.get("checks", []):
            items.append({"id": "check:" + check["key"], "kind": "check", "name": check["name"],
                          "description": "Runs: python " + " ".join(check["command"]) + " (one of the checks scripts/test.sh runs).",
                          "group": "Repository checks", "where": "scripts/test.sh", "slow": False})
        entry = {"id": cat["id"], "name": cat["name"], "intro": cat["intro"], "items": items}
        if cat.get("settings"):  # the list of settings and what each rests on (scripts/checks/foundation.py)
            entry["settings"] = [{k: r[k] for k in ("setting", "value", "unit", "foundation", "basis")}
                                 for r in load_foundation().foundations()]
        out.append(entry)
    return out


def select(cats, scope):
    """Pick the items a scope covers.

    Args:
        cats: The catalog from catalog().
        scope: "all", "category:<id>", "slow:<id>", "test:<id>" or "check:<key>".

    Returns:
        The list of items to run, in catalog order.

    Raises:
        ValueError: If the scope is malformed or names nothing in the catalog.
    """
    if not SCOPE.match(scope or ""):
        raise ValueError(f"unknown scope: {scope!r}")
    kind, _, key = scope.partition(":")
    items = []
    for cat in cats:
        for item in cat["items"]:
            if (kind == "all"
                    or kind == "category" and cat["id"] == key
                    or kind == "slow" and cat["id"] == key and item["slow"]
                    or kind == "test" and item["kind"] == "test" and item["id"] == key
                    or kind == "check" and item["id"] == scope):
                items.append(item)
    if not items:
        raise ValueError(f"nothing to run for {scope!r}")
    return items


def emit(record, out):
    """Write one JSON line and flush it, so a reader sees each result as it finishes.

    Args:
        record: The dict to write.
        out: The stream to write to.
    """
    out.write(json.dumps(record) + "\n")
    out.flush()


class StreamResult(unittest.TestResult):
    """A unittest result that reports each test the moment it finishes."""

    def __init__(self, report, data=None):
        """Keep the function that receives each finished test.

        Args:
            report: Called with (test id, status, reason) for each test.
            data: Ids of tests (or classes) that use the full downloaded data (see load_needs_data()).
        """
        super().__init__()
        self.report = report
        self.data = data or set()
        self.sub_failures = {}  # test id -> tracebacks of its failed subtests, reported when the test ends

    def _id(self, test):
        """Return a test's id without unittest's module path prefix, e.g. test_fees.FeeTests.test_flat."""
        return test.id()

    def addSuccess(self, test):  # noqa: N802 (unittest's method name)
        """Report a pass."""
        self.report(self._id(test), "passed", "")

    def addSkip(self, test, reason):  # noqa: N802
        """Report a skip as a failure: on the Audit tab every test passes or fails. The reason is said in plain words."""
        if needs_data(self._id(test), self.data):
            self.report(self._id(test), "failed", "Needs the data download: run bash scripts/get_data.sh, then run this "
                        f"test again ({plain(str(reason))}).")
        else:
            self.report(self._id(test), "failed", explain_skip(str(reason)))

    def addFailure(self, test, err):  # noqa: N802
        """Report a failed assertion with its traceback."""
        self.report(self._id(test), "failed", "".join(traceback.format_exception(*err))[-MAX_REASON:])

    def addError(self, test, err):  # noqa: N802
        """Report an error (an exception other than a failed assertion) as a failure."""
        name = self._id(test) if hasattr(test, "id") else str(test)
        self.report(name, "failed", "".join(traceback.format_exception(*err))[-MAX_REASON:])

    def addSubTest(self, test, subtest, err):  # noqa: N802
        """Keep a failed subtest (such as one notebook among many) to report with its test."""
        if err is not None:
            text = "".join(traceback.format_exception(*err))
            self.sub_failures.setdefault(self._id(test), []).append(f"{subtest.id()}\n{text}")

    def stopTest(self, test):  # noqa: N802
        """Report a test whose subtests failed: unittest reports no pass for it, so this is its one result."""
        super().stopTest(test)
        failures = self.sub_failures.pop(self._id(test), None)
        if failures:
            self.report(self._id(test), "failed", "\n".join(failures)[-MAX_REASON:])

    def addExpectedFailure(self, test, err):  # noqa: N802
        """Report an expected failure as a pass, as unittest does."""
        self.report(self._id(test), "passed", "expected failure")

    def addUnexpectedSuccess(self, test):  # noqa: N802
        """Report an unexpected success as a failure, as unittest does."""
        self.report(self._id(test), "failed", "passed but was expected to fail")


def run_check(check, python):
    """Run one repository check as scripts/test.sh does and report its outcome.

    Args:
        check: The check's dict from config/audit.yaml (key, name, command).
        python: The Python interpreter to run it with.

    Returns:
        (status, reason): "passed" with "", or "failed" with the end of its output.
    """
    env = dict(os.environ, PYTHONPATH=os.path.join(ROOT, "src"))
    done = subprocess.run([python] + check["command"], cwd=ROOT, env=env, capture_output=True, text=True, timeout=600)
    if done.returncode == 0:
        return "passed", ""
    return "failed", ((done.stdout or "") + (done.stderr or "")).strip()[-MAX_REASON:] or f"exit code {done.returncode}"


def run(scope, out=sys.stdout, config=None):
    """Run a scope, writing a start line, one line per result and an end line.

    Args:
        scope: What to run (see select()).
        out: The stream for the JSON lines.
        config: The categories (default: read config/audit.yaml).

    Returns:
        A dict of results by id: {"status", "seconds", "reason"}.
    """
    config = config or load_config()
    items = select(catalog(config), scope)
    checks = {"check:" + c["key"]: c for cat in config for c in cat.get("checks", [])}
    stamp = {"commit": git_commit(), "started": datetime.datetime.now().isoformat(timespec="seconds")}
    emit({"type": "start", "scope": scope, "ids": [i["id"] for i in items], **stamp}, out)
    results, clock = {}, [time.monotonic()]

    def report(test_id, status, reason):
        """Record and print one result, timing it from the previous one."""
        now = time.monotonic()
        if test_id in results:  # a class-level error after its tests: keep the first outcome, add the error
            return
        results[test_id] = {"status": status, "seconds": round(now - clock[0], 3), "reason": reason, **stamp}
        clock[0] = now
        emit({"type": "result", "id": test_id, "status": status, "seconds": results[test_id]["seconds"], "reason": reason}, out)

    tests = [i["id"] for i in items if i["kind"] == "test"]
    if tests:
        for path in (os.path.join(ROOT, "src"), TESTS):
            if path not in sys.path:
                sys.path.insert(0, path)
        suite = unittest.defaultTestLoader.loadTestsFromNames(tests)
        quiet = io.StringIO()  # tests that print would break the JSON lines
        real_stdout, sys.stdout = sys.stdout, quiet
        try:
            suite.run(StreamResult(report, load_needs_data()))
        finally:
            sys.stdout = real_stdout
    for item in items:
        if item["kind"] == "check":
            clock[0] = time.monotonic()
            report(item["id"], *run_check(checks[item["id"]], sys.executable))
    totals = {s: sum(r["status"] == s for r in results.values()) for s in ("passed", "failed")}
    emit({"type": "end", **totals}, out)
    return results


def git_commit():
    """Return the current commit's short hash, with "-modified" if files differ from it, or "" outside git.

    The results file itself is left out of that comparison, since every run rewrites it.
    """
    try:
        head = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True,
                              text=True, check=True).stdout.strip()
        changed = subprocess.run(["git", "status", "--porcelain", "--", ".", ":!" + os.path.relpath(RESULTS, ROOT)],
                                 cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return ""
    return head + ("-modified" if changed else "")


def save(path=SAVED, config=None):
    """Save the list of tests (no results) to the dashboard's data folder, stamped with the commit and date.

    The Audit tab draws every test from this file before anything runs, so the list shows even when the page
    is opened without the local server. scripts/rebuild.sh calls it; tests/test_audit_tests.py checks it is current.

    Args:
        path: The JavaScript file to write (window.AUDIT = {...}).
        config: The categories (default: read config/audit.yaml).
    """
    data = {"saved": {"date": datetime.date.today().isoformat(), "commit": git_commit()}, "categories": catalog(config)}
    with open(path, "w", encoding="utf-8") as handle:
        handle.write("/* Generated by scripts/audit_tests.py --save. Do not edit. */\n")
        handle.write("window.AUDIT = " + json.dumps(data, separators=(",", ":")) + ";\n")


def read_saved(path=SAVED):
    """Read the saved list of tests back, or None if there is none.

    Args:
        path: The file written by save().

    Returns:
        The saved dict (saved, categories), or None.
    """
    return read_js(path, "AUDIT")


def read_js(path, name):
    """Read the data object from a generated window.<name> = {...}; file, or None if there is none.

    Args:
        path: The JavaScript file.
        name: The global's name, e.g. "AUDIT_RESULTS".

    Returns:
        The dict, or None.
    """
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as handle:
        match = re.search(r"window\." + name + r" = (\{.*\});", handle.read(), re.S)
    return json.loads(match.group(1)) if match else None


def record(results, path=RESULTS, config=None):
    """Keep each test's latest result in the results file the Audit tab shows and offers for download.

    A run replaces the results of the tests it ran and keeps the others, each stamped with the commit and time
    of the run that produced it; tests that no longer exist are dropped.

    Args:
        results: The results from run(), each with status, seconds, reason, commit and started.
        path: The JavaScript file to write (window.AUDIT_RESULTS = {...}).
        config: The categories (default: read config/audit.yaml).
    """
    known = {i["id"] for c in catalog(config) for i in c["items"]}
    kept = (read_js(path, "AUDIT_RESULTS") or {}).get("results", {})
    kept = {k: v for k, v in kept.items() if k in known}
    kept.update({k: v for k, v in results.items() if k in known})
    latest = max(kept.values(), key=lambda r: r.get("started", ""), default={})
    data = {"updated": latest.get("started", ""), "commit": latest.get("commit", ""), "results": kept}
    with open(path, "w", encoding="utf-8") as handle:
        handle.write("/* Written by scripts/audit_tests.py --record (the Audit tab's Run buttons). Do not edit. */\n")
        handle.write("window.AUDIT_RESULTS = " + json.dumps(data, separators=(",", ":"), sort_keys=True) + ";\n")


def main(argv=None):
    """Parse the command line and list, run or save.

    Args:
        argv: The arguments (default: sys.argv[1:]).

    Returns:
        0 if everything run passed or was skipped, 1 if anything failed, 2 for a bad scope.
    """
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--list", action="store_true", help="print the catalog as JSON")
    parser.add_argument("--run", metavar="SCOPE", help="all, category:<id>, slow:<id>, test:<id> or check:<key>")
    parser.add_argument("--save", action="store_true", help="save the list of tests to design/mockups/v5/data/audit.js")
    parser.add_argument("--record", nargs="?", const=RESULTS, metavar="FILE",
                        help="record the results (default file: design/mockups/v5/data/audit_results.js)")
    args = parser.parse_args(argv)
    if args.list:
        print(json.dumps(catalog(), indent=1))
        return 0
    if args.save:
        save()
        return 0
    if not args.run:
        parser.error("give --list, --save or --run SCOPE")
    try:
        results = run(args.run)
    except ValueError as err:
        print(f"error: {err}", file=sys.stderr)
        return 2
    if args.record:
        record(results, path=args.record)
    return 1 if any(r["status"] == "failed" for r in results.values()) else 0


if __name__ == "__main__":
    sys.exit(main())
