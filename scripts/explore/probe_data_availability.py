"""Checks which housing data sources HousingCast can actually get, and writes what it finds to a data inventory.

Before choosing a project direction, the team needs to know which data is really available: not
what a web page promises, but what can be downloaded, opened and used, for free and without an
account. This exploratory script tries each candidate source in turn. It downloads the file (or a
sample of a large one) into a scratch folder outside the repository, opens it, counts the rows for
Arizona and for one thin-data comparison state (New Mexico), and records the finest level of detail
it holds (state, county, city, project, parcel). Files the project already downloads are opened from
data/raw/ instead of being fetched again.

Each source ends at a verification level:
    1 found    described on the web only (from a page we read, or a page the script reached)
    2 fetched  downloaded or already held, opened, and checked for coverage and vintage
    3 cleared  level 2, plus explicit licence terms and an automated download that worked here

The results go to one CSV row per source. The script is exploratory: it is not part of the model,
and neither scripts/get_data.sh nor the tests call it. Nothing it downloads enters the repository.

Run from the repository root:
    python3 scripts/explore/probe_data_availability.py              # try every source online
    python3 scripts/explore/probe_data_availability.py --offline    # held files and web notes only
"""

import argparse
import csv
import datetime
import io
import json
import os
import socket

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, "data", "raw")
SCRATCH = os.path.expanduser("~/housingcast_scratch")
OUT = os.path.join(ROOT, "planning", "plan_v5", "notes", "2026-11-15_data_inventory.csv")

# Arizona is the study state; New Mexico is the thin-data comparison state (fewer permit-issuing
# places, a neighbour with similar building types), used to show the method can run on less data.
STATE_FIPS = {"AZ": "04", "NM": "35"}

# A large file is sampled, not downloaded whole: enough to open it and see its fields. Spreadsheets
# and PDFs cannot be opened from a partial file, so they are downloaded whole, up to a larger cap.
SAMPLE_BYTES = 5_000_000
WHOLE_FILE_BYTES = 150_000_000
WHOLE_FILE_PARSERS = ("xlsx", "pdf")
TIMEOUT = 20

COLUMNS = [
    "name", "publisher", "url", "need served", "geography", "finest level of detail", "vintage", "format",
    "size", "key fields", "Arizona rows", "comparison-state rows", "access", "licence", "level reached",
    "blocker", "access date", "probed from",
]

# --- The candidate sources ---
# One entry per source. "fetch" says how the script gets it: "held" opens a file already in data/raw/,
# "document" checks a report already saved in docs/references, "file" downloads a data file, "page"
# reaches a web page that describes the data (level 1 at most, because a page is not the data), and
# "none" means there is nothing free to fetch. "parser" says how
# the file is opened. "web_note" records what a person (or Claude) confirmed by reading the source's
# page, with the date, so a source the script cannot reach still carries its level 1 evidence;
# "read_in_full" marks a file or text that was read whole on the web, which counts as level 2.

DATASETS = [
    # Production baseline.
    {"name": "Building Permits Survey, places, annual", "publisher": "U.S. Census Bureau",
     "url": "https://www2.census.gov/econ/bps/Place/West%20Region/we2025a.txt",
     "need": "baseline permits by structure type (1, 2, 3-4, 5+ units) and city", "fetch": "held",
     "held": "census_bps/we2025a.txt", "parser": "bps", "geography": "permit-issuing places",
     "finest": "city", "vintage": "2010-2025 annual (held: West, Midwest, Northeast)",
     "access": "free-keyless-automatable", "licence": "Public domain (U.S. federal government work)",
     "licence_explicit": True},
    {"name": "Building Permits Survey, counties, annual", "publisher": "U.S. Census Bureau",
     "url": "https://www2.census.gov/econ/bps/County/co2024a.txt",
     "need": "baseline permits by structure type and county, every state (national default mode)",
     "fetch": "file", "parser": "bps", "geography": "all U.S. counties", "finest": "county",
     "vintage": "annual (2024 checked)", "access": "free-keyless-automatable", "read_in_full": True,
     "licence": "Public domain (U.S. federal government work)", "licence_explicit": True,
     "web_note": "2026-11-15: file read on the web; 15 Arizona county rows with units and value by "
                 "structure type (for example Coconino 2024: 331 one-unit, 18 two-unit, 354 5+ units)."},
    {"name": "Building Permits Survey reported construction value", "publisher": "U.S. Census Bureau",
     "url": "https://www2.census.gov/econ/bps/Place/West%20Region/we2025a.txt",
     "need": "local construction cost signal per unit, by structure type", "fetch": "held",
     "held": "census_bps/we2025a.txt", "parser": "bps_value", "geography": "permit-issuing places",
     "finest": "city", "vintage": "2010-2025 annual", "access": "free-keyless-automatable",
     "licence": "Public domain (U.S. federal government work)", "licence_explicit": True},
    {"name": "Survey of Construction public-use microdata", "publisher": "U.S. Census Bureau",
     "url": "https://www.census.gov/construction/chars/xls/soc25.xlsx",
     "need": "square footage and sales price of new single-family homes (cost and price per square foot)",
     "fetch": "file", "parser": "xlsx", "geography": "Census region (to confirm in the variables guide)",
     "finest": "house (sampled, no address)", "vintage": "1999-2025 annual", "access": "free-keyless-automatable",
     "licence": "to confirm",
     "web_note": "2026-11-15: microdata page read; annual files 1999-2025 (xlsx from 2020) at direct links "
                 "such as xls/soc25.xlsx, no account mentioned; sales price and square feet are top- and "
                 "bottom-coded; single-family only."},
    {"name": "Characteristics of New Housing", "publisher": "U.S. Census Bureau",
     "url": "https://www.census.gov/construction/chars/",
     "need": "national and regional size and price of new homes", "fetch": "page", "geography": "U.S. and region",
     "finest": "region", "vintage": "annual to 2025", "access": "free-keyless-automatable", "licence": "to confirm",
     "web_note": "2026-11-15: page read; national annual tables, many characteristics by region only."},
    # Revenue and demand.
    {"name": "American Community Survey 5-year (rents, values, units in structure)", "publisher": "U.S. Census Bureau",
     "url": "https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/",
     "need": "rents, home values and single-family housing counts by city and county", "fetch": "held",
     "held": "census_acs/acs5_2024_places_az_ca_mn_or_counties_az.csv", "parser": "acs",
     "geography": "places (AZ, CA, MN, OR) and Arizona counties", "finest": "city",
     "vintage": "2020-2024 5-year", "access": "free-keyless-automatable",
     "licence": "Public domain (U.S. federal government work)", "licence_explicit": True},
    {"name": "HUD Fair Market Rents", "publisher": "U.S. Department of Housing and Urban Development",
     "url": "https://www.huduser.gov/portal/datasets/fmr.html", "need": "rent by bedroom count, every county",
     "fetch": "page", "geography": "metro areas and nonmetro counties; ZIP (Small Area FMRs)", "finest": "ZIP",
     "vintage": "FY2000-FY2027", "access": "free-keyless-automatable (files); account and token (API)",
     "licence": "to confirm",
     "web_note": "2026-11-15: page read; county-level XLSX files FY2000-FY2027; the API needs an account "
                 "token, the spreadsheet downloads do not appear to."},
    {"name": "FHFA House Price Index", "publisher": "Federal Housing Finance Agency",
     "url": "https://www.fhfa.gov/data/hpi/datasets", "need": "house price trend for the five-year baseline",
     "fetch": "page", "geography": "U.S. to census tract (county and tract annual only)", "finest": "census tract",
     "vintage": "1975 onward (varies by file)", "access": "free-keyless-automatable", "licence": "to confirm",
     "web_note": "2026-11-15: page read; CSV, TXT and XLSX files by state, metro, county, ZIP and tract; "
                 "no licence terms stated on the page."},
    # Costs and financing.
    {"name": "BLS Quarterly Census of Employment and Wages, construction",
     "publisher": "U.S. Bureau of Labor Statistics",
     "url": "https://data.bls.gov/cew/data/api/2024/a/area/04013.csv",
     "need": "construction wages by county (labour cost signal)", "fetch": "file", "parser": "csv",
     "geography": "counties", "finest": "county", "vintage": "annual (2024 tried)",
     "access": "free-keyless (the site disallows automated fetching; check BLS terms before scripting)",
     "licence": "Public domain (U.S. federal government work)", "licence_explicit": True,
     "web_note": "2026-11-15: web reader refused by the site's robots rules; not read."},
    {"name": "BLS Producer Price Index, construction materials", "publisher": "U.S. Bureau of Labor Statistics",
     "url": "https://download.bls.gov/pub/time.series/wp/wp.series", "need": "materials cost trend",
     "fetch": "file", "parser": "text", "geography": "U.S.", "finest": "national", "vintage": "monthly",
     "access": "free-keyless-automatable", "licence": "Public domain (U.S. federal government work)",
     "licence_explicit": True},
    {"name": "Freddie Mac Primary Mortgage Market Survey", "publisher": "Freddie Mac",
     "url": "https://www.freddiemac.com/pmms/docs/historicalweeklydata.xlsx",
     "need": "mortgage rates for financing sensitivity", "fetch": "file", "parser": "xlsx", "geography": "U.S.",
     "finest": "national", "vintage": "weekly since 1971", "access": "free-keyless-automatable",
     "licence": "Use allowed with attribution; alteration prohibited (page footer); full terms to confirm",
     "web_note": "2026-11-15: page read; historical weekly XLSX linked; attribution required."},
    {"name": "RSMeans construction cost data", "publisher": "Gordian", "url": "https://www.rsmeans.com/",
     "need": "construction cost per square foot by building type and city", "fetch": "none",
     "geography": "cities", "finest": "city", "vintage": "annual", "access": "paid",
     "licence": "Commercial licence; cannot be passed on to users free (fails the free-data guidance)",
     "web_note": "Known paid product; not fetched."},
    # Arizona local.
    {"name": "Mesa building permits (ADU candidates)", "publisher": "City of Mesa",
     "url": "https://data.mesaaz.gov/resource/m2kk-w2hz.json", "need": "Arizona ADU outcomes (permit level)",
     "fetch": "held", "held": "az_city_permits/mesa_adu_candidates.csv", "parser": "permits",
     "geography": "City of Mesa", "finest": "permit", "vintage": "2003-2026", "access": "free-keyless-automatable",
     "licence": "to confirm"},
    {"name": "Tempe building permits (ADU candidates)", "publisher": "City of Tempe",
     "url": "https://services.arcgis.com/lQySeXwbBg53XWDi/arcgis/rest/services/building_permits/FeatureServer/0",
     "need": "Arizona ADU outcomes (permit level)", "fetch": "held", "held": "az_city_permits/tempe_adu_candidates.csv",
     "parser": "permits", "geography": "City of Tempe", "finest": "permit", "vintage": "2019-2026",
     "access": "free-keyless-automatable", "licence": "to confirm"},
    {"name": "Phoenix building permits", "publisher": "City of Phoenix", "url": "https://www.phoenixopendata.com/",
     "need": "Arizona ADU and small multi-unit outcomes", "fetch": "page", "geography": "City of Phoenix",
     "finest": "permit (to confirm)", "vintage": "to confirm", "access": "to confirm", "licence": "to confirm"},
    {"name": "Tucson building permits", "publisher": "City of Tucson", "url": "https://gisdata.tucsonaz.gov/",
     "need": "Arizona ADU and small multi-unit outcomes", "fetch": "page", "geography": "City of Tucson",
     "finest": "permit (to confirm)", "vintage": "to confirm", "access": "to confirm", "licence": "to confirm"},
    {"name": "Queen Creek building permits", "publisher": "Town of Queen Creek", "url": "https://www.queencreekaz.gov/",
     "need": "Arizona ADU outcomes", "fetch": "page", "geography": "Town of Queen Creek", "finest": "to confirm",
     "vintage": "to confirm", "access": "to confirm (records requested earlier)", "licence": "to confirm"},
    {"name": "Maricopa County assessor parcels", "publisher": "Maricopa County",
     "url": "https://data-maricopa.opendata.arcgis.com/", "need": "single-family lots eligible for ADUs and 2-6 units",
     "fetch": "page", "geography": "Maricopa County", "finest": "parcel", "vintage": "to confirm",
     "access": "to confirm", "licence": "to confirm"},
    {"name": "Pima County parcels", "publisher": "Pima County", "url": "https://gis.pima.gov/",
     "need": "single-family lots eligible for ADUs and 2-6 units", "fetch": "page", "geography": "Pima County",
     "finest": "parcel", "vintage": "to confirm", "access": "to confirm", "licence": "to confirm"},
    {"name": "City development fee schedules (Phoenix, Tucson, Mesa)", "publisher": "Each city",
     "url": "https://www.phoenix.gov/", "need": "local fees per unit (sensitivity beside the fixed $50,000)",
     "fetch": "none", "geography": "cities", "finest": "city", "vintage": "current", "access": "manual (PDF schedules)",
     "licence": "Public records; reuse terms to confirm",
     "web_note": "Published as PDF schedules on each city's site; collection would be manual."},
    {"name": "Arizona statute: ADUs (A.R.S. 9-461.18)", "publisher": "Arizona Legislature",
     "url": "https://www.azleg.gov/ars/9/00461-18.htm", "need": "baseline law for the ADU scenario",
     "fetch": "file", "parser": "html", "geography": "Arizona", "finest": "state law", "vintage": "current",
     "access": "free-keyless-automatable", "licence": "Public law", "read_in_full": True,
     "web_note": "2026-11-15: statute text read on the web: cities over 75,000; one attached and one detached "
                 "ADU per single-family lot; up to 75% of the main home or 1,000 sq ft; no added parking; no "
                 "owner-occupancy rule; rear and side setbacks capped at 5 ft; rules due Jan 1, 2025."},
    {"name": "Arizona statute: middle housing (A.R.S. 9-462.13)", "publisher": "Arizona Legislature",
     "url": "https://www.azleg.gov/ars/9/00462-13.htm", "need": "baseline law for the missing middle scenario",
     "fetch": "file", "parser": "html", "geography": "Arizona", "finest": "state law", "vintage": "current",
     "access": "free-keyless-automatable", "licence": "Public law", "read_in_full": True,
     "web_note": "2026-11-15: statute text read on the web: cities of 75,000 or more; duplexes to fourplexes "
                 "and townhouses on single-family lots within one mile of the central business district and "
                 "in at least 20% of new developments over ten acres; no more than one parking space per "
                 "unit; no commercial building code or sprinklers; no owner-occupancy rule; due Jan 1, 2026."},
    {"name": "Arizona city and town data", "publisher": "League of Arizona Cities and Towns",
     "url": "https://www.azleague.org/199/Arizona-City-Town-Data", "need": "city size, finances and services",
     "fetch": "held", "held": "league_city_town/city_and_town_data.xlsx", "parser": "xlsx",
     "geography": "Arizona cities and towns", "finest": "city", "vintage": "current edition",
     "access": "free-keyless-automatable", "licence": "No licence stated; derived values only until confirmed"},
    {"name": "Census Gazetteer, Arizona places", "publisher": "U.S. Census Bureau",
     "url": "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/",
     "need": "city locations and land area", "fetch": "held", "held": "census_gazetteer/2024_gaz_place_04.txt",
     "parser": "gazetteer", "geography": "Arizona places", "finest": "city", "vintage": "2024",
     "access": "free-keyless-automatable", "licence": "Public domain (U.S. federal government work)",
     "licence_explicit": True},
    # Zoning.
    {"name": "National Zoning Atlas", "publisher": "National Zoning Atlas", "url": "https://www.zoningatlas.org/",
     "need": "where 2-6 units and ADUs are allowed today", "fetch": "page", "geography": "participating states",
     "finest": "zoning district", "vintage": "varies", "access": "to confirm", "licence": "to confirm",
     "web_note": "2026-11-15: home page read; states named: VA, DE, NH, RI, MA, TX metros; Arizona not mentioned."},
    # Outcomes after past reforms.
    {"name": "Portland middle housing outcomes (reports R8-R10)", "publisher": "City of Portland",
     "url": "https://www.portland.gov/bps/planning/rip2/news/2025/2/4/portland-sees-significant-production-middle-housing-resulting",
     "need": "observed uptake after legalising 2-6 units (city totals by type and year)", "fetch": "document",
     "held": "oregon/portland-middle-housing-progress-report-2018-2024.pdf",
     "geography": "Portland", "finest": "city totals by housing type (reports)", "vintage": "2018-mid 2024",
     "access": "free (PDF reports held in docs/references)", "licence": "Public reports; quote with citation",
     "web_note": "Held as reference PDFs R8-R10; R8 p2: over 1,400 ADU and middle housing units permitted "
                 "Aug 2021-Jun 2024. Underlying permit data not yet located."},
    {"name": "Portland building permits (open data)", "publisher": "City of Portland",
     "url": "https://www.portland.gov/", "need": "project-level outcomes and sale prices after reform",
     "fetch": "page", "geography": "Portland", "finest": "permit (to confirm)", "vintage": "to confirm",
     "access": "to confirm", "licence": "to confirm"},
    {"name": "Minneapolis permits (open data)", "publisher": "City of Minneapolis",
     "url": "https://opendata.minneapolismn.gov/", "need": "observed uptake after allowing triplexes",
     "fetch": "page", "geography": "Minneapolis", "finest": "permit (to confirm)", "vintage": "to confirm",
     "access": "to confirm", "licence": "to confirm",
     "web_note": "Reference R2 p5: 65 duplexes and 20 triplexes approved Jan 2020-Jun 2022 (city figures)."},
    {"name": "California Housing Element Annual Progress Report data", "publisher": "California HCD",
     "url": "https://data.ca.gov/dataset/81b0841f-2802-403e-b48e-2ef4b751f77c/resource/fe505d9b-8c36-42ba-ba30-08bc4f34e022/download/tablea2.csv",
     "need": "observed ADU and small multi-unit permits by jurisdiction after reform",
     "fetch": "file", "parser": "apr", "geography": "California jurisdictions", "finest": "address or parcel (per the page)",
     "vintage": "2018-2022 stated coverage; updated Oct 2026", "access": "free-keyless (CSV per table)",
     "licence": "Licence not specified; page says no restrictions on public use",
     "web_note": "2026-11-15: dataset page read; 12 CSV tables (A to L) with data dictionaries; granularity "
                 "listed as street address and parcel number; the table A2 download redirected off-site and "
                 "was not read, so its columns are unconfirmed."},
    {"name": "Oregon HB 2001 implementation list", "publisher": "Oregon DLCD", "url": "https://www.oregon.gov/lcd/",
     "need": "which Oregon cities adopted middle housing rules, and when", "fetch": "page",
     "geography": "Oregon cities", "finest": "city", "vintage": "to confirm", "access": "to confirm",
     "licence": "to confirm"},
    {"name": "Houston permits and small-lot data", "publisher": "City of Houston", "url": "https://data.houstontx.gov/",
     "need": "outcomes after minimum lot size reform", "fetch": "page", "geography": "Houston",
     "finest": "to confirm", "vintage": "to confirm", "access": "to confirm", "licence": "to confirm",
     "web_note": "Reference R28 p1: nearly 80,000 houses built on small lots (secondary figure)."},
    {"name": "Building Permits Survey places: reform cities before and after", "publisher": "U.S. Census Bureau",
     "url": "https://www2.census.gov/econ/bps/Place/",
     "need": "outcomes after past reforms from data already held (Portland 2021, Minneapolis 2020)",
     "fetch": "held_series", "parser": "reform_cities", "geography": "permit-issuing places",
     "finest": "city, by structure type", "vintage": "2015-2025", "access": "free-keyless-automatable",
     "licence": "Public domain (U.S. federal government work)", "licence_explicit": True},
    # Comparables.
    {"name": "Sale prices of new middle housing (Portland)", "publisher": "City of Portland (via R8-R9)",
     "url": "https://www.portland.gov/", "need": "comparables for small multi-unit buildings", "fetch": "document",
     "held": "oregon/portland-middle-housing-production-news.pdf",
     "geography": "Portland", "finest": "average by housing type (report)", "vintage": "2023-24",
     "access": "free (report figures only)", "licence": "Public reports; quote with citation",
     "web_note": "R8 p3: new middle housing averaged $250,000-$300,000 less than new single detached houses. "
                 "No free unit-level comparables source found yet."},
    # Transit (only if the transit scenario is chosen).
    {"name": "GTFS feeds and the National Transit Map", "publisher": "Transit agencies; U.S. DOT",
     "url": "https://www.transit.dot.gov/", "need": "major transit stops (transit scenario only)", "fetch": "page",
     "geography": "agencies", "finest": "stop", "vintage": "current", "access": "to confirm", "licence": "to confirm"},
    # The existing tool other teams may imitate.
    {"name": "Terner Labs Housing Policy Simulator (dashboard outputs)", "publisher": "Terner Labs",
     "url": "https://housing-policy-simulator-viz.ternerlabs.org/sandiego/baseline/status_quo/total_count/#dashboard",
     "need": "outside check of our estimates (covers Tucson)", "fetch": "page",
     "geography": "cities (parcel model summed citywide)", "finest": "parcel (in the model); city (dashboard)",
     "vintage": "to confirm", "access": "free (dashboard CSV and PNG downloads)", "licence": "to confirm",
     "web_note": "2026-11-15: page read; scenarios Status Quo, Missing Middle, Transit Upzoning, Parking "
                 "Reduction, Fee Reduction, All Combined; expected units per year = optimal units x "
                 "probability of development; compares San Diego, Tucson and Denver."},
    # Evidence gap: not a dataset.
    {"name": "Estimates of housing supply response to cost (elasticity)", "publisher": "Research literature",
     "url": "", "need": "turning a cost change into a change in permits", "fetch": "none", "geography": "varies",
     "finest": "metro (typical)", "vintage": "varies", "access": "to search", "licence": "Cite as references",
     "web_note": "2026-11-17: found Saiz (2010) Table VI (Phoenix 1.61, Tucson 1.42, Albuquerque 2.11) and "
                 "Baum-Snow and Han (2024), about 0.3 for units; see notes/2026-11-17_data_search.md."},
    # Added after the November 17 web search (notes/2026-11-17_data_search.md).
    {"name": "Saiz (2010) supply elasticities by metro area, Table VI", "publisher": "Quarterly Journal of Economics",
     "url": "https://www.almendron.com/tribuna/wp-content/uploads/2017/07/the-quarterly-journal-of-economics-2010-saiz-1253-96.pdf",
     "need": "supply response range by metro (R31)", "fetch": "none", "geography": "95 metro areas",
     "finest": "metro", "vintage": "2010 (1970-2000 data)", "access": "published table",
     "licence": "Journal article; values cited, not redistributed", "read_in_full": True,
     "web_note": "2026-11-17: Table VI p.1283 read: Phoenix-Mesa 1.61, Tucson 1.42, Albuquerque 2.11; "
                 "weighted average 1.75. Read from a third-party copy: a person checks the journal (D-112)."},
    {"name": "Baum-Snow and Han (2024) replication package", "publisher": "Harvard Dataverse",
     "url": "https://dataverse.harvard.edu/api/datasets/:persistentId/?persistentId=doi:10.7910/DVN/LFGAAW",
     "need": "neighbourhood supply elasticities (R32)",
     "fetch": "file", "parser": "dataverse", "geography": "census tracts (to confirm)", "finest": "tract (to confirm)",
     "vintage": "2023", "access": "free-keyless-automatable (about 20 GB in total)", "licence": "CC0 1.0 (public domain)",
     "licence_explicit": True,
     "web_note": "2026-11-17: 48 files, CC0; the readme says all outputs for the paper's tables and figures are "
                 "included (inside analyze_replication.zipx, 180 MB); tract estimates to confirm."},
    {"name": "FHFA residential land prices (counties, ZIP codes, tracts)",
     "publisher": "Federal Housing Finance Agency",
     "url": "https://www.fhfa.gov/document/land-prices_2024_20_june.xlsx",
     "need": "land cost in the pro forma; surface parking cost", "fetch": "file", "parser": "xlsx",
     "geography": "counties, ZIP codes, tracts", "finest": "tract", "vintage": "June 2024 file",
     "access": "free-keyless-automatable", "licence": "No licence stated; experimental series",
     "web_note": "2026-11-17: research page read; XLSX files dated Oct 2020 and Jun 2024."},
    {"name": "Rider Levett Bucknall construction cost report, North America", "publisher": "Rider Levett Bucknall",
     "url": "https://www.rlb.com/wp-content/uploads/sites/4/2025/07/Q2-2025-QCR.pdf",
     "need": "construction cost per square foot by building type, Phoenix", "fetch": "file", "parser": "pdf",
     "geography": "17 U.S. cities", "finest": "city", "vintage": "quarterly",
     "access": "free PDF (no registration seen)", "licence": "to confirm",
     "web_note": "2026-11-17: page read; PDF linked; city tables not yet read."},
    {"name": "City of Phoenix impact fee schedules (effective 2025-06-23)", "publisher": "City of Phoenix",
     "url": "https://web-prod.phoenix.gov/content/dam/phoenix/pddsite/documents/impact-fees/2025-if-update/fee-schedules-by-land-use.pdf",
     "need": "local fees per home (sensitivity beside $50,000)", "fetch": "none", "geography": "Phoenix service areas",
     "finest": "service area", "vintage": "2025", "access": "manual (PDF)", "licence": "Public record",
     "read_in_full": True,
     "web_note": "2026-11-17: read: single-family $5,806 to $34,907; multifamily $2,534 to $17,084 per home."},
    {"name": "Maricopa County Assessor data downloads", "publisher": "Maricopa County Assessor",
     "url": "https://mcassessor.maricopa.gov/faq/data_sales/", "need": "eligible single-family lots, lot sizes",
     "fetch": "page", "geography": "Maricopa County", "finest": "parcel", "vintage": "current",
     "access": "free (commercial users file a public-records form)", "licence": "No licence stated; data 'as is'",
     "web_note": "2026-11-17: FAQ read: all downloads free; fields not listed."},
    {"name": "Seattle permits creating or demolishing homes, since 1990", "publisher": "City of Seattle",
     "url": "https://data-seattlecitygis.opendata.arcgis.com/api/download/v1/items/b15bb712fa0a4f4c9862a78e6d7da513/csv?layers=0",
     "need": "project-level outcomes after Seattle's 2019 ADU reform", "fetch": "file", "parser": "csv",
     "geography": "Seattle", "finest": "permit", "vintage": "1990 to the latest quarter",
     "access": "free-keyless-automatable", "licence": "Open Data Commons PDDL (public domain)",
     "licence_explicit": True,
     "web_note": "2026-11-17: data.gov listing read: units added or removed by housing type, per permit."},
    {"name": "Metropolitan Council residential permits (Twin Cities)", "publisher": "Metropolitan Council",
     "url": "https://gisdata.mn.gov/id/dataset/us-mn-state-metc-econ-residential-building-permts",
     "need": "Minneapolis outcomes after the 2040 plan", "fetch": "page", "geography": "Twin Cities communities",
     "finest": "community (to confirm)", "vintage": "to confirm", "access": "to confirm", "licence": "to confirm",
     "web_note": "2026-11-17: found in search; not read."},
    {"name": "New Mexico ADU law (HB 17, 2026)", "publisher": "New Mexico Legislature",
     "url": "https://www.nmlegis.gov/sessions/26%20Regular/bills/house/HB0017.HTML",
     "need": "New Mexico's current law for the baseline", "fetch": "none", "geography": "New Mexico",
     "finest": "state law", "vintage": "2026", "access": "free", "licence": "Public law",
     "web_note": "2026-11-17: HB 17 failed (postponed indefinitely); HB 554 (2025) outcome not checked."},
]


# --- Fetching ---
# Downloads go to the scratch folder only, never into the repository.


def fetch(entry, offline):
    """Download a source, or a sample of it, into the scratch folder.

    Uses Python's own urllib, so the probe needs no extra packages.

    Returns:
        A pair (content bytes or None, blocker text or "").
    """
    if offline:
        return None, "not tried (offline run)"
    import urllib.error
    import urllib.request
    request = urllib.request.Request(entry["url"], headers={"User-Agent": "HousingCast data probe (research)"})
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
            limit = WHOLE_FILE_BYTES if entry.get("parser") in WHOLE_FILE_PARSERS else SAMPLE_BYTES
            content = response.read(limit)
    except urllib.error.HTTPError as error:
        return None, f"HTTP {error.code}"
    except Exception as error:  # Any network failure is recorded as the blocker, not raised.
        reason = str(error)
        if "403" in reason or "Tunnel connection failed" in reason:
            reason = "refused by this machine's network allowlist (proxy 403)"
        return None, reason[:160]
    if content.startswith(b'{"message"') and b"Pending" in content:
        # ArcGIS Hub builds some exports on request; the file is ready a few minutes later.
        return None, "export being generated by the site; run the probe again in a few minutes"
    folder = os.path.join(SCRATCH, slug(entry["name"]))
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, os.path.basename(entry["url"].split("?")[0]) or "page.html"), "wb") as out:
        out.write(content)
    return content, ""


def slug(name):
    """Turn a dataset name into a safe folder name."""
    return "".join(c if c.isalnum() else "_" for c in name.lower()).strip("_")[:60]


# --- Opening ---
# Each parser returns the format, key fields, and row counts for Arizona and New Mexico. A row count
# of "n/a" means the source covers only one place, so a state count would mean nothing.


def inspect(entry, content):
    """Open a downloaded or held file and describe what it holds.

    Returns:
        A dict with "format", "fields", "az" and "nm".
    """
    parser = entry.get("parser", "")
    text = content.decode("latin-1", errors="replace")
    if parser in ("bps", "bps_value"):
        return inspect_bps(text, parser == "bps_value")
    if parser == "acs":
        rows = list(csv.DictReader(io.StringIO(text)))
        return {"format": "CSV", "fields": "population, income, tenure, units in structure, median rent, median value",
                "az": sum(r["STUSAB"] == "AZ" for r in rows), "nm": sum(r["STUSAB"] == "NM" for r in rows)}
    if parser == "gazetteer":
        rows = [line.split("\t") for line in text.splitlines()[1:] if line.strip()]
        return {"format": "TXT (tab)", "fields": "place ID, name, land area, latitude, longitude",
                "az": sum(r[0] == "AZ" for r in rows), "nm": sum(r[0] == "NM" for r in rows)}
    if parser == "permits":
        rows = list(csv.DictReader(io.StringIO(text)))
        return {"format": "CSV", "fields": ", ".join(rows[0].keys()) if rows else "", "az": len(rows), "nm": "n/a"}
    if parser == "csv":
        rows = list(csv.DictReader(io.StringIO(text)))
        return {"format": "CSV", "fields": ", ".join(list(rows[0].keys())[:8]) if rows else "", "az": len(rows),
                "nm": "not fetched"}
    if parser == "xlsx":
        import openpyxl
        book = openpyxl.load_workbook(io.BytesIO(content), read_only=True)
        sheets = ", ".join(f"{s.title} ({s.max_row} rows)" for s in book.worksheets)
        return {"format": "XLSX", "fields": sheets, "az": "n/a", "nm": "n/a"}
    if parser == "json":
        records = json.loads(text)
        return {"format": "JSON", "fields": ", ".join(records[0].keys()) if records else "", "az": len(records),
                "nm": "n/a"}
    if parser == "apr":
        rows = list(csv.DictReader(io.StringIO(text)))
        return {"format": "CSV (sampled)", "fields": ", ".join(list(rows[0].keys())[:25]) if rows else "",
                "az": "n/a", "nm": "n/a"}
    if parser == "pdf":
        if not content.startswith(b"%PDF"):
            raise ValueError("not a PDF")
        return {"format": "PDF", "fields": "PDF report (sampled); tables to read by hand", "az": "n/a", "nm": "n/a"}
    if parser == "dataverse":
        files = json.loads(text)["data"]["latestVersion"]["files"]
        names = ", ".join(f["dataFile"]["filename"] for f in files[:6])
        return {"format": "JSON (file list)", "fields": f"{len(files)} files, e.g. {names}", "az": "n/a", "nm": "n/a"}
    if parser == "html":
        return {"format": "HTML", "fields": f"{len(text):,} characters of statute text", "az": "n/a", "nm": "n/a"}
    return {"format": "text", "fields": text.splitlines()[0][:80] if text else "", "az": "n/a", "nm": "n/a"}


def inspect_bps(text, with_value):
    """Count Arizona and New Mexico rows in a Building Permits Survey file, with units by structure type.

    The files have two header rows, then one row per place or county. Columns repeat as buildings,
    units and value for 1-unit, 2-unit, 3-4 unit and 5+ unit buildings. Place files carry place
    codes and names in extra columns, so the structure-type columns are counted from the right.
    """
    rows = list(csv.reader(io.StringIO(text)))[2:]
    rows = [r for r in rows if len(r) > 20]
    az = [r for r in rows if r[1].strip() == STATE_FIPS["AZ"]]
    nm = [r for r in rows if r[1].strip() == STATE_FIPS["NM"]]
    # The first 12 numeric columns from the right hold the "reported" (imputed) groups; the 12 before
    # them hold buildings, units and value for 1, 2, 3-4 and 5+ units.
    fields = "buildings, units and value by structure type (1, 2, 3-4, 5+ units)"
    if with_value and az:
        totals = []
        for i, label in enumerate(("1-unit", "2-unit", "3-4 unit", "5+ unit")):
            units = sum(float(r[-24 + 3 * i + 1] or 0) for r in az)
            value = sum(float(r[-24 + 3 * i + 2] or 0) for r in az)
            totals.append(f"{label} ${value / units:,.0f}/unit" if units else f"{label} n/a")
        fields = "Arizona average reported value: " + "; ".join(totals)
    return {"format": "TXT (CSV)", "fields": fields, "az": len(az), "nm": len(nm)}


REFORM_CITIES = {("41", "Portland"): "Portland (reform Aug 2021)", ("27", "Minneapolis"): "Minneapolis (reform 2020)"}


def reform_cities():
    """Read units in 2-4 unit buildings by year for cities that legalised middle housing, from held place files.

    This tests whether the Census permit counts we already hold can show what happened after a reform.
    Townhouses, and many plexes and ADUs, are counted as one-unit buildings, so the 2-4 unit count may
    miss most of a reform's effect; the result is reported as found, for the team to judge.
    """
    folder = os.path.join(RAW, "census_bps")
    series = {label: {} for label in REFORM_CITIES.values()}
    for name in sorted(os.listdir(folder)):
        if not (name.endswith("a.txt") and name[2:6].isdigit()):
            continue
        year = int(name[2:6])
        with open(os.path.join(folder, name), encoding="latin-1") as source:
            for fields in list(csv.reader(source))[2:]:
                key = (fields[1].strip(), fields[16].strip()) if len(fields) > 28 else None
                if key in REFORM_CITIES:
                    # Columns 21 and 24 hold units in 2-unit and 3-4 unit buildings; 18 holds one-unit units.
                    two_to_four = int(float(fields[21] or 0)) + int(float(fields[24] or 0))
                    series[REFORM_CITIES[key]][year] = (two_to_four, int(float(fields[18] or 0)))
    text = []
    for label, years in series.items():
        recent = [f"{y}: {v[0]} (1-unit {v[1]})" for y, v in sorted(years.items()) if y >= 2018]
        text.append(f"{label}, units in 2-4 unit buildings by year: " + "; ".join(recent))
    return {"format": "TXT (CSV)", "fields": " | ".join(text), "az": "n/a", "nm": "n/a"}


# --- Grading ---


def grade(entry, opened, fetched_online, page_reached):
    """Decide the verification level a source reached, from what the script managed to do."""
    if opened:
        if fetched_online and entry.get("licence_explicit"):
            return "3 cleared"
        return "2 fetched"
    if entry.get("read_in_full"):
        # The file or text itself was read with a web reader, though this script could not download it.
        return "2 fetched (read on the web)"
    if entry.get("web_note") or page_reached:
        return "1 found"
    return "not reached"


def probe(entry, offline, where):
    """Try one source and return its inventory row."""
    content, blocker, fetched_online, page_reached = None, "", False, False
    if entry["fetch"] == "document":
        # A report already saved in docs/references: its figures were read by hand, so it counts as
        # fetched for the figures it reports, not as a machine-readable dataset.
        path = os.path.join(ROOT, "docs", "references", entry["held"])
        opened = os.path.exists(path)
        return row(entry, {"format": "PDF report", "fields": entry.get("web_note", ""), "az": "n/a", "nm": "n/a"},
                   os.path.getsize(path) if opened else 0, "2 fetched (report figures)" if opened else "1 found",
                   "" if opened else "reference PDF not saved locally", where)
    if entry["fetch"] == "held_series":
        details = reform_cities()
        return row(entry, details, 0, "2 fetched", "", where)
    if entry["fetch"] == "held":
        path = os.path.join(RAW, entry["held"])
        if os.path.exists(path):
            with open(path, "rb") as held:
                content = held.read()
        else:
            blocker = "held file missing; run scripts/get_data.sh"
    elif entry["fetch"] in ("file", "page"):
        content, blocker = fetch(entry, offline)
        fetched_online = content is not None
        if entry["fetch"] == "page" and content is not None:
            # A page that answers shows the source exists, but a page is not the data.
            content, blocker, page_reached = None, "page reached; data file not yet identified", True
    else:
        blocker = "no free download" if entry["access"] in ("paid", "manual (PDF schedules)") else ""

    opened, details = False, {"format": "", "fields": "", "az": "", "nm": ""}
    if content is not None:
        try:
            details = inspect(entry, content)
            opened = True
        except Exception as error:  # A file that will not open is recorded, not raised.
            blocker = f"downloaded but could not be opened: {str(error)[:100]}"

    if not opened and not details["fields"]:
        details["fields"] = entry.get("web_note", "")
    level = grade(entry, opened, fetched_online, page_reached)
    return row(entry, details, len(content) if content else 0, level, blocker,
               where if entry["fetch"] != "none" else "web note only")


def row(entry, details, size, level, blocker, where):
    """Assemble one inventory row from a source's entry and what the probe found."""
    return {
        "name": entry["name"], "publisher": entry["publisher"], "url": entry["url"], "need served": entry["need"],
        "geography": entry["geography"], "finest level of detail": entry["finest"], "vintage": entry["vintage"],
        "format": details["format"], "size": f"{size:,} bytes" if size else "", "key fields": details["fields"],
        "Arizona rows": details["az"], "comparison-state rows": details["nm"], "access": entry["access"],
        "licence": entry["licence"], "level reached": level, "blocker": blocker,
        "access date": datetime.date.today().isoformat(), "probed from": where,
    }


def main():
    """Probe every source and write the inventory CSV."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--offline", action="store_true", help="open held files only; do not use the network")
    parser.add_argument("--where", default=socket.gethostname(), help="label for the machine running the probe")
    parser.add_argument("--out", default=OUT, help="where to write the inventory CSV")
    args = parser.parse_args()

    rows = [probe(entry, args.offline, args.where) for entry in DATASETS]
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", newline="") as out:
        writer = csv.DictWriter(out, fieldnames=COLUMNS)
        writer.writeheader()
        writer.writerows(rows)
    for row in rows:
        print(f"{row['level reached']:<12} {row['name'][:60]:<60} {row['blocker']}")


if __name__ == "__main__":
    main()
