# HousingCast's core question

**What moves housing production, and why: a cost engine built for any state, with Arizona as the worked
example** (plan v5).

## Our question

Policymakers are struggling to determine their ROI for a given housing reform: whether a change is worth
their time and investment. **What is the real cash value of each housing reform, and which delivers the
most?**

HousingCast answers from two sides, and says how sure it is:

- **ROI for the legislator:** how many more housing units the reform brings over five years against current law,
  and at what net public cost per added unit.
- **ROI for the developer:** how much the reform changes whether a typical project pays for itself, in
  dollars per unit.
- **How sure:** every figure with its range, and the assumptions that drive it.

*Net public cost* counts the fees forgone less the city fees, construction sales tax and property taxes the
added units pay over the five years (D-152). Arizona's construction sales tax and property tax follow Arizona's own
rules (notebook 22); other states net city fees and property tax at the county's effective rate.

Built for any state; answered for Arizona.

## How we judge the answer

These rules apply to Arizona's results and are reported whichever way they come out.

1. **Leader.** A reform is "the leader" only if its low estimate of added units is above every other
   reform's central estimate. Otherwise we report "no clear leader" and give the ranking at central settings.
2. **Robustness.** For each result, we report which single input moves it most, and whether changing that
   input from low to high changes the ranking.
3. **Value for money.** Cost per added unit and the developer's change in dollars per unit are shown next
   to added units. We never rank on units alone.

**Timing.** Arizona's results existed before these rules were written. The blind test of the model is the
ADU check in a city whose data no one had opened: Scottsdale, its prediction, counting rule and pass mark committed
before anyone opened its 2025 permits (`config/preregistration.yaml`, BLIND-SCOTTSDALE). The result is in notebook 25
and on the Audit tab.

## How to use it

Every piece of work should serve this question. Before adding a feature, a number, an analysis or a view,
ask: does it help a legislator or a developer see a reform's real cash value, and how sure we are of it? If
not, it is a candidate for `planning/future_work.md`.

## What the answer can and cannot claim

- **Homes:** additional permits over five years against current law, by county and statewide, with ranges.
- **Cost to the public:** measured where it is direct, such as fee revenue given up in a fee cut. Reforms
  that change what may be built (ADUs, 2 to 6 units per lot, parking minimums) cost the public little
  directly; that is reported as such.
- **Property taxes added back:** added units × their value × the county's effective property tax rate, shown
  as a conservative estimate ("at least", D-129): the rate comes from owner-occupied homes, and new rentals
  likely pay more (Arizona rentals get no homeowner rebate; New Mexico values new units at full value). This
  is gross revenue, not net fiscal impact: the services new housing needs (schools, roads, water) are not
  measured, and local levy limits change how much revenue is actually collected.
- **Developer return:** first, the change a reform makes in dollars per unit, which needs no margin
  assumption; then whether the project pays for itself, judged by who builds it (D-128): new houses against
  what a typical new house leaves today, ADUs by a homeowner's test, 2 to 6 units by a small investor's.
- **Ranking:** only under the rules above. Reforms combined are shown as a rough bracket, not ranked or
  added together. Results are by county, not by city.
- **How sure:** every figure carries a range, and the tool shows which assumptions drive it.

*Recorded in the decision log as D-126 (2026-11-19); amended by D-147 (2026-11-21) to add the ranking and
the judging rules.*
