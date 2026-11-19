# Questions for experts

The numbers HousingCast is least sure of, written as questions a specialist could answer in a short
conversation. Each one names what the model uses now, why it is uncertain, and the row of
`planning/claims_ledger.md` it would change. An answer becomes a dated source: record who said it, their
role and the date in `config/parameters.yaml`, and update the ledger in the same commit.

**Who could answer.** The challenge's mentors and office hours; a small-scale builder or ADU builder in
Phoenix or Tucson; a lender or appraiser who values small rental buildings; a city planner (Mesa, Tempe,
Phoenix); an economist who works on housing supply. Industry groups that may point to the right person: the
Home Builders Association of Central Arizona and the Arizona Multihousing Association.

**Most important first** (the ones that most move results, or are unsourced and already in config).

## 1. Rents and values (lender, appraiser, small-building owner)

1. **Cap rate.** What capitalization rate do buyers and lenders use today for a small rental (an ADU, a
   duplex, a fourplex) in Phoenix and Tucson? Is it close to the roughly 5% reported for larger Phoenix
   apartment buildings, or higher? *Ledger: cap rate, To source.*
2. **Operating costs.** What share of rent goes to vacancy, property taxes, insurance, maintenance and
   management for a small rental? The Rental Housing Finance Survey gives about $3,240 a home a year for 2 to 4
   unit buildings, nationally, excluding property taxes (notebook 9): does that match Arizona? *Ledger: operating
   costs.*
3. **New against existing rents.** How much more does a newly built 1-bedroom ADU or a 2-bedroom duplex
   home rent for than the typical existing home of that size? (Notebook 11 brackets it: today's median rents
   as the low case, and the 23% that Maricopa units built since 2020 rent above all units as the high case,
   a figure driven by large new complexes. Where does a new ADU or duplex fall?) *Ledger: rent by home size;
   new-unit rent premium.*

## 1b. Uptake (planner, economist)

- **How fast are newly allowed homes built?** The model uses 2.6 a year per 1,000 single-family homes, at the
  top of its range (0.8 to 2.7) and mixing a net rise (California) with gross totals (Portland, Minneapolis).
  Is that a reasonable rate for Arizona's cities, for ADUs and for 2 to 6 home buildings separately? Do
  homeowners decide on an ADU the way a builder decides on a project? *Ledger: uptake of newly allowed homes.*

## 2. Construction costs (builder, ADU builder)

4. **ADU cost.** What does a detached ADU of about 600 and about 900 square feet cost to build in Phoenix
   today, excluding land and city fees? What are the costs specific to ADUs (utility connections to the main
   house, site work)? *Ledger: small-house ratio (1.06 to 1.26 from the Survey of Construction).*
5. **Duplex and fourplex cost.** What does a home in a new wood-frame duplex, fourplex or six-plex cost per
   home and per square foot, against a new production house? Do 5 and 6 home buildings cost about the same
   per home as 3 and 4 home buildings? *Ledger: small-building ratio (Census permits; 5-6 homes estimated
   from 3-4).*
6. **Declared values.** Do the construction values builders declare on Arizona permits run below true cost,
   and by roughly how much? *Ledger: construction cost of a house.*
7. **Soft costs and margin.** For an ADU built by a homeowner, and for a small infill building, what share of
   the total goes to design, permits, financing and overhead? What profit on cost does a small builder need to
   go ahead? *Ledger: soft costs (10% houses, 30% infill); required margin 15%.* D-128 judges each kind of
   project by who builds it, so this splits into:
   - *Homeowners and ADUs.* Do homeowners decide on an ADU by whether the rent repays the cost? How many pay cash,
     borrow against the home, or build for family rather than rent?
   - *Small builders and 2-6 homes.* What return does a small local builder or investor need on a duplex or
     fourplex, and how does it differ from a production home builder's?

## 3. Parking (builder, planner)

8. **Where minimums bind.** In Phoenix and Tucson, on what share of small multi-home projects does the
   parking minimum require more spaces than the builder would provide anyway? *Ledger: share of projects
   where minimums bind, 30%, unsupported, in `config/states/AZ.yaml`.*
9. **What a space costs.** What does a surface space cost on a small infill lot, for grading, paving,
   striping and drainage, apart from the land? *Ledger: surface parking paving, To source; parking cost saved
   per home, $25,000, unsupported, in `config/states/AZ.yaml`.*

## 4. Supply response (economist)

10. **Cost against price.** Published estimates measure how building responds to a rise in price. Is it fair
    to treat a cut in cost (fees, parking) like an equal rise in price over five years? Which range would you
    use for Phoenix, Tucson and Albuquerque? *Ledger: supply response to cost, 0.3 to 1.6, Published (not yet
    checked).*

## 5. Law and implementation (planner)

11. **How fully cities have implemented** HB 2720 (ADUs) and HB 2721 (middle housing), and where ADU and
    middle housing permits are counted, so the baseline and the ADU check use the right records.
12. **Fees.** What does Mesa or Phoenix actually charge in total fees for a new ADU and a new duplex? *Ledger:
    the $50,000 benchmark is fixed; real fees are the Arizona layer.*

## Checks a team member can do without an expert

- Read R31 (Saiz 2010, Table VI p.1283) and R32 (Baum-Snow and Han 2024) and confirm the supply response
  figures; record `checked_by` (D-112).
- Confirm the page figures cited from team sources: R1 p22 (soft costs), R5 p11 and p13 (parking costs and
  330 sq ft per space), R2 p5 and R9 p5 (Minneapolis and Portland uptake).
- Read a sample of Mesa's ADU permit descriptions and note the stated ADU size, to settle the Arizona ADU
  size (notebook 7, section 5).
