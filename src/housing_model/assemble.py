"""Assemble the three benchmark scenarios for each state, from the downloaded data (D-132 to D-138).

Background: notebooks/12_scenarios.ipynb explores and explains each step with its tables and findings
(D-124: numbers are explored in a notebook first). This module is the same computation, without the
displays, so the dashboard (design/export_scenarios.py) and tests can run it: the baseline by county,
the single-family homes each reform newly reaches, a new home's value, whether the typical ADU and 2-6
home building pays for itself, the added homes over five years, the cash value for the legislator and
the developer, and which inputs move the results. The arithmetic itself lives in scenarios.py and
projects.py, which are tested by hand-worked cases; this module reads data and applies them.

Generated from the notebook's code cells by scripts/explore/gen_assemble.py; regenerate it, do not edit
it by hand, so the notebook and the module cannot drift apart. tests/test_assemble.py checks they agree.
"""

import sys
from pathlib import Path

import numpy as np
import pandas as pd

from housing_model import baseline, fees, local_layer, parking, projects, revenue, scenarios, settings, simulation
from housing_model.ingest import ador_rates, fhfa_land, soc
from housing_model.ingest.census_permits import read_county_files, read_place_files

ROOT = Path(__file__).resolve().parents[2]

# The results build() returns, by the notebook's names for them.
RESULTS = ("res", "state", "roi", "exposure", "sensitivity", "STATES", "params", "MORTGAGE", "division_sale",
           "division_acs", "by_type", "SMALL_BUILDING_RATIO", "base", "fee_setting", "BASE_PATH", "BASE_LEVEL", "places", "packs", "DIVISION", "rev",
           "sim", "LARGEST", "INSIGHTS", "OTHER_BASE", "parking_table", "PARKING_SHARE")


def build(raw=None):
    """Run the scenarios for Arizona and New Mexico and return the tables the notebook shows.

    Args:
        raw: The folder of downloaded data; data/raw/ under the repository when None.

    Returns:
        A dict of the notebook's results, by the names in RESULTS: "res" (added homes by county and
        scenario), "state" (state totals), "roi" (the cash value by state and scenario), "exposure"
        (each county's inputs and whether projects pay), "sensitivity" (one input at a time), "sim"
        (each reform's simulation percentiles, D-161), "LARGEST" (how often each reform adds the most), "INSIGHTS" (the fee cut's cost per
        added unit across the runs and what moves each result, section 6a), and the
        inputs the dashboard shows.
    """
    RAW = Path(raw) if raw else ROOT / "data" / "raw"
    # --- 12. The scenarios: added units over five years, and what they are worth (Arizona) ---
    params = settings.load_parameters()
    packs = {abbr: settings.load_pack(abbr) for abbr in settings.states_in_scope()}
    STATES = {abbr: pack['state']['fips'] for (abbr, pack) in packs.items()}
    HORIZON = int(params['horizon_years']['value'])
    fee_setting = {abbr: next((r['settings'] for r in pack['reforms'] if r['type'] == 'fee_cut')) for (abbr, pack) in packs.items()}
    SAVING = {abbr: s['benchmark_fee'] * s['benchmark_cut'] for (abbr, s) in fee_setting.items()}
    ABSORBED = params['fee_cut_land_absorption']['value']
    BUILDER_SAVING = {abbr: s * (1 - ABSORBED) for (abbr, s) in SAVING.items()}
    FULL_BY = int(params['uptake_years_to_full_effect']['value'])
    ADU_NEW = params['adu_share_new_homes']['value']
    SOFT = params['soft_cost_share']['value']
    P = lambda name, key='value': params[name][key]
    (ADU_SQ_FT, SMALL_HOUSE_RATIO, NEW_HOME_SQ_FT) = (P('adu_size_square_feet'), P('adu_cost_ratio'), P('new_home_square_feet'))
    (OPERATING_ADU, PREMIUM_SHARE) = (P('operating_cost_single_home'), P('new_home_value_share_of_premium'))
    (MAX_CV, MIN_LOANS, TAX_FLAG) = (P('reliability_max_cv'), P('lender_min_loans'), P('tax_rate_flag_multiple'))
    every_state = read_county_files(RAW / 'census_bps_county', None, years=range(2021, 2026))
    (SMALL_BUILDING_RATIO, APARTMENT_RATIO) = ({}, {})
    for (abbr, fips) in STATES.items():
        r = projects.small_building_ratios(every_state, fips, kinds=('2', '3-4', '5+'))
        APARTMENT_RATIO[abbr] = r['5+']
        SMALL_BUILDING_RATIO[abbr] = {2: r['2'], **{h: r['3-4'] for h in (3, 4, 5, 6)}}
        print(abbr, 'small-building ratios:', round(r['2'], 2), round(r['3-4'], 2), r['from'])
    # --- 1. Baseline: housing units permitted over five years under current law, by county ---
    (base_rows, BASE_PATH, BASE_LEVEL, BASE_TYPE, TOTAL_RATIOS, OTHER_BASE) = ([], {}, {}, {}, {}, {})
    for abbr in STATES:
        result = baseline.for_state(abbr, RAW / 'census_bps_county')
        TOTAL_RATIOS[abbr] = result['total_ratios']
        OTHER_BASE.update({STATES[abbr] + c: v for (c, v) in (result['national_check_counties'] or {}).items()})
        county = pd.DataFrame(result['counties']).groupby('county_fips')[['horizon_low', 'horizon', 'horizon_high']].sum()
        county['state'] = abbr
        base_rows.append(county)
        for row in result['counties']:
            key = STATES[abbr] + row['county_fips']
            BASE_PATH[key] = [x + y for (x, y) in zip(BASE_PATH.get(key, [0.0] * HORIZON), row['path'])]
            BASE_LEVEL[key] = BASE_LEVEL.get(key, 0.0) + row['level']
            BASE_TYPE.setdefault(key, {})[row['type']] = row['horizon']
        statewide = sum((r['horizon'] for r in result['state']))
        print(f"{abbr}: method {result['choice']}; counties sum to {county['horizon'].sum():,.0f} homes over {HORIZON} years; the statewide series alone projects {statewide:,.0f} ({county['horizon'].sum() / statewide - 1:+.1%})")
    base = pd.concat(base_rows)
    base.index = base['state'].map(STATES) + base.index
    # --- 2. Single-family homes each reform newly reaches ---
    acs = pd.read_csv(RAW / 'census_acs' / 'acs5_2024_selected.csv', dtype=str)
    num = lambda frame, column: pd.to_numeric(frame[column], errors='coerce').where(lambda v: v >= 0)
    counties = acs[(acs['SUMLEVEL'] == '050') & acs['STUSAB'].isin(STATES)].copy()
    counties['fips'] = counties['GEO_ID'].str[-5:]
    counties = counties.set_index('fips')
    sf = (num(counties, 'B25024_E002') + num(counties, 'B25024_E003')).rename('single-family homes')
    places = acs[(acs['SUMLEVEL'] == '160') & acs['STUSAB'].isin(STATES)].copy()
    places = places[places['NAME'].str.contains(' (?:city|town|village),', regex=True)]
    places['key'] = places['STUSAB'] + '|' + places['NAME'].str.replace(' (city|town|village), .*$', '', regex=True).str.lower()
    places['population'] = num(places, 'B01003_E001')
    places['single-family homes'] = num(places, 'B25024_E002') + num(places, 'B25024_E003')
    bps = pd.DataFrame(read_place_files(RAW / 'census_bps', set(STATES.values()), years=[2025]))
    bps = bps[~bps['place'].str.contains('Unincorporated')].drop_duplicates(['state_fips', 'place'])
    bps['key'] = bps['state_fips'].map({v: k for (k, v) in STATES.items()}) + '|' + bps['place'].str.replace(' (city|town|village)$', '', regex=True).str.lower()
    places = places.merge(bps[['key', 'state_fips', 'county_fips']].drop_duplicates('key'), on='key', how='left')
    gaz = pd.concat([pd.read_csv(RAW / 'census_gazetteer' / f'2024_gaz_place_{fips}.txt', sep='\t', dtype={'GEOID': str}) for fips in STATES.values()])
    gaz.columns = gaz.columns.str.strip()
    places['land sq mi'] = places['GEO_ID'].str[-7:].map(gaz.set_index('GEOID')['ALAND_SQMI'])
    places['share within a mile of downtown (at most)'] = (np.pi / places['land sq mi']).clip(upper=1)
    places['fips'] = places['state_fips'] + places['county_fips']
    rows = []
    for (fips, homes) in sf.items():
        abbr = counties.loc[fips, 'STUSAB']
        adu = packs[abbr]['reforms'][[r['type'] for r in packs[abbr]['reforms']].index('adu_extension')]['settings']
        threshold = adu.get('current_threshold')
        in_county = places[places['fips'] == fips]
        big_cities = in_county[in_county['population'] > threshold] if threshold else in_county.iloc[0:0]
        big = big_cities['single-family homes'].sum()
        big_near_downtown = (big_cities['single-family homes'] * big_cities['share within a mile of downtown (at most)']).sum()
        small = in_county.loc[in_county['population'] <= threshold, 'single-family homes'].sum() if threshold else 0
        middle_covered = packs[abbr]['reforms'][[r['type'] for r in packs[abbr]['reforms']].index('middle_housing')]['settings'].get('current_coverage')
        rows.append({'fips': fips, 'state': abbr, 'county': counties.loc[fips, 'NAME'].split(',')[0], 'single-family homes': homes, 'eligible, ADUs': small if threshold and adu.get('current_unincorporated') else homes - big if threshold else homes, 'eligible, 2-6 homes': homes - big_near_downtown if middle_covered else homes, 'covered by HB 2721 (at most)': big_near_downtown if middle_covered else 0})
    exposure = pd.DataFrame(rows).set_index('fips')
    # --- 3. What a new unit is worth, by county ---
    acs_all = acs.copy()
    state_rows = acs_all[acs_all['SUMLEVEL'] == '040'].set_index('STUSAB')
    for column in ('B25077_E001', 'B25107_E002', 'B25127_E003'):
        state_rows[column] = pd.to_numeric(state_rows[column], errors='coerce').where(lambda v: v > 0)
    state_ratio = state_rows['B25107_E002'] / state_rows['B25077_E001']
    cv = lambda e, m: num(counties, m) / 1.645 / num(counties, e)
    own = (cv('B25107_E002', 'B25107_M002') <= MAX_CV) & (cv('B25127_E003', 'B25127_M003') <= MAX_CV) & (num(counties, 'B25127_E009') / num(counties, 'B25127_E003') <= 0.5)
    value_used = num(counties, 'B25107_E002').where(own, num(counties, 'B25077_E001') * counties['STUSAB'].map(state_ratio))
    sold = pd.DataFrame([h for year in (2023, 2024, 2025) for h in soc.read_sold_homes(RAW / 'census_soc' / f'soc{str(year)[2:]}.xlsx', sale_years={year})])
    DIVISION = {abbr: soc.division_of(abbr) for abbr in STATES}
    (division_sale, division_acs) = ({}, {})
    for d in sorted(set(DIVISION.values())):
        sold_d = sold[sold['division'] == d].sort_values('sale_price')
        division_sale[d] = sold_d.loc[sold_d['weight'].cumsum() / sold_d['weight'].sum() >= 0.5, 'sale_price'].iloc[0]
        rows_d = state_rows.loc[[a for a in soc.DIVISION_STATES[d] if a in state_rows.index]].dropna(subset=['B25107_E002', 'B25127_E003'])
        division_acs[d] = (rows_d['B25107_E002'] * rows_d['B25127_E003']).sum() / rows_d['B25127_E003'].sum()
    county_division = counties['STUSAB'].map(DIVISION)
    exposure['new-home value'] = [projects.anchored_value(division_sale[county_division[f]], value_used[f], division_acs[county_division[f]]) for f in exposure.index]
    exposure['value from'] = own.reindex(exposure.index).map({True: 'county', False: 'state ratio'})
    # --- 4. Does the typical ADU and 2-6 unit building pay for itself, by county? ---
    permits = pd.DataFrame(read_county_files(RAW / 'census_bps_county', set(STATES.values()), years=range(2021, 2026)))
    permits['fips'] = permits['state_fips'] + permits['county_fips']
    declared = permits[permits['type'] == '1'].groupby('fips')[['value', 'units']].sum()
    exposure['construction per house'] = (declared['value'] / declared['units']).reindex(exposure.index)
    state_declared = permits[permits['type'] == '1'].groupby('state_fips')[['value', 'units']].sum()
    state_declared = (state_declared['value'] / state_declared['units']).rename(index={v: k for (k, v) in STATES.items()})
    missing_cost = exposure['construction per house'].isna()
    exposure.loc[missing_cost, 'construction per house'] = exposure.loc[missing_cost, 'state'].map(state_declared)
    low_cost = exposure['construction per house'] < 0.5 * exposure['state'].map(state_declared)
    exposure['cost from state'] = missing_cost | low_cost
    exposure.loc[low_cost, 'construction per house'] = exposure.loc[low_cost, 'state'].map(state_declared)
    land = pd.DataFrame(fhfa_land.read_counties(RAW / 'fhfa_land' / 'land-prices_2024_20_june.xlsx', set(STATES.values()))).set_index('fips')
    exposure['lot value'] = (land['lot_square_feet'] * land['land_value_per_square_foot']).reindex(exposure.index)
    exposure['lot from state'] = exposure['lot value'].isna()
    exposure['lot value'] = exposure['lot value'].fillna(exposure['state'].map(exposure.groupby('state')['lot value'].median()))
    exposure['lot square feet'] = land['lot_square_feet'].reindex(exposure.index)
    exposure['lot square feet'] = exposure['lot square feet'].fillna(exposure['state'].map(exposure.groupby('state')['lot square feet'].median()))
    exposure['lot source'] = np.where(exposure['lot from state'], 'state median (FHFA)', 'FHFA')
    exposure['local lot value'] = np.nan
    for (fips, entry) in local_layer.lot_overrides(packs).items():
        if fips in exposure.index:
            exposure.loc[fips, 'local lot value'] = entry['value'] * exposure.loc[fips, 'lot square feet']
            if entry.get('use', 'central') == 'central':
                exposure.loc[fips, 'lot value'] = exposure.loc[fips, 'local lot value']
                exposure.loc[fips, 'lot source'] = 'assessor sales'
    county_rate = num(counties, 'B25103_E001') / num(counties, 'B25077_E001')
    state_rate = pd.to_numeric(state_rows['B25103_E001'], errors='coerce') / state_rows['B25077_E001']
    rate_ok = (cv('B25103_E001', 'B25103_M001') <= MAX_CV) & (county_rate <= TAX_FLAG * counties['STUSAB'].map(state_rate))
    exposure['tax rate'] = county_rate.where(rate_ok, counties['STUSAB'].map(state_rate)).reindex(exposure.index)
    contract = (num(counties, 'B25058_E001') / num(counties, 'B25064_E001')).fillna(counties['STUSAB'].map(pd.to_numeric(state_rows['B25058_E001'], errors='coerce') / pd.to_numeric(state_rows['B25064_E001'], errors='coerce')))
    for (beds, column) in (('1 bedroom', 'B25031_E003'), ('2 bedrooms', 'B25031_E004')):
        state_bed = pd.to_numeric(state_rows[column], errors='coerce') / pd.to_numeric(state_rows['B25031_E001'], errors='coerce')
        reliable = cv(column, column.replace('_E', '_M')) <= MAX_CV
        exposure[f'rent, {beds}'] = (num(counties, column).where(reliable, num(counties, 'B25031_E001') * counties['STUSAB'].map(state_bed)) * contract).reindex(exposure.index)
    exposure['vacancy'] = (num(counties, 'B25004_E002') / (num(counties, 'B25004_E002') + num(counties, 'B25003_E003'))).reindex(exposure.index)
    state_premium = pd.to_numeric(state_rows['B25111_E002'], errors='coerce') / pd.to_numeric(state_rows['B25111_E001'], errors='coerce')
    county_premium = (num(counties, 'B25111_E002') / num(counties, 'B25111_E001')).where(cv('B25111_E002', 'B25111_M002') <= MAX_CV)
    exposure['new-unit premium'] = county_premium.fillna(counties['STUSAB'].map(state_premium)).clip(lower=1).reindex(exposure.index)
    exposure['value scale vs state'] = (num(counties, 'B25077_E001') / counties['STUSAB'].map(state_rows['B25077_E001'])).reindex(exposure.index)
    VALUE_CASES = {'today': P('new_home_value_share_of_premium', 'low'), 'midpoint': PREMIUM_SHARE, 'premium': P('new_home_value_share_of_premium', 'high')}
    SOFT_CASES = (0.2, SOFT, 0.35)
    pmms = pd.read_excel(RAW / 'freddie_pmms' / 'historicalweeklydata.xlsx', header=None, skiprows=7, usecols=[0, 1], names=['week', 'rate']).dropna()
    pmms = pmms[pd.to_datetime(pmms['week'], errors='coerce').notna()]
    MORTGAGE = pmms.tail(52)['rate'].astype(float).mean() / 100
    hmda = pd.concat([pd.read_csv(p, dtype=str) for p in sorted((RAW / 'hmda').glob('hmda_*_2to24_homes.csv'))])
    hmda['property_value'] = pd.to_numeric(hmda['property_value'], errors='coerce')
    hmda['homes'] = pd.to_numeric(hmda['total_units'], errors='coerce')
    loans = hmda[hmda['homes'].between(2, 4) & hmda['property_value'].notna()]
    loans_by_state = {st: g.to_dict('records') for (st, g) in loans.groupby('state_code')}
    feas = []
    for (fips, c) in exposure.iterrows():
        row = {'fips': fips}
        lift = {case: 1 + share * (c['new-unit premium'] - 1) for (case, share) in VALUE_CASES.items()}
        if pd.notna(c['construction per house']) and pd.notna(c['rent, 1 bedroom']):
            adu_cost = c['construction per house'] / NEW_HOME_SQ_FT * SMALL_HOUSE_RATIO * ADU_SQ_FT
            row['ADU cost'] = adu_cost
            for (case, factor) in lift.items():
                test = projects.adu_loan_room(c['rent, 1 bedroom'] * factor, c['vacancy'], OPERATING_ADU, c['tax rate'], adu_cost, MORTGAGE)
                for soft in SOFT_CASES:
                    row[f'ADU room|{case}|{soft}'] = test['room'] - projects.soft_costs(adu_cost, soft)
                if case == 'midpoint':
                    row['ADU loan carried'] = test['loan_carried']
            for (label, ratio, size) in (('cost low', P('adu_cost_ratio', 'low'), ADU_SQ_FT), ('cost high', P('adu_cost_ratio', 'high'), ADU_SQ_FT), ('size high', SMALL_HOUSE_RATIO, P('adu_size_square_feet', 'high'))):
                cost = c['construction per house'] / NEW_HOME_SQ_FT * ratio * size
                test = projects.adu_loan_room(c['rent, 1 bedroom'] * lift['midpoint'], c['vacancy'], OPERATING_ADU, c['tax rate'], cost, MORTGAGE)
                row[f'ADU room|{label}'] = test['room'] - projects.soft_costs(cost, SOFT)
        values = projects.lender_values_by_size(loans_by_state.get(c['state'], []), fips, c['state'], min_loans=MIN_LOANS, state_scale=c['value scale vs state'])
        if values and pd.notna(c['construction per house']) and pd.notna(c['lot value']):
            measured = {h: v['value'] for (h, v) in values.items()}
            all_sizes = {**measured, **({h: lo for (h, (lo, hi)) in projects.extend_by_trend(measured).items()} if len(measured) >= 2 else {})}
            row['HMDA from'] = 'county' if all((v['from'] == 'county' for v in values.values())) else 'state, scaled (less certain)'
            row['2-6 value per home (duplex)'] = all_sizes.get(2, np.nan) * lift['midpoint']
            if pd.notna(c['local lot value']):
                row['2-6 room, local land'] = max(projects.small_building_rooms(all_sizes, c['local lot value'], c['construction per house'], SMALL_BUILDING_RATIO[c['state']], SOFT, lift['midpoint']).values())
            for (case, factor) in lift.items():
                for soft in SOFT_CASES:
                    rooms = projects.small_building_rooms(all_sizes, c['lot value'], c['construction per house'], SMALL_BUILDING_RATIO[c['state']], soft, factor)
                    row[f'2-6 room|{case}|{soft}'] = max(rooms.values())
                    if case == 'midpoint' and soft == SOFT:
                        row['2-6 best size'] = max(rooms, key=rooms.get)
                        for (h, value) in all_sizes.items():
                            land_h = c['lot value'] / h
                            build_h = c['construction per house'] * SMALL_BUILDING_RATIO[c['state']][h]
                            row.update({f'value, {h} homes': value * factor, f'land, {h} homes': land_h, f'construction, {h} homes': build_h, f'soft costs, {h} homes': projects.soft_costs(land_h + build_h, soft), f'measured, {h} homes': h in measured})
                        row.update({f'room, {h} homes': r for (h, r) in rooms.items()})
        feas.append(row)
    feas = pd.DataFrame(feas).set_index('fips')
    exposure = exposure.join(feas)
    CENTRAL = f'midpoint|{SOFT}'
    exposure['ADU room after soft costs'] = exposure[f'ADU room|{CENTRAL}']
    exposure['2-6 best room after soft costs'] = exposure[f'2-6 room|{CENTRAL}']
    exposure['ADU pays'] = exposure['ADU room after soft costs'].ge(0).where(exposure['ADU room after soft costs'].notna())
    exposure['2-6 pays'] = exposure['2-6 best room after soft costs'].ge(0).where(exposure['2-6 best room after soft costs'].notna())
    # --- 4a. After fees: what each project would pay in its county's cities today ---
    ADU_DEMAND = ADU_SQ_FT / NEW_HOME_SQ_FT
    for column in ['ADU fees, low', 'ADU fees, central', 'ADU fees, high', '2-6 best room after fees', '2-6 best size after fees'] + [f'fees, {h} homes' for h in range(2, 7)]:
        exposure[column] = np.nan
    for (fips, c) in exposure.iterrows():
        local = packs[c['state']].get('local_fees') if c['state'] in packs else None
        if not local:
            continue
        county = fips[2:]
        if pd.notna(c['ADU cost']):
            for case in fees.CASES:
                exposure.loc[fips, f'ADU fees, {case}'] = fees.county_fee(local, county, lambda city: fees.adu_fees(city, c['ADU cost'], ADU_DEMAND, case)['total'], case)
        sizes = [h for h in range(2, 7) if pd.notna(c.get(f'room, {h} homes'))]
        for h in sizes:
            exposure.loc[fips, f'fees, {h} homes'] = fees.county_fee(local, county, lambda city: fees.small_building_fees(city, c[f'construction, {h} homes'], h)['total'])
        if sizes:
            after = {h: c[f'room, {h} homes'] - exposure.loc[fips, f'fees, {h} homes'] for h in sizes}
            exposure.loc[fips, '2-6 best room after fees'] = max(after.values())
            exposure.loc[fips, '2-6 best size after fees'] = max(after, key=after.get)
    exposure['ADU fees'] = exposure['ADU fees, central']
    exposure['ADU room after fees'] = exposure['ADU room after soft costs'] - exposure['ADU fees']
    exposure['ADU pays after fees'] = exposure['ADU room after fees'].ge(0).where(exposure['ADU room after fees'].notna())
    exposure['2-6 pays after fees'] = exposure['2-6 best room after fees'].ge(0).where(exposure['2-6 best room after fees'].notna())
    az = exposure[exposure['ADU fees'].notna()]
    # --- 4b. Cost breakdown: the jump from duplexes to triplexes ---
    pieces = ['value', 'land', 'construction', 'soft costs']
    (exposure['value, house'], exposure['land, house'], exposure['construction, house']) = (exposure['new-home value'], exposure['lot value'], exposure['construction per house'])
    exposure['soft costs, house'] = projects.soft_costs(exposure['lot value'] + exposure['construction per house'], P('soft_cost_share_single_family'))
    exposure['fee-cut price'] = [projects.price_at_least_cost(v, l, c, P('soft_cost_share_single_family')) if pd.notna(l) and pd.notna(c) else v for (v, l, c) in zip(exposure['new-home value'], exposure['lot value'], exposure['construction per house'])]
    exposure['value below cost'] = exposure['fee-cut price'] > exposure['new-home value']
    exposure['apartment construction'] = exposure['construction per house'] * exposure['state'].map(APARTMENT_RATIO)
    (blend, apt_share) = ([], [])
    for (fips, c) in exposure.iterrows():
        sizes = {h: c.get(f'value, {h} homes') for h in (2, 3, 4) if pd.notna(c.get(f'value, {h} homes'))}
        prices = projects.prices_by_type(c['fee-cut price'], sizes, c['lot value'], c['construction per house'], SMALL_BUILDING_RATIO[c['state']], c['apartment construction'], SOFT, apartment_margin=P('required_margin'))
        mix = BASE_TYPE.get(fips, {})
        blend.append(projects.blended_price(mix, prices) if pd.notna(c['fee-cut price']) else np.nan)
        apt_share.append(mix.get('5+', 0) / sum(mix.values()) if sum(mix.values()) else 0.0)
    (exposure['fee price, all types'], exposure['apartment share']) = (blend, apt_share)
    (exposure['value, ADU'], exposure['land, ADU'], exposure['construction, ADU']) = (exposure['ADU loan carried'], 0.0, exposure['ADU cost'])
    exposure['soft costs, ADU'] = projects.soft_costs(exposure['ADU cost'], SOFT)
    for fips in [exposure[exposure['state'] == a]['single-family homes'].idxmax() for a in list(STATES)[:2]]:
        c = exposure.loc[fips]
        table = pd.DataFrame({k: {p: c[f'{p}, {k}' if k in ('house', 'ADU') else f'{p}, {k} homes'] for p in pieces} for k in ['house', 'ADU', 2, 3, 4, 5, 6]}).T
        table['room'] = table['value'] - table[['land', 'construction', 'soft costs']].sum(axis=1)
        table['measured (not bracketed)'] = [True if h in ('house', 'ADU') else bool(c[f'measured, {h} homes']) for h in table.index]
        print(c['county'])
        print(table.round(0).to_string())
        print()
    by_type = permits.assign(state=permits['state_fips'].map({v: k for (k, v) in STATES.items()})).groupby(['state', 'type'])['units'].sum().unstack() / 5
    # --- 4c. Removing parking minimums: what it saves and the units it adds ---
    drop = params['parking_share_dropped']
    PARKING_SHARE = parking.share_dropped(drop['places'], drop['core_ratio'])
    parking_rows = []
    for (abbr, sfips) in STATES.items():
        local = packs[abbr].get('local_parking')
        if not local:
            continue
        coverage = {n: float(places.loc[places['key'] == f'{abbr}|{n}', 'share within a mile of downtown (at most)'].iloc[0]) for n in local['cities'] if (places['key'] == f'{abbr}|{n}').any()}
        for (fips, c) in exposure[exposure['state'] == abbr].iterrows():
            if not (local.get('counties') or {}).get(fips[2:]) or pd.isna(c['fee-cut price']):
                continue
            sizes = {h: c.get(f'value, {h} homes') for h in (2, 3, 4) if pd.notna(c.get(f'value, {h} homes'))}
            prices = projects.prices_by_type(c['fee-cut price'], sizes, c['lot value'], c['construction per house'], SMALL_BUILDING_RATIO[abbr], c['apartment construction'], SOFT, apartment_margin=P('required_margin'))
            land_per_sqft = c['lot value'] / c['lot square feet']
            for case in parking.CASES:
                spaces = {k: parking.county_spaces(local, fips[2:], k, case, coverage) for k in parking.KINDS}
                cost = parking.cost_per_space(case, land_per_sqft, P('surface_parking_square_feet_per_space'), local['structured_cost_per_space'])
                for (kind, r) in parking.county_result(BASE_TYPE.get(fips, {}), prices, spaces, PARKING_SHARE[case], cost, P('supply_response_to_cost')).items():
                    parking_rows.append({'state': abbr, 'fips': fips, 'county': c['county'], 'case': case, 'type': kind, 'share dropped': PARKING_SHARE[case], 'cost per space': cost, **r})
    parking_table = pd.DataFrame(parking_rows)
    # --- 5. Added units over five years, by scenario, with every input at its central value ---
    for (abbr, sfips) in STATES.items():
        key = sfips + '000'
        if key in base.index:
            e = exposure[exposure['state'] == abbr]
            exposure.loc[key, ['state', 'county']] = [abbr, 'Not attributed to a county (Census county 000)']
            exposure.loc[key, ['single-family homes', 'eligible, ADUs', 'eligible, 2-6 homes']] = [0, 0, 0]
            exposure.loc[key, 'new-home value'] = (e['new-home value'] * e['single-family homes']).sum() / e['single-family homes'].sum()
            exposure.loc[key, 'fee-cut price'] = (e['fee-cut price'] * e['single-family homes']).sum() / e['single-family homes'].sum()
            exposure.loc[key, 'fee price, all types'] = (e['fee price, all types'] * e['single-family homes']).sum() / e['single-family homes'].sum()
            exposure.loc[key, 'value below cost'] = False
            exposure.loc[key, 'tax rate'] = state_rate[abbr]
            print(f"{abbr}: {base.loc[key, 'horizon']:,.0f} baseline homes not attributed to a county")
    (adu, mid, ramp_p, response) = (params['adu_uptake'], params['middle_housing_uptake'], params['uptake_ramp_first_year_share'], params['supply_response_to_cost'])
    shares = {case: scenarios.ramp(ramp_p[key], HORIZON, FULL_BY) for (case, key) in (('low', 'low'), ('central', 'value'), ('high', 'high'))}
    res = exposure[['state', 'county']].copy()
    for (label, eligible, setting, pays) in (('ADUs', 'eligible, ADUs', adu, 'ADU pays'), ('2-6 homes', 'eligible, 2-6 homes', mid, '2-6 pays')):
        res[f'{label}, central'] = [scenarios.scenario_homes(e, None if pd.isna(p) else bool(p), setting, shares['central']) for (e, p) in zip(exposure[eligible], exposure[pays])]
        res[f'{label}, low'] = scenarios.scenario_homes(exposure[eligible], False, setting, shares['low'])
        if label == '2-6 homes':
            best = exposure[f'2-6 room|premium|{SOFT_CASES[0]}']
            res[f'{label}, high'] = [scenarios.scenario_homes_high(e, None if pd.isna(r) else bool(r >= 0), setting, shares['high']) for (e, r) in zip(exposure[eligible], best)]
        else:
            res[f'{label}, high'] = scenarios.newly_allowed_homes(exposure[eligible], setting['high'], shares['high'])
    for case in ('central', 'low', 'high'):
        res[f'ADUs, {case}'] *= ADU_NEW
    base_h = base['horizon'].reindex(res.index).fillna(0)
    for (case, key) in (('low', 'low'), ('central', 'value'), ('high', 'high')):
        res[f'Fee cut, {case}'] = [scenarios.cost_cut_homes(b, BUILDER_SAVING[s], v, response[key]) for (b, s, v) in zip(base_h, res['state'], exposure['fee price, all types'])]
    res['baseline, 5 years'] = base_h
    cols = [c for c in res.columns if c not in ('state', 'county')]
    state = res.groupby('state')[cols].sum()
    # --- 5a. The simulation: every uncertain input drawn at once (G4) ---
    SIM = settings.load_methods()['simulation']
    (rng, N) = (np.random.default_rng(SIM['seed']), SIM['draws'])
    draw = {**{name: simulation.normal(rng, params[name], level, N) for (name, level) in SIM['measured'].items()}, **{name: simulation.triangle(rng, params[name], N) for name in SIM['judgment']}}
    SOFT_LABELS = {f'{s}': s for s in SOFT_CASES}
    case = np.char.add(np.char.add(simulation.nearest(draw['new_home_value_share_of_premium'], VALUE_CASES).astype(str), '|'), simulation.nearest(draw['soft_cost_share'], SOFT_LABELS).astype(str))
    ramp_sum = simulation.ramp_sums(draw['uptake_ramp_first_year_share'], draw['uptake_years_to_full_effect'], HORIZON)
    central_ramp = simulation.ramp_sums([ramp_p['value']], [FULL_BY], HORIZON)
    (sim_rows, check_rows, LARGEST, RUNS, INPUTS) = ([], [], {}, {}, {})
    for abbr in STATES:
        (e, c) = (exposure[exposure['state'] == abbr], res[res['state'] == abbr])
        runs = {}
        for (label, eligible, setting, column, rate) in (('ADUs', 'eligible, ADUs', adu, 'ADU', 'adu_uptake'), ('2-6 homes', 'eligible, 2-6 homes', mid, '2-6', 'middle_housing_uptake')):
            rooms = {f'{v}|{s}': e[f'{column} room|{v}|{s}'] for v in VALUE_CASES for s in SOFT_LABELS}
            runs[label] = simulation.uptake_runs(e[eligible], rooms, case, draw[rate], setting['low'], ramp_sum, HORIZON)
            at_central = simulation.uptake_runs(e[eligible], rooms, np.array([CENTRAL]), np.array([setting['value']]), setting['low'], central_ramp, HORIZON)[0]
            check_rows.append({'state': abbr, 'scenario': label, 'section 5': c[f'{label}, central'].sum() / (ADU_NEW if label == 'ADUs' else 1), "simulation's code, inputs central": at_central})
        runs['ADUs'] = runs['ADUs'] * draw['adu_share_new_homes']
        misses = np.asarray(TOTAL_RATIOS[abbr], dtype=float)
        miss = rng.choice(misses / np.median(misses), N)
        runs['Fee cut'] = simulation.fee_cut_runs(c['Fee cut, central'].sum(), draw['supply_response_to_cost'], response['value'], draw['fee_cut_land_absorption'], ABSORBED, miss)
        (RUNS[abbr], INPUTS[abbr]) = (runs, {**draw, 'baseline miss': miss})
        LARGEST[abbr] = simulation.share_largest(runs)
        for (label, r) in runs.items():
            sim_rows.append({'state': abbr, 'scenario': label, 'inputs central': c[f'{label}, central'].sum(), **simulation.percentiles(r)})
    check = pd.DataFrame(check_rows)
    assert np.allclose(check['section 5'], check["simulation's code, inputs central"], rtol=1e-09), check
    sim = pd.DataFrame(sim_rows)
    sim['middle against inputs central'] = sim['p50'] / sim['inputs central'] - 1
    for (_, r) in sim.iterrows():
        rows = res['state'] == r['state']
        res.loc[rows, f"{r['scenario']}, inputs central"] = res.loc[rows, f"{r['scenario']}, central"]
        for (case_name, share) in (('low', 'p10'), ('central', 'p50'), ('high', 'p90')):
            scale = simulation.ratios({share: r[share]}, r['inputs central'])[share]
            res.loc[rows, f"{r['scenario']}, {case_name}"] = res.loc[rows, f"{r['scenario']}, inputs central"] * scale
    cols = [c for c in res.columns if c not in ('state', 'county')]
    state = res.groupby('state')[cols].sum()
    # --- 6. The cash value: the legislator's and the developer's returns ---
    weighted_median = scenarios.weighted_median
    roi = []
    for abbr in STATES:
        (c, e) = (res[res['state'] == abbr], exposure[exposure['state'] == abbr])
        taxes = lambda homes, value: (homes * value * e['tax rate']).sum()
        roi += [{'state': abbr, 'scenario': 'ADUs (SCN-1)', 'added homes, 5 years': c['ADUs, central'].sum(), 'range': f"{c['ADUs, low'].sum():,.0f} to {c['ADUs, high'].sum():,.0f}", 'public cost, 5 years': 0, 'property taxes a year, at least': taxes(c['ADUs, central'], e['ADU cost'].fillna(e['ADU cost'].median())), 'developer, $ per home': weighted_median(e['ADU room after soft costs'], e['eligible, ADUs'])}, {'state': abbr, 'scenario': '2-6 homes (SCN-2)', 'added homes, 5 years': c['2-6 homes, central'].sum(), 'range': f"{c['2-6 homes, low'].sum():,.0f} to {c['2-6 homes, high'].sum():,.0f}", 'public cost, 5 years': 0, 'property taxes a year, at least': taxes(c['2-6 homes, central'], e['2-6 value per home (duplex)'].fillna(e['2-6 value per home (duplex)'].median())), 'developer, $ per home': weighted_median(e['2-6 best room after soft costs'], e['eligible, 2-6 homes'])}, {'state': abbr, 'scenario': 'Fee cut (SCN-5)', 'added homes, 5 years': c['Fee cut, central'].sum(), 'range': f"{c['Fee cut, low'].sum():,.0f} to {c['Fee cut, high'].sum():,.0f}", 'public cost, 5 years': scenarios.net_public_cost_of_fee_cut(c['baseline, 5 years'].sum(), c['Fee cut, central'].sum(), SAVING[abbr], fee_setting[abbr]['benchmark_fee'] - SAVING[abbr]), 'property taxes a year, at least': taxes(c['Fee cut, central'], e['fee price, all types']), 'developer, $ per home': BUILDER_SAVING[abbr]}]
    roi = pd.DataFrame(roi)
    roi['public cost per added home'] = roi['public cost, 5 years'] / roi['added homes, 5 years']
    every_type = permits.groupby('fips')[['value', 'units']].sum()
    contract_any = every_type['value'] / every_type['units']
    PARTS = {'construction tax': 'construction tax, 5 years', 'property tax': 'property tax, 5 years', 'fees paid': 'fees paid, 5 years', 'total': 'revenue, 5 years', 'property tax a year': 'property taxes a year, at least'}
    rev = pd.DataFrame(index=exposure.index)
    for abbr in STATES:
        (rules, city_rate) = (packs[abbr].get('revenue'), {})
        if rules:
            rates = ador_rates.read_city_rates(RAW / rules['city_rates']['file'], rules['city_rates']['business_code'])
            city_rate = revenue.city_rate_by_county(read_place_files(RAW / 'census_bps', {STATES[abbr]}, years=range(2021, 2026)), rates)
        e = exposure[exposure['state'] == abbr]
        fill = lambda column: e[column].median() if column in e else np.nan
        for (f, x) in e.iterrows():
            own = rules['counties'].get(f) if rules else None
            best = int(x['2-6 best size']) if pd.notna(x.get('2-6 best size')) else 2
            if own:
                values = {'ADUs': x['value, ADU'], '2-6 homes': x[f'value, {best} homes'], 'Fee cut': x['fee price, all types']}
                contracts = {'ADUs': x['construction, ADU'], '2-6 homes': x[f'construction, {best} homes'], 'Fee cut': contract_any.get(f, x['construction per house'])}
                filled = {'ADUs': ('value, ADU', 'construction, ADU'), '2-6 homes': (f'value, {best} homes', f'construction, {best} homes'), 'Fee cut': ('fee price, all types', 'construction per house')}
            else:
                values = {'ADUs': x['ADU cost'], '2-6 homes': x['2-6 value per home (duplex)'], 'Fee cut': x['fee price, all types']}
                contracts = {label: 0.0 for label in values}
                filled = {'ADUs': ('ADU cost', None), '2-6 homes': ('2-6 value per home (duplex)', None), 'Fee cut': ('fee price, all types', None)}
            paid = {'ADUs': x.get('ADU fees'), '2-6 homes': x.get(f'fees, {best} homes'), 'Fee cut': 0.0}
            ramped = lambda pays: shares['central'] if pays is True or pays == 1 else [1.0] * HORIZON
            spread = {'ADUs': ramped(x['ADU pays']), '2-6 homes': ramped(x['2-6 pays']), 'Fee cut': BASE_PATH.get(f) or [1.0] * HORIZON}
            for label in values:
                value = values[label] if pd.notna(values[label]) else fill(filled[label][0])
                contract = contracts[label] if pd.notna(contracts[label]) else fill(filled[label][1])
                if own:
                    prop = revenue.property_tax_a_year(value, own['limited_to_full'], rules['assessment_ratio'], own['rate_per_100'])
                    sales = revenue.construction_tax(contract, own['state_county_contracting'], city_rate.get(f[2:], 0.0), rules['contracting_taxable_share'])
                else:
                    (prop, sales) = (value * x['tax rate'], 0.0)
                per = revenue.per_unit(sales, prop, 0.0 if pd.isna(paid[label]) else paid[label], spread[label])
                for part in PARTS:
                    rev.loc[f, f'{label}, {part}'] = per[part]
    for (i, r) in roi.iterrows():
        label = r['scenario'].split(' (')[0]
        homes = res.loc[res['state'] == r['state'], f'{label}, central']
        for (part, name) in PARTS.items():
            roi.loc[i, name] = (homes * rev.loc[homes.index, f'{label}, {part}'].fillna(0)).sum()
    roi['net public cost, 5 years'] = roi['public cost, 5 years'] - roi['revenue, 5 years']
    roi['net public cost per added home'] = roi['net public cost, 5 years'] / roi['added homes, 5 years']
    # --- 6a. What the simulation adds: the fee cut's cost per added unit across the runs, and what moves each result ---
    (insight_rows, INSIGHTS) = ([], {})
    for abbr in STATES:
        c = res[res['state'] == abbr]
        fee_row = roi[(roi['state'] == abbr) & (roi['scenario'] == 'Fee cut (SCN-5)')].iloc[0]
        paid_back = fee_row['revenue, 5 years'] / fee_row['added homes, 5 years'] if fee_row['added homes, 5 years'] else 0.0
        baseline_runs = c['baseline, 5 years'].sum() * INPUTS[abbr]['baseline miss']
        per_unit = simulation.fee_cut_cost_runs(baseline_runs, RUNS[abbr]['Fee cut'], SAVING[abbr], fee_setting[abbr]['benchmark_fee'] - SAVING[abbr], paid_back)
        INSIGHTS[abbr] = {'fee_net_per_unit': simulation.percentiles(per_unit[~np.isnan(per_unit)]), 'fee_net_over_1m': float(np.mean(per_unit > 1000000.0)), 'drivers': {label: simulation.drivers(INPUTS[abbr], runs, top=3) for (label, runs) in RUNS[abbr].items()}, 'variance_shares': {label: simulation.variance_shares(INPUTS[abbr], runs) for (label, runs) in RUNS[abbr].items()}}
        fixed = [('measured, 90% interval low', response['low'], None), ('measured', response['value'], None), ('measured, 90% interval high', response['high'], None)]
        fixed += [(p['label'], p['value'], p['reference']) for p in packs[abbr].get('published_supply_responses', [])]
        INSIGHTS[abbr]['supply_checks'] = []
        for (label, value, reference) in fixed:
            fee_runs = simulation.fee_cut_runs(c['Fee cut, inputs central'].sum(), np.full(N, float(value)), response['value'], INPUTS[abbr]['fee_cut_land_absorption'], ABSORBED, INPUTS[abbr]['baseline miss'])
            per = simulation.fee_cut_cost_runs(baseline_runs, fee_runs, SAVING[abbr], fee_setting[abbr]['benchmark_fee'] - SAVING[abbr], paid_back)
            added = {'Fee cut': simulation.percentiles(fee_runs), **{k: simulation.percentiles(v) for (k, v) in RUNS[abbr].items() if k != 'Fee cut'}}
            leader = next((k for k in added if all((added[k]['p10'] > added[j]['p50'] for j in added if j != k))), None)
            INSIGHTS[abbr]['supply_checks'].append({'label': label, 'value': float(value), 'reference': reference, 'added': added['Fee cut'], 'net_per_unit': simulation.percentiles(per[~np.isnan(per)]), 'leader': leader, 'most_by_middle': max(added, key=lambda k: added[k]['p50'])})
        for (label, found) in INSIGHTS[abbr]['drivers'].items():
            insight_rows.append({'state': abbr, 'scenario': label, **{f'input {i + 1}': f'{n} ({r:+.2f})' for (i, (n, r)) in enumerate(found)}})
    # --- 7. Which inputs move the results most (one at a time) ---
    rows = []
    for abbr in STATES:
        e = exposure[exposure['state'] == abbr]
        b = base['horizon'].reindex(e.index).fillna(0)
        def_central = {'ADU': ('eligible, ADUs', adu, 'ADU room'), '2-6': ('eligible, 2-6 homes', mid, '2-6 room')}
        for (label, (eligible, setting, room)) in def_central.items():
            homes = lambda rate_key=None, value='midpoint', soft=SOFT, ramp_key='value', column=None: (ADU_NEW if label == 'ADU' else 1) * sum((scenarios.scenario_homes_high(el, None if pd.isna(r) else bool(r >= 0), setting, scenarios.ramp(ramp_p['high'], HORIZON, FULL_BY)) if rate_key == 'high' and label == '2-6' else scenarios.newly_allowed_homes(el, setting['high'], scenarios.ramp(ramp_p['high'], HORIZON, FULL_BY)) if rate_key == 'high' else scenarios.scenario_homes(el, False, setting, scenarios.ramp(ramp_p[ramp_key], HORIZON, FULL_BY)) if rate_key == 'low' else scenarios.scenario_homes(el, None if pd.isna(r) else bool(r >= 0), setting, scenarios.ramp(ramp_p[ramp_key], HORIZON, FULL_BY)) for (el, r) in zip(e[eligible], e.get(column or f'{room}|{value}|{soft}', pd.Series(np.nan, index=e.index)))))
            central = homes()
            for (name, low, high) in (('uptake rate (low everywhere / high, with the favorable value and soft costs)' if label == '2-6' else 'uptake rate (low / high everywhere)', homes(rate_key='low'), homes(rate_key='high', value='premium', soft=SOFT_CASES[0]) if label == '2-6' else homes(rate_key='high')), (f'soft costs ({SOFT_CASES[2]:.0%} / {SOFT_CASES[0]:.0%})', homes(soft=SOFT_CASES[2]), homes(soft=SOFT_CASES[0])), ("value of new housing (today's / with the premium)", homes(value='today'), homes(value='premium')), (f"ramp's first-year share ({ramp_p['low']} / {ramp_p['high']})", homes(ramp_key='low'), homes(ramp_key='high'))) + ((('ADU cost ratio (1.32 / 0.95)', homes(column='ADU room|cost high'), homes(column='ADU room|cost low')), ('ADU size (875 / 600 sq ft)', homes(column='ADU room|size high'), central)) if label == 'ADU' else ()):
                rows.append({'state': abbr, 'scenario': label, 'input': name, 'low': low, 'central': central, 'high': high})
        fee = lambda key: sum((scenarios.cost_cut_homes(x, BUILDER_SAVING[abbr], v, response[key]) for (x, v) in zip(b, e['fee price, all types'])))
        rows.append({'state': abbr, 'scenario': 'fee cut', 'input': f"supply response ({response['low']} / {response['high']})", 'low': fee('low'), 'central': fee('value'), 'high': fee('high')})
        absorbed = lambda share: sum((scenarios.cost_cut_homes(x, SAVING[abbr] * (1 - share), v, response['value']) for (x, v) in zip(b, e['fee price, all types'])))
        (lo_share, hi_share) = (params['fee_cut_land_absorption']['high'], params['fee_cut_land_absorption']['low'])
        rows.append({'state': abbr, 'scenario': 'fee cut', 'input': f'share into land prices ({lo_share:.0%} / {hi_share:.0%})', 'low': absorbed(lo_share), 'central': fee('value'), 'high': absorbed(hi_share)})
        local = packs[abbr].get('local_fees')
        if local:
            cost = e['construction per house'].fillna(e['construction per house'].median())
            share = [fees.county_fee(local, f[2:], lambda city: fees.absorbed_share(fees.house_fees(city, k), local['land_share_by_category'])) for (f, k) in zip(e.index, cost)]
            fee_by_type = sum((scenarios.cost_cut_homes(x, SAVING[abbr] * (1 - sh), v, response['value']) for (x, v, sh) in zip(b, e['fee price, all types'], share)))
            rows.append({'state': abbr, 'scenario': 'fee cut', 'input': 'land share by fee type (by type / single 20%)', 'low': min(fee_by_type, fee('value')), 'central': fee('value'), 'high': max(fee_by_type, fee('value'))})
        if '2-6 room, local land' in e and e['2-6 room, local land'].notna().any():
            pays_local = [r >= 0 if pd.notna(r) else None if pd.isna(p) else bool(p) for (r, p) in zip(e['2-6 room, local land'], e['2-6 pays'])]
            mid_local = sum((scenarios.scenario_homes(el, pl, mid, shares['central']) for (el, pl) in zip(e['eligible, 2-6 homes'], pays_local)))
            mid_central = res.loc[e.index, '2-6 homes, central'].sum()
            rows.append({'state': abbr, 'scenario': '2-6', 'input': 'land (local lot sales / FHFA)', 'low': min(mid_local, mid_central), 'central': mid_central, 'high': max(mid_local, mid_central)})
    sensitivity = pd.DataFrame(rows)
    sensitivity['spread'] = sensitivity['high'] - sensitivity['low']
    found = locals()
    return {name: found[name] for name in RESULTS}
