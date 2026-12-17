# Analysis notebooks

The analysis behind the model's numbers. Each notebook answers one question with
data, and its result goes into `config/parameters.yaml` with the notebook named as its source. The model
itself lives in `src/housing_model/`, with tests; the notebooks only call it.

## Start here

Six notebooks carry the main argument; the rest support them, and each is listed by its role below.

1. [`12_scenarios.ipynb`](12_scenarios.ipynb): the results. Each reform's added units over five years, its range, and what the public gives up or gets back.
2. [`01_permits_baseline.ipynb`](01_permits_baseline.ipynb): current law, the baseline every reform is measured against, and how well it forecast the past.
3. [`11_pays_for_itself.ipynb`](11_pays_for_itself.ipynb): whether a typical project pays for itself, which decides where the zoning reforms add units.
4. [`21_supply_curve.ipynb`](21_supply_curve.ipynb): how much building responds when it pays more, which sets the fee cut's result.
5. [`20_leave_one_precedent_out.ipynb`](20_leave_one_precedent_out.ipynb): whether the uptake rates carry from one place to another, tested by a rule written before the run.
6. [`25_scottsdale_blind_test.ipynb`](25_scottsdale_blind_test.ipynb): the blind test, a prediction for a city the model had never seen, scored by a rule fixed before the count.

## Every notebook, by role

### Current law: the baseline

What Arizona and every other state would permit over five years with no change in law, and how far to trust that forecast.

| Notebook | Question | Feeds |
|---|---|---|
| [`01_permits_baseline.ipynb`](01_permits_baseline.ipynb) | How many housing units does each county permit each year, in which kinds of building, and how much does that vary from year to year? | The baseline: its method and range |
| [`14_baseline_window.ipynb`](14_baseline_window.ipynb) | Which baseline method forecasts each state's permits best, can one method serve every state, and how much does the choice change the reforms' results? | The baseline method for each state |

### What a project costs and is worth

Whether a typical house, ADU or 2-6 unit building pays for itself in each county: costs, rents, values and taxes.

| Notebook | Question | Feeds |
|---|---|---|
| [`02_cost_and_price.ipynb`](02_cost_and_price.ipynb) | Where in Arizona do houses sell for well above what they cost to build, and do those counties permit more? | The pro forma; the supply response check |
| [`05_building_costs.ipynb`](05_building_costs.ipynb) | What does a new house cost to build in each county, and how much do the pro forma's assumptions (soft costs, the builder's required margin, a parking space) change whether a project pays for itself? | The pro forma; `soft_cost_share`, `required_margin`, surface parking |
| [`07_small_building_costs.ipynb`](07_small_building_costs.ipynb) | How should a county's cost of building a house be scaled for an ADU and for a unit in a 2-6 unit building, using only data every state has? | The ADU and 2-6 unit projects' construction cost |
| [`08_rents_by_home_size.ipynb`](08_rents_by_home_size.ipynb) | How much do rents differ by number of bedrooms, county by county, and is that data reliable enough to value ADUs and 2-6 unit buildings? | The rent each kind of project is valued at |
| [`09_rental_values.ipynb`](09_rental_values.ipynb) | What operating costs and capitalization rates do real small rental properties show, and how sure can we be of them? | The cap rate and operating cost dials |
| [`10_property_tax_rates.ipynb`](10_property_tax_rates.ipynb) | Can free national data give a usable effective property tax rate for every county, and how well does it describe the new units a reform adds? | Property taxes added back, the legislator's side of the core question |
| [`11_pays_for_itself.ipynb`](11_pays_for_itself.ipynb) | How much margin per unit does each kind of project leave in Maricopa today? | The developer's side of the core question and its three lines |
| [`16_apartment_values.ipynb`](16_apartment_values.ipynb) | Would valuing apartments from their rent, as investors do, price them higher than cost plus a builder's margin, and how much would that move the fee cut? | The apartment cost floor (kept) |
| [`17_floor_area_ratio.ipynb`](17_floor_area_ratio.ipynb) | How many units of a typical size fit on each county's typical lot under different floor area ratio caps, and where would a cap change the 2-6 units result? | The Simulator's floor area ratio dial |
| [`24_building_code_test.ipynb`](24_building_code_test.ipynb) | If Arizona's middle-housing law removes the commercial code's cost jump where it applies, do triplexes to sixplexes pay for themselves there? | A test of the triplex cost jump, not a forecast |
| [`26_house_on_the_lot.ipynb`](26_house_on_the_lot.ipynb) | If a 2-6 unit building must replace the house already on the lot, do the counties where it pays for itself change? | A check of the house a 2-6 unit building replaces; changes no parameter |

### How fast newly allowed housing gets built

How many ADUs and 2-6 unit buildings past reforms produced each year, and how strongly building responds when it pays more.

| Notebook | Question | Feeds |
|---|---|---|
| [`03_uptake_precedents.ipynb`](03_uptake_precedents.ipynb) | When a place allows ADUs or 2-6 units on single-family lots, how many are permitted each year per 1,000 single-family homes? | `new_type_uptake`; the evidence view |
| [`04_reform_outcomes.ipynb`](04_reform_outcomes.ipynb) | After a state or city made ADUs and 2-6 unit buildings easier to build, how many were permitted, how fast, and did other housing fall? | The evidence view; a check on `new_type_uptake` |
| [`06_supply_response_and_uptake.ipynb`](06_supply_response_and_uptake.ipynb) | When a reform makes building cheaper, how many more housing units get permitted, and when it makes a new kind of housing legal, how many get built each year and how fast does that build up? | `supply_response_to_cost`, `new_type_uptake`, `uptake_ramp_first_year_share` |
| [`13_profit_and_permits.ipynb`](13_profit_and_permits.ipynb) | Does a county's margin per unit predict how often small buildings are permitted there, so uptake could rise smoothly with margin instead of switching between two rates? | Whether uptake should rise with margin (it stays a switch) |
| [`21_supply_curve.ipynb`](21_supply_curve.ipynb) | Can we measure the supply response (how much permits rise when building pays more) from recent public data, for every state and for Arizona? | `supply_response_to_cost`, measured |

### The reforms and their cash value

The three reforms' added units and what the public gives up or gets back, with the what-ifs beside them.

| Notebook | Question | Feeds |
|---|---|---|
| [`12_scenarios.ipynb`](12_scenarios.ipynb) | For each of the challenge's three scenarios, how many more housing units come over five years, what does the public give up or get back, and how does it change whether a typical project pays for itself? | The scenarios and the outputs of the core question |
| [`19_fee_categories.ipynb`](19_fee_categories.ipynb) | What do Arizona cities charge in each of the challenge's four fee categories, and do the categories differ in how much of a cut goes into land prices, the time they cost, and when they are paid? | The "after fees" line and the fee category dials |
| [`22_revenue_arizona.ipynb`](22_revenue_arizona.ipynb) | Under Arizona's tax rules, how much do the added units pay back, to whom, and what does the public give up or get back per added unit? | What added units pay back under Arizona's tax rules |
| [`27_cost_of_services.ipynb`](27_cost_of_services.ipynb) | Once the services new housing needs are counted, what do Arizona's added units pay back to the public within five years? | A check of the payback net of the services new housing needs; changes no parameter |
| [`29_bond_yields.ipynb`](29_bond_yields.ipynb) | What would the city fees the fee cut forgoes per added unit cost a city to borrow, or earn if invested, at today's bond yields? | An illustration of the fee cut's cost against bond yields; changes no parameter |
| [`31_targeted_fee_cut.ipynb`](31_targeted_fee_cut.ipynb) | If Arizona halved fees only for buildings of two or more units, instead of for every unit, how many units would it add and what would it forgo per added unit? | A what-if beside the challenge's fee cut; changes no parameter |
| [`33_where_reforms_reach.ipynb`](33_where_reforms_reach.ipynb) | In Arizona, how much of today's building and of each reform's added units falls in mostly-infill cities against fast-growing cities and land outside city limits, in cities above and below 75,000 people and by building type, and what separates the counties where a typical ADU or 2-6 unit project pays for itself from those where it does not? | A check of where each reform's added units fall, by place; changes no parameter |
| [`34_parking_reduction.ipynb`](34_parking_reduction.ipynb) | If Arizona's cities stopped requiring parking for buildings of two or more units, how much would a builder save per unit, and how many housing units would that add over five years? | The parking reform, run by a rule fixed in advance (PARKING-REDUCTION); shows the model's results and the check without Cincinnati |

### Tests against real data

Where the model is checked against places and years it was not built from, or against another model.

| Notebook | Question | Feeds |
|---|---|---|
| [`15_outliers.ipynb`](15_outliers.ipynb) | Across all 3,144 counties, which results look unusually high or low, is that the market or the data, and how far can states without their own housing law be trusted? | How apartments are priced and missing land and costs are filled |
| [`20_leave_one_precedent_out.ipynb`](20_leave_one_precedent_out.ipynb) | If one past reform is left out and the uptake rate rebuilt from the rest, does the rebuilt rate predict what the left-out place permitted? | A check on the uptake rates, written down in advance |
| [`23_terner_tucson.ipynb`](23_terner_tucson.ipynb) | How do HousingCast's Pima County results for halving fees and up to six units a lot compare with Terner's forecast for Tucson, and why do they differ? | A comparison for the paper and the Audit tab |
| [`25_scottsdale_blind_test.ipynb`](25_scottsdale_blind_test.ipynb) | Does the model's ADU machinery, built only from Mesa and Tempe, predict how many ADUs a city it has never seen added in its first year under Arizona's ADU law? | The blind test's prediction, fixed before anyone counts; results to come |
| [`28_adu_law_event_study.ipynb`](28_adu_law_event_study.ipynb) | Did ADU permits in Mesa and Tempe rise after HB 2720 took effect by more than their own past variation and general building activity would explain? | A check of HB 2720 in Mesa and Tempe against their own trend and placebo years; changes no parameter |
| [`30_precedent_event_studies.ipynb`](30_precedent_event_studies.ipynb) | After Seattle's 2019 ADU reform, California's 2020 ADU law and California's 2022 duplex and lot-split law (SB 9), did the permits each allows rise by more than each place's own trend and year-to-year swings explain, and how do SB 9's uptake and Auckland's and Chicago's broader upzonings compare with the model's middle-housing rate? | A check of Seattle's, California's and SB 9's permits against their own pre-reform trends, beside Auckland's and Chicago's upzonings; changes no parameter |
| [`32_pooled_uptake.ipynb`](32_pooled_uptake.ipynb) | Pooling every reform precedent we have counts for, what built-up uptake rate do ADUs and middle housing show, and how wide is the range for a new place against the model's low-to-high range? | A check of the uptake ranges against every precedent pooled, written down in advance; changes no parameter |

No notebook was ever numbered 18; the numbers skip from 17 to 19.

**Every methodological choice is justified here.** When the model uses a method or setting, such as the
baseline's window or cap, the notebook shows the data behind the choice, so a reader can check it.

**The methods are statistical, not machine learning.** The data are small (15 Arizona counties, a few
precedent reforms) and the questions are about cause and effect, so we use trends, rank correlations,
count regressions and before-and-after comparisons, each with its uncertainty. A machine learning model
may be used only as a benchmark for the simple one.

## Rules

`tests/test_notebooks.py` checks these on every commit:

- **No model logic here.** Notebooks define no functions or classes; anything worth keeping becomes a
  tested function in `src/`, which the notebook then calls.
- **Saved with their outputs**, so tables and figures show on GitHub. Outputs may hold no personal data
  (owner names, addresses, e-mails, phone numbers), and no notebook reads the blind test's closed records.
- **Outputs from the current model.** Each notebook prints the model version in its first code cell. Outputs
  from an older version are listed as a note until the freeze (December 10, 2026), then fail.
- **Runs top to bottom from a fresh start.** The test runs every code cell in order (skipped when the data
  have not been downloaded).

## Running them

From the repository root, after `scripts/get_data.sh` has downloaded the data:

```
pip install -r requirements.txt   # includes ipykernel, the kernel the notebooks run on
```

To run every notebook top to bottom and save its outputs, tables and figures included:

```
bash scripts/run_notebooks.sh          # all of them, in order
bash scripts/run_notebooks.sh 05 12    # only notebooks 05 and 12
```

Or open them in VS Code (with its Jupyter extension), which uses ipykernel. The browser app
(`jupyter notebook`) is left out of `requirements.txt` on purpose: it brings in two packages under the
MPL-2.0 licence, which the challenge does not allow. Install it outside the project if you prefer it.

Figures share one look (`src/housing_model/figures.py`): each reform keeps one colour, and every figure has
a plain-language title, its units and its source.
