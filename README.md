# HousingCast

HousingCast estimates the real cash value of housing reforms. For each reform, it shows how many more housing units would be permitted from 2026 to 2030 compared with current law, and what the public gives up or gets back for each added unit. Arizona is modeled in full, county by county, with its own laws, city fees and local data. Every other state and DC runs on the same code from national data. HousingCast is an entry in the Housing Data and Technology Innovation Challenge.

**Reviewing this entry?** Run the three commands below, then read At a Glance in the [Model & Assumptions Overview](docs/MODEL_AND_ASSUMPTIONS.md). The sections that follow show where each deliverable is, how to trace any number to its source, and what it takes to adapt the model to another state.

## What this tool does

- **The question:** what is the real cash value of each housing reform, and which delivers the most? It answers for the legislator (added housing units, and the public cost or payback per added unit) and for the developer (whether a typical project pays for itself).
- **Scenarios:** three of the challenge's five benchmark scenarios, each applied on its own as a statewide law: the development fee reduction (50% of a $50,000 benchmark), 2 to 6 units per lot, and accessory dwelling units (ADUs). Removing parking minimums is also modeled, as a smaller result, in the counties whose city parking codes the model has read. Transit-oriented density is not modeled.
- **Baseline:** each county's housing units permitted under current law, projected from its own history, with a range based on how far past forecasts missed.
- **How:** for each county, the model compares what a typical new house, ADU and 2 to 6 unit building costs to build with what it is worth. Uptake rates from past reforms, and a supply response measured from every U.S. county's permits and builders' margins, turn that into added units. The model runs 10,000 times to give each result a range.
- **Screens:** Home (the answer), Brief (a short version of the paper), Research (the full working paper), Simulator (county map and a dial for every assumption), Pro Forma (a county's typical project, line by line), Audit (every test, run from the page), Evidence (the precedents behind the uptake rates) and About.

## Command contract

Fill in the exact commands a stranger would run. These three commands are what reviewers use to reproduce your tool, so they must work from a clean checkout. Use whatever tooling you like (Make, npm scripts, a justfile, shell scripts, or plain commands) — only the documented commands matter.

| Step  | Command                     | Notes |
| ----- | --------------------------- | ----- |
| Setup | `bash scripts/setup.sh` | Installs dependencies: creates `.venv/` and installs `requirements.txt` |
| Run   | `bash scripts/run.sh`       | Starts the tool: serves the dashboard on this computer and opens it in the browser |
| Test  | `bash scripts/test.sh`      | Runs the automated tests, plus the challenge-requirements, locked-file and starter-template checks. CI runs the same Setup and Test scripts on every push |
| Reproduce (optional) | `bash scripts/get_data.sh`, then `bash scripts/rebuild.sh` | Downloads the public source data (about 800 MB from about 15 publishers) and rebuilds every result from it. Not needed to run the tool or pass the tests: the results ship with the repository, and the tests that read the raw data skip, with the reason, until it is downloaded |

If there any assumptions on the environment required to run these commands, list them explicitly. Submissions with complicated build processes should provide a Dockerfile as a convenience.

Environment: Python 3.10 or later, `bash` and `git`, run from the repository root; Setup needs internet access to install packages. The challenge-requirements check also confirms the organizers' Official Rules and Handbook PDFs are unchanged; they are not committed: place them in `docs/challenge-requirements/source/` (in CI that part of the check is skipped).

Shortcuts: `make setup`, `make test` and `make run` call the same scripts. `make hooks` turns on a pre-commit hook that runs `bash scripts/test.sh` before each commit. To rerun the analysis notebooks and save their tables and figures, run `bash scripts/run_notebooks.sh` ([notebooks/README.md](notebooks/README.md)).

If your tool needs environment variables, copy `.env.example` to `.env` and fill in the values before running.

HousingCast needs no environment variables.

### What you will see

- **Setup** creates a `.venv/` folder and installs the packages pinned in `requirements.txt`.
- **Test** runs the automated tests and the challenge checks, and ends with a summary. Every test should pass. A few are skipped, each with its reason, because they read the raw data, which `bash scripts/get_data.sh` downloads separately.
- **Run** starts a local web server and opens the dashboard in your browser. Home shows the answer for Arizona: what each reform adds, its range, and its cost or payback per added unit. Use the tabs at the top to move between screens, and the state menu on the Simulator to see any other state.

## Where each deliverable is

| Deliverable | Where |
| --- | --- |
| Working tool | This repository; `bash scripts/run.sh` opens the dashboard |
| Model & Assumptions Overview | [docs/MODEL_AND_ASSUMPTIONS.md](docs/MODEL_AND_ASSUMPTIONS.md) |
| Policy Scenario Comparison | [docs/POLICY_SCENARIO_COMPARISON.md](docs/POLICY_SCENARIO_COMPARISON.md) |
| Research paper | The dashboard's Research tab; the Brief tab is the short version |
| Analysis notebooks | [notebooks/](notebooks/), 33 notebooks, indexed in [notebooks/README.md](notebooks/README.md) |
| Assumptions, with sources and ranges | [config/parameters.yaml](config/parameters.yaml) and the Arizona state pack, [config/states/AZ.yaml](config/states/AZ.yaml) |
| Data sources, licences and cleaning | [docs/DATA_PROVENANCE.md](docs/DATA_PROVENANCE.md) and [config/datasets.yaml](config/datasets.yaml) |
| Tests | [tests/](tests/); run with `bash scripts/test.sh` or from the Audit tab |
| AI tools and external services | [docs/DISCLOSURES.md](docs/DISCLOSURES.md) |
| Slide deck and demo video | Submitted with the entry |

## How to check a number

1. **Find its notebook.** Figures on the dashboard and in the documents cite the notebook that produces them, for example "(notebook 21)". Each notebook shows its data, its working and its findings, and can be read on GitHub or rerun with `bash scripts/run_notebooks.sh`.
2. **Find its assumptions.** Every assumed value is in `config/parameters.yaml` or the state pack, with its source, its range and a label: measured, published or estimated. The Simulator's dials move each one and redraw the results.
3. **Know it comes from one run.** Notebook 12 runs every scenario and writes one results file, `design/mockups/v5/data/scenarios.js`. The dashboard and the documents both read it, and every page shows the run's date and commit. The tests fail if a page or document types a result instead of reading it, or if any file comes from a different run.
4. **Rebuild it yourself.** `bash scripts/get_data.sh` downloads the public data and `bash scripts/rebuild.sh` recomputes every result from it.

## Adapting HousingCast to another state

Every state already runs from national data. A state's own laws and local data turn that first estimate into a full result like Arizona's. Here is what that takes:

- **The first estimates.** Besides Arizona, the other 49 states and DC run from national data alone, with their results committed in `design/mockups/v5/data/rough/`. Pick any state on the Simulator. `bash scripts/build_rough_states.sh` rebuilds them.
- **A state pack adds local detail.** Everything state-specific lives in one file, `config/states/<ABBR>.yaml`: the laws in force, city fees, land and tax rules, and the reforms to simulate. The model code names no state. Arizona's pack, `AZ.yaml`, is the worked example, and `config/states/TEMPLATE.yaml` lists each category of data a pack needs.
- **What a second full state takes.** Copy the template, fill in the state's laws and local data, add any new downloads to `config/datasets.yaml`, and export its results as the Arizona build does (`design/export_scenarios.py`).

## Data

Run `bash scripts/get_data.sh` from the repository root. It downloads 27 public datasets (Census Bureau, HUD, the Bureau of Labor Statistics, FHFA, Freddie Mac, FFIEC, California HCD, the cities of Mesa, Tempe and Seattle, the League of Arizona Cities and Towns, the Maricopa and Pima County Assessors, the Arizona Department of Revenue, Zillow, the International Code Council and the National Association of Home Builders) into `data/raw/`, which git ignores. No accounts or keys are needed; personal details in permit and parcel files are dropped as they download. This step is optional (about 800 MB): the dashboard's data files in `design/mockups/v5/data/` are already built, so the tool runs and the tests pass without it. The list of datasets is `config/datasets.yaml`; sources, licences and cleaning steps are in [docs/DATA_PROVENANCE.md](docs/DATA_PROVENANCE.md).

## Documentation

- [Model & Assumptions Overview](docs/MODEL_AND_ASSUMPTIONS.md) — how the tool works and what it assumes
- [Policy Scenario Comparison](docs/POLICY_SCENARIO_COMPARISON.md) — scenario ranking and drivers
- [Data Provenance](docs/DATA_PROVENANCE.md) — sources, licenses, and cleaning steps
- [Disclosures](docs/DISCLOSURES.md) — AI tools, pretrained models, and external services
- [Presentation Guide](docs/PRESENTATION_GUIDE.md) — slide deck and demo video guidance

## License

This project is licensed under the **Apache License 2.0** (see [LICENSE](LICENSE)), the challenge's recommended default because its express patent grant is the safest choice for tools that may later be adopted or integrated downstream.

The challenge also permits **MIT**, **BSD 3-Clause**, and **BSD 2-Clause**. If you choose one of these instead, replace the LICENSE file with the full text of your chosen license and update this section. Copyleft licenses (GPL, AGPL, LGPL, MPL, EUPL) and public-domain dedications (CC0, the Unlicense) are **not** permitted for submission code. Your dependencies must also be permissively licensed — see docs/DISCLOSURES.md.

## Team

[List team members. All contributors must agree to the license and the challenge's [Official Rules](https://housingchallenge.turnout.rocks/rules.html).]

- **Jacob Colombo**, lead developer and analyst. Built the model, its 33 analysis notebooks and the data pipeline, and worked with Jack Noble on the dashboard, the research paper and the Scottsdale blind test.
- **Jack Noble**, team lead. Led the design and the dashboard's redesign, the slide deck and the demo video, co-wrote the research paper, and counted Scottsdale's permits for the blind test.
