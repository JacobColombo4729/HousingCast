# Questions for experts

The numbers HousingCast is least sure of, written as questions a specialist could answer in a short
conversation. **A running list, ranked from most to least important**: how much the answer would move the
results, and whether the number is unsourced today. Re-rank when a question is answered or a new one is added
(last ranked 2026-11-19). Each question names what the model uses now and the row of
`planning/claims_ledger.md` it would change. An answer becomes a dated source: record who said it, their role
and the date in `config/parameters.yaml`, and update the ledger in the same commit.

**Who could answer.** The challenge's mentors and office hours; a small-scale builder or ADU builder in
Phoenix or Tucson; a lender or appraiser who values small rental buildings; a city planner (Mesa, Tempe,
Phoenix); an economist who works on housing supply. Industry groups that may point to the right person: the
Home Builders Association of Central Arizona and the Arizona Multihousing Association. (Teammates are not
experts for this list.)

## Ranked questions

1. **Uptake: how fast are newly allowed homes built?** *(planner, economist)* The model uses 2.6 a year per
   1,000 single-family homes, at the top of its range (0.8 to 2.7) and mixing a net rise (California) with
   gross totals (Portland, Minneapolis). Is that a reasonable rate for Arizona's cities, for ADUs and for 2 to 6
   home buildings separately? *Why first: it sets how many homes a reform brings, the legislator's headline.*
   *Ledger: uptake of newly allowed homes.*

2. **What a home in a new 2-6 home building costs, and Arizona's 2022 jump.** *(builder)* What does a home in
   a new wood-frame duplex, fourplex or six-plex cost per home against a new production house? Census permits
   put a 3-4 unit home at 0.51 to 0.58 of a house nationally every year, but Arizona at 0.61 to 0.70, with 1.19
   in 2022 (about 300 homes a year). What could explain 2022 (a few expensive projects, build-to-rent
   communities, how permits were classed), and why does Arizona run above every other state's typical figure?
   Do 5 and 6 home buildings cost about the same per home as 3 and 4 home buildings? *Why: it decides whether
   4-6 home buildings pay for themselves (notebook 11). Uses the median year, 0.63 (D-131).* *Ledger:
   small-building ratio.*

3. **What an ADU costs to build.** *(ADU builder)* What does a detached ADU of about 600 and about 900 square
   feet cost to build in Phoenix today, excluding land and city fees? What costs are specific to ADUs (utility
   connections to the main house, site work)? *Why: it decides whether an ADU pays for itself (notebook 11:
   about $87,000 to $146,000 from house costs and the Survey of Construction's small-house ratio, 1.03 to
   1.18).* *Ledger: ADU construction cost; small-house ratio.*

4. **A cut in cost against a rise in price.** *(economist)* Published estimates measure how building responds
   to a rise in price. Is it fair to treat a cut in cost (fees, parking) like an equal rise in price over five
   years? Which range would you use for Phoenix, Tucson and Albuquerque? *Ledger: supply response to cost, 0.3
   to 1.6, Published (not yet checked).*

5. **How much more new small homes are worth.** *(lender, appraiser)* Notebook 11 values 2-6 home buildings
   from what lenders relied on (HMDA, buildings of every age) and brackets new ones between that value and that
   value times the 23% that Maricopa units built since 2020 rent above all units (driven by large new
   complexes). Where does a new duplex, fourplex or ADU fall, in rent and in value? *Ledger: value of 2-6 home
   buildings (D-130); new-unit rent premium.*

6. **Declared values.** *(builder, assessor)* Do the construction values builders declare on Arizona permits
   run below true cost, and by roughly how much? *Ledger: construction cost of a house; small-building ratio.*

7. **How homeowners decide on an ADU.** *(ADU builder, lender)* Do homeowners decide by whether the rent
   repays the cost? How many pay cash, borrow against the home, or build for family rather than rent? What
   share of the cost goes to design and permits? *Ledger: D-128's ADU line; soft costs.*

8. **What return small builders need.** *(builder, lender)* What profit on cost does a small local builder or
   investor need on a duplex or fourplex, and how does it differ from a production home builder's? What share
   of the cost goes to design, permits, financing and overhead? *Ledger: D-128's 2-6 home line; soft costs;
   required margin.*

9. **Real fees.** *(planner)* What do Mesa or Phoenix actually charge in total fees for a new ADU and a new
   duplex? Phoenix's single-family impact fees are $7,467 to $37,866 (R40, to be checked). *Ledger: Phoenix
   impact fees; the $50,000 benchmark is fixed.*

10. **Where parking minimums bind.** *(builder, planner)* In Phoenix and Tucson, on what share of small
    multi-home projects does the parking minimum require more spaces than the builder would provide anyway?
    *Ledger: share of projects where minimums bind, 30%, unsupported, in `config/states/AZ.yaml`.*

11. **What a parking space costs.** *(builder)* What does a surface space cost on a small infill lot, for
    grading, paving, striping and drainage, apart from the land? *Ledger: surface parking paving, To source;
    parking cost saved per home, $25,000, unsupported, in `config/states/AZ.yaml`.*

12. **How fully cities have implemented** HB 2720 (ADUs) and HB 2721 (middle housing), and where ADU and
    middle housing permits are counted. *(planner)*

13. **The cap rate, as a check.** *(lender, broker)* Lenders' values imply about 6.0% for Maricopa's 2-4 home
    buildings (HMDA), close to Arbor's 6.0% for small apartment buildings (R41) and Phoenix's apartment market
    (R39). Is that what buyers and lenders use for a duplex or fourplex in Phoenix today? *Lower now: no longer
    an input for 2-6 homes (D-130).* *Ledger: cap rate implied by lenders' values.*

14. **Operating costs of an ADU.** *(lender, small landlord)* The ADU test uses $4,700 a year (range $3,200 to
    $5,400) for single rental homes, nationally, excluding property taxes (notebook 9). Is that right for an
    ADU its owner rents out in the backyard? *Ledger: operating costs.*

## Checks a team member can do without an expert

- Read R31 (Saiz 2010, Table VI p.1283) and R32 (Baum-Snow and Han 2024) and confirm the supply response
  figures; record `checked_by` (D-112).
- Confirm the page figures cited from team sources: R1 p22 (soft costs), R5 p11 and p13 (parking costs and
  330 sq ft per space), R2 p5 and R9 p5 (Minneapolis and Portland uptake).
- Check the AI-read figures: R40 (Phoenix impact fee tables), R41 and R42 (Arbor cap rates and spreads), R39
  (Northmarq).
- Read a sample of Mesa's ADU permit descriptions and note the stated ADU size, to settle the Arizona ADU
  size (notebook 7, section 5).
