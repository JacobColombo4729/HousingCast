# A6. An adaptable tool: any target state, any start year, and AI that explains

**Addendum to plan v4** · November 11, 2026 · Decision log D-035 to D-048 · Mockup: `design/mockups/v4/`

The v2 and v3 mockups hard-coded Arizona and a 2026 start year. The model was designed to work for any state (A1 §4.4) and to keep learning as data arrives (A3 §6); this addendum makes the tool match. It also adds the site's tabs and a limited, local generative AI feature.

---

## 1. State packs: one file per target state (D-035)

Everything state-specific moves out of the dashboard code into a **state pack**, `config/states/<ST>.yaml`, written from the template `config/states/TEMPLATE.yaml` (D-043). The template's ten data categories (six required, four recommended) say why each matters, where to get it, the expected columns and what is already built in. The Data tab's "Add or update a state" wizard walks through the same categories, runs checks on uploaded files and exports a pack file.

| Section | Contents | Arizona example |
|---|---|---|
| Identity | Name, FIPS code, roles by policy (A1 §2.3) | `04`, target for all three reforms |
| Geography | Levels used (county, place, New England town), boundary source | Counties and places |
| Current rules | The laws and local rules in force, each with an event ID from `config/reform_events.yaml` | HB 2720, HB 2928, Queen Creek, Tucson, Phoenix |
| Reforms to simulate | Each a generic reform type (ADU, parking, fees, middle housing) with the state's own settings | ADU extension below 75,000; parking minimums; fee benchmark $50,000 |
| Data | Which sources cover it, and the gaps | BPS 2010-2025, ACS, League, Mesa and Tempe ADU permits |
| Readiness | A checklist the tool evaluates; a state predicts only when every required item passes | All required items pass |

- The dashboard renders whatever pack the user picks. Arizona is one pack, not the page.
- **Reform types are shared; settings are per state.** Effects learned for "ADU legalization" carry to any state through A1's weighting; a pack supplies only what the law would change there (coverage, threshold, fee levels).
- **A state that isn't ready still shows what we have:** its permit history, its role (for example, Nevada as a placebo control, H7) and the checklist of what's missing. It shows no predictions.
- **Second pack:** Nevada, as a stub, to prove the design. Its permits come from data we already hold; its ACS rows and current rules are listed as missing.

## 2. Forecasting from any start year (D-036)

The forecast **start year** is a setting, not a constant: by default the year after the latest Census permit year.

- **The baseline window moves with it:** the five full years before the start year (D-030's rule, applied at any start).
- **The baseline becomes "current law, projected forward" (revises D-030).** A flat five-year average is right only when no enacted law is still ramping up. From a 2026 start, HB 2720 (effective September 2024) is partly in the window and still growing; from 2028 it would be halfway up its ramp. The baseline therefore adds the **remaining ramp-up of laws already in force**, using the same ramp-up model as the scenarios, labeled in the tool. If no law is ramping, it reduces to D-030's flat average.
- **Reforms change status when enacted.** A reform enacted after a forecast moves from a scenario card into the next release's baseline, and its sealed prediction becomes a forward test, scored when outcomes arrive (A2, A3 §6).
- **Past start years are back-tests.** Choosing a start year whose five years are partly observed (2024, 2025) shows the projection beside what actually happened. That makes the moving start year verifiable now, before any future data exists.
- **Releases record their start year.** "Model v1.2 · data through 2026 · forecasts 2027-2031."

## 3. The site's tabs (D-037, D-041)

| Tab | Purpose | Content source |
|---|---|---|
| **Home** | What HousingCast is, how it works in three steps, headline ranges, the core design decisions | Written; results |
| **Research** | Questions, hypotheses and pass marks, method, evidence states, what we found for Arizona, limitations, the publication | `HYPOTHESES.md`, `preregistration.yaml`, `RESEARCH_SUMMARY.md`, data |
| **Explore** | The interactive dashboard (v3) with state packs and the start-year setting | Packs; results |
| **Data** | Add data; add or update a state (the pack wizard); the data log with flags; source digest; releases; documents (reform events, statutes, records requests) | `download_log.tsv`; A3; `config/states/`; `reform_events.yaml` |
| **Audit** | Preset checks the user runs (data, model behavior, pre-registration), the user's own checks, the hypotheses, sealed and forward predictions, model health | Audit report; `preregistration.yaml` |
| **Chat** | Full-width view of the AI chats (also in the ✦ Ask AI sidebar on every tab): local models only, /check and /data actions (§6, D-045, D-048) | Committed public documents; the dashboard's figures |
| **About** | Team, the challenge, license, how to cite and reproduce, the note on AI | Written |

**Content is generated from the repository**, never retyped: the build reads the state packs, pre-registration, reform events and download log, so the site cannot drift from what is committed. The decision log is not a tab (D-041); Home's design-decision cards link to it.

Also planned: a glossary linked from first use of each term; a printable district brief (A5, Third tier); a guided demo mode for the 15-minute finalist demo (A5 §8).

## 4. Checks users run, and checks they add (D-038, D-042)

- **Preset checks run in the tool**, on demand or all at once: data checks (totals add up, no missing values, coordinates, checksums, dated events, pack readiness), model behavior checks (same seed same answer, ordered ranges, no reform no effect, wider coverage never lowers the estimate, the baseline rule, the package bracket, counties add up to the state) and pre-registration checks. Results can be downloaded. H1-H7 wait for the model's outputs.
- **A rule builder** lets users add a check from a metric (for example, a reform's five-year estimate, a county's baseline, a city's permits in a year), a comparison and a value.

- **One test registry.** Pre-registered tests (H1-H7, the data gates) and later tests live in one list with the same fields: claim, test, pass mark, date added, status.
- **Added by hand or suggested by Claude.** Claude's suggestions enter a queue; a person approves or dismisses each, and the decision is logged.
- **The rule that protects the pre-registration:** a test added after results were seen is labeled **exploratory, added [date]**. It is shown beside the pre-registered tests but can never replace, reword or re-threshold them. Changes to pre-registered tests still need a decision-log entry (D-025).
- **Model health:** held-out error by state for each release, and how far the headline moved release to release, with A3's review thresholds marked.

## 5. Adding data, the data log and its flags (D-039, D-043)

The Data tab's **Add data** form takes a CSV for any category in the template. Gates 1 and 2 run in the browser: required columns, numbers that parse, repeated keys, duplicates of and conflicts with held data, selective coverage, geography mix, stale or outlier values. Gate 3 checks provenance and flags conflicts and confounds; influence and gate 4 run at the next model release. The result can be added to the data log.


Every submission appears in a scrollable, filterable **data log** with its date, submitter type, state, dataset, the gate it reached, its outcome (Accepted, Needs review, Context only, Rejected) and its flags. Rejected items stay visible.

| Flag | Fires when | Source rule |
|---|---|---|
| Duplicate or overlap | The same fact is already held, or declared lineage shows it is derived from data we hold | A3 §5.2, §5.4 |
| Conflict | A value disagrees with an official source; the official source wins and the item goes to review | A3 §5.2 |
| Confound | Another reform or shock hit the same places and years, or pre-reform trends fail | A3 §5.8; event table |
| Selective coverage | The submission covers a subset of a state's places | A3 §5.5 |
| Influence | Moves the Arizona median more than 5% (submission) or 10% (submitter, cumulative) | `preregistration.yaml` |
| Geography mix | Mixes geography levels within a state | A3 §5.3 |
| Stale or outlier | An old vintage, or values far outside the place's own history | A3 §3 |

Weights still update only in versioned releases (A3 §6); the log shows which release an accepted item enters.

## 6. Generative AI: on this computer only, never a source of numbers (D-040, D-045, D-048)

Data entered into HousingCast may be confidential, so the AI is built so that a leak is technically impossible from the page, not a matter of trusting a provider (D-048).

### What it does

| Use | Where | What the model sees |
|---|---|---|
| **Ask AI** | Sidebar from the header button, on every tab; the Chat tab shows the same chats | The passages from the public project documents most relevant to the question, and the dashboard's public and illustrative figures |
| **Explain this result** | ✦ Explain beside headlines, counties and failed checks | The figures the page shows for that result (public or illustrative) |
| **/check** in the chat | Drafts one check from a plain-language request; added and run only if you approve, labeled exploratory | The request and the list of metrics |
| **/data** in the chat | Opens an intake card: choose a file on this computer; gates 1-2 run in the page; add to the data log if you choose | **Nothing.** The model is not called |
| Suggest checks | Audit tab | The metrics, current public values and existing check names |

**It never produces, adjusts or chooses an estimate, a weight or a pass mark, and it never sees uploaded files, the data log or state-pack drafts.**

### Models: two kinds, both on this computer

| Kind | Models | Setup |
|---|---|---|
| **In this browser** | WebLLM 0.2.86 (vendored, SHA-256 recorded in `design/mockups/vendor/README.md`) over WebGPU: Qwen3 0.6B, 1.7B, 4B (Apache 2.0), Phi-4 mini (MIT), SmolLM2 1.7B (Apache 2.0) **Download** in AI setup, once (D-049): the local server fetches the model's public files (fixed list, Hugging Face and GitHub only, SHA-256 checked) into git-ignored `ai_models/` with a manifest. The only step that uses the internet; it sends nothing but file requests. `python3 scripts/get_ai_model.py <model>` does the same from a terminal |
| **Ollama on this computer** | Any pulled model at 127.0.0.1:11434. Cloud models (which send prompts to ollama.com) are detected and hidden | Install Ollama; then **Download** in AI setup pulls a suggested model (qwen3:4b, qwen3:1.7b, phi4-mini), or `ollama pull <model>` |

Context: local models have small windows, so they get keyword-retrieved passages (BM25 over the committed documents, about 5,000 characters in the browser and 11,000 on Ollama) and the last few exchanges.

### The lock-down

- **`scripts/serve_dashboard.py`** (standard library): binds to 127.0.0.1 only and answers only requests addressed to 127.0.0.1 or localhost; serves only an allowlist (the mockups, the decision log, model files); answers `/api/health`; opens the dashboard in the browser. Its only outbound connections are model downloads the user starts in AI setup (D-049); the download, cancel and remove requests are accepted only from its own pages (Origin checked, JSON body required). Everything else but GET/HEAD is rejected.
- **Content-Security-Policy** on every response: `connect-src` is the server itself and Ollama on 127.0.0.1/localhost:11434; `script-src` is the server's own files plus WebAssembly (no inline or remote scripts, no `eval`); no frames, forms, plugins or base-URL changes. Tested: fetches to the web, a CDN, AI providers, Hugging Face and the local network, a remote module import and an image beacon were all blocked by the browser.
- **AI is off unless the page is served this way.** Opened from disk, the dashboard works and AI stays off with a message saying how to start it.
- **Nothing persists.** Submissions, pack drafts, added checks and chats live in memory; download buttons export them.
- **Limits stated in the tool:** browser extensions can read any page (use a clean profile for confidential work); the Ollama app checks ollama.com for updates, without prompts.

### Guardrails

1. Grounding: the public project documents' most relevant passages and the page's public figures; general knowledge labeled as such.
2. No estimates: AI explains and suggests; numbers come from the model and the data.
3. Anything AI drafts (checks) is validated against the metrics, shown for approval, and labeled exploratory (D-038).
4. Every answer names the model and says nothing left the computer.

## 7. Tasks

| ID | Task | Tier |
|---|---|---|
| T1 | `config/states/` template, Arizona pack, Nevada stub (done in the mockup, D-043); the Python model reads packs; readiness checks | Core |
| T2 | Start-year setting; current-law baseline with remaining ramp-up; back-test view | Core |
| T3 | Site tabs; content generated from repository files | Core |
| T4 | Runnable checks in the tool; rule builder; exploratory labeling and approval queue (D-042) | Core |
| T5 | Add data and state wizard with in-browser gates 1-2; data log with flags (D-043) | Second |
| T6 | Local-only AI: serve_dashboard.py lock-down, browser and Ollama models, sidebar, Chat, /check and /data, suggested checks (done in the mockup, D-048) | Second |
| T7 | Maintainer extraction tools from local files (statutes, ordinances, permit tables), local models only | Third |
| T8 | Glossary, district brief, demo mode | Third |

## 8. Risks

- **A small local model writes something misleading.** Mitigated by grounding in the project's documents and figures, labels naming the model, and human approval of anything that enters the audit; the tool works fully without any model.
- **A judge's computer can't run a model** (no WebGPU, little memory). Everything except AI works; the demo runs on the team's laptop with a model installed beforehand.
- **Confidential data could leak through the AI.** Prevented by design: local models only, the server's security policy, and the AI never receiving entered data (D-048).
- **The current-law baseline adds a modeled term to what was a plain average.** It is shown separately in the tool and reduces to the average when no law is ramping.
- **State packs invite a state to be added before its data are ready.** The readiness checklist blocks predictions until every required item passes.
