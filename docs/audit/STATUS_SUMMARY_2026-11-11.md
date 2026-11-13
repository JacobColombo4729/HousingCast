# HousingCast: what we have and what we don't (November 11, 2026)

One-page summary of `docs/audit/STATUS_AUDIT_2026-11-11.md`. Everything so far is **exploratory work and design mockups**. The forecasting model has not been built yet.

## What we have

**Data**, all downloaded by script, free and needing no account:
- Census building permits, 2010–2025, for 34 states.
- Census housing data (ACS): rents, home values, incomes and housing types.
- Arizona city and town data from the League of Arizona Cities and Towns.
- Mesa and Tempe permits that mention ADUs, with personal details removed at download.

**Code:**
- An Arizona ADU permit cleaner, with **27 of 27 tests passing**.
- A local dashboard server and double-click launchers.

**Research design:**
- **Seven hypotheses**, with pass marks committed November 11.
- A table of **16 reform events** in the evidence states.
- A state-pack template so the tool can extend to other states.
- A decision log of 50 entries.

**Dashboard mockup:** seven tabs (Home, Research, Explore, Data, Audit, Chat, About).
- **Real figures:** maps, Census permits, Mesa and Tempe ADU counts.
- **Illustrative figures:** every forecast, including "+3,050" for ADUs and "+2,500" for parking.
- **Built in:** runnable checks and an AI chat that runs only on the user's computer.

**In an earlier repository:**
- A **prototype California causal forest**: 355 cities, R² 0.19 against 0.10 for a linear model, built with econml (MIT, not R's grf). Its input file is no longer on this computer.
- An **October statewide baseline** of about 51,600 homes a year.

## What we don't have yet

- **A forecasting model.** No real effect sizes; all ranges come from made-up spreads.
- **ADU permit data for the training states** (Oregon, Utah, New Hampshire, Washington cities).
- **The multi-state event study**, causal forest or regression in this repository, and **leave-one-state-out testing**.
- **Target-adaptive weighting**, the **similarity check** and the **placebo tests** (Nevada, Idaho).
- **An Arizona predictions file.** No hypothesis has been tested.
- **Any cost (pro forma) model**, and no construction cost, land value or interest rate data.
- **Two of the five scenarios:** missing middle and transit. Also no "parking built anyway" figure.
- **City-level results.** Effects are by county only, so there are no Tucson figures comparable to Terner's.
- **Records from Phoenix, Tucson and Queen Creek.** Requests were sent November 9–11; replies are pending.
- **Submission basics:** a public repository, an AI-use disclosure, setup, run and test commands in the README, and GitHub security scanning.

## Watch-outs

1. **The Arizona test isn't blind for Mesa and Tempe.** Their 2025 counts were seen before any predictions, and the dashboard already says they "roughly doubled".
2. **Some Mesa, Tempe and League data have unconfirmed terms of use.**
3. **One banned-licence package.** tqdm (MPL-2.0) sits in the earlier causal forest environment.
4. **Unexplained figures.** "0.49" and "six hypotheses" don't match anything in the repositories.
5. **Work before October 14.** Eleven commits predate it, in the earlier repositories.
