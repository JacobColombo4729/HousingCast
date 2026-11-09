# HousingCast: product summary

**Companion to plan v4** · November 9, 2026 · Draft for team review at CP1 (November 12)

A two-page overview of the **tool**. The research it is built on is summarized in [RESEARCH_SUMMARY.md](RESEARCH_SUMMARY.md); full detail is in [plan_v4.pdf](plan_v4.pdf) and its addenda.

---

## What it is

**HousingCast is a dashboard that estimates how many homes a state housing reform would add over five years, and shows why you can trust the answer.**

Tagline: *Housing reform forecasts you can check.*

It answers the question legislators actually ask, "if we passed this reform, how many more homes would be permitted?", with a range in plain words, the assumptions that drive it, and what the tool cannot tell you. Arizona is the first state; the engine is built to run any state.

## Who it is for

| User | What they need | What they get |
|---|---|---|
| **Legislators and staff** | A clear answer in ten minutes, in their own terms | A headline range, levers they debate (coverage threshold, implementation), local values they can enter |
| **Policy analysts and think tanks** | To see and challenge the method | The study layer: hypotheses, validation, "trace this number", the audit |
| **Other states** | To use it without rebuilding it | A new state configuration, not new code; contributed evidence through the four gates |
| **Challenge judges** | Transparency, replicability, usability, soundness, insight | All five, visible on screen (A4) |

## What it does

**Answer.** Pick a reform (ADU extension, parking reduction, a 50% fee cut; middle housing as a stretch). See added permits over five years as a range, by year and by city, against the baseline.

**Explain.** For any number: what drives it (tornado chart), how it builds up (raw effect → ramp-up → implementation → market feedback), and where it came from ("trace this number" down to the source file and its checksum).

**Adjust.** Move evidence-bounded sliders, change the coverage threshold (75,000 → 25,000 → all cities), or enter **your local values** (fees, parking minimums, coverage dates). Results update instantly and are labeled "Your values" next to "Our estimate".

**Prove.** A hypothesis scoreboard with pass marks committed before any test ran; an evidence map of the states the model learned from; the California test, where a model never trained on California predicts what its cities did; predictions sealed in git and scored as new data arrives; a "Check our work" screen showing every test and check, including failures.

**Grow safely.** New evidence enters through **four gates** (Fit, Quality, Integrity, Value) and lands in numbered releases with a public contribution log. Data that does not improve predictions for places the model has not seen does not get in. **Data counts once:** a second copy of a fact is refused or settled by source precedence, weight is fixed per state so volume cannot buy influence, and every change is a named, reversible release.

## Signature features

| Feature | Why it matters | Tier |
|---|---|---|
| Hero map and headline range | First impression; the answer in one screen | Core |
| Capacity → production funnel | Shows what's allowed versus what will get built, and why our number is smaller than capacity-map tools | Core |
| Coverage-threshold slider | The lever Arizona bills are written around | Core |
| Hypothesis scoreboard and evidence map | Makes the research visible; shows the model learns from many states and depends on none | Core |
| Trace this number; Check our work | Every number traceable; every check visible | Core |
| Time machine (the California test) | A model never trained on California predicts the state with the most ADU data | Second |
| Sealed predictions | Predictions made before the data existed, scored live at the finals | Second |
| Data entry tool: local values, gate tracker, contribution log, version timeline | The model improves with new evidence, with safeguards | Second (wizard: Third) |
| District brief | Results for each legislator's district, labeled as allocated from cities | Third |

## How it works, briefly

- **One master equation:** added permits = exposure × effect per unit of exposure.
- **Effects learned, not assumed:** from states that reformed years ago, carried to Arizona through local conditions, tested on states the model never saw and on Arizona's own 2024 law.
- **Precompute, then publish:** Python runs the model and the audit; the dashboard is a static site that only reads results. It runs offline on a laptop from one command.
- **One source for everything:** the dashboard and the research publication read the same results file, so every number matches.

## What makes it different

Most entries will **assume** how strongly a reform works and **show** where it could apply. HousingCast **measures** effects from real reforms and **tests** whether its method predicts places it has not seen, then puts that evidence on screen. See [A4](addenda/A4_differentiators.md).

## What it is not

- Not a parcel-by-parcel forecast: results are by city and statewide.
- Not a sum of reforms: scenarios compete for the same lots and are never added.
- Not a chatbot: every number is traceable to data and a documented step.
- Not a hosted service: it runs locally. A hosted contribution portal is future work.

## Delivery and status

| Item | Date |
|---|---|
| Decisions and visual direction (CP1) | November 12 |
| Core model and Core dashboard (CP2) | November 26 |
| Dashboard complete; Second-tier features (CP3) | December 4 |
| Submission: dashboard, repository, publication, deck, video | December 15-16 |
| Finalist demo | January 20, 2027 |

**Open source:** Apache-2.0. **Data:** public and keyless, downloaded by `scripts/get_data.sh` and verified by checksum.

## Beyond the challenge

Every state that adds checked data makes the model better for every other state; the four gates are what make that claim credible. The path after the challenge: pilot with one or two more states using their own configurations, then a hosted contribution portal with scheduled releases.

## Where to read more

| Topic | Document |
|---|---|
| Dashboard screens, data entry tool, demo, deck | [A5](addenda/A5_dashboard_and_presentation.md) |
| The four gates and the data contract | [A3](addenda/A3_data_contributions.md) |
| Testing and "Check our work" | [A2](addenda/A2_testing_and_auditing.md) |
| Competitive positioning | [A4](addenda/A4_differentiators.md) |
| Everything, with schedule and decisions | [plan_v4.pdf](plan_v4.pdf) |
