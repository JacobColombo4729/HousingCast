# E2. The building-code test: results note (2026-12-03)

A test, not a forecast. Notebook: `notebooks/24_building_code_test.ipynb`. No model or dashboard change.

**What was run.** A.R.S. § 9-462.13(B)(6) (R30, read 2026-12-03 on azleg.gov) bars a municipality of 75,000 or
more from requiring "any structures to comply with a commercial building code". In the four counties with such a
city, a 3-6 unit building is priced at the duplex's cost per unit (0.44 of a house, not 0.63). Land, value and soft
costs unchanged. The other eleven counties are left out. Reading A applies it to 3-4 units (the statute names
duplexes, triplexes, fourplexes, townhouses); reading B to 3-6. Both give the same answer.

**Results, every input central (margin per unit, model → residential code).**

| County | Covered share of single-family homes | Triplex | Fourplex | Sixplex | Best 3-6 pays, of 9 runs |
| --- | --- | --- | --- | --- | --- |
| Maricopa | 86% (12 cities) | −$84,972 → −$265 | −$98,025 → −$13,319 | −$113,867 → −$29,161 | 5 |
| Yuma | 50% (Yuma) | −$42,067 → +$5,517 | −$43,779 → +$3,806 | −$49,144 → −$1,560 | 5 |
| Pima | 46% (Tucson) | −$146,512 → −$54,211 | −$164,283 → −$71,982 | −$178,842 → −$86,541 | 1 |
| Coconino | 36% (Flagstaff) | −$171,273 → −$66,937 | −$169,897 → −$65,561 | −$174,583 → −$70,247 | 0 |

- The duplex stays the best size in all four counties, so the dashboard's 2-6 units result does not change.
- Maricopa's duplex-to-triplex gap shrinks from $116,391 to $31,685 a unit: the cost jump is most of the cliff;
  lower value per unit in bigger buildings is the rest.

**What makes up the drop (added 2026-12-03).** Maricopa's margin per unit falls $116,391 from a duplex to a
triplex: construction with its soft costs 73%, lower value per unit 42%, cheaper land per unit −15%. Across the 15
counties construction is 60-120% of the drop (middle 84%), value 9-48% (middle 29%). The code can act only on the
construction part.

**Limits.** Assumes all of the 43% jump is the code; pre-law permits cannot separate it from larger units or other
costs. Our reading that subsection B covers all middle housing in the municipality, not only the lots subsection A
requires, is a plain reading of the text, not legal advice.

**Jacob decides.** Whether this becomes a headline, and its wording in the paper and on the site.
