"""Run the analysis notebooks top to bottom and save their outputs, tables and figures included.

Usage:
    python3 scripts/run_notebooks.py                 (every notebook in notebooks/, in order)
    python3 scripts/run_notebooks.py 05 12           (only the notebooks whose names start 05 and 12)

Each notebook runs in its own Python process from the notebooks folder, as "Restart and run all" would
in Jupyter or VS Code, and its outputs are written back into the .ipynb file, so they show on GitHub.
Figures are saved as PNG images inside the notebook. The first code cell of every notebook prints the
model version (src/housing_model/settings.py, model_version()), which tests/test_notebooks.py uses to
list notebooks whose saved outputs come from an older model. A notebook that fails stops with its error
saved in the failing cell, and the script exits non-zero.

It needs nothing beyond requirements.txt: no Jupyter server or kernel is started.
"""

import ast
import base64
import contextlib
import io
import json
import os
import subprocess
import sys
import traceback
import warnings

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NOTEBOOKS = os.path.join(ROOT, "notebooks")


def _lines(text):
    """Split text into the list-of-lines form notebooks store."""
    return text.splitlines(True)


def _value_output(value, count):
    """The execute_result output for a cell's last expression: HTML for tables, plain text always."""
    data = {"text/plain": _lines(repr(value))}
    html = getattr(value, "_repr_html_", None)
    if callable(html):
        rendered = html()
        if rendered:
            data["text/html"] = _lines(rendered)
    return {"output_type": "execute_result", "execution_count": count, "data": data, "metadata": {}}


def _figure_outputs(plt):
    """A display_data output (PNG) for each open matplotlib figure, then close them all."""
    outputs = []
    for number in plt.get_fignums():
        fig = plt.figure(number)
        buffer = io.BytesIO()
        fig.savefig(buffer, format="png", facecolor=fig.get_facecolor())
        outputs.append({"output_type": "display_data", "metadata": {},
                        "data": {"image/png": base64.b64encode(buffer.getvalue()).decode("ascii"),
                                 "text/plain": [f"<Figure {number}>"]}})
    plt.close("all")
    return outputs


def run_one(path):
    """Run one notebook's code cells in order in this process and write its outputs back.

    Args:
        path: The notebook's file path.

    Returns:
        True if every cell ran, False if one raised an error (its traceback is saved in that cell).
    """
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    warnings.filterwarnings("ignore", message=".*non-interactive.*")
    try:   # show every column in saved text tables, so no number hides behind "..." (the HTML tables show all anyway)
        import pandas as pd
        pd.set_option("display.max_columns", None)
        pd.set_option("display.width", 200)
    except ImportError:
        pass

    with open(path, encoding="utf-8") as f:
        notebook = json.load(f)
    os.chdir(os.path.dirname(path))
    namespace = {"__name__": "__main__"}
    count, ok = 0, True
    for cell in notebook["cells"]:
        if cell["cell_type"] != "code":
            continue
        if not ok:   # after an error, later cells keep no stale outputs
            cell["outputs"], cell["execution_count"] = [], None
            continue
        count += 1
        cell["execution_count"] = count
        source = "".join(cell["source"])
        out, err, outputs = io.StringIO(), io.StringIO(), []
        try:
            tree = ast.parse(source)
            last = ast.Expression(tree.body.pop().value) if tree.body and isinstance(tree.body[-1], ast.Expr) else None
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                exec(compile(tree, f"<cell {count}>", "exec"), namespace)
                value = eval(compile(last, f"<cell {count}>", "eval"), namespace) if last else None
        except Exception as error:
            ok, value = False, None
            outputs.append({"output_type": "error", "ename": type(error).__name__, "evalue": str(error),
                            "traceback": traceback.format_exc().splitlines()})
        for name, stream in (("stdout", out), ("stderr", err)):
            if stream.getvalue():
                outputs.insert(0 if name == "stdout" else len(outputs), {"output_type": "stream", "name": name, "text": _lines(stream.getvalue())})
        outputs += _figure_outputs(plt)
        if value is not None and ok:
            outputs.append(_value_output(value, count))
        cell["outputs"] = outputs
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(notebook, indent=1, ensure_ascii=False) + "\n")
    return ok


def main(args):
    """Run the chosen notebooks, each in its own process, and report which failed."""
    if args[:1] == ["--one"]:
        return 0 if run_one(args[1]) else 1
    names = sorted(n for n in os.listdir(NOTEBOOKS) if n.endswith(".ipynb"))
    if args:
        names = [n for n in names if any(n.startswith(a) for a in args)]
    failed = []
    for name in names:
        print(f"running {name} ...", flush=True)
        env = dict(os.environ, MPLBACKEND="Agg")
        if subprocess.run([sys.executable, os.path.abspath(__file__), "--one", os.path.join(NOTEBOOKS, name)], env=env).returncode:
            failed.append(name)
            print(f"  {name} failed: its error is saved in the notebook", flush=True)
    print(f"{len(names) - len(failed)} of {len(names)} notebooks ran; outputs saved." + (f" Failed: {', '.join(failed)}" if failed else ""))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
