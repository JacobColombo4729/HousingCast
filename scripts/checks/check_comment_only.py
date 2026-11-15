"""Confirm that only comments and docstrings changed since a base commit (the commenter agent, D-094).

Usage: python3 scripts/checks/check_comment_only.py [BASE]    (BASE defaults to HEAD)

Compares every changed file with its version at BASE, ignoring comments:
- Python: the syntax tree with docstrings removed must be identical.
- Shell: the lines with comments removed (full-line and end-of-line) must be identical; the #!
  line and heredoc text count as code.
- JavaScript: the code with comments removed and whitespace collapsed must be identical
  (strings, template literals and regex literals are kept as code).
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


# --- Shell: drop # comments outside quotes, keep heredoc text ---

HEREDOC = re.compile(r"<<-?\s*(['\"]?)([A-Za-z_][A-Za-z0-9_]*)\1")


def _strip_shell_comment(line, quote):
    """One shell line without its comment, and the quote still open at its end ('' if none).

    A # starts a comment only outside quotes and at the start of a word, so "a#b", '#' and
    ${#var} are code.
    """
    out, i = [], 0
    while i < len(line):
        c = line[i]
        if quote:
            if c == "\\" and quote == '"' and i + 1 < len(line):
                out.append(line[i:i + 2])
                i += 2
                continue
            if c == quote:
                quote = ""
        elif c == "\\" and i + 1 < len(line):
            out.append(line[i:i + 2])
            i += 2
            continue
        elif c in "'\"":
            quote = c
        elif c == "#" and (i == 0 or line[i - 1] in " \t;"):
            break
        out.append(c)
        i += 1
    return "".join(out), quote


def shell_code(text):
    """Shell code lines with comments removed, full-line or end-of-line (the #! line and heredoc text are kept)."""
    lines = text.splitlines()
    keep = [lines[0].strip()] if lines and lines[0].startswith("#!") else []
    quote, heredoc = "", None
    for line in (lines[1:] if keep else lines):
        if heredoc:  # heredoc text is data: keep it exactly
            keep.append(line)
            if line.strip() == heredoc:
                heredoc = None
            continue
        code, quote = _strip_shell_comment(line, quote)
        if not quote:
            m = HEREDOC.search(code)
            heredoc = m.group(2) if m else None
        if code.strip():
            keep.append(code.strip())
    return keep


# --- JavaScript: drop // and /* */ comments, keep strings, templates and regexes ---

# A / after one of these (or at the start) begins a regular expression, not a division.
REGEX_AFTER = set("(,=:[!&|?{};+-*%<>~^")
REGEX_KEYWORDS = ("return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw",
                  "yield", "await")


def _starts_regex(out):
    """True if a / at this point in the code (everything kept so far) starts a regex literal."""
    before = "".join(out).rstrip()
    if not before or before[-1] in REGEX_AFTER:
        return True
    word = re.search(r"([A-Za-z_$][\w$]*)$", before)
    return bool(word) and word.group(1) in REGEX_KEYWORDS


def _regex_end(text, i):
    """Index just past the regex literal starting at text[i] == "/", flags included."""
    j, in_class = i + 1, False
    while j < len(text) and text[j] != "\n":
        c = text[j]
        if c == "\\":
            j += 2
            continue
        if c == "[":
            in_class = True
        elif c == "]":
            in_class = False
        elif c == "/" and not in_class:
            j += 1
            while j < len(text) and (text[j].isalpha()):
                j += 1
            return j
        j += 1
    return j


def _js_code(text, i, out, inside_braces=False):
    """Copy JavaScript code from text[i] into out, dropping comments; return the index where it stopped.

    With inside_braces, stop at the } that closes a template literal's ${ ... } block.
    """
    n, depth = len(text), 0
    while i < n:
        c = text[i]
        if inside_braces and c == "}" and depth == 0:
            return i
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
        if c == "`":
            i = _js_template(text, i, out)
        elif c in "\"'":
            j = i + 1
            while j < n and text[j] != c and text[j] != "\n":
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
        elif c == "/" and _starts_regex(out):
            j = _regex_end(text, i)
            out.append(text[i:j])
            i = j
        else:
            out.append(c)
            i += 1
    return i


def _js_template(text, i, out):
    """Copy the template literal starting at text[i] == "`" into out, following nested ${ ... } code."""
    out.append("`")
    i += 1
    while i < len(text):
        c = text[i]
        if c == "\\":
            out.append(text[i:i + 2])
            i += 2
        elif c == "`":
            out.append("`")
            return i + 1
        elif text.startswith("${", i):
            out.append("${")
            i = _js_code(text, i + 2, out, inside_braces=True)
            out.append("}")
            i += 1
        else:
            out.append(c)
            i += 1
    return i


def javascript_code(text):
    """JavaScript with // and /* */ comments removed (strings, template literals and regexes kept), whitespace collapsed."""
    out = []
    _js_code(text, 0, out)
    return re.sub(r"\s+", " ", "".join(out)).strip()


# The function that reduces each kind of code file to its code.
NORMALIZERS = {".py": python_code, ".sh": shell_code, ".js": javascript_code}


# --- Compare each changed file with its version at the base commit ---

def git(*args, root=ROOT):
    """Run a git command in the repository and return the finished process (output as text)."""
    return subprocess.run(["git", *args], cwd=root, capture_output=True, text=True)


def problems_since(base, root=ROOT):
    """Problems: files whose code changed, files of other types, added or deleted files."""
    def reviewed(f):
        """True for agent review files, which the commenter writes."""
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
