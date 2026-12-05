"""Tests that every outside package the code or notebooks import is listed in requirements.txt.

Background: requirements.txt is how a stranger installs what HousingCast needs (scripts/setup.sh), and
the licence checks (LIC-3, LIC-4) read it. A package imported but not listed would work on the machine
that has it and fail everywhere else, and its licence would never be checked. This test reads every
import in src/, scripts/, design/, tests/ and the notebooks' code cells, sets aside the standard
library and our own modules, and fails naming any package that is missing. Why it matters: it keeps the
list complete on every commit, without anyone having to remember.
"""

import ast
import json
import os
import re
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLDERS = ("src", "scripts", "design", "tests", "examples")
# Import names that differ from the name the package is installed under.
INSTALLED_AS = {"yaml": "pyyaml", "py_mini_racer": "mini-racer"}



def imported_names(source):
    """Return the top-level module names a piece of Python source imports.

    Args:
        source: Python source code.

    Returns:
        A set of names, such as {"pandas", "os"}; relative imports are left out.
    """
    names = set()
    for node in ast.walk(ast.parse(source)):
        if isinstance(node, ast.Import):
            names.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module and not node.level:
            names.add(node.module.split(".")[0])
    return names


def all_imports():
    """Return {module name: [files importing it]} across the code folders and the notebooks."""
    found = {}
    sources = []
    for folder in FOLDERS:
        for base, dirs, files in os.walk(os.path.join(ROOT, folder)):
            dirs[:] = [d for d in dirs if d not in ("__pycache__", "vendor", "node_modules")]
            sources += [os.path.join(base, f) for f in files if f.endswith(".py")]
    for path in sources:
        with open(path, encoding="utf-8") as f:
            for name in imported_names(f.read()):
                found.setdefault(name, []).append(os.path.relpath(path, ROOT))
    notebooks = os.path.join(ROOT, "notebooks")
    for name in sorted(os.listdir(notebooks)):
        if name.endswith(".ipynb"):
            with open(os.path.join(notebooks, name), encoding="utf-8") as f:
                cells = json.load(f)["cells"]
            code = "\n".join("".join(c["source"]) for c in cells if c["cell_type"] == "code")
            for module in imported_names(code):
                found.setdefault(module, []).append(f"notebooks/{name}")
    return found


def own_modules():
    """Return the names of our own modules: every Python file and package folder in the repository."""
    names = set()
    for folder in FOLDERS:
        for base, dirs, files in os.walk(os.path.join(ROOT, folder)):
            names.update(d for d in dirs if os.path.exists(os.path.join(base, d, "__init__.py")))
            names.update(f[:-3] for f in files if f.endswith(".py"))
    return names


def listed_packages():
    """Return the lower-case names of the packages pinned in requirements.txt."""
    with open(os.path.join(ROOT, "requirements.txt"), encoding="utf-8") as f:
        return {re.split(r"[=<>!~ \[]", line.strip())[0].lower() for line in f
                if line.strip() and not line.startswith("#")}


class DependencyTests(unittest.TestCase):
    """Every outside import is listed; the reader itself works on known cases."""

    def test_imported_names(self):
        # Plain, dotted and from-imports count; relative imports do not.
        source = "import os\nimport numpy as np\nfrom yaml import safe_load\nfrom . import x\nimport a.b\n"
        self.assertEqual(imported_names(source), {"os", "numpy", "yaml", "a"})

    def test_every_outside_import_is_listed(self):
        listed, own = listed_packages(), own_modules()
        missing = {}
        for module, files in all_imports().items():
            if module in sys.stdlib_module_names or module in own or module == "__future__":
                continue
            if INSTALLED_AS.get(module, module).lower() not in listed:
                missing[module] = sorted(set(files))[:3]
        self.assertEqual(missing, {}, "imported but not in requirements.txt (add it, with its licence)")


if __name__ == "__main__":
    unittest.main()
