#!/usr/bin/env sh
# Start the tool: serves the dashboard on this computer and opens it in the browser
# (README command contract). Standard library only; no setup needed to run it.
set -eu

cd "$(dirname "$0")/.."
exec python3 scripts/serve_dashboard.py "$@"
