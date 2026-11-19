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
| Missing Middle (2-6 homes) | Arizona +1,828 (590 to 8,924); New Mexico +585 (431 to 6,529) | Low | Duplexes do the work: they pay for themselves in 6 of Arizona's 14 counties with data (Maricopa by about $33,000 a home); 3-6 home buildings and New Mexico's fall short; costs the public little |
| Accessory Dwelling Units | Arizona +875 (550 to 3,642); New Mexico +1,274 (949 to 6,287) | Low | The typical ADU pays for itself only in Maricopa (about $14,000 a home), where state law already allows ADUs in the large cities; costs the public little |

# What Drives the Differences

- **The fee cut reaches every project.** A $25,000 saving is about 4.6% of a new Maricopa house's price, applied to all 230,000 homes Arizona would permit anyway, so even a moderate response adds thousands of homes. The same reach is why it is expensive: the public forgoes fees on homes that would have been built without the cut.
- **The zoning reforms reach only newly eligible lots, and only where projects pay for themselves.** Arizona's biggest cities already allow ADUs (HB 2720) and some middle housing (HB 2721), so the scenarios add the rest. Where the typical project leaves no room after land, construction and soft costs, uptake stays at its low, early level.
- **Duplexes do better than ADUs and larger small buildings.** Land is cheap in Phoenix (a typical lot about $74,000), so sharing it among more homes saves little. A duplex home costs about 0.44 of a new house to build and lenders value it at about $252,500 in Maricopa (today's buildings); a home in a 3-4 unit building costs 0.63 of a house but is valued lower ($188,800 for a fourplex), so 3-6 home buildings fall $83,000 to $112,000 a home short after soft costs. Arizona's permits agree: about 1,500 duplex homes a year against 200 to 300 in 3-4 home buildings. New small homes are valued at the midpoint between today's buildings and the new-unit rent premium (D-137).
- **New Mexico** has lower values relative to building costs, so fewer projects pay; its ADU result is larger than Arizona's only because no state law covers any of its homes yet.

# Which Assumptions Matter Most

- **Uptake rates for ADUs and 2-6 homes.** Low to high everywhere moves Arizona's 2-6 homes from 625 to 8,442 and its ADUs from 583 to 3,445 (notebook 12, section 7). These rest on a few precedents. The ranking of the two zoning reforms against each other could flip with them.
- **Soft costs (30%) for homeowners and small builders**, and **the value of new small homes** (today's buildings against the new-unit premium): together they decide which counties' projects pay for themselves and so get the central rate (Arizona's 2-6 homes 1,604 to 2,194 across the value cases).
- **The supply response** sets the fee cut's result in proportion (0.3 to 1.6). Even at its low end the fee cut brings more homes than the zoning reforms' central results in Arizona, so the top of the ranking is robust; its cost per extra home is not.

# What the Tool Cannot Say

- **Rents, prices and who benefits.** The tool counts homes permitted; it does not say whether rents fall or who moves in.
- **Net public cost.** Property taxes are gross revenue at owner-occupied rates, a floor; the cost of services new homes need is not counted; the fee cut's forgone revenue may be replaced by other taxes.
- **Exact numbers.** Results are ranges; the zoning reforms' ranges are wide because uptake rests on few precedents.
- **Places and parcels.** County results are only as good as county data; rural counties use state figures and are less certain. It does not predict permits on a particular lot.
- **Timing within the five years**, and what happens after them, as uptake keeps building.
- **How cities implement state laws.** The scenarios assume full adoption.
