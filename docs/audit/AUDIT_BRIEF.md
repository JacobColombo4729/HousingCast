# HousingCast status audit: brief for Claude Code

Prepared November 11, 2026, after the team checkpoint. For Jacob to give to Claude Code.

## For Jacob: how to use this

1. Create a new branch: `audit/status-2026-11-11`.
2. Save this file as `docs/audit/AUDIT_BRIEF.md` on that branch.
3. Open Claude Code at the repo root. Paste the prompt below.
4. Read the audit it writes. Fix anything it got wrong by hand, then share it with Jack and Adam.

```
Read docs/audit/AUDIT_BRIEF.md and follow it exactly.
This is a read-only audit. Do not change code, data or config.
Write one file: docs/audit/STATUS_AUDIT_2026-11-11.md, using the template
in the brief. Cite a file and line for every claim about the code.
Mark every claim Verified (you checked it) or Unverified (you inferred it).
Stop and ask me before any step the brief says needs a person.
```

---

## For Claude Code: your task

You are auditing the HousingCast repository. HousingCast is an entry in the Housing Data and Technology Innovation Challenge. The team needs an honest picture of what exists today. They will use it to choose a direction by Friday, November 13. The entry is due December 16, 2026, at 11:59 p.m. ET.

Your job is to find and report what is real. That means the methods built, the data held and the results produced. It also means anything important that is not written down. Do not judge the plan. Do not fix anything. Report.

### Hard rules

1. **Read only.** Do not edit, move or delete any file except the one audit file you write.
2. **No new model runs.** Do not train models or regenerate results. You may run existing tests and the existing setup command, and report what happens.
3. **Protect the Arizona test.** Do not download, open or read any Arizona ADU permit data that has not already been opened. If a step needs it, skip the step and say so. Already-opened files may be listed by name and date, but do not read their contents.
4. **No secrets in your output.** If you find a likely key, token or password, report the file and line only. Never print the value.
5. **No personal data in your output.** Do not copy names, addresses or interview notes about private people.
6. **No new dependencies in the project.** If you need a helper tool, use a throwaway environment outside the repo.
7. **Never reconcile.** When two numbers or sources disagree, report both and the gap. Do not pick one or average them.
8. **Name the denominator.** Every count or percentage says "out of how many."
9. **Say what you could not check.** An empty search result is a fact about your search, not about the repo.

### Stop and ask a person if

- You find a likely secret, personal data, or a dependency with a banned licence. Report it; do not fix it.
- A step would require opening unopened Arizona permit data.
- You cannot tell whether a number shown in the dashboard is real or a placeholder.

### Plain-language rules for the audit

Write for a reader who is not technical. Use short sentences. Define each technical term the first time it appears. Put technical detail after the plain explanation, not before.

---

## Background the auditor needs

### The challenge

- Tools must estimate statewide housing production against a five-year baseline with no policy change.
- They must cover at least three of five set scenarios:
  1. ADUs (backyard homes): one ADU of at least 600 square feet on single-family lots, no added parking.
  2. Missing middle: 2 to 6 homes on lots now limited to one house, up to three stories.
  3. More density near major transit stops.
  4. Lower or no parking minimums. Teams must state how much parking builders would provide anyway.
  5. Development fees cut by 50%, assuming fees total $50,000 per home.
- Scoring: transparency 30%, replicability 25%, usability 20%, method 15%, policy insight 10%.
- The handbook marks down lot-level precision, opaque machine learning, single numbers without ranges, and code the team cannot explain.
- Code must be open source under Apache-2.0, MIT, BSD-2 or BSD-3. Copyleft dependencies (GPL, AGPL, LGPL, MPL, EUPL) are banned.
- Data must be downloadable by script, free, without an account. Large data files must not be committed.
- AI use must be disclosed.

### Arizona law already in the baseline

- HB 2720 (2024): ADUs in cities of 75,000 or more.
- HB 2928 (2025): ADUs on county land, deadline January 1, 2026.
- HB 2721 (2024): middle housing in cities of 75,000 or more near downtown, and in part of large new developments.

### Where the team is

- Plan v2 (November 3) learned ADU effects from 357 California cities with a causal forest. A causal forest is a machine-learning method that estimates how an effect varies from place to place.
- At the November 11 checkpoint, Jacob described these changes:
  - California is now held out entirely as a check.
  - Utah, Oregon and Washington may be closer matches for Arizona. California's permit trend correlated with Arizona's at 0.49.
  - Arizona cities that allowed ADUs before the state law are now included.
  - The statewide law "had a pretty significant impact" on Arizona permits. That means some Arizona permit data have already been examined.
  - He has six hypotheses, a dashboard and a "5% improvement" pass mark.
- Luke proposed a cost model, also called a pro forma, that asks whether a project pays for itself. It would test how policies like fee cuts change whether projects get built.
- The adviser's strategy note recommends option C. Keep ADUs as the part learned from real reforms. Add a simple cost layer for fees, parking and middle housing. Options A (stay ADU-led) and B (full pivot to 30 to 100-unit projects) are the alternatives.
- Terner's Housing Policy Simulator already tests four of the five scenarios in Tucson (May 2026). It reports about 590 homes a year with no policy change. A 50% fee cut adds fewer than 40 a year there.

---

## What to examine

Work through these in order. Cite file and line for each finding.

### 1. Inventory

- Repo layout: top-level folders, entry points, scripts, notebooks, dashboard code, docs.
- How to set up and run it. Try the documented setup and test commands. Report each command and its result.
- Test count: how many tests, how many pass, what they cover.
- Git facts: first commit date and author. Any commits before October 14, 2026, 9:01 a.m. ET, listed by hash, date and summary. Current branch and latest commit.

### 2. Methods actually built

For each method below, report: what it does in plain words; the file and function; inputs; outputs; and status. Status is Working, Partial, Placeholder or Not found.

- The California ADU analysis (357 cities): event study, difference-in-differences, or both. Which cities were excluded, how many, and why.
- The causal forest and double machine learning. **Which package and version produced the results? If it is R's `grf`, say so prominently. Its GPL-3 licence is banned.**
- Gradient-boosted trees and regularized regression run alongside it, if any.
- Variable selection: which variables were kept and how stability was judged.
- The 0.49 correlation: what exactly was correlated, over which years, by what method, and what Utah, Oregon and Washington scored.
- How comparison states are chosen. Is there a written rule, or was it done by hand?
- Any "target adaptive" weighting of comparison states. Does any AI model run inside the tool at runtime? If so, say where.
- The similarity check that flags Arizona places with no close match.
- The baseline forecast: method, years, backtest results.
- The uncertainty simulation: what it draws, how many runs, the seed.
- How combined scenarios are calculated. Are results added together?
- Any cost or pro forma code or data that already exists.

### 3. Hypotheses and pass marks

List every hypothesis as written in the repo, including all six of Jacob's. For each:

| Field | What to report |
| --- | --- |
| Hypothesis | Exact wording and file |
| Test | How it is tested |
| Pass mark | The number, such as "5% improvement," and what it is measured against |
| When set | Date of the commit that first recorded the pass mark |
| Ran before set? | Whether any test run or result predates that commit |
| Result so far | Value with its denominator, or "not run" |

### 4. Data inventory

One row per dataset:

| Column | What to report |
| --- | --- |
| Dataset | Name |
| Source | Publisher and URL |
| Vintage | Years covered |
| Download | Scripted, manual, or unknown |
| Account needed | Yes, no or unknown |
| Licence | As stated by the source, or "not stated" |
| Coverage | Places or rows, with denominator |
| In the repo | Committed or ignored, with size |
| Personal data | Yes or no |

Flag any dataset that is paid, needs an account or has a non-commercial licence. Also flag any committed file over a few megabytes.

### 5. The Arizona blind-test ledger

This matters most. The Arizona test only counts if predictions came before the data.

- List every Arizona ADU or permit data file in the repo or data folders. Include its path, first git commit date if tracked, and file date if not.
- List every notebook, script or output that reads those files, with dates.
- For each Arizona city, report whether its permit data has been examined. Use Verified or Unverified.
- Report whether a predictions file exists, and its first commit date compared with the data dates.
- Do not open unopened files. Use names, dates and code references only.

### 6. Dashboard

- What each screen shows.
- For every number on screen, trace it to its code and data. Mark each Real, Placeholder or Untraced.
- Specifically trace the "3,050 extra permits" and "2,500" figures Jacob mentioned.

### 7. Licence audit

- List every dependency, direct and indirect, with version and licence. Read installed package metadata. For R packages, read each package's DESCRIPTION licence field.
- Flag GPL, AGPL, LGPL, MPL, EUPL, non-commercial and unknown licences.
- Name which part of the work depends on each flagged package.

### 8. Rule checks

Report each as Pass, Fail or Unknown, with evidence:

- Repo licence file present and allowed.
- Large data files committed.
- Likely secrets, by file and line only.
- An AI-use disclosure log exists.
- Security features (secret scanning, Dependabot, CodeQL, parts list). Use the GitHub command-line tool if available; otherwise Unknown.
- Repo visibility: public or private.
- The sponsor's name or logo appears in the repo.

### 9. Undocumented knowledge

This is the "vital information" pass. Find what lives only in notebooks, comments, scratch files or chat exports, and is not in the plan or docs:

- Hard-coded numbers (thresholds, dates, rates, weights) with no source.
- Assumptions stated in comments or notebook text.
- Manual steps not in any script.
- Findings in notebook outputs that are not in any doc.
- Data cleaning choices: dropped records, joins, fixes.

List each with file and line, and say whether it is documented elsewhere.

### 10. Readiness for each option

For options A, B and C, report what already exists, what is missing, and a rough effort in working days. Label every effort figure "estimate."

- Can the current code produce Tucson results in the same units as Terner's: homes per year under each scenario? If not, what is missing?
- What public Arizona inputs exist for a cost layer: building costs, rents, land values, interest rates and fees? Report only what is in the repo or already referenced. Do not go looking for new data.
- Is any Terner code or data used? If so, where. Its licence has not been confirmed.

---

## Output template

Write `docs/audit/STATUS_AUDIT_2026-11-11.md` with exactly these sections:

1. **Summary.** Five to eight plain sentences: what works, what doesn't, and the biggest risks.
2. **How this audit was made.** Date, branch, latest commit, commands run and their results.
3. **Inventory.**
4. **Methods actually built.**
5. **Hypotheses and pass marks.** As a table.
6. **Data inventory.** As a table.
7. **Arizona blind-test ledger.**
8. **Dashboard: real versus placeholder numbers.**
9. **Licence audit.** Flagged items first.
10. **Rule checks.**
11. **Undocumented knowledge.**
12. **Readiness for options A, B and C.**
13. **Discrepancies found.** Each with both values and the gap. Do not resolve them.
14. **Could not verify.** Each item, and what would settle it.
15. **Questions for the team.** Decisions only a person can make.

End the audit there. Do not add recommendations beyond section 15.
