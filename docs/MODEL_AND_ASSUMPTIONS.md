# Model & Assumptions Overview

This is a required deliverable. It is the single most important document for the Transparency & Explainability criterion (30% of scoring). Write it so a policymaker with no technical background can understand what your tool does, what it assumes, and what it cannot tell them.

# Purpose and Scope

**The question it answers.** Policymakers are struggling to determine their ROI for a given housing reform: whether a change is worth their time and investment. HousingCast asks: what is the real cash value of a given housing policy? (`docs/guide/CORE_QUESTION.md`, D-126.)

- **For a legislator:** how many more homes a reform brings over five years against current law, and at what net public cost per added home.
- **For a developer or homeowner:** how much the reform changes whether a typical project pays for itself, in dollars per home.

**Geography.** Built to run for any state from free national data, with Arizona as the worked example and a stronger Arizona layer (Maricopa County sales and permits) used to check the national method. New Mexico is the thin-data state, run on the same code (D-121, D-122). Results are by county and add up to the state (D-136).

**Scenarios addressed.** A baseline (current law) and three of the five benchmark scenarios: Accessory Dwelling Units (SCN-1), Missing Middle / 2-6 homes on single-family lots (SCN-2) and the Development Fee Reduction (SCN-5). Parking (SCN-4) is not modelled until its two inputs have a source; Transit-Oriented Density (SCN-3) is out of scope (D-132).

**Out of scope.** Rents and prices after a reform, who moves into the new homes, the public cost of services the new homes need, and parcel-level predictions.

**Outcome.** Homes permitted (Census Building Permits Survey), the added homes over 2026-2030 against the baseline. Permits are counted consistently in every state; they run ahead of completions, and ADUs are undercounted in some places' permit records.

# Core Assumptions and Their Rationale

Every assumed number is named in `config/parameters.yaml` or a state pack (`config/states/`), with its source, range and label; measured inputs (rents, values, costs, permits) are computed from the data in the notebooks; `planning/claims_ledger.md` lists every number the model uses or plans to use, with its status. The main ones:

| Assumption | Value / choice | Rationale | Source |
| ---------- | -------------- | --------- | ------ |
| Horizon | 5 years (2026-2030) | The challenge's horizon | SCOPE-4 |
| Baseline | Each county's average over its last three years, held steady: the method for every state, the one of five tested that forecast best across every county in the country (D-143); **Arizona:** its own best-fitting method, each county's five-year growth fading by a fifth a year (D-157), with the national method as a check; the state is the sum of its counties; range from past forecast misses | Simple rules beat complex ones on 2009-2020 backtests | Notebook 1; D-116, D-118, D-120, D-136 |
| ADU uptake | 1.7 new ADUs a year per 1,000 newly eligible single-family homes (0.44 to 2.6) | Arizona's own first year under HB 2720 (Mesa, Tempe), scaled for the ramp; California as the high end | Notebooks 3, 6; D-133 |
| 2-6 home uptake | 0.8 homes a year per 1,000 newly eligible single-family homes (0.2 to 2.7) | Minneapolis after its 2020 reform; Portland as the high end | R2, R9; D-133 |
| Ramp | 25% of the full rate in year one (15% to 35%), full by year four | Projects in design used the old rules | California, Seattle; notebooks 4, 6 |
| Whether a project pays for itself | Judged by who builds it: the room a project leaves for fees, soft costs and return, in dollars per home; a county where the typical ADU or 2-6 home building pays gets the central uptake rate, otherwise the low rate | Ties costs to permits; builders and homeowners decide differently | D-128, D-132; notebook 11 |
| A new house's value | The Census division's new-home sale price, scaled by the county's value of homes built since 2020 | Owners' estimates run high; anchoring to sales came within 7% of Maricopa's actual first sales | Notebook 5; D-127 |
| A home in a 2-6 home building | The value lenders relied on for investor-owned 2, 3 and 4 home buildings (HMDA, by size; rural counties: the state's, scaled to their home values); 5 and 6 bracketed by the trend; new homes at the midpoint between today's and the new-home rent premium | Measured in every county and state; needs no cap rate | Notebooks 11, 12; D-130, D-137 |
| Building costs | Builders' declared construction value per home (Census permits); small buildings and apartments at the state's median-year ratio to a house (Arizona: 0.44 for duplexes, 0.63 for 3-6 homes); the state's value where a county declares none or under half the state's; the state's median lot where FHFA has no land price | Free, national, every state; guards against implausible county figures | Notebooks 5, 7, 15; D-131, D-145 |
| Soft costs | 30% of total cost (20% to 35%) for ADUs and small buildings | Infill case studies | R1 p22 |
| Fee cut | $25,000 a home (half the $50,000 benchmark), on every home the baseline expects | The challenge's scenario | SCN-5 |
| Fee cut: the price the saving is measured against | Each building type's price, never below its cost to build, blended by the county's mix: a house its value; a home in a 2-4 unit building its lenders' value; a home in a building of 5 or more its cost to build plus a builder's 15% margin (a floor: no value source, land not measured) | A new home sells for at least its cost where builders keep building; the same dollars are a larger share of a cheaper home | Notebooks 15, 16; D-144, D-145 |
| Fee cut: share absorbed by land prices | 0.2 (0 to 0.8), Estimated | Where land is scarce, sellers capture part of a cost cut. Studies of fees and land prices find about a tenth (Texas), a sixth to a half by fee type (Florida), all (one Florida county) or none; measured for fees imposed, applied in reverse to a cut | R45-R49; D-146 |
| Supply response to cost | 0.43% more permits per 1% of a home's value saved (0.32 to 0.54) | Measured: next year's permits against the builder's margin in every U.S. county FHFA covers, 2012-2023 (notebook 21); Arizona uses it (its own counties too few to measure); a cost cut treated like an equal rise in margin (stated assumption) | Notebook 21; SUPPLY-CURVE; D-156 (replaces D-119's 1.0, 0.3 to 1.6) |
| Property tax rate | County median taxes over median value; the state's where unreliable or flagged | A floor: rentals and new homes likely pay more | Notebook 10; D-129, D-135 |

# Data Sources and Cleaning Steps

All data are downloaded by `scripts/get_data.sh` and listed with licences in `docs/DATA_PROVENANCE.md`. National, for every state: Census Building Permits Survey (county and place files, 2000-2025), American Community Survey 5-year 2020-2024 (homes, values, rents, taxes, rents by year built), Survey of Construction (new-home sales and costs), FHFA land prices, HMDA loan records (lenders' values of 2-24 home buildings; applicants' details dropped at download), the Rental Housing Finance Survey (operating costs), Freddie Mac mortgage rates. Arizona layer: Maricopa County Assessor's Residential Master (first sales; owners' names and addresses dropped), Mesa and Tempe ADU permits, Phoenix's impact fees.

Cleaning, each shown in a notebook: ACS figures are used only where Esri's reliability rule rates them highly reliable, otherwise a state-level fallback (notebooks 5, 8); Census missing-value codes are removed; repeated ADU permits at one property within 18 months count once; Survey of Construction houses are counted once, from the year they started.

# Methodological Approach

For each county, then summed to the state:

1. **Baseline.** Homes permitted a year under current law, projected from each county's history (its last three years' average, held steady; in Arizona, its five-year growth, fading), with a range from how far past forecasts missed.
2. **Typical projects.** For a new house, an ADU and a home in a 2-6 home building: land, construction, fees and soft costs against what the home is worth (or, for an ADU, the loan its rent can carry). The difference is the **room** the project leaves, in dollars per home.
3. **Newly allowed homes (ADUs, 2-6 homes).** Single-family homes the reform newly reaches (in Arizona, outside what HB 2720, HB 2928 and HB 2721 already cover) × the uptake rate, over five years. Where the typical project leaves room, the central rate builds up along the ramp; where it does not, the low rate, an early-year level, is held flat. A county without its own construction value uses its state's, so every county is judged.
4. **Cost cuts (fees).** The baseline's permits × the supply response × the builder's saving (the cut, less any share absorbed by land prices) as a share of each building type's price, never below its cost to build, by building type. The published elasticities describe the housing stock over decades; applying them to yearly permits for five years is a short-run translation, supported by new construction's short-run response in R43 and bracketing R44's stock response.
5. **The cash value.** Homes added; the public's cost (for the fee cut, fees forgone on the homes the baseline expects, net of what the added homes still pay; little for the zoning reforms); property taxes the new homes add back each year, at least; the developer's change in dollars per home.

Code: `src/housing_model/` (`baseline.py`, `projects.py`, `proforma.py`, `scenarios.py`), tested in `tests/`. Every step is shown with its numbers in `notebooks/` (12 shows the scenarios).

# Limitations and Known Edge Cases

- **Uptake rests on a few precedents.** Arizona's own first ADU year, Minneapolis and Portland. Arizona and New Mexico may differ.
- **Whether projects pay for itself turns on soft costs** (30%), which have no source for homeowners and small builders. Small changes flip the ADU and duplex results.
- **Rural counties use state figures** where they have few loans or unreliable survey figures, scaled to their home values (D-137); their results are flagged as less certain.
- **5 and 6 home buildings are bracketed, not measured.**
- **New Mexico:** a third of its baseline permits are not attributed to any county by Census; they stay in state totals but get no zoning scenario homes.
- **HB 2721's coverage is estimated, not mapped:** each large city's share within a mile of downtown is taken as at most a one-mile circle's share of its land.
- **Property taxes are gross revenue at owner-occupied rates**, a floor, and ignore the services new homes need.
- **Gross homes:** some added homes would have been built in another form anyway.
- **Rural home values run low:** in 65% of U.S. counties the estimated new-house value is below its cost to build; the fee cut uses the cost, and the pencil views flag those counties (notebook 15).
- **Apartments are priced at a floor** in the fee cut (cost to build plus a margin, no land), so their response is an upper estimate.
- **The share of the fee cut absorbed by land prices** rests on a handful of studies that disagree (R45-R49), measured for fees imposed, not cut.
- **Cutting fees may not always add homes:** in Florida suburbs some impact fees raised building by easing approvals (R47).

# Sensitivity Notes

- **Zoning reforms:** the uptake rate matters most: low to high everywhere moves Arizona's ADUs from 833 to 3,642 and 2-6 homes from 2,184 to 21,822 over five years. Next come the value of new small homes, soft costs and, for ADUs, their cost and size, which decide whether a county gets the central or low rate; the ramp matters least (notebook 12, section 7).
- **Fee cut:** the supply response sets the result in proportion: 0.32 to 0.54 gives 4,230 to 7,130 added homes in Arizona (central 5,680). Older and simulated estimates run higher (notebook 21). The share absorbed by land prices scales it the same way: 0 gives about 7,100, 0.2 (central) 5,680, 0.8 about 1,420. The builder's margin on apartments (10% to 20%) moves it about 2%; valuing apartments from rents (cap rates 4.5% to 6.5%) at most 4% (notebook 16). The ranges of the fee cut and 2-6 homes overlap, so their ranking depends on these inputs.
- **The new-house benchmark:** pairing 2025 sales with 2025 costs leaves 17% of the price before fees (D-134); costs have risen faster than prices since 2021.
- Notebook 11 shows each project's room at 20%, 30% and 35% soft costs and with and without the new-home premium; notebook 12 shows every scenario at low, central and high settings.

# Intended Users and Appropriate Use Cases

**For:** state legislators and their staff comparing reforms; city planners judging which reforms will produce homes locally; advocates and builders checking whether a reform changes what pays. Use it to rank reforms, see their cost to the public, and see which assumptions the answer depends on.

**Not for:** predicting permits on a specific parcel or in a specific year; budgeting a city's revenue (taxes are gross and a floor); promising a number of homes (results are ranges); judging a reform's effect on rents or prices, which the tool does not model.
