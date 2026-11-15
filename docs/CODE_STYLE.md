# Code style: comments

How HousingCast code is commented, so a judge can scroll through any file and follow what each part
does (JUDGE-T6, JUDGE-T7, JUDGE-R2). The commenter agent (`.claude/agents/commenter.md`) applies
this across the codebase so every file reads the same way. Decision log D-094.

## The cadence

Every file has three layers, in this order:

The first line of every file header and every docstring is the file's or function's **essence**: one
honest sentence saying what it is for (DP-2 in `docs/DESIGN_PRINCIPLES.md`). A reader who reads only
first lines should understand the codebase.

1. **File header.** First line: the file's essence. Then what the file does, where it fits (what calls it, what it produces), and how to
   run it if it is a script. Two to six lines. Python: the module docstring. Shell and JavaScript:
   a comment block at the top.
2. **Section comments.** One line before each logical block (usually every 10 to 40 lines), naming
   the step in plain words. Same marker everywhere:
   - Python and shell: `# --- Load the state settings ---`
   - JavaScript: `// --- Draw the map ---`
3. **Function docstrings.** Every function and class gets one: a first line stating its essence (what it
   returns or does, at its own level), then arguments, return value or side effects only when the name and signature do not make
   them obvious. JavaScript uses a `/** ... */` block.

Inline comments (at the end of a line or inside a block) are for the *why* of a single non-obvious
line: a unit, a source, an edge case. Shell uses full-line comments only.

Docstrings belong only to files, functions and classes, at their top. Everything inside the code,
section markers included, is an ordinary comment (`#` or `//`), never a docstring or a `/** */` block.

## What good comments do

- Say **why** and **what for**, in plain words; the code already says how.
- Name sources and assumptions where a number comes from somewhere (`# 50,000 per unit: Handbook SCN-5`).
- Cite a requirement ID or decision entry where code exists because of one (`# GATE-3: never read secrets from files`).
- Use the same terms as the documents (baseline, scenario, permits), not private shorthand.

## What they never do

- Restate the code (`i += 1  # add one to i`).
- Leave commented-out code, TODOs without an owner, or notes to ourselves ("hack", "fix later").
- Narrate history ("changed this because..."); that belongs in commit messages and the decision log.
- Exceed the code: a three-line function does not need a ten-line docstring.

## Out of scope

Third-party code (`design/mockups/vendor/`), generated files (anything marked "generated" in its
header, such as the generated Markdown views and `design/mockups/**/data/`), and locked or
starter-template files are never edited for comments.
