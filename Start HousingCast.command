#!/bin/bash
# Double-click to start the HousingCast dashboard on this computer (macOS; D-050).
# It runs scripts/serve_dashboard.py, which opens the dashboard in your browser and keeps
# everything on this computer. Close this window (or press Ctrl+C) to stop it.
cd "${0%/*}" || exit 1
if ! command -v python3 >/dev/null 2>&1 || ! python3 -c "import sys; sys.exit(sys.version_info < (3, 8))" 2>/dev/null; then
  echo "HousingCast needs Python 3.8 or newer."
  echo "Install it from https://www.python.org/downloads/ (or run: xcode-select --install), then double-click this file again."
  read -r -p "Press Return to close."
  exit 1
fi
python3 scripts/serve_dashboard.py
status=$?
if [ $status -ne 0 ]; then read -r -p "Press Return to close."; fi
exit $status
