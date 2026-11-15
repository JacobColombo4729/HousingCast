"""Tests that the comment-only check lets comment edits through but catches every change to the code (D-094, D-101).

HousingCast's commenter is an AI agent that rewrites comments and commits them straight to the
main branch. scripts/checks/check_comment_only.py is what guarantees it changed nothing else: it
strips comments from the old and new version of each Python, shell and JavaScript file and
compares what is left.

These tests give it small pairs of code snippets: pairs that differ only in comments must
compare equal, and pairs that differ in code, including look-alikes such as a # inside quotes or
// inside a string, must not. If one fails, the check could either block honest comment edits
or let a real code change slip through as "only comments".

Run from the repository root:
    python3 -m unittest tests.test_check_comment_only
"""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "checks"))
import check_comment_only as c  # noqa: E402


class PythonTests(unittest.TestCase):
    """Python: comments and docstrings are ignored, any other change is caught."""

    # Adding a module docstring, a section marker, a function docstring and an end-of-line
    # comment to a function leaves its code the same.
    def test_comments_and_docstrings_ignored(self):
        a = "def f(x):\n    return x + 1\n"
        b = '"""Module."""\n# --- Add one ---\ndef f(x):\n    """Return x plus one."""\n    return x + 1  # why\n'
        self.assertEqual(c.python_code(a), c.python_code(b))

    # Changing a value from 1 to 2 is a code change.
    def test_code_change_detected(self):
        self.assertNotEqual(c.python_code("x = 1\n"), c.python_code("x = 2\n"))

    # A loose string in the middle of a function is not its docstring, so removing it is a code change.
    def test_string_that_is_not_a_docstring_counts(self):
        self.assertNotEqual(c.python_code("def f():\n    x = 1\n    'a'\n"), c.python_code("def f():\n    x = 1\n"))


class ShellTests(unittest.TestCase):
    """Shell: full-line comments are ignored; the #! line counts as code."""

    # Adding a comment line and a blank line changes nothing, but switching the #! line from
    # sh to bash changes which program runs the script, so it is a code change.
    def test_comment_lines_ignored_but_shebang_kept(self):
        self.assertEqual(c.shell_code("#!/bin/sh\necho hi\n"), c.shell_code("#!/bin/sh\n# --- Greet ---\n\necho hi\n"))
        self.assertNotEqual(c.shell_code("#!/bin/sh\necho hi\n"), c.shell_code("#!/bin/bash\necho hi\n"))


class ShellEndOfLineTests(unittest.TestCase):
    """Shell: end-of-line comments are ignored; a # in quotes, inside a word or in heredoc text is code."""

    # Moving a comment from the end of a line to its own line above is a comment-only edit.
    def test_end_of_line_comment_ignored(self):
        self.assertEqual(c.shell_code('fetch "$u"  # retry twice\n'), c.shell_code('# retry twice\nfetch "$u"\n'))

    # A # inside double quotes, in ${#list} (the length of a list) or inside single quotes is
    # code: removing what follows it is a code change.
    def test_hash_inside_quotes_or_words_is_code(self):
        self.assertNotEqual(c.shell_code('echo "a #b"\n'), c.shell_code('echo "a"\n'))
        self.assertNotEqual(c.shell_code("n=${#list}\n"), c.shell_code("n=${\n"))
        self.assertNotEqual(c.shell_code("echo '#'\n"), c.shell_code("echo ''\n"))

    # Text inside a heredoc (a block of text fed to a command) is data, even after a #.
    def test_heredoc_text_is_code(self):
        a = "cat <<EOF\nline # not a comment\nEOF\n"
        b = "cat <<EOF\nline\nEOF\n"
        self.assertNotEqual(c.shell_code(a), c.shell_code(b))

    # A quoted value that runs onto a second line starting with # still holds that line as text.
    def test_quote_spanning_lines(self):
        a = 'x="one\n# two"\n'
        b = 'x="one\n"\n'
        self.assertNotEqual(c.shell_code(a), c.shell_code(b))


class JavaScriptRegexTests(unittest.TestCase):
    """JavaScript: regex literals are code, and a / that divides does not start one."""

    # A regular expression containing a quote and an escaped slash is read as one piece of
    # code, so a comment after it is ignored, while changing its flag from g to i is caught.
    def test_regex_with_quote_and_slashes_is_code(self):
        code = 'const r = /["\\/]+/g; let a = 1;'
        commented = 'const r = /["\\/]+/g; // quotes and slashes\nlet a = 1;'
        self.assertEqual(c.javascript_code(code), c.javascript_code(commented))
        self.assertNotEqual(c.javascript_code(code), c.javascript_code(code.replace("/g", "/i")))

    # A / right after "return" starts a regular expression, while a / between two values is a
    # division, so deleting "/ c" from a division is a code change.
    def test_regex_after_return_and_division_not_regex(self):
        self.assertEqual(c.javascript_code("return /a\\/b/.test(x); // c"), c.javascript_code("return /a\\/b/.test(x);"))
        self.assertNotEqual(c.javascript_code("let y = a / b / c;"), c.javascript_code("let y = a / b;"))

    # A / inside [...] does not end a regular expression, so the comment after it is still found.
    def test_slash_in_character_class(self):
        self.assertEqual(c.javascript_code("s.replace(/[/]/g, '-') // swap"), c.javascript_code("s.replace(/[/]/g, '-')"))


class JavaScriptTemplateTests(unittest.TestCase):
    """JavaScript: nested template literals are code; comments inside their ${ } blocks are ignored."""

    # A template literal (backquoted text) nested inside another one is followed correctly,
    # so a section marker added after it is ignored.
    def test_nested_template_literals(self):
        code = "const h = `<p>${ok ? `<b>${name}</b>` : ''}</p>`;\nlet a = 1;"
        commented = "const h = `<p>${ok ? `<b>${name}</b>` : ''}</p>`;\n// --- next ---\nlet a = 1;"
        self.assertEqual(c.javascript_code(code), c.javascript_code(commented))

    # "//" inside a template literal is text, not a comment, so removing it is a code change.
    def test_comment_markers_inside_templates_are_code(self):
        self.assertNotEqual(c.javascript_code("let u = `see // here`;"), c.javascript_code("let u = `see`;"))

    # A /* */ comment inside a template literal's ${ } code is a real comment and is ignored.
    def test_comment_inside_template_code_block_ignored(self):
        self.assertEqual(c.javascript_code("let s = `${ f(x) /* why */ }`;"), c.javascript_code("let s = `${ f(x) }`;"))


class JavaScriptTests(unittest.TestCase):
    """JavaScript: comments are ignored, but comment markers inside strings are code."""

    # Adding a JSDoc block, a section marker, an end-of-line comment and new line breaks to a
    # function leaves its code the same.
    def test_comments_ignored(self):
        a = "function f(x){ return x+1; }"
        b = "/** Add one. */\n// --- Math ---\nfunction f(x){\n  return x+1; // why\n}"
        self.assertEqual(c.javascript_code(a), c.javascript_code(b))

    # "//" inside a web address in quotes is text, so cutting it off is a code change.
    def test_comment_markers_inside_strings_are_code(self):
        self.assertNotEqual(c.javascript_code('let u = "http://a";'), c.javascript_code('let u = "http:";'))

    # Changing a value from 1 to 2 is a code change.
    def test_code_change_detected(self):
        self.assertNotEqual(c.javascript_code("let a = 1;"), c.javascript_code("let a = 2;"))


if __name__ == "__main__":
    unittest.main()
