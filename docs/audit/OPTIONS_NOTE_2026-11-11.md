# HousingCast: choosing a direction (options A, B and C)

November 11, 2026 · For the decision due Friday, November 13 · Entry due December 16 (about 24 working days)
Facts and sources: `docs/audit/STATUS_AUDIT_2026-11-11.md`, sections 4 and 12. Effort figures are **rough estimates**, not checked with the team.

## Where we start

Built:
- Data downloads: Census permits for 34 states, plus Arizona housing and city data.
- Mesa and Tempe ADU counts, with 27 passing tests.
- Seven pre-registered hypotheses.
- A table of 16 reform events.
- A full dashboard mockup.
- A prototype California causal forest, in an earlier repository.

Not built:
- A forecasting model: every number on the dashboard is illustrative.
- Real effect sizes.
- Any cost model.

| | **A. Stay ADU-led** | **B. Full pivot to 30–100-unit projects** | **C. ADUs learned from reforms + a simple cost layer** |
|---|---|---|---|
| **The idea** | Learn ADU effects from states that reformed (Oregon, Utah, New Hampshire, Washington cities, Arizona's early adopters), then apply them to Arizona. Parking and fees use published elasticities | Model whether mid-size projects pay for themselves (a pro forma), and how fee, parking and zoning changes alter that | A's ADU part, plus a simple cost model for fees, parking and middle housing |
| **Scenarios covered** | ADU, parking, fees (3 of 5) | Fees, parking, missing middle, possibly transit (3–4 of 5); ADUs weaker | ADU, parking, fees, missing middle (4 of 5) |
| **What we can reuse** | Most of what exists: data, event table, pre-registration, dashboard, the forest prototype | Rents, home values and incomes (ACS); the $50,000 fee benchmark; the dashboard | Everything A reuses; the dashboard's fee and parking formulas are already a simple saving-to-permits step |
| **Biggest gaps** | ADU permit data for the training states (not held); multi-state event study; model and leave-one-state-out tests; predictions file | Construction costs, land values, interest rates, local fees and project data: none held; pro forma engine and calibration | A's gaps, possibly trimmed, plus sourced cost inputs and the "parking built anyway" figure the challenge asks for |
| **Effort (estimate)** | 18–25 working days | 20–30 working days, plus data risk | 17–26 working days |
| **Main risk** | Training-state ADU data may be slow or patchy. Two of five scenarios are missing | Free, keyless Arizona cost data may not exist. Overlaps with Terner's existing Tucson simulator | Two methods to build and explain in the time. Scope creep |
| **Fit with scoring** (transparency 30%, replicability 25%, usability 20%, method 15%, insight 10%) | Strong on method and transparency if the tests run; narrower insight | Easy to explain; weaker on learning from real outcomes; replicability depends on cost data | Broadest insight. Transparency holds if the cost layer stays simple and every input is sourced |

## Issues that apply to every option

1. **The Arizona test.** Mesa and Tempe's 2025 ADU counts have already been seen. H3 needs redefining, or must be reported as not blind, whichever option is chosen.
2. **Rules.** The repository must be made public. The AI disclosure and the setup, run and test commands must be written.
3. **Licences.** The earlier causal forest environment pulls in tqdm (MPL-2.0, banned). Check it before reusing that code.
4. **Baseline.** Two versions exist: about 51,600 or about 59,300 homes a year. Pick one and record why.

## What the decision needs

- **Which option** (A, B or C), recorded as a decision-log entry.
- **For A or C:** who gathers ADU permit data for the training states, and by when. That is the first blocker.
- **For B or C:** whether free, keyless Arizona cost inputs exist. Check before committing to the option.
- **How to handle H3**, decided before any Arizona prediction is written down.

An adviser's strategy note reportedly recommends option C. That note is not in the repository, so this page doesn't rely on it.
