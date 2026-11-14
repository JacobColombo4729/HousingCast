"""Tests for scripts/checks/check_comment_only.py (D-094)."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "checks"))
import check_comment_only as c  # noqa: E402


class PythonTests(unittest.TestCase):
    """Python: comments and docstrings are ignored, any other change is caught."""

    def test_comments_and_docstrings_ignored(self):
        a = "def f(x):\n    return x + 1\n"
        b = '"""Module."""\n# --- Add one ---\ndef f(x):\n    """Return x plus one."""\n    return x + 1  # why\n'
        self.assertEqual(c.python_code(a), c.python_code(b))

    def test_code_change_detected(self):
        self.assertNotEqual(c.python_code("x = 1\n"), c.python_code("x = 2\n"))

    def test_string_that_is_not_a_docstring_counts(self):
        self.assertNotEqual(c.python_code("def f():\n    x = 1\n    'a'\n"), c.python_code("def f():\n    x = 1\n"))


class ShellTests(unittest.TestCase):
    """Shell: full-line comments are ignored; the #! line counts as code."""

    def test_comment_lines_ignored_but_shebang_kept(self):
        self.assertEqual(c.shell_code("#!/bin/sh\necho hi\n"), c.shell_code("#!/bin/sh\n# --- Greet ---\n\necho hi\n"))
        self.assertNotEqual(c.shell_code("#!/bin/sh\necho hi\n"), c.shell_code("#!/bin/bash\necho hi\n"))


class JavaScriptTests(unittest.TestCase):
    """JavaScript: comments are ignored, but comment markers inside strings are code."""

    def test_comments_ignored(self):
        a = "function f(x){ return x+1; }"
        b = "/** Add one. */\n// --- Math ---\nfunction f(x){\n  return x+1; // why\n}"
        self.assertEqual(c.javascript_code(a), c.javascript_code(b))

    def test_comment_markers_inside_strings_are_code(self):
        self.assertNotEqual(c.javascript_code('let u = "http://a";'), c.javascript_code('let u = "http:";'))

    def test_code_change_detected(self):
        self.assertNotEqual(c.javascript_code("let a = 1;"), c.javascript_code("let a = 2;"))


if __name__ == "__main__":
    unittest.main()
