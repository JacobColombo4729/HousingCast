#!/usr/bin/env sh
# Install dependencies and prepare the environment (README command contract).
# CI runs this script (.github/workflows/ci.yml). Requires Python 3.10 or later.
#
# The challenge asks every team for three documented commands (setup, run, test) that
# a stranger can use on a fresh copy of the repository. This is the "setup" command: it
# installs the outside Python packages pinned in requirements.txt (such as PyYAML and
# Ruff) into a private folder, .venv/, which scripts/test.sh then uses. Needs internet.
#
#   bash scripts/setup.sh          (or: make setup)
set -eu

cd "$(dirname "$0")/.."

# A project-local virtual environment, so nothing is installed system-wide.
# --clear rebuilds it, so a .venv made on another machine or Python is replaced.
python3 -m venv --clear .venv
.venv/bin/python -m pip install --quiet --upgrade pip
.venv/bin/python -m pip install --quiet -r requirements.txt

echo "Setup complete. Packages are in .venv/ (see requirements.txt)."
