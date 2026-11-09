# A3. Adding new data: open inputs, gated learning

**Addendum to plan v4** (`planning/plan_v4/plan_v4.pdf`) · **Date:** November 9, 2026 · **Status:** draft for team review at CP1 (November 12)

Supports **Part II.1 (the state-agnostic engine)** of plan v4. Rule: **legislators change assumptions; evidence changes the model.**

---


## 1. The idea, and where it needs limits

The goal is a model that improves as evidence arrives, and that a state can use with its own data. Both are right for the project. The datasets webinar said end users will likely bring their own data, and "another state needs new inputs, not new code" is a core rule of the engine (plan v4 Part II.1).

Letting anyone add any data, with the model's weights updating automatically, would undo most of what A1 §4 and A2 build:

| Problem | Why it matters |
|---|---|
| **Confounding and noise** | A variable that exists for one state, a mislabeled reform date or an advocacy estimate with no method can shift every result, including Arizona's |
| **Manipulation** | A user who wants a particular answer could add data until they get it. A policy tool has to resist that |
| **Lost reproducibility** | If the model changes whenever someone adds a file, a judge cannot reproduce the number on screen (25% of the score, and an eligibility gate) |
| **Broken tests** | Adding Arizona's post-2024 permits to training would quietly turn the HB 2720 test (H3) into a test on training data. Forward predictions lose their value if they are refit after the fact |
| **Silent drift** | Weights that update automatically cannot be explained in two sentences, and nobody can say why a number changed |
| **Architecture** | The tool is a static site that looks up precomputed results. It cannot retrain a model in the browser, and a server that could would be a hosted service outside the challenge's "runs on an individual's computer" rule |
| **Licensing and privacy** | Uploaded data may be paid, restricted or contain personal records (parcel owners, addresses) |

## 2. The principle: separate what users can change from what changes the model

**Legislators change assumptions; evidence changes the model.**

| | **Inputs** (what users change) | **Evidence** (what retrains the model) |
|---|---|---|
| Examples | Exposure counts, fee levels, parking minimums, which places a law covers and when, implementation θ, elasticity ranges within evidence bounds | New permit years, new reform events, a new state's outcomes, a new condition variable for Step 2 |
| Effect | Flows through the master equation; the learned response f(X) is unchanged | Re-estimates f(X), r(t) and the weights of each state |
| Who | Any user, in the tool or in a local run | Submitted by anyone; accepted only through the gate in §4 |
| When | Instantly | In a versioned release |
| Risk to the model | None | Controlled by the gate |

Most of what a legislator wants ("our fees are $38,000, not $50,000"; "our city adopted rules in March") is an **input**. That can be fully open.

## 3. What can be added: the data contract

Every dataset, including ours, must fit one of four slots. Anything that fits no slot cannot enter the model.

| Slot | What it is | Required |
|---|---|---|
| **Outcome** | Housing units permitted, by jurisdiction and year | Jurisdiction ID (FIPS or crosswalk), year, units; official source (Census, state agency, city permit system); at least 3 years before and 2 after any reform it informs |
| **Reform event** | A row in `config/reform_events.yaml` | State, jurisdiction or statewide, benchmark policy it matches, effective date, coverage rule, **statute or ordinance citation** |
| **Condition** | A jurisdiction characteristic for Step 2 | **Available for every training state and for Arizona** (otherwise it cannot be transferred), measured *before* the reform, with a method and margin of error where one exists |
| **Parameter range** | A value for an input such as ε<sub>s</sub>, η<sub>d</sub>, φ | Published study or documented expert source; becomes a range in `config/parameters.yaml`, never a point value |

Requirements for every slot:
- **Provenance:** source URL, vintage, access date, license that allows reuse; free and keyless, or documented as unavailable to judges.
- **No personal data:** parcel numbers, addresses and owner names are dropped before anything is stored.
- **Same checks as our own data:** the ingest checks (A1 §5.3) and the data audit (A2) (row counts, totals, no negatives, join rate).

**Accepted for context only, not for training:** city or state reports with housing-type counts (Portland, HCD APR ADU counts), surveys, interviews, case studies. These check mechanisms and set ranges.

**Rejected:**
- Paid, proprietary or restricted data.
- Data without a jurisdiction and year.
- Projections or estimates presented as outcomes.
- Estimates without a stated method.
- Any variable that exists for only some states.
- Arizona outcomes from the post-reform period while they are the H3 test set.

## 4. How evidence enters the model: four gates

New evidence enters as a **challenger** to the current release (the **champion**). It passes through **four gates**, in order; each gate groups one or more of seven checks. The four gate names are what users see; the seven checks are what the pipeline runs.

| Gate | Plain question | Checks | Fails if | Runs | Cost |
|---|---|---|---|---|---|
| **1. Fit** | Is this the kind of data the model can use? | (1) **Contract:** fits one of the four slots in §3; schema, units, canonical keys and the state's geography level (§5); provenance, declared lineage, vintage and a reuse license; complete coverage of a defined frame; no personal data | Anything missing; a variable that does not exist for Arizona and every training state; the wrong geography level; a selected subset instead of a full frame; personal fields present | Browser (format only) and `validate_contribution.sh` | Seconds |
| **2. Quality** | Is the data internally sound, and is it new? | (2) **Data audit:** the A2 layer 2 checks (row counts, totals against published figures, no negatives, coverage, join rate, imputed share), plus **duplicate detection** against the data already held (§5) | Any check fails; the data is already held (same key, same lineage) | `validate_contribution.sh` | Seconds |
| **3. Integrity** | Would it compromise our tests or our balance? | (3) **Leakage:** does not touch a held-out test set (Arizona post-2024 while H3 is open; a forward-test state before its prediction is scored). (7) **Balance:** equal weight per state and the per-source cap still hold; no condition is built from the outcome (§5) | Touches a test set; one source would dominate; a condition derived from the outcome | `validate_contribution.sh` | Seconds |
| **4. Value** | Does it make the model better at predicting places it has not seen? | (4) **Prediction:** leave-one-state-out error no worse than the champion's, within the tolerance in `config/preregistration.yaml`. (5) **Stability:** Step 2's chosen conditions stay stable across resamples. (6) **Influence:** how far Arizona's headline range moves with and without this submission, and the running total for its submitter (§5) | Error rises; selection becomes unstable. Large influence, for one submission or one submitter, does not fail: it sends the submission to a person for review and a decision record | `audit.sh --challenger` (retrains) | Minutes to an hour |

**Outcomes.** Every submission ends in one of four states, shown to the submitter and logged in the audit report with the reason:

| Outcome | Meaning |
|---|---|
| **Accepted** | Passed all four gates; enters the next numbered release |
| **Needs review** | Passed, but moves Arizona's headline beyond the review threshold; a person decides and writes a decision record |
| **Context only** | Fails Gate 1 or 4 for training but is credible (for example, a city report with ADU counts); used to check mechanisms and set ranges |
| **Rejected** | Fails a gate; the gate, the check and a plain-language reason are shown (for example, "Gate 1: this variable exists only for California, so it cannot be carried to Arizona") |

Gate 4 is the main protection against irrelevant data: **data that does not help predict places the model has not seen does not get in**, however much of it there is. Gates 1-3 are cheap and run first, so most problems are caught in seconds without retraining.

## 5. Duplicates and manipulation

Because evidence can change the model, data entry is the easiest way to distort it, by accident or on purpose. The defenses below are part of the four gates, and **our own datasets pass through exactly the same rules.** That matters now: Arizona city permit totals (A1 task D17) and Census permit totals for the same city and year are the same measure from two sources, and using both would count those permits twice.

### 5.1 Threats

| Threat | Example | Stopped by |
|---|---|---|
| Exact duplicates | The same file submitted twice | §5.2 one fact, one record; file fingerprints (Gate 2) |
| Same facts, different source | City permit totals and Census totals for the same city and year; a report that republishes Census numbers | §5.2; §5.4 lineage (Gates 1-2) |
| Overlapping geography | A county total entered alongside the cities inside it; a Census-designated place inside a town | §5.3 one geography level per state (Gate 1) |
| Conflicting entries | The same reform event entered twice with different dates | §5.2 reconciliation (Gate 2 → review) |
| Volume stuffing | Many small submissions from one state to tilt the weights | §5.6 weight caps (Gate 3) |
| Cherry-picking | Only the cities where a reform "worked" | §5.5 complete coverage (Gate 1) |
| Salami-slicing | One push split across many small submissions | §5.7 influence per submitter (Gate 4) |
| Leakage through variables | A "condition" that is really the outcome, such as ADU permits per capita | §5.8 (Gate 3) |
| Fabrication | Made-up or altered numbers | §5.4 lineage; Gate 2 checks against published totals; §5.9 accountability |

### 5.2 One fact, one record

Every value has a **canonical key**: slot, standard geography ID, period and measure (for example `outcome | 1600000US0455000 | 2023 | total_units_permitted`). The data store holds **one value per key.**

- A submission for a key we already hold is not more data; it is a competing value for the same fact. **Data counts once, however many times it is submitted.**
- **Same value, same lineage:** refused as already held (Gate 2), and logged.
- **Different value:** settled by source precedence, then a reconciliation check; never both in training. Precedence: (1) official statistical source (Census, a state statistical agency); (2) official city or state portal; (3) a published report. A large disagreement between sources is itself flagged for review, since it may reveal an error in either.
- **Reform events:** one row per jurisdiction, policy and effective date. A conflicting date is settled by the statute or ordinance citation, never by vote or volume.

### 5.3 One geography level per state

A crosswalk links places, towns (county subdivisions), counties and unincorporated remainders. Each state trains at **one level**: places in most states, towns in New England states (A1 §5.3), counties' unincorporated areas where those issue permits. Submissions at another level are converted to the training level where that is exact, or refused. A county total is never used alongside the cities inside it.

### 5.4 Declared lineage and duplicate detection

- Every submission declares where its numbers come from. Data derived from a source we already hold counts **as that source**, not as new evidence.
- File fingerprints (SHA-256) catch exact copies; comparison with existing records catches near-copies (the same values within a small tolerance under a different file name or source).

### 5.5 Complete coverage, not selected subsets

Outcome data must cover a defined frame (for example every city above the population floor in a state, every year in the window) or the source's complete list. A subset is accepted only with a stated, outcome-independent rule (for example "all cities with an open-data permit portal"), checked against the frame.

### 5.6 Volume cannot buy influence

Weight is fixed **per state** (equal by default, or by the target-adaptive rule in A1 §4.4, which depends only on conditions, never on how much data was submitted) and capped **per source** within a state. Five hundred extra rows from one state carry no more weight than that state's share.

### 5.7 Influence per submission and per submitter

Gate 4 records how far Arizona's headline range moves **with and without each submission** (leave-one-submission-out), and keeps a **running total per submitter**. Either one above the threshold in `config/preregistration.yaml` sends the submission to a person for review and a decision record.

### 5.8 No outcome-derived conditions; protected tests

Conditions must be measured before the reform they explain and must not be built from the outcome. The test sets (Arizona post-2024 while H3 is open; forward-test states before scoring; California for H5) stay frozen.

### 5.9 Accountability and rollback

- Submissions arrive as pull requests with a named submitter; maintainers review; each acceptance or refusal is recorded with its reason in the contribution log.
- Every release can be rebuilt with any contribution removed, so a bad contribution found later is reversed in the next release, and the change record says why.
- Local values never touch the model, and anything shared from them carries the "Your values" label next to our official estimate, so altered inputs cannot pass as our results.

## 6. How the weights update: versioned releases, not continuous learning

- **Batch retraining.** Accepted evidence is retrained in a release: `model v1.2, data through December 2026`. Nothing changes between releases.
- **Every release is a full build.** It records data checksums, the model version, the audit report (A2), and a change record: old and new headline ranges and the decision record explaining the difference.
- **Visible in the tool.** The Status panel shows the model version and "data through" date. Earlier versions stay reproducible from their git tag.
- **Frozen predictions stay frozen.** A forward prediction (WA, CO) is scored against the version that made it. After scoring, that state's outcomes can enter training in the next release.
- **The outcome series grows over time.** As Washington, Colorado and Arizona report more post-reform years, they move from test to training through this same gate. That is how "the model learns as data becomes available" without losing its tests.

## 7. How users contribute, by tier

| Path | How | Tier |
|---|---|---|
| **The data contract** | `docs/DATA_CONTRACT.md`: the four slots, field definitions, admission and rejection rules. Our own data must meet it too | Core (the normalization layer from A1 §5.1, written down) |
| **Change inputs in the tool** | Existing sliders, plus a "your local values" panel for fees, parking minimums and coverage dates, within evidence bounds | Core (sliders); Second (local values panel) |
| **Submit evidence** | A `contributed/<state>/<dataset>/` folder with data, a metadata file and a source note, submitted as a pull request. `scripts/validate_contribution.sh` runs Gates 1-3 | Second |
| **Champion/challenger run** | `scripts/audit.sh --challenger contributed/...` runs Gate 4 and writes a comparison to the audit report | Second |
| **Run it for your own state** | A state's staff clones the repository, adds inputs and evidence for their state, runs the scripts locally and gets their own versioned build. This needs no server and no accounts | Third (demo: one non-Arizona state end to end, e.g. Nevada) |
| **Hosted portal** | Upload in the browser, user accounts, scheduled retraining | Future (a hosted service; out of scope for the challenge) |

## 8. Tasks (numbered N, to avoid confusion with hypotheses H1-H6)

| # | Task | Due | Tier |
|---|---|---|---|
| N1 | `docs/DATA_CONTRACT.md`; check our own BPS, ACS and HCD data against it | Nov 15 | Core |
| N2 | Tolerances for Gate 4 (prediction and influence) added to `config/preregistration.yaml` at CP1 | Nov 12 | Core |
| N3 | Model version and "data through" date in the build and the Status panel | Nov 24 | Core |
| N4 | `contributed/` folder, metadata template, `validate_contribution.sh` (Gates 1-3) | Dec 2 | Second |
| N5 | Champion/challenger comparison in `audit.sh` (Gate 4) | Dec 2 | Second |
| N6 | "Your local values" panel in the tool | Dec 2 | Second |
| N7 | Run-it-for-your-state demo with one non-Arizona state | — | Third |
| N8 | Canonical keys, the geography crosswalk and the source-precedence rule; apply them to our own data first (Arizona city totals versus Census totals) | Nov 19 | Core |
| N9 | Duplicate detection (fingerprints and near-copy comparison) and lineage checks in `validate_contribution.sh` | Dec 2 | Second |
| N10 | Leave-one-submission-out influence and per-submitter totals in `audit.sh --challenger` | Dec 2 | Second |
| N11 | Rollback: rebuild a release with any contribution removed | — | Third |

## 9. Risks

| Risk | Mitigation |
|---|---|
| Users expect instant model updates in the browser | Say so plainly: inputs update instantly; evidence updates in versioned releases, after checks |
| The gate rejects data a legislator considers important | The rejection and its reason are logged and visible. Context-only data can still inform ranges |
| Gate tolerances chosen to admit favored data | Tolerances are pre-registered at CP1, before any contribution is tested |
| Duplicate or overlapping data counted twice, including our own | One fact, one record; one geography level per state; applied to our own data first (N8) |
| Data entry used to push the model toward an answer | Weight caps, complete-coverage rule, influence per submission and per submitter, named submitters, rollback (§5) |
| Too much to build before December 16 | Core is only the contract, the tolerances, versioning and canonical keys (N1-N3, N8). The rest is Second or Third, and the "your own state" path is a documented local workflow, not a new system |
