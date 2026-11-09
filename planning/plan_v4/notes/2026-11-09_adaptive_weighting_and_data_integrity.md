# Adaptive weighting and data integrity

**Date:** November 9, 2026 · **Type:** design discussion · **Status:** applied to plan v4 on November 9 (see [Where this lives in the plan](#where-this-lives-in-the-plan))

## The questions

1. Some states, and combinations of states, may produce independent models that predict an individual state's outcome better than one single model. Can the model weight states, counties and cities differently depending on the state being predicted, so that one model can work as a different model for each target? Is this what we are already doing? Is one model, the way we are building it, adequate, or is this taking things too far?
2. We don't want to use data twice. If duplicate data is entered through the data entry tool, it could confound the model, and data entry in general could be used to manipulate it. How do we prevent this?

---

## 1. One model that adapts to the state it's predicting

**This is not taking things too far, and we are partly doing it already.** Two parts of the plan already adapt to the target:

- **The causal forest (Step 2) is local by nature.** Its prediction for a city is a weighted average of training places that resemble that city's conditions. A Phoenix suburb is predicted mostly from places like it, wherever they are.
- **Step 3's similarity weighting and the "is this Arizona?" check** already re-weight the training data toward the target.

What was missing is making this **general, explicit and tested**: weights that change with whichever state is being predicted, with proof that this beats a simpler setup.

### Three approaches

| Approach | How it works | Verdict |
|---|---|---|
| **A. Target-adaptive weights** | One model and one fitting procedure. For each target state, a classifier ("is this the target?") compares the target's places with the training places and gives each training place a weight by how much it resembles the target. The weights use only conditions such as prices, rents and housing stock, never outcomes | **Recommended.** It generalizes the "is this Arizona?" check to any state. It is one model that behaves like a different model for each target |
| **B. Partial pooling** (a multilevel model) | Every state starts at the overall average and moves toward its own evidence as that evidence accumulates | **Good addition later.** Easy to explain, and the natural way to fold in Arizona's early-adopter cities and future data |
| **C. Separate models for chosen state combinations** | Build models on subsets of states and pick the best combination for each target | **Avoid.** With 10+ states there are thousands of combinations. Picking the best-looking one finds a winner by chance, cannot be explained in two sentences, and invites "you chose the answer you wanted" |

### What keeps it honest

- **Weights follow a rule fixed in advance,** never hand-picked per state.
- **Nested leave-one-state-out:** for each held-out state, the rule sets the weights from that state's conditions alone, then the prediction is scored. This tests the weighting rule itself on states it never saw.
- **A new pre-registered hypothesis, H6:** target-adaptive weighting predicts held-out states better than equal weighting. If it does not win, we keep equal weights, and that is a finding.
- **Visible in the tool:** a "this prediction learned from…" breakdown showing the share of weight from each state, extending the "why this city" view.

### Tiers

- **Core:** equal weights plus similarity weighting.
- **Second:** target-adaptive weights, tested by H6.
- **Third:** partial pooling.

### Is one model enough?

Yes, if it is this kind of model: one whose weights adapt to the target state by a fixed rule and are tested against the simple alternative. That gives the benefit of state-specific models without hand-picking combinations, which would let us find a convenient answer by chance. Equal weights stay in the Core as the baseline, so the Core does not depend on H6 passing.

---

## 2. Duplicate data and manipulation through data entry

This matters, and it applies to **our own data** too. For example, Arizona city permit totals (task D17) and Census permit totals for the same city and year are the same measure from two sources. Using both would count those permits twice.

### How data entry could distort the model

| Threat | Example |
|---|---|
| Exact duplicates | The same file submitted twice |
| Same facts, different source | City permit totals and Census totals for the same city and year; a report that republishes Census numbers |
| Overlapping geography | A county total entered alongside the cities inside it; a Census-designated place inside a town |
| Conflicting entries | The same reform event entered twice with different dates |
| Volume stuffing | Many small submissions from one state to tilt the weights |
| Cherry-picking | Submitting only the cities where a reform "worked" |
| Salami-slicing | One push split across many small submissions |
| Leakage through variables | A "condition" that is really the outcome in disguise, such as ADU permits per capita |
| Fabrication | Made-up or altered numbers |

### Defenses, mapped onto the four gates

1. **One fact, one record (Gate 1).** Every value gets a canonical key: slot, standard geography ID, period and measure. The store holds one value per key. A second submission for an existing key is not more data; it is a competing value, settled by source precedence (official statistical source, then official city or state portal, then report) and a reconciliation check. **Data counts once, however many times it is submitted.**
2. **One geography level per state (Gate 1).** A crosswalk links places, towns, counties and unincorporated areas, and each state trains at a single level. Submissions at other levels are converted or refused, so a county cannot be counted alongside its cities.
3. **Declared lineage plus duplicate detection (Gates 1-2).** Each submission declares where its numbers come from. Data derived from a source we already hold counts as that source. File fingerprints catch exact copies, and value comparisons against existing records flag near-copies.
4. **Complete coverage, not selected subsets (Gate 1).** Outcome data must cover a defined set of places, such as every city above the population floor in a state, or the source's full list. Cherry-picked subsets fail.
5. **Volume cannot buy influence (Gate 3).** Weight is fixed per state and capped per source, so 500 extra rows from one state carry no more weight than its fair share.
6. **Influence tracked per submission and per submitter (Gate 4).** We record how much Arizona's estimate moves with each submission removed, and the running total for each submitter, which catches the same push split into small pieces. Large or cumulative influence goes to a person for review.
7. **No outcome-derived conditions, and protected test data (Gate 3).** Conditions must be measured before the reform and must not be built from the outcome. The test sets stay frozen.
8. **Accountability and rollback.** Submissions come through pull requests with a named submitter, maintainers review them, and each decision is recorded. Every release can be rebuilt with any contribution removed.
9. **Local values cannot pass as ours.** They never touch the model, and anything shared from them carries the "Your values" label next to our official estimate.

Our own datasets go through exactly the same rules. That is part of the credibility pitch, and it fixes the Arizona city-versus-Census duplication now, before it happens.

---

## Where this lives in the plan

These changes were applied to plan v4 on November 9:

| Document | What was added |
|---|---|
| [A1 §4.4](../addenda/A1_multistate_data.md) | Target-adaptive weighting, nested leave-one-state-out, H6, partial pooling as a later step; tasks D21-D22 |
| [A3 §5](../addenda/A3_data_contributions.md) | Duplicates and manipulation: canonical keys, geography rules, lineage, coverage rules, weight caps, influence tracking, rollback, folded into the four gates; tasks N8-N11 |
| [A5](../addenda/A5_dashboard_and_presentation.md) | "Learned from" screen; duplicates, conflicts and influence shown in the gate tracker; an optional "already held" demo submission |
| [plan_v4.pdf](../plan_v4.pdf) | H6 in the hypotheses and validation; Step 3 "Adaptive" line; duplicates paragraph in the engine section; tiers; risks; question bank; decisions 22-24 |
| [Research summary](../RESEARCH_SUMMARY.md) | H6, the weighting approach, "data counts once" |
| [Product summary](../PRODUCT_SUMMARY.md) | "Data counts once" in the data entry description |
