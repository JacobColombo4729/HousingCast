# Claims ledger

Every number HousingCast's model uses or plans to use, where it comes from, and how far it can be trusted.
**Rule: a number enters the model only from this list, and only with a status other than "To source" or
"Withdrawn".** A number used in the tool, the write-up or a presentation must appear here first. When a
number changes, change this list in the same commit, with the decision-log entry that decided it.

**Status, from strongest to weakest:**

- **Benchmark:** fixed by the challenge (the Handbook's scenario text); not ours to defend.
- **Data (checked):** computed in an analysis notebook from data `scripts/get_data.sh` downloads; anyone can rerun it.
- **Published (team source):** from a source the team found and saved in `docs/references/`. The page cited has not been separately confirmed by a person for every figure; confirming it is listed in `planning/expert_questions.md`'s checks.
- **Published (not yet checked):** from a source found by an AI and not yet read by a person (D-112). Not citable until checked.
- **Assumed:** a judgement call by the team, with a range; shown as an assumption in the tool and the write-up.
- **To source:** needed, with no defensible value yet. The model does not run what depends on it.
- **Withdrawn:** proposed in conversation and dropped; kept here so it is not reused by mistake.

*Started 2026-11-18. Each row names where the number lives and its evidence.*

## In the model now (`config/parameters.yaml` and `config/states/`)

| Number | Value (range) | Where | Evidence | Status |
|---|---|---|---|---|
| Forecast horizon | 5 years | `parameters.yaml` horizon_years | SCOPE-4 | Benchmark |
| Development fees | $50,000 per unit | `config/states/*.yaml` fee_cut benchmark_fee (one setting; removed from `parameters.yaml`) | SCN-5 | Benchmark |
| Fee cut | 50% | `config/states/*.yaml` fee_cut benchmark_cut | SCN-5 | Benchmark |
| Baseline method | Flat or trend, chosen per state by backtest; trend capped at 15% a year | `parameters.yaml` methods | Notebook 1; D-116 | Data (checked) |
| Baseline ranges | County ranges pooled by building type; state ranges from every state's statewide forecasts | `src/housing_model/baseline.py` | Notebook 1; D-118, D-120 | Data (checked) |
| Construction cost of a house | Declared value per one-unit building, 2021-2025, over FHFA's typical floor area | `src/housing_model/projects.py` | Notebook 5; assumes declared values are hard costs (they likely run low) | Data (checked), with a stated limit |
| Land | FHFA typical lot × county land value per sq ft | `projects.py` | Notebook 5; FHFA calls the series experimental | Data (checked), with a stated limit |
| New-home value (in `src/` now) | ACS median value × new-home premium (1.55 in the dashboard build, 1.54 in notebook 5: Mountain new homes sold 2024-2025, unweighted median $559,000, over the home-weighted ACS median of the configured states) | `projects.py`, `design/build_dashboard_data.py` | Notebook 5: pools states, unweighted, 37% above Maricopa's actual first sales; to be replaced by D-127's anchored value once notebook 5's findings are approved | **Fails the data check** (to replace) |
| New-home value, anchored (D-127, not yet in `src/`) | Division's weighted median new-home sale price (Mountain $525,000, sold 2023-2025) × county ACS value of homes built since 2020 ÷ division average (Mountain $572,200; scale 0.918) | Notebook 5 | Survey of Construction; ACS B25107, B25127; within 6.8% of Maricopa's actual first sales ($510,000, 31,903 homes) | Data (checked); range about -7% to 0 from one county |
| County reliability rule for ACS figures | Coefficient of variation 12% or less for both the value and the count of new owner-occupied homes (Esri's "high reliability") | Notebooks 5, 8 | R38 (Esri; AI-found, not yet checked by a person) | Published (not yet checked) |
| Mostly-mobile-home rule | A county whose new owner-occupied homes are more than half mobile homes uses the fallback | Notebook 5 | ACS B25127; the half is a team judgement | Assumed |
| Maricopa first-sale filter | Sold in the year built or the next, $100,000 or more, fully built | Notebook 5 | Assessor's Residential Master; the cut-offs are team judgements | Assumed |
| Typical new house's size | 2,200 sq ft (Mountain division, weighted median of new homes sold 2023-2025) | Notebook 5 | Survey of Construction | Data (checked); likely overstates rural counties |
| Utilities share of gross rent | Contract rent ÷ gross rent: Arizona about 0.875, New Mexico about 0.835 (weighted by renters) | Notebook 8 | ACS B25058, B25064 | Data (checked); treatment open (O-16) |
| County effective property tax rate | Median real estate taxes paid ÷ median value (Arizona 0.48%, New Mexico 0.70%, U.S. 0.94%) | Notebook 10 | ACS B25103, B25077; owner-occupied homes only. Likely low for new rentals (Arizona rentals get no homeowner rebate or 1% cap; New Mexico new homes start at full value), so shown as a conservative estimate (D-129) | Data (checked); used as a conservative estimate (D-129) |
| Rental vacancy | 6.1% in Maricopa (vacant for rent over renters plus vacant for rent) | Notebook 11 | ACS B25004, B25003 | Data (checked) |
| New-unit rent premium | Units built 2020 or later rent 23% above all units in Maricopa (Arizona 33%, New Mexico 42%, U.S. 35%); brackets a new small unit's rent with today's median as the low case; not by bedrooms, mostly large complexes, includes subsidized housing | Notebook 11 | ACS B25111 | Data (checked); used as the high case |
| Cap rate implied by lenders' values, 2-4 unit buildings | Maricopa 6.0% (1,649 investor loans, 2022-2025; 5.8-6.2% across operating costs), Arizona 5.8%, New Mexico 5.7%; value per unit $216,000 in Maricopa | Notebook 11, section 4b | HMDA (property value relied on by the lender) and ACS rents; depends on the operating cost used | Data (checked); default for decision |
| Mortgage rate for an ADU loan | 6.5%, 30-year fixed, average of the 52 weeks to 12 Nov 2026; a home-equity line usually costs more | Notebook 11 | Freddie Mac PMMS | Data (checked) |
| ADU construction cost | Maricopa declared cost per sq ft of a new house (at 2,200 sq ft) × small-house ratio (1.03 to 1.18) × size (600 to 875 sq ft): about $87,000 to $146,000 | Notebook 11 | Notebooks 5 and 7 | Derived (thin inputs; expert question 3) |
| Room a new house leaves (D-128 line 1) | $115,000 (22.6% of price) before fees; 15% to 21% after Phoenix fees | Notebook 11 | Maricopa first sales, BPS, SOC lot share, R40 | Data (checked) |
| Soft costs, houses | 10% (5-15%) | `parameters.yaml` soft_cost_share_single_family | Chosen so typical houses pencil (methods review); a new Maricopa house leaves 15.2% to 21.1% of its price after Phoenix's 2025 fees (R40) for soft costs and margin together (notebook 5), 9.8% to 15.6% pairing 2025 sales with 2025 costs (notebook 11), against 21.7% needed with a 15% margin. D-128: a sensitivity only, replaced by three "pays for itself" lines | Assumed (sensitivity only, D-128) |
| Soft costs, infill and multi-unit | 30% (20-35%) | `parameters.yaml` soft_cost_share | R1 p22, two case studies | Published (team source) |
| Phoenix single-family impact fees | $7,467 (Balance of City) to $37,866 (Paradise Ridge), 1-inch meter or smaller, effective 23 June 2025, including the water resources fee | `notebooks/05_building_costs.ipynb` (reality check) | R40, Schedules C and F (read by an AI tool; a person should check the table) | Published (not yet checked); used in notebooks 5 and 11 |
| Fees on a new infill house, three Arizona cities | Phoenix about $10,600, Tucson (with Pima County sewer) $16,300, Mesa $12,500; impact fees 70-79% | `notebooks/19_fee_categories.ipynb`; `config/states/AZ.yaml` local_fees | R40, R58-R79 (checked by Jacob, 2026-11-21 and 2026-11-22) | Published (checked) |
| Mesa water and sewer capacity fee | $9,528 for a 3/4-inch meter; only new or upsized meters pay | `config/states/AZ.yaml` local_fees | R79, Table 1 and sec. C, K (copy unsigned; checked by Jacob, 2026-11-22) | Published (checked) |
| ADU fees after Laws 2026, ch. 121 | About $2,000 (Maricopa) to $5,900 (Pima) a typical ADU; fees change no county's verdict (ADUs pay in 1 of 15 Arizona counties before and after fees; 2-6 units in 6 of 15) | `notebooks/12_scenarios.ipynb` section 4a | R76; demand share by floor area an assumption (D-150) | Model (assumption flagged) |
| Share of a fee cut into land, by city fee mix | Phoenix 41%, Mesa 42%, Tucson 23% (D-146 uses 20%); as a robustness check Arizona's fee cut adds about 11,900 units instead of 15,530 (D-151) | `notebooks/19_fee_categories.ipynb`; notebook 12 section 7 | R46 by fee type, D-146 | Data and assumption (robustness only) |
| Builder's required margin | 15% (10-20%) | `parameters.yaml` required_margin | Team assumption; to check against R3 p10-12 and a builder | Assumed |
| Structured parking cost | $52,000 per space ($29,000-99,000) | `parameters.yaml` | R5 p11, p13 | Published (team source) |
| Land under a surface space | 330 sq ft (300-350) | `parameters.yaml` | R5 p13; range is ours | Published (team source); range assumed |
| Surface parking paving | none yet | `parameters.yaml` | none | To source |
| ADU uptake | 1.7 a year per 1,000 newly eligible single-family homes (0.44-2.6) | `parameters.yaml` adu_uptake (replaces new_type_uptake, D-133) | Arizona's first year under HB 2720 (Mesa, Tempe, notebook 3) scaled by the first-year share; California (notebook 6) as the high end | Estimated |
| 2-6 unit uptake | 0.8 a year per 1,000 newly eligible single-family homes (0.2-2.7) | `parameters.yaml` middle_housing_uptake (D-133) | Minneapolis (R2 p5); Portland (R9 p5) as the high end; low = central × first-year share | Estimated |
| Supply response to cost | 0.43 (0.32-0.54) | `parameters.yaml` supply_response_to_cost (D-156) | Notebook 21: every U.S. county, permits against last year's builder margin, 2012-2023 (pre-registered, SUPPLY-CURVE); compared with R31, R43, R95, R96 and W3 (checked by Jacob) | Estimated (measured by HousingCast) |
| First-year share of full uptake | 25% (15-35%) | `parameters.yaml` | Notebook 6: California APR, Seattle permits | Data (checked) |
| ADU permit deduplication window | 540 days (about 18 months): a later ADU permit at the same property within this window is the same project | `src/housing_model/ingest/adu_permits.py` DEDUP_WINDOW_DAYS | Team judgement from Mesa's and Tempe's records (reissued and revised permits) | Assumed (code constant) |
| Baseline range | 10th to 90th percentile of past five-year actual-over-forecast ratios, pooled by building type; a type with fewer than three past forecasts uses every type's pooled ratios | `src/housing_model/baseline.py` (project, ratios_or_pooled) | Notebook 1, D-118, D-120 | Decided method (code) |
| Share of projects where parking minimums bind | 30% (10-50%) | `parameters.yaml` parking_binding_share (moved from `config/states/AZ.yaml`) | None: carried over from mockup v4; expert questions 11 | **To source** (labelled Assumed, unsupported) |
| Parking cost saved per unit | $25,000 ($5,000-29,000) | `parameters.yaml` parking_cost_saved_per_home (moved from `config/states/AZ.yaml`) | None for surface spaces; the high end is R5 p11's structured space; expert question 12 | **To source** (labelled Assumed, unsupported) |

## Decided method, value from notebooks 7 and 8

| Number | Value (range) | Evidence | Status |
|---|---|---|---|
| Small-building ratio (cost per unit, 2-6 units over a house) | Median of the five yearly ratios, 2021-2025 (D-131); state's own if it permitted 500+ such units, otherwise national: US 0.55 (2-unit), 0.53 (3-4 unit); Arizona 0.44, 0.63 (pooled 0.75; range 0.53 to 0.75); New Mexico 0.69, national 0.53. Notebook 7 to show the medians | Notebook 7, section 4 | Data (checked); rule decided (D-131) |
| Small-house ratio (ADU cost per sq ft over a house's) | 1.03 to 1.18 within Census divisions, about 0.95 to 1.32 with sampling (the national 1.06 to 1.26 mixed in regional costs, methods review 2026-11-18); central value **for decision** (O-09) | Notebook 7, sections 1-3 | Data (checked); central value open |
| ADU size | A modelling choice: SCN-1 says ADUs \"of at least 600 square feet are allowed\" (rules must allow that size; it is not the ADU's size). Mesa's detached ADUs about 600 sq ft (recorded areas without a garage or patio) to 875 sq ft (living area stated): **for decision** (O-11) | SCN-1; notebook 7, section 5 | Data (checked); choice open |
| Rent by unit size | ACS median rent by bedrooms; ADU and 2-6 unit bedroom counts **for decision** (O-12): about half of Arizona's stated ADUs are 1-bedroom | Notebook 8 | Data (checked); choices open |
| Rule for missing or unreliable county rents | **For decision** (notebook 8 lists the options) | Notebook 8, section 3 | Open |

## Needed for rent-based values, not yet sourced

| Number | Placeholder used in conversation | Status |
|---|---|---|
| Cap rate for small rental buildings | Assumption dial (D-125). Candidate range 5.0% to 7.0% (Northmarq Phoenix, Q1 2026, R39, apartment complexes); the Rental Housing Finance Survey cannot set it (notebook 9); default **for decision** | Published (not yet checked) |
| Operating costs (excluding property taxes) | Assumption dial (D-125). Rental Housing Finance Survey 2024, national medians: 2-4 unit buildings $3,240 a unit a year ($2,660-3,500), single-home rentals $4,700 ($3,200-5,400); about 20% of rent. Form (dollars per unit or share of rent) **for decision** | Data (checked) |

## In the dashboard mockups only (illustrative; not the model)

The v5 mockup computes scenario results in the page (`design/mockups/v5/js/model.js`) as a preview. Its
sliders carry numbers from mockup v4 that have no source; none may move into the model without a row
above. Labelled "Illustrative" on the page.

| Number | Value | Status |
|---|---|---|
| How fully cities and HOAs let it work | 100% (20-100%) | Assumed (mockup only) |
| Share of ADUs that are new housing units | 85% (50-100%) | Assumed (mockup only) |
| Years to full effect | 3 (1-5) | Assumed (mockup only) |
| Supply elasticity slider | 1.5 (0.5-3); differs from D-119's 0.3-1.6 | Assumed (mockup only) |
| Share of a fee cut absorbed by land prices | 40% (0-80%) | Assumed (mockup only) |
| Monte Carlo spreads (statewide 0.40, county 0.22, ramp 0.35) | | Assumed (mockup only) |

## Withdrawn

| Number | Why |
|---|---|
| Small-house ratio 1.05 | A quick query on one year's file; replaced by notebook 7 |
| Small-house ratio "about 1.15" | An average of two methods presented as a finding; notebook 7 gives 1.06 to 1.26 |
| Selling costs 6% of a sale price | No source; the 15% margin is taken to cover selling costs |
| ICC cost per sq ft ratio 0.90 | A fee guide, not an estimating guide (ICC's words), posted to members only; dropped by the team |
| ADU raises a home's value 7-9% (Brueckner and Thomaz 2023) | Set aside with resale valuation (future work); not checked by a person |
