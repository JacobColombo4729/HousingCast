#!/usr/bin/env sh
# Run every analysis notebook top to bottom and save its outputs, tables and figures included
# (scripts/run_notebooks.py). Pass notebook numbers to run only some: bash scripts/run_notebooks.sh 05 12
set -eu
cd "$(dirname "$0")/.."
PY="${PYTHON:-python3}"
if [ -z "${PYTHON:-}" ] && [ -x .venv/bin/python ]; then PY=.venv/bin/python; fi
"$PY" scripts/run_notebooks.py "$@"
