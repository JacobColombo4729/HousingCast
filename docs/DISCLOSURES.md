# Disclosures

AI-assisted development is welcome. This document exists so reviewers can
confirm that your tool's code, models, services, and dependencies are compatible
with the challenge's open-source and downstream-use requirements. Disclose
material use; incidental use of a general coding assistant is lower risk but
should still be noted if its terms affect your submission.

# AI-Assisted Code Generation

We used **Claude**, Anthropic's AI model, in a material way throughout this project, through
Claude Code and the Claude desktop app. Working under the team's direction, Claude wrote much of the
code, the tests, the repository checks and the documentation in this repository. The team decided
what to build, and decides every change to requirements, statuses and design.

**How AI-written work is kept accountable**

- **Tests gate every change.** The full test suite runs before each commit (a pre-commit hook) and
  again in CI on every push, including one test for each challenge requirement that can be checked
  automatically. Eleven commits, from November 22 to 24, 2026, were made without the hook, with the unit
  tests run in parts instead; each commit's message says so.
- **AI reviewers, with their work in the open.** Separate Claude agents, each with written
  instructions in `.claude/agents/`, review the work against the challenge requirements and our
  design principles (`docs/standards/DESIGN_PRINCIPLES.md`): the methods, the code, simplicity and comments.
  Every review is committed in `docs/reviews/`, so anyone can read what was found. Reviewers only
  report and propose; a person decides every status change and every proposed change.
- **Written rules for AI work.** `CLAUDE.md` sets the rules Claude follows in this repository, and
  includes every rule in the starter template's `.github/copilot-instructions.md`.
- **Code a person can explain.** Code is commented to the standard in `docs/standards/CODE_STYLE.md`, so each
  file says in plain words what it does and why; a separate check confirms that comment-only edits
  change no code.

**Terms.** Anthropic's Commercial Terms of Service (effective June 17, 2025) state that the customer
owns its outputs and that Anthropic assigns to the customer any rights it has in them; its Consumer
Terms (effective October 8, 2025) likewise assign to the user any rights Anthropic has in outputs.
Either way, the generated code can be submitted and released under this repository's Apache License
2.0. We remain responsible for understanding, testing and securing all the code we submit.

**The blind test.** For the Scottsdale blind test (`config/preregistration.yaml`, BLIND-SCOTTSDALE), a team member counted permits with help from his own AI assistant, which found the city's open-data table, read its field list and permit-type names, and wrote the count queries he ran. The queries that decide the result were fixed in the pre-registered entry before anyone opened the 2025 records, and the entry's disclosure line records what the assistant saw.

# Pretrained Models, Weights, and Embeddings

| Model / asset | Source | License / terms | Restrictions |
| ------------- | ------ | --------------- | ------------ |
| None | — | — | — |

HousingCast uses no pretrained models, weights or embeddings. The model is arithmetic over public data (`src/housing_model/`). An in-browser assistant in an earlier mockup was removed (D-123).

# External APIs and Hosted Services

None at runtime. The dashboard is served from the user's own computer (`bash scripts/run.sh`) and makes no network requests; its chart and map libraries are copied into `design/mockups/vendor/`. For viewing without installing anything, the same dashboard files are also hosted on Vercel (https://housingcast-mockups.vercel.app/v5/); the hosted copy is static and makes no other network requests.

Building the data (`bash scripts/get_data.sh`) downloads free public files; no account, key or paid tier is needed. The sources and their terms are in `docs/DATA_PROVENANCE.md`. Each source's terms were read on its publisher's own page on December 5, 2026, and are recorded with a link in that table. None restricts how we use the data: we never redistribute the raw files, only figures derived from them, and we credit each source as its terms ask (Tempe under CC BY 4.0, Zillow and Freddie Mac by attribution). The two county assessors' files are public records used for non-commercial research (A.R.S. § 39-121.03), with owner names dropped at download. These terms were checked for HousingCast's current use, non-commercial research for the challenge. If the tool or its data are later used commercially, every source's terms, and the county assessors' commercial-purpose rules, must be read again before that use. Access could lapse if a source moves a file; the download log records each file's address and checksum.

# Dependency Licenses

| Dependency | License | Runtime or dev-only | Notes |
| ---------- | ------- | ------------------- | ----- |
| PyYAML 6.0.3 | MIT | runtime | ok |
| pandas 2.3.3 | BSD-3-Clause | runtime (model) | ok |
| numpy 2.2.6 | BSD-3-Clause | runtime (model) | ok |
| openpyxl 3.1.5 | MIT | runtime (data reading) | ok |
| ipykernel 7.3.0 | BSD-3-Clause | dev (runs the notebooks) | ok |
| ruff 0.17.5 | MIT | dev (style checks) | ok |
| mini-racer 0.14.1 | ISC (bundles V8, BSD-3-Clause, and ICU data, Unicode License) | dev only (runs the Simulator dial tests; never installed to use the tool) | ok. GitHub's SBOM scan labels it "ISC AND IPL-1.0". The package declares ISC, and its only licence file is the ISC text; the IPL label most likely comes from the scan reading the upstream project, which bundles V8 and ICU. It is not distributed with HousingCast. |
| matplotlib 3.10.9 | Matplotlib licence (PSF-based) | dev (notebook figures) | flagged, resolved: see below |
| d3 7.9.0 | ISC | runtime (dashboard, vendored) | ok |
| topojson-client 3.1.0 | ISC | runtime (dashboard, vendored) | ok |
| us-atlas 3.0.1 | ISC | runtime (map boundaries, downloaded) | ok |
| Archivo 5.3.1 (font, from npm @fontsource-variable/archivo) | SIL Open Font License 1.1 (OSI-approved) | runtime (dashboard, vendored) | ok |

GitHub's SBOM export (`SBOM.json`) labels mini-racer "ISC AND IPL-1.0"; see its row above. Every package `requirements.txt` installs, 41 with their own dependencies, is under MIT, BSD, ISC, Apache-2.0 or PSF terms; five (ptyprocess, setuptools, exceptiongroup, prompt_toolkit, wcwidth) leave the licence field blank or "UNKNOWN" but declare ISC, MIT or BSD in their classifiers.

**Flagged and resolved: matplotlib (added December 3, 2026).** The notebooks' figures are drawn with matplotlib, which is used only in `notebooks/`, `src/housing_model/figures.py` and `scripts/run_notebooks.py`, never by the model or the dashboard. Its licence is matplotlib's own, based on the Python Software Foundation licence: permissive and BSD-compatible, though not listed by name by the OSI. Its dependencies (contourpy, cycler, kiwisolver: BSD; fonttools, pyparsing: MIT; pillow: MIT-CMU; packaging, python-dateutil: Apache-2.0 or BSD) are permissive. Matplotlib ships fonts under other terms, including STIX (SIL Open Font License 1.1) and Computer Modern; the figures set DejaVu Sans only (Bitstream Vera licence, permissive), and none of matplotlib's fonts is copied into this repository. The dashboard's own font, Archivo, is listed in the table above. The SBOM exported on December 9, 2026 (`SBOM.json`) includes it.

**Resolved exception.** Until November 20, 2026, `requirements.txt` also listed `notebook` (Jupyter's browser app), which brought in two MPL-2.0 packages, `certifi` and `fqdn`. It was removed; the notebooks open in VS Code through ipykernel (`notebooks/README.md`). The SBOM exported on December 9, 2026 (`SBOM.json`) no longer lists them.

# Generated or Copied Code

No source code was copied or adapted into `src/`, `scripts/` or `design/`. The dashboard ships unmodified minified copies of d3 and topojson-client (ISC), with their licence files beside them in `design/mockups/vendor/` (`LICENSE-d3`, `LICENSE-topojson-client`, `LICENSE-us-atlas`), and the Archivo font files (SIL Open Font License 1.1) with `LICENSE-archivo`, as the ISC licence requires.
