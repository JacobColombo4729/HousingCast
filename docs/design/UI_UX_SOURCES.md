# HousingCast UI/UX redesign: source library

Gathered 2026-12-20 for the UI/UX redesign branch. **Found by AI: not yet checked.** Open each one and confirm it says what the note claims before citing it or leaning on it in a design decision.

These are references to read, not packages to install. Adopting any library or design-system code still needs approval as a new dependency.

---

## Start here (the eight most useful for HousingCast)

| # | Source | Why it matters for us |
|---|---|---|
| 1 | [Nielsen Norman Group: 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) | The standard checklist for reviewing any interface. Run the current site against it before redesigning, so the new branch fixes real problems. |
| 2 | [ONS Service Manual: Data visualisation](https://service-manual.ons.gov.uk/data-visualisation) | A national statistics office's full chart guidance: principles, chart choice, text, axes, colour, build specs. Closest match to our "official statistics for legislators" tone. |
| 3 | [U.S. Web Design System: Data visualizations](https://designsystem.digital.gov/components/data-visualizations/) | U.S. government guidance: common chart types, state the message as text, accessibility first. Fits a U.S. policy audience. |
| 4 | [Urban Institute Data Visualization Style Guide](https://urbaninstitute.github.io/graphics-styleguide) | A housing and policy think tank's house style, updated 2024: colour, type, layout, accessibility. The nearest peer to HousingCast's research voice. |
| 5 | [Terner Housing Policy Dashboard (brief, 2022)](https://ternercenter.berkeley.edu/wp-content/uploads/2022/10/Dashboard-Brief-Final.pdf) | The closest comparable tool: a pro forma overlaid on parcels, with sliders for policy and market conditions. Shows how a peer presents the same kind of model. |
| 6 | [Financial Times Visual Vocabulary](https://github.com/Financial-Times/chart-doctor/blob/main/visual-vocabulary/README.md) | Choose each chart by the relationship it shows (change over time, ranking, deviation). Includes the fan chart for projections. |
| 7 | [Claus Wilke, Fundamentals of Data Visualization (free online)](https://clauswilke.com/dataviz/) | A full, free textbook on accurate, professional figures, including uncertainty, colour and redundant coding. |
| 8 | [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [Understanding WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/intro.html) | The accessibility standard: contrast, keyboard use, target size, text alternatives. The baseline for any redesign. |

---

## 1. Interface and UX principles

- **[Nielsen Norman Group: 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)**: visibility of system status, plain language, consistency, recognition over recall, minimalist design.
- **[Laws of UX (Jon Yablonski)](https://lawsofux.com/info/index.md)**: psychology-based rules (Hick's, Fitts's, Jakob's, Tesler's laws). Useful for navigation, number of controls per screen, and default choices.
- **[Refactoring UI (Wathan and Schoger)](https://refactoringui.com/)**: paid book. Practical rules for hierarchy, spacing, type and colour, written for developers who design. Good for making pages feel finished.
- **[GOV.UK Design System](https://design-system.service.gov.uk/)**: tested components and patterns for public services (navigation, tables, tabs, details). Strong on plain language and accessibility.

## 2. Dashboard design

- **[Stephen Few, "Why Most Dashboards Fail" (Perceptual Edge)](https://blogs.ischool.berkeley.edu/i247s13/files/2013/02/WhyMostDashboardsFail.pdf)**: short paper from the author of *Information Dashboard Design*. Explains why gauges, meters and clutter fail at-a-glance reading.
- **[Nielsen Norman Group: Dashboards and preattentive attributes](https://www.nngroup.com/articles/dashboards-preattentive/)**: use length and 2D position, which the eye reads instantly, over angle and area.
- **[Dashboard Design Patterns (Bach et al., 2022)](https://ar5iv.labs.arxiv.org/html/2205.00757)**: research catalogue of content and composition patterns; site at dashboarddesignpatterns.github.io. A vocabulary for planning page layouts.
- **[Carbon Design System: Dashboards](https://carbondesignsystem.com/data-visualization/dashboards)** and **[Chart anatomy](https://carbondesignsystem.com/data-visualization/chart-anatomy/)**: titles that state the insight; how axes, legends and tooltips fit together.

## 3. Chart guidance and style guides

- **[ONS: Choosing a chart type](https://service-manual.ons.gov.uk/data-visualisation/chart-types/choosing-a-chart-type)**: start with a simple overview before complex charts. Their example is housing types by region.
- **[ONS: Chart text](https://service-manual.ons.gov.uk/data-visualisation/guidance/chart-text)** and **[Axes and gridlines](https://service-manual.ons.gov.uk/data-visualisation/guidance/axes-and-gridlines)**: front-loaded titles, plain-language labels, no minor gridlines.
- **[Government Analysis Function: Data visualisation: charts](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts)**: UK civil service chart checklist and accessibility rules.
- **[Datawrapper blog: data vis do's and don'ts](https://www.datawrapper.de/blog/category/datavis-dos-and-donts)**: practical "what to consider" articles on text in charts, colour and chart choice. **[In defense of simple charts](https://www.datawrapper.de/blog/in-defense-of-simple-charts)** argues for plain charts done well.
- **[Royal Statistical Society: Choosing a visualisation type](https://royal-statistical-society.github.io/datavisguide/docs/choosing.html)**: decision guide with a checklist.
- **[NSW Government Design System: Charts and graphs](https://designsystem.nsw.gov.au/docs/content/methods/charts-and-graphs.html)**: pairs each chart with a written summary and a data table, a pattern worth copying.

## 4. Showing uncertainty and forecasts

Directly relevant to the baseline's 80% range and the reform ranges.

- **[Bank of England Staff Working Paper 1,196 (2026): communicating forecast uncertainty](https://www.bankofengland.co.uk/working-paper/2026/anchors-aweigh-the-effect-of-communicating-forecast-uncertainty)**: experiment comparing fan charts, ranges, dot plots and box plots with experts and households. Fan charts were understood best for showing both the expectation and the uncertainty.
- **[Hullman and Christiansen, Scientific American (2019): how to show uncertainty](https://www.scientificamerican.com/article/how-to-get-better-at-embracing-unknowns/)**: gallery from less to more effective methods. Notes that error bars and bands are often misread.
- **[Winton Centre: Communicating uncertainty](https://wintoncentre.maths.cam.ac.uk/projects/communicating-uncertainty)**: research finding that stating a numeric range did not substantially lower trust in the number or its producer.

## 5. Accessibility

- **[WCAG 2.2](https://www.w3.org/TR/WCAG22/)** and **[What's new in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)**: nine criteria added since 2.1, including target size and focus visibility.
- **[USWDS data visualization accessibility](https://designsystem.digital.gov/components/data-visualizations/)**: write for specific affected groups; don't rely on colour alone.
- **[Carbon: data visualization colour palettes](https://carbondesignsystem.com/data-visualization/color-palettes/)** and the companion article **[Colour palettes and accessibility features](https://medium.com/carbondesign/color-palettes-and-accessibility-features-for-data-visualization-7869f4874fca)**: sequential against categorical colour, and offering a table view of every chart.
- **[Urban Institute: Do No Harm Guide](https://public-health.uiowa.edu/wp-content/uploads/2022/08/do-no-harm-guide-2021.pdf)**: equity awareness in how people and places are shown.

## 6. Comparable tools to study

- **[Terner Center: Housing Development Dashboard](https://ternercenter.berkeley.edu/?p=909)** (original Bay Area version) and the **[2022 Housing Policy Dashboard brief](https://ternercenter.berkeley.edu/wp-content/uploads/2022/10/Dashboard-Brief-Final.pdf)**: policy sliders, development likelihood, unit counts. Our nearest peer, and already a comparison on our About page.
- **[Terner Center: Making It Pencil (2019)](https://ternercenter.berkeley.edu/wp-content/uploads/pdfs/Making_It_Pencil_The_Math_Behind_Housing_Development.pdf)**: how Terner presents a pro forma to a general audience. Useful for our Pro Forma tab.
- **[Our World in Data: Redesigning our interactive charts](https://ourworldindata.org/redesigning-our-interactive-data-visualizations)**: how a large public data site reworked chart controls (view selection, entity selection, settings). Note that OWID's Grapher code is no longer MIT-licensed, so study it, don't copy it.

---

## Suggested use on the redesign branch

1. **Audit first:** score the current site against the 10 heuristics and WCAG 2.2 AA. List problems by tab.
2. **Pick a reference voice:** ONS, USWDS or Urban for charts and text; GOV.UK for components. One primary reference keeps the redesign consistent.
3. **Lock the rules that stay:** plain chart labels, no coloured tags, no result typed in page code, "(notebook N)" citations, "housing unit" and "margin per unit".
4. **Redesign by task:** what a legislator needs in five seconds (Home), what a developer needs (Pro Forma), what a reviewer needs (Audit).
