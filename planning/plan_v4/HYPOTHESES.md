# HousingCast: research questions and hypotheses

**Companion to plan v4** · Confirmed November 11, 2026 (decision log D-025, D-026) · Pre-registration version 1.0

This is a readable summary of what the project tests and what counts as passing. The binding version is [`config/preregistration.yaml`](../../config/preregistration.yaml), committed on November 11 **before any test was run**. If the two ever differ, the YAML file governs.

Any later change is made by a new, dated entry in the [decision log](notes/decision_log.md) saying what changed and why; the original stays in the git history. Every result, pass or fail, is shown on the dashboard's hypothesis scoreboard and in the research publication.

---

## The question

**If Arizona adopted a given state-level housing reform, how many more housing units would be permitted over the next five years than under current rules, and how confident can we be?**

Core scenarios (D-016): extending HB 2720's ADU rules to cities and towns of 75,000 or fewer, reducing parking requirements, and cutting development fees by 50%. The outcome is total units permitted (D-017).

## Research questions

| | Question | Answered by |
|---|---|---|
| **Q1** | How much did comparable reforms change permitting where they were adopted, and how did that vary with local conditions? | H1, H4 |
| **Q2** | Do relationships estimated in some states predict outcomes in states the model has not seen? | H2, H5, H6, H7, forward tests |
| **Q3** | What do those relationships imply for Arizona over five years, and with what uncertainty? | H3; the Monte Carlo ranges |

## Terms used below

| Term | Meaning |
|---|---|
| **Response** | For one place and one reform: the change in total units permitted per 1,000 existing single-family homes, averaged over the years after the reform, compared with what would otherwise have happened (the stacked event study's estimate) |
| **Error (MAE)** | The average gap between predicted and measured response across the places being scored |
| **Range** | The model's 80% range: the 10th to 90th percentile of its Monte Carlo runs |
| **No-covariate benchmark** | Predicting every held-out place with the training average, ignoring local conditions |
| **Naive benchmark** | Predicting every place in a held-out state with the other states' average response |
| **Seed** | One random seed (20261216) for every Monte Carlo run and resample, so results can be reproduced exactly |

---

## Hypotheses at a glance

| | Hypothesis | Pass mark, in plain words | Reasoning |
|---|---|---|---|
| **H1** | Local conditions predict the response | At least **5% less error** than giving every place the average. Use the simpler linear model unless the complex one is **2% better** | A modest bar that still shows conditions matter; the simpler model wins ties |
| **H2** | Predicts states it hasn't seen | At least **10% less error** than the other states' average, and better in **two thirds** of held-out states | The central claim gets the highest bar, and no single state can carry it |
| **H3** | Predicts Arizona's HB 2720 response | Measured change falls **inside the model's range** and in the **predicted direction** | With one or two years of data, a range test is the honest standard |
| **H4** | Response is largest where building pays | Top third of places by feasibility responds more than the bottom third, with **90% confidence** | A simple test of the economic mechanism the plan relies on |
| **H5** | Predicts California without training on it | California's statewide total falls **inside the range**, and city rankings correlate at **0.30 or more** | Checks both the overall level and which cities respond more |
| **H6** | Adaptive weighting beats equal weighting | At least **5% less error** than equal weights, and not worse in more than half of states | Worth the extra complexity only if it clearly helps; if not, equal weights stay |
| **H7** | No effect where nothing changed | The 80% range **includes zero** in both Nevada and Idaho under fake reform dates | Guards against mistaking Sunbelt construction booms for reform effects |

## Hypotheses in detail

### H1 · Pre-reform conditions predict the post-reform change in permitting
- **Tested by:** held-out places, five folds grouped by place, against two benchmarks: the no-covariate benchmark and a regularized linear model.
- **Passes if:** the chosen model's error is **at most 95%** of the no-covariate benchmark's.
- **Model choice:** the linear model is reported unless the causal forest's error is **at least 2% lower**.
- **If it fails:** reported as a finding; the simpler model is used. · **Tier:** Core

### H2 · Relationships estimated in some states predict another state
- **Tested by:** leave one state out across the ADU training states (D-018).
- **Passes if:** pooled error is **at most 90%** of the naive benchmark's, **and** the model beats the naive benchmark in **at least two thirds** of held-out states.
- **If it fails:** reported as a finding, with results for each state. · **Tier:** Core

### H3 · The model predicts early ADU permitting in Arizona cities covered by HB 2720
- **Tested by:** covered cities **without** an earlier local ADU ordinance (Queen Creek, Tucson and Phoenix excluded, D-026), against uncovered cities, 2025 onward. Predictions are committed before Arizona post-law data are examined.
- **Passes if:** the measured aggregate change falls **inside the model's range** **and** has the **predicted sign**.
- **If it can't be run:** shown as "Not yet testable", with the reason (for example, city records not received). · **Tier:** Second

### H4 · Permitting responds most where building is financially feasible
- **Tested by:** places split into thirds by a feasibility index (rent relative to home value and construction cost, measured before each reform).
- **Passes if:** the top third's response exceeds the bottom third's, with a **90% bootstrap interval** of the difference **above zero**.
- **If it fails:** reported as a finding about what drives the response. · **Tier:** Core

### H5 · A model trained without California predicts California's ADU response after its 2020 laws
- **Tested by:** predicting each California city's 2020-2023 response from the other states, scored against California's state ADU counts converted to the same measure.
- **Passes if:** California's statewide total falls **inside the model's range**, **and** the Spearman rank correlation across cities is **at least 0.30**.
- **If it fails:** reported as a finding; California is never added to training to fix it (D-004). · **Tier:** Second

### H6 · Target-adaptive weighting predicts held-out states better than equal weighting
- **Tested by:** nested leave one state out; the weighting rule sets each held-out state's weights from that state's conditions alone.
- **Passes if:** pooled error is **at most 95%** of equal weighting's, **and** adaptive weighting is not worse in **more than half** of held-out states.
- **If it fails:** equal weights stay (D-019) and the result is reported. · **Tier:** Second

### H7 · The model predicts no effect where no reform happened
- **Tested by:** placebo reforms in the control states, Nevada and Idaho, with dates matching the training events' timing, run through the same pipeline as a real reform.
- **Passes if:** the 80% range for the predicted aggregate effect **includes zero in both** Nevada and Idaho.
- **If it fails:** a warning that the model may be picking up growth trends rather than reforms; reported prominently. · **Tier:** Core

---

## Rules for new data (A3)

New evidence enters the model only if it passes four gates (D-006). The numeric rules:

| Rule | Threshold | Reasoning |
|---|---|---|
| **Prediction (Gate 4)** | Leave-one-state-out error with the new data must **not rise at all** | Data that doesn't help predict unseen states doesn't get in. Both runs use the same seed, so any rise is real |
| **Stability (Gate 4)** | Each condition Step 2 selects as "core" must be chosen in **at least 70%** of 100 resamples | Plan v4's rule that core conditions must matter consistently |
| **Review** | A person reviews and logs a decision if Arizona's middle estimate moves **10% or more**, or either end of its range moves **15% or more** | Routine data, such as a new permit year, passes; large shifts get a person's attention |
| **Influence** | Review if one submission moves Arizona's middle estimate by **more than 5%**, or all of one submitter's accepted data together move it by **more than 10%** | Catches one big push, or the same push split into small pieces |

## Forward predictions

Recorded before the outcomes exist, in dated commits to `config/preregistration.yaml` (task D13, by CP3):

| Prediction | Scored when |
|---|---|
| Washington cities after the 2023 ADU and middle housing laws (2025 compliance) | As 2026 permit data arrive; partly at the January 20 finals |
| Colorado cities after the 2024 ADU and parking laws (2025 compliance) | Same |
| Arizona HB 2720 (H3) | Committed before Arizona post-law data are examined |

---

## Related documents

- [`config/preregistration.yaml`](../../config/preregistration.yaml): the binding version
- [Decision log](notes/decision_log.md): D-025 (these numbers), D-026 (Arizona early adopters)
- [Research summary](RESEARCH_SUMMARY.md) and [plan v4](plan_v4.pdf), Part I.3

Plan v4 and its addenda still list H1-H6; H7 was added on November 11 and will be added to the plan at its next update.
