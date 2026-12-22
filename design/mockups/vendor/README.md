# Vendored libraries and data for the mockups

Copied unchanged from npm (via cdn.jsdelivr.net) so the mockups work offline. They are also listed, with the same versions, in the root `package.json` and `package-lock.json`, so the SBOM and Dependabot can see them (D-078); a test checks the versions match. To update one: replace the file here (version in its name), then change `package.json`, run `npm install --package-lock-only --ignore-scripts`, and update this table.

| File | Package | License |
|---|---|---|
| `d3-7.9.0.min.js` | d3 7.9.0 | ISC (`LICENSE-d3`) |
| `topojson-client-3.1.0.min.js` | topojson-client 3.1.0 | ISC (`LICENSE-topojson-client`) |
| `archivo-5.3.1-latin-wght.woff2` | Archivo 5.3.1 variable font, latin (`@fontsource-variable/archivo`); the site's typeface since the Dec 21 redesign | OFL-1.1 (`LICENSE-archivo`) |
| `archivo-5.3.1-latin-wdth.woff2` | The same Archivo 5.3.1 package's weight-and-width file (`files/archivo-latin-wdth-normal.woff2`); v5 uses it so the wordmark draws wide, as in the design mocks | OFL-1.1 (`LICENSE-archivo`) |
| `../v5/data/us_states.js`, county outlines in `../v5/data/state_*.js` | Boundaries from us-atlas 3.0.1 (Census cartographic boundary files), converted by `design/build_dashboard_data.py` | ISC (`LICENSE-us-atlas`) |

All are permissive and compatible with the project's Apache-2.0 license. List them in `docs/DISCLOSURES.md` when the real dashboard uses them.
