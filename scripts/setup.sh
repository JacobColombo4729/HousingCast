#!/usr/bin/env sh
# Install dependencies and prepare the environment (README command contract).
# CI runs this script (.github/workflows/ci.yml). Requires Python 3.10 or later.
set -eu

cd "$(dirname "$0")/.."

# A project-local virtual environment, so nothing is installed system-wide.
python3 -m venv .venv
.venv/bin/python -m pip install --quiet --upgrade pip
.venv/bin/python -m pip install --quiet -r requirements.txt

echo "Setup complete. Packages are in .venv/ (see requirements.txt)."
