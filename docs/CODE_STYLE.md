# Code style: comments and docstrings

HousingCast follows the published standard for each language, so any reviewer or judge recognises the
style on sight and tools can check it. The commenter agent (`.claude/agents/commenter.md`) keeps the
codebase consistent with this file; Ruff checks the Python part on every test run. Decision log D-103
(replacing the house style of D-094).

## The one rule everywhere: the first line is the essence

The first line of every file header and docstring is one sentence, ending in a period, saying what the
file or function is for (DP-2 in `docs/DESIGN_PRINCIPLES.md`). In PEP 257 this is the summary line; in
JSDoc it is the description's first sentence. A reader who reads only first lines should understand the
codebase.

## Python: PEP 257 docstrings in the Google style, PEP 8 comments

- **Docstrings ([PEP 257](https://peps.python.org/pep-0257/)).** Every module, public function, class
  and method has one. Summary line, then a blank line, then details if needed. Triple double quotes.
- **Sections ([Google style](https://google.github.io/styleguide/pyguide.html#38-comments-and-docstrings)).**
  `Args:`, `Returns:` (or `Yields:`) and `Raises:` sections, written only when the name, signature and
  type hints do not already make them obvious. A two-line helper needs only its summary line.
- **Comments ([PEP 8](https://peps.python.org/pep-0008/#comments)).** Full sentences after `# `. Block
  comments above the code they explain; inline comments sparingly, two spaces after the code.
- **Checked by Ruff** (`ruff.toml`: pydocstyle rules, Google convention). Test methods are exempt
  (`tests/*`), because their names say what they check and `unittest -v` would print a docstring into
  the log the test summary reads.

```python
def compare(expected, listed):
    """Compare the packages we pin with the packages GitHub's SBOM lists.

    Returns:
        A pair of sorted lists: packages missing from the SBOM, and packages in the
        SBOM that no manifest pins.
    """
```

## JavaScript: JSDoc

- **File header**: a `/** @file ... */` block whose first sentence is the file's essence.
- **Functions** ([JSDoc](https://jsdoc.app/)): a `/** ... */` block directly above each function. Use
  `@param {type} name - meaning` and `@returns {type} meaning` only where they add information beyond
  the name.
- **Comments**: `//` for everything inside the code.

```js
/**
 * Redraw the timeline: chapters, Census permits, forecast lines and reform events.
 * @param {string} fips - Two-digit state code, for example "04" for Arizona.
 */
```

## Shell: the Google Shell Style Guide

- **File header** ([Google Shell Style Guide](https://google.github.io/styleguide/shellguide.html#comments)):
  what the script does, how to run it.
- **Function comments** above each function: what it does, then `Arguments:`, `Outputs:` and
  `Returns:` lines when not obvious.
- **Full-line comments only**, never at the end of a code line.

## For every language

- **Explain why, not how.** The code says how. Name sources and assumptions where a number comes from
  somewhere (`# 50,000 per unit: Handbook SCN-5`).
- **Cite requirement IDs and decisions** where code exists because of one (`# GATE-3: never read
  secrets from files`).
- **Docstrings belong only to files, functions and classes**, at their top. Everything inside the code
  is an ordinary comment (`#` or `//`), never a docstring or a `/** */` block.
- **Section markers** (`# --- Load the state settings ---`, `// --- Draw the map ---`) only in long files,
  where they help a reader navigate. A file that needs many of them usually wants splitting into
  functions or modules instead.
- **TODOs** take the form `TODO(D-xxx): ...` or `TODO(#issue): ...`, pointing to a decision or an issue,
  never to a person.
- **Never**: restate the code, leave commented-out code, narrate history ("changed this because..."; that
  belongs in commits and the decision log), or write a docstring longer than the function deserves.

## Out of scope

Third-party code (`design/mockups/vendor/`), generated files (anything marked "generated" in its header,
such as the generated Markdown views and `design/mockups/**/data/`), and locked or starter-template files
are never edited for comments.
