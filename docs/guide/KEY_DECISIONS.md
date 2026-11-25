# Key decisions

The choices that most shape HousingCast and how far its results can be trusted, each with the reason
behind it. Written for judges and other readers; the team keeps a fuller working record of every
decision for its own use.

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
reforms overlap (an ADU and a parking change can enable the same unit), so adding their effects would
count some units twice.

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

## The model

**One cost engine, shown three ways.** For each building type and county, a simplified pro forma asks
whether a typical project covers its costs at local rents and prices; each policy changes named costs or
makes a housing type legal. A policy view gives the extra permits over five years, by county and statewide,
with a range; an evidence view names the past reforms behind each estimate and why they were chosen; a
project view opens the typical project behind any number, line by line. *Why:* a judge or policymaker
can follow every estimate back to its inputs, and see what it rests on.

**Built for any state; Arizona is the worked example.** The state is an input. Each state's law and local
data live in a settings file, every assumed number in one assumptions file, and a test checks the model
code names no state. New Mexico runs on national data alone, to show the method works where local data
is thin. *Why:* a method that travels is more useful to other states than one built around a single state.

**The outcome is building permits.** Permits are counted the same way in every state and are the first
sign of new building. *Why:* comparable everywhere; the Census counts townhouses and many small
multiplexes as one-unit buildings, so for middle housing we also use city records and reports.

**Proposals are statewide, for any state.** The tool estimates the effect of a proposed state law, such as
a Florida-wide middle housing law, not a city ordinance. Each scenario card has policy dials (what the law
does) and assumption dials (our estimates, with ranges). *Why:* the challenge judges impact at the state
level, and Census county files give a tested baseline for every state.

**The baseline is tested, not assumed.** Two ways of projecting current law, a flat recent average and a
capped recent trend, each in a few versions fixed in advance, are tested on history: from each year since
2009, each forecasts five years ahead. The one that missed least across every county in the country, the
three-year average, is used for every state; Arizona uses its own best fit, the five-year trend fading
each year ahead (D-157), with the national method shown beside it as a check. *Why:* "the current trend" depends on which
years you look at, so we let the record decide.

**The baseline is current law.** Arizona already requires some ADUs and middle housing in its larger
cities, so each scenario is measured against the law as it stands. *Why:* otherwise a scenario would be
credited with housing that is already legal.

**Statistics, not machine learning, with the analysis in view.** The numbers the model rests on (the
baseline's range, how permits relate to costs and prices, how fast newly allowed housing types get built) come
from analysis in notebooks anyone can rerun, using simple methods with their uncertainty. *Why:* there
are too few counties and past reforms for machine learning to be reliable, and a simple method can be
explained and checked.

**A check, not a proof.** Arizona ADU permits from cities and years the model has not seen test whether
the cost model predicts real building; the cities whose data we used to tune it are not used to test it.
*Why:* a model can only be tested on data it has not been fitted to, and homeowners building ADUs do not
decide exactly as developers do.
