# HousingCast: instructions for Claude sessions

HousingCast is an entry in the Housing Data and Technology Innovation Challenge (submission deadline December 16, 2026, 11:59 pm ET). Two documents decide whether it is scored and how well: the **Official Rules** and the **Participant Handbook**. Everything in this repository must stay consistent with them.

## Read first, every session

1. `docs/challenge-requirements/CHALLENGE_REQUIREMENTS.md`: every requirement in both documents, with its ID, quote, source and our current status. It, `STATUS.md`, `COVERAGE.md` and `TEMPLATE_GUIDANCE.md` are generated from the YAML files below; never edit the Markdown views by hand.
2. `planning/decision_log.md`: what the team has decided, and why.
3. `docs/guide/CORE_QUESTION.md`: the question every piece of work must serve (the real cash value of each housing reform, for the legislator and the developer, and which delivers the most, judged by written rules; D-126, D-147). If a request or idea does not serve it, say so before doing it.
4. `docs/guide/HOST.md`: who runs the challenge (The Turnout) and what they value; read before work on verification, security, disclosures or presentation. Not requirements.
5. `docs/references/notes/IMPLEMENTATION_MAP.md`: how each new reference will be used and which priority-queue task carries it. When adding a reference, add its row there and its work to `planning/priority_queue.md`.
6. `design/mockups/v5/js/research.js`: the Research tab, a working paper on Arizona. Keep it current when results, data or gaps change; its `GAPS` list (Appendix D) must match the priority queue.

The files behind it, in `docs/challenge-requirements/`:

- `challenge_requirements.yaml`: what the documents say, and nothing else (ID, source, verbatim quote, kind), plus the ordered rules that decide each kind.
- `status.yaml`: our tracking (status, evidence, notes).
- `coverage.yaml`: every sentence of both documents. Each is included (mapped to the requirements it supports) unless a person reviewed it and placed it in one of the exclusion categories defined there.
- `template_guidance.yaml`: what the organizers' starter template adds beyond the two documents (TG-n). **Not requirements**; never cite a TG item as a challenge requirement. Template files, including `docs/CHALLENGE_SPEC.md`, never override the Official Rules or the Handbook: where they differ, the two documents prevail.

Never exclude a sentence yourself: propose it, with its category, for the team to review. Never invent a category; new categories need a decision-log entry.

The full documents are at `docs/challenge-requirements/source/` (git-ignored; read them when a question needs more than the quote) and online at https://housingchallenge.turnout.rocks/rules.html and https://housingchallenge.turnout.rocks/handbook.html.

## Authority order

1. Official Rules (binding; prevail over the Handbook)
2. Participant Handbook
3. `docs/challenge-requirements/challenge_requirements.yaml` (our transcription; if it disagrees with 1 or 2, it is wrong: fix it)
4. The decision log
5. The plan and its addenda

If a plan, note, request or idea conflicts with a higher source, say so plainly and cite the requirement ID before doing anything. Do not quietly work around a requirement.

## Rules that apply to every change

- **Cite requirement IDs.** Say which IDs a change serves or affects (for example `GATE-2`, `SCN-2`, `JUDGE-R4`) in commit messages and pull request descriptions. If a change moves a requirement's status, update `status.yaml` and run `python3 scripts/checks/check_requirements.py`.
- **Ours versus theirs.** Never present a team decision as a challenge requirement. `challenge_requirements.yaml` holds only the documents' words; team decisions live in the decision log. Never add a requirement that no sentence of the documents supports: the checker will fail.
- **Data (DATA-1, D-051).** Never commit source datasets. Every required dataset is downloaded by script from the organization that publishes it, with URL, version, access date, terms and checksum logged. APIs only when keyless. Data that cannot be fetched by script (records requests, interviews, reports) is an optional check, never a required input.
- **No secrets (GATE-3).** No keys, tokens or credentials in any file.
- **Licences (LIC-1, LIC-3).** First-party code is Apache-2.0. Every dependency must be permissive (MIT, BSD, Apache-2.0, ISC and similar). Never add copyleft (GPL, AGPL, LGPL, MPL, EUPL), noncommercial, source-available or unknown-licence code or data. Add every dependency to a manifest so the SBOM sees it.
- **Assumptions apart from mechanics (JUDGE-R4).** Every number the model assumes lives in `config/` with a source and a range. No numeric assumptions in model code.
- **Uncertainty (AVOID-4, PRIN-1).** Every result is a range (low, middle, high) with its drivers, never a bare point estimate.
- **Interpretable models (AVOID-2, D-052).** Simple supervised models whose effects can be read directly; disagreement between models shown as uncertainty; no unsupervised ML.
- **State level (SCOPE-1, AVOID-1).** Smaller geographies must add up to the state. Never present parcel-level results.
- **Every scenario gets four parts (SCOPE-6):** change from the baseline, what drives it, how sensitive it is, and what the model cannot tell policymakers.
- **Scenario definitions are fixed (SCN-1 to SCN-5).** Use the Handbook's exact definitions (for example 2-6 units, up to three stories, for middle housing; $50,000 per unit and a 50% cut for fees). Larger projects are a side note (D-054).
- **Tests (GATE-2, AVOID-5, JUDGE-M5).** Any code you write, including code for AI features, ships with tests of its logic and must be explainable in plain words. Run the tests before saying work is done.
- **Pre-registration (D-025).** Never edit `config/preregistration.yaml` pass marks or hypotheses directly; changes need a new dated decision-log entry. Claims such as "middle housing beats ADUs" are hypotheses to test, never assumptions.
- **Locked files (D-070).** Never edit, rename or delete a file listed in `config/locked_files.yaml`, including everything in `docs/audit/`. The test suite fails if one changes. New files may be added next to them.
- **Starter template files (D-071).** Never delete a file listed in `config/template_manifest.yaml`, and change it only as its policy allows (locked, add-only, fill-in or configured). Add new files instead. Run `bash scripts/test.sh` before saying work is done; CI runs the same script.
- **CI checks for requirements (D-074).** Every requirement or template item whose `check` includes `ci` has a test named after its ID in `tests/` (GATE-5 -> `def test_GATE_5_...`). Add the test when you add the `ci` mark. Never mark an item `met` unless its test passes: CI fails if a `met` item's test fails.
- **AI assistant rules (D-092).** Every rule in `.github/copilot-instructions.md` applies to Claude and any other AI assistant on this project; read "Copilot" as "Claude". The file is a locked template file, so it stays where it is; its rules are tracked as TG-35 to TG-48 in `docs/challenge-requirements/template_guidance.yaml`, with tests, agent reviews or human checks.
- **One item per branch and pull request (D-160, replaces D-100).** Each item gets its own branch from `main` and is merged by pull request; nothing is committed to `main` directly, and the pre-commit hook (the full tests, `scripts/test.sh`) is never skipped. The full suite takes longer than the AI tool's time limit, so Claude prepares the branch and runs the tests in parts, and Jacob commits on it (the hook runs), pushes it and merges the pull request once CI is green. CI does not run the notebooks (no downloaded data there); only the hook does.
- **One model run for every number (D-165, review M3).** After any change to the model, its inputs or its data, run `scripts/rebuild.sh` (several minutes, every state; `--arizona-only` for a quick check while working) and commit what it writes. Never type a model result into page code or a document: pages read it from `design/mockups/v5/data/`, and documents with results are written from `docs/templates/` by `scripts/build_docs.py` (edit the template). `tests/test_one_run.py` fails on a typed result, a stale document or two run stamps.
- **Pull requests (D-092).** When a pull request is used, its description follows `.github/PULL_REQUEST_TEMPLATE.md` (GitHub pre-fills it): keep the "What does this change do?" heading and all five checklist items, ticking only what is true. Put requirement IDs, decision log entries and anything else after them, under `## Requirements and decisions`.
- **Design (D-095).** Code, documents and file structure follow `docs/standards/DESIGN_PRINCIPLES.md`: necessary, true to their essence, whole; abstractions along the seams the challenge says will vary (states, datasets, scenarios, years, outcomes); readable over short; transparency is not clutter.
- **Comments (D-103).** Follow `docs/standards/CODE_STYLE.md`: PEP 257 docstrings in the Google style and PEP 8 comments for Python (checked by Ruff on every test run), JSDoc for JavaScript, the Google Shell Style Guide for shell. The first line of every file header and docstring states its essence; comments explain why. The commenter agent keeps this consistent.
- **Agent reviews (D-090).** Requirements whose `check` includes `agent` name a `reviewer` in `status.yaml`, defined in `.claude/agents/`. A reviewer writes only its own file in `docs/reviews/<date>/` (format in `docs/reviews/README.md`) and never changes `status.yaml`; a person updates statuses after reading the review.
- **Priority queue (D-108, D-149).** `planning/priority_queue.md` lists every planned task, most important first, small tasks included, with numbered steps for larger ones. Update it in the same commit whenever a task is finished, added or reprioritised, and place each new idea where it belongs. When Jacob asks "What's next?", answer with exactly the one task under its **Next** heading.
- **Review actions (2026-11-22).** When a task touches an item in `docs/reviews/ACTIONS_2026-11-22.md`, name the item and its status before starting. Act on it only if its status is Agreed or Changed; otherwise say it is Open and leave it alone.
- **"Homes" in prose (D-149).** Write "homes" for readers. Keep "unit" only where it is the precise term: Census building types ("a 2-4 unit building", "one-unit homes"), the Handbook's quoted definitions, "accessory dwelling units", or a study's own measure.
- **Decisions.** Record new decisions in the decision log as new entries; never delete or silently rewrite old ones.
- **People.** Do not add teammates' or other people's names to files that will be public unless the team has agreed (D-002). Only registered team members may develop the submission (PROC-3).
- **Plain language.** Documents and screens are for non-technical policymakers first (PRIN-2, JUDGE-U5).

## Disclosure

Claude is used for AI-assisted development; this must be disclosed in `docs/DISCLOSURES.md` (DISC-1), along with any review agents.
