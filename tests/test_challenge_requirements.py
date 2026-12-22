"""One automated test for every requirement and template-guidance item marked `ci` (D-074).

Background: HousingCast is an entry in a housing-policy challenge. Its organizers' Official Rules
and Participant Handbook set requirements (licensing, data, disclosures, deliverables, the model's
scenarios...), which the team tracks in docs/challenge-requirements/. Wherever a requirement can be
checked by code, for example "LICENSE is the Apache License 2.0" or "no secrets are committed", it
is marked `ci` and gets a test here. Why it matters: CI then shows on every push which requirements
hold, and the end-of-run summary lists those still waiting on a person or on the model.

Each test is named after the ID it checks (GATE-5 -> test_GATE_5_...), and
scripts/checks/check_requirements.py fails if an item marked `ci` has no test, or a test
names an item not marked `ci`. Each test's outcome must agree with the item's
status in status.yaml or template_guidance.yaml:

- status met or not_applicable: the test must pass, or CI fails;
- any other status: a failing test is a known gap, reported as skipped with the
  reason, and CI stays green; a passing test is listed at the end so the status
  can be updated;
- a test that needs something not built yet (the model, a deliverable) is skipped
  with the reason ("pending").

Run from the repository root:
    PYTHONPATH=src python3 -m unittest discover -s tests
"""

import datetime
import hashlib
import importlib.metadata
import json
import os
import re
import socket
import subprocess
import sys
import time
import unittest
import urllib.request

import yaml

# --- Settings ---
# Fixed values the checks share, each with the requirement it serves.

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
REQ_DIR = os.path.join(ROOT, "docs", "challenge-requirements")
PASSING_BUT_NOT_MET = []  # filled as tests run; printed at the end by tearDownModule

# Licences a dependency may have (LIC-3, LIC-4): permissive and OSI-approved.
PERMISSIVE = ("MIT", "BSD", "Apache", "ISC", "PSF", "Python Software Foundation", "Zlib", "Unlicense")
# Tracked files larger than this are flagged as possible embedded data (DATA-1).
LARGE_FILE_BYTES = 2_000_000
LARGE_FILE_ALLOWED = set()  # the vendored web-llm library was removed (D-123)
# AI-related code that must have tests (AVOID-5): file names, matched without their extension.
# The dashboard's code, all AI-assisted (AVOID-5); the in-browser AI assistant was removed (D-123).
AI_CODE = ["serve_dashboard.py", "build_dashboard_data.py", "model.js", "policy.js"]


# --- Outcomes a check can raise, besides passing ---
# A requirement can be unmet, waiting on a person, or waiting on something not yet built; each
# outcome is its own exception so verify() can report it the right way.

class Gap(Exception):
    """Raised when the requirement is not met yet (a known gap)."""


class YouCheck(Gap):
    """Everything automated passes; a person must confirm the rest (status check includes "human").

    Once that person marks the item met, the test passes.
    """


class OncePublic(YouCheck):
    """A person's check that can only happen once the repository is public (D-073, D-082)."""


class AtFreeze(YouCheck):
    """A person's check that only means something at the code freeze (2026-12-10, D-084)."""


class BeforePublic(YouCheck):
    """A person's check due in the week before the repository goes public (around 2026-12-07, D-086)."""


class Pending(Exception):
    """Raised when the requirement cannot be tested until something is built, such as the model."""


# --- Helpers: statuses, files and document sections ---
# Small readers the checks share: our status for each item, repository files, Markdown sections and
# package licences.

def _entries():
    """Return every status.yaml and template_guidance.yaml entry, as {ID: entry}."""
    with open(os.path.join(REQ_DIR, "status.yaml"), encoding="utf-8") as f:
        st = {s["id"]: s for s in yaml.safe_load(f)["status"]}
    with open(os.path.join(REQ_DIR, "template_guidance.yaml"), encoding="utf-8") as f:
        st.update({e["id"]: e for e in yaml.safe_load(f)["guidance"]})
    return st


ENTRIES = _entries()
STATUS = {rid: e["status"] for rid, e in ENTRIES.items()}


def recheck_overdue(rid, today=None):
    """Return how many days ago a person last confirmed item rid, if that is past its recheck_days; else None.

    Items without recheck_days are never overdue.
    """
    e = ENTRIES.get(rid) or {}
    every = e.get("recheck_days")
    if not every:
        return None
    age = ((today or datetime.date.today()) - datetime.date.fromisoformat(str(e["as_of"]))).days
    return age if age > every else None


def read(rel):
    """Return the text of a repository file, given its path from the repository root."""
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def exists(rel):
    """Return True if the path, relative to the repository root, exists."""
    return os.path.exists(os.path.join(ROOT, rel))


def model_results():
    """The model's results as the dashboard reads them (design/mockups/v5/data/scenarios.js), committed with the code."""
    text = read("design/mockups/v5/data/scenarios.js")
    return json.loads(text[text.index("=", text.index("window")) + 1:].strip().rstrip(";"))


def site_data(name):
    """Another generated data file the dashboard reads (site.js, state_az.js), as a dict."""
    text = read(f"design/mockups/v5/data/{name}")
    if name == "site.js":
        return json.loads(text[text.index("=", text.index("window")) + 1:].strip().rstrip(";"))
    return json.loads(text[text.index("] = ") + 4:].strip().rstrip(";"))


def untested_modules():
    """The model's modules (src/housing_model/*.py) without their own tests/test_<module>.py."""
    modules = [f[:-3] for f in os.listdir(os.path.join(ROOT, "src", "housing_model")) if f.endswith(".py") and f != "__init__.py"]
    return sorted(m for m in modules if not exists(f"tests/test_{m}.py"))


def repo_files():
    """Return the files that are, or would be, committed: tracked plus untracked-but-not-ignored.

    Raises:
        Pending: If git is not available.
    """
    out = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=ROOT,
                         capture_output=True, text=True)
    if out.returncode != 0:
        raise Pending("git is not available")
    return [f for f in out.stdout.splitlines() if exists(f)]


def section(markdown, heading):
    """Return the text under a top-level '# heading' of a Markdown document, up to the next one.

    Raises:
        Gap: If the heading is missing.
    """
    m = re.search(rf"^# {re.escape(heading)}\s*$(.*?)(?=^# |\Z)", markdown, re.M | re.S)
    if not m:
        raise Gap(f"section '# {heading}' is missing")
    return m.group(1)


def filled(text, what):
    """Raise Gap if text still holds a template [bracketed placeholder] (Markdown links are fine) or is empty.

    Args:
        text: The section to check.
        what: Its name, for the message.
    """
    bare = re.sub(r"\[[^\]]*\]\([^)]*\)", "", text)
    if re.search(r"\[[^\]]+\]", bare):
        raise Gap(f"{what} still has template placeholders")
    if not re.sub(r"[|\-\s]", "", bare):
        raise Gap(f"{what} is empty")


def npm_packages():
    """Return (package, version, licence) for every JavaScript package in package-lock.json, sub-dependencies included.

    Raises:
        Gap: If package-lock.json is missing.
    """
    if not exists("package-lock.json"):
        raise Gap("package-lock.json is missing; run: npm install --package-lock-only --ignore-scripts")
    lock = json.loads(read("package-lock.json"))
    return [(k.split("node_modules/")[-1], v.get("version", ""), v.get("license") or "")
            for k, v in lock.get("packages", {}).items() if k]


def vendored_mismatches():
    """List the disagreements between package.json and the JavaScript libraries copied into design/mockups/vendor/ (D-078).

    Each dependency needs an exact version; each vendored file needs a version in its name that
    matches package.json; and the vendor README must list every dependency and version.
    """
    deps = json.loads(read("package.json")).get("dependencies", {})
    problems = [f"{n} {v} is not an exact version" for n, v in deps.items() if not re.fullmatch(r"\d+\.\d+\.\d+", v)]
    vendor = os.path.join(ROOT, "design/mockups/vendor")
    for f in sorted(os.listdir(vendor)):
        m = re.fullmatch(r"(.+)-(\d+\.\d+\.\d+)(?:\.min)?\.js", f)
        if not f.endswith(".js"):
            continue
        if not m:
            problems.append(f"{f} has no version in its name")
            continue
        short, version = m.groups()
        name = next((n for n in deps if n.split("/")[-1] == short), None)
        if name is None:
            problems.append(f"{f} is not in package.json")
        elif deps[name] != version:
            problems.append(f"{f} is version {version} but package.json says {deps[name]}")
    readme = read("design/mockups/vendor/README.md")
    for n, v in deps.items():
        if f"{n} {v}" not in readme:
            problems.append(f"design/mockups/vendor/README.md does not list {n} {v}")
    return problems


def installed_licences():
    """Return (package, licence text) for every Python package in requirements.txt, read from the installed packages.

    Raises:
        Gap: If a package is not installed, so its licence cannot be read.
    """
    names = [re.split(r"[=<>!~ ]", line)[0] for line in read("requirements.txt").splitlines()
             if line.strip() and not line.startswith("#")]
    result = []
    for name in names:
        try:
            meta = importlib.metadata.metadata(name)
        except importlib.metadata.PackageNotFoundError:
            raise Gap(f"{name} is not installed, so its licence cannot be checked; run scripts/setup.sh")
        # Some packages (pandas) put their whole licence file in License, including bundled licences
        # that discuss the GPL; only its first line names the package's own licence.
        declared = (meta.get("License") or "").strip().splitlines()[:1]
        text = " ".join(filter(None, [meta.get("License-Expression")] + declared
                               + [c for c in meta.get_all("Classifier") or [] if c.startswith("License")]))
        result.append((name, text))
    return result


# --- One test per item marked ci ---
# The tests themselves, grouped by topic; each one's check() raises an outcome above, or returns to pass.

class ChallengeRequirementTests(unittest.TestCase):
    """Check every requirement or template item marked `ci`, one test each, named after its ID.

    verify() matches each check's outcome to the item's status in our tracking files.
    """

    def verify(self, rid, check):
        """Run check() for item rid and turn its outcome into pass, skip (with the reason) or fail, by status.

        A failing check on an item marked met fails the test; on any other item it is a skip
        with the reason. A person's check passes for an item marked met unless its recheck is
        overdue. A passing check on an item not yet met is noted for the end-of-run message.
        """
        status = STATUS.get(rid)
        self.assertIsNotNone(status, f"{rid} has no status")
        try:
            check()
        except Pending as p:
            self.skipTest(f"{rid} pending: {p}")
        except BeforePublic as b:
            if status in ("met", "not_applicable"):
                return
            self.skipTest(f"{rid} before public ({status}): {b}")
        except AtFreeze as a:
            if status in ("met", "not_applicable"):
                return
            self.skipTest(f"{rid} at freeze ({status}): {a}")
        except OncePublic as o:
            if status in ("met", "not_applicable"):
                return
            self.skipTest(f"{rid} once public ({status}): {o}")
        except YouCheck as y:
            if status in ("met", "not_applicable"):
                age = recheck_overdue(rid)
                if age is None:
                    return  # a person has confirmed it recently enough
                every = ENTRIES[rid]["recheck_days"]
                self.skipTest(f"{rid} you check ({status}): re-check due, last confirmed {age} days ago "
                              f"(every {every} days); {y}; then set as_of to today")
            self.skipTest(f"{rid} you check ({status}): {y}")
        except Gap as g:
            if status in ("met", "not_applicable"):
                self.fail(f"{rid} is marked {status} but its check fails: {g}")
            self.skipTest(f"{rid} known gap ({status}): {g}")
        else:
            if status not in ("met", "not_applicable", "retired"):
                PASSING_BUT_NOT_MET.append(f"{rid} (status {status})")

    # --- The model ---
    # Requirements about the forecasting model and its results. Each check reads only committed files (the site's
    # results data, config/ and the documents), so it runs on a clean checkout without the downloaded data.

    # County results must add up to the state total (SCOPE-1): Arizona's counties sum to its baseline and to each
    # reform's added units (the counties are scaled to the state's simulation middle).
    def test_SCOPE_1_results_add_up_to_the_state(self):
        def check():
            """Compare the sum of Arizona's county results with the state's, for the baseline and each reform."""
            st = model_results()["states"]["04"]
            extra = st.get("unattributed") or {}
            counties = st["counties"].values()
            pairs = [("baseline", "baseline", st["baseline"])]
            pairs += [(x["key"], f"{x['key']}_homes", x["central"]) for x in st["scenarios"]]
            for label, key, state_total in pairs:
                total = sum(c.get(key) or 0 for c in counties) + (extra.get(key) or 0)
                if abs(total - state_total) > 0.001 * abs(state_total) + 1:
                    raise Gap(f"{label}: counties sum to {total:,.0f}, the state shows {state_total:,.0f}")
        self.verify("SCOPE-1", check)

    # The baseline forecast (what happens with no new reform) must come from tested code (SCOPE-2):
    # src/housing_model/baseline.py, its tests, and a baseline in the results.
    def test_SCOPE_2_baseline_computed_by_tested_code(self):
        def check():
            """Check the baseline module, its tests, that the model uses it, and that Arizona has a baseline."""
            if not exists("src/housing_model/baseline.py"):
                raise Gap("no src/housing_model/baseline.py")
            if read("tests/test_baseline.py").count("def test_") < 5:
                raise Gap("tests/test_baseline.py has fewer than 5 tests")
            if "baseline." not in read("src/housing_model/assemble.py"):
                raise Gap("the model (assemble.py) does not call the baseline module")
            if not model_results()["states"]["04"]["baseline"] > 0:
                raise Gap("Arizona has no baseline in the results")
        self.verify("SCOPE-2", check)

    # The tool must show the baseline plus at least three benchmark policy scenarios (SCOPE-3): Arizona's results
    # hold a baseline and the ADU, 2-6 unit and fee-cut reforms, each with added units.
    def test_SCOPE_3_baseline_plus_three_scenarios(self):
        def check():
            """Check Arizona's results hold the baseline and at least three reforms with results."""
            st = model_results()["states"]["04"]
            found = {x["key"] for x in st["scenarios"] if (x.get("central") or 0) > 0}
            if st["baseline"] <= 0 or len(found) < 3:
                raise Gap(f"baseline {st['baseline']}, reforms with results: {sorted(found)}")
        self.verify("SCOPE-3", check)

    # Forecasts must run five years ahead (SCOPE-4): horizon_years is 5 and every county's yearly path has 5 years.
    def test_SCOPE_4_five_year_horizon(self):
        def check():
            """Check the horizon setting and the length of each county's yearly baseline path."""
            horizon = yaml.safe_load(read("config/parameters.yaml"))["parameters"]["horizon_years"]["value"]
            if horizon != 5:
                raise Gap(f"horizon_years is {horizon}")
            lengths = {len(c["path"]) for c in model_results()["states"]["04"]["counties"].values() if c.get("path")}
            if lengths != {5}:
                raise Gap(f"county baseline paths have lengths {sorted(lengths)}")
        self.verify("SCOPE-4", check)

    # Each scenario needs its four parts (SCOPE-6): the change against the baseline, what drives it, how sensitive
    # it is, and what the tool cannot say. The first and third are in the results for every reform; the second
    # and fourth are sections of the Policy Scenario Comparison.
    def test_SCOPE_6_four_part_card_per_scenario(self):
        def check():
            """Check each reform's result and sensitivity rows, and the comparison document's two sections."""
            st = model_results()["states"]["04"]
            tested = {row["scenario"] for row in st.get("sensitivity") or []}
            for x in st["scenarios"]:
                if x.get("central") is None:
                    raise Gap(f"{x['key']}: no change against the baseline")
            if len(tested) < 3:
                raise Gap(f"sensitivity rows cover only {sorted(tested)}")
            doc = read("docs/POLICY_SCENARIO_COMPARISON.md")
            for heading in ("What Drives the Differences", "Which Assumptions Matter Most", "What the Tool Cannot Say"):
                if len(section(doc, heading).strip()) < 200:
                    raise Gap(f"the comparison's \"{heading}\" section is missing or empty")
        self.verify("SCOPE-6", check)

    # The ADU scenario must use the Handbook's definition (SCN-1): ADUs of at least 600 square feet, and no added
    # parking (the ADU's cost has no parking term).
    def test_SCN_1_adu_scenario_definition(self):
        def check():
            """Check the ADU size setting and that the ADU test takes no parking cost."""
            size = yaml.safe_load(read("config/parameters.yaml"))["parameters"]["adu_size_square_feet"]
            if min(size["value"], size["low"]) < 600:
                raise Gap(f"ADU size {size['low']} to {size['value']} square feet, below 600")
            if "parking" in read("src/housing_model/projects.py").split("def adu_loan_room", 1)[1].split("\ndef ", 1)[0]:
                raise Gap("the ADU test includes a parking cost")
            if not any(r.get("type") == "adu_extension" for r in yaml.safe_load(read("config/states/AZ.yaml"))["reforms"]):
                raise Gap("Arizona has no ADU reform configured")
        self.verify("SCN-1", check)

    # The "missing middle" scenario (allowing small apartment buildings, such as duplexes to sixplexes,
    # where only single houses were allowed) must use the Handbook's definition (SCN-2): 2 to 6 units, up to
    # three stories.
    def test_SCN_2_missing_middle_scenario_definition(self):
        def check():
            """Check Arizona's middle_housing settings: 2 to 6 units and three stories."""
            mid = [r["settings"] for r in yaml.safe_load(read("config/states/AZ.yaml"))["reforms"] if r.get("type") == "middle_housing"]
            if not mid:
                raise Gap("no middle_housing scenario configured")
            s = mid[0]
            if (s.get("units_min"), s.get("units_max"), s.get("max_stories")) != (2, 6, 3):
                raise Gap(f"middle_housing settings are {s}, expected 2 to 6 units and 3 stories")
        self.verify("SCN-2", check)

    # The fee scenario must start from the Handbook's benchmark: a $50,000 fee per home, cut by half (SCN-5),
    # and the model must run it (a fee-cut result in Arizona's results).
    def test_SCN_5_fee_benchmark_is_50000_and_cut_is_half(self):
        def check():
            """Read Arizona's fee_cut settings, compare them with the benchmark, and check the result exists."""
            pack = yaml.safe_load(read("config/states/AZ.yaml"))
            fee = [r["settings"] for r in pack.get("reforms", []) if r.get("type") == "fee_cut"]
            if not fee:
                raise Gap("no fee_cut scenario configured")
            s = fee[0]
            if s.get("benchmark_fee") != 50000 or s.get("benchmark_cut") != 0.5:
                raise Gap(f"fee settings are {s}, expected benchmark_fee 50000 and benchmark_cut 0.5")
            result = {x["key"]: x for x in model_results()["states"]["04"]["scenarios"]}.get("fee")
            if not result or not result.get("central"):
                raise Gap("no fee-cut result in Arizona's results")
        self.verify("SCN-5", check)

    # Every result must come with a range of uncertainty, not a single number (AVOID-4): each reform's low, middle
    # and high, and the baseline's five-year range, are present and in order.
    def test_AVOID_4_every_result_has_a_range(self):
        def check():
            """Check low < middle < high for each reform and for the baseline's five-year total."""
            for x in model_results()["states"]["04"]["scenarios"]:
                if not (x.get("low") is not None and x["low"] < x["central"] < x["high"]):
                    raise Gap(f"{x['key']}: range {x.get('low')} to {x.get('high')} around {x.get('central')}")
            total = site_data("state_az.js")["baseline"]["total"]
            if not total["low"] < total["central"] < total["high"]:
                raise Gap(f"baseline range {total['low']} to {total['high']} around {total['central']}")
        self.verify("AVOID-4", check)

    # The tool handed in must work, not be a mock-up (DEL-1): the dashboard loads the model's results file, which
    # carries a run stamp. A person also confirms it runs from a clean checkout.
    def test_DEL_1_tool_is_functional_not_a_mockup(self):
        def check():
            """Check the dashboard loads the model's results and that they carry a run stamp."""
            if "data/scenarios.js" not in read("design/mockups/v5/js/load.js"):
                raise Gap("the dashboard does not load the model's results (data/scenarios.js)")
            S = model_results()
            if not (S.get("built") and S.get("commit") and S["states"].get("04")):
                raise Gap("the results file has no run stamp or no Arizona results")
        self.verify("DEL-1", check)

    # Judges look for assumptions kept apart from the model's mechanics (JUDGE-R4): every assumption in
    # config/parameters.yaml has a value and a source, and the model reads them from there.
    def test_JUDGE_R4_assumptions_separate_from_mechanics(self):
        def check():
            """Check each parameter has a value and a source, and that the model loads the parameters file."""
            params = yaml.safe_load(read("config/parameters.yaml"))["parameters"]
            missing = [k for k, v in params.items() if not isinstance(v, dict) or "value" not in v or not v.get("source")]
            if missing:
                raise Gap(f"parameters without a value or source: {missing}")
            if "load_parameters" not in read("src/housing_model/assemble.py"):
                raise Gap("the model does not read config/parameters.yaml")
        self.verify("JUDGE-R4", check)

    # Judges look for tests covering the model's core logic (JUDGE-R5): every module in src/housing_model/ has its
    # own test file.
    def test_JUDGE_R5_core_logic_test_coverage(self):
        def check():
            """List the model's modules without a tests/test_<module>.py."""
            untested = untested_modules()
            if untested:
                raise Gap(f"modules without a test file: {untested}")
        self.verify("JUDGE-R5", check)

    # The dashboard and the written documents must show the same numbers (JUDGE-M4): the site's data, the model's
    # results and both written deliverables carry the same run stamp (tests/test_one_run.py checks every figure).
    def test_JUDGE_M4_tool_and_documents_use_the_same_numbers(self):
        def check():
            """Compare the run stamps of the site data, the results file and the two documents."""
            S, site = model_results(), site_data("site.js")
            stamp = f"{S['built']}, commit {S['commit']}"
            if (site.get("built"), site.get("commit")) != (S["built"], S["commit"]):
                raise Gap(f"site data {site.get('built')} {site.get('commit')}, results {stamp}")
            for doc in ("docs/MODEL_AND_ASSUMPTIONS.md", "docs/POLICY_SCENARIO_COMPARISON.md"):
                if stamp not in read(doc):
                    raise Gap(f"{doc} is not from the run of {stamp}")
        self.verify("JUDGE-M4", check)

    # The tests must check the method the documents describe (JUDGE-M5): each step of the Model & Assumptions
    # Overview's method (baseline, typical projects, newly allowed types, cost cuts, cash value, middle and range)
    # has a module with at least three tests.
    def test_JUDGE_M5_tests_implement_the_stated_method(self):
        def check():
            """Check each method step's module has a test file with at least three tests."""
            steps = {"baseline": "baseline", "typical projects": "projects", "newly allowed types and cost cuts": "scenarios",
                     "cash value": "revenue", "middle and range": "simulation"}
            for step, module in steps.items():
                path = f"tests/test_{module}.py"
                if not exists(path) or read(path).count("def test_") < 3:
                    raise Gap(f"{step}: {path} is missing or has fewer than three tests")
        self.verify("JUDGE-M5", check)

    # --- Licences and code ---
    # The submission must be open source under an approved licence, with every dependency permissive and declared.

    # HousingCast is released under the Apache License 2.0 (LIC-1): passes when LICENSE starts with it.
    def test_LIC_1_license_is_apache_2(self):
        def check():
            """Raise Gap unless LICENSE starts with "Apache License"."""
            if not read("LICENSE").lstrip().startswith("Apache License"):
                raise Gap("LICENSE is not the Apache License 2.0")
        self.verify("LIC-1", check)

    # An approved open-source licence is an eligibility gate (GATE-5): passes when the top of LICENSE names
    # Apache License, Version 2.0.
    def test_GATE_5_approved_license_present(self):
        def check():
            """Raise Gap unless the first 300 characters of LICENSE name Apache License, Version 2.0."""
            head = read("LICENSE")[:300]
            if "Apache License" not in head or "Version 2.0" not in head:
                raise Gap("LICENSE is not an approved licence (Apache-2.0)")
        self.verify("GATE-5", check)

    # LIC-2 only applies to teams that do not use Apache 2.0, so it stays not applicable while LICENSE is
    # Apache; a known gap (LIC-2 now applies) if the licence ever changes.
    def test_LIC_2_not_applicable_because_license_is_apache(self):
        def check():
            """Raise Gap if LICENSE is no longer the Apache License."""
            if not read("LICENSE").lstrip().startswith("Apache License"):
                raise Gap("LICENSE is not Apache-2.0, so LIC-2 now applies")
        self.verify("LIC-2", check)

    # Every outside package must be listed in a manifest (LIC-3): requirements.txt for Python, and
    # package.json matching the JavaScript files copied into design/mockups/vendor/.
    def test_LIC_3_every_dependency_in_a_manifest(self):
        def check():
            """Raise Gap if a manifest is missing or package.json and the vendored files disagree."""
            if not exists("requirements.txt"):
                raise Gap("requirements.txt is missing")
            if not exists("package.json"):
                raise Gap("vendored JavaScript (d3, topojson-client) is not in a manifest, so the SBOM cannot see it")
            problems = vendored_mismatches()
            if problems:
                raise Gap("package.json and the vendored files disagree: " + "; ".join(problems))
        self.verify("LIC-3", check)

    # Every Python and JavaScript package must have a permissive licence such as MIT, BSD or Apache, and
    # none a copyleft one such as GPL or MPL (LIC-4). A known gap lists any that are not clearly permissive.
    def test_LIC_4_all_dependencies_are_permissive(self):
        def check():
            """Raise Gap listing every installed Python or npm package whose licence is not clearly permissive."""
            bad = [f"{n} ({t or 'no licence metadata'})" for n, t in installed_licences()
                   if not any(p in t for p in PERMISSIVE) or re.search(r"\b(A?GPL|LGPL|MPL|EUPL)\b", t)]
            # Vendored JavaScript: licences recorded by npm in package-lock.json (D-078).
            bad += [f"{n} {v} ({t or 'no licence recorded'})" for n, v, t in npm_packages()
                    if not any(p in t for p in PERMISSIVE) or re.search(r"\b(A?GPL|LGPL|MPL|EUPL)\b", t)]
            if bad:
                raise Gap("not clearly permissive: " + ", ".join(bad))
        self.verify("LIC-4", check)

    # No paid or closed-source dependencies (AVOID-3): every Python package has a permissive licence, and
    # the data download script uses no API key.
    def test_AVOID_3_no_paid_or_closed_dependencies(self):
        def check():
            """Raise Gap for a package without a permissive licence or an API key in scripts/get_data.sh."""
            bad = [n for n, t in installed_licences() if not any(p in t for p in PERMISSIVE)]
            if bad:
                raise Gap("packages without a permissive licence: " + ", ".join(bad))
            if re.search(r"(?i)api[_-]?key|apikey|token=", read("scripts/get_data.sh")):
                raise Gap("scripts/get_data.sh appears to use an API key")
        self.verify("AVOID-3", check)

    # Any licence exceptions must be summarized in docs/DISCLOSURES.md (LIC-5): passes when its Dependency
    # Licenses section is filled in, with no template placeholders left.
    def test_LIC_5_licence_exceptions_summarized_in_disclosures(self):
        self.verify("LIC-5", lambda: filled(section(read("docs/DISCLOSURES.md"), "Dependency Licenses"),
                                            "Disclosures: Dependency Licenses"))

    # Third-party code and data must be licensed and disclosed (LEGAL-3): both Disclosures sections are filled
    # in, and every package we install or vendor (requirements.txt, package.json) has a row in Dependency
    # Licenses at the version we pin, under a permitted licence.
    def test_LEGAL_3_third_party_items_licensed_and_disclosed(self):
        def check():
            """Check both Disclosures sections are filled in and Dependency Licenses lists every pinned package."""
            text = read("docs/DISCLOSURES.md")
            for h in ("Dependency Licenses", "Generated or Copied Code"):
                filled(section(text, h), f"Disclosures: {h}")
            rows = {}
            for line in section(text, "Dependency Licenses").splitlines():
                cells = [c.strip() for c in line.strip().strip("|").split("|")]
                m = re.fullmatch(r"(\S+) (\d[\w.]*)", cells[0]) if len(cells) >= 2 else None
                if m:
                    rows[m.group(1).lower().replace("_", "-")] = (m.group(2), cells[1])
            pinned = [tuple(re.split(r"==", ln.strip())) for ln in read("requirements.txt").splitlines()
                      if "==" in ln and not ln.strip().startswith("#")]
            pinned += list(json.loads(read("package.json"))["dependencies"].items())
            for name, version in pinned:
                key = name.split("[")[0].strip().lower().replace("_", "-")
                if key not in rows:
                    raise Gap(f"Disclosures' Dependency Licenses has no row for {name} {version}")
                if rows[key][0] != version.strip():
                    raise Gap(f"Disclosures lists {name} {rows[key][0]}, but {version.strip()} is pinned")
                if not any(p.lower() in rows[key][1].lower() for p in PERMISSIVE):
                    raise Gap(f"{name}'s licence in Disclosures ({rows[key][1]}) is not one we permit")
        self.verify("LEGAL-3", check)

    # Only memory-safe languages are allowed (PROC-4): a known gap if any C, C++, assembly or Objective-C
    # source is committed, or if no source files are found at all.
    def test_PROC_4_only_memory_safe_languages(self):
        def check():
            """Raise Gap for any committed source file in a language that is not memory-safe."""
            code = {".py", ".js", ".sh", ".bat", ".command", ".html", ".css"}
            other = {".c", ".cc", ".cpp", ".h", ".hpp", ".asm", ".s", ".m", ".mm"}
            bad = [f for f in repo_files() if os.path.splitext(f)[1].lower() in other]
            if bad:
                raise Gap("source in a language that is not memory-safe: " + ", ".join(bad))
            if not any(os.path.splitext(f)[1] in code for f in repo_files()):
                raise Gap("no source files found")
        self.verify("PROC-4", check)

    # AI-related code must have tests (AVOID-5): every file in AI_CODE must be named in some other test file.
    def test_AVOID_5_ai_code_has_tests(self):
        def check():
            """Raise Gap listing the AI-related files that no other test file mentions."""
            tests = " ".join(read(os.path.join("tests", f)) for f in os.listdir(os.path.join(ROOT, "tests"))
                             if f.endswith(".py") and f != os.path.basename(__file__))
            untested = [name for name in AI_CODE if name.rsplit(".", 1)[0] not in tests]
            if untested:
                raise Gap("AI-related code without tests: " + ", ".join(untested))
        self.verify("AVOID-5", check)

    # --- Data ---
    # Data must be fetched by script from public sources and documented, never committed in bulk.

    # Source datasets must be downloaded by a script, not committed (DATA-1): a known gap if data files or
    # files over 2 MB are committed or the download script is missing.
    def test_DATA_1_no_large_source_datasets_committed(self):
        def check():
            """Raise Gap for committed data or large files, or a missing download script."""
            files = repo_files()
            data = [f for f in files if f.startswith("data/") and f not in
                    ("data/README.md", "data/DATA_SOURCES.md") and not f.startswith("data/sample/")]
            if data:
                raise Gap("data files committed: " + ", ".join(data[:5]))
            big = [f for f in files if f not in LARGE_FILE_ALLOWED
                   and os.path.getsize(os.path.join(ROOT, f)) > LARGE_FILE_BYTES]
            if big:
                raise Gap("large files committed: " + ", ".join(big))
            if not exists("scripts/get_data.sh"):
                raise Gap("scripts/get_data.sh (the automated download) is missing")
        self.verify("DATA-1", check)

    # Every dataset needs a provenance entry (DATA-2): passes when the Dataset Inventory in
    # docs/DATA_PROVENANCE.md is filled in.
    def test_DATA_2_every_dataset_has_a_provenance_row(self):
        self.verify("DATA-2", lambda: filled(section(read("docs/DATA_PROVENANCE.md"), "Dataset Inventory"),
                                             "Data Provenance: Dataset Inventory"))

    # Judges must be able to fetch every data source themselves (JUDGE-T3): the download script uses https
    # only and logs each download, and the Known Limitations section is filled in.
    def test_JUDGE_T3_data_sources_retrievable(self):
        def check():
            """Raise Gap for plain-http downloads, a missing download log, or an empty Known Limitations section."""
            script = read("scripts/get_data.sh")
            if re.search(r"\bhttp://", script):
                raise Gap("scripts/get_data.sh downloads over plain http")
            if "download_log" not in script:
                raise Gap("scripts/get_data.sh does not log what it downloads")
            filled(section(read("docs/DATA_PROVENANCE.md"), "Known Limitations"), "Data Provenance: Known Limitations")
        self.verify("JUDGE-T3", check)

    # The template allows only small sample files in data/sample/ (TG-16): a known gap if any is over 200 KB.
    def test_TG_16_only_small_samples_in_data(self):
        def check():
            """Raise Gap listing sample files larger than 200,000 bytes."""
            files = [f for f in repo_files() if f.startswith("data/sample/")]
            big = [f for f in files if os.path.getsize(os.path.join(ROOT, f)) > 200_000]
            if big:
                raise Gap("data/sample/ holds large files: " + ", ".join(big))
        self.verify("TG-16", check)

    # The template's Dataset Inventory table must be filled in (TG-17), with no placeholders left.
    def test_TG_17_provenance_inventory_filled_in(self):
        self.verify("TG-17", lambda: filled(section(read("docs/DATA_PROVENANCE.md"), "Dataset Inventory"),
                                            "Data Provenance: Dataset Inventory"))

    # --- Disclosures ---
    # docs/DISCLOSURES.md must say which AI tools, models, outside services and third-party code were used.

    # AI coding tools used to write HousingCast must be disclosed (DISC-1): passes when that Disclosures
    # section is filled in.
    def test_DISC_1_ai_coding_tools_disclosed(self):
        self.verify("DISC-1", lambda: filled(section(read("docs/DISCLOSURES.md"), "AI-Assisted Code Generation"),
                                             "Disclosures: AI-Assisted Code Generation"))

    # Pretrained AI models (such as the in-browser language model) must be disclosed (DISC-2): passes when
    # that Disclosures section is filled in.
    def test_DISC_2_pretrained_models_disclosed(self):
        self.verify("DISC-2", lambda: filled(section(read("docs/DISCLOSURES.md"), "Pretrained Models, Weights, and Embeddings"),
                                             "Disclosures: Pretrained Models"))

    # Outside web services and APIs must be disclosed (DISC-3): passes when that Disclosures section is filled in.
    def test_DISC_3_external_services_disclosed(self):
        self.verify("DISC-3", lambda: filled(section(read("docs/DISCLOSURES.md"), "External APIs and Hosted Services"),
                                             "Disclosures: External APIs and Hosted Services"))

    # Third-party code and data must be disclosed (DISC-4): passes when the Dependency Licenses and
    # Generated or Copied Code sections are both filled in.
    def test_DISC_4_third_party_code_and_data_disclosed(self):
        def check():
            """Raise Gap if either Disclosures section is missing or still a placeholder."""
            text = read("docs/DISCLOSURES.md")
            for h in ("Dependency Licenses", "Generated or Copied Code"):
                filled(section(text, h), f"Disclosures: {h}")
        self.verify("DISC-4", check)

    # --- Eligibility gates ---
    # Pass/fail requirements: an entry that misses any of them cannot be judged.

    # A stranger must be able to set up, run and test the tool with documented commands (GATE-1). Once the
    # README rows and executable scripts are there, a person confirms CI passes on GitHub.
    def test_GATE_1_documented_setup_run_and_test(self):
        def check():
            """Check the README's Setup, Run and Test rows and that each script is executable."""
            readme = read("README.md")
            for step, script in (("Setup", "setup.sh"), ("Run", "run.sh"), ("Test", "test.sh")):
                if not re.search(rf"^\|\s*{step}\s*\|\s*`bash scripts/{script}`", readme, re.M):
                    raise Gap(f"README command contract has no '{step}: bash scripts/{script}' row")
                if not os.access(os.path.join(ROOT, "scripts", script), os.X_OK):
                    raise Gap(f"scripts/{script} is missing or not executable")
            raise YouCheck("commands documented and scripts present; met once CI passes on GitHub")
        self.verify("GATE-1", check)

    # Automated tests with a documented command are an eligibility gate (GATE-2). With test files and CI
    # running scripts/test.sh in place, it is pending until the model's core logic has tests.
    def test_GATE_2_automated_tests_with_a_documented_command(self):
        def check():
            """Check there are test files, CI runs scripts/test.sh, the README documents it, and every model module has tests."""
            tests = [f for f in os.listdir(os.path.join(ROOT, "tests")) if f.startswith("test_") and f.endswith(".py")]
            if len(tests) < 2:
                raise Gap("too few test files")
            if "scripts/test.sh" not in read(".github/workflows/ci.yml"):
                raise Gap("CI does not run scripts/test.sh")
            if "bash scripts/test.sh" not in read("README.md"):
                raise Gap("the README does not document bash scripts/test.sh")
            if untested_modules():
                raise Gap(f"model modules without tests: {untested_modules()}")
        self.verify("GATE-2", check)

    # No passwords or API keys may be committed (GATE-3): files are searched for common key formats and .env
    # or key files. If none are found, a person turns on GitHub's secret scanning once the repository is public.
    def test_GATE_3_no_committed_secrets(self):
        def check():
            """Search every committed file under 2 MB for secret patterns, and flag .env and key files."""
            patterns = re.compile(r"AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[A-Za-z0-9]{36}"
                                  r"|github_pat_[A-Za-z0-9_]{40,}|sk-[A-Za-z0-9]{32,}|sk-ant-[A-Za-z0-9-]{20,}"
                                  r"|xox[baprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{35}")
            found = []
            for f in repo_files():
                if os.path.basename(f) == ".env" or f.endswith((".pem", ".key", ".p12", ".pfx")):
                    found.append(f)
                    continue
                path = os.path.join(ROOT, f)
                if os.path.getsize(path) > LARGE_FILE_BYTES:
                    continue
                try:
                    with open(path, encoding="utf-8") as fh:
                        if patterns.search(fh.read()):
                            found.append(f)
                except UnicodeDecodeError:
                    continue
            if found:
                raise Gap("possible secrets in: " + ", ".join(found))
            raise OncePublic("no secrets found in the files; turn on secret scanning and push protection (Settings, Code security) and confirm no alerts")
        self.verify("GATE-3", check)

    # GitHub's code scanning (CodeQL) and dependency alerts (Dependabot) must be set up (GATE-4): CodeQL scans
    # Python and JavaScript and Dependabot watches Actions, pip and npm; a person checks the alerts once public.
    def test_GATE_4_codeql_and_dependabot_configured(self):
        def check():
            """Check the CodeQL languages and the Dependabot package ecosystems."""
            codeql, dependabot = read(".github/workflows/codeql.yml"), read(".github/dependabot.yml")
            for lang in ("python", "javascript-typescript"):
                if f'"{lang}"' not in codeql:
                    raise Gap(f"CodeQL does not scan {lang}")
            for eco in ("github-actions", "pip", "npm"):
                if not re.search(rf'^\s*- package-ecosystem: "{eco}"', dependabot, re.M):
                    raise Gap(f"Dependabot does not watch {eco}")
            raise OncePublic("files configured; confirm CodeQL runs clean and the Security tab shows no critical or high CodeQL or Dependabot alerts")
        self.verify("GATE-4", check)

    # The repository must be public (GATE-6): always a person's step, done around 2026-12-07.
    def test_GATE_6_repository_is_public(self):
        def check():
            """Hand the step to a person: there is nothing to check automatically."""
            raise OncePublic("make the repository public (Settings, General, Danger Zone), around 2026-12-07 and after the review for confidential or third-party material (PROC-6; D-073)")
        self.verify("GATE-6", check)

    # GitHub can only list our dependencies if the manifests exist (GATE-7). Once they do, a person confirms
    # GitHub's dependency graph shows the packages.
    def test_GATE_7_dependency_manifests_for_the_sbom(self):
        def check():
            """Raise Gap for a missing manifest, then hand the dependency-graph check to a person."""
            missing = [m for m in ("requirements.txt", "package.json", "package-lock.json") if not exists(m)]
            if missing:
                raise Gap("missing dependency manifests: " + ", ".join(missing))
            raise YouCheck("manifests in place; open Insights, Dependency graph on GitHub and confirm it lists the packages from requirements.txt and package.json")
        self.verify("GATE-7", check)

    # --- Deliverables ---
    # The documents and files the challenge asks teams to hand in, with their required sections and lengths.

    # The Model and Assumptions document must have all seven required sections filled in and stay under
    # about 25 single-spaced pages (DEL-4).
    def test_DEL_4_model_and_assumptions_overview(self):
        def check():
            """Check each required section is filled in and the document is at most 12,500 words."""
            text = read("docs/MODEL_AND_ASSUMPTIONS.md")
            for h in ("Purpose and Scope", "Core Assumptions and Their Rationale", "Data Sources and Cleaning Steps",
                      "Methodological Approach", "Limitations and Known Edge Cases", "Sensitivity Notes",
                      "Intended Users and Appropriate Use Cases"):
                filled(section(text, h), f"Model & Assumptions: {h}")
            if len(text.split()) > 12_500:  # about 25 single-spaced pages
                raise Gap("longer than about 25 single-spaced pages")
        self.verify("DEL-4", check)

    # The README must explain the tool (DEL-5): passes when its title and description, before the command
    # contract, have no placeholders left.
    def test_DEL_5_documentation_to_operate_the_tool(self):
        def check():
            """Check the README's opening, before the command contract, is filled in."""
            readme = read("README.md")
            filled(readme.split("## Command contract")[0], "README (title and description)")
        self.verify("DEL-5", check)

    # The SBOM (the list of every package we use) must be exported for the submission (DEL-7): GitHub's export
    # is committed as sbom.json, and it must list exactly the packages and versions our manifests pin, so a
    # dependency change without a fresh export fails here.
    def test_DEL_7_sbom_exported_for_the_submission(self):
        def check():
            """Compare the committed SBOM export with requirements.txt and package-lock.json."""
            if not (exists("requirements.txt") and exists("package-lock.json")):
                raise Gap("dependency manifests are missing, so the SBOM would be incomplete (GATE-7)")
            sbom_file = next((n for n in ("sbom.json", "SBOM.json") if n in repo_files()), None)
            if not sbom_file:
                raise Gap("no committed sbom.json: export it from GitHub (Insights, Dependency graph, Export SBOM) and commit it")
            sys.path.insert(0, os.path.join(ROOT, "scripts", "checks"))
            import check_sbom
            missing, extra = check_sbom.compare(check_sbom.manifest_packages(), check_sbom.sbom_packages(json.loads(read(sbom_file))))
            if missing or extra:
                raise Gap(f"{sbom_file} is out of date ({len(missing)} missing, {len(extra)} extra): export it again from GitHub; "
                          "python3 scripts/checks/check_sbom.py lists them")
        self.verify("DEL-7", check)

    # The Policy Scenario Comparison must have its five required sections filled in and stay under about
    # 4 single-spaced pages (DEL-6).
    def test_DEL_6_policy_scenario_comparison(self):
        def check():
            """Check each required section is filled in and the document is at most 2,000 words."""
            text = read("docs/POLICY_SCENARIO_COMPARISON.md")
            for h in ("Scenarios Addressed", "Ranking of Results", "What Drives the Differences",
                      "Which Assumptions Matter Most", "What the Tool Cannot Say"):
                filled(section(text, h), f"Policy Scenario Comparison: {h}")
            if len(text.split()) > 2_000:  # about 4 single-spaced pages
                raise Gap("longer than about 4 single-spaced pages")
        self.verify("DEL-6", check)

    # --- Other requirements ---
    # Process, legal and judging requirements that do not belong to the groups above.

    # No confidential or third-party files may be committed (PROC-6): a known gap if anything from materials/,
    # private/, the reference folders, a zip or a PDF outside planning/ would be committed; then a person
    # re-checks the history before going public.
    def test_PROC_6_no_confidential_or_third_party_material(self):
        def check():
            """Raise Gap for third-party or confidential paths, then hand the history review to a person."""
            files = repo_files()
            bad = [f for f in files if f.startswith(("materials/", "private/", "docs/references/", "docs/challenge-requirements/source/"))
                   and f not in ("docs/references/REFERENCES.md", "docs/references/references.yaml")
                   and not (f.startswith("docs/references/notes/") and f.endswith(".md"))
                   or f.endswith(".zip") or (f.endswith(".pdf") and not f.startswith("planning/")
                                                          and f != "docs/POLICY_SCENARIO_COMPARISON.pdf")]
            if bad:
                # Always a failure, whatever PROC-6's status: committing these cannot be undone once the
                # repository is public (D-109). The pre-commit hook then blocks the commit.
                self.fail("third-party or confidential files would be committed: " + ", ".join(bad)
                          + "; move PDFs into docs/references/ (git-ignored)")
            raise BeforePublic("review done 2026-11-13; before going public, re-run gitleaks over the full history "
                               "and check what was committed since")
        self.verify("PROC-6", check)

    # The organizers may change their documents (LEGAL-11): the local PDFs must match their pinned
    # fingerprints. Pending where the PDFs are absent (CI). The live pages are not compared by hand any more:
    # they have not changed since the PDFs were saved (Jacob, 2026-12-09).
    def test_LEGAL_11_challenge_documents_unchanged(self):
        def check():
            """Compare each local challenge PDF with its pinned SHA-256 fingerprint."""
            req = yaml.safe_load(read("docs/challenge-requirements/challenge_requirements.yaml"))
            for doc in req["documents"]:
                path = os.path.join(ROOT, doc["local_copy"])
                if not os.path.exists(path):
                    raise Pending("the challenge PDFs are not on this machine (expected in CI)")
                with open(path, "rb") as fh:
                    digest = hashlib.sha256(fh.read()).hexdigest()
                if digest != doc["sha256"]:
                    raise Gap(f"{doc['key']} PDF differs from the pinned version")
        self.verify("LEGAL-11", check)

    # Judges look for the licence and why it was chosen in the README (JUDGE-R1): it must name the Apache
    # License 2.0 and its patent grant.
    def test_JUDGE_R1_license_and_rationale_in_readme(self):
        def check():
            """Raise Gap unless the README mentions Apache License 2.0 and the patent grant."""
            readme = read("README.md")
            if "Apache License 2.0" not in readme or "patent grant" not in readme:
                raise Gap("README does not state the licence and why it was chosen")
        self.verify("JUDGE-R1", check)

    # Judges look for one-command setup and CI (JUDGE-R6): the README's Setup row is bash scripts/setup.sh
    # and a CI workflow exists.
    def test_JUDGE_R6_single_command_setup_and_ci(self):
        def check():
            """Raise Gap without the README Setup row or the CI workflow file."""
            if not re.search(r"^\|\s*Setup\s*\|\s*`bash scripts/setup.sh`", read("README.md"), re.M):
                raise Gap("README has no single setup command")
            if not exists(".github/workflows/ci.yml"):
                raise Gap("no CI configuration")
        self.verify("JUDGE-R6", check)

    # Judges look for pinned, watched dependencies (JUDGE-R7): every Python and JavaScript package has an exact
    # version, and Dependabot watches package.json.
    def test_JUDGE_R7_dependencies_pinned_and_watched(self):
        def check():
            """Raise Gap for any package without an exact version, or if Dependabot does not watch npm."""
            reqs = [l for l in read("requirements.txt").splitlines() if l.strip() and not l.startswith("#")]
            unpinned = [l for l in reqs if "==" not in l]
            if unpinned:
                raise Gap("unpinned: " + ", ".join(unpinned))
            if not exists("package.json"):
                raise Gap("vendored JavaScript is not pinned in a manifest Dependabot can watch")
            loose = [f"{n} {v}" for n, v in json.loads(read("package.json")).get("dependencies", {}).items()
                     if not re.fullmatch(r"\d+\.\d+\.\d+", v)]
            if loose:
                raise Gap("unpinned JavaScript: " + ", ".join(loose))
            if not re.search(r'^\s*- package-ecosystem: "npm"', read(".github/dependabot.yml"), re.M):
                raise Gap("Dependabot does not watch package.json")
        self.verify("JUDGE-R7", check)

    # Judges must find the dashboard responsive (JUDGE-U4): the local server is started on a free port and must
    # answer its health check within 5 seconds; pending until it can be timed with real results.
    def test_JUDGE_U4_dashboard_server_starts_and_responds(self):
        def check():
            """Start scripts/serve_dashboard.py, wait for /api/health, then check it serves the page and results quickly."""
            with socket.socket() as s:
                s.bind(("127.0.0.1", 0))
                port = s.getsockname()[1]
            proc = subprocess.Popen([sys.executable, os.path.join(ROOT, "scripts", "serve_dashboard.py"),
                                     "--port", str(port), "--no-open"], cwd=ROOT,
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            try:
                for _ in range(50):
                    try:
                        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=1) as r:
                            if r.status == 200:
                                break
                    except OSError:
                        time.sleep(0.1)
                else:
                    raise Gap("the dashboard server did not answer /api/health within 5 seconds")
                # Responsiveness with real results: the page and the model's results file each arrive within 2 seconds.
                for path, must in (("/design/mockups/v5/index.html", "<html"), ("/design/mockups/v5/data/scenarios.js", '"states"')):
                    started = time.time()
                    with urllib.request.urlopen(f"http://127.0.0.1:{port}{path}", timeout=5) as r:
                        body = r.read().decode("utf-8", "replace")
                    if r.status != 200 or must not in body:
                        raise Gap(f"the dashboard server did not serve {path} with real content")
                    if time.time() - started > 2:
                        raise Gap(f"the dashboard server took over 2 seconds to serve {path}")
            finally:
                proc.terminate()
                proc.wait(timeout=5)
        self.verify("JUDGE-U4", check)

    # --- Template guidance ---
    # Items from the organizers' starter template (not challenge requirements) that CI can check.

    # The template asks Dependabot to watch Python packages (TG-6): .github/dependabot.yml needs a pip block.
    def test_TG_6_dependabot_watches_python_packages(self):
        def check():
            """Raise Gap if .github/dependabot.yml has no pip block."""
            if not re.search(r'^\s*- package-ecosystem: "pip"', read(".github/dependabot.yml"), re.M):
                raise Gap("no pip block in .github/dependabot.yml")
        self.verify("TG-6", check)

    # --- .github/copilot-instructions.md rules (D-092) ---
    # The template's instructions for AI coding assistants, tracked as template items so they are not forgotten.

    # The README's Setup, Run and Test rows must name the real scripts, and setup.sh must install from
    # requirements.txt so new packages are never missed (TG-37).
    def test_TG_37_readme_contract_matches_the_scripts(self):
        def check():
            """Check the three README rows and that scripts/setup.sh mentions requirements.txt."""
            readme = read("README.md")
            for step, script in (("Setup", "setup.sh"), ("Run", "run.sh"), ("Test", "test.sh")):
                if not re.search(rf"\|\s*{step}\s*\|\s*`bash scripts/{script}`", readme):
                    raise Gap(f"README command contract has no {step} row for scripts/{script}")
            if "requirements.txt" not in read("scripts/setup.sh"):
                raise Gap("scripts/setup.sh does not install from requirements.txt, so new dependencies would be missed")
        self.verify("TG-37", check)

    # The template asks for tests of the core logic (TG-38). With scripts/test.sh running unittest, it is
    # pending until the model's own tests exist.
    def test_TG_38_core_logic_has_tests(self):
        def check():
            """Check scripts/test.sh runs unittest and every model module has its own tests."""
            if "unittest" not in read("scripts/test.sh"):
                raise Gap("scripts/test.sh does not run the tests")
            if untested_modules():
                raise Gap(f"model modules without tests: {untested_modules()}")
        self.verify("TG-38", check)

    # Secrets live in a .env file that must never be committed (TG-39): .env.example exists, .env is not
    # committed, and git ignores .env.
    def test_TG_39_env_ignored_and_example_present(self):
        def check():
            """Raise Gap for a missing .env.example, a committed .env, or a .env git does not ignore."""
            if not exists(".env.example"):
                raise Gap(".env.example is missing")
            if ".env" in repo_files():
                raise Gap(".env is committed")
            out = subprocess.run(["git", "check-ignore", "-q", ".env"], cwd=ROOT)
            if out.returncode == 128:
                raise Pending("git is not available")
            if out.returncode != 0:
                raise Gap(".env is not git-ignored")
        self.verify("TG-39", check)

    # No datasets or files over 2 MB may be committed, and the Dataset Inventory must be filled in (TG-41).
    def test_TG_41_no_datasets_committed_and_provenance_documented(self):
        def check():
            """Raise Gap for committed data or large files, or an unfilled Dataset Inventory."""
            files = repo_files()
            data = [f for f in files if f.startswith("data/") and f not in
                    ("data/README.md", "data/DATA_SOURCES.md") and not f.startswith("data/sample/")]
            big = [f for f in files if f not in LARGE_FILE_ALLOWED
                   and os.path.getsize(os.path.join(ROOT, f)) > LARGE_FILE_BYTES]
            if data or big:
                raise Gap("datasets or large files committed: " + ", ".join((data + big)[:5]))
            filled(section(read("docs/DATA_PROVENANCE.md"), "Dataset Inventory"), "Data Provenance: Dataset Inventory")
        self.verify("TG-41", check)

    # The template's licence must stay as it is (TG-42): LICENSE still starts with the Apache License.
    def test_TG_42_license_unchanged(self):
        def check():
            """Raise Gap unless LICENSE starts with "Apache License"."""
            if not read("LICENSE").lstrip().startswith("Apache License"):
                raise Gap("LICENSE is no longer the Apache License 2.0")
        self.verify("TG-42", check)

    # No package may have a copyleft or unknown licence (TG-43): the same licence test as LIC-4, for
    # both Python and JavaScript packages.
    def test_TG_43_no_copyleft_or_unknown_licences(self):
        def check():
            """Raise Gap listing every package whose licence is not clearly permissive."""
            bad = [f"{n} ({t or 'no licence metadata'})" for n, t in installed_licences()
                   if not any(p in t for p in PERMISSIVE) or re.search(r"\b(A?GPL|LGPL|MPL|EUPL)\b", t)]
            bad += [f"{n} {v} ({t or 'no licence recorded'})" for n, v, t in npm_packages()
                    if not any(p in t for p in PERMISSIVE) or re.search(r"\b(A?GPL|LGPL|MPL|EUPL)\b", t)]
            if bad:
                raise Gap("not clearly permissive: " + ", ".join(bad))
        self.verify("TG-43", check)

    # Copied code must be recorded (TG-44): a NOTICE file exists and the Generated or Copied Code section is filled in.
    def test_TG_44_copied_code_recorded(self):
        def check():
            """Raise Gap without NOTICE or with an unfilled Generated or Copied Code section."""
            if not exists("NOTICE"):
                raise Gap("NOTICE is missing")
            filled(section(read("docs/DISCLOSURES.md"), "Generated or Copied Code"),
                   "Disclosures: Generated or Copied Code")
        self.verify("TG-44", check)

    # CI must run the same setup and test scripts a person would (TG-9); once configured, a person confirms
    # the workflow passes on GitHub.
    def test_TG_9_ci_runs_the_script_trio(self):
        def check():
            """Check CI runs scripts/setup.sh and scripts/test.sh and both exist."""
            ci = read(".github/workflows/ci.yml")
            for s in ("scripts/setup.sh", "scripts/test.sh"):
                if s not in ci or not exists(s):
                    raise Gap(f"CI does not run {s}, or it is missing")
            raise YouCheck("configured; met once the workflow passes on GitHub")
        self.verify("TG-9", check)

    # The README's command contract must have exactly the Setup, Run and Test rows, with no placeholders (TG-10).
    def test_TG_10_readme_command_contract_filled_in(self):
        def check():
            """Check the command contract has the three rows and they are filled in."""
            block = read("README.md").split("## Command contract")[1].split("\n## ")[0]
            rows = [l for l in block.splitlines() if re.match(r"^\|\s*(Setup|Run|Test)\s*\|", l)]
            if len(rows) != 3:
                raise Gap("README command contract does not have Setup, Run and Test rows")
            filled("\n".join(rows), "README command contract")
        self.verify("TG-10", check)


# --- Re-check intervals and the closing note ---
# Items a person confirms are asked for again after a set number of days, so a confirmation never goes stale.

class RecheckTests(unittest.TestCase):
    """Check recheck_overdue: an item a person confirmed is due again only after its recheck_days."""

    # A check a person confirmed on 1 November with a 7-day interval is not due on 8 November and is
    # 8 days old, so due, on 9 November.
    def test_overdue_only_after_the_interval(self):
        ENTRIES["_X"] = {"status": "met", "as_of": "2026-11-01", "recheck_days": 7}
        try:
            self.assertIsNone(recheck_overdue("_X", datetime.date(2026, 11, 8)))
            self.assertEqual(recheck_overdue("_X", datetime.date(2026, 11, 9)), 8)
        finally:
            del ENTRIES["_X"]

    # An item without a recheck interval is never due again, however old its confirmation.
    def test_no_interval_never_overdue(self):
        ENTRIES["_Y"] = {"status": "met", "as_of": "2020-01-01"}
        try:
            self.assertIsNone(recheck_overdue("_Y", datetime.date(2026, 11, 13)))
        finally:
            del ENTRIES["_Y"]


def tearDownModule():
    """After all tests, list the checks that pass but whose status is not yet met."""
    if PASSING_BUT_NOT_MET:
        print("\nnote: these checks now pass; consider updating their status: " + ", ".join(PASSING_BUT_NOT_MET))


if __name__ == "__main__":
    unittest.main()
