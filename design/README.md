# Design

Design work for the HousingCast dashboard (decision log D-009, D-010, D-024, D-028). Mockups are throwaway prototypes for deciding how the dashboard looks and behaves; the real dashboard is built in `site/` from a component library, never copied from a mockup.

## Mockups

| File | What it is | Status |
|---|---|---|
| [`mockups/dashboard_v1.html`](mockups/dashboard_v1.html) | First dashboard mockup (task V1), premium data-journalism style (D-024) | Draft for review |

Open the file directly in a browser; it needs no internet connection or build step. Link to a screen with `#national`, `#arizona`, `#levers`, `#score` or `#trace`.

### dashboard_v1: what is real and what is illustrative

**Illustrative** (the model has not been run): every estimate of added homes, every range, the county and city effects, and the funnel numbers. They come from simple placeholder parameters in the page's script and are labeled in a banner on every screen.

**Real:**
- Each state's role on the national map (D-018, D-028).
- Arizona city and town names, counties and populations (2024 Census estimates, from the League of Arizona Cities and Towns file downloaded by `scripts/get_data.sh`).
- Which cities HB 2720 covers at each threshold. With 2024 Census estimates, Maricopa (76,654) is above 75,000, so 17 cities are covered; which population count the law uses is open decision O-01.
- The hypotheses and pass marks on the scoreboard (`config/preregistration.yaml` v1.0).
- The file paths and checksums on the trace screen (`data/raw/download_log.tsv`).

### Screens

1. **National map:** a tile map of all states by role; click a state for its role, and Arizona for its predictions.
2. **Arizona:** headline with range, county and city views, what drives the result, and what it can't tell you.
3. **Threshold and funnel:** the coverage-threshold slider, with covered cities and the funnel from homes reached to net new homes.
4. **Scoreboard:** H1-H7 with pass marks, all "not yet run".
5. **Trace this number:** from the headline back to source files and checksums.

### Known shortcuts

- The county map is a schematic grid; the real map uses Census TIGER boundaries drawn as SVG.
- No ranges are recalculated when the slider moves; the real dashboard reads precomputed results.
- Fonts are system fonts so the file works offline.

## Decisions

Design decisions are recorded in [`planning/plan_v4/notes/decision_log.md`](../planning/plan_v4/notes/decision_log.md).
