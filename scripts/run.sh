#!/usr/bin/env sh
# Start the tool: serves the dashboard on this computer and opens it in the browser
# (README command contract). Standard library only; no setup needed to run it.
#
# The challenge asks every team for three documented commands (setup, run, test) that
# a stranger can use on a fresh copy of the repository. This is the "run" command: it
# starts scripts/serve_dashboard.py, the local web server for the HousingCast dashboard,
# passing on any options (such as --port 8766 or --no-open).
#
#   bash scripts/run.sh            (or: make run)
set -eu

cd "$(dirname "$0")/.."
exec python3 scripts/serve_dashboard.py "$@"
