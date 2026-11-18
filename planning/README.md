# Planning

The team's plans for HousingCast and the record of decisions behind them. These are working documents for
the team, not challenge deliverables: the challenge requirements are in `docs/challenge-requirements/`, and
the documents written for judges are in `docs/` and `docs/guide/`.

## Where things stand

**v5 is current.** The direction was decided on November 17, 2026 (decision log D-111): Plan E, one cost
engine with policy, evidence and project views, built for any state with Arizona as the worked example.
The whole plan is in one place, [`plan_v5/plan_v5.pdf`](plan_v5/plan_v5.pdf) (source `plan_v5.tex`, laid out
like plan v4), with the analysis behind it in `plan_v5/notes/`. Plan v4 is kept unchanged as history.

## What is here

| Path | What it is | Status |
|---|---|---|
| [`decision_log.md`](decision_log.md) | Every decision, numbered and dated, with its reason; the running record across all plan versions | Current: add new entries here |
| [`claims_ledger.md`](claims_ledger.md) | Every number the model uses or plans to use, its evidence and status; a number enters the model only from here (D-124) | Current: update with any change to a number |
| [`expert_questions.md`](expert_questions.md) | The numbers most in doubt, as questions for a builder, lender, planner or economist, and checks a team member can do (D-124) | Current |
| [`plan_v5/`](plan_v5/) | The plan (`plan_v5.tex` and `plan_v5.pdf`: research, tool, delivery, schedule, risks, open decisions), and in `notes/` the direction analysis, the prompt that produced it and the data inventory; the decision is D-111 | Current |
| [`plan_v4/`](plan_v4/) | Plan v4 (`plan_v4.pdf`), its two-page research and product summaries, the research hypotheses, six addenda (`addenda/`) and dated working notes (`notes/`) | Replaced by v5 (D-111); kept unchanged as history |
| [`plan_v3/`](plan_v3/), [`plan_v2/`](plan_v2/), [`plan_v1/`](plan_v1/) | Earlier plans | History; kept unchanged |

Older plans are never edited: each new plan goes in its own folder, so the history of how the project's
thinking developed stays intact. Decisions are made in the decision log, not by editing a plan.

## How plan v5 is laid out

`planning/plan_v5/plan_v5.tex` (compiled to `plan_v5.pdf`) is the single source for the plan, with the same
parts as plan v4: Research, Tool and Delivery. `planning/plan_v5/notes/` holds dated
working notes: the November 15 direction analysis, its shorter version 2 with the prompt that produced it,
and the data inventory written by `scripts/explore/probe_data_availability.py`. A change to the plan is
made by a new entry in `decision_log.md`, then reflected in `plan_v5.tex` and its PDF rebuilt; the binding hypotheses go into
`config/preregistration.yaml` before any test of them runs.
