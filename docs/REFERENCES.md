# References

The reports, statutes and other documents the project relies on, and where to get each. (Moved from `materials/TO_DOWNLOAD.md` on 2026-11-13, D-068.)

Local copies live under `materials/`, which is git-ignored in full: each teammate downloads their own from the links here. Data files do **not** go in `materials/`: `scripts/get_data.sh` downloads datasets into `data/raw/` (git-ignored; the current copies are in `data copy/raw/`), and they are documented in `docs/DATA_PROVENANCE.md`.

File names use the source ID, e.g. `S1-terner-reaching-adu-potential.pdf`. For a web page, use Cmd+P → Save as PDF.

> **Not committed:** nothing under `materials/` is committed (D-068), including the Arizona statute PDFs, which were tracked until 2026-11-13. The challenge's Official Rules and Handbook are kept, also git-ignored, in `docs/challenge-requirements/source/`. Internal notes that name people (the team meeting notes, webinar summaries and recordings) stay local only.

Status checked 2026-11-08.

## Cited in plan_v2 / plan_v3

| ID | File | Source | Status |
|---|---|---|---|
| S1 | `materials/state-materials/california/S1-terner-reaching-adu-potential.pdf` | Terner: Reaching California's ADU Potential (2020) | Saved |
| S2 | `materials/state-materials/california/S2-pfeiffer-regulating-adus-ca.pdf` | Pfeiffer: Regulating ADUs in California (2019) | Saved |
| S3 | `materials/state-materials/california/S3-terner-sb9-turns-one.pdf` | Terner: SB 9 Turns One (2023) | Saved |
| S4 | `materials/state-materials/california/S4-terner-development-fees.pdf` | Terner: It All Adds Up, development fees (2018) | Saved |
| S5 | `materials/state-materials/california/S5-terner-san-diego-adu-bonus.pdf` | Terner: San Diego ADU Bonus Program (2023) | Saved |
| S6 | `materials/state-materials/other-states/S6-pew-minneapolis-reforms.pdf` | Pew: Minneapolis land use reforms (2024) | Saved |
| — | `materials/state-materials/other-states/portland-middle-housing-progress-report-2018-2024.pdf` | Portland: Middle Housing Progress Report 2018-2024 (Jan 2025) | Saved |
| — | `materials/state-materials/other-states/portland-rip-year-one-report-2023.pdf` | Portland: RIP Year-One Report (June 2023) | Saved |
| — | `materials/state-materials/california/terner-sb9-duplex-lot-split-brief-2021.pdf` | Terner/Mapcraft: SB 9 duplex and lot-split feasibility (2021) | Saved (the companion spreadsheet is not saved) |
| — | `materials/state-materials/california/terner-ca-residential-land-use-survey.pdf` | Terner: California Residential Land Use Survey | Saved |
| — | `materials/state-materials/arizona/HB2720.pdf` | Laws 2024, ch. 196 (HB 2720), https://www.azleg.gov/legtext/56leg/2R/laws/0196.pdf | Saved |
| — | `materials/state-materials/arizona/2720_House_Bill.pdf` | HB 2720, House bill text (azleg.gov; link to add) | Saved |
| — | `materials/state-materials/arizona/HB2720 - Senate Fact Sheet.pdf` | HB 2720 Senate fact sheet (azleg.gov; link to add) | Saved |
| — | `materials/state-materials/arizona/HB2928_Senate_Version.pdf` | HB 2928, Senate version; enacted as Laws 2025, ch. 217, https://www.azleg.gov/legtext/57leg/1R/laws/0217.htm | Saved |
| — | `materials/state-materials/arizona/HB2928_Fact_Sheet.pdf` | HB 2928 fact sheet (azleg.gov; link to add) | Saved |
| — | `materials/state-materials/arizona/ADU_Applicability_Definitions.pdf` | ADU applicability definitions (source and link to add) | Saved |
| — | `materials/state-materials/arizona/ARS_9-500.39_Rental_Limits.pdf` | A.R.S. § 9-500.39, rental limits (azleg.gov; link to add) | Saved |

## Still to get

| Destination | Source | Why | Link |
|---|---|---|---|
| `data/raw/ca_hcd_apr/` | HCD Annual Progress Report tables, 2018-2025 (ADU permits by jurisdiction and year) | The California ADU outcome series; this is data, so it goes in `data/`, not `materials/` | https://www.hcd.ca.gov/apr |
| `materials/state-materials/california/` | Terner/Mapcraft SB 9 feasibility spreadsheet | Parcel feasibility method closest to our equation | https://ternercenter.berkeley.edu/research-and-policy/duplexes-lot-split-sb-9/ |
| `materials/state-materials/arizona/` | Morrison Institute (ASU) brief on ADUs and HB 2720 (March 2026) | Early Arizona outcomes for Step 4 | Search morrisoninstitute.asu.edu |
| `materials/state-materials/arizona/` | HB 2721 (middle housing) bill text and fact sheet | Middle housing scenario baseline; not yet in `materials/state-materials/arizona/` | azleg.gov |
| `materials/state-materials/other-states/` | Oregon HB 2001 (2019) and SB 1051 (2017) bill text; DLCD implementation/compliance list by city | Threshold-based coverage for the multi-state design (see `planning/plan_v3/plan_v3_multistate_addendum.md`) | oregonlegislature.gov; oregon.gov/lcd |
| `materials/state-materials/other-states/` | Utah HB 82 (2021) internal ADU law | Intermountain ADU reform for training | le.utah.gov |
| `materials/state-materials/other-states/` | Washington HB 1337 and HB 1110 (2023) | Forward-test state (compliance mid-2025) | app.leg.wa.gov |

## Strategy method (HBR; paywalled, needs a subscription)

Save into `materials/strategy/` (folder not yet created; none saved). If a link doesn't open, search the title on hbr.org.

| ID | Article | Use in our strategy | Link |
|---|---|---|---|
| M1 | Lafley, Martin, Rivkin & Siggelkow, "Bringing Science to the Art of Strategy" (2012) | "What would have to be true": turns choices into testable conditions; basis for our hypotheses | https://hbr.org/2012/09/bringing-science-to-the-art-of-strategy |
| M2 | Roger Martin, "The Big Lie of Strategic Planning" (2014) | Strategy as a few choices; keep the master plan short, the roadmap flexible | https://hbr.org/2014/01/the-big-lie-of-strategic-planning |
| M3 | McGrath & MacMillan, "Discovery-Driven Planning" (1995) | Assumption lists and milestones that test them; maps to our phase gates | https://hbr.org/1995/07/discovery-driven-planning |
| M4 | Michael Porter, "What Is Strategy?" (1996) | Trade-offs and what not to do; scenario choices | https://hbr.org/1996/11/what-is-strategy |
| M5 | Collis & Rukstad, "Can You Say What Your Strategy Is?" (2008) | A ~35-word strategy statement; plan summary and demo opening | https://hbr.org/2008/04/can-you-say-what-your-strategy-is |
| M6 | Steve Blank, "Why the Lean Start-Up Changes Everything" (2013) | Fast hypothesis tests with real users; product path, legislator testing | https://hbr.org/2013/05/why-the-lean-start-up-changes-everything |
| M7 | Gary Klein, "Performing a Project Premortem" (2007) | Structured risk finding for the Risks section | https://hbr.org/2007/09/performing-a-project-premortem |
| M8 | Christensen, Hall, Dillon & Duncan, "Know Your Customers' 'Jobs to Be Done'" (2016) | What legislators need from the tool (Usability, 20%) | https://hbr.org/2016/09/know-your-customers-jobs-to-be-done |
