# Agent reviews

AI reviewer agents (defined in `.claude/agents/`) check the requirements marked `agent` in
`docs/challenge-requirements/status.yaml`. Each requirement names its reviewer in the `reviewer`
field. Decision log D-090.

## When agents run

`config/agent_schedule.yaml` says when each agent is due: when a file it watches has changed since
the commit its last review covered, when its last review is older than its maximum age, or when a
milestone has passed (D-091). Every test run shows which are due under AGENT REVIEWS, and
`python3 scripts/checks/agent_schedule.py` lists them. Nothing runs on its own: run them by hand.

- One agent: `/run-agent methods-reviewer` in Claude Code, or ask Claude "run the methods-reviewer agent".
- Every agent that is due: `/run-agent due`.
- The whole suite: `/run-agent all` (recommended at the December 1 review and the December 10 freeze).

## How a review runs

Each agent:

1. reads its requirements from `status.yaml` (entries whose `reviewer` is its name) and quotes
   each one word for word from `docs/challenge-requirements/challenge_requirements.yaml`;
2. reads the repository files that bear on them;
3. writes one file, `docs/reviews/<YYYY-MM-DD>/<agent-name>.yaml`, and changes nothing else.

Agents never change `status.yaml`. A person reads the review and updates the statuses. For an
item checked by `agent` only, the agent's verdict plus a person's approval of the pull request
is enough to mark it met.

## Review file format

`scripts/checks/check_reviews.py` checks every review file on each test run.

```yaml
reviewer: methods-reviewer          # must match the file name and a file in .claude/agents/
date: 2026-11-14                    # must match the folder name
commit: 54e1d8f                     # the commit reviewed (git rev-parse --short HEAD)
summary: >-
  Two or three sentences: the overall state and the most important fix.
items:
  - id: SCN-1                       # must be assigned to this reviewer in status.yaml
    verdict: partly                 # meets | partly | does_not_meet | cannot_assess
    evidence:                       # files (and lines) the verdict rests on
      - docs/MODEL_AND_ASSUMPTIONS.md:12
    reasoning: >-
      Why, in one to three sentences, tied to the requirement's own words.
    fixes:                          # concrete next steps; empty when the verdict is meets
      - State the ADU take-up assumption and its source.
```

Every item assigned to the reviewer appears once. `cannot_assess` is for work not built yet
(say what is missing in `reasoning`).

## Proposals format (the distiller)

The distiller proposes and a person decides (D-094). Its summary opens with the purpose map (what each
area, folder and file is for, one sentence each); then proposals, ranked by value. Format 2 (D-095)
adds `essence`, `principles` (IDs from `docs/standards/DESIGN_PRINCIPLES.md`), `axis` for additions and syntheses,
and `references` for anything that moves, merges, renames or goes.

```yaml
reviewer: distiller
date: 2026-11-14
commit: 54e1d8f
format: 2
summary: >-
  Purpose map: what each area, folder and file is for, one sentence each. Then the overall picture.
proposals:
  - id: S1
    title: One loader for the state settings
    concept: What this part of the project is doing, in plain words.
    files: [src/housing_model/ingest/adu_permits.py, scripts/fetch_az_adu_permits.py]
    change: synthesize             # cut | merge | synthesize | restructure | rename | rewrite | add
    essence: Every caller loads a state's settings the same way, in one place.
    principles: [DP-3, DP-4]       # IDs from docs/standards/DESIGN_PRINCIPLES.md
    axis: state                    # add/synthesize: state | dataset | scenario | year | outcome | none
    references:                    # cut/merge/synthesize/restructure/rename: every file that mentions it
      - design/build_mockup_data.py
    proposal: What to do.
    why_simpler: What becomes simpler, and for whom (a judge, a teammate, the code).
    what_it_costs: What the current form buys and what would be lost or must be kept.
    risk: low                      # low | medium | high
    protects: [JUDGE-R4]           # requirement IDs, tests or decisions it must keep satisfied
    decision: "pending"            # "pending" | "yes" | "no" | "later", quoted (set by a person)
```

## Changes format (the commenter)

The commenter edits comments and docstrings only (D-094), commits to `main` (D-100) and records what it did.

```yaml
reviewer: commenter
date: 2026-11-14
commit: 54e1d8f                    # the commit it started from
branch: chore/comments-2026-11-14   # optional: only if it worked on a branch
summary: >-
  What was evened out across the codebase.
changes:
  - file: scripts/checks/check_sbom.py
    what: Added section markers; shortened two docstrings that restated the code.
questions:                          # optional: places where the code's purpose was unclear
  - scripts/get_data.sh:40 why is the gazetteer downloaded twice?
```
