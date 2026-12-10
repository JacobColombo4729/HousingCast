#!/usr/bin/env bash
# Build every state without a state pack, roughly, from national data (data/raw/), for the Simulator.
#
# Background: Arizona has a state pack (config/states/), which adds what state law
# already allows. Every other state runs from national data alone, assuming no current ADU or 2-6
# home law (config/states/DEFAULT.yaml), so its ADU and 2-6 home results are an upper bound where
# state law already allows some of either. This writes design/mockups/v5/data/rough/: each state's
# map, permits and baseline (state_<ab>.js) and its scenario results (<AB>.js). The files are
# committed with the repository; the page loads one only when its state is picked. States run in small batches so each
# step stays short. Run scripts/get_data.sh first.
#
# Usage:
#   scripts/build_rough_states.sh            # every state without a pack
#   STATES="TX CA" scripts/build_rough_states.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export PYTHONPATH=src   # the scripts import housing_model from src/, as scripts/rebuild.sh does
ALL="$(PYTHONPATH=src python3 -c 'from housing_model import settings; from housing_model.ingest.census_geography import STATES; print(" ".join(a for a in sorted(STATES) if a not in settings.available_states()))')"
STATES="${STATES:-$ALL}"
set -- $STATES
while [ "$#" -gt 0 ]; do
  batch=""
  for _ in 1 2 3 4 5 6 7 8; do [ "$#" -gt 0 ] || break; batch="${batch:+$batch,}$1"; shift; done
  echo "== $batch"
  HOUSINGCAST_STATES="$batch" python3 design/export_scenarios.py
  HOUSINGCAST_STATES="$batch" python3 design/build_dashboard_data.py data/raw/us_atlas
done
