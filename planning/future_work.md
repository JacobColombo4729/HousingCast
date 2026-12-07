# Future work

Ideas we have set aside on purpose, with what we learned, so they can be picked up after the
competition. Each links to the decision that set it aside.

## To do: parking analysis across the whole project (Jacob, 2026-11-19)

**Jacob wants parking analysis included in the entire project**, not dropped. It is the challenge's
benchmark scenario 4 (reducing parking minimums). It is left out of the current three reforms only
for now. When picked up, it runs through every part, like the other reforms:

- **Evidence and numbers:** where parking minimums bind on small Arizona projects and what a space
  costs (expert questions 11-12; notebook 5 already has surface vs structured space costs).
  `config/states/AZ.yaml` keeps an empty `parking_reduction` reform. Dropped for the submission (Jack and
  Jacob, 2026-12-07; D-174); the placeholders below were removed from `config/parameters.yaml` so nothing
  unsourced sits among the model's settings. Their last values, to start from:
  - share of small multi-home projects where the minimum binds: 0.3 (0.1 to 0.5), Assumed, no source
    (expert questions 10-11);
  - parking cost saved per unit where a minimum binds: $25,000 ($5,000 to $29,000), Assumed; the high end
    is R5 p11 ($29,000 per above-ground structured space in Phoenix), the land under a surface space is
    $1,100 to $1,800 (notebook 5), paving unsourced (expert question 12);
  - surface space grading, paving, striping and drainage, excluding land: to source (RLB or R5's sources).
- **Limitation meanwhile:** small buildings' surface parking is not counted in their costs (the ADU and 2-6
  unit math has no parking term), so those costs may be slightly understated.
- **Model:** a parking scenario in notebook 12 and `src/housing_model/` (saving per unit x supply
  response, as for the fee cut), with tests.
- **Dashboard:** a fourth reform card in the Simulator (with "Adjust the reform" and v4's parking
  sliders: "Projects where the minimum binds", "Parking cost saved per unit"), the Pro Forma, the
  Research results and the Home tiles.

## To do: public sentiment analysis (Jacob, 2026-11-20)

**Jacob wants public sentiment analysis in the research, and perhaps in other parts of the project.**
Prompted by the challenge's office hours (`planning/expert_questions.md`, "What we took from office hours"): neighbours,
not would-be builders, are often what holds back ADUs and middle housing, by writing to local politicians and
pressing cities to delay or narrow state laws. The model today counts what a reform allows and whether
projects pay for themselves, but not whether residents and cities resist it.

Not yet decided:

- **Where it goes.** At least the Research tab, as context for the uptake and implementation assumptions.
  Possibly elsewhere, for example as evidence for an implementation dial (how fully cities carry out a state
  law) or in county notes.
- **What to measure, and from what data.** To choose. Any source has to meet the challenge's data rules
  (downloadable by script, free, no account) and must not bring personal data into the repository: public
  comments and meeting records carry names, so only counts or summaries could be kept.
- **How it enters the numbers, if at all.** Evidence beside the results, or an input to the model.

## A local AI assistant in the dashboard (removed by D-123)

**What it was.** Mockup v4 had an "Ask AI" sidebar and a Chat tab. A small open-licensed language
model ran entirely on the reader's computer, either in the browser (the WebLLM library, using the
graphics chip through WebGPU) or through Ollama. It answered questions from a snapshot of the
project's public documents and the dashboard's figures, could draft an audit check with `/check`,
and opened an intake card for a reader's own file with `/data` (the model never saw the file). A
local server set a Content-Security-Policy so the page could connect only to itself and Ollama.
Decisions D-045 to D-050.

**Why it was removed.** It was not in Plan E's must-ship list (D-111) and none of it was tested
(AVOID-5). It carried a 6.8 MB vendored library, a model downloader with network access, and
download endpoints in the server, which reviewers flagged (docs/reviews/2026-11-14). Its document
snapshot went stale within days. The time is better spent on the cost engine and the three views
(D-123, settling P-19).

**What to keep if it returns.**
- Run it on the reader's computer only, never through a hosted API, so nothing a reader types or
  uploads leaves their machine; keep the Content-Security-Policy that enforces this.
- It explains; it never produces an estimate. Every number comes from the tested model.
- Give it the committed, current documents (decision log, plan, notebook findings, assumptions
  file), rebuilt with each release, not a hand-made snapshot.
- Ship it with tests from the start: the server's allowlist and headers, the downloader's
  checksums and host list, and the chat's handling of the model's replies.
- Disclose any pretrained model and its licence (DISC-2).

**Useful starting points.** The removed code is in git history before D-123:
`design/mockups/v4/js/ai.js`, `llm.js`, `chat.js`, `scripts/get_ai_model.py` and the model routes of
`scripts/serve_dashboard.py`.

## The cost of waiting (Arizona calculation A3; moved here 2026-11-25)

Interest a builder carries while a rezoning waits on SB 1162's clock (30 days to completeness, 180 to a decision:
about $2,760 a unit on a Maricopa lot, $1,990 in Pima) and saved by Laws 2026, ch. 121's fee deferral ($240-$410
over six months), as a cost line in each pro forma. Valued in notebook 19, not in the engine. Small for this
project: ADUs and middle housing under state law need no rezoning, and the amounts change no county's verdict.
For the paper, one sentence: by-right reforms also spare builders the rezoning clock.

## Other ideas

- **A second full thin-data state from another region** (Kentucky was the best candidate), after
  the core ships (D-122).
- **Submitted data through gates** (v4's Data tab): readers adding local permits or fees, checked
  for format and quality before entering a versioned release (D-039).
- **Project view with a developer's own numbers** (read-only during the competition, D-111).
- **A measured cap rate for small rentals in Maricopa** (Arizona layer, D-125). The Assessor's
  Apartment Master has actual rents by bedroom for 3,254 rental properties but no sale prices; the
  Residential Master has sale prices, but which use codes are 2 to 4 unit buildings is not defined in
  the files. Needs the Arizona Department of Revenue's property use code definitions and a match of
  sales to rents. Set aside on 2026-11-18 for time.
- **Valuing ADUs by what they add at resale** (Brueckner and Thomaz 2023 estimate 7-9% in Los
  Angeles; not checked by a person) and **2 to 6 unit buildings sold as townhomes or condos**, as
  sensitivities beside the rent-based values.
- **Property taxes by state law:** for Arizona, moved into the queue as part of E11 (Arizona calculation A2,
  2026-11-25); New Mexico's (new construction at full value, Department of Finance and Administration rates)
  remains here.
- **Arizona's water rules** (Arizona calculation A4, set aside 2026-11-25): where new subdivisions can rely on
  groundwater under the assured water supply rules (tightened around Phoenix in 2023), and the replenishment
  cost where they join the state's groundwater replenishment district, as a cost line and a limit on where
  new housing goes. Needs the Department of Water Resources' active management area boundaries and the
  district's published fees; each rule checked by a person first.
- **City-level results for Arizona** (Arizona calculation A5, set aside 2026-11-25): results for each city the
  laws cover (75,000 or more), with each city's fees, since Arizona's ADU and middle-housing laws apply by city
  size. A change to the model's geography: two to three days.