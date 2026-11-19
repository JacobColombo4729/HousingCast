# Model & Assumptions Overview

This is a required deliverable. It is the single most important document for the Transparency & Explainability criterion (30% of scoring). Write it so a policymaker with no technical background can understand what your tool does, what it assumes, and what it cannot tell them.

# Purpose and Scope

**The question it answers.** Policymakers are struggling to determine their ROI for a given housing reform: whether a change is worth their time and investment. HousingCast asks: what is the real cash value of a given housing policy? (`docs/guide/CORE_QUESTION.md`, D-126.)

- **For a legislator:** how many more housing units are permitted over five years under a reform, what it costs the public, and what the new homes add back in property taxes.
- **For a developer or homeowner:** how much the reform changes whether a typical project pays for itself, in dollars per home.

**Geography.** Built to run for any state from free national data, with Arizona as the worked example and a stronger Arizona layer (Maricopa County sales and permits) used to check the national method. New Mexico is the thin-data state, run on the same code (D-121, D-122). Results are by county and add up to the state (D-136).

**Scenarios addressed.** A baseline (current law) and three of the five benchmark scenarios: Accessory Dwelling Units (SCN-1), Missing Middle / 2-6 homes on single-family lots (SCN-2) and the Development Fee Reduction (SCN-5). Parking (SCN-4) is not modelled until its two inputs have a source; Transit-Oriented Density (SCN-3) is out of scope (D-132).

**Out of scope.** Rents and prices after a reform, who moves into the new homes, the public cost of services the new homes need, and parcel-level predictions.

**Outcome.** Units permitted (Census Building Permits Survey), the added units over 2026-2030 against the baseline. Units permitted: housing units approved for construction by a building permit (the Census counts each unit, so a fourplex is 4). Most are finished a year or more after the permit; some are never built. Permits are counted consistently in every state; they run ahead of completions, and ADUs are undercounted in some places' permit records.

# Core Assumptions and Their Rationale

Every assumed number is named in `config/parameters.yaml` or a state pack (`config/states/`), with its source, range and label; measured inputs (rents, values, costs, permits) are computed from the data in the notebooks; `planning/claims_ledger.md` lists every number the model uses or plans to use, with its status. The main ones:

| Assumption | Value / choice | Rationale | Source |
| ---------- | -------------- | --------- | ------ |
| Horizon | 5 years (2026-2030) | The challenge's horizon | SCOPE-4 |
| Baseline | Each county's permits projected flat or on trend, whichever tested better on history; the state is the sum of its counties; range from past forecast misses | Simple rules beat complex ones on 2009-2020 backtests | Notebook 1; D-116, D-118, D-120, D-136 |
| ADU uptake | 1.7 new ADUs a year per 1,000 newly eligible single-family homes (0.44 to 2.6) | Arizona's own first year under HB 2720 (Mesa, Tempe), scaled for the ramp; California as the high end | Notebooks 3, 6; D-133 |
| 2-6 home uptake | 0.8 homes a year per 1,000 newly eligible single-family homes (0.2 to 2.7) | Minneapolis after its 2020 reform; Portland as the high end | R2, R9; D-133 |
| Ramp | 25% of the full rate in year one (15% to 35%), full by year four | Projects in design used the old rules | California, Seattle; notebooks 4, 6 |
| Whether a project pays for itself | Judged by who builds it: the room a project leaves for fees, soft costs and return, in dollars per home; a county where the typical ADU or 2-6 home building pays gets the central uptake rate, otherwise the low rate | Ties costs to permits; builders and homeowners decide differently | D-128, D-132; notebook 11 |
| A new house's value | The Census division's new-home sale price, scaled by the county's value of homes built since 2020 | Owners' estimates run high; anchoring to sales came within 7% of Maricopa's actual first sales | Notebook 5; D-127 |
| A home in a 2-6 home building | The value lenders relied on for investor-owned 2, 3 and 4 home buildings (HMDA, by size; rural counties: the state's, scaled to their home values); 5 and 6 bracketed by the trend; new homes at the midpoint between today's and the new-unit rent premium | Measured in every county and state; needs no cap rate | Notebooks 11, 12; D-130, D-137 |
| Building costs | Builders' declared construction value per home (Census permits); small buildings at the median year's ratio to a house (Arizona: 0.44 for duplexes, 0.63 for 3-6 homes) | Free, national, every state | Notebooks 5, 7; D-131 |
| Soft costs | 30% of total cost (20% to 35%) for ADUs and small buildings | Infill case studies | R1 p22 |
| Fee cut | $25,000 a home (half the $50,000 benchmark) | The challenge's scenario | SCN-5 |
| Supply response to cost | 1.0% more permits per 1% cut in cost relative to price (0.3 to 1.6) | New construction's short-run response to price; a cost cut treated like an equal price rise (stated assumption) | R31, R32, R43, R44; D-132 |
| Property tax rate | County median taxes over median value; the state's where unreliable or flagged | A floor: rentals and new homes likely pay more | Notebook 10; D-129, D-135 |

# Data Sources and Cleaning Steps

All data are downloaded by `scripts/get_data.sh` and listed with licences in `docs/DATA_PROVENANCE.md`. National, for every state: Census Building Permits Survey (county and place files, 2000-2025), American Community Survey 5-year 2020-2024 (homes, values, rents, taxes, rents by year built), Survey of Construction (new-home sales and costs), FHFA land prices, HMDA loan records (lenders' values of 2-24 home buildings; applicants' details dropped at download), the Rental Housing Finance Survey (operating costs), Freddie Mac mortgage rates. Arizona layer: Maricopa County Assessor's Residential Master (first sales; owners' names and addresses dropped), Mesa and Tempe ADU permits, Phoenix's impact fees.

Cleaning, each shown in a notebook: ACS figures are used only where Esri's reliability rule rates them highly reliable, otherwise a state-level fallback (notebooks 5, 8); Census missing-value codes are removed; repeated ADU permits at one property within 18 months count once; Survey of Construction houses are counted once, from the year they started.

# Methodological Approach

For each county, then summed to the state:

1. **Baseline.** Units permitted a year under current law, projected from each county's history (flat or trend), with a range from how far past forecasts missed.
2. **Typical projects.** For a new house, an ADU and a home in a 2-6 home building: land, construction, fees and soft costs against what the home is worth (or, for an ADU, the loan its rent can carry). The difference is the **room** the project leaves, in dollars per home.
3. **Newly allowed homes (ADUs, 2-6 homes).** Single-family homes the reform newly reaches (in Arizona, outside what HB 2720, HB 2928 and HB 2721 already cover) × the uptake rate, over five years. Where the typical project leaves room, the central rate builds up along the ramp; where it does not, the low rate, an early-year level, is held flat. A county without its own construction value uses its state's, so every county is judged.
4. **Cost cuts (fees).** The baseline's permits × the supply response × the saving as a share of a new home's price. The published elasticities describe the housing stock over decades; applying them to yearly permits for five years is a short-run translation, supported by new construction's short-run response in R43 and bracketing R44's stock response.
5. **The cash value.** Homes added; the public's cost (for the fee cut, fees forgone on the units the baseline expects, net of what the added units still pay; little for the zoning reforms); property taxes the new homes add back each year, at least; the developer's change in dollars per home.

Code: `src/housing_model/` (`baseline.py`, `projects.py`, `proforma.py`, `scenarios.py`), tested in `tests/`. Every step is shown with its numbers in `notebooks/` (12 shows the scenarios).

# Limitations and Known Edge Cases

- **Uptake rests on a few precedents.** Arizona's own first ADU year, Minneapolis and Portland. Arizona and New Mexico may differ.
- **Whether projects pay for itself turns on soft costs** (30%), which have no source for homeowners and small builders. Small changes flip the ADU and duplex results.
- **Rural counties use state figures** where they have few loans or unreliable survey figures, scaled to their home values (D-137); their results are flagged as less certain.
- **5 and 6 home buildings are bracketed, not measured.**
- **New Mexico:** a third of its baseline permits are not attributed to any county by Census; they stay in state totals but get no zoning scenario homes.
- **HB 2721's coverage is estimated, not mapped:** each large city's share within a mile of downtown is taken as at most a one-mile circle's share of its land.
- **Property taxes are gross revenue at owner-occupied rates**, a floor, and ignore the services new homes need.
- **Gross units:** some added units would have been permitted in another form anyway.

# Sensitivity Notes

- **Zoning reforms:** the uptake rate matters most: low to high everywhere moves Arizona's ADUs from 833 to 3,642 and 2-6 homes from 2,184 to 21,822 over five years. Next come the value of new small homes, soft costs and, for ADUs, their cost and size, which decide whether a county gets the central or low rate; the ramp matters least (notebook 12, section 7).
- **Fee cut:** the supply response sets the result in proportion: 0.3 to 1.6 gives 3,805 to 20,295 added units permitted in Arizona. The ranges of the fee cut and 2-6 homes overlap, so their ranking depends on these two inputs.
- **The new-house benchmark:** pairing 2025 sales with 2025 costs leaves 17% of the price before fees (D-134); costs have risen faster than prices since 2021.
- Notebook 11 shows each project's room at 20%, 30% and 35% soft costs and with and without the new-unit premium; notebook 12 shows every scenario at low, central and high settings.

# Intended Users and Appropriate Use Cases

**For:** state legislators and their staff comparing reforms; city planners judging which reforms will produce homes locally; advocates and builders checking whether a reform changes what pays. Use it to rank reforms, see their cost to the public, and see which assumptions the answer depends on.

**Not for:** predicting permits on a specific parcel or in a specific year; budgeting a city's revenue (taxes are gross and a floor); promising a number of homes (results are ranges); judging a reform's effect on rents or prices, which the tool does not model.
