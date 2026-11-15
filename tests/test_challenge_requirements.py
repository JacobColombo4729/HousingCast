"""One automated test for every requirement and template-guidance item marked `ci` (D-074).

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

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
REQ_DIR = os.path.join(ROOT, "docs", "challenge-requirements")
PASSING_BUT_NOT_MET = []  # filled as tests run; printed at the end by tearDownModule

# Licences a dependency may have (LIC-3, LIC-4): permissive and OSI-approved.
PERMISSIVE = ("MIT", "BSD", "Apache", "ISC", "PSF", "Python Software Foundation", "Zlib", "Unlicense")
# Tracked files larger than this are flagged as possible embedded data (DATA-1).
LARGE_FILE_BYTES = 2_000_000
LARGE_FILE_ALLOWED = {"design/mockups/vendor/web-llm-0.2.86.js"}  # vendored library (D-048)
# AI-related code that must have tests (AVOID-5): file names, matched without their extension.
AI_CODE = ["get_ai_model.py", "serve_dashboard.py", "llm.js", "chat.js", "ai.js"]


# --- Outcomes a check can raise, besides passing ---

class Gap(Exception):
    """The requirement is not met yet."""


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
    """The requirement cannot be tested until something is built."""


# --- Helpers: statuses, files and document sections ---

def _entries():
    """Every status.yaml and template_guidance.yaml entry: {ID: entry}."""
    with open(os.path.join(REQ_DIR, "status.yaml"), encoding="utf-8") as f:
        st = {s["id"]: s for s in yaml.safe_load(f)["status"]}
    with open(os.path.join(REQ_DIR, "template_guidance.yaml"), encoding="utf-8") as f:
        st.update({e["id"]: e for e in yaml.safe_load(f)["guidance"]})
    return st


ENTRIES = _entries()
STATUS = {rid: e["status"] for rid, e in ENTRIES.items()}


def recheck_overdue(rid, today=None):
    """For an item with recheck_days: how many days since a person last confirmed it, if past due; else None."""
    e = ENTRIES.get(rid) or {}
    every = e.get("recheck_days")
    if not every:
        return None
    age = ((today or datetime.date.today()) - datetime.date.fromisoformat(str(e["as_of"]))).days
    return age if age > every else None


def read(rel):
    """The text of a repository file."""
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def exists(rel):
    """True if the repository path exists."""
    return os.path.exists(os.path.join(ROOT, rel))


def repo_files():
    """Files that are, or would be, committed: tracked plus untracked-but-not-ignored."""
    out = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=ROOT,
                         capture_output=True, text=True)
    if out.returncode != 0:
        raise Pending("git is not available")
    return [f for f in out.stdout.splitlines() if exists(f)]


def section(markdown, heading):
    """Text under a '# heading' up to the next top-level heading."""
    m = re.search(rf"^# {re.escape(heading)}\s*$(.*?)(?=^# |\Z)", markdown, re.M | re.S)
    if not m:
        raise Gap(f"section '# {heading}' is missing")
    return m.group(1)


def filled(text, what):
    """Fail if text still holds a [bracketed placeholder] (Markdown links are fine) or is empty."""
    bare = re.sub(r"\[[^\]]*\]\([^)]*\)", "", text)
    if re.search(r"\[[^\]]+\]", bare):
        raise Gap(f"{what} still has template placeholders")
    if not re.sub(r"[|\-\s]", "", bare):
        raise Gap(f"{what} is empty")


def npm_packages():
    """(package, version, licence) for every package in package-lock.json, sub-dependencies included."""
    if not exists("package-lock.json"):
        raise Gap("package-lock.json is missing; run: npm install --package-lock-only --ignore-scripts")
    lock = json.loads(read("package-lock.json"))
    return [(k.split("node_modules/")[-1], v.get("version", ""), v.get("license") or "")
            for k, v in lock.get("packages", {}).items() if k]


def vendored_mismatches():
    """Problems between package.json and the files in design/mockups/vendor/ (D-078)."""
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
    """(package, licence text) for every package in requirements.txt, from installed metadata."""
    names = [re.split(r"[=<>!~ ]", line)[0] for line in read("requirements.txt").splitlines()
             if line.strip() and not line.startswith("#")]
    result = []
    for name in names:
        try:
            meta = importlib.metadata.metadata(name)
        except importlib.metadata.PackageNotFoundError:
            raise Gap(f"{name} is not installed, so its licence cannot be checked; run scripts/setup.sh")
        text = " ".join(filter(None, [meta.get("License-Expression"), meta.get("License")]
                               + [c for c in meta.get_all("Classifier") or [] if c.startswith("License")]))
        result.append((name, text))
    return result


# --- One test per item marked ci ---

class ChallengeRequirementTests(unittest.TestCase):
    """One test per item marked `ci`, named after its ID; verify() matches the outcome to its status."""

    def verify(self, rid, check):
        """Run check() for item rid and turn its outcome into pass, skip (with the reason) or fail, by status."""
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
    # Until the model exists these raise Pending; a lambda cannot raise, so a generator's throw() does it.
    def test_SCOPE_1_results_add_up_to_the_state(self):
        self.verify("SCOPE-1", lambda: (_ for _ in ()).throw(Pending("needs the model's results")))

    def test_SCOPE_2_baseline_computed_by_tested_code(self):
        self.verify("SCOPE-2", lambda: (_ for _ in ()).throw(Pending("needs the model's baseline")))

    def test_SCOPE_3_baseline_plus_three_scenarios(self):
        self.verify("SCOPE-3", lambda: (_ for _ in ()).throw(Pending("needs the model's scenario results")))

    def test_SCOPE_4_five_year_horizon(self):
        self.verify("SCOPE-4", lambda: (_ for _ in ()).throw(Pending("needs the model's results")))

    def test_SCOPE_6_four_part_card_per_scenario(self):
        self.verify("SCOPE-6", lambda: (_ for _ in ()).throw(Pending("needs the scenario cards")))

    def test_SCN_1_adu_scenario_definition(self):
        self.verify("SCN-1", lambda: (_ for _ in ()).throw(Pending("needs the model's scenario settings")))

    def test_SCN_2_missing_middle_scenario_definition(self):
        self.verify("SCN-2", lambda: (_ for _ in ()).throw(Pending("needs the model's scenario settings")))

    def test_SCN_5_fee_benchmark_is_50000_and_cut_is_half(self):
        def check():
            pack = yaml.safe_load(read("config/states/AZ.yaml"))
            fee = [r["settings"] for r in pack.get("reforms", []) if r.get("type") == "fee_cut"]
            if not fee:
                raise Gap("no fee_cut scenario configured")
            s = fee[0]
            if s.get("benchmark_fee") != 50000 or s.get("benchmark_cut") != 0.5:
                raise Gap(f"fee settings are {s}, expected benchmark_fee 50000 and benchmark_cut 0.5")
            raise Pending("benchmark settings are correct; the scenario's effect needs the model")
        self.verify("SCN-5", check)

    def test_AVOID_4_every_result_has_a_range(self):
        self.verify("AVOID-4", lambda: (_ for _ in ()).throw(Pending("needs the model's results")))

    def test_DEL_1_tool_is_functional_not_a_mockup(self):
        self.verify("DEL-1", lambda: (_ for _ in ()).throw(Pending("needs the model wired into the dashboard")))

    def test_JUDGE_R4_assumptions_separate_from_mechanics(self):
        self.verify("JUDGE-R4", lambda: (_ for _ in ()).throw(Pending("needs config/parameters.yaml and model code")))

    def test_JUDGE_R5_core_logic_test_coverage(self):
        self.verify("JUDGE-R5", lambda: (_ for _ in ()).throw(Pending("needs the model and its tests")))

    def test_JUDGE_M4_tool_and_documents_use_the_same_numbers(self):
        self.verify("JUDGE-M4", lambda: (_ for _ in ()).throw(Pending("needs the results file")))

    def test_JUDGE_M5_tests_implement_the_stated_method(self):
        self.verify("JUDGE-M5", lambda: (_ for _ in ()).throw(Pending("needs the model and its tests")))

    # --- Licences and code ---
    def test_LIC_1_license_is_apache_2(self):
        def check():
            if not read("LICENSE").lstrip().startswith("Apache License"):
                raise Gap("LICENSE is not the Apache License 2.0")
        self.verify("LIC-1", check)

    def test_GATE_5_approved_license_present(self):
        def check():
            head = read("LICENSE")[:300]
            if "Apache License" not in head or "Version 2.0" not in head:
                raise Gap("LICENSE is not an approved licence (Apache-2.0)")
        self.verify("GATE-5", check)

    def test_LIC_2_not_applicable_because_license_is_apache(self):
        def check():
            if not read("LICENSE").lstrip().startswith("Apache License"):
                raise Gap("LICENSE is not Apache-2.0, so LIC-2 now applies")
        self.verify("LIC-2", check)

    def test_LIC_3_every_dependency_in_a_manifest(self):
        def check():
            if not exists("requirements.txt"):
                raise Gap("requirements.txt is missing")
            if not exists("package.json"):
                raise Gap("vendored JavaScript (d3, topojson-client, web-llm) is not in a manifest, so the SBOM cannot see it")
            problems = vendored_mismatches()
            if problems:
                raise Gap("package.json and the vendored files disagree: " + "; ".join(problems))
        self.verify("LIC-3", check)

    def test_LIC_4_all_dependencies_are_permissive(self):
        def check():
            bad = [f"{n} ({t or 'no licence metadata'})" for n, t in installed_licences()
                   if not any(p in t for p in PERMISSIVE) or re.search(r"\b(A?GPL|LGPL|MPL|EUPL)\b", t)]
            # Vendored JavaScript: licences recorded by npm in package-lock.json (D-078).
            bad += [f"{n} {v} ({t or 'no licence recorded'})" for n, v, t in npm_packages()
                    if not any(p in t for p in PERMISSIVE) or re.search(r"\b(A?GPL|LGPL|MPL|EUPL)\b", t)]
            if bad:
                raise Gap("not clearly permissive: " + ", ".join(bad))
        self.verify("LIC-4", check)

    def test_AVOID_3_no_paid_or_closed_dependencies(self):
        def check():
            bad = [n for n, t in installed_licences() if not any(p in t for p in PERMISSIVE)]
            if bad:
                raise Gap("packages without a permissive licence: " + ", ".join(bad))
            if re.search(r"(?i)api[_-]?key|apikey|token=", read("scripts/get_data.sh")):
                raise Gap("scripts/get_data.sh appears to use an API key")
        self.verify("AVOID-3", check)

    def test_LIC_5_licence_exceptions_summarized_in_disclosures(self):
        self.verify("LIC-5", lambda: filled(section(read("docs/DISCLOSURES.md"), "Dependency Licenses"),
                                            "Disclosures: Dependency Licenses"))

    def test_LEGAL_3_third_party_items_licensed_and_disclosed(self):
        def check():
            text = read("docs/DISCLOSURES.md")
            for h in ("Dependency Licenses", "Generated or Copied Code"):
                filled(section(text, h), f"Disclosures: {h}")
            raise AtFreeze("filled in; compare Dependency Licenses with the exported SBOM (DEL-7), and summarize any exceptions (LIC-5)")
        self.verify("LEGAL-3", check)

    def test_PROC_4_only_memory_safe_languages(self):
        def check():
            code = {".py", ".js", ".sh", ".bat", ".command", ".html", ".css"}
            other = {".c", ".cc", ".cpp", ".h", ".hpp", ".asm", ".s", ".m", ".mm"}
            bad = [f for f in repo_files() if os.path.splitext(f)[1].lower() in other]
            if bad:
                raise Gap("source in a language that is not memory-safe: " + ", ".join(bad))
            if not any(os.path.splitext(f)[1] in code for f in repo_files()):
                raise Gap("no source files found")
        self.verify("PROC-4", check)

    def test_AVOID_5_ai_code_has_tests(self):
        def check():
            tests = " ".join(read(os.path.join("tests", f)) for f in os.listdir(os.path.join(ROOT, "tests"))
                             if f.endswith(".py") and f != os.path.basename(__file__))
            untested = [name for name in AI_CODE if name.rsplit(".", 1)[0] not in tests]
            if untested:
                raise Gap("AI-related code without tests: " + ", ".join(untested))
        self.verify("AVOID-5", check)

    # --- Data ---
    def test_DATA_1_no_large_source_datasets_committed(self):
        def check():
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
            if "us-atlas" in read("design/mockups/vendor/README.md"):
                raise Gap("map boundaries come from us-atlas, a third-party repackaging of Census files (D-051 follow-up)")
        self.verify("DATA-1", check)

    def test_DATA_2_every_dataset_has_a_provenance_row(self):
        self.verify("DATA-2", lambda: filled(section(read("docs/DATA_PROVENANCE.md"), "Dataset Inventory"),
                                             "Data Provenance: Dataset Inventory"))

    def test_JUDGE_T3_data_sources_retrievable(self):
        def check():
            script = read("scripts/get_data.sh")
            if re.search(r"\bhttp://", script):
                raise Gap("scripts/get_data.sh downloads over plain http")
            if "download_log" not in script:
                raise Gap("scripts/get_data.sh does not log what it downloads")
            filled(section(read("docs/DATA_PROVENANCE.md"), "Known Limitations"), "Data Provenance: Known Limitations")
        self.verify("JUDGE-T3", check)

    def test_TG_16_only_small_samples_in_data(self):
        def check():
            files = [f for f in repo_files() if f.startswith("data/sample/")]
            big = [f for f in files if os.path.getsize(os.path.join(ROOT, f)) > 200_000]
            if big:
                raise Gap("data/sample/ holds large files: " + ", ".join(big))
        self.verify("TG-16", check)

    def test_TG_17_provenance_inventory_filled_in(self):
        self.verify("TG-17", lambda: filled(section(read("docs/DATA_PROVENANCE.md"), "Dataset Inventory"),
                                            "Data Provenance: Dataset Inventory"))

    # --- Disclosures ---
    def test_DISC_1_ai_coding_tools_disclosed(self):
        self.verify("DISC-1", lambda: filled(section(read("docs/DISCLOSURES.md"), "AI-Assisted Code Generation"),
                                             "Disclosures: AI-Assisted Code Generation"))

    def test_DISC_2_pretrained_models_disclosed(self):
        self.verify("DISC-2", lambda: filled(section(read("docs/DISCLOSURES.md"), "Pretrained Models, Weights, and Embeddings"),
                                             "Disclosures: Pretrained Models"))

    def test_DISC_3_external_services_disclosed(self):
        self.verify("DISC-3", lambda: filled(section(read("docs/DISCLOSURES.md"), "External APIs and Hosted Services"),
                                             "Disclosures: External APIs and Hosted Services"))

    def test_DISC_4_third_party_code_and_data_disclosed(self):
        def check():
            text = read("docs/DISCLOSURES.md")
            for h in ("Dependency Licenses", "Generated or Copied Code"):
                filled(section(text, h), f"Disclosures: {h}")
        self.verify("DISC-4", check)

    # --- Eligibility gates ---
    def test_GATE_1_documented_setup_run_and_test(self):
        def check():
            readme = read("README.md")
            for step, script in (("Setup", "setup.sh"), ("Run", "run.sh"), ("Test", "test.sh")):
                if not re.search(rf"^\|\s*{step}\s*\|\s*`bash scripts/{script}`", readme, re.M):
                    raise Gap(f"README command contract has no '{step}: bash scripts/{script}' row")
                if not os.access(os.path.join(ROOT, "scripts", script), os.X_OK):
                    raise Gap(f"scripts/{script} is missing or not executable")
            raise YouCheck("commands documented and scripts present; met once CI passes on GitHub")
        self.verify("GATE-1", check)

    def test_GATE_2_automated_tests_with_a_documented_command(self):
        def check():
            tests = [f for f in os.listdir(os.path.join(ROOT, "tests")) if f.startswith("test_") and f.endswith(".py")]
            if len(tests) < 2:
                raise Gap("too few test files")
            if "scripts/test.sh" not in read(".github/workflows/ci.yml"):
                raise Gap("CI does not run scripts/test.sh")
            raise Pending("tests and CI in place; tests of the model's core logic come with the model")
        self.verify("GATE-2", check)

    def test_GATE_3_no_committed_secrets(self):
        def check():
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

    def test_GATE_4_codeql_and_dependabot_configured(self):
        def check():
            codeql, dependabot = read(".github/workflows/codeql.yml"), read(".github/dependabot.yml")
            for lang in ("python", "javascript-typescript"):
                if f'"{lang}"' not in codeql:
                    raise Gap(f"CodeQL does not scan {lang}")
            for eco in ("github-actions", "pip", "npm"):
                if not re.search(rf'^\s*- package-ecosystem: "{eco}"', dependabot, re.M):
                    raise Gap(f"Dependabot does not watch {eco}")
            raise OncePublic("files configured; confirm CodeQL runs clean and the Security tab shows no critical or high CodeQL or Dependabot alerts")
        self.verify("GATE-4", check)

    def test_GATE_6_repository_is_public(self):
        def check():
            raise OncePublic("make the repository public (Settings, General, Danger Zone), around 2026-12-07 and after the PROC-6 review (D-073)")
        self.verify("GATE-6", check)

    def test_GATE_7_dependency_manifests_for_the_sbom(self):
        def check():
            missing = [m for m in ("requirements.txt", "package.json", "package-lock.json") if not exists(m)]
            if missing:
                raise Gap("missing dependency manifests: " + ", ".join(missing))
            raise YouCheck("manifests in place; open Insights, Dependency graph on GitHub and confirm it lists the packages from requirements.txt and package.json")
        self.verify("GATE-7", check)

    # --- Deliverables ---
    def test_DEL_2_slide_deck_at_most_30_slides(self):
        self.verify("DEL-2", lambda: (_ for _ in ()).throw(Pending("the slide deck is not made yet")))

    def test_DEL_4_model_and_assumptions_overview(self):
        def check():
            text = read("docs/MODEL_AND_ASSUMPTIONS.md")
            for h in ("Purpose and Scope", "Core Assumptions and Their Rationale", "Data Sources and Cleaning Steps",
                      "Methodological Approach", "Limitations and Known Edge Cases", "Sensitivity Notes",
                      "Intended Users and Appropriate Use Cases"):
                filled(section(text, h), f"Model & Assumptions: {h}")
            if len(text.split()) > 12_500:  # about 25 single-spaced pages
                raise Gap("longer than about 25 single-spaced pages")
        self.verify("DEL-4", check)

    def test_DEL_5_documentation_to_operate_the_tool(self):
        def check():
            readme = read("README.md")
            filled(readme.split("## Command contract")[0], "README (title and description)")
        self.verify("DEL-5", check)

    def test_DEL_7_sbom_exported_for_the_submission(self):
        def check():
            if not (exists("requirements.txt") and exists("package-lock.json")):
                raise Gap("dependency manifests are missing, so the SBOM would be incomplete (GATE-7)")
            note = ""
            sbom_file = next((n for n in ("sbom.json", "SBOM.json") if exists(n)), None)
            if sbom_file:  # a local, git-ignored export; never present in CI
                sys.path.insert(0, os.path.join(ROOT, "scripts", "checks"))
                import check_sbom
                with open(os.path.join(ROOT, sbom_file), encoding="utf-8") as f:
                    missing, extra = check_sbom.compare(check_sbom.manifest_packages(),
                                                        check_sbom.sbom_packages(json.load(f)))
                note = (f" (your local {sbom_file} matches the manifests)" if not (missing or extra)
                        else f" (your local {sbom_file} is out of date: {len(missing)} missing, {len(extra)} extra; "
                             "python3 scripts/checks/check_sbom.py lists them)")
            raise AtFreeze("export the SBOM (Insights, Dependency graph, Export SBOM) for the submission" + note
                           + "; export again only if a dependency changes after the freeze")
        self.verify("DEL-7", check)

    def test_DEL_6_policy_scenario_comparison(self):
        def check():
            text = read("docs/POLICY_SCENARIO_COMPARISON.md")
            for h in ("Scenarios Addressed", "Ranking of Results", "What Drives the Differences",
                      "Which Assumptions Matter Most", "What the Tool Cannot Say"):
                filled(section(text, h), f"Policy Scenario Comparison: {h}")
            if len(text.split()) > 2_000:  # about 4 single-spaced pages
                raise Gap("longer than about 4 single-spaced pages")
        self.verify("DEL-6", check)

    # --- Other requirements ---
    def test_PROC_6_no_confidential_or_third_party_material(self):
        def check():
            files = repo_files()
            bad = [f for f in files if f.startswith(("materials/", "private/", "docs/references/", "docs/challenge-requirements/source/"))
                   and f != "docs/references/REFERENCES.md"
                   or f.endswith(".zip") or (f.endswith(".pdf") and not f.startswith("planning/"))]
            if bad:
                raise Gap("third-party or confidential files would be committed: " + ", ".join(bad))
            raise BeforePublic("review done 2026-11-13; before going public, re-run gitleaks over the full history "
                               "and check what was committed since")
        self.verify("PROC-6", check)

    def test_LEGAL_11_challenge_documents_unchanged(self):
        def check():
            req = yaml.safe_load(read("docs/challenge-requirements/challenge_requirements.yaml"))
            for doc in req["documents"]:
                path = os.path.join(ROOT, doc["local_copy"])
                if not os.path.exists(path):
                    raise Pending("the challenge PDFs are not on this machine (expected in CI)")
                with open(path, "rb") as fh:
                    digest = hashlib.sha256(fh.read()).hexdigest()
                if digest != doc["sha256"]:
                    raise Gap(f"{doc['key']} PDF differs from the pinned version")
            raise YouCheck("local PDFs match; compare the live Official Rules and Handbook pages with them")
        self.verify("LEGAL-11", check)

    def test_JUDGE_R1_license_and_rationale_in_readme(self):
        def check():
            readme = read("README.md")
            if "Apache License 2.0" not in readme or "patent grant" not in readme:
                raise Gap("README does not state the licence and why it was chosen")
        self.verify("JUDGE-R1", check)

    def test_JUDGE_R6_single_command_setup_and_ci(self):
        def check():
            if not re.search(r"^\|\s*Setup\s*\|\s*`bash scripts/setup.sh`", read("README.md"), re.M):
                raise Gap("README has no single setup command")
            if not exists(".github/workflows/ci.yml"):
                raise Gap("no CI configuration")
        self.verify("JUDGE-R6", check)

    def test_JUDGE_R7_dependencies_pinned_and_watched(self):
        def check():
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

    def test_JUDGE_U4_dashboard_server_starts_and_responds(self):
        def check():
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
            finally:
                proc.terminate()
                proc.wait(timeout=5)
            raise Pending("the server starts and answers; dashboard responsiveness with real results is checked once the model exists")
        self.verify("JUDGE-U4", check)

    # --- Template guidance ---
    def test_TG_6_dependabot_watches_python_packages(self):
        def check():
            if not re.search(r'^\s*- package-ecosystem: "pip"', read(".github/dependabot.yml"), re.M):
                raise Gap("no pip block in .github/dependabot.yml")
        self.verify("TG-6", check)

    # --- .github/copilot-instructions.md rules (D-092) ---
    def test_TG_37_readme_contract_matches_the_scripts(self):
        def check():
            readme = read("README.md")
            for step, script in (("Setup", "setup.sh"), ("Run", "run.sh"), ("Test", "test.sh")):
                if not re.search(rf"\|\s*{step}\s*\|\s*`bash scripts/{script}`", readme):
                    raise Gap(f"README command contract has no {step} row for scripts/{script}")
            if "requirements.txt" not in read("scripts/setup.sh"):
                raise Gap("scripts/setup.sh does not install from requirements.txt, so new dependencies would be missed")
        self.verify("TG-37", check)

    def test_TG_38_core_logic_has_tests(self):
        def check():
            if "unittest" not in read("scripts/test.sh"):
                raise Gap("scripts/test.sh does not run the tests")
            raise Pending("tests run on every clean checkout; tests of the model's core logic come with the model")
        self.verify("TG-38", check)

    def test_TG_39_env_ignored_and_example_present(self):
        def check():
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

    def test_TG_41_no_datasets_committed_and_provenance_documented(self):
        def check():
            files = repo_files()
            data = [f for f in files if f.startswith("data/") and f not in
                    ("data/README.md", "data/DATA_SOURCES.md") and not f.startswith("data/sample/")]
            big = [f for f in files if f not in LARGE_FILE_ALLOWED
                   and os.path.getsize(os.path.join(ROOT, f)) > LARGE_FILE_BYTES]
            if data or big:
                raise Gap("datasets or large files committed: " + ", ".join((data + big)[:5]))
            filled(section(read("docs/DATA_PROVENANCE.md"), "Dataset Inventory"), "Data Provenance: Dataset Inventory")
        self.verify("TG-41", check)

    def test_TG_42_license_unchanged(self):
        def check():
            if not read("LICENSE").lstrip().startswith("Apache License"):
                raise Gap("LICENSE is no longer the Apache License 2.0")
        self.verify("TG-42", check)

    def test_TG_43_no_copyleft_or_unknown_licences(self):
        def check():
            bad = [f"{n} ({t or 'no licence metadata'})" for n, t in installed_licences()
                   if not any(p in t for p in PERMISSIVE) or re.search(r"\b(A?GPL|LGPL|MPL|EUPL)\b", t)]
            bad += [f"{n} {v} ({t or 'no licence recorded'})" for n, v, t in npm_packages()
                    if not any(p in t for p in PERMISSIVE) or re.search(r"\b(A?GPL|LGPL|MPL|EUPL)\b", t)]
            if bad:
                raise Gap("not clearly permissive: " + ", ".join(bad))
        self.verify("TG-43", check)

    def test_TG_44_copied_code_recorded(self):
        def check():
            if not exists("NOTICE"):
                raise Gap("NOTICE is missing")
            filled(section(read("docs/DISCLOSURES.md"), "Generated or Copied Code"),
                   "Disclosures: Generated or Copied Code")
        self.verify("TG-44", check)

    def test_TG_9_ci_runs_the_script_trio(self):
        def check():
            ci = read(".github/workflows/ci.yml")
            for s in ("scripts/setup.sh", "scripts/test.sh"):
                if s not in ci or not exists(s):
                    raise Gap(f"CI does not run {s}, or it is missing")
            raise YouCheck("configured; met once the workflow passes on GitHub")
        self.verify("TG-9", check)

    def test_TG_10_readme_command_contract_filled_in(self):
        def check():
            block = read("README.md").split("## Command contract")[1].split("\n## ")[0]
            rows = [l for l in block.splitlines() if re.match(r"^\|\s*(Setup|Run|Test)\s*\|", l)]
            if len(rows) != 3:
                raise Gap("README command contract does not have Setup, Run and Test rows")
            filled("\n".join(rows), "README command contract")
        self.verify("TG-10", check)


# --- Re-check intervals and the closing note ---

class RecheckTests(unittest.TestCase):
    """recheck_overdue: an item a person confirmed is due again only after recheck_days."""

    def test_overdue_only_after_the_interval(self):
        ENTRIES["_X"] = {"status": "met", "as_of": "2026-11-01", "recheck_days": 7}
        try:
            self.assertIsNone(recheck_overdue("_X", datetime.date(2026, 11, 8)))
            self.assertEqual(recheck_overdue("_X", datetime.date(2026, 11, 9)), 8)
        finally:
            del ENTRIES["_X"]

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
