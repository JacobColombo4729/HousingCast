---
description: Run HousingCast review agents. /run-agent <agent> runs one; /run-agent due runs those due; /run-agent all runs every agent.
argument-hint: <agent-name> | due | all
---

Run HousingCast's agents (decision log D-090, D-091; named /run-agent so it does not clash with Claude Code's built-in /review, D-106). Argument: `$ARGUMENTS`

1. Work out which agents to run:
   - an agent name (a file in `.claude/agents/`): just that agent;
   - `due`: the agents listed by `python3 scripts/checks/agent_schedule.py --due`;
   - `all`: every agent in `config/agent_schedule.yaml`;
   - nothing: show `python3 scripts/checks/agent_schedule.py` and ask which to run.
2. Launch each agent as a subagent with its definition in `.claude/agents/<name>.md`. Reviewers
   are independent, so run them in parallel. If the mock judging panel is among them, run it last,
   after the others have written their reviews.
3. When they finish, run `python3 scripts/checks/check_reviews.py`. If a review file fails,
   ask that agent to fix its own file.
4. Report to the user: for each agent, its summary and the verdicts that differ from the item's
   current status in `docs/challenge-requirements/status.yaml`, with the evidence. Propose status
   changes, but do not edit `status.yaml` until the user agrees.

Do not change code, documentation or `status.yaml` while running the review.
