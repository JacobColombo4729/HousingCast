# Analysis notebooks

The analysis behind the model's numbers (decision log D-113). Each notebook answers one question with
data, and its result goes into `config/parameters.yaml` with the notebook named as its source. The model
itself lives in `src/housing_model/`, with tests; the notebooks only call it.

| Notebook | Question | Feeds |
|---|---|---|
| [`01_permits_baseline.ipynb`](01_permits_baseline.ipynb) | How many homes does each county permit, and how much does that vary? Why do Census counts miss middle housing? Flat or trend: which baseline forecast better, and why the 15% cap and these windows? | The baseline, its method and range (D-116) |
| [`02_cost_and_price.ipynb`](02_cost_and_price.ipynb) | Where do homes sell for well above their construction cost, and do those counties permit more? | The pro forma; the supply response check |
| [`03_uptake_precedents.ipynb`](03_uptake_precedents.ipynb) | After a place allows ADUs or 2 to 6 homes, how many are permitted per 1,000 single-family homes each year? | `new_type_uptake`; the evidence view |
| [`04_reform_outcomes.ipynb`](04_reform_outcomes.ipynb) | After California's ADU laws and Seattle's 2019 reform, how many ADUs and small multi-home buildings were permitted, and how fast? | The evidence view; a check on `new_type_uptake` |

**Every methodological choice is justified here.** When the model uses a method or setting, such as the
baseline's window or cap, the notebook shows the data behind the choice, so a reader can check it.

**The methods are statistical, not machine learning.** The data are small (15 Arizona counties, a few
precedent reforms) and the questions are about cause and effect, so we use trends, rank correlations,
count regressions and before-and-after comparisons, each with its uncertainty. A machine learning model
may be used only as a benchmark for the simple one (D-113).

## Rules

`tests/test_notebooks.py` checks these on every commit:

- **No model logic here.** Notebooks define no functions or classes; anything worth keeping becomes a
  tested function in `src/`, which the notebook then calls.
- **Saved without outputs**, so the repository holds no copies of data and changes are easy to review.
- **Runs top to bottom from a fresh start.** The test runs every code cell in order (skipped when the data
  have not been downloaded).

## Running them

From the repository root, after `scripts/get_data.sh` has downloaded the data:

```
pip install -r requirements.txt   # includes ipykernel and notebook
jupyter notebook notebooks/       # or open them in VS Code, which uses ipykernel
```

Before committing, clear all outputs (Jupyter: Edit, then Clear Outputs of All Cells).
