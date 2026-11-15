# Key decisions

The choices that most shape HousingCast and how far its results can be trusted, each with the reason
behind it. Written for judges and other readers; the team keeps a fuller working record of every
decision for its own use. The model itself is being redesigned, so decisions about the model's method
will be added here once it is settled.

## Data

**Every dataset comes straight from its publisher, by script.** `scripts/get_data.sh` downloads each
dataset from the agency that publishes it and records the date, address and digital fingerprint of every
file. *Why:* anyone can rebuild exactly our inputs, and nobody has to trust a copy we made.

**No data needs an account or a key.** We use only sources anyone can download freely. *Why:* a tool
that depends on a key can stop working, and the challenge asks that data stay freely available to users.

**No datasets in the repository.** Data files are downloaded on each computer, never committed; the
repository holds the code to fetch them and a table of every dataset's source, release and licence
(`docs/DATA_PROVENANCE.md`). *Why:* the challenge rules ask for it, and it keeps the data's own terms
with its publisher.

**No personal data.** Permit records arrive with street addresses replaced by an anonymous code before
we use them, and team material that names people is never published. *Why:* the tool needs counts, not
people, and the challenge forbids sensitive or personal data.

## Honest results

**Tests and pass marks are written down before the results exist.** What we will test, and what counts
as a pass, are recorded in `config/preregistration.yaml`, and git shows they were written first. *Why:* it
stops results from being judged by rules chosen after seeing them.

**Ranges, not single numbers.** Results are shown as likely ranges, with which assumptions matter most.
*Why:* the inputs are uncertain, and a single number would claim more precision than we have.

**Reforms are compared, never added up.** Each policy is shown against the baseline on its own. *Why:*
reforms overlap (an ADU and a parking change can enable the same home), so adding their effects would
count some homes twice.

**Users can change assumptions; only evidence changes the model.** The tool lets a reader try their own
assumptions, but the model's fitted relationships change only when the data does. *Why:* exploring
"what if" is useful, but should never quietly rewrite what the evidence says.

## How the tool is built

**One settings file per state.** Everything specific to a state (its laws, data sources and dates) lives
in a file under `config/states/`, and a template shows what a new state needs. *Why:* adding a state, or
a state with less complete data, should not mean rewriting the model.

**Every challenge requirement is tracked, and checked where possible.** Each requirement in the Official
Rules and Handbook is recorded word for word with how it is checked: by an automated test, an AI
reviewer or a person (`docs/challenge-requirements/`). *Why:* so nothing in the rules is forgotten, and
nothing is added to them by mistake.

**Simple, readable code by written principles.** The code follows a short set of design principles
(`docs/standards/DESIGN_PRINCIPLES.md`) and a commenting standard (`docs/standards/CODE_STYLE.md`). *Why:* judges and future
users should be able to read and explain every part.

**Open licence, open dependencies.** The code is released under the Apache License 2.0, and every package
it relies on carries a permissive licence, listed in GitHub's software bill of materials. *Why:* anyone,
including governments, can use and build on it.

## How we use AI

**AI helps write and review the work; people decide.** Claude, Anthropic's AI model, wrote much of the
code and documentation under the team's direction, and separate AI reviewers check the work against the
requirements, with every review published in `docs/reviews/`. Reviewers only report and propose; the team
decides every change. Full details are in `docs/DISCLOSURES.md`. *Why:* AI makes a small team faster, and
publishing the reviews lets anyone see how its work was checked.

## The model (to come)

The model's method is being redesigned. Its key decisions (what it predicts, how the baseline is set,
how reforms change it, and how uncertainty is measured) will be added here when they are settled.
