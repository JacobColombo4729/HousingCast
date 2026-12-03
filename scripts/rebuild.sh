#!/usr/bin/env bash
# Rebuild every number from one model run (review M3): after any change to the model, its inputs or its data, run
# this once and commit what it writes.
#
# In order: the engine's code from notebook 12 (src/housing_model/assemble.py), the model's results
# (design/mockups/v5/data/scenarios.js), the site's data (site.js, state_az.js), New Mexico as the national-data
# example that ships (data/rough/NM.js, state_nm.js; D-169) and the written
# deliverables (docs/ from docs/templates/). Every one carries the same run stamp (date and commit), shown at the
# foot of every page; tests/test_one_run.py fails if they differ or if a document was not rebuilt.
#
# Usage:
#   scripts/rebuild.sh            # Arizona, New Mexico (national data) and the documents (about a minute)
#   scripts/rebuild.sh --rough    # also every other state, from national data (several minutes; git-ignored files)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export PYTHONPATH=src
python3 scripts/explore/gen_assemble.py
python3 design/export_scenarios.py
python3 design/build_dashboard_data.py data/raw/us_atlas
# New Mexico, the national-data state that ships with the repository (D-169), from the same run.
HOUSINGCAST_STATES=NM python3 design/export_scenarios.py
HOUSINGCAST_STATES=NM python3 design/build_dashboard_data.py data/raw/us_atlas
python3 scripts/build_docs.py
if [ "${1:-}" = "--rough" ]; then
  bash scripts/build_rough_states.sh
fi
echo "Rebuilt from one run. Check: python3 -m unittest tests.test_one_run"
