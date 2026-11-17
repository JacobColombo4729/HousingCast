# Planning

The team's plans for HousingCast and the record of decisions behind them. These are working documents for
the team, not challenge deliverables: the challenge requirements are in `docs/challenge-requirements/`, and
the documents written for judges are in `docs/` and `docs/guide/`.

## Where things stand

**v5 is current.** The direction was decided on November 17, 2026 (decision log D-111): Plan E, one cost
engine with policy, evidence and project views, built for any state with Arizona as the worked example.
Plan v5 is that decision plus the analysis behind it in `plan_v5/notes/`; the team chose to build rather
than write a long plan document. Plan v4 is kept unchanged as history.

## What is here

| Path | What it is | Status |
|---|---|---|
| [`decision_log.md`](decision_log.md) | Every decision, numbered and dated, with its reason; the running record across all plan versions | Current: add new entries here |
| [`plan_v5/`](plan_v5/) | The direction analysis (drift check, data probe, tool proposal), the prompt that produced it, and the data inventory, in `notes/`; the decision is D-111 | Current |
| [`plan_v4/`](plan_v4/) | Plan v4 (`plan_v4.pdf`), its two-page research and product summaries, the research hypotheses, six addenda (`addenda/`) and dated working notes (`notes/`) | Replaced by v5 (D-111); kept unchanged as history |
| [`plan_v3/`](plan_v3/), [`plan_v2/`](plan_v2/), [`plan_v1/`](plan_v1/) | Earlier plans | History; kept unchanged |

Older plans are never edited: each new plan goes in its own folder, so the history of how the project's
thinking developed stays intact. Decisions are made in the decision log, not by editing a plan.

## How plan v5 is laid out

`planning/plan_v5/notes/` holds dated working notes: the November 15 direction analysis, its shorter
version 2 with the prompt that produced it, and the data inventory written by
`scripts/explore/probe_data_availability.py`. A one-page summary of the plan may be added in
`plan_v5/`; decisions go into `decision_log.md`, and the binding hypotheses into
`config/preregistration.yaml` before any test of them runs.
