# A4. Differentiators: how HousingCast stands out

**Addendum to plan v4** (`planning/plan_v4/plan_v4.pdf`) · **Date:** November 9, 2026 · **Status:** draft for team review at CP1 (November 12)

Supports **Part III.2 (competitive positioning)** of plan v4. It sets out what other teams will likely build, where those approaches are weak, and the differentiators we invest in. How these appear on screen and in the demo is in **A5**.

Items marked **verify** are checked before we promise them in the tool, the deck or the demo.

---

## 1. Positioning in one line

**Housing reform forecasts you can check.** Other entries will ask judges to trust a number. Ours shows how the number was learned, how well the method predicted places it never saw, and what it cannot tell you.

Stated as the project's structure: the model **learns** from states that already reformed, is **proven** on Arizona's own 2024 law, and is **built** to run on any state.

## 2. What other teams will likely build

| Likely approach | Why teams choose it | Where it is weak |
|---|---|---|
| **Parcel and zoning capacity maps** (count eligible lots, multiply by allowed units) | Uses the GIS portals in the official data list; looks impressive | Capacity is not production. To get a number they must assume an uptake rate, often 1-2% taken from a single California study |
| **Pro forma or feasibility simulator** (does a project pay off on a typical lot?) | Natural fit for the fee and parking scenarios | Rarely checked against real outcomes; very sensitive to land prices |
| **Elasticity calculator** (cost change × published supply elasticity) | Simple and explainable | The same for every place; does not learn from reforms that happened |
| **Machine-learning permit forecast** | Looks sophisticated | Hard to explain; predicts the trend, not what a reform changes |
| **Polished dashboard with an AI chat assistant** | Easy to demo; free Copilot and models were provided | Every team can build one; answers cannot be verified, and judges penalize what cannot be explained |
| **Equity and co-benefit overlays** (displacement risk, travel, emissions) | Extends the policy story | Usually adds results the model cannot support |
| **"Upload your own data"** (a file upload that feeds the model or a map) | The datasets webinar said end users will bring their own data | Usually no rules on what gets in: a bad file silently changes results, and nothing records what changed or why |
| **Stacked scenarios** ("all five reforms add X homes") | A big headline number | Double counts: reforms compete for the same lots and builders |

The common pattern: most teams will **assume** how strongly a reform works and **show** where it could apply. Few will **measure** the effect from real reforms or **test** whether their method predicts anything.

## 3. Our differentiators

Ordered by how much they help us win, except number 10, which is the product's long-term edge and is described in §4. Most strengthen pieces already in plan v4.

| # | Differentiator | What it is | Main criteria | Cost | Tier | Where planned |
|---|---|---|---|---|---|---|
| 1 | **Predicted states it never saw, including California** | Leave one state out, plus **the California test**: the model is never trained on California, the state with the most ADU data, and predicts its 2020-2023 ADU response, shown next to what happened. "We didn't train on California; we predicted it." | Soundness 15%, Replicability 25% | Low | Core (LOSO); Second (California test) | A1 §2.2, §4; A2 |
| 2 | **Sealed predictions, scored at the finals** | Arizona and Washington predictions committed to git with dates before December 16; at the January 20 demo, scored against Census monthly permit data published after submission (**verify** release timing) | Transparency 30%, Soundness | Low | Second | A2 (pre-registration); A5 (demo) |
| 3 | **Arizona's own natural experiment** | HB 2720 covered cities above 75,000 only. Covered vs uncovered cities, before and after, tested first on Oregon's threshold laws | Policy Insight 10%, Soundness | Medium | Second | Plan v4 Part I.1; A1 §3.1 |
| 4 | **Capacity next to production** | Show what other teams lead with (eligible lots) next to expected permits, with the gap explained; logic test that production never exceeds capacity | Transparency | Low | Core | A5 (funnel) |
| 5 | **Levers legislators debate** | Coverage-threshold slider (75,000 → 25,000 → all); results by legislative district, allocated from cities and labeled as an allocation (**verify** free boundary files) | Usability 20%, Policy Insight | Low (slider); Medium (districts) | Core (slider); Third (districts) | A5 |
| 6 | **Net homes, not gross** | Total-permit outcome; one line reading "Gross ADUs X; net added homes Y" | Soundness, Transparency | Low | Core | Plan v4 Part I.3 |
| 7 | **"Check our work" in the tool** | Tests, data checks and validation results shown to the user, including failures | Transparency, Replicability | Medium | Core (4 panels) | A2 |
| 8 | **Works in another state, live** | Nevada or Oregon run end to end with the same commands and different inputs | Replicability 25% | Medium | Third | A3 §7 |
| 9 | **Every assumption traceable to a person or a paper** | Expert interviews logged as dated sources tied to the input range they changed, shown in badges | Transparency | Low | Core | Plan v4 Parts I.1 and III.5 |
| 10 | **A model that grows safely: the data entry tool and four gates** | Users change local values instantly; new evidence passes four gates (Fit, Quality, Integrity, Value) before it can change the model, and enters in numbered releases with a public contribution log | Replicability 25%, Transparency, Usability | Medium | Core (contract); Second (local values, gate tracker, log); Third (wizard) | A3; A5 §4 |

## 4. The data entry tool as a differentiator

Other teams are likely to offer some form of "bring your own data", because the challenge expects it. Few will say what they keep out. Ours is built around that question.

**What makes it different**

| Their likely version | Ours |
|---|---|
| One upload box; data goes straight into results | Two doors: **local values** change assumptions instantly; **evidence** goes through the gates before it can change the model |
| No rules on what is accepted | A data contract with four slots (outcome, reform event, condition, parameter range); anything that fits none is refused |
| Results change silently | Every accepted change is a numbered release with a change record; every rejection is logged with its reason |
| More data assumed to be better | Gate 4 accepts data only if it improves predictions for states the model has not seen |
| Tests can be quietly contaminated | Gate 3 keeps Arizona's post-2024 outcomes and forward-test states out of training until their predictions are scored |

**The four gates, in one line each** (defined in A3 §4)

1. **Fit:** is this a kind of data the model can use, with a source, a license and no personal data?
2. **Quality:** is it internally sound?
3. **Integrity:** would it compromise our tests or let one source dominate?
4. **Value:** does it make the model better at predicting places it has not seen?

**Why judges will care**

- **Replicability and scalability (25%):** it is the mechanism by which "another state needs new inputs, not new code" actually happens, with safeguards.
- **Transparency (30%):** rejections and reasons are public, and the version timeline shows how each release changed the results.
- **Usability (20%):** a legislator's most common need, "our fees are different", is met instantly without touching the model.
- **Demo:** two prepared submissions, one Accepted and one Rejected at Gate 1, make the safeguards visible in under three minutes (A5 §4.5).

**Making it robust**

- Prepare and test the demo submissions end to end before the finals; never improvise one live.
- Write each rejection reason for a non-technical reader, with what would fix it.
- Fix the Gate 4 tolerances at CP1 so the gates cannot be tuned to admit favored data.
- Run our own datasets through the same gates; if our data had to pass, so does everyone's.

## 5. Making existing features more robust

Several differentiators are already planned; these steps turn them from present to convincing:

- **Validation:** publish the leave-one-state-out results per state, not as one average, and include states we predict badly.
- **Pre-registration:** commit thresholds at CP1 and quote the commit in the tool; never edit them afterwards (a later change is a new, dated entry).
- **Uncertainty:** keep ranges everywhere; the tornado chart names the assumption that matters most for each scenario.
- **"Do not add" scenarios:** explain in one sentence why scenarios cannot be summed; competitors who stack will be noticed.
- **Data provenance:** checksums verified on every build (already true for `scripts/get_data.sh`).

## 6. Where not to compete

- **An AI chat assistant.** Many teams will build one, and a free-form chatbot conflicts with our main strength: every number is traceable. If we add AI at all, keep it narrow: "explain this number", reading only the audit report and the figures register.
- **Stacked totals.** Keep the "do not add" rule.
- **More scenarios.** Three done well, plus the Oregon-based middle housing estimate, beat five assumed.

We *do* compete on visual quality: the dashboard is the presentation (A5). The difference is that our visuals show evidence other teams cannot produce.

## 7. The recommended package

- **Demo story (1 + 2 + 3):** how well the method predicted places it never saw; Arizona's own test; a prediction sealed before the data existed, scored now.
- **Legislator story (4 + 5):** real levers, results they recognize, and an honest gap between what is allowed and what gets built.
- **Product story (7 + 8 + 10):** every state that adds checked data makes the model better for every other state; the four gates and the audit make that claim credible.

Together these cover all five scoring criteria. Items 2, 4, 5 (slider) and 6 are cheap; the district view is the only one needing new data.

## 8. Open items

| Item | Action | Owner | Due |
|---|---|---|---|
| Census monthly place-level permit release timing | Confirm that data for months after December 16 will be public by January 20 | — | Nov 19 |
| Arizona legislative district boundaries | Confirm a free, keyless source and license | — | Nov 26 |
| California test feasibility | Confirm HCD APR city-level ADU counts cover 2018-2023 well enough to score the prediction | — | Nov 20 |
| Arizona early adopters | Confirm which Arizona cities legalized ADUs locally before HB 2720, and when (A1 task D16) | — | Nov 12 |
