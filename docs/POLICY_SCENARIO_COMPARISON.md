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

- **Baseline:** current law, 2026-2030. Arizona about 230,000 homes permitted over five years (about 46,000 a year); New Mexico about 39,700 (7,900 a year).
- **Accessory Dwelling Units (SCN-1):** detached and semi-detached ADUs of at least 600 sq ft allowed with no added parking, where current law does not already allow them (in Arizona, cities and towns of 75,000 or fewer).
- **Missing Middle / Gentle Density (SCN-2):** 2 to 6 homes, up to three stories, on lots now limited to one (in Arizona, outside cities over 75,000).
- **Development Fee Reduction (SCN-5):** $50,000 of fees a home cut by half.
- Not modelled: Parking Requirement Reduction (its two inputs have no source yet) and Transit-Oriented Density. Method: D-132; numbers: `notebooks/12_scenarios.ipynb`.

# Ranking of Results

Extra homes permitted over five years against the baseline, central (low to high).

| Scenario | Modeled effect vs. baseline | Confidence | Notes |
| -------- | --------------------------- | ---------- | ----- |
| Development Fee Reduction | Arizona +12,685 (3,805 to 20,295), about +5.5%; New Mexico +2,646 (794 to 4,234) | Medium | Most homes, but forgoes about $480,000 (Arizona) and $400,000 (New Mexico) of fees per extra home, because every home gets the cut |
| Missing Middle (2-6 homes) | Arizona +1,924 (590 to 8,924); New Mexico +585 (431 to 6,529) | Low | Duplexes pay for themselves in 9 of Arizona's 15 counties (Maricopa by about $4,000 a home); 3-6 home buildings and New Mexico's fall short; costs the public little |
| Accessory Dwelling Units | Arizona +583 (550 to 3,642); New Mexico +1,302 (949 to 6,287) | Low | The typical ADU does not pay for itself by renting in any Arizona county at central settings; Arizona's large cities already allow ADUs; costs the public little |

# What Drives the Differences

- **The fee cut reaches every project.** A $25,000 saving is about 4.6% of a new Maricopa house's price, applied to all 230,000 homes Arizona would permit anyway, so even a moderate response adds thousands of homes. The same reach is why it is expensive: the public forgoes fees on homes that would have been built without the cut.
- **The zoning reforms reach only newly eligible lots, and only where projects pay for themselves.** Arizona's biggest cities already allow ADUs (HB 2720) and some middle housing (HB 2721), so the scenarios add the rest. Where the typical project leaves no room after land, construction and soft costs, uptake stays at its low, early level.
- **Duplexes do better than ADUs and larger small buildings.** A duplex home costs about 0.44 of a new house to build in Arizona and lenders value it at about $252,500 in Maricopa. A home in a 3-4 unit building costs 0.63 of a house but is valued lower ($188,800 for a fourplex). An ADU's rent ($1,300 a month in Maricopa) carries a smaller loan than it costs to build.
- **New Mexico** has lower values relative to building costs, so fewer projects pay; its ADU result is larger than Arizona's only because no state law covers any of its homes yet.

# Which Assumptions Matter Most

- **Uptake rates for ADUs and 2-6 homes.** Moving from central to high multiplies Arizona's ADU result by six and its 2-6 result by more than four. These rest on a few precedents. The ranking of the two zoning reforms against each other could flip with them.
- **Soft costs (30%) for homeowners and small builders.** At 20% the typical Maricopa duplex leaves about $35,000 a home; at 35% it falls about $15,000 short. They decide which counties get the central rate.
- **Whether new small homes rent and sell above today's medians.** Units built since 2020 rent 23% more in Maricopa; with that premium, ADUs and 3-6 home buildings move from short to paying.
- **The supply response** sets the fee cut's result in proportion (0.3 to 1.6). Even at its low end the fee cut brings more homes than the zoning reforms' central results in Arizona, so the top of the ranking is robust; its cost per extra home is not.

# What the Tool Cannot Say

- **Rents, prices and who benefits.** The tool counts homes permitted; it does not say whether rents fall or who moves in.
- **Net public cost.** Property taxes are gross revenue at owner-occupied rates, a floor; the cost of services new homes need is not counted; the fee cut's forgone revenue may be replaced by other taxes.
- **Exact numbers.** Results are ranges; the zoning reforms' ranges are wide because uptake rests on few precedents.
- **Places and parcels.** County results are only as good as county data; rural counties use state figures and are less certain. It does not predict permits on a particular lot.
- **Timing within the five years**, and what happens after them, as uptake keeps building.
- **How cities implement state laws.** The scenarios assume full adoption.
