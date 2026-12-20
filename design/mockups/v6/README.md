# v6: UI/UX redesign mockup

A working copy of the v5 dashboard for the redesign (sources: `docs/design/UI_UX_SOURCES.md`).
v5 stays the real site: `bash scripts/run.sh` opens v5, the rebuild writes to v5, and the tests check v5.

v6 has its own pages, styles and scripts, but reads v5's data and figures (`../v5/data/`, `../v5/figures/`),
so its numbers always match v5 after every rebuild. Open it with the local server running:
http://localhost:8765/design/mockups/v6/index.html
