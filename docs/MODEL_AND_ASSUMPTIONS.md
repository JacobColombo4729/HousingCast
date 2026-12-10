# Model & Assumptions Overview

This is a required deliverable. It is the single most important document for the Transparency & Explainability criterion (30% of scoring). Write it so a policymaker with no technical background can understand what your tool does, what it assumes, and what it cannot tell them.

# Purpose and Scope

**The question it answers.** Policymakers are struggling to determine their ROI for a given housing reform: whether a change is worth their time and investment. HousingCast asks: what is the real cash value of a given housing policy? (`docs/guide/CORE_QUESTION.md`, D-126.)

- **For a legislator:** how many more housing units a reform brings over five years against current law, and what the public gives up or gets back per added unit.
- **For a developer or homeowner:** how much the reform changes whether a typical project pays for itself, in dollars per unit.

**Geography.** Built to run for any state from free national data, with Arizona as the worked example and a stronger Arizona layer (Maricopa County sales and permits) used to check the national method. Every other state runs on the same code from national data alone, without its own laws or local data (D-121, D-169). Results are by county and add up to the state (D-136).

**Scenarios addressed.** A baseline (current law) and three of the five benchmark scenarios: Accessory Dwelling Units (SCN-1), Missing Middle / 2-6 units on single-family lots (SCN-2) and the Development Fee Reduction (SCN-5). Parking (SCN-4) is not modelled until its two inputs have a source; Transit-Oriented Density (SCN-3) is out of scope (D-132).

**Out of scope.** Rents and prices after a reform, who moves into the new units, the public cost of services the new units need, and parcel-level predictions.

**Outcome.** Housing units permitted (Census Building Permits Survey), the added units over 2026-2030 against the baseline. Permits are counted consistently in every state; they run ahead of completions, and ADUs are undercounted in some places' permit records.

# Core Assumptions and Their Rationale

Every assumed number is named in `config/parameters.yaml` or a state pack (`config/states/`), with its source, range and label; measured inputs (rents, values, costs, permits) are computed from the data in the notebooks; `planning/claims_ledger.md` lists every number the model uses or plans to use, with its status. The main ones:

| Assumption | Value / choice | Rationale | Source |
| ---------- | -------------- | --------- | ------ |
| Horizon | 5 years (2026-2030) | The challenge's horizon | SCOPE-4 |
| Baseline | Each county's average over its last three years, held steady: the method for every state, the one of five tested that forecast best across every county in the country (D-143); **Arizona:** its own best-fitting method, each county's five-year growth fading by a fifth a year (D-157), with the national method as a check; the state is the sum of its counties; range from past forecast misses, which for the national method are centred on their middle miss so the range does not lean high (BAND-TEST, D-170) | Simple rules beat complex ones on 2009-2020 backtests | Notebook 1; D-116, D-118, D-120, D-136 |
| ADU uptake | 1.7 new ADUs a year per 1,000 newly eligible single-family homes (0.44 to 2.6) | Arizona's own first year under HB 2720 (Mesa, Tempe), scaled for the ramp; California as the high end | Notebooks 3, 6; D-133 |
| 2-6 unit uptake | 0.8 housing units a year per 1,000 newly eligible single-family homes (0.2 to 1.6) | Minneapolis after its 2020 reform; Portland's middle housing alone as the high end (its ADUs left out), applied where the project pays at the favorable value and soft costs (D-158) | R2, R9; D-133 |
| Ramp | 25% of the full rate in year one (15% to 35%), full by year four | Projects in design used the old rules | California, Seattle; notebooks 4, 6 |
| Whether a project pays for itself | Tested with each builder's costs and the return that builder needs: the margin per unit a project leaves for fees, soft costs and return; a county where the typical ADU or 2-6 unit building pays gets the central uptake rate, otherwise the low rate | Ties costs to permits; builders and homeowners decide differently | D-128, D-132; notebook 11 |
| A new house's value | The Census division's new-home sale price, scaled by the county's value of homes built since 2020 | Owners' estimates run high; anchoring to sales came within 7% of Maricopa's actual first sales | Notebook 5; D-127 |
| A unit in a 2-6 unit building | The value lenders relied on for investor-owned 2, 3 and 4 unit buildings (HMDA, by size; rural counties: the state's, scaled to their home values); 5 and 6 bracketed by the trend; new units at the midpoint between today's and the new-home rent premium | Measured in every county and state; needs no cap rate | Notebooks 11, 12; D-130, D-137 |
| Building costs | Builders' declared construction value per unit (Census permits); small buildings and apartments at the state's median-year ratio to a house (Arizona: 0.44 for duplexes, 0.63 for 3-6 units); the state's value where a county declares none or under half the state's; the state's median lot where FHFA has no land price | Free, national, every state; guards against implausible county figures | Notebooks 5, 7, 15; D-131, D-145 |
| Soft costs | 30% of total cost (20% to 35%) for ADUs and small buildings | Infill case studies | R1 p22 |
| Fee cut | $25,000 a unit (half the $50,000 benchmark), on every unit the baseline expects | The challenge's scenario | SCN-5 |
| Fee cut: the price the saving is measured against | Each building type's price, never below its cost to build, blended by the county's mix: a house its value; a unit in a 2-4 unit building its lenders' value; a unit in a building of 5 or more its cost to build plus a builder's 15% margin (a floor: no value source, land not measured) | A new unit sells for at least its cost where builders keep building; the same dollars are a larger share of a cheaper unit | Notebooks 15, 16; D-144, D-145 |
| Fee cut: share absorbed by land prices | 0.2 (0 to 0.8), Estimated | Where land is scarce, sellers capture part of a cost cut. Studies of fees and land prices find about a tenth (Texas), a sixth to a half by fee type (Florida), all (one Florida county) or none; measured for fees imposed, applied in reverse to a cut | R45-R49; D-146 |
| Supply response to cost | 0.43% more permits per 1% of a unit's value saved (0.32 to 0.54) | Measured: next year's permits against the builder's margin in every U.S. county FHFA covers, 2012-2023 (notebook 21); Arizona uses it (its own counties too few to measure); a cost cut treated like an equal rise in margin (stated assumption) | Notebook 21; SUPPLY-CURVE; D-156 (replaces D-119's 1.0, 0.3 to 1.6) |
| Property tax rate | County median taxes over median value; the state's where unreliable or flagged | A floor: rentals and new units likely pay more | Notebook 10; D-129, D-135 |
| Arizona's own tax rules | Construction sales tax: 65% of the contract at the state and county rate (5.6% to 6.9%) plus the city rate, weighted by each county's permits; property tax: limited value (the county's limited-to-full ratio) × 10% × the county's 2025 average rate per $100 | Arizona Department of Revenue rate table (R98) and abstract of the assessment roll (R99); rates to be confirmed by Jacob | Notebook 22 |

# Data Sources and Cleaning Steps

All data are downloaded by `scripts/get_data.sh` and listed with licences in `docs/DATA_PROVENANCE.md`. National, for every state: Census Building Permits Survey (county and place files, 2000-2025), American Community Survey 5-year 2020-2024 (homes, values, rents, taxes, rents by year built), Survey of Construction (new-home sales and costs), FHFA land prices, HMDA loan records (lenders' values of 2-24 unit buildings; applicants' details dropped at download), the Rental Housing Finance Survey (operating costs), Freddie Mac mortgage rates. Arizona layer: Maricopa County Assessor's Residential Master (first sales; owners' names and addresses dropped), Mesa and Tempe ADU permits, Phoenix's impact fees.

Cleaning, each shown in a notebook: ACS figures are used only where Esri's reliability rule rates them highly reliable, otherwise a state-level fallback (notebooks 5, 8); Census missing-value codes are removed; repeated ADU permits at one property within 18 months count once; Survey of Construction houses are counted once, from the year they started.

# Methodological Approach

For each county, then summed to the state:

1. **Baseline.** Housing units permitted a year under current law, projected from each county's history (its last three years' average, held steady; in Arizona, its five-year growth, fading), with a range from how far past forecasts made since 2013 missed (forecasts made at the bottom of the 2008 crash are left out, D-164), widening year by year. For the national method the past misses are divided by their middle miss first, so the range is centred on the forecast; of three ways to build the range, tested before the choice on every state's forecasts, this one's yearly 80% ranges came closest to holding 80% of actual years (71.8%; BAND-TEST, D-170).
2. **Typical projects.** For a new house, an ADU and a unit in a 2-6 unit building: land, construction, fees and soft costs against what the unit is worth (or, for an ADU, the loan its rent can carry). The difference is the **margin per unit** the project leaves.
3. **Newly allowed housing types (ADUs, 2-6 units).** Single-family homes the reform newly reaches (in Arizona, outside what HB 2720, HB 2928 and HB 2721 already cover) × the uptake rate, over five years. Where the typical project leaves a margin, the central rate builds up along the ramp; where it does not, the low rate, an early-year level, is held flat. A county without its own construction value uses its state's, so every county is evaluated.
4. **Cost cuts (fees).** The baseline's permits × the supply response × the builder's saving (the cut, less any share absorbed by land prices) as a share of each building type's price, never below its cost to build, by building type. The published elasticities describe the housing stock over decades; applying them to yearly permits for five years is a short-run translation, supported by new construction's short-run response in R43 and bracketing R44's stock response.
5. **The cash value.** Units added; the public's cost (for the fee cut, fees forgone on the units the baseline expects, less what the added units still pay; little for the zoning reforms); what the added units pay back within the five years (city fees, and property tax from the year after each is permitted); what the public gives up or gets back per added unit; the developer's change in dollars per unit. **Arizona:** a construction sales tax (65% of the cost to build at the state, county and city prime contracting rates) and property tax by Arizona's formula (limited value × 10% × the county's average rate), from the state pack's `revenue` (notebook 22).

6. **Middle and range (D-161).** The model is run 10,000 times (seed fixed). Each run draws every uncertain input from its range at once: the supply response from a bell curve with its measured 90% interval; the inputs we set (the land share of a fee cut, the uptake rates, the ramp, the share of ADUs that are new homes, the value of new housing and soft costs) from a triangle peaking at their central value; and the baseline's miss from every state's past misses for its total, centred on the baseline's own forecast. One draw per input applies statewide. Each result shown is the middle of the runs, and its range the 10th to 90th percentile (80%, D-159); each county is scaled by its state's ratio, and the Simulator applies the same ratios to its dials. Where an input's range is lopsided around its central value, the middle moves away from the result with every input central: in Arizona the fee cut's middle is 18% below it (the land share's range, 0% to 80% around 20%) and the ADUs' 19% below (the share of ADUs that are new homes is 1.0, the top of its range).

Code: `src/housing_model/` (`baseline.py`, `projects.py`, `proforma.py`, `scenarios.py`, `revenue.py`, `simulation.py`), tested in `tests/`. Every step is shown with its numbers in `notebooks/` (12 shows the scenarios).

Every model result in this document is filled in from the model run of 2026-12-10, commit a6c889c by `scripts/build_docs.py` (template: `docs/templates/MODEL_AND_ASSUMPTIONS.md`); edit the template, not this file.

# Limitations and Known Edge Cases

- **Uptake rests on a few precedents.** Arizona's own first ADU year, Minneapolis and Portland. Other states may differ.
- **Whether projects pay for itself turns on soft costs** (30%), which have no source for homeowners and small builders. Small changes flip the ADU and duplex results.
- **Rural counties use state figures** where they have few loans or unreliable survey figures, scaled to their home values (D-137); their results are flagged as less certain.
- **5 and 6 unit buildings are bracketed, not measured.**
- **HB 2721's coverage is estimated, not mapped:** each large city's share within a mile of downtown is taken as at most a one-mile circle's share of its land.
- **Revenue is gross:** what the added units pay back ignores the services new housing needs; outside Arizona, property taxes are at owner-occupied rates, a floor.
- **Gross units:** some added units would have been built in another form anyway.
- **Rural home values run low:** in 65% of U.S. counties the estimated new-house value is below its cost to build; the fee cut uses the cost, and the pencil views flag those counties (notebook 15).
- **Apartments are priced at a floor** in the fee cut (cost to build plus a margin, no land), so their response is an upper estimate.
- **The share of the fee cut absorbed by land prices** rests on a handful of studies that disagree (R45-R49), measured for fees imposed, not cut.
- **Cutting fees may not always add units:** in Florida suburbs some impact fees raised building by easing approvals (R47).
- **The zoning reforms' estimates are probably low.** Leaving one precedent out (notebook 20, rule LOO-PRECEDENT), the model's rates carried onto each place's own years give 0.31 to 0.58 of what each place measured.
- **Every added ADU is counted as a new housing unit**, an upper-bound assumption: some ADUs serve the household already on the lot. The simulation draws lower shares, which is why the ADUs' middle sits 19% below the result with every input central.
- **The cost jump from a duplex to a triplex is measured, not explained.** Construction per unit rises 43% in Arizona's permits; the commercial building code is the likely cause but is not proven. Notebook 24 tests removing the jump where Arizona's middle-housing law bars that code: duplexes stay the best size, so the 2-6 result does not change.
- **Tested on data no one had seen.** The blind test, Scottsdale's 2025 ADU and guest-house permits predicted before anyone on the team opened them (middle 34.9 added, 80% range 20.3 to 50.8), came in below the range: Scottsdale added 17.3, 50% of the middle, more than the 2022-2024 years' own swings (-12.7 to +6.3) (`config/preregistration.yaml`, BLIND-SCOTTSDALE; notebook 25). By its rule the test fails; the model is not changed to fit it, and the ADU estimate may run high in cities like Scottsdale.

# Sensitivity Notes

- **Zoning reforms:** the uptake rate matters most: one at a time, with every other input central, low to high moves Arizona's ADUs from 830 to 3,650 and 2-6 units from 2,200 to 12,300 over five years. Next come the value of new small units, soft costs and, for ADUs, their cost and size, which decide whether a county gets the central or low rate; the ramp matters least (notebook 12, section 7).
- **Fee cut:** the supply response sets the result in proportion: one at a time, 0.32 to 0.54 gives 4,250 to 7,150 added units in Arizona (5,700 with every input central; the simulation's middle, every input drawn at once, is 4,650). Older and simulated estimates run higher (notebook 21). The share absorbed by land prices scales it the same way: 0 gives about 7,100, 0.2 (central) 5,700, 0.8 about 1,400. The builder's margin on apartments (10% to 20%) moves it about 2%; valuing apartments from rents (cap rates 4.5% to 6.5%) at most 4% (notebook 16). The ranges of the fee cut and 2-6 units overlap, so their ranking depends on these inputs.
- **The new-house benchmark:** pairing 2025 sales with 2025 costs leaves 17% of the price before fees (D-134); costs have risen faster than prices since 2021.
- Notebook 11 shows each project's margin per unit at 20%, 30% and 35% soft costs and with and without the new-home premium; notebook 12 shows every scenario with every input central and the simulation's middle and 10th to 90th percentile (section 5a).

# Intended Users and Appropriate Use Cases

**For:** state legislators and their staff comparing reforms; city planners weighing which reforms will produce housing locally; advocates and builders checking whether a reform changes what pays. Use it to rank reforms, see what the public gives up or gets back, and see which assumptions the answer depends on.

**Not for:** predicting permits on a specific parcel or in a specific year; budgeting a city's revenue (taxes are gross and a floor); promising a number of housing units (results are ranges); estimating a reform's effect on rents or prices, which the tool does not model.
