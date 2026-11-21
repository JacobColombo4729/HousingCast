# The host: The Turnout

The challenge's site, Handbook and Rules are published at `housingchallenge.turnout.rocks`, a site of
**The Turnout, LLC** (https://turnout.rocks/). This page records who they are and what they care about,
from their own pages, so every session and team member has it at hand. Read 2026-11-21; the pages are
W6-W16 in `docs/references/references.yaml`.

**Not requirements.** Nothing here is a challenge requirement. The Official Rules and the Handbook decide
what is required (see the authority order in `CLAUDE.md`); this page only helps us present the work in terms
the host values. The Official Rules (section 1) name The Turnout the challenge's Administrator and Arnold
Ventures its Sponsor; the winners are chosen by judges, who are not named. Whether Turnout staff judge is
unknown.

## Who they are (W6, W12)

- A consultancy for government agencies, ten years old in January 2026, founded by Jared Marcotte; a team
  of six plus consultants. Their stated aim is to "strengthen the administrative systems that support
  mission delivery", and to help clients "quantify and qualify the unknown".
- Services: verifying the security of products, clarifying statutory requirements, modelling processes,
  writing RFPs, integrating large technology projects; also data standards (Nevada voter registration,
  overseas voting, apprenticeship data).
- Their main program is **RABET-V**, a security verification program built with the Center for Internet
  Security, first for election technology and now for any software. Most of their blog is about it, so
  it is their own promotional writing.
- "If The Turnout had a middle name, it would be interoperability." Their tagline values: usability,
  longevity and sustainability.

## What they value, and how HousingCast answers it

| They value | Their source | HousingCast already | To do (priority queue) |
| --- | --- | --- | --- |
| Independent verification, not a vendor's word (self-attestation is "broken") | W15, W14 | Tests, CodeQL, review agents, the Audit tab placeholder | F1 (judges' check); F3 step 2; F5 (expert review) |
| Continuous, risk-based testing on every change; automated tools plus human review | W13, W7 | CI runs the tests on every push (`.github/workflows/ci.yml`) | Task 24 (local hook claim); F3 step 1 |
| Knowing what is in the system: software bills of materials, provenance, dependency health | W16, W11 | SBOM check (`scripts/checks/check_sbom.py`), licence rules | Task 25; F3 step 3 |
| Machine-readable, reusable documentation (OSCAL; interoperability) | W8, W6 | Every assumption in `config/parameters.yaml` with source and range | F3 step 5 |
| Cautious, disclosed AI use: which tools, what policies, whether data trains outside systems, thorough testing | W9, W10 | `docs/DISCLOSURES.md` | F3 step 4 |
| What an agency needs before it adopts a tool (procurement) | W14, W15 | Apache-2.0, README replication | F3 step 2 |
| Standards that keep up instead of freezing | W7 | Yearly data refresh by script | Write-up: how a state keeps it current |

F4 (a review agent and a test) checks the work against this page.

## How it maps to the scoring

The Handbook weights Transparency and Explainability 30%, Replicability and Scalability 25%, Usability 20%,
Methodological Soundness 15%, Policy Insight 10% (`docs/CHALLENGE_SPEC.md`). Verification, provenance and
machine-readable assumptions serve the first two, which are more than half the score.

## The pages

- W6 Home: https://turnout.rocks/
- W7 The quiet cost of a frozen election technology certification standard: https://turnout.rocks/our-blog/the-quiet-cost-of-a-frozen-election-technology-certification-standard/
- W8 A scalable, automated future for assessments: https://turnout.rocks/our-blog/a-scalable-automated-future-for-assessments/
- W9 How AI impacts RABET-V verification: https://turnout.rocks/our-blog/how-ai-impacts-rabet-v-verification/
- W10 Patch now, trust AI later: https://turnout.rocks/our-blog/patch-now-trust-ai-later/
- W11 RABET-V and the election security landscape: https://turnout.rocks/our-blog/rabet-v-and-the-election-security-landscape/
- W12 Celebrating 10 years of The Turnout: https://turnout.rocks/our-blog/celebrating-10-years-of-the-turnout/
- W13 Security testing on repeat: https://turnout.rocks/our-blog/security-testing-on-repeat-stay-sharp-not-stressed/
- W14 Incorporating RABET-V into government procurement policies: https://turnout.rocks/our-blog/incorporating-rabet-v-into-government-procurement-policies/
- W15 Here be dragons (cybersecurity risks in state procurement): https://turnout.rocks/our-blog/here-be-dragons-navigating-cybersecurity-risks-in-state-procurement-with-rabet-v/
- W16 Bills of materials: https://turnout.rocks/our-blog/bills-of-materials-whats-really-in-your-systems/
