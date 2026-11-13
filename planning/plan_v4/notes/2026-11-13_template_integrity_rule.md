# Proposed rule: don't edit the original starter template

**Status:** Proposed (P-21). Raise when setting up CI, CodeQL and Dependabot (drift-guard step 3), before restoring any template file.

## Baseline

The organizers' starter template, `theturnout/housing-challenge-starter-template`, pinned at commit `8ba8492` (26 files; a local clone is at `~/dev/housing-challenge-starter-template`). If the organizers update the template, re-pin on purpose and record a decision.

## Where this repository departs from it today (found 2026-11-13, when it was still named HousingCast2)

- **Missing (6):** `.env.example`, `.github/workflows/ci.yml`, `.github/workflows/codeql.yml`, `.github/dependabot.yml`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/copilot-instructions.md`. The first commit never included them.
- **`.gitignore` replaced:** ours lacks the template's secret protections (`.env.*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `credentials.json`, `service-account*.json`, `secrets.*`, `*.secret`) and other defaults. Relevant to GATE-3.
- **`data/README.md` edited:** one template sentence reworded (to mention `DATA_SOURCES.md`), beyond filling in the placeholder.

## The rule

A manifest in `docs/challenge-requirements/` lists every template file, its SHA-256 at the pinned commit, and one policy:

| Policy | Rule | Files |
|---|---|---|
| Locked | Must exist, byte-for-byte unchanged | `LICENSE`, `SECURITY.md`, `SUBMISSION_CHECKLIST.md`, `docs/CHALLENGE_SPEC.md`, `docs/PRESENTATION_GUIDE.md`, `docs/REPO_SETUP_GUIDE.md`, `data/DATA_SOURCES.md`, `examples/**` (5 files), `.env.example`, `.github/workflows/codeql.yml`, `.github/workflows/ci.yml`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/copilot-instructions.md` |
| Add-only | Every original line stays, in order; lines may be added | `.gitignore`, `NOTICE` |
| Fill-in | Must exist; every template heading stays, in order; bracketed placeholder text may be replaced; new sections may be added | `README.md`, `data/README.md`, `docs/DATA_PROVENANCE.md`, `docs/DISCLOSURES.md`, `docs/MODEL_AND_ASSUMPTIONS.md`, `docs/POLICY_SCENARIO_COMPARISON.md` |
| Configure | Must exist; edits only where the template says to make them | `.github/dependabot.yml` (uncomment the block for our language) |

- **Always allowed:** new files and folders anywhere. Different CI steps go in our own workflow file, not in the template's `ci.yml`.
- **Never allowed:** deleting a template file, or changing one beyond its policy, unless the manifest lists it as an exception with a reason and a decision-log entry. Starting exception: deleting the README's instruction comment block (the template says to).
- **Enforcement:** `scripts/check_requirements.py` (or a sibling script) compares each file with the manifest. The manifest stores the fingerprints and, for add-only and fill-in files, the original lines and headings, so the check runs in CI without downloading the template. A failure names the file and what was removed or changed.
- **Companion check:** on or after the feature freeze (2026-12-10), any remaining `[bracketed placeholder]` in a fill-in file fails; before then it is reported only.

## Fixes the rule would require

1. Restore the six missing files from the template.
2. Merge the template's `.gitignore` lines back in alongside ours.
3. Restore the reworded sentence in `data/README.md` and put our note on a new line.

## Open questions for when it is raised

- Confirm which files are locked and which are fill-in.
- Read `.github/copilot-instructions.md` (the organizers' instructions for AI coding assistants) for anything to add to `template_guidance.yaml`.
