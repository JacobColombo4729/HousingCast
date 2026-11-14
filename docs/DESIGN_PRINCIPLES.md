# Design principles

What "simple" and "beautiful" mean for HousingCast's code, documents and file structure. The distiller
cites these by ID in every proposal, and the commenter and code reviewer use them too, so the
project's taste stays the same from one review to the next. They change only through a decision log
entry. Decision log D-095.

Simple is not the same as short. Complexity that serves the project's purpose stays; complexity that
serves nothing goes. The challenge weights "Replicability & Scalability" at 25% and asks for "modular,
well-documented code" and the "ability to plug in alternative datasets" (JUDGE-W1, JUDGE-R2, JUDGE-R3),
so structure built for the places the project will grow is part of simplicity, not against it.

### DP-1 · Necessary

Before asking how to simplify something, ask whether it should exist. Fewer things, each done fully.
A feature, file or document stays if it serves a challenge requirement or the tool's purpose.

- Good: the SBOM check exists because GATE-7 and DEL-7 need it, and it does that one job completely.
- Bad: three superseded dashboard mockups kept beside the current one (retired in distiller S6).

### DP-2 · Essence

Every file and function has one purpose at its own level, and its name and first line state it. A
low-level function does one thing; a high-level function tells one story, and every step it calls
serves that story. The test is whether it can be named honestly without "or, depending on..." or
"and also, unrelated...". A flag that switches what a function does is the clearest sign of two
purposes. Apply this firmly to files and public functions, lightly to small private helpers.

- Good: `check_sbom.compare(expected, listed)`: one purpose, said in its name and first line.
- Bad: a file whose description needs "and" to cover two unrelated jobs.

### DP-3 · Whole

Each concept lives in one place. When several pieces each partly do one thing, synthesize them into
one piece that fully does it.

- Good: one `stateName(fips)` that every dashboard page uses.
- Bad: five private lookups of state names and abbreviations in five files (distiller test, 2026-11-14).

### DP-4 · Seams

Abstract along the axes the challenge says will vary: states, datasets, scenarios, years and housing
outcomes. At those seams, interfaces, adapters, one-line wrappers and pass-through layers are welcome,
because they are where a new state, dataset or scenario plugs in. Away from them, a layer that only
passes data through adds a jump for the reader and nothing else. Every abstraction names the axis it
serves.

- Good: a one-line `load_state("AZ")` every caller uses, so adding a state is one config file.
- Bad: a wrapper in the middle of a single path where nothing will ever vary.

### DP-5 · Granularity

A function, file or layer earns its existence when it removes real repetition (the same logic three or
more times), names a meaningful step so its caller reads like plain sentences, hides a genuinely hard
detail behind a simple interface, or is a seam (DP-4). Otherwise the code stays inline. Do not split a
story into fragments a reader must chase, and do not merge different purposes into one function.

- Good: one `bps_rows(state)` reader instead of the same Census column positions parsed twice.
- Bad: ten one-line helpers, each called once, between a reader and the logic they serve.

### DP-6 · Readable over short

A judge should follow the code from top to bottom with the fewest jumps. Prefer explicit loops and
named intermediate values over clever, dense expressions. A function longer than about one screen
(roughly 50 lines) should justify itself, for example by being one linear story.

### DP-7 · Structure mirrors purpose

The folder layout reads like a map of what the project is for: one obvious home per concept, names
that say what is inside, no catch-all folders or files (`utils`, `misc`, `helpers`).

- Good: `scripts/checks/` holds the scripts that check the repository, apart from the tool's own scripts.

### DP-8 · Transparency is not clutter

Tests, checks, comments, assumption documents and the decision log can look like bulk, but judges
reward them (Transparency & Explainability, 30%). Anything that serves a requirement or a judging
criterion stays unless a proposal keeps what it guarantees.
