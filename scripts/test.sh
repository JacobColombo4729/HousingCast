#!/usr/bin/env sh
# Run the automated tests and the repository checks (README command contract).
# CI runs this script (.github/workflows/ci.yml); it exits non-zero on any failure.
set -eu

cd "$(dirname "$0")/.."

PY=python3
if [ -x .venv/bin/python ]; then PY=.venv/bin/python; fi

# The template-guidance check reads the template files as first committed, so it
# needs full git history. CI checks out only the latest commit; fetch the rest.
if [ "$(git rev-parse --is-shallow-repository 2>/dev/null || echo false)" = "true" ]; then
  git fetch --quiet --unshallow || echo "warning: could not fetch git history"
fi

echo "== Unit tests"
PYTHONPATH=src "$PY" -m unittest discover -s tests

echo "== Challenge requirements (docs/challenge-requirements/)"
"$PY" scripts/check_requirements.py --check

echo "== Locked files (config/locked_files.yaml)"
"$PY" scripts/check_locked_files.py

echo "== Starter template files (config/template_manifest.yaml)"
"$PY" scripts/check_template.py

echo "All tests and checks passed."
