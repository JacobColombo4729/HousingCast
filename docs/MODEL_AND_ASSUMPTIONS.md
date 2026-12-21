# Model & Assumptions Overview

This is a required deliverable. It is the single most important document for the Transparency & Explainability criterion (30% of scoring). Write it so a policymaker with no technical background can understand what your tool does, what it assumes, and what it cannot tell them.

**HousingCast** · Jacob Colombo and Jack Noble · an entry in the Housing Data and Technology Innovation Challenge

Every model result in this document is filled in from the model run of 2026-12-20, commit 268ca30 by `scripts/build_docs.py` (template: `docs/templates/MODEL_AND_ASSUMPTIONS.md`); edit the template, not this file. The dashboard reads the same run, so every number here matches what it shows.

# At a Glance

**The answer.** Over 2026-2030, Arizona would permit about 236,450 housing units under current law. Against that baseline:

| Reform | Added housing units, 2026-2030 (80% range) | For the legislator, per added unit | For the developer |
| --- | --- | --- | --- |
| Reform 1 · Development fee reduction | 4,650 (2,650 to 7,100) | About $1.20 million of city fees forgone (80% range $851,000 to $2.03 million) | Every new unit pays $25,000 less in fees |
| Reform 2 · 2 to 6 units per lot | 5,600 (3,300 to 8,250) | Pays back about $20,300 in taxes and fees | The typical duplex pays for itself in 6 of 15 counties, which hold 78% of the newly allowed lots and 88% of the units permitted |
| Reform 3 · Accessory dwelling units (ADUs) | 870 (650 to 1,100) | Pays back about $8,700 | The typical ADU pays for itself in 1 of 15 counties, which hold 18% of the newly allowed lots and 60% of the units permitted |
| Also modeled: parking reduction | +122, in Maricopa, Pima and Pinal only | Little direct cost | Buildings of two or more units save the land under the spaces they no longer build |

- **Which delivers the most?** Reform 2 and Reform 1 add about as many units: their ranges overlap too much to rank them under our ranking rule. Both add far more than Reform 3, because Arizona's 2024 ADU law already allows ADUs in its larger cities.
- **What separates them is cost.** The fee reduction gives $25,000 to every unit that would be built anyway, and only about 1 in 51 of them is a unit it adds, so cities forgo about $1.20 million of fees for each added unit. Each unit the zoning reforms add pays the public back.
- **Where they work.** 2 to 6 units adds units mostly as duplexes, mostly in the Phoenix metro, where a duplex on a newly allowed lot leaves a margin. ADUs pay for themselves where rents are high against building costs.

**Why Arizona.** Arizona passed ADU and middle-housing laws in 2024 (HB 2720 and HB 2721), so the reforms the challenge describes are partly under way there and their first year can be measured. Its cities publish fee schedules and permit records, which let us price real fees and run a blind test on a city the model had never seen (Scottsdale). The same code runs every other state and DC from national data alone; Arizona is the worked example with its own laws and local data.

**How to read this document.** The seven sections the challenge asks for follow in its order, with two additions: The Model in Full (every equation in one place) and Questions a Reviewer May Ask (the choices most likely to be questioned, and our answers).

| The challenge asks | Section |
| --- | --- |
| Purpose and scope | Purpose and Scope |
| Core assumptions and their rationale | Core Assumptions and Their Rationale |
| Data sources and cleaning steps | Data Sources and Cleaning Steps |
| Methodological approach: equations, logic flows, scenario definitions | Methodological Approach; The Model in Full |
| Limitations and known edge cases | Limitations and Known Edge Cases |
| Sensitivity notes | Sensitivity Notes |
| Intended users and appropriate use cases | Intended Users and Appropriate Use Cases |

# Purpose and Scope

## The question it answers

Policymakers struggle to tell whether a housing reform is worth their time and money. HousingCast asks: **what is the real cash value of each housing reform, and which delivers the most?** It answers from two sides:

- **For the legislator:** how many more housing units the reform brings over five years against current law, and what the public gives up or gets back per added unit.
- **For the developer or homeowner:** how much the reform changes whether a typical project pays for itself, in dollars per unit.

Added housing units permitted, the measure the challenge asks for, is always the first result. The cash value is a second layer on the same count: it never changes the number of units.

## Our foundation: the Terner Housing Policy Simulator

HousingCast was inspired by Terner Labs' Housing Policy Simulator. We took its kind of engine, whether a typical project pencils, and its map design as our starting point, then built our own model, open source and statewide.

| | Terner Housing Policy Simulator | HousingCast |
| --- | --- | --- |
| Question | How likely each parcel in a city is to be developed, and how a policy changes the units a city can expect | The real cash value of each reform, and which delivers the most |
| Geography | City profiles built with local partners (more than 20 jurisdictions; Tucson in Arizona) | Any state from free public data, counties summed to the state; Arizona in full |
| What gets built | Market-rate apartments | ADUs and 2 to 6 unit buildings by homeowners and small builders; the fee reduction across building types |
| How sure | A forecast under three economic conditions | A range for every figure, with the input that moves it most |
| Access | A hosted tool | Open source, runs on a laptop, every number traced to a notebook |

Beside Terner's forecast for Tucson, our Pima County results differ mainly because Terner counts apartment projects near the edge of feasibility in one city, while we apply a supply response measured across every U.S. county to every unit permitted (notebook 23; the Audit tab shows the comparison).

## Scenarios addressed

A baseline (current law) and three of the challenge's five benchmark scenarios, each applied on its own as a statewide law. The reforms are compared, never added together: they compete for the same lots, builders and lenders.

| Scenario | The challenge's definition | How HousingCast applies it in Arizona |
| --- | --- | --- |
| Baseline | Current law, no reform | Each county's housing units permitted a year, projected from its own history |
| Reform 1 · Development fee reduction | Reduce total development fees (planning, environmental review, building and impact fees) by 50% across all major fee categories, assuming they total $50,000 a unit | Every new unit pays $25,000 instead of $50,000. Arizona's cities put 76% of their fees on impact fees and 24% on building fees, with 0% on planning and 0% on environmental review for a new house (notebook 19) |
| Reform 2 · 2 to 6 units per lot | Allow 2 to 6 dwelling units on parcels now restricted to single-family use, with heights up to three stories | Every single-family lot except those within a mile of downtown in cities over 75,000 people, which HB 2721 already covers |
| Reform 3 · Accessory dwelling units (ADUs) | Allow one ADU on parcels with a single-family home; detached and semi-detached ADUs of at least 600 square feet; no added parking | Cities and towns of 75,000 or fewer, since HB 2720 already covers the larger ones |
| Also modeled: parking reduction | Remove parking minimums | Buildings of two or more units, in the counties whose city parking codes the model has read (Maricopa, Pima and Pinal); shown as a smaller, separate result |

Transit-oriented density is out of scope: it needs station-area land data the model does not have.

## Geography and outcome

- **Geography.** Results are computed for every county and added up to the state, as the challenge asks. The state total is the headline; counties show where a reform works. Arizona adds its own laws, city fees, land sales and tax rules on top of national data. Every other state and DC runs on the same code from national data alone, labelled as a first estimate.
- **Outcome.** Housing units permitted, as the Census Building Permits Survey counts them: the added units over 2026-2030 against the baseline. Permits are counted the same way in every state. They run ahead of completions, and some places' permit records undercount ADUs.
- **Out of scope.** Rents and prices after a reform, who moves into the new units, the cost of the services new units need, and predictions for a particular lot or year.

# Core Assumptions and Their Rationale

Every assumed number is named in `config/parameters.yaml` or the Arizona state file (`config/states/AZ.yaml`), with its source, its range and a label: **Measured** (computed from data in a notebook), **Published** (taken from a cited study) or **Estimated** (our judgment, with a range wide enough to cover it). The assumptions that move the results, grouped as the challenge asks:

| Assumption | Value / choice | Rationale | Source |
| ---------- | -------------- | --------- | ------ |
| **Behavioural** | | | |
| ADU uptake | 1.7 new ADUs a year per 1,000 newly eligible single-family homes (0.44 to 2.6) | Arizona's own first year under HB 2720 (Mesa and Tempe), built up by the ramp; California's rise sets the high end | Notebooks 3, 6, 28 |
| 2 to 6 unit uptake | 0.8 housing units a year per 1,000 newly eligible single-family homes (0.2 to 1.6) | Minneapolis after its 2020 reform; Portland's middle housing as the high end | Notebooks 3, 6, 32 |
| Ramp | 25% of the full rate in year one (15% to 35%), full by year four | Projects already in design were drawn up under the old rules | Notebooks 4, 6 |
| Central or low uptake | A county where the typical ADU or 2 to 6 unit building leaves a margin gets the central rate; otherwise the low rate, held flat | Ties uptake to what owners and builders can afford to build | Notebooks 11, 13 |
| Supply response to cost | 0.43% more housing units permitted per 1% of a unit's value saved (0.32 to 0.54) | Measured from next year's permits against builders' margins in every U.S. county with land prices, 2012-2023; a cost cut is treated like an equal rise in margin | Notebook 21 |
| Share of added ADUs that are new homes | All of them (the top of its range) | An upper bound: some ADUs house family already on the lot; the simulation draws lower shares | parameters.yaml |
| **Economic** | | | |
| A new house's value | The Census division's new-home sale price, scaled to the county's homes built since 2020 | Owners' estimates run high; anchored to sales, it came within 7% of Maricopa County's first sales | Notebooks 2, 5 |
| A unit in a 2 to 6 unit building | What lenders relied on for 2, 3 and 4 unit buildings (HMDA), by size; 5 and 6 units continued from that trend; new units raised halfway toward newer homes' rents | Measured in every county; needs no assumed cap rate | Notebooks 8, 9, 11 |
| An ADU's value | The loan its rent can carry: one-bedroom rent, less vacancy, $4,700 a year of operating costs, and property tax, over 30 years at the mortgage rate | How a homeowner would pay for one | Notebooks 8, 9, 11 |
| Construction costs | Builders' declared construction value per unit on permits (Census); small buildings at the state's ratio to a house (Arizona: 0.44 for a duplex unit, 0.63 for 3 to 6 units); ADUs at 1.1 times a house's cost per square foot (0.95 to 1.32), 600 square feet (600 to 875) | Free, national and in every state | Notebooks 5, 7 |
| Soft costs | 30% of total cost for ADUs and small buildings (20% to 35%); 10% for a production builder's house (5% to 15%) | Infill case studies; production builders' scale | Notebooks 5, 11 |
| The price a fee saving is measured against | Each building type's price, never below its cost to build: a house its value; a unit in a 2-4 unit building its lenders' value; a unit in a building of 5 or more its cost plus a 15% builder's margin | A new unit sells for at least its cost where builders keep building | Notebooks 15, 16 |
| Share of a fee saving absorbed by land prices | 0.2 (0 to 0.8), Estimated | Where land is scarce, sellers capture part of a cost cut; studies find from none to all of it | Notebooks 16, 19 |
| Property tax | Each county's median taxes over its median value; Arizona by its own formula (limited value × 10% × the county's average rate) | A floor: rentals and new units likely pay more | Notebooks 10, 22 |
| Construction sales tax (Arizona) | 65% of the contract at the state, county and city prime contracting rates | Arizona Department of Revenue rate tables | Notebook 22 |
| **Land use** | | | |
| What Reform 2 newly allows | 2 to 6 units on single-family lots outside HB 2721's reach | The challenge's scenario, less what current law already allows | Notebook 33 |
| What Reform 3 newly allows | An ADU on single-family lots in places HB 2720 does not cover | The same | Notebooks 3, 33 |
| Parking | Each city's required spaces from its own code; 25% of them dropped once minimums end (0% to 41.5%); each space priced at the land under it, 330 square feet (300 to 350) | Ten U.S. places' experience after minimums ended, scaled down because most were downtowns or near transit; paving is not counted, so the saving is understated | Notebook 34 |
| Horizon | 5 years (2026-2030) | The challenge's horizon | Challenge rules |

## The three assumptions that matter most

- **The uptake rates.** They rest on a handful of past reforms, which is why their ranges are wide. Arizona's own first ADU year (Mesa and Tempe) sets the central ADU rate, so the rate is measured where the model is applied. Leaving each precedent out and predicting it from the others gives 0.31 to 0.58 of what each place measured, so the rates are, if anything, low (notebook 20).
- **The supply response.** It sets the fee reduction's result in proportion. We measured it rather than borrowing it: from every U.S. county's permits and builders' margins, 2012-2023 (notebook 21). Older and simulated estimates run higher; the range shows what they would give.
- **The land share of a fee saving.** Studies of fees and land prices disagree, from none to all of a fee passed into land. We use 20% with a range from none to 80%, and show what each end gives.

## Decision rules

- **Whether a project pays.** A county whose typical project leaves a positive margin per unit gets the central uptake rate; one that does not gets the low rate, held flat. A county with no result gets the low rate and is flagged.
- **The ranking rule.** One reform leads another only if even its low estimate (the 10th percentile of the runs) is above the other's middle; otherwise they tie. Applied the same way on every page, it means a reform is never named the winner on a difference the model cannot tell apart.

## The 5 or more unit category

The Census permit survey counts new housing in four building sizes: one unit, two units, three and four units, and five or more. It does not separate buildings of 5 and 6 units from large apartments, so no apartment data enter the 2 to 6 unit results. Instead, the values and costs of 5 and 6 unit buildings are continued from the trend across 2, 3 and 4 units, and marked as estimated, not measured. The overlap that could blur the two is small: buildings of 5 to 9 units hold about 4% of the units in buildings of 5 or more completed in the West, 2021-2025 (U.S. Census Bureau). And because a duplex leaves the most per unit in every county where any size pays, the 5 and 6 unit estimates do not change which size each county builds.

# Data Sources and Cleaning Steps

Every dataset is downloaded by `scripts/get_data.sh`, which logs each file's source and checksum, and is listed with its licence in `docs/DATA_PROVENANCE.md`. Nothing needs a key or a paid service.

| Source | Publisher | Years | Feeds |
| --- | --- | --- | --- |
| Building Permits Survey, county and place files | U.S. Census Bureau | 2000-2025 | The baseline; construction value per unit; units by building size |
| American Community Survey 5-year | U.S. Census Bureau | 2020-2024 | Single-family homes, values, rents, property taxes, homes built since 2020 |
| Survey of Construction | U.S. Census Bureau | recent years | New-home sale prices by division |
| Land prices by county | Federal Housing Finance Agency | latest | The land under each typical project |
| Home Mortgage Disclosure Act records | FFIEC and CFPB | recent years | Values lenders relied on for 2-4 unit buildings |
| Rental Housing Finance Survey | U.S. Census Bureau and HUD | latest | Operating costs of a rental home |
| Primary Mortgage Market Survey | Freddie Mac | weekly | The loan an ADU's rent can carry |
| Rural-Urban Continuum Codes | U.S. Department of Agriculture | 2023 | Metro size of every county |
| City fee schedules | Phoenix, Tucson (with Pima County sewer), Mesa | current | Arizona's real fees by category |
| Tax rate tables and assessment roll | Arizona Department of Revenue | current | Construction sales tax, property tax |
| ADU and building permits | Mesa, Tempe, Seattle, California HCD; Scottsdale for the blind test | various | Uptake precedents; the blind test |
| Assessor records | Maricopa and Pima County Assessors | current | Checking new-house values against first sales; land |
| City parking codes | The cities | current | Spaces required per unit |

## Cleaning steps

1. **Download and log.** Each file is fetched from its publisher and logged with its date and checksum.
2. **Match and clean codes.** Census missing-value codes are removed and counties matched across files by FIPS code.
3. **Reliability.** Survey estimates are used only where their margin of error rates them reliable; otherwise the state's figure stands in, scaled to the county's home values, and the county is flagged as less certain (notebooks 5, 8).
4. **Fallbacks.** A county that declares no construction value, or under half its state's, uses the state's; a county without an FHFA land price uses its state's median lot; a county with fewer than 100 loans on small buildings uses the state's lenders' values, scaled (notebooks 11, 15).
5. **Duplicates.** Repeated ADU permits at one property within 18 months count once; Survey of Construction houses are counted once, from the year they started.
6. **Personal data.** Loan applicants' details and owners' names and addresses are dropped as files download; parcel numbers are replaced with a one-way key. Only counts and medians are kept, and the tests fail if a notebook's output looks like personal data.

Known data issues: fee schedules and tax rates change each fiscal year; the current year's city permits are partial; the map boundaries are generalised Census files from 2017.

# Methodological Approach

## The notebooks: where every number comes from

The model rests on 33 Jupyter notebooks in `notebooks/`. Each answers one question, for example which baseline method forecasts best, what ADU uptake Arizona showed after its 2024 law, or how much building responds to cost, and shows its data, its working and its findings. They are the foundation of the project:

1. **A choice enters the model only after a notebook backs it.** The notebook's finding sets a value in `config/parameters.yaml` or a rule in the model's code (`src/housing_model/`).
2. **One model run makes every number.** Notebook 12 runs the scenarios for every county and state and writes the results file the dashboard reads; this document is filled in from the same file.
3. **Nothing is typed by hand.** Tests fail if any page or document types a result instead of reading it, and if a notebook's saved output has gone stale.
4. **Every figure can be traced.** Each number on the dashboard cites its notebook. A reader can open the notebook on GitHub, read its findings, or rerun it with `bash scripts/run_notebooks.sh`.

```mermaid
flowchart LR
  N1("Baseline: notebooks 1, 14") --> M("Model code and parameters")
  N2("Typical projects: notebooks 2, 5, 7, 8, 9, 11, 16, 17, 24, 26") --> M
  N3("Uptake: notebooks 3, 4, 6, 13, 28, 30, 32") --> M
  N4("Supply response and fees: notebooks 19, 21, 31, 34") --> M
  N5("Cash value: notebooks 10, 22, 27, 29") --> M
  M --> R("Notebook 12: one model run for every county and state")
  R --> D("Dashboard, documents")
  T("Tests: notebooks 15, 20, 23, 25, 33") --> R
```

Appendix C lists every notebook with the question it answers.

## How the model fits together

```mermaid
flowchart TD
  A("Census permits by county, 2010-2025") --> B("1. Baseline: housing units permitted under current law, 2026-2030")
  C("Land, construction, soft costs, values, rents") --> D("2. Typical projects: margin per unit for a house, an ADU and a 2-6 unit building")
  D --> E("3. Reforms 2 and 3: newly eligible homes x uptake (central where the project pays, low where not) x ramp")
  B --> F("4. Reform 1 and parking: baseline x supply response x saving / price")
  E --> G("5. Cash value: public cost and what the added units pay back, per added unit")
  F --> G
  G --> H("6. 10,000 runs: the middle and the 80% range")
  H --> I("Counties added up to the state; reforms compared by the ranking rule")
```

The model runs for every county, then adds the counties up to the state. The worked example below follows Maricopa County, Arizona's largest, through each step with the model run's own numbers.

## Step 1. Baseline

Housing units permitted a year under current law, by county.

- **Every state but Arizona:** next year = the average of the last three years, held steady for five years.
- **Arizona:** a growth rate g is fitted through the logarithm of each county's last five years (capped). Year h ahead moves from the fitted latest level by g × (1 + 0.8 + 0.8² + … + 0.8^(h-1)), so the trend fades by a fifth each year.

Of five methods backtested by standing in each year from 2009 to 2020 and forecasting five years ahead, the three-year average missed least across every county in the country; on Arizona's own counties the fading trend did (notebooks 1, 14). The range comes from how far past forecasts missed, re-run from every year since 2013. Of three ways to build it, tested on every state, the one used held about 72% of actual years inside its yearly 80% range.

*Maricopa County:* about 140,900 housing units over 2026-2030. Arizona: about 236,450 (the national method would give 282,650).

## Step 2. Typical projects and the margin per unit

For each county, the typical new house, ADU and unit in a 2 to 6 unit building:

- **Soft costs** = s ÷ (1 − s) × (land + construction), so that soft costs are the share s of total cost.
- **Total cost** = land + construction + soft costs.
- **Margin per unit** = value − total cost, before fees.

For an ADU, the value is the loan its rent can carry and the land is free (the owner has it). For a 2 to 6 unit building, the lot is shared among the units, and the model picks the size that leaves the most per unit.

*Maricopa County, per unit:*

| | Land | Construction | Soft costs | Total cost | Value | Margin |
| --- | --- | --- | --- | --- | --- | --- |
| New house | $73,874 | $311,440 | $42,813 | $428,127 | $544,483 | $116,355 |
| ADU | $0 | $93,432 | $40,042 | $133,474 | $147,451 | $13,977 |
| Duplex (the best size here) | $36,937 | $138,257 | $75,083 | $250,278 | $281,697 | $31,419 |

Both the ADU and the duplex leave a margin, so Maricopa gets the central uptake rates in step 3. Every line is shown, county by county, on the dashboard's Pro Forma tab.

## Step 3. Reforms 2 and 3: newly allowed housing types

- **Added units** = newly eligible single-family homes × uptake rate ÷ 1,000 × the sum of the ramp's yearly shares.
- **Newly eligible homes:** the single-family homes the reform reaches beyond what HB 2720, HB 2721 and HB 2928 already allow.
- **Uptake rate:** central where step 2's margin is positive; low, held flat, where it is not.
- **Ramp:** 25%, 50%, 75%, 100% and 100% of the full rate in years one to five.

*Maricopa County:* about 1,289,750 single-family homes are newly eligible for 2 to 6 units, giving about 3,850 added units; about 66,300 are newly eligible for an ADU, giving about 320.

## Step 4. Reform 1 and parking: cost cuts

- **Added units** = baseline housing units × supply response × builder's saving ÷ price, by building type.
- **Fee reduction:** saving = $25,000 × (1 − share absorbed by land prices); price = each building type's price, never below its cost to build.
- **Parking:** saving = the spaces builders stop building × the land under each, for buildings of two or more units, in the counties whose parking codes the model has read.

The supply response describes how permits move with builders' margins from one year to the next, so applying it to five years of permits is a short-run translation.

*Maricopa County:* the fee reduction adds about 2,700 units against a blended price of $366,080; the parking reduction adds about 112.

## Step 5. The cash value

- **Public cost of Reform 1:** $25,000 × the units the baseline expects, less the $25,000 each added unit still pays. Divided by the added units, about $1.20 million per added unit in Arizona (80% range $851,000 to $2.03 million); over five years cities forgo about $5.8 billion before what the added units pay back.
- **Paid back within five years:** what the added units pay in city fees and property tax from the year after each is permitted, plus Arizona's construction sales tax. Reform 2: about $20,300 per added unit; Reform 3: about $8,700.
- **For the developer:** the change in the margin per unit from step 2.

## Step 6. The middle and the range

The model runs 10,000 times with a fixed seed. Each run draws every uncertain input from its range at once, one draw per input for the whole state: the supply response from a bell curve with its measured 90% interval; the inputs we set (the land share of a fee saving, the uptake rates, the ramp, the share of ADUs that are new homes, the value of new housing, soft costs) from a triangle peaking at their central value; and the baseline's miss from every state's past misses. Each result shown is the middle of the runs, and its range the 10th to 90th percentile. Where an input's range is lopsided, the middle sits away from the every-input-central result: Reform 1's middle is 18% below it, Reform 3's 19%.

## Scenario definitions as model inputs

| Reform | What it changes in the model | From | To |
| --- | --- | --- | --- |
| Reform 1 | Fees per new unit | $50,000 | $25,000 |
| Reform 2 | Single-family lots where 2 to 6 units are allowed | Those HB 2721 covers | Every single-family lot |
| Reform 3 | Single-family lots where an ADU is allowed | Those HB 2720 covers | Every single-family lot |
| Parking | Spaces required for buildings of two or more units | Each city's code | None |

## How the results are checked

- **The baseline** was chosen by backtesting five methods on every county's history (notebooks 1, 14).
- **The uptake rates** were tested by leaving each precedent out and predicting it from the rest (notebook 20) and against each place's own trend (notebook 30).
- **The blind test.** The blind test, Scottsdale's 2025 ADU and guest-house permits predicted before anyone on the team opened them (middle 34.9 added, 80% range 20.3 to 50.8), came in below the range: Scottsdale added 17.3, 50% of the middle, more than the 2022-2024 years' own swings (-12.7 to +6.3) (`config/preregistration.yaml`, BLIND-SCOTTSDALE; notebook 25). By its rule the test fails; the model is not changed to fit it, and the ADU estimate may run high in cities like Scottsdale.
- **The code** is checked by the test suite, which runs from the dashboard's Audit tab or with `bash scripts/test.sh`.

# The Model in Full

Every quantity, for one county c and one year t of the five; the state is the sum over its counties.

| Symbol | Meaning | Unit | Source |
| --- | --- | --- | --- |
| B(c,t) | Housing units permitted under current law | units a year | Step 1 |
| L, K, S | Land, construction and soft costs per unit | dollars | Notebooks 5, 7, 11 |
| s | Soft costs as a share of total cost | share | parameters.yaml |
| V | Value per unit (for an ADU, the loan its rent can carry) | dollars | Notebooks 5, 8, 9, 11 |
| m | Margin per unit, before fees | dollars | Step 2 |
| E | Newly eligible single-family homes | homes | Notebook 33 |
| u | Uptake rate (central, or low where m < 0) | units a year per 1,000 homes | Notebooks 3, 6 |
| r(t) | Ramp share in year t | share | Notebooks 4, 6 |
| ε | Supply response to cost | % change in permits per % of value | Notebook 21 |
| D | Fee saving per unit ($25,000) | dollars | The challenge |
| λ | Share of a fee saving absorbed by land prices | share | Notebooks 16, 19 |
| P | Price a saving is measured against | dollars | Notebooks 15, 16 |
| F | Fee each added unit still pays ($25,000) | dollars | The challenge |
| R | What an added unit pays back in five years | dollars | Notebook 22 |

**The equations, in order:**

1. Baseline, national: B(c,t) = mean of permits in the last three years. Arizona: B(c,t) = exp(level + g × (1 + 0.8 + … + 0.8^(t-1))) − 1.
2. Soft costs: S = s ÷ (1 − s) × (L + K). Margin: m = V − (L + K + S).
3. Uptake: u = central if m ≥ 0, otherwise low (held flat, with no ramp).
4. Reforms 2 and 3, added units: A = E × u ÷ 1,000 × Σ r(t), with r = 0.25, 0.50, 0.75, 1, 1.
5. Reform 1 and parking, added units: A = Σ B(c,t) × ε × saving ÷ P, with saving = D × (1 − λ) for fees, or spaces dropped × land per space for parking.
6. Reform 1, net public cost: C = D × Σ B(c,t) − F × A. Per added unit: C ÷ A.
7. Payback per added unit (Reforms 2 and 3): R = (fees paid + property tax + construction sales tax over the five years) ÷ A.
8. State: every quantity above summed over the state's counties.
9. Simulation: for n = 1 to 10,000, draw ε from a normal distribution with its measured 90% interval, λ, u, r(1), V and s from triangles over their ranges, and the baseline's miss from past misses; recompute steps 1 to 8; report the 10th, 50th and 90th percentiles.

**Where each equation runs and is tested:**

| Equations | Code in `src/housing_model/` | Tests |
| --- | --- | --- |
| 1 | `baseline.py` (`forecast`, `project`) | `tests/test_baseline.py` |
| 2 | `proforma.py` (`pencil`), `projects.py` | `tests/test_proforma.py`, `tests/test_projects.py` |
| 3, 4, 5, 6 | `scenarios.py` (`uptake_rate`, `ramp`, `newly_allowed_homes`, `cost_cut_homes`, `net_public_cost_of_fee_cut`), `parking.py`, `fees.py` | `tests/test_scenarios.py`, `tests/test_parking.py`, `tests/test_fees.py` |
| 7 | `revenue.py` | `tests/test_revenue.py` |
| 9 | `simulation.py` | `tests/test_simulation.py` |

# Limitations and Known Edge Cases

| Limitation | Results affected | Likely direction | What we did |
| --- | --- | --- | --- |
| **Evidence** | | | |
| Uptake rests on a few precedents | Reforms 2 and 3 | Likely low (leave-one-out gives 0.31 to 0.58 of what places measured) | Wide ranges; Arizona's own year sets the ADU rate |
| The blind test came in below its range | Reform 3 | Likely high in cities like Scottsdale | Reported as it came out; the model was not tuned to fit |
| The cost jump from a duplex to a triplex is measured, not explained | Reform 2 | Unclear | Tested removing it where Arizona's law bars the commercial code: duplexes stay the best size (notebook 24) |
| **Data** | | | |
| Rural counties use state figures where data are thin | Counties' results | Unclear | Flagged as less certain |
| 5 and 6 unit buildings are estimated from the 2-4 trend | Reform 2 | Small | Marked estimated; the duplex is the best size wherever any size pays |
| Some permit records undercount ADUs | Reform 3 and its precedents | Likely low | City records, not Census building types, for ADU outcomes |
| HB 2721's coverage is estimated, not mapped | Reform 2 | Small | At most a one-mile circle's share of each large city |
| **Method** | | | |
| Revenue is gross of the services new housing needs | Payback per unit | High | Stated; services estimated separately in notebook 27 |
| Gross units: some would be built in another form | All reforms | High | Stated |
| Every added ADU counted as a new home | Reform 3 | High | The simulation draws lower shares |
| Apartments priced at a floor in the fee reduction | Reform 1 | High | Valuing them from rents moves it at most 4% (notebook 16) |
| Land share of a fee saving rests on disputed studies | Reform 1 | Unclear | A range from none to 80% |
| Cutting fees may not add units where fees ease approvals | Reform 1 | High | Stated |
| **Scope** | | | |
| City rules not modelled (fees on ADUs and small buildings, height and setbacks, design review, permitting time) | Reforms 2 and 3 | High where they bind | Listed on the Simulator's Drivers view |
| Parking covers three counties | Parking | Low statewide | Shown only where city codes were read |

**Edge cases.** In 65% of U.S. counties the estimated new-house value is below its cost to build; the fee reduction then measures its saving against the cost, and those counties are flagged (notebook 15). Counties without city fee data use the benchmark only. In national-data states where a law already allows ADUs or middle housing, results are likely too high, because the model does not know that state's laws.

# Sensitivity Notes

Each input from its low to its high end, every other input central (notebook 12, section 7). Added housing units over 2026-2030 in Arizona:

| Reform | Input (low / high) | Low end | Every input central | High end |
| --- | --- | --- | --- | --- |
| Reform 1 · Development fee reduction | share into land prices (80% / 0%) | 1,400 | 5,700 | 7,100 |
| Reform 1 · Development fee reduction | supply response (0.32 / 0.54) | 4,250 | 5,700 | 7,150 |
| Reform 1 · Development fee reduction | land share by fee type (by type / single 20%) | 4,350 | 5,700 | 5,700 |
| Reform 2 · 2 to 6 units per lot | uptake rate (low everywhere / high, with the favorable value and soft costs) | 2,200 | 5,250 | 12,300 |
| Reform 2 · 2 to 6 units per lot | land (local lot sales / FHFA) | 2,900 | 5,600 | 5,600 |
| Reform 2 · 2 to 6 units per lot | value of new housing (today's / with the premium) | 5,000 | 5,250 | 5,800 |
| Reform 2 · 2 to 6 units per lot | soft costs (35% / 20%) | 5,250 | 5,250 | 5,800 |
| Reform 2 · 2 to 6 units per lot | ramp's first-year share (0.15 / 0.35) | 4,950 | 5,250 | 5,500 |
| Reform 3 · ADUs | uptake rate (low / high everywhere) | 830 | 1,100 | 3,650 |
| Reform 3 · ADUs | value of new housing (today's / with the premium) | 830 | 1,100 | 1,350 |
| Reform 3 · ADUs | ADU cost ratio (1.32 / 0.95) | 830 | 1,100 | 1,150 |
| Reform 3 · ADUs | ADU size (875 / 600 sq ft) | 830 | 1,100 | 1,100 |
| Reform 3 · ADUs | soft costs (35% / 20%) | 1,100 | 1,100 | 1,150 |
| Reform 3 · ADUs | ramp's first-year share (0.15 / 0.35) | 1,050 | 1,100 | 1,100 |

- **Reforms 2 and 3:** the uptake rate matters most, moving ADUs from 830 to 3,650 and 2 to 6 units from 2,200 to 12,300. Next come land prices, the value of new small units, soft costs and, for ADUs, their cost and size: these decide whether a county's typical project pays, and so whether it gets the central or the low rate. The ramp matters little.
- **Reform 1:** the supply response sets the result in proportion, 0.32 to 0.54 giving 4,250 to 7,150 added units (5,700 with every input central; 4,650 in the middle of the runs). The land share scales it the same way: 1,400 at 0.8 to 7,100 at none.
- **What could change the answer:** the ranges of Reform 1 and Reform 2 overlap, so which adds more depends on these inputs: Reform 2 adds more in most runs. The cost per added unit does not change sign: the fee reduction forgoes more than $1 million per added unit in 73% of the runs.
- **Try it:** the Simulator moves the law's settings and each assumption and redraws the result, county by county.

# Intended Users and Appropriate Use Cases

| User | The question they bring | Where to look |
| --- | --- | --- |
| State legislators and staff | Which reform adds the most housing, and what does each cost or return? | Home, the Brief, the Simulator |
| City and county planners | Where in the state would each reform work, and why? | The Simulator's map and county tables |
| Builders, homeowners, advocates | Does the reform change whether a project pays? | Pro Forma |
| Analysts in other states | What would these reforms do here? | The Simulator, any state, from national data |
| Reviewers and researchers | Where does each number come from? | Research, the notebooks, the Audit tab |

**Good uses:** ranking reforms against each other; seeing what the public gives up or gets back; finding which assumptions an answer depends on; checking any number back to its source.

**Not for:** predicting permits on a particular lot or in a particular year; budgeting a city's revenue (taxes are gross and a floor); promising a number of housing units (results are ranges); estimating effects on rents or prices; treating national-data states' results as finished estimates.

**How to check it.** `bash scripts/setup.sh`, `bash scripts/test.sh` and `bash scripts/run.sh` install, test and serve the tool on a laptop. AI coding assistants, mainly Anthropic's Claude, helped write the code and documents and carry out the dashboard's design; every change was reviewed and tested, and `docs/DISCLOSURES.md` records how.

# Questions a Reviewer May Ask

**The challenge asks for state-level results: why counties?** The state result is the headline, and it is the sum of its counties. Building from counties is more accurate, because land, costs, values and fees differ widely by county, and a state average would hide where a reform works. Counties are how we get the state number, not a substitute for it.

**The handbook asks for added permits: why cash value?** Added units permitted stay the primary result, shown first everywhere. The cash value is a second layer, on the same count, that answers the question a policymaker asks next: is it worth it?

**Why only three scenarios?** The challenge requires at least three. We modeled three in depth, with Arizona's own laws and data, and parking where city codes could be read, rather than five thinly.

**Why a $50,000 fee when Arizona charges far less?** The challenge sets $50,000 so submissions can be compared. We use it, and show Arizona's real fees on infill housing beside it.

**About $1.20 million of fees per added unit looks implausible.** It is arithmetic: the cut goes to every unit that would be built anyway, and only about 1 in 51 is a unit it adds. The figure does not depend on the fee's level.

**Why no winner between Reform 2 and Reform 1?** Their ranges overlap too much to separate. The ranking rule refuses to name a winner the model cannot tell apart; the reforms still differ sharply in cost.

**Your blind test failed.** We report it as it came out and did not change the model to fit. It tells readers the ADU estimate may run high in cities like Scottsdale.

**Uptake comes from other places.** Arizona's own first ADU year sets the central ADU rate. Other places set the ranges, and leave-one-out tests suggest the rates are, if anything, low.

**Why such a simple baseline?** Five methods were backtested on every county's history; the simple ones forecast best.

**Your supply response is lower than older studies.** It is measured from every county's own permits and margins, 2012-2023. Older and simulated estimates run higher, and the sensitivity table shows what they would give.

**Why permits, not completions or affordability?** Permits are counted the same way in every state and are what the challenge measures. Rents and affordability are stated as out of scope.

**Do 5+ unit buildings leak into the 2 to 6 unit result?** No apartment data enter it; 5 and 6 unit buildings are continued from the 2-4 trend, and buildings of 5 to 9 units are about 4% of units in 5+ buildings in the West.

**Much of this was built with AI.** It is disclosed in full. Every number is read from one model run, traced to a notebook, checked by tests and reproducible from three commands.

**Do national-data states count as results?** They are labelled first estimates, without each state's laws. Arizona is the worked example.

# Appendix A. Glossary

- **Housing units permitted:** new housing units authorized by building permits, as the Census Bureau counts them.
- **Baseline:** housing units permitted under current law, with no reform.
- **Added units:** housing units a reform adds over the baseline.
- **Margin per unit:** what one unit leaves after land, construction and soft costs, before fees; positive means the typical project pays for itself.
- **Uptake rate:** newly allowed units built a year per 1,000 newly eligible single-family homes.
- **Ramp:** how quickly uptake builds up after a reform.
- **Supply response:** the percent change in housing units permitted for a 1% change in what building earns.
- **80% range:** the 10th to 90th percentile of the 10,000 runs; the middle is the 50th.
- **Ranking rule:** one reform leads another only if its low estimate is above the other's middle.

# Appendix B. Every model input

All inputs, with their units, ranges, labels and full sources, are in `config/parameters.yaml` and the Arizona state file; the Research tab lists them in Table G1.

# Appendix C. The notebooks

| Notebook | Question it answers |
| --- | --- |
| 01 | How many housing units does each county permit each year, in which kinds of building? |
| 02 | Where in Arizona do houses sell for well above what they cost to build? |
| 03 | When a place allows ADUs or 2 to 6 units, how many are permitted a year per 1,000 single-family homes? |
| 04 | After a reform, how many were permitted, how fast, and did other housing fall? |
| 05 | What does a new house cost to build in each county? |
| 06 | How many more units does a cost cut bring, and how fast does uptake build? |
| 07 | How should a house's cost be scaled for an ADU and a 2 to 6 unit building? |
| 08 | How much do rents differ by number of bedrooms, and is the data reliable? |
| 09 | What operating costs and cap rates do small rentals show? |
| 10 | Can national data give a usable property tax rate for every county? |
| 11 | How much margin per unit does each kind of project leave? |
| 12 | The scenarios: added units, public cost or payback, for every county and state |
| 13 | Does a county's margin predict how often small buildings are permitted? |
| 14 | Which baseline method forecasts each state best? |
| 15 | Which county results look unusually high or low, and why? |
| 16 | Would valuing apartments from rent move the fee reduction? |
| 17 | Where would a floor-area cap change the 2 to 6 unit results? |
| 19 | What do Arizona's cities charge in each of the four fee categories? |
| 20 | Does an uptake rate rebuilt without one precedent predict that place? |
| 21 | How much do permits respond when building pays more, measured for every state? |
| 22 | What do added units pay back under Arizona's tax rules? |
| 23 | How do our Pima County results compare with Terner's Tucson forecast? |
| 24 | Without the commercial code's cost jump, do triplexes to sixplexes pay? |
| 25 | The Scottsdale blind test |
| 26 | If a building must replace the house on the lot, where does it still pay? |
| 27 | What do added units pay back once public services are counted? |
| 28 | Did Mesa's and Tempe's ADU permits rise after HB 2720 by more than their past swings? |
| 29 | What would forgone fees cost a city at today's bond yields? |
| 30 | Did past reforms' permits rise above their own trend? |
| 31 | What if Arizona cut fees only for buildings of two or more units? |
| 32 | What uptake do all the precedents show when pooled? |
| 33 | How much of each reform's added units falls in infill cities against fast-growing areas? |
| 34 | What would removing parking minimums save, and add? |
