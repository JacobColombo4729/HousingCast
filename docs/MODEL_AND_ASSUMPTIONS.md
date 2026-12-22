**HOUSINGCAST**

# Model & Assumptions Overview

This is a required deliverable. It is the single most important document for the Transparency & Explainability criterion (30% of scoring). Write it so a policymaker with no technical background can understand what your tool does, what it assumes, and what it cannot tell them.

Housing Data & Technology Innovation Challenge, December 2026

Jack Noble  |  Jacob Colombo  |  Luke Barnesmoore

<!-- For contributors: scripts/build_docs.py generates docs/MODEL_AND_ASSUMPTIONS.md from docs/templates/MODEL_AND_ASSUMPTIONS.md. Edit the template. -->

Every result in this document comes from the model run of 2026-12-20, commit 268ca30. The dashboard reads the same run, so its numbers match.

# At a Glance

HousingCast estimates how much housing each of three reforms would add in Arizona over the next five years, and what each one costs or returns for every unit it adds. Under current law, Arizona would permit about 236,450 housing units over 2026-2030. Each reform is measured against that baseline.

| **Reform** | **Added housing units, 2026-2030** **(80%** **range)**  | **For the legislator, per added unit** | **For the developer** |
| --- | --- | --- | --- |
| **Reform 1: Development fee reduction** | 4,650 (2,650 to 7,100) | About $1.20 million of city fees forgone (80% range $851,000 to $2.03 million) | Every new unit pays $25,000 less in fees |
| **Reform 2: 2 to 6 units per lot** | 5,600 (3,300 to 8,250) | Pays back about $20,300 in taxes and fees | The typical duplex pays for itself in 6 of 15 counties, which hold 78% of the newly allowed lots and 88% of the units permitted |
| **Reform 3: Accessory dwelling units (ADUs)** | 870 (650 to 1,100) | Pays back about $8,700 | The typical ADU pays for itself in 1 of 15 counties, which hold 18% of the newly allowed lots and 60% of the units permitted |
| **Also modeled: Parking reduction** | +122, in Maricopa, Pima and Pinal only | Little direct cost | Buildings of two or more units save the land under the spaces they no longer build |

**Which reform adds the most.** **Reform 2** (2 to 6 units per lot) and **Reform 1** (the fee reduction) add about the same amount of housing. Reform 2 adds slightly more at the middle estimate (5,600 against 4,650), but the two ranges overlap so much that the difference could be noise. We name a winner only when one reform's low estimate beats the other's middle estimate, so we call these two a tie. **Reform 3** (ADUs) adds far fewer, because Arizona's 2024 law already allows ADUs in its larger cities.

**What separates them is cost.** The fee reduction saves $25,000 per new unit, yet only about 1 in 51 of those units exists because of it; the rest would have been built anyway. Spread over the units it adds, cities give up about $1.20 million in fees for each one. The two zoning reforms cost the public little, and every unit they add pays back taxes and fees.

**Where each reform works.** Most of the units Reform 2 adds are duplexes, mostly in the Phoenix metro, where a duplex on a newly allowed lot pays for itself. ADUs pay for themselves where rents are high compared with building costs.

**Why Arizona.** In 2024 Arizona passed laws allowing ADUs (HB 2720) and 2 to 4 units near downtowns (HB 2721), so the challenge's reforms are already partly under way there and their first year can be measured. Arizona's cities also publish fee schedules and permit records. Those let us price real fees and test the model blind on a city it had never seen, Scottsdale. The same code runs every other state and DC from national data alone; Arizona is the worked example, with its own laws and local data.

## How to read this document

The seven sections the challenge asks for follow in the challenge's own order. We add two more: The Model in Full, which puts every equation in one place, and Questions a Reviewer May Ask.

| **The challenge asks for** | **Section** |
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

Lawmakers weighing a housing reform rarely know how much housing it would add or what it would cost. HousingCast asks: what is the real cash value of each housing reform, and which delivers the most? It answers for two readers:

- **The legislator:** how many housing units the reform adds over five years compared with current law, and what the public gives up or gets back for each added unit.

- **The developer or homeowner:** whether the reform makes a typical project pay for itself, in dollars per unit.

The first result is always the number of added housing units permitted, the measure the challenge asks for. The cash value is worked out from that same count and never changes it.

## Our foundation: the Terner Housing Policy Simulator

HousingCast started from Terner Labs' Housing Policy Simulator. From it we took two things: the core idea of testing whether a typical project "pencils" (whether its value covers its costs), and its map design. We then built our own model, open source and covering whole states.

|  | **Terner Housing Policy Simulator** | **HousingCast** |
| --- | --- | --- |
| **Question** | How likely each parcel in a city is to be developed, and how a policy changes the units a city can expect | The real cash value of each reform, and which delivers the most |
| **Geography** | City profiles built with local partners (more than 20 jurisdictions; Tucson in Arizona) | Any state from free public data, counties added up to the state; Arizona in full |
| **What gets built** | Market-rate apartments | ADUs and 2 to 6 unit buildings by homeowners and small builders; the fee reduction across building types |
| **How sure** | A forecast under three economic conditions | A range for every figure, with the input that moves it most |
| **Access** | A hosted tool | Open source, runs on a laptop, every number traced to a notebook |

Our Pima County results differ from Terner's Tucson forecast mainly for one reason. Terner counts apartment projects close to paying off in one city, while we apply a supply response measured across every U.S. county to every unit permitted (notebook 23; the comparison is on the Audit tab).

## Scenarios addressed

We model a baseline (current law) and three of the challenge's five benchmark scenarios, with parking as a smaller extra. Each reform is applied on its own, as a statewide law. We compare the reforms but never add them together, because they compete for the same lots, builders and lenders. The dashboard labels the three reforms Reform 1, 2 and 3.

| **Scenario** | **The challenge's definition** | **How HousingCast applies it in Arizona** |
| --- | --- | --- |
| **Baseline** | Current law, no reform | Each county's housing units permitted a year, projected from its own history |
| **Reform 1: Development fee reduction** | Reduce total development fees (planning, environmental review, building and impact fees) by 50% across all major fee categories, assuming they total $50,000 a unit | Every new unit pays $25,000 instead of $50,000. For a new house, Arizona's cities put 76% of their fees on impact fees, 24% on building fees, 0% on planning and 0% on environmental review (notebook 19) |
| **Reform 2: 2 to 6 units per lot** | Allow 2 to 6 dwelling units on parcels now restricted to single-family use, with heights up to three stories | Every single-family lot except those within a mile of downtown in cities over 75,000 people, which HB 2721 already covers |
| **Reform 3: Accessory dwelling units (ADUs)** | Allow one ADU on parcels with a single-family home; detached and semi-detached ADUs of at least 600 square feet; no added parking | Cities and towns of 75,000 or fewer, since HB 2720 already covers the larger ones |
| **Also modeled: Parking reduction** | Remove parking minimums | Buildings of two or more units, in the counties whose city parking codes the model has read (Maricopa, Pima and Pinal); shown as a smaller, separate result |

Transit-oriented density is out of scope: it needs land data around transit stations that the model does not have.

## Geography, outcome and scope

**Geography.** The model works out every county, then adds the counties up to the state, as the challenge asks. The state total is the headline result; the counties show where a reform works. Arizona adds its own laws, city fees, land sales and tax rules on top of national data. Every other state and DC runs on the same code from national data alone, labeled as a first estimate.

**Outcome.** The outcome is housing units permitted, as the Census Building Permits Survey counts them: the units each reform adds over 2026-2030 compared with the baseline. Permits are counted the same way in every state. They come before completions, and some places' records undercount ADUs.

**Out of scope.** Rents and prices after a reform, who moves into the new units, the cost of public services for new residents, and predictions for a particular lot or year.

The next section sets out the assumptions behind these results.

# Core Assumptions and Their Rationale

Every assumed number is listed in config/parameters.yaml or the Arizona state file (config/states/AZ.yaml), with its source, its range and one of three labels:

- **Measured:** computed from data in a notebook.

- **Published:** taken from a cited study.

- **Estimated:** our judgment, with a range wide enough to cover it.

The table lists the assumptions that move the results, grouped as the challenge asks.

| Assumption | Value / choice | Rationale | Source |
| ---------- | -------------- | --------- | ------ |
| **Behavioral** |  |  |  |
| ADU uptake | 1.7 new ADUs a year per 1,000 newly eligible single-family homes (0.44 to 2.6) | Arizona's own first year under HB 2720 (Mesa and Tempe), built up by the ramp; California's rise sets the high end | Notebooks 3, 6, 28 |
| 2 to 6 unit uptake | 0.8 housing units a year per 1,000 newly eligible single-family homes (0.2 to 1.6) | Minneapolis after its 2020 reform; Portland's middle housing sets the high end | Notebooks 3, 6, 32 |
| Ramp | 25% of the full rate in year one (15% to 35%), full by year four | Projects already in design were drawn up under the old rules | Notebooks 4, 6 |
| Central or low uptake | A county where the typical ADU or 2 to 6 unit building leaves a margin gets the central rate; otherwise the low rate, held flat | Ties uptake to what owners and builders can afford to build | Notebooks 11, 13 |
| Supply response to cost | 0.43% more housing units permitted for each 1% of a unit's value saved (0.32 to 0.54) | Measured from next year's permits against builders' margins in every U.S. county with land prices, 2012-2023; a cost cut is treated like an equal rise in margin | Notebook 21 |
| Share of added ADUs that are new homes | All of them (the top of its range) | An upper bound: some ADUs house family already on the lot; the simulation draws lower shares | parameters.yaml |
| **Economic** |  |  |  |
| A new house's value | The Census division's new-home sale price, scaled to the county's homes built since 2020 | Owners' estimates run high; anchored to sales, it came within 7% of Maricopa County's first sales | Notebooks 2, 5 |
| A unit in a 2 to 6 unit building | What lenders relied on for 2, 3 and 4 unit buildings (HMDA), by size; 5 and 6 units extended from that trend; new units raised halfway toward newer homes' rents | Measured in every county; needs no assumed cap rate | Notebooks 8, 9, 11 |
| An ADU's value | The loan its rent can carry: one-bedroom rent, less vacancy, $4,700 a year of operating costs and property tax, over 30 years at the mortgage rate | How a homeowner would pay for one | Notebooks 8, 9, 11 |
| Construction costs | Builders' declared construction value per unit on permits (Census); small buildings at the state's ratio to a house (Arizona: 0.44 for a duplex unit, 0.63 for 3 to 6 units); ADUs at 1.1 times a house's cost per square foot (0.95 to 1.32), 600 square feet (600 to 875) | Free, national and in every state | Notebooks 5, 7 |
| Soft costs | 30% of total cost for ADUs and small buildings (20% to 35%); 10% for a production builder's house (5% to 15%) | Infill case studies; production builders' scale | Notebooks 5, 11 |
| The price a fee saving is measured against | Each building type's price, never below its cost to build: a house at its value; a unit in a 2-4 unit building at its lenders' value; a unit in a building of 5 or more at its cost plus a 15% builder's margin | Where builders keep building, a new unit sells for at least its cost | Notebooks 15, 16 |
| Share of a fee saving absorbed by land prices | 0.2 (0 to 0.8), Estimated | Where land is scarce, sellers capture part of a cost cut; studies find anywhere from none to all of it | Notebooks 16, 19 |
| Property tax | Each county's median taxes over its median value; Arizona by its own formula (limited value × 10% × the county's average rate) | A floor: rentals and new units likely pay more | Notebooks 10, 22 |
| Construction sales tax (Arizona) | 65% of the contract at the state, county and city prime contracting rates | Arizona Department of Revenue rate tables | Notebook 22 |
| **Land use** |  |  |  |
| Where 2 to 6 units become newly allowed | 2 to 6 units on single-family lots outside HB 2721's reach | The challenge's scenario, less what current law already allows | Notebook 33 |
| Where ADUs become newly allowed | An ADU on single-family lots in places HB 2720 does not cover | The same | Notebooks 3, 33 |
| Parking | Each city's required spaces from its own code; 25% of them dropped once minimums end (0% to 41.5%); each space priced at the land under it, 330 square feet (300 to 350) | Ten U.S. places' experience after minimums ended, scaled down because most were downtowns or near transit; paving is not counted, so the saving is understated | Notebook 34 |
| Horizon | 5 years (2026-2030) | The challenge's horizon | Challenge rules |

## The three assumptions that matter most

**The uptake rates.** An uptake rate is the number of units built each year for every 1,000 single-family homes newly allowed to add them. The rates rest on a handful of past reforms, so their ranges are wide. The central ADU rate comes from Arizona's own first ADU year, in Mesa and Tempe, so it is measured where the model is applied. When we leave each past reform out and predict it from the others, three of four come within a factor of two. Applied to each past reform's own years, the model's rates give 0.31 to 0.58 of what each place measured, so if anything they are low (notebook 20).

**The supply response.** This is how much more housing gets permitted when building pays a little more, and it sets the fee reduction's result in direct proportion. We measured it ourselves, from every U.S. county's permits and builders' margins, 2012-2023 (notebook 21). Older and simulated estimates run higher; the Sensitivity Notes show what they would give.

**How much of a fee saving land prices absorb.** Where land is scarce, sellers can capture part of a builder's saving by charging more for land. Studies disagree, finding anywhere from none of the saving to all of it. We use 20%, with a range from none to 80%, and show what each end gives.

## Decision rules

**Whether a project pays.** If a county's typical project leaves a positive margin per unit, the county gets the central uptake rate. If not, it gets the low rate, held flat. A county with no result gets the low rate and is flagged.

**The ranking rule.** One reform leads another only if its low estimate (the 10th percentile of the runs) is above the other's middle estimate. Otherwise they tie. Every page applies the same rule, so no reform is named the winner on a difference the model cannot tell apart.

## The 5 or more unit category

The Census permit survey sorts new housing into four building sizes: one unit, two units, three and four units, and five or more. It does not separate 5 and 6 unit buildings from large apartment blocks, so we let no apartment data into the 2 to 6 unit results. Instead, the values and costs of 5 and 6 unit buildings are extended from the trend across 2, 3 and 4 units, and marked as estimated.

Two facts keep this from mattering much. Buildings of 5 to 9 units hold only about 4% of the units in buildings of 5 or more completed in the West, 2021-2025 (U.S. Census Bureau). And in every county where any size pays, a duplex leaves the most per unit, so the 5 and 6 unit estimates never change which size a county builds.

The next section lists the data behind these assumptions.

# Data Sources and Cleaning Steps

One script, scripts/get_data.sh, downloads every dataset and logs each file's source and checksum, and docs/DATA_PROVENANCE.md lists each one with its license. None needs a key or a paid service.

| **Source** | **Publisher** | **Years** | **Feeds** |
| --- | --- | --- | --- |
| Building Permits Survey, county and place files | U.S. Census Bureau | 2000-2025 | The baseline; construction value per unit; units by building size |
| American Community Survey 5-year | U.S. Census Bureau | 2020-2024 | Single-family homes, values, rents, property taxes, homes built since 2020 |
| Survey of Construction | U.S. Census Bureau | Recent years | New-home sale prices by division |
| Land prices by county | Federal Housing Finance Agency | Latest | The land under each typical project |
| Home Mortgage Disclosure Act records | FFIEC and CFPB | Recent years | Values lenders relied on for 2-4 unit buildings |
| Rental Housing Finance Survey | U.S. Census Bureau and HUD | Latest | Operating costs of a rental home |
| Primary Mortgage Market Survey | Freddie Mac | Weekly | The loan an ADU's rent can carry |
| Rural-Urban Continuum Codes | U.S. Department of Agriculture | 2023 | Metro size of every county |
| City fee schedules | Phoenix, Tucson (with Pima County sewer), Mesa | Current | Arizona's real fees by category |
| Tax rate tables and assessment roll | Arizona Department of Revenue | Current | Construction sales tax, property tax |
| ADU and building permits | Mesa, Tempe, Seattle, California HCD; Scottsdale for the blind test | Various | Uptake precedents; the blind test |
| Assessor records | Maricopa and Pima County Assessors | Current | Checking new-house values against first sales; land |
| City parking codes | The cities | Current | Spaces required per unit |

## Cleaning steps

- **Download and log.** Each file is fetched from its publisher and logged with its date and checksum.

- **Match codes.** Census missing-value codes are removed, and counties are matched across files by their FIPS code.

- **Check reliability.** Survey estimates are used only where their margin of error rates them reliable. Elsewhere, the state's figure stands in, scaled to the county's home values, and the county is flagged as less certain (notebooks 5, 8).

- **Fill gaps.** A county that declares no construction value, or under half its state's, uses the state's value. A county without an FHFA land price uses its state's median lot, and a county with fewer than 100 loans on small buildings uses the state's lenders' values, scaled (notebooks 11, 15).

- **Remove duplicates.** Repeated ADU permits at one property within 18 months count once. Survey of Construction houses count once, in the year they started.

- **Drop personal data.** Loan applicants' details and owners' names and addresses are dropped as files download, and parcel numbers are replaced with a one-way key. Only counts and medians are kept, and the tests fail if a notebook's output looks like personal data.

**Known data issues.** Fee schedules and tax rates change each fiscal year, the current year's city permits are partial, and the map boundaries are generalized Census files from 2017.

# Methodological Approach

In short, the model projects each county's permits under current law, tests whether a typical project pays, turns each reform into added units, and puts a cash value on them. It then repeats the whole calculation 10,000 times to get a range. This section walks through those steps, following Maricopa County, Arizona's largest, as a worked example.

## The notebooks: where every number comes from

The model rests on 33 Jupyter notebooks in notebooks/. Each answers one question, such as which baseline method forecasts best, how many ADUs Arizona built after its 2024 law, or how strongly building responds to cost, and each shows its data, its working and its findings. Four rules tie the notebooks to the results:

- **A choice enters the model only after a notebook backs it.** The finding sets a value in config/parameters.yaml or a rule in the model's code (src/housing_model/).

- **One model run makes every number.** Notebook 12 runs every scenario for every county and state, and writes the results file that both the dashboard and this document read.

- **Nothing is typed by hand.** Tests fail if a page or document types a result instead of reading it, or if a notebook's saved output is out of date.

- **Every figure can be traced.** Each number on the dashboard cites its notebook, which anyone can read on GitHub or rerun with bash scripts/run_notebooks.sh.

**Figure 1. How the notebooks feed the model: every number traces to one.**

| **Part of the model** | **Notebooks** |
| --- | --- |
| Baseline | 1, 14 |
| Typical projects | 2, 5, 7, 8, 9, 11, 16, 17, 24, 26 |
| Uptake | 3, 4, 6, 13, 28, 30, 32 |
| Supply response and fees | 19, 21, 31, 34 |
| Cash value | 10, 22, 27, 29 |
| Tests | 15, 20, 23, 25, 33 |
| One model run for every county and state, read by the dashboard and documents | 12 |

Appendix C lists every notebook and the question it answers.

## How the model fits together

**Figure 2. How HousingCast turns data into each reform's result.**

- **Baseline:** Census permits by county, 2010-2025, give the housing units permitted under current law, 2026-2030.

- **Typical projects:** land, construction, soft costs, values and rents give the margin per unit for a house, an ADU and a 2-6 unit building.

- **2 to 6 units per lot and ADUs:** newly eligible homes × uptake (central where the project pays, low where not) × ramp.

- **Fee reduction and parking:** baseline × supply response × saving ÷ price.

- **Cash value:** public cost and what the added units pay back, per added unit.

- **10,000 runs:** the middle estimate and the 80% range. Counties are added up to the state, and reforms are compared by the ranking rule.

## Step 1. Baseline

The baseline is the number of housing units each county would permit each year under current law.

- **Every state but Arizona:** next year's permits equal the average of the last three years, held steady for five years.

- **Arizona:** each county's recent growth continues, but fades. A growth rate g is fitted to the county's last five years (capped), and each year ahead adds a smaller step than the last: g, then 0.8 × g, then 0.8² × g, and so on.

We chose these methods by backtesting five of them, standing in each year from 2009 to 2020 and forecasting five years ahead. Across every county in the country, the three-year average missed least; on Arizona's own counties, the fading trend did (notebooks 1, 14). The range comes from how far past forecasts missed, re-run from every year since 2013. We tested three ways to build that range on every state; the one we used held about 72% of actual years inside its yearly 80% range.

**Result.** Maricopa County permits about 140,900 housing units over 2026-2030, and Arizona about 236,450 (the national method would give 282,650).

With the baseline set, the next step asks whether a project on a newly allowed lot pays for itself.

## Step 2. Typical projects and the margin per unit

For each county the model builds three typical projects: a new house, an ADU, and a unit in a 2 to 6 unit building. For each, it adds up the costs per unit and compares them with the unit's value:

- **Soft costs** (design, permits, financing) = s ÷ (1 − s) × (land + construction), so that soft costs are the share *s* of total cost.

- **Total cost** = land + construction + soft costs.

- **Margin per unit** = value − total cost, before fees. A positive margin means the typical project pays for itself.

An ADU's land costs nothing, because the owner already has the lot, and its value is the loan its rent can carry. In a 2 to 6 unit building, however,  the units share the lot, and the model picks the size that leaves the most per unit.

**Maricopa County, per unit:**

|  | **Land** | **Construction** | **Soft costs** | **Total cost** | **Value** | **Margin** |
| --- | --- | --- | --- | --- | --- | --- |
| New house | $73,874 | $311,440 | $42,813 | $428,127 | $544,483 | $116,355 |
| **ADU** | $0 | $93,432 | $40,042 | $133,474 | $147,451 | $13,977 |
| **Duplex** (the best size here) | $36,937 | $138,257 | $75,083 | $250,278 | $281,697 | $31,419 |

In Maricopa both the ADU and the duplex leave a margin, so the county gets the central uptake rates in Step 3. The dashboard's Pro Forma tab shows every line for every county.

## Step 3. Reform 2 and Reform 3: newly allowed housing

Reform 2 (2 to 6 units per lot) and Reform 3 (ADUs) make new kinds of housing legal. The model counts the lots that become eligible and applies an uptake rate:

**Added units = newly eligible single-family homes × uptake rate ÷ 1,000 × the sum of the ramp's yearly shares.**

- **Newly eligible homes:** the single-family homes the reform reaches beyond what HB 2720, HB 2721 and HB 2928 already allow.

- **Uptake rate:** the central rate where Step 2's margin is positive; the low rate, held flat, where it is not.

- **Ramp:** uptake builds up as owners and builders respond: 25%, 50%, 75%, 100% and 100% of the full rate in years one to five.

**Result.** In Maricopa County, about 1,289,750 single-family homes become eligible for 2 to 6 units, giving about 3,850 added units. About 66,300 become eligible for an ADU, giving about 320.

## Step 4. Reform 1 and parking: lower costs

Reform 1 (the fee reduction) and the parking reduction make nothing new legal; they make building cheaper. The model turns the saving into added units with the supply response:

**Added units = baseline housing units × supply response × builder's saving ÷ price, for each building type.**

- **Fee reduction:** the saving is $25,000, less the share that land prices absorb. The price is each building type's price, never below its cost to build.

- **Parking:** the saving is the spaces builders no longer build × the land under each, for buildings of two or more units, in the counties whose parking codes the model has read.

The supply response describes how permits move with builders' margins from one year to the next, so applying it across five years of permits gives a short-run estimate.

**Result.** In Maricopa County, the fee reduction adds about 2,700 units, measured against a blended price of $366,080, and the parking reduction adds about 112.

## Step 5. The cash value

**The public cost of the fee reduction.** Cities lose $25,000 on every unit the baseline expects, less the $25,000 that each added unit still pays. Divided by the added units, that is about $1.20 million per added unit in Arizona (80% range $851,000 to $2.03 million). Over five years, cities forgo about $5.8 billion before counting what the added units pay back.

**What the zoning reforms pay back within five years.** Each added unit pays city fees and property tax from the year after it is permitted, plus Arizona's construction sales tax. That comes to about $20,300 per added unit for Reform 2 (2 to 6 units per lot), and about $8,700 for Reform 3 (ADUs).

**For the developer.** The change in the margin per unit from Step 2.

## Step 6. The middle estimate and the 80% range

Many inputs are uncertain, so the model runs 10,000 times. Each run draws every uncertain input from its range at the same time, one draw per input for the whole state:

- the supply response, from a bell curve that matches its measured 90% interval;

- the inputs we set (the land share of a fee saving, the uptake rates, the ramp, the share of ADUs that are new homes, the value of new housing, soft costs), from a triangle that peaks at the central value;

- the baseline's error, from every state's past forecast misses.

Each reported result is the middle of the 10,000 runs, the middle estimate, and its 80% range runs from the 10th to the 90th percentile. The runs use a fixed seed, so anyone who reruns them gets the same numbers.

Where an input's range is lopsided, the middle estimate differs from the result with every input at its central value. The fee reduction's middle estimate is 18% below that result, and the ADU reform's is 19% below.

## Scenario definitions as model inputs

| **Reform** | **What it changes in the model** | **From** | **To** |
| --- | --- | --- | --- |
| **Reform 1: Development fee reduction** | Fees per new unit | $50,000 | $25,000 |
| **Reform 2: 2 to 6 units per lot** | Single-family lots where 2 to 6 units are allowed | Those HB 2721 covers | Every single-family lot |
| **Reform 3: ADUs** | Single-family lots where an ADU is allowed | Those HB 2720 covers | Every single-family lot |
| **Also modeled: Parking reduction** | Spaces required for buildings of two or more units | Each city's code | None |

## How the results are checked

- **Baseline:** chosen by backtesting five methods on every county's history (notebooks 1, 14).

- **Uptake rates:** tested by leaving each past reform out and predicting it from the rest (notebook 20), and against each place's own trend (notebook 30).

- **The blind test.** Before anyone on the team opened Scottsdale's 2025 permits, we committed a prediction of the ADU and guest-house permits it would add over its 2022-2024 average: a middle estimate of 34.9, with an 80% range of 20.3 to 50.8 (config/preregistration.yaml; notebook 25). Scottsdale added 17.3, below the range, so by its own rule the test fails. We did not change the model to fit it; the result suggests the ADU estimate may run high in cities like Scottsdale.

- **The code:** checked by the test suite, which runs from the dashboard's Audit tab or with bash scripts/test.sh.

# The Model in Full

This section puts every quantity and equation in one place, for one county c and one year t of the five. The state is the sum over its counties.

| **Symbol** | **Meaning** | **Unit** | **Source** |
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

The equations, in order:

- **Baseline.** National: B(c,t) = mean of permits in the last three years. Arizona: B(c,t) = exp(level + g × (1 + 0.8 + … + 0.8^(t-1))) − 1.

- **Soft costs and margin.** S = s ÷ (1 − s) × (L + K). Margin: m = V − (L + K + S).

- **Uptake.** u = central if m ≥ 0, otherwise low (held flat, with no ramp).

- **Reform 2 and Reform 3, added units.** A = E × u ÷ 1,000 × Σ r(t), with r = 0.25, 0.50, 0.75, 1, 1.

- **Reform 1 and parking, added units.** A = Σ B(c,t) × ε × saving ÷ P, with saving = D × (1 − λ) for fees, or spaces dropped × land per space for parking.

- **Reform 1, net public cost.** C = D × Σ B(c,t) − F × A. Per added unit: C ÷ A.

- **Payback per added unit (Reform 2 and Reform 3).** R = (fees paid + property tax + construction sales tax over the five years) ÷ A.

- **State.** Every quantity above summed over the state's counties.

- **Simulation.** For n = 1 to 10,000, draw ε from a normal distribution with its measured 90% interval; λ, u, r(1), V and s from triangles over their ranges; and the baseline's miss from past misses. Recompute steps 1 to 8, and report the 10th, 50th and 90th percentiles.

Where each equation runs and is tested:

| **Equations** | **Code in src/housing_model/** | **Tests** |
| --- | --- | --- |
| 1 | baseline.py (forecast, project) | tests/test_baseline.py |
| 2 | proforma.py (pencil), projects.py | tests/test_proforma.py, tests/test_projects.py |
| 3, 4, 5, 6 | scenarios.py (uptake_rate, ramp, newly_allowed_homes, cost_cut_homes, net_public_cost_of_fee_cut), parking.py, fees.py | tests/test_scenarios.py, tests/test_parking.py, tests/test_fees.py |
| 7 | revenue.py | tests/test_revenue.py |
| 9 | simulation.py | tests/test_simulation.py |

# Limitations and Known Edge Cases

Each limitation below is listed with the results it affects, the way it most likely pushes them, and what we did about it.

| **Limitation** | **Results affected** | **Likely direction** | **What we did** |
| --- | --- | --- | --- |
| **Evidence** |  |  |  |
| Uptake rests on a few precedents | 2 to 6 units per lot; ADUs | Likely too low (applied to past reforms' own years, the rates give 0.31 to 0.58 of what places measured) | Wide ranges; Arizona's own year sets the ADU rate |
| The blind test came in below its range | ADUs | Likely too high in cities like Scottsdale | Reported as it came out; the model was not tuned to fit |
| The cost jump from a duplex to a triplex is measured, not explained | 2 to 6 units per lot | Unclear | Tested removing it where Arizona's law bars the commercial code: duplexes stay the best size (notebook 24) |
| **Data** |  |  |  |
| Rural counties use state figures where data are thin | County results | Unclear | Flagged as less certain |
| 5 and 6 unit buildings are estimated from the 2-4 unit trend | 2 to 6 units per lot | Small | Marked estimated; the duplex is the best size wherever any size pays |
| Some permit records undercount ADUs | ADUs and their precedents | Likely too low | City records, not Census building types, for ADU outcomes |
| HB 2721's coverage is estimated, not mapped | 2 to 6 units per lot | Small | At most a one-mile circle's share of each large city |
| **Method** |  |  |  |
| Revenue does not subtract the cost of services new housing needs | Payback per unit | Too high | Stated; services estimated separately in notebook 27 |
| Counts are gross: some added units would have been built in another form | All reforms | Too high | Stated |
| Every added ADU counted as a new home | ADUs | Too high | The simulation draws lower shares |
| Apartments priced at a floor in the fee reduction | Fee reduction | Too high | Valuing them from rents moves it at most 4% (notebook 16) |
| The land share of a fee saving rests on disputed studies | Fee reduction | Unclear | A range from none to 80% |
| Cutting fees may not add units where fees speed up approvals | Fee reduction | Too high | Stated |
| **Scope** |  |  |  |
| City rules not modeled (fees on ADUs and small buildings, height and setbacks, design review, permitting time) | 2 to 6 units per lot; ADUs | Too high where they bind | Listed on the Simulator's Drivers view |
| Parking covers three counties | Parking reduction | Too low statewide | Shown only where city codes were read |

**Edge cases.**

- In 65% of U.S. counties, the estimated value of a new house is below its cost to build. There, the fee reduction measures its saving against the cost instead, and the county is flagged (notebook 15).

- Counties without city fee data use the challenge's $50,000 benchmark only.

- In national-data states where a law already allows ADUs or middle housing, results are likely too high, because the model does not know that state's laws.

# Sensitivity Notes

This section moves one input at a time from the low end of its range to the high end, with every other input at its central value (notebook 12, section 7). The table shows the added housing units over 2026-2030 in Arizona.

| Reform | Input (low / high) | Low end | Every input central | High end |
| --- | --- | --- | --- | --- |
| Reform 1: Fee reduction | share into land prices (80% / 0%) | 1,400 | 5,700 | 7,100 |
| Reform 1: Fee reduction | supply response (0.32 / 0.54) | 4,250 | 5,700 | 7,150 |
| Reform 1: Fee reduction | land share by fee type (by type / single 20%) | 4,350 | 5,700 | 5,700 |
| Reform 2: 2 to 6 units | uptake rate (low everywhere / high, with the favorable value and soft costs) | 2,200 | 5,250 | 12,300 |
| Reform 2: 2 to 6 units | land (local lot sales / FHFA) | 2,900 | 5,600 | 5,600 |
| Reform 2: 2 to 6 units | value of new housing (today's / with the premium) | 5,000 | 5,250 | 5,800 |
| Reform 2: 2 to 6 units | soft costs (35% / 20%) | 5,250 | 5,250 | 5,800 |
| Reform 2: 2 to 6 units | ramp's first-year share (0.15 / 0.35) | 4,950 | 5,250 | 5,500 |
| Reform 3: ADUs | uptake rate (low / high everywhere) | 830 | 1,100 | 3,650 |
| Reform 3: ADUs | value of new housing (today's / with the premium) | 830 | 1,100 | 1,350 |
| Reform 3: ADUs | ADU cost ratio (1.32 / 0.95) | 830 | 1,100 | 1,150 |
| Reform 3: ADUs | ADU size (875 / 600 sq ft) | 830 | 1,100 | 1,100 |
| Reform 3: ADUs | soft costs (35% / 20%) | 1,100 | 1,100 | 1,150 |
| Reform 3: ADUs | ramp's first-year share (0.15 / 0.35) | 1,050 | 1,100 | 1,100 |

**Reform 2 and Reform 3: the uptake rate matters most.** It moves ADUs from 830 to 3,650 added units, and 2 to 6 units per lot from 2,200 to 12,300. Next come land prices, the value of new small units, soft costs and, for ADUs, their cost and size. These decide whether a county's typical project pays, and so whether it gets the central or the low rate. The ramp matters little.

**Reform 1: the supply response sets the result in direct proportion.** Its range of 0.32 to 0.54 gives 4,250 to 7,150 added units, around 5,700 with every input central. (The middle estimate of the 10,000 runs is lower, 4,650, as Step 6 explains.) The land share moves the result the same way: 1,400 added units if land absorbs 80% of the saving, and 7,100 if it absorbs none.

**What could change the answer.** The ranges of the fee reduction and 2 to 6 units per lot overlap, so which one adds more depends on these inputs; 2 to 6 units per lot adds more in most runs. The cost per added unit never changes sign: the fee reduction forgoes more than $1 million per added unit in 73% of the runs.

**Try it.** The Simulator lets you change the law's settings and each assumption, and redraws the result county by county.

# Intended Users and Appropriate Use Cases

| **User** | **The question they bring** | **Where to look** |
| --- | --- | --- |
| State legislators and staff | Which reform adds the most housing, and what does each cost or return? | Home, the Brief, the Simulator |
| City and county planners | Where in the state would each reform work, and why? | The Simulator's map and county tables |
| Builders, homeowners, advocates | Does the reform change whether a project pays? | Pro Forma |
| Analysts in other states | What would these reforms do here? | The Simulator, any state, from national data |
| Reviewers and researchers | Where does each number come from? | Research, the notebooks, the Audit tab |

**Good uses:**

- comparing reforms with each other;

- seeing what the public gives up or gets back for each added unit;

- finding which assumptions an answer depends on;

- tracing any number back to its source.

**Not for:**

- predicting permits on a particular lot or in a particular year;

- budgeting a city's revenue (the taxes are gross and a floor);

- promising a number of housing units (every result is a range);

- estimating effects on rents or prices;

- treating results for national-data states as finished estimates.

**How to check it.** Three commands, bash scripts/setup.sh, bash scripts/test.sh and bash scripts/run.sh, install, test and serve the tool on a laptop. AI coding assistants, mainly Anthropic's Claude, helped write the code and documents and carry out the dashboard's design. Every change was reviewed and tested, and docs/DISCLOSURES.md records how.

# Questions a Reviewer May Ask

**The challenge asks for state-level results. Why counties?** The state result is the headline, and it is the sum of its counties. Land, costs, values and fees differ widely from county to county, so building up from counties is more accurate, and a state average would hide where a reform works.

**The handbook asks for added permits. Why cash value?** Added units permitted stay the primary result, shown first everywhere. The cash value is worked out from the same count and answers the question a lawmaker asks next: is it worth it?

**Why only three scenarios?** The challenge requires at least three. We modeled three in depth, with Arizona's own laws and data, plus parking where city codes could be read, rather than five thinly.

**Why a $50,000 fee, when Arizona charges far less?** The challenge sets $50,000 so that entries can be compared. We use it, and show Arizona's real fees on infill housing beside it.

**About $1.20 million of fees per added unit looks implausible.** It is arithmetic. The lower fee goes to every new unit, but only about 1 in 51 of those units is one the reduction adds. Divide the whole cost by the few units it adds and the cost per added unit is large. It does not depend on the size of the fee.

**Why no winner between 2 to 6 units per lot and the fee reduction?** Reform 2 adds more at the middle estimate and in most runs. But its low estimate (3,300) is below the fee reduction's middle estimate (4,650), so under our ranking rule they tie. The two still differ sharply in cost.

**Your blind test failed.** We report it as it came out and did not change the model to fit. It tells readers that the ADU estimate may run high in cities like Scottsdale.

**Uptake comes from other places.** Arizona's own first ADU year sets the central ADU rate. Other places set the ranges, and applied to those places' own years the rates give less than each measured, so they are, if anything, low.

**Why such a simple baseline?** We backtested five methods on every county's history, and the simple ones forecast best.

**Your supply response is lower than older studies find.** It is measured from every county's own permits and margins, 2012-2023. Older and simulated estimates run higher, and the Sensitivity Notes show what they would give.

**Why permits, not completions or affordability?** Permits are counted the same way in every state, and they are what the challenge measures. Rents and affordability are out of scope, and we say so.

**Do 5+ unit buildings leak into the 2 to 6 unit result?** No apartment data enter it. The 5 and 6 unit buildings are extended from the 2-4 unit trend, and buildings of 5 to 9 units are only about 4% of the units in 5+ buildings in the West.

**Much of this was built with AI.** It is disclosed in full. Every number is read from one model run, traced to a notebook, checked by tests, and reproducible with three commands.

**Do national-data states count as results?** They are labeled first estimates, made without each state's own laws. Arizona is the worked example.

# Appendix A. Glossary

- **Housing units permitted:** new housing units authorized by building permits, as the Census Bureau counts them.

- **Baseline:** housing units permitted under current law, with no reform.

- **Added units:** housing units a reform adds over the baseline.

- **Pencils:** a project pencils when its value covers its costs.

- **Soft costs:** design, permitting, financing and other costs beyond land and construction.

- **Margin per unit:** what one unit leaves after land, construction and soft costs, before fees. A positive margin means the typical project pays for itself.

- **Uptake rate:** newly allowed units built a year per 1,000 newly eligible single-family homes.

- **Ramp:** how quickly uptake builds up after a reform.

- **Supply response:** the percent change in housing units permitted for a 1% change in what building earns.

- **Middle estimate:** the middle (50th percentile) of the 10,000 runs.

- **80% range:** the 10th to 90th percentile of the 10,000 runs.

- **Ranking rule:** one reform leads another only if its low estimate is above the other's middle estimate.

# Appendix B. Every model input

All inputs, with their units, ranges, labels and full sources, are in config/parameters.yaml and the Arizona state file. The Research tab lists them in Table G1.

# Appendix C. The notebooks

| **Notebook** | **Question it answers** |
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
