# Prompt: direction options v2 (zero drift, data verified)

## Task

Make sure the project direction is feasible with the data actually available to us before planning begins. Work in three steps, in this order, because each one informs the next:

1. **Drift check.** Check Option D against the requirements.
2. **Data availability probe.** Download every candidate data source with an exploratory script, open it, and record what it holds in a data inventory.
3. **Tool proposal and options.** Using steps 1 and 2, propose the tool we should build, then set out Option D refined and Plan E. Compare them and recommend one, stating uncertainty plainly.

Write the result as an options note that mirrors the structure and tone of `docs/audit/OPTIONS_NOTE_2_2026-11-11.md`, at about 6 pages (a rough target; shorter is fine if nothing is lost). Every feasibility claim must rest on the inventory.

## Read first

- `docs/challenge-requirements/challenge_requirements.yaml`: the source of project requirements.
- `docs/audit/OPTIONS_NOTE_2_2026-11-11.md`: locked. Read it; never edit it.
- `planning/plan_v5/notes/2026-11-15_direction_options.md`: the previous analysis. Reuse its findings, not its length.
- The checkpoint meeting notes in `private/team-meetings/`. Private: never quote names or private details in anything committed.
- The references in `docs/references/references.yaml` (R1–R28, S1–S6, W1–W3), with R1 (Harvard GSD, "Keys to Unlock the Missing Middle") as the framework.
- `config/datasets.yaml` and `data/raw/download_log.tsv`: what we already download.
- W3 and the Terner Labs dashboard (https://housing-policy-simulator-viz.ternerlabs.org/sandiego/baseline/status_quo/total_count/#dashboard): an existing tool that other teams are likely to build something similar to. Open it and describe only what you can confirm from the page or our notes: inputs, outputs, geography and method.

## Step 1: drift check

Check every part of Option D against the requirements, quoting their exact words. Produce a short table with these columns: part of Option D | requirement and exact words | within / at risk / outside | one-line reason.

Cover at least:

- rung 3 ("Townhome and courtyard developments, about 30 to 100 homes") against the missing middle scenario requirements;
- statewide aggregation: the baseline requirement, the requirement for a baseline plus at least three scenarios aggregated to the state level, the parking scenario, and the fee scenario;
- the Arizona baseline under current law;
- the outcome definition (permits, starts, completions or stock growth, defined and justified);
- the judging preference for states with less complete data;
- schedule fit against Dec 1, Dec 10 and Dec 16.

Findings must agree with the previous analysis. Write it in the style OPTIONS_NOTE_2 would have used.

## Step 2: data availability probe

### Script

- Write `scripts/explore/probe_data_availability.py`. It is exploratory: not part of the model, and not called by `get_data.sh` or the tests. It must still follow `docs/standards/CODE_STYLE.md` and pass Ruff, so the pre-commit hook passes.
- Give each dataset one entry in a list at the top of the script: name, publisher, URL, the need it could serve (the scenario, model input, or use after the competition), and how to fetch it.
- For each dataset, the script must:
  - download the file, or a sample of a large one, into a scratch folder outside the repository (`~/housingcast_scratch/`);
  - open it and record: format, size, geography, vintage, key fields, and row count for Arizona (and for one thin-data comparison state);
  - record the finest level of detail it holds (state, county, city, project or permit, parcel), because uses after the competition with real projects need finer detail than the competition does;
  - record whether access is free, keyless and automatable, or needs an account, payment, or manual steps;
  - save the licence or terms text, or its URL, if one is published.
- Write the results to `planning/plan_v5/notes/2026-11-15_data_inventory.csv`, small and committed. Use one row per dataset with these columns: name, publisher, URL, need served, geography, finest level of detail, vintage, format, size, key fields, Arizona rows, comparison-state rows, access (free-keyless-automatable / account / paid / manual), licence (explicit text / "to confirm"), level reached, blocker, access date.
- Run the script in the device shell. If the device shell has no network for a host, the cloud workspace may be used; record which was used. If a site refuses access, record the refusal as the blocker and move on. Never work around it.

### Verification levels

- **1 found:** described on the web only.
- **2 fetched:** downloaded, opened, and checked for coverage and vintage.
- **3 cleared:** level 2, plus licence terms explicit and the automated download working.

Probe every dataset until it reaches level 2 or has a documented blocker. Only level 2 or higher may support a claim that an option or tool is feasible. Mark licences "to confirm" unless the terms are explicit.

### Datasets to probe (at least these; add any a candidate tool would need)

- **Production baseline:**
  - Census Building Permits Survey, county and place files, all states.
  - Census Survey of Construction public-use file (square footage and sales price).
  - Census Characteristics of New Housing.
- **Revenue and demand:** ACS 5-year (rents, values, units by structure type), HUD Fair Market Rents, FHFA House Price Index.
- **Costs and financing:**
  - Building Permits Survey reported construction value.
  - BLS construction wages (QCEW) and the materials price index (PPI).
  - Freddie Mac mortgage rates.
  - RSMeans or another paid cost source (expect level 1 and paid; record that).
- **Arizona local:**
  - City ADU permit records (Mesa, Tempe, Phoenix, Tucson, Queen Creek).
  - County assessor parcel data (Maricopa, Pima).
  - City development fee schedules (Phoenix, Tucson, Mesa, at least).
  - Arizona statute text for ADU and middle housing (G3).
- **Zoning:** National Zoning Atlas (check Arizona coverage).
- **Outcomes after past reforms** (check whether any reach project level):
  - Portland permit data and progress reports (R8–R10).
  - Minneapolis permit open data.
  - California HCD Annual Progress Report data (ADUs and units by jurisdiction).
  - Oregon DLCD HB 2001 implementation list (G4).
  - Houston permit or lot data, if published (R28).
- **Comparables for small multi-unit buildings:** any free source of sale prices or rents for recently built duplexes to sixplexes and townhouses (for example, Portland's middle housing sale prices behind R8 p3). Record what exists, even at level 1.
- **Transit, if the transit scenario is considered:** GTFS feeds and the National Transit Map.
- **Evidence gap, not a dataset:** published estimates of the housing supply response to cost (elasticity). Search for them and record the sources found, as references to add, not data.

## Step 3: tool proposal and options

### Tool proposal

The Challenge is methodology-agnostic. Its examples include an econometric model, a simplified pro forma simulator, a rule-based policy engine, a geospatial analysis, and a data-synthesis dashboard. A hybrid, or something none of these describes, is also acceptable.

**Candidate to test: one engine, three views.** Test it against the inventory and the Terner Labs tool. Keep, change or drop each part on the evidence; don't assume it.

- **Engine:**
  - policy rules stored as named settings per jurisdiction;
  - a simplified pro forma written as a function of one project's inputs;
  - outcomes after past reforms, kept at the finest level each source provides.
- **Policy view:** if a state passes this policy, how many more homes are likely to be permitted over five years, by county, with a range? Audience: policymakers, judges, state agencies, apartment associations.
- **Evidence view:** which past reforms back this estimate, why they were chosen, and what happened there (for example, permits by building type before and after the reform). Audience: policymakers and judges now; lenders later.
- **Project view:** open the typical project behind any county number and see every cost and revenue line. Read-only in the competition, for transparency; editable after it, as a site calculator for developers.

Describe the tool at two levels: the **method** (how numbers are produced) and the **interface** (what each audience sees and does). For each part, state its purpose. If a finding weakens a part's original purpose (for example, if another tool already does it), say whether the part still serves a different purpose, and reframe it rather than drop it, unless it serves none.

The proposal must address, in this order:

1. **Fit with the requirements and weights.** A baseline plus at least three benchmark scenarios aggregated to the state level, and the two heaviest judging criteria, Transparency (30%) and Replicability (25%), including the preference for states with less complete data.
2. **Fit with the data, view by view.** For each view: the inventory rows it depends on, their levels, and a verdict (supported / partly supported / not supported). Check whether data we already hold can power a part before calling it unsupported. Say what each view cannot do because data stalled at level 1.
3. **How it relates to our goals after the competition.** How the competition tool leads to a product for real missing middle projects and their decision makers (small developers, nonprofit builders, lenders, apartment associations, public agencies). Cover:
   - what each view becomes later: for example, a site calculator, a "what can I build here?" rules library, and a precedent and comparables pack for lenders;
   - which of those later stages the data supports today;
   - what the competition build must do now so none of them needs a rebuild.
4. **Comparison with the Terner Labs tool.** Other teams are likely to build something similar, so compare ours with it, part by part, based only on what was confirmed about it. Being similar is acceptable where it is the right method. Where we differ, say what the difference adds for judges and for users after the competition. Don't claim a difference the Terner tool doesn't confirm.
5. **Limits.** What the tool cannot tell its users, now and after the competition.

**Alternative.** Set out the strongest alternative tool in a short paragraph, argued in its best light, and say what data result would make it the better choice. If the candidate fails the data test, propose the alternative, or a better design, instead.


### Options

Set out **Option D refined** (the smallest changes to Option D that fix the drift findings) and **Plan E** (designed from scratch to fit). Each may use the proposed tool, or a variant of it; say which. For each, in this order:

- (a) **requirements and weights:** scenarios modelled at state level, and the main requirements met or at risk;
- (b) **value after the competition:** who uses it and for which real decisions; how it leads to real missing middle projects; what must be built now to keep that path open; the limits, stated plainly (including that demand from developers is unconfirmed until we validate with two or three small developers or nonprofit builders, per intention 5);
- (c) **references by Harvard GSD category:** one line per category used, with reference IDs and page numbers;
- (d) **data availability:** the datasets the option needs, each with its level from the inventory, and any gap that blocks it.

Also give, for each:

- **a rough effort estimate** in working days, and what is done by Dec 1, Dec 10 and Dec 16;
- **existing work reused.**

## Note structure (mirror OPTIONS_NOTE_2)

Rough page budget: §0 ½ · §1 ¼ · §2 ¾ · §3 ½ · §4 ¾ · §5 about 1½ per option (3 in total) · §6 ¼ · §7 and §8 ¼ together. That adds up to about 6 pages.

0. **Summary.** The recommended option and tool, whether the data supports them, the confidence level, and the single check that would change the recommendation. The team should be able to decide from this page alone.
1. **What the team wants.** The five intentions from OPTIONS_NOTE_2 in one line each, plus two more: position the tool deliberately against existing feasibility simulators such as the Terner Labs tool, which other teams are likely to imitate; and lead to a product for real missing middle projects after the competition.
2. **Has Option D drifted?** The step 1 table.
3. **Data availability at a glance.** What is level 2 or 3, what is stuck at level 1, the finest level of detail available for outcomes and comparables, and which gaps block which option or tool. Point to the inventory CSV for detail.
4. **The proposed tool.** From step 3, including how it relates to our goals after the competition and how it compares with the Terner Labs tool.
5. **The options: Option D refined and Plan E.** From step 3.
6. **Side by side.** One compact table, in the style of OPTIONS_NOTE_2 §4, with rows for data readiness, the path after the competition, and similarity to the Terner Labs tool.
7. **Recommendation.** One paragraph giving the reasoning behind the summary's verdict.
8. **Before deciding.** Three numbered steps at most.

## Zero-drift rules

- Requirements come only from `challenge_requirements.yaml`. In the note, quote their exact words and cite each one's ID from the YAML. If the Challenge text says more than the YAML, note it as a YAML gap; don't treat it as a requirement. This includes the "methodology-agnostic" passage: cite it if it is in the YAML, and otherwise flag it as a gap.
- Keep source claims (reference ID plus PDF page, or inventory row) separate from our assumptions (marked *Assumption*).
- Don't present team intentions, including the goals after the competition, as requirements.
- Effort figures are rough estimates and must be labelled as such.

## Constraints

- Change nothing in the repository except three new files: the probe script, the inventory CSV, and the options note.
- Downloads go only to `~/housingcast_scratch/`, outside the repository. Don't add data to the repository or to `config/datasets.yaml`.
- Don't edit locked files.
- Record no decision until the team chooses.
- Don't commit unless asked.

## Output

- `scripts/explore/probe_data_availability.py`
- `planning/plan_v5/notes/2026-11-15_data_inventory.csv`
- `planning/plan_v5/notes/2026-11-15_direction_options_v2.md`. It will be committed, so it must contain no private names or details.
- Reply with a summary of five lines or fewer: the recommended option and tool, plus the data gaps that matter most.