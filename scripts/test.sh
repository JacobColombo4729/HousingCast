#!/usr/bin/env sh
# Run the automated tests and the repository checks (README command contract).
# CI runs this script (.github/workflows/ci.yml); it exits non-zero on any failure.
#
# The challenge asks every team for three documented commands (setup, run, test). This
# is the "test" command: it runs every unit test in tests/, then the checks that keep
# the repository honest (docstrings, the data provenance table, the challenge
# requirements, locked files, AI agent reviews and the organizers' template files),
# and ends with a summary of what still needs a person. The pre-commit hook and CI
# run it too, so nothing is committed or merged while it fails.
#
#   bash scripts/test.sh           (or: make test)
set -eu

cd "$(dirname "$0")/.."

# --- Pick the Python to use ---
# $PYTHON wins if set; otherwise the project .venv from setup.sh, then the system python3.
PY="${PYTHON:-python3}"
if [ -z "${PYTHON:-}" ] && [ -x .venv/bin/python ]; then PY=.venv/bin/python; fi

# Fail early if the packages in requirements.txt (including Ruff) are missing, rather than skip tests.
if ! "$PY" -c "import yaml, openpyxl" 2>/dev/null || ! "$PY" -m ruff --version >/dev/null 2>&1; then
  echo "error: the packages in requirements.txt are not installed for $PY; run: bash scripts/setup.sh"
  exit 1
fi

# The template-guidance check (part of the challenge-requirements check) reads the
# template files as first committed, so it needs full git history. CI checks out only
# the latest commit; fetch the rest.
if [ "$(git rev-parse --is-shallow-repository 2>/dev/null || echo false)" = "true" ]; then
  git fetch --quiet --unshallow || echo "warning: could not fetch git history"
fi

# --- Run the unit tests ---
# The full log is kept for the summary at the end; only the totals are printed here.
echo "== Unit tests"
LOG="$(mktemp)"; trap 'rm -f "$LOG"' EXIT
if PYTHONPATH=src "$PY" -m unittest discover -s tests -v >"$LOG" 2>&1; then
  grep -E "^Ran |^OK|note:" "$LOG" || true
else
  cat "$LOG"; echo "Unit tests failed."; exit 1
fi

# --- Run the repository checks ---
# Each check guards one rule of the project; any failure stops the run with a non-zero exit.
# Ruff reads ruff.toml and checks that every Python docstring follows docs/standards/CODE_STYLE.md.
echo "== Docstrings (ruff.toml: PEP 257, Google style; docs/standards/CODE_STYLE.md)"
"$PY" -m ruff check --quiet . && echo "Python docstrings checked: OK"

echo "== Data provenance table (config/datasets.yaml)"
"$PY" scripts/build_provenance.py --check

echo "== Reference list (docs/references/references.yaml)"
"$PY" scripts/build_references.py --check

echo "== Challenge requirements (docs/challenge-requirements/)"
"$PY" scripts/checks/check_requirements.py --check

echo "== Locked files (config/locked_files.yaml)"
"$PY" scripts/checks/check_locked_files.py

echo "== Agent reviews (docs/reviews/)"
"$PY" scripts/checks/check_reviews.py

echo "== Starter template files (config/template_manifest.yaml)"
"$PY" scripts/checks/check_template.py

# --- Print the summary of the test run ---
# Reached only when everything passed: lists what still needs a person, the coming
# deadlines and the AI agent reviews that are due.
"$PY" scripts/checks/summarize_tests.py "$LOG"
