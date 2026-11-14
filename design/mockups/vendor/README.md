# Vendored libraries and data for the mockups

Copied unchanged from npm (via cdn.jsdelivr.net) so the mockups work offline. They are also listed, with the same versions, in the root `package.json` and `package-lock.json`, so the SBOM and Dependabot can see them (D-078); a test checks the versions match. To update one: replace the file here (version in its name), then change `package.json`, run `npm install --package-lock-only --ignore-scripts`, and update this table.

| File | Package | License |
|---|---|---|
| `d3-7.9.0.min.js` | d3 7.9.0 | ISC (`LICENSE-d3`) |
| `topojson-client-3.1.0.min.js` | topojson-client 3.1.0 | ISC (`LICENSE-topojson-client`) |
| `web-llm-0.2.86.js` | @mlc-ai/web-llm 0.2.86 (`lib/index.js`, unchanged; SHA-256 `ae2642e73a4a9896c21efb3a067c4666446f8b49cbe2012f4b576f5d83d5f206`). Runs AI models in the browser; loaded only from this computer, never from a CDN (D-048) | Apache-2.0 (`LICENSE-web-llm`) |
| `../data/us_states.js`, `../data/az_counties.js` | Boundaries from us-atlas 3.0.1 (Census cartographic boundary files), converted by `design/build_mockup_data.py` | ISC (`LICENSE-us-atlas`) |

All are permissive and compatible with the project's Apache-2.0 license. List them in `docs/DISCLOSURES.md` when the real dashboard uses them.
