"""Confirm that only comments and docstrings changed since a base commit (the commenter agent, D-094).

Usage: python3 scripts/checks/check_comment_only.py [BASE]    (BASE defaults to HEAD)

Compares every changed file with its version at BASE, ignoring comments:
- Python: the syntax tree with docstrings removed must be identical.
- Shell: the non-comment lines must be identical (the #! line counts as code).
- JavaScript: the code with comments removed and whitespace collapsed must be identical.
Any other changed, added or deleted file is reported, except agent review files in docs/reviews/
(the commenter records its work there). Exits 1 on any problem.
"""
import ast
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


# --- Normalizers: reduce a file to its code, without comments ---

def python_code(text):
    """The syntax tree of Python source with docstrings removed, as a string."""
    tree = ast.parse(text)
    for node in ast.walk(tree):
        if isinstance(node, (ast.Module, ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
            body = node.body
            if body and isinstance(body[0], ast.Expr) and isinstance(getattr(body[0], "value", None), ast.Constant) \
                    and isinstance(body[0].value.value, str):
                node.body = body[1:] or [ast.Pass()]
    return ast.dump(tree, include_attributes=False)


def shell_code(text):
    """Shell lines that are not blank and not full-line comments (the #! line is kept)."""
    lines = text.splitlines()
    keep = [lines[0].strip()] if lines and lines[0].startswith("#!") else []
    rest = lines[1:] if keep else lines
    return keep + [ln.strip() for ln in rest if ln.strip() and not ln.strip().startswith("#")]


def javascript_code(text):
    """JavaScript with // and /* */ comments removed (strings and template literals kept), whitespace collapsed."""
    out, i, n = [], 0, len(text)
    while i < n:
        c = text[i]
        if c in "\"'`":
            j = i + 1
            while j < n and text[j] != c:
                j += 2 if text[j] == "\\" else 1
            out.append(text[i:j + 1])
            i = j + 1
        elif text.startswith("//", i):
            j = text.find("\n", i)
            i = n if j < 0 else j
        elif text.startswith("/*", i):
            j = text.find("*/", i + 2)
            i = n if j < 0 else j + 2
            out.append(" ")
        else:
            out.append(c)
            i += 1
    return re.sub(r"\s+", " ", "".join(out)).strip()


NORMALIZERS = {".py": python_code, ".sh": shell_code, ".js": javascript_code}


# --- Compare each changed file with its version at the base commit ---

def git(*args, root=ROOT):
    """Run a git command in the repository and return the finished process (output as text)."""
    return subprocess.run(["git", *args], cwd=root, capture_output=True, text=True)


def problems_since(base, root=ROOT):
    """Problems: files whose code changed, files of other types, added or deleted files."""
    def reviewed(f):
        return f.startswith("docs/reviews/")
    changed = [f for f in git("diff", "--name-only", base, root=root).stdout.split() if not reviewed(f)]
    added = [f for f in git("ls-files", "-o", "--exclude-standard", root=root).stdout.split() if not reviewed(f)]
    problems = [f"{f}: new file (the commenter only edits existing code files)" for f in added]
    for f in changed:
        ext = os.path.splitext(f)[1]
        path = os.path.join(root, f)
        if not os.path.exists(path):
            problems.append(f"{f}: deleted")
            continue
        before = git("show", f"{base}:{f}", root=root)
        if before.returncode != 0:
            problems.append(f"{f}: new file (the commenter only edits existing code files)")
            continue
        if ext not in NORMALIZERS:
            problems.append(f"{f}: not a code file the commenter may edit (.py, .sh, .js)")
            continue
        with open(path, encoding="utf-8") as fh:
            now = fh.read()
        try:
            same = NORMALIZERS[ext](before.stdout) == NORMALIZERS[ext](now)
        except SyntaxError as e:
            problems.append(f"{f}: no longer parses ({e})")
            continue
        if not same:
            problems.append(f"{f}: code changed, not just comments")
    return problems


# --- Command line ---

def main(argv):
    """Print each problem and return the exit code (0 when only comments changed)."""
    base = argv[1] if len(argv) > 1 else "HEAD"
    problems = problems_since(base)
    for p in problems:
        print(f"error: {p}")
    if problems:
        return 1
    print(f"only comments and docstrings changed since {base}: OK")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
