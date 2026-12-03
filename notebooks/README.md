# Analysis notebooks

The analysis behind the model's numbers (decision log D-113). Each notebook answers one question with
data, and its result goes into `config/parameters.yaml` with the notebook named as its source. The model
itself lives in `src/housing_model/`, with tests; the notebooks only call it.

| Notebook | Question | Feeds |
|---|---|---|
| [`01_permits_baseline.ipynb`](01_permits_baseline.ipynb) | How many housing units does each county permit, and how much does that vary? Why do Census counts miss middle housing? Flat or trend: which baseline forecast better, and why the 15% cap and these windows? | The baseline, its method and range (D-116) |
| [`02_cost_and_price.ipynb`](02_cost_and_price.ipynb) | Where do new units sell for well above their construction cost, and do those counties permit more? | The pro forma; the supply response check |
| [`03_uptake_precedents.ipynb`](03_uptake_precedents.ipynb) | After a place allows ADUs or 2 to 6 units, how many are permitted per 1,000 single-family homes each year? | `new_type_uptake`; the evidence view |
| [`04_reform_outcomes.ipynb`](04_reform_outcomes.ipynb) | After California's ADU laws and Seattle's 2019 reform, how many ADUs and small multi-unit buildings were permitted, and how fast? | The evidence view; a check on `new_type_uptake` |
| [`05_building_costs.ipynb`](05_building_costs.ipynb) | What does a typical new housing unit cost in each county, what is the land under a parking space worth, and how much do the soft cost share and required margin change whether projects pencil? Do the assumptions leave room for the units builders actually sell? | The pro forma; `soft_cost_share`, `required_margin`, surface parking |
| [`06_supply_response_and_uptake.ipynb`](06_supply_response_and_uptake.ipynb) | How much more building follows a cost cut, and how fast are newly allowed housing types taken up? | `supply_response_to_cost`, `new_type_uptake`, `uptake_ramp_first_year_share` |
| [`07_small_building_costs.ipynb`](07_small_building_costs.ipynb) | How should a county's cost of building a house be scaled for a small house (an ADU) and for a unit in a 2 to 6 unit building, using data every state has? How big are Arizona's ADUs? | The ADU and 2 to 6 unit projects' construction cost (settings to add) |
| [`08_rents_by_home_size.ipynb`](08_rents_by_home_size.ipynb) | How much do rents differ by number of bedrooms, county by county, and is that reliable enough to value ADUs and units in small buildings by size? What size are Arizona's ADUs in bedrooms? | The rent each kind of project is valued at (settings to add) |
| [`09_rental_values.ipynb`](09_rental_values.ipynb) | What do real small rental properties show for the cap rate and operating costs, and how sure can we be? | The cap rate and operating cost dials (D-125; defaults and ranges to set) |
| [`10_property_tax_rates.ipynb`](10_property_tax_rates.ipynb) | Can free national data give each county's effective property tax rate, and how far does it describe the new units and rentals reforms add? | Property taxes added back, the legislator's side of the core question (D-126) |
| [`11_pays_for_itself.ipynb`](11_pays_for_itself.ipynb) | Judged by who builds (D-128), how much room does a new house, an ADU and a unit in a 2-6 unit building leave in Maricopa, in dollars per unit, for fees, soft costs and return? | The developer's side of the core question (D-126) and D-128's three lines |
| [`12_scenarios.ipynb`](12_scenarios.ipynb) | For ADUs, 2-6 units and the fee cut: how many more housing units over five years, what they cost the public, what they add back in taxes and what they change per unit for builders (D-132)? Section 5a runs the simulation: 10,000 runs drawing every uncertain input at once, each result its middle and 10th to 90th percentile (D-161). | The scenarios and the ROI outputs of the core question (D-126) |
| [`13_profit_and_permits.ipynb`](13_profit_and_permits.ipynb) | Does what a typical 2-6 unit building leaves (its room) predict how often small buildings get permitted, so uptake could rise smoothly with room, as in the Terner simulator? Across every county: not once size, pace of building and state are accounted for; the switch stays. Needs `scripts/build_rough_states.sh`. | D-132 (kept) |
| [`14_baseline_window.ipynb`](14_baseline_window.ipynb) | Which baseline method, for which states, and does the choice matter? The 3-year average forecasts best across every county in the country and serves every state; Arizona's own best fit, a fading trend, is used for Arizona (D-157) and changes only the fee cut. | D-142, D-143, D-157 |
| [`15_outliers.ipynb`](15_outliers.ipynb) | Which counties look unusually high or low across all 51 states, and is it the market or the data? Low rural values, apartments, missing land prices, implausibly low declared costs and small counties drove the extremes; each is handled. Without Arizona's laws its ADU result would be 9.1 times higher; the baseline and fee cut do not use state law. Needs `scripts/build_rough_states.sh`. | D-144, D-145 |
| [`16_apartment_values.ipynb`](16_apartment_values.ipynb) | Would valuing apartments from their rents (net income ÷ cap rate) change the fee cut? Across cap rates of 4.5% to 6.5%, rents rarely lift the price above the cost floor; Arizona's fee cut moves −4% to 0%. The floor stays; the cap rate is not needed for the headline. | D-145 (kept) |
| [`19_fee_categories.ipynb`](19_fee_categories.ipynb) | What Arizona cities charge a new house by the Handbook's four fee categories, and whether the categories differ in effect. An infill house pays about $10,600 (Phoenix) to $16,300 (Tucson), 70-79% impact fees; weighting land-price studies by each city's fee mix sends 23-42% of a cut into land against D-146's 20%; review time under SB 1162 costs about $2,000-$2,800 in interest, more than review fees; ch. 121's deferral saves little. | D-150 |
| [`20_leave_one_precedent_out.ipynb`](20_leave_one_precedent_out.ipynb) | Does the uptake rate rebuilt without one past reform predict that reform? Passes the rule written before the run (LOO-PRECEDENT), narrowly: California, Seattle and Minneapolis within a factor of two (Minneapolis at 1.98), Portland under-predicted by more than half. For context, the model's own rates run 0.31-0.58 of what each precedent measured on its window. | E2 step 0; LOO-PRECEDENT |
| [`21_supply_curve.ipynb`](21_supply_curve.ipynb) | Do counties build more when building pays more? Every U.S. county, 2012-2023: 0.43 (90% interval 0.32-0.54), at the low end of the engine's 0.3-1.6; Arizona's 12 counties alone cannot measure a slope (-0.11, interval -0.87 to 0.65), not different from the nation's. No parameter changed; Jacob decides (D-156). | E3 step 1c; SUPPLY-CURVE |
| [`22_revenue_arizona.ipynb`](22_revenue_arizona.ipynb) | What each added unit pays back under Arizona's tax rules (construction sales tax, property tax by Arizona's formula, fees still paid), and the net public cost. Fee cut: about $1.22 million of city fees forgone per added unit, net of what it pays back (80% range $851,000 to $2.03 million; gross $1.20 million) at the simulation's middle (D-161; $998,000 with every input central); 2-6 units return about $20,000 a unit and ADUs $8,600. In the engine since 2026-11-25 (notebook 12), which times each county's units as the scenarios build them: $20,300 and $8,700. | E11 step 1; Arizona calculation A2 |
| [`23_terner_tucson.ipynb`](23_terner_tucson.ipynb) | HousingCast's Pima County results beside Terner's forecast for Tucson (review E3), as percentage changes, and what each tool counts differently. |
| [`24_building_code_test.ipynb`](24_building_code_test.ipynb) | The building-code test (review E2), a test, not a forecast: at the duplex's cost per unit, where A.R.S. § 9-462.13 bars the commercial code (cities of 75,000 or more), triplexes to fiveplexes pay in Yuma, a Maricopa triplex about breaks even (−$265 a unit, from −$84,972), Pima and Coconino stay short; the duplex stays the best size, so the 2-6 units result does not change. |

**Every methodological choice is justified here.** When the model uses a method or setting, such as the
baseline's window or cap, the notebook shows the data behind the choice, so a reader can check it.

**The methods are statistical, not machine learning.** The data are small (15 Arizona counties, a few
precedent reforms) and the questions are about cause and effect, so we use trends, rank correlations,
count regressions and before-and-after comparisons, each with its uncertainty. A machine learning model
may be used only as a benchmark for the simple one (D-113).

## Rules

`tests/test_notebooks.py` checks these on every commit:

- **No model logic here.** Notebooks define no functions or classes; anything worth keeping becomes a
  tested function in `src/`, which the notebook then calls.
- **Saved without outputs**, so the repository holds no copies of data and changes are easy to review.
- **Runs top to bottom from a fresh start.** The test runs every code cell in order (skipped when the data
  have not been downloaded).

## Running them

From the repository root, after `scripts/get_data.sh` has downloaded the data:

```
pip install -r requirements.txt   # includes ipykernel, the kernel the notebooks run on
```

Then open them in VS Code (with its Jupyter extension), which uses ipykernel. The browser app
(`jupyter notebook`) is left out of `requirements.txt` on purpose: it brings in two packages under the
MPL-2.0 licence, which the challenge does not allow. Install it outside the project if you prefer it.

Before committing, clear all outputs (Jupyter: Edit, then Clear Outputs of All Cells).
