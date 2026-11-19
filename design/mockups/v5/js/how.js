"use strict";
/** @file "How we calculated these numbers": the formulas and their sources, the same for every state.

   Shown in the Simulator (a button beside the year buttons, and the side panel's link) and in the Research
   tab. It holds no state's figures, so it reads the same wherever it appears; the values themselves are in
   the Simulator's "Adjust the assumptions" and, filled in for one county, in the Pro Forma tab. Each row
   names the data (dataset, years, table) and the notebook and decision behind it, so a reader can trace
   any number. Why it matters: the first question about any estimate is where it came from. */
const HOW = (function(){
  // Each <br>-separated part of a cell becomes its own short paragraph, with space between them.
  const paras = text => text.split("<br>").map((part, i) => `<div style="margin-top:${i ? 8 : 0}px">${part}</div>`).join("");
  const row = (what, formula, source) => `<tr><td><b>${what}</b></td><td>${paras(formula)}</td><td class="sub" style="margin:0">${paras(source)}</td></tr>`;
  const table = rows => `<div class="tablewrap"><table style="table-layout:fixed;width:100%"><colgroup><col style="width:15%"><col style="width:40%"><col style="width:45%"></colgroup>
    <thead><tr><th>Number</th><th>Formula</th><th>Where the inputs come from</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  const nb = (n, d) => `<br><i>Analysis: notebook ${n}${d ? " · " + d : ""}</i>`;

  /** The full section's HTML: an introduction and three tables. */
  function html(){
    // .hv: a defined term, lightly bold.
    return `<style>.howsec strong{font-weight:600}.howsec td:nth-child(2) strong{font-weight:500}</style><div class="howsec"><p class="dek" style="max-width:none">The same formulas run for every county in every state. Values for each assumption, with its range, are under "Adjust the assumptions" in the Simulator; the Pro Forma tab fills them in for one county. Notebooks are in <code>notebooks/</code>; decisions (D-) in <code>planning/decision_log.md</code>; every dataset is listed in <code>docs/DATA_PROVENANCE.md</code> and downloaded by <code>scripts/get_data.sh</code>.</p>
    <h3>One typical home, in each county</h3>
    ${table([
      row("Land", "Typical lot size × land value per square foot ÷ homes on the lot<br>An ADU: none (the owner already has the lot)",
        "FHFA land price estimates by county, 2024 (lot size and land value per square foot)" + nb("05", "D-119")),
      row("Construction", "A house: the construction cost builders declare on their permits<br>A home in a 2-6 home building: a house's cost × the <strong>small-building ratio</strong><br>An ADU: a new house's cost per square foot × the <strong>small-home cost ratio</strong> × ADU size",
        "Declared costs: Census Building Permits Survey, county files, 2021-2025.<br><strong>Small-building ratio:</strong> declared cost per home in 2-unit (and in 3-4 unit) buildings ÷ that of one-unit homes, each year from the same files; the median year is used. The state's own ratio where it permitted at least 500 such homes, otherwise the nation's.<br><strong>Small-home cost ratio:</strong> how much more a small new home costs per square foot than a typical one, within each Census division (Survey of Construction).<br>A house's square feet: the typical new home sold (Survey of Construction). ADU size: the scenario's minimum, checked against city ADU permits." + nb("07", "D-131, D-137")),
      row("Soft costs", "(Land + construction) × <strong>share</strong> ÷ (1 − share)<br><strong>Share:</strong> the part of a project's total cost that is neither land nor construction: design, permits, financing, insurance and overhead",
        "ADUs and 2-6 home buildings: infill case studies, where construction is about 70% of the total budget (R1 p22).<br>Production houses: what new homes sell for over their declared cost leaves (Survey of Construction against Census permits)." + nb("05", "D-119")),
      row("Value", "A house: the Census division's median new-home sale price × the county's <strong>new-home value</strong> ÷ the division's<br>A home in a 2-6 home building: what lenders valued such buildings at, per home, raised halfway toward what new units rent for<br>An ADU: the loan its rent can carry = (rent × occupancy − operating costs − property taxes), repaid over 30 years at the mortgage rate",
        "Sale prices: Survey of Construction, new homes sold 2023-2025, by Census division.<br><strong>New-home value:</strong> owners' own estimates of what their homes are worth, for homes built since 2020 (American Community Survey 5-year, table B25107); used only to scale the division's sale price to the county. The division's figure averages its counties, weighted by new owner-occupied homes (B25127). Where a county's estimate is unreliable, its median for all homes (B25077) × the state's new-to-all ratio.<br>Lenders' values: Home Mortgage Disclosure Act records, 2022-2025, 2-4 unit buildings; the county's own where it has at least 100 loans, otherwise the state's scaled to the county's home values.<br>Rents: 1-bedroom (B25031), without utilities (B25058 ÷ B25064); new units' rents (B25111); vacancy (B25004, B25003). Operating costs: Rental Housing Finance Survey, 2024. Mortgage rate: Freddie Mac Primary Mortgage Market Survey, 30-year rate, the latest 52 weeks' average. 5 and 6 home buildings continue the trend across 2 to 4 homes (estimated, not measured)." + nb("05, 08, 09, 11", "D-127, D-128, D-130, D-137")),
      row("Room", "Value − land − construction − soft costs<br>The typical project <strong>pays for itself</strong> where room ≥ 0",
        "The rows above" + nb("11", "D-128")),
    ])}
    <h3>Homes permitted over five years</h3>
    ${table([
      row("Baseline (current law)", "Each county's average homes permitted a year over its last three years, held steady for five years<br>The same method in every state",
        "Census Building Permits Survey, county files, 2000-2025.<br>Five methods were tested by forecasting from every year 2009-2020 and comparing with what was permitted; across every county in the country, the 3-year average missed least. Using a state's own best-fit method instead changes only the fee cut, and for the focus state not significantly (inside the range the model already reports). The range around the baseline comes from how far this method's past forecasts missed." + nb("01, 14", "D-116, D-118, D-143")),
      row("Lots the reform newly reaches", "Single-family homes − those where current state law already requires cities to allow the reform",
        "Single-family homes: 1-unit detached and attached (American Community Survey, B25024), by county and city.<br>Already allowed: from the state's current law (<code>config/states/</code>, <code>config/reform_events.yaml</code>). For a law covering cities above a population size, the single-family homes in those cities (ACS places); for a law covering land near downtowns, at most a one-mile circle's share of each covered city's land area (Census Gazetteer). A state not yet researched counts every home, an upper bound." + nb("12", "D-132")),
      row("ADUs, 2-6 homes", "Lots newly reached × <strong>uptake rate</strong> × <strong>ramp</strong>, for each of the five years<br>The central rate where the typical project pays for itself; the low rate where it does not",
        "<strong>Uptake rate</strong> (homes a year per 1,000 lots newly reached), from places that made the same change. ADUs: central, the rise in Mesa's and Tempe's ADU permits in Arizona's first year under its ADU law, scaled up to its full effect by the ramp; low, that first-year rise; high, California's rise after its 2020 law (state Annual Progress Reports). 2-6 homes: central, Minneapolis after its 2020 reform; high, Portland; low, the early level.<br><strong>Ramp:</strong> projects already in design were planned under the old rules, so year one reaches a share of the full rate (between California's and Seattle's first years after their ADU reforms), rising in equal steps to the full rate by year four (past reforms took three or more years)." + nb("03, 04, 06", "D-132, D-133")),
      row("Fee cut", "Baseline homes × <strong>supply response</strong> × builder's saving ÷ a new house's <strong>price</strong><br>Price: for each building type, its value, never below its cost to build (land + construction + soft costs), blended by the county's mix of types. A house: its estimated value; a home in a 2-4 unit building: its lenders' value; a home in a building of 5 or more: its cost to build plus a builder's 15% margin, as no value source exists<br>Builder's saving = the fee cut × (1 − <strong>share absorbed by land prices</strong>)",
        "<strong>Supply response:</strong> the % change in homes built for a 1% change in what building them earns, from published studies: central, the short-run response of new construction (Topel and Rosen); range from neighbourhood estimates (Baum-Snow and Han 2024) to metro estimates (Saiz 2010). They describe the housing stock over decades; applying them to five years of permits is our translation, and the reason for the wide range.<br><strong>Share absorbed by land prices:</strong> 20% (0 to 80%), from studies of fees and undeveloped land prices: about a tenth in Texas cities, a sixth (school fees) to a half (water and sewer fees) in Florida, all of it in one Florida county, none in others. Measured for fees imposed, applied in reverse to a cut (R45-R49)." + nb("06, 12", "D-119, D-132")),
    ])}
    <h3>Cash value</h3>
    ${table([
      row("Public cost of the fee cut", "Fee cut × baseline homes − fee still paid × extra homes", "The rows above: every home permitted anyway gets the cut; the extra homes still pay the rest" + nb("12", "D-132")),
      row("Property taxes a year", "Extra homes × value × the county's effective tax rate<br>Effective rate = median taxes paid ÷ median home value",
        "American Community Survey, owner-occupied homes (B25103, B25077); the state's rate where the county's is unreliable or more than twice the state's. A floor: rentals and new homes likely pay more." + nb("10", "D-135")),
      row("Developer's dollars a home", "ADUs, 2-6 homes: room, before fees<br>Fee cut: the builder's saving", "The rows above" + nb("11, 12")),
    ])}</div>`;
  }
  return {html};
})();
