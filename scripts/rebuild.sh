#!/usr/bin/env bash
# Rebuild every number from one model run (review M3): after any change to the model, its inputs or its data, run
# this once and commit what it writes.
#
# In order: the engine's code from notebook 12 (src/housing_model/assemble.py), the model's results
# (design/mockups/v5/data/scenarios.js), the site's data (site.js, state_az.js), the written deliverables (docs/ from
# docs/templates/) and every other state from national data (data/rough/, committed). Every one carries the same run stamp (date and commit), shown at the
# foot of every page; tests/test_one_run.py fails if they differ or if a document was not rebuilt.
#
# Usage:
#   scripts/rebuild.sh                  # Arizona, the documents and every other state (several minutes)
#   scripts/rebuild.sh --arizona-only   # Arizona and the documents only (about a minute), for quick checks while working;
#                                       # run the full rebuild before committing a model change
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export PYTHONPATH=src
python3 scripts/explore/gen_assemble.py
python3 design/export_scenarios.py
python3 design/build_dashboard_data.py data/raw/us_atlas
python3 scripts/build_docs.py
python3 scripts/audit_tests.py --save   # the Audit tab's list of tests
if [ "${1:-}" != "--arizona-only" ]; then
  bash scripts/build_rough_states.sh
fi
echo "Rebuilt from one run. Check: python3 -m unittest tests.test_one_run"
