# Blind-test counts (kept in config/ because data/ is never committed)

Counts only. The raw permit reports name owners and addresses and are never committed.

`scottsdale_counts.csv`: one row a year (2022, 2023, 2024, 2025; 2026 to date as a labelled check), filled in by
Jack from the Scottsdale Open Data Portal table "Planning and Development Building Permits" (layer 12) by the counting rule in `config/preregistration.yaml`
(BLIND-SCOTTSDALE). `combined` is ADU plus guest-house permits, the measure the test uses; `undecided` is the
number of records the rule could not place (listed apart, not counted; the result is also shown with them
counted). `query_from`, `query_to` and `pulled_on` record the query he ran. 2025 is added only after Jack has
confirmed the committed BLIND-SCOTTSDALE entry in writing. Notebook 25 reads this file for the result.
