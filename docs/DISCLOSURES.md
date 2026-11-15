# Disclosures

AI-assisted development is welcome. This document exists so reviewers can
confirm that your tool's code, models, services, and dependencies are compatible
with the challenge's open-source and downstream-use requirements. Disclose
material use; incidental use of a general coding assistant is lower risk but
should still be noted if its terms affect your submission.

# AI-Assisted Code Generation

We used **Claude**, Anthropic's AI model, in a material way throughout this project, through
Claude Code and the Claude desktop app. Working under the team's direction, Claude wrote much of the
code, the tests, the repository checks and the documentation in this repository. The team decided
what to build, and decides every change to requirements, statuses and design.

**How AI-written work is kept accountable**

- **Tests gate every change.** The full test suite runs before every commit (a pre-commit hook) and
  again in CI on every push, including one test for each challenge requirement that can be checked
  automatically.
- **AI reviewers, with their work in the open.** Separate Claude agents, each with written
  instructions in `.claude/agents/`, review the work against the challenge requirements and our
  design principles (`docs/standards/DESIGN_PRINCIPLES.md`): the methods, the code, simplicity and comments.
  Every review is committed in `docs/reviews/`, so anyone can read what was found. Reviewers only
  report and propose; a person decides every status change and every proposed change.
- **Written rules for AI work.** `CLAUDE.md` sets the rules Claude follows in this repository, and
  includes every rule in the starter template's `.github/copilot-instructions.md`.
- **Code a person can explain.** Code is commented to the standard in `docs/standards/CODE_STYLE.md`, so each
  file says in plain words what it does and why; a separate check confirms that comment-only edits
  change no code.

**Terms.** Anthropic's Commercial Terms of Service (effective June 17, 2025) state that the customer
owns its outputs and that Anthropic assigns to the customer any rights it has in them; its Consumer
Terms (effective October 8, 2025) likewise assign to the user any rights Anthropic has in outputs.
Either way, the generated code can be submitted and released under this repository's Apache License
2.0. We remain responsible for understanding, testing and securing all the code we submit.

# Pretrained Models, Weights, and Embeddings

[List any pretrained models, model weights, embeddings, or model libraries your
tool incorporates or requires. For each, give the name, source, and the license
or terms that govern it. Flag any noncommercial, field-of-use, or
acceptable-use restrictions.]

| Model / asset | Source | License / terms | Restrictions |
| ------------- | ------ | --------------- | ------------ |
| [name] | [URL] | [license] | [none / noncommercial / etc.] |

# External APIs and Hosted Services

[List any API or hosted service your tool needs to function. Note whether there
is a free tier, whether access could lapse, and any terms limiting commercial,
government, or downstream use. Reviewers prioritize tools whose data and services
remain freely available to end users.]

# Dependency Licenses

[Confirm that your runtime dependencies are permissively licensed and compatible with closed-source downstream integration. Copyleft (GPL, AGPL, LGPL, MPL, EUPL), source-available-but-not-open-source, noncommercial, or unknown-license dependencies must be flagged here and resolved. Your SBOM (exported from GitHub's dependency graph) is the source of truth; summarize any exceptions.]

| Dependency | License | Runtime or dev-only | Notes |
| ---------- | ------- | ------------------- | ----- |
| [name] | [license] | [runtime / dev] | [ok / flagged] |

# Generated or Copied Code

[Note any code copied or adapted from external sources, and the license it came under. Ensure attribution requirements (e.g., an entry in NOTICE) are met.]
