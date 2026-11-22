# HousingCast's core question

**What moves housing production, and why: a cost engine built for any state, with Arizona as the worked
example** (plan v5).

## Our question

Policymakers are struggling to determine their ROI for a given housing reform: whether a change is worth
their time and investment. **What is the real cash value of each housing reform, and which delivers the
most?**

HousingCast answers from two sides, and says how sure it is:

- **ROI for the legislator:** how many more homes the reform brings over five years against current law,
  and at what net public cost per added home: what the reform costs the state and its cities (fees forgone)
  minus what the added homes return to them over the same five years (the city fees they pay, construction
  sales tax and property taxes). A negative net cost is a net return. *Until the revenue work is built (queue
  E11), results show the public cost less property taxes only.* (Reworded 2026-11-22, Jacob.)
- **ROI for the developer:** how much the reform changes whether a typical project pays for itself, in
  dollars per home.
- **How sure:** every figure with its range, and the assumptions that drive it.

Built for any state; answered for Arizona.

## How we judge the answer

These rules apply to Arizona's results and are reported whichever way they come out.

1. **Leader.** A reform is "the leader" only if its low estimate of added homes is above every other
   reform's central estimate. Otherwise we report "no clear leader" and give the ranking at central settings.
2. **Robustness.** For each result, we report which single input moves it most, and whether changing that
   input from low to high changes the ranking.
3. **Value for money.** Cost per added home and the developer's change in dollars per home are shown next
   to added homes. We never rank on homes alone.

**Timing.** Arizona's results existed before these rules were written. The blind test of the model is the
ADU check in cities whose data no one has opened (`config/preregistration.yaml`, ADU-CHECK):

- **Which cities:** *to decide.*
- **What pass mark:** *to decide.*
- **By when:** *to decide.*

## How to use it

Every piece of work should serve this question. Before adding a feature, a number, an analysis or a view,
ask: does it help a legislator or a developer see a reform's real cash value, and how sure we are of it? If
not, it is a candidate for `planning/future_work.md`.

## What the answer can and cannot claim

- **Homes:** additional permits over five years against current law, by county and statewide, with ranges.
- **Cost to the public:** measured where it is direct, such as fee revenue given up in a fee cut. Reforms
  that change what may be built (ADUs, 2 to 6 homes per lot, parking minimums) cost the public little
  directly; that is reported as such.
- **Property taxes added back:** new homes × their value × the county's effective property tax rate, shown
  as a conservative estimate ("at least", D-129): the rate comes from owner-occupied homes, and new rentals
  likely pay more (Arizona rentals get no homeowner rebate; New Mexico values new homes at full value). This
  is gross revenue, not net fiscal impact: the services new homes need (schools, roads, water) are not
  measured, and local levy limits change how much revenue is actually collected.
- **Developer return:** first, the change a reform makes in dollars per home, which needs no margin
  assumption; then whether the project pays for itself, judged by who builds it (D-128): new houses against
  what a typical new house leaves today, ADUs by a homeowner's test, 2 to 6 homes by a small investor's.
- **Ranking:** only under the rules above. Reforms combined are shown as a rough bracket, not ranked or
  added together. Results are by county, not by city.
- **How sure:** every figure carries a range, and the tool shows which assumptions drive it.

*Recorded in the decision log as D-126 (2026-11-19); amended by D-147 (2026-11-21) to add the ranking and
the judging rules.*
