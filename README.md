# HousingCast

A forecasting tool for state and local policymakers, advocates and builders. It estimates how many more housing units three pro-housing reforms would get permitted in Arizona from 2026 to 2030, county by county, against a forecast of current law. It also runs for every other state and DC, from national data without state law.

## What this tool does

- **Baseline:** each county's housing units permitted under current law, with a range from its past misses. Every state uses the method that missed least when tested on every U.S. county (the average of its last three years, held steady); Arizona uses the one that missed least on its own counties (each county's growth over its last five years, fading).
- **Scenarios implemented (three of the five):** Accessory Dwelling Units, Missing Middle (2 to 6 units per lot) and Development Fee Reduction (50% of a $50,000 benchmark). Not implemented: Transit-Oriented Density and Parking Requirement Reduction.
- **How:** for each county, what a typical new house, ADU and 2-6 unit building costs to build and is worth decides whether it pays for itself; uptake rates from past reforms (Mesa, Tempe, California, Minneapolis, Portland, Seattle) and a supply response measured from every U.S. county's permits and builder margins (notebook 21) turn that into added units permitted. Every assumption, its source and its range is in `config/parameters.yaml`.
- **States:** Arizona in full, with its state laws and local data; every other state and DC from national data alone. Every state's results ship with the repository; `bash scripts/build_rough_states.sh` rebuilds them.
- **Screens:** Home, Brief (a shorter summary of the paper), Research (the working paper: results, methods and outliers), Simulator (map and dials), Pro Forma (one county's typical project, line by line), Audit (every test, run from the page), Evidence and About.

## Command contract

Fill in the exact commands a stranger would run. These three commands are what reviewers use to reproduce your tool, so they must work from a clean checkout. Use whatever tooling you like (Make, npm scripts, a justfile, shell scripts, or plain commands) — only the documented commands matter.

| Step  | Command                     | Notes |
| ----- | --------------------------- | ----- |
| Setup | `bash scripts/setup.sh` | Installs dependencies: creates `.venv/` and installs `requirements.txt` |
| Run   | `bash scripts/run.sh`       | Starts the tool: serves the dashboard on this computer and opens it in the browser |
| Test  | `bash scripts/test.sh`      | Runs the automated tests, plus the challenge-requirements, locked-file and starter-template checks. CI runs the same Setup and Test scripts on every push |
| Reproduce (optional) | `bash scripts/get_data.sh`, then `bash scripts/rebuild.sh` | Downloads the public source data (about 800 MB from about 15 publishers) and rebuilds every result from it. Not needed to run the tool or pass the tests: the results ship with the repository, and the tests that read the raw data skip, with the reason, until it is downloaded |

If there any assumptions on the environment required to run these commands, list them explicitly. Submissions with complicated build processes should provide a Dockerfile as a convenience.

Shortcuts: `make setup`, `make test` and `make run` call the same scripts. `make hooks` turns on a pre-commit hook that runs `bash scripts/test.sh` before each commit. To rerun the analysis notebooks and save their tables and figures, run `bash scripts/run_notebooks.sh` ([notebooks/README.md](notebooks/README.md)).

Environment: Python 3.10 or later, `bash` and `git`, run from the repository root; Setup needs internet access to install packages. The challenge-requirements check also confirms the organizers' Official Rules and Handbook PDFs are unchanged; they are not committed: place them in `docs/challenge-requirements/source/` (in CI that part of the check is skipped).

If your tool needs environment variables, copy `.env.example` to `.env` and fill in the values before running.

HousingCast needs no environment variables.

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
