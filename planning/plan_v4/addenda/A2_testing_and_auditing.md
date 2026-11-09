# A2. Testing and auditing, in the pipeline and in the tool

**Addendum to plan v4** (`planning/plan_v4/plan_v4.pdf`) · **Date:** November 9, 2026 · **Status:** draft for team review at CP1 (November 12)

Supports **Part II.2 (testing and audit)** of plan v4. Every build runs the tests and checks and writes one audit report, which the dashboard shows on a "Check our work" screen.

Items marked **verify** come from background knowledge, not from a file in this repository, and are checked against the statute or official source before they enter the model or any document.

---


## 1. The idea

Plan v3 already had the pieces of an audit: logic tests, ingest checks, pre-trend and placebo tests, held-out validation, the HB 2720 test, a figures register and Observed/Estimated/Assumed badges. They are scattered across the plan and live only in the repository, where a legislator will never see them.

This addendum turns them into **one audit pipeline whose output ships inside the tool.** Every build runs the tests and checks and writes a single audit report. The tool reads that report the same way it reads the results file, so what a user sees and what was checked always come from the same build. Testing then stops being something done before we ship and becomes a feature people can look at: **"Check our work."**

Why it is worth it:

| Criterion | Weight | What an in-tool audit adds |
|---|---:|---|
| Transparency and Explainability | 30% | Every number links to its source, its checks and their results |
| Replicability and Scalability | 25% | Checksums, commit hash and one command to reproduce; per-state validation shows the method travels |
| Methodological Soundness | 15% | Validation results and pre-registered tests visible, including any that failed |
| Eligibility gate | pass/fail | "Automated tests cover the core logic" is met by the same pipeline |

It also answers the bias question (A1 §2) in the tool itself: the scorecard shows how well the model predicts each state it never saw, including California, which it is never trained on.

**In the finalist demo.** One scene of the demo script (A5) closes on this screen: "We wrote down what would count as passing on November 12, before any test ran. Here is the result, and here is how well the method predicted Oregon when it had never seen Oregon." Few teams will be able to show evidence like that live, and it is the natural answer to the judges' most likely question ("why should we trust this?").

## 2. Three layers

| Layer | What it checks | When it runs | Where the result goes |
|---|---|---|---|
| **1. Code tests** | Limiting cases from plan v4 Part II.2 (zero exposure gives zero; percentiles ordered; same seed gives same result); unit tests per module; known-answer tests on a small committed sample in `data/sample/` | Every pull request (CI) and every build | CI status; summary in the audit report |
| **2. Data audit** | Checksums against `download_log.tsv`; ingest checks (row counts, state totals, no negatives, imputed-row share, join rate); the vintage of every dataset used | Every build | Audit report → "Data" tab |
| **3. Model audit** | Pre-trends and placebo dates for each event; held-out jurisdiction error against the linear and no-covariate benchmarks (H1); leave one state out (H2); the California test (H5, Second tier); the HB 2720 test (H3); common-support check; Monte Carlo error | Every full build (precompute) | Audit report → "Validation" tab |

One rule holds all three together: **a check that fails is reported, not hidden.** A code or data failure stops the build. A model check that fails, such as a state we predict badly, is a finding: the build continues and the tool shows it.

## 3. What the user sees: a "Check our work" screen

One click from every result, never in the way of the main flow:

| Panel | Shows | Plain-language headline (example) | Tier |
|---|---|---|---|
| **Status** | Tests passed/total, build date, commit hash, results-file checksum | "All 214 checks passed on Dec 10. This is version a1b2c3d." | Core |
| **Where this number comes from** | For the headline and each jurisdiction: the master-equation terms, each input's source, vintage, badge and figures-register entry | "Exposure: 9,800 homes (Census ACS 2020-24, observed)" | Core |
| **Data** | Each dataset: source, download date, checksum verified, coverage, known gaps | "Census permits: 32 files, all checksums match" | Core |
| **Validation scorecard** | Held-out error vs simple benchmarks; leave-one-state-out error by state; the California test; pre-trend tests | "Trained without Oregon, the model predicted Oregon's response within X%" | Core (H1, H2); Second (H3, H5) |
| **Pre-registered tests** | H1-H6 with the threshold, the commit date the threshold was fixed, and the result | "Threshold fixed Nov 12, before any test ran. Result: passed." | Second |
| **Forward predictions** | WA and CO predictions with the commit and date they were recorded; actual permits as they arrive | "Predicted Dec 2, 2026. Outcomes expected 2027." | Second |
| **Reproduce it** | The three commands, the expected results checksum, and a downloadable audit bundle (report + inputs list) | "Run these three commands; you should get checksum e4f5…" | Third |

Design rules, carried over from the tool principles (plan v4 Part II.3):
- Headlines in plain language; numbers and tables behind "show detail".
- No green checkmark without saying what was checked.
- The Status panel always carries one standing sentence: "These checks show the code does what it says and how the method performed in places where we know the outcome. They cannot show that Arizona's future will match." Passing checks are never presented as proof that the forecast is right.
- Failed or untested items are shown in the same place as passed ones, with "what this means" text. For example, if Arizona permit records do not arrive, H3 reads "Not yet testable: Arizona city records not received."

## 4. How it is built

```
scripts/get_data.sh  ->  data/raw (+ download_log.tsv)
scripts/test.sh      ->  layer 1 (pytest); CI runs this on every pull request
scripts/audit.sh     ->  layers 2-3 -> outputs/audit/audit_report.json
build step           ->  results.json + audit_report.json, each carrying the other's checksum
static site          ->  reads both; "Check our work" renders audit_report.json
```

- **One source of truth.** The site does not re-run the model or re-implement it in JavaScript. It only displays what the Python pipeline checked. The one exception is arithmetic the user can see: the build-up table shows that exposure × effect = added permits, recomputed in the page from the displayed values.
- **No stale audits.** The results file and the audit report each record the other's checksum, and the site refuses to show a mismatched pair. An audit always describes the numbers on screen.
- **Determinism.** CI runs the full build twice from a clean checkout and compares results checksums. A mismatch fails the build. This tests "same seed, same result" end to end.
- **Pre-registration in git.** H1-H6 thresholds, and the WA/CO predictions, go into `config/preregistration.yaml` in a dated commit before the tests run. The audit report quotes that commit, so anyone can confirm the order with `git log`.
- **A record of changes.** When a headline number changes between releases, the audit report records the old value, the new one and the decision record that explains why.
- **Small and fast.** Layer 1 runs in under a minute on the sample data, so judges can run `scripts/test.sh` without downloading anything. Layers 2-3 run with the full precompute.

## 5. Repository additions (planned)

| Path | Purpose |
|---|---|
| `scripts/test.sh` | Layer 1; the command-contract Test step |
| `scripts/audit.sh` | Layers 2-3; writes `outputs/audit/audit_report.json` |
| `src/housing_model/audit/` | Data checks, validation runs, report writer |
| `tests/` | Unit, limiting-case and known-answer tests (already in the repository layout) |
| `config/preregistration.yaml` | H1-H6 thresholds and forward predictions, committed before results |
| `data/sample/` | Small committed extract for known-answer tests |
| `.github/workflows/ci.yml` | Test, double-build determinism check, secret scanning |
| `site/` "Check our work" screen | Renders the audit report |

## 6. Tasks

| # | Task | Due | Tier |
|---|---|---|---|
| T1 | `scripts/test.sh`, CI workflow, and the limiting-case tests; fill in the README's command contract (Setup / Run / Test), which is still the template placeholder | Nov 14 | Core |
| T2 | Data audit: checksum verification and ingest checks (A1 task D5) written to the audit report | Nov 15 | Core |
| T3 | `config/preregistration.yaml` with H1-H6 thresholds, committed at CP1 | Nov 12 | Core |
| T4 | Model audit: held-out and leave-one-state-out results written to the report; the California test (H5) added in the Second tier | Nov 22 | Core |
| T5 | Paired checksums between results and audit report; double-build determinism check in CI | Nov 24 | Core |
| T6 | "Check our work" screen: Status, Where this number comes from, Data, Validation scorecard | Nov 26 (CP2) | Core |
| T7 | Pre-registered tests panel; forward predictions (WA, CO); HB 2720 result | Dec 2 | Second |
| T8 | Reproduce-it panel and downloadable audit bundle; change record between releases | — | Third |

Fallback: if T6 is late, the Core tool ships with the Status and Data panels only, and the validation scorecard moves to the Model and Assumptions document. The pipeline (T1-T5) is not cut, because the eligibility gate depends on it.

## 7. Risks and limits

| Risk | Mitigation |
|---|---|
| The audit becomes a second product and delays the Core | The pipeline is Core; the screen beyond four panels is Second/Third. Checkpoint rules apply |
| Legislators read "checks passed" as "the forecast is right" | The Status panel says what the checks cover and what they cannot: tests show the code does what it says, and validation shows how the method did elsewhere, not that the future will match |
| A visible failure looks bad in the demo | Present it as a finding ("treat failed tests as findings", plan v4 Part III.6). A tool that shows its own limits is the transparency criterion |
| Thresholds set after seeing results | Committed in git at CP1; the audit report quotes the commit |
| Too many checks to explain | Every panel gets a two-sentence explanation (plan v4 Part III.1) |
