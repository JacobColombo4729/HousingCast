"""Tests that check_comment_only.py ignores comments and docstrings but catches every code change (D-094, D-101)."""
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


class ShellEndOfLineTests(unittest.TestCase):
    """Shell: end-of-line comments are ignored; a # in quotes, inside a word or in heredoc text is code."""

    def test_end_of_line_comment_ignored(self):
        self.assertEqual(c.shell_code('fetch "$u"  # retry twice\n'), c.shell_code('# retry twice\nfetch "$u"\n'))

    def test_hash_inside_quotes_or_words_is_code(self):
        self.assertNotEqual(c.shell_code('echo "a #b"\n'), c.shell_code('echo "a"\n'))
        self.assertNotEqual(c.shell_code("n=${#list}\n"), c.shell_code("n=${\n"))
        self.assertNotEqual(c.shell_code("echo '#'\n"), c.shell_code("echo ''\n"))

    def test_heredoc_text_is_code(self):
        a = "cat <<EOF\nline # not a comment\nEOF\n"
        b = "cat <<EOF\nline\nEOF\n"
        self.assertNotEqual(c.shell_code(a), c.shell_code(b))

    def test_quote_spanning_lines(self):
        a = 'x="one\n# two"\n'
        b = 'x="one\n"\n'
        self.assertNotEqual(c.shell_code(a), c.shell_code(b))


class JavaScriptRegexTests(unittest.TestCase):
    """JavaScript: regex literals are code, and a / that divides does not start one."""

    def test_regex_with_quote_and_slashes_is_code(self):
        code = 'const r = /["\\/]+/g; let a = 1;'
        commented = 'const r = /["\\/]+/g; // quotes and slashes\nlet a = 1;'
        self.assertEqual(c.javascript_code(code), c.javascript_code(commented))
        self.assertNotEqual(c.javascript_code(code), c.javascript_code(code.replace("/g", "/i")))

    def test_regex_after_return_and_division_not_regex(self):
        self.assertEqual(c.javascript_code("return /a\\/b/.test(x); // c"), c.javascript_code("return /a\\/b/.test(x);"))
        self.assertNotEqual(c.javascript_code("let y = a / b / c;"), c.javascript_code("let y = a / b;"))

    def test_slash_in_character_class(self):
        self.assertEqual(c.javascript_code("s.replace(/[/]/g, '-') // swap"), c.javascript_code("s.replace(/[/]/g, '-')"))


class JavaScriptTemplateTests(unittest.TestCase):
    """JavaScript: nested template literals are code; comments inside their ${ } blocks are ignored."""

    def test_nested_template_literals(self):
        code = "const h = `<p>${ok ? `<b>${name}</b>` : ''}</p>`;\nlet a = 1;"
        commented = "const h = `<p>${ok ? `<b>${name}</b>` : ''}</p>`;\n// --- next ---\nlet a = 1;"
        self.assertEqual(c.javascript_code(code), c.javascript_code(commented))

    def test_comment_markers_inside_templates_are_code(self):
        self.assertNotEqual(c.javascript_code("let u = `see // here`;"), c.javascript_code("let u = `see`;"))

    def test_comment_inside_template_code_block_ignored(self):
        self.assertEqual(c.javascript_code("let s = `${ f(x) /* why */ }`;"), c.javascript_code("let s = `${ f(x) }`;"))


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
