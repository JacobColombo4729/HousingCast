# Policy Scenario Comparison

This is a required deliverable and the basis for the Policy Insight &
Interpretation criterion. Rank the benchmark scenarios you addressed, explain what drives the differences, identify which assumptions matter most, and be honest about what the tool cannot say.

You must model a baseline (housing production under current rules, with no policy changes) and at least three of the five benchmark scenarios:

1. Accessory Dwelling Units (ADUs)
1. Missing Middle / Gentle Density
1. Transit-Oriented Density
1. Parking Requirement Reduction
1. Development Fee Reduction

# Scenarios Addressed

- **Baseline:** current law, 2026-2030. Arizona about {base_az} housing units permitted over five years (about {base_year_az} a year; each county's growth of its last five years, fading, Arizona's own best-fitting method, D-157; the national 3-year average would give {base_national_az}).
- **Accessory Dwelling Units (SCN-1):** detached and semi-detached ADUs of at least 600 sq ft allowed with no added parking, where current law does not already allow them (in Arizona, cities and towns of 75,000 or fewer).
- **Missing Middle / Gentle Density (SCN-2):** 2 to 6 units, up to three stories, on lots now limited to one (in Arizona, everywhere except the lots within a mile of downtown in cities over 75,000, which HB 2721 already covers).
- **Development Fee Reduction (SCN-5):** $50,000 of fees a unit cut by half.
- Not modelled: Parking Requirement Reduction (its two inputs have no source yet) and Transit-Oriented Density. Method: D-132; numbers: `notebooks/12_scenarios.ipynb`.

# Ranking of Results

Every model result in this document is filled in from the model run of {run} by `scripts/build_docs.py` (template: `docs/templates/POLICY_SCENARIO_COMPARISON.md`); edit the template, not this file.

Added units permitted over five years against the baseline, the simulation's middle (10th to 90th percentile of 10,000 runs, each drawing every uncertain input at once; D-161).

| Scenario | Modeled effect vs. baseline | Confidence | Notes |
| -------- | --------------------------- | ---------- | ----- |
| Development Fee Reduction | Arizona +{fee_az} ({fee_lo_az} to {fee_hi_az}), about +{fee_pct_az} | Medium | Adds the most units in {fee_share_az} of simulated runs in Arizona (2-6 units in {mid_share_az}), gives $25,000 to every new unit, about 1 in {fee_one_in_az} of them added in Arizona; city fees forgone, net of what the added units pay back within five years, about {fee_net_az} per added unit in Arizona (80% range {fee_net_lo_az} to {fee_net_hi_az}). At published supply responses for Phoenix (the housing stock over years), {wheaton_net_az} (Wheaton et al. 2014, 1.01) or {saiz_net_az} (Saiz 2010, 1.61), and the fee cut would lead |
| Missing Middle (2-6 units) | Arizona +{mid_az} ({mid_lo_az} to {mid_hi_az}) | Low | Reaches 2.18 million Arizona single-family homes; duplexes do the work (they pay for themselves in {mid_pays_az}; Maricopa by about $31,000 a unit); 3-6 unit buildings fall short; pays the public back about {mid_back_az} an added unit in Arizona ({mid_back_total_az} within five years) |
| Accessory Dwelling Units | Arizona +{adu_az} ({adu_lo_az} to {adu_hi_az}) | Low | The typical ADU pays for itself only in Maricopa (about $14,000 a unit), where state law already allows ADUs in the large cities; pays the public back about {adu_back_az} an added unit in Arizona |

**The ranking of the first two is not robust in Arizona.** Their ranges overlap: the 2-6 scenario's middle ({mid_az}) is above the fee cut's ({fee_az}), each sits well inside the other's range, and the 2-6 scenario adds more in {mid_share_az} of simulated runs, the fee cut in {fee_share_az}. Per dollar of public cost, the zoning reforms rank first. The ranking turns on the supply response: at the published values for Phoenix the fee cut adds {wheaton_added_az} (Wheaton et al. 2014) to {saiz_added_az} (Saiz 2010) units and leads under the pre-stated rule; those values describe the housing stock over years, not yearly permits (notebook 12, section 6a; review M2).

# What Drives the Differences

- **The fee cut reaches every project.** A $25,000 saving is about 4.6% of a new Maricopa house's price, applied to all {base_az} units Arizona would permit anyway, so even a moderate response adds thousands of units. The same reach is why it is expensive: the public forgoes fees on units that would have been built without the cut. For scale, Arizona's own housing programs spend about $216,000 to $334,000 of public money per new unit they help build, mostly federal tax credits for income-restricted units (Rental Development Program, $941 million for 4,084 units, and 9% tax credits, $227 million for 679, ADOH FY2024 annual report; Timber Sky starter homes, $2.16 million for ten, 2025). Those programs fund income-restricted units, a different thing from the market-rate units a fee cut adds, so the comparison is for scale only; the fee cut's about {fee_net_az} net per added unit (80% range {fee_net_lo_az} to {fee_net_hi_az}) falls to {saiz_net_az} to {wheaton_net_az} at published supply responses, inside or near that range. The total the fee cut forgoes (about {fee_forgone_az} over five years) is an upper bound and mostly a transfer: it charges every unit the challenge's $50,000 benchmark, cut by half, while Arizona's cities charge a new house $10,600 to $16,300 and apartments typically pay less per unit. That money moves to builders, landowners and buyers. The figure per added unit does not depend on the fee level, so it is the figure to compare. The saving is measured against each building type's price, never below its cost to build (D-144, D-145): a house its value, a unit in a 2-4 unit building its lenders' value, a unit in a building of 5 or more its cost to build plus a builder's 15% margin. About a third of Arizona's permits are apartments, where $25,000 is a larger share of the price. The apartment price is a floor (the land under them is not measured), so their response is an upper estimate; valuing apartments from rents instead moves Arizona's result by 4% at most (notebook 16).
- **The zoning reforms reach newly eligible lots, at a rate set by whether projects pay for themselves.** Arizona's biggest cities already allow ADUs (HB 2720), so the ADU scenario reaches only 379,000 single-family homes; HB 2721 covers middle housing only near downtowns, so the 2-6 scenario reaches 2.18 million. Where the typical project leaves no margin after land, construction and soft costs, uptake stays at its low, early level.
- **Duplexes do better than ADUs and larger small buildings.** Land is cheap in Phoenix (a typical lot about $74,000), so sharing it among more housing units saves little. A duplex unit costs about 0.44 of a new house to build and lenders value it at about $252,500 in Maricopa (today's buildings); a unit in a 3-4 unit building costs 0.63 of a house but is valued lower ($188,800 for a fourplex), so 3-6 unit buildings fall $85,000 to $114,000 a unit short after soft costs. Arizona's permits agree: about 1,660 duplex housing units a year against 310 in 3-4 unit buildings (2021-2025). New small units are valued at the midpoint between today's buildings and the new-home rent premium (D-137). In Maricopa, going from a duplex to a triplex, construction per unit rises 43% while land per unit falls only about $12,000 and value per unit falls about $49,000, so the margin swings by about $116,000 a unit (notebook 12, section 4b; the dashboard's Results tab shows the breakdown). The commercial building code is the likely cause of the cost jump; notebook 24 tests removing it where Arizona's middle-housing law bars that code: Maricopa's duplex-to-triplex gap shrinks to about $32,000 a unit, but the duplex stays the best size, so the 2-6 result does not change.

# Which Assumptions Matter Most

- **Uptake rates for ADUs and 2-6 units.** One at a time, with every other input central, low to high moves Arizona's 2-6 units from {uptake_mid_lo_az} to {uptake_mid_hi_az} and its ADUs from {uptake_adu_lo_az} to {uptake_adu_hi_az} (notebook 12, section 7). The 2-6 high is Portland's middle housing alone, applied where projects pay at the favorable value and soft costs (D-158). With the supply response, they decide the ranking of the fee cut against 2-6 units. These rest on a few precedents. The ranking of the two zoning reforms against each other could flip with them.
- **Soft costs (30%) for homeowners and small builders**, **the value of new small units** (today's buildings against the new-home premium) and, for ADUs, **the ADU's cost and size**: together they decide which counties' projects pay for themselves and so get the central rate (Arizona's 2-6 units {value_mid_lo_az} to {value_mid_hi_az} across the value cases).
- **The supply response** sets the fee cut's result in proportion: measured at 0.43 (0.32 to 0.54) from every U.S. county (notebook 21, D-156), {response_fee_lo_az} to {response_fee_hi_az} added units in Arizona, one at a time with every other input central. Published values for Phoenix, which describe the housing stock over years, run higher, 1.01 (Wheaton et al. 2014) and 1.61 (Saiz 2010), and would make the fee cut lead (notebook 12, section 6a).
- **The share of the fee cut absorbed by land prices** scales it the same way. Central 20%, from studies of fees and land prices: about a tenth in 43 Texas cities, a sixth (school fees) to a half (water and sewer fees) in Florida, all of it in one Florida county, none in others (R45-R49; D-146). One at a time, with every other input central: with none, Arizona's fee cut would add about {land_fee_hi_az} units; with 80%, about {land_fee_lo_az}.

# What the Tool Cannot Say

- **Rents, prices and who benefits.** The tool counts housing units permitted; it does not say whether rents fall or who moves in.
- **What the public gives up or gets back.** The fees forgone are netted against what the added units pay within five years: city fees, property tax and, in Arizona, construction sales tax, by Arizona's own rules (notebook 22). Elsewhere property tax is at owner-occupied effective rates, a floor, and there is no construction tax. The cost of services new housing needs is not counted, and the fee cut's forgone revenue may be replaced by other taxes.
- **How far the estimates are tested.** Leaving one precedent out (notebook 20), the model's rates give 0.31 to 0.58 of what each place measured, so the ADU and 2-6 estimates are probably low. Counting every added ADU as a new housing unit is an upper-bound assumption. The blind test, Scottsdale's 2025 ADU and guest-house permits predicted before anyone opened them (middle 34.9 added, 80% range 20.3 to 50.8; notebook 25), is still to be counted.
- **Exact numbers.** Results are ranges; the zoning reforms' ranges are wide because uptake rests on few precedents.
- **Places and parcels.** County results are only as good as county data; rural counties use state figures and are less certain. It does not predict permits on a particular lot.
- **Timing within the five years**, and what happens after them, as uptake keeps building.
- **How cities implement state laws.** The scenarios assume full adoption.
- **Whether cutting fees always adds units.** In Florida suburbs, impact fees for schools, roads and parks were found to raise housing construction, apparently by easing approvals (R47). Where fees fund what approval depends on, a cut may add fewer housing units than the model says, or none.
- **Rural home values run low.** Where a county's estimated new-house value is below its cost to build, the fee cut uses the cost; "Does it pencil?" may look too pessimistic there (notebook 15).
