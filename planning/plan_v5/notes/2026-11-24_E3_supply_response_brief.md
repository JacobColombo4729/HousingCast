# E3, step 1: which supply response fits a five-year statewide forecast?

Priority queue E3 step 1. Drafted 2026-11-24 by an AI tool (Claude) from the references below; a person checks
it before anything here is cited (D-112). **This brief changes nothing in the model.** Whether the range moves
is E3 step 4, after the expert question (step 3), and only on evidence.

## What the model needs

The fee cut's extra homes are the baseline's permits over five years × the supply response × the saving
(half of $50,000) ÷ a new home's price (D-132). So the parameter is the **percent change in yearly permits
(new construction, a flow) for a 1% change in what a builder earns over cost**, held for five years, for a
cut that applies **statewide at once**. It is `supply_response_to_cost` in `config/parameters.yaml`: central
1.0, range 0.3 to 1.6 (D-119). It sets most of Arizona's fee-cut range: 15,530 homes, 4,659 to 24,847.

Three questions decide which published estimate fits:

1. **Stock or flow?** Most estimates are the change in the housing stock per 1% change in price, over
   decades. Permits are a flow, about 1-2% of the stock a year, so the same percent response in the stock
   implies a much larger percent response in permits.
2. **How long?** Five years, against estimates over 10 to 40 years.
3. **What geography?** A state law shifts every neighbourhood at once, so a metro-level estimate fits better
   than a neighbourhood one, which counts building that moves between neighbourhoods.

## The evidence, sorted by those questions

| Source | What it measures | Value | Fit |
| --- | --- | --- | --- |
| R43 Topel and Rosen (1986/88) | New housing investment (flow) to price, national, quarterly | About 1.0 short run, 3.0 long run | **Best fit in kind**: a flow, short run. National, and old data. Sets the central 1.0 |
| R44 Mayer and Somerville (2000), as reported | Stock and starts to price, national, quarterly | A 10% price rise adds 0.8% to the stock, through a temporary 60% rise in yearly starts spread over four quarters | Flow, short run. The surge is about 0.6 of a year's starts in total; spread over five years that is about 1.2% more permits a year per 1% of price (Claude's arithmetic), close to the central 1.0. But it says the response is front-loaded and fades, while the model holds it for five years. Second-hand; check the paper |
| R31 Saiz (2010), Table VI | Stock to price, metro, 1970-2000 | Phoenix 1.61, Tucson 1.42; U.S. 1.75 population-weighted (2.5 unweighted) | Right geography, wrong quantity and horizon (stock, 30 years). The range's top borrows its number, not its meaning |
| R32 Baum-Snow and Han | Units (stock) to price, census tract, 2000-2010 | 0.2-0.9 on average; 0.2 at the centre, 1.5 at the fringe | Stock, a decade, and the wrong geography for a statewide shock: they note that metro elasticities built from tracts come out lower than Saiz's. The range's bottom (0.3) |
| R54 Rollet (2025) | Floor area added to a construction cost cut, New York City | A 20% cut adds 15% more floor area by 2060, about 0.75 per 1% | A cost on building, like a fee, but 40 years and one dense city where redevelopment is the brake |
| R55 Terner Center, Tucson (2026) | Simulated homes from halving fees, Tucson multifamily | Fees 3.1% of a $320,000 cost; halving them adds about 7% more homes | A cost cut, five-year-like horizon, Arizona. In our units about 4.5% per 1% of cost (7 ÷ 1.55; Claude's arithmetic, to check), several times our 1.0. A model, not observed |
| R52 Kouchekinia (2026) | Building after an inclusionary rule (a cost on building), California | About 28% less building a year | Right kind of shock; converting it needs the rule's cost as a share of price (to read in the paper) |
| R93 Louie, Mondragon and Wieland (2026), FRBSF WP 2025-06 | Do measured supply elasticities predict price and quantity growth across cities? | No: 2000-2020 income growth predicts the same growth in prices and quantities whatever the city's elasticity (Saiz or Baum-Snow and Han) | A caution on all the stock elasticities above; it does not test a cost cut |

## What this suggests

1. **The right kind of estimate is a short-run, metro-or-wider response of new construction (a flow) to the
   builder's margin.** Topel and Rosen's 1.0 is the only one in the table measured that way; it is the right
   choice of central value *in kind*.
2. **The range borrows stock elasticities for its ends** (Baum-Snow and Han's 0.3, Saiz's Arizona 1.6). Those
   describe a different quantity over a different time, so they are placeholders for the ends, not estimates
   of them.
3. **The flow evidence is consistent with the central 1.0, with one result well above it.** Mayer and
   Somerville's starts surge, averaged over five years, is close to 1.0 but front-loaded; Terner's Tucson
   result is several times higher (a simulation); Rollet's 0.75 is over 40 years in New York. Nothing here
   supports a value below 0.3. If anything moves, the top may be too low, which would widen the range.
4. **Louie and others warn that differences in measured elasticity may not show up in quantities at all.** That
   argues for keeping the range wide and saying so, not for a point estimate.

## Recommendation (for step 4, not now)

- Keep central 1.0 and the 0.3-1.6 range until the expert answers (step 3). Do not narrow it.
- Ask the sharper question (expert question 4): is a **flow** response over five years, like Topel and Rosen's,
  the right quantity; should it be front-loaded rather than constant (Mayer and Somerville); and is 1.6 too
  low a top given Terner's result?
- Small follow-ups: put R55 into our units properly in a notebook using our builder room (queue E3 step 1);
  read R52 for the rule's cost share; read Mayer and Somerville's own paper (R44 is second-hand); the local Baum-Snow and Han copy is the December 2019 version,
  while R32 says 2024, so confirm which one the 0.3 comes from.

## Update, 2026-11-24: the Terner runs and the feasibility of our own model

**Terner (W3, recorded in `docs/references/notes/W3.md`; pre-registered as TERNER-FEE).** The public visualization
covers only Tucson in Arizona (with San Diego and Denver); Phoenix and Flagstaff are in the full Simulator, which
is not public. Tucson, apartments only, halving fees (1.55% of cost): +4.4% homes a year under unfavorable
conditions, +6.8% under baseline, +2.5% under favorable; implied responses 2.9, 4.4 and 1.6. Above our range for
apartments under two of three conditions. Our fee cut covers all new homes, mostly single-family, which Terner
does not model.

**Could we build a Terner-style parcel model for Maricopa?** Not with the data we hold:

| Ingredient | What we have | Gap |
|---|---|---|
| Every parcel at risk of being built on (vacant and built) | Only homes that exist today (580,993 residential parcels with a construction year) | No vacant or not-yet-built parcels |
| Each parcel's land value and lot size | None by parcel (the Land Components file has no land values); FHFA by ZIP and tract, by year | Parcel values |
| Zoning by parcel | None | City-by-city maps |
| Which parcels were built, and when | Yes: construction year (about 17,000-21,000 homes a year since 2016) | |

It would also miss most of Maricopa's building: production builders' subdivisions on raw land, not one parcel
at a time. Getting the missing parts means the assessor's full parcel file and many cities' zoning maps:
about two weeks, past the December 10 freeze.

**A feasible version of our own, closer to Topel and Rosen than to Terner:** new homes by ZIP and year in
Maricopa (162,790 homes built since 2012 have a ZIP through their sale record) against each ZIP-year's builder
margin (FHFA's property value less FHFA's land value less building cost, 2012-2024). That measures how yearly
building responds to the margin, recently and in Arizona, in the units the model uses, and covers single-family
homes. Its weakness: costs vary only by year and county, so most of the variation in margin comes from prices,
and the result is a response to price-driven margins, not to a cost cut alone. About two to three days, and it
would be pre-registered before it runs, like TERNER-FEE.

## Sources

R31, R32, R43, R44 (checked by Jacob, 2026-11-22), R52, R54, R55 (`docs/references/references.yaml`); Louie,
Mondragon and Wieland, "Supply Constraints Do Not Explain House Price and Quantity Growth Across U.S. Cities",
Federal Reserve Bank of San Francisco Working Paper 2025-06, February 2026, https://doi.org/10.24148/wp2025-06.
Values for R31, R32 and Louie and others read from the local copies on 2026-11-24.
