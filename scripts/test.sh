#!/usr/bin/env sh
# Run the automated tests and the repository checks (README command contract).
# CI runs this script (.github/workflows/ci.yml); it exits non-zero on any failure.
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

# The template-guidance check reads the template files as first committed, so it
# needs full git history. CI checks out only the latest commit; fetch the rest.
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

echo "== Challenge requirements (docs/challenge-requirements/)"
"$PY" scripts/checks/check_requirements.py --check

echo "== Locked files (config/locked_files.yaml)"
"$PY" scripts/checks/check_locked_files.py

echo "== Agent reviews (docs/reviews/)"
"$PY" scripts/checks/check_reviews.py

echo "== Starter template files (config/template_manifest.yaml)"
"$PY" scripts/checks/check_template.py

# --- Print the summary of the test run ---
"$PY" scripts/checks/summarize_tests.py "$LOG"
