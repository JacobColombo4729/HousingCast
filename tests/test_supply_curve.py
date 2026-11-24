"""Tests for the measured supply response (housing_model.supply_curve)."""
import unittest

import numpy as np

from housing_model import supply_curve as sc


class FitTests(unittest.TestCase):
    """The fit recovers known slopes from simulated county panels."""

    def _panel(self, slope, groups=60, years=12, seed=1):
        rng = np.random.default_rng(seed)
        a = rng.normal(3, 1, groups); b = rng.normal(0, 0.3, years)
        y, x, g, t = [], [], [], []
        for i in range(groups):
            for j in range(years):
                m = rng.normal(0.3, 0.1)
                y.append(rng.poisson(np.exp(a[i] + b[j] + slope * m)))
                x.append(m); g.append(f"c{i}"); t.append(2013 + j)
        return y, x, g, t

    def test_recovers_a_known_slope(self):
        fit = sc.fit_poisson_fe(*self._panel(1.5))
        self.assertLess(fit["low"], 1.5); self.assertGreater(fit["high"], 1.5)
        self.assertAlmostEqual(fit["slope"], 1.5, delta=0.5)

    def test_county_and_year_effects_do_not_leak_into_the_slope(self):
        fit = sc.fit_poisson_fe(*self._panel(0.0, seed=2))
        self.assertLess(fit["low"], 0.0); self.assertGreater(fit["high"], 0.0)

    def test_counties_with_no_permits_are_dropped(self):
        y, x, g, t = self._panel(1.0)
        y += [0] * 12; x += [0.3] * 12; g += ["empty"] * 12; t += list(range(2013, 2025))
        self.assertEqual(sc.fit_poisson_fe(y, x, g, t)["groups"], 60)

    def test_margin_variation_is_zero_when_counties_move_together(self):
        records = {}
        for i, fips in enumerate(("04001", "04003", "04005")):
            for year in range(2012, 2016):
                records[(fips, year)] = {"units": 10 + i, "margin": 0.1 * i + 0.05 * (year - 2012)}
        v = sc.margin_variation(records, range(2013, 2016))
        self.assertAlmostEqual(v["leftover"], 0.0, places=6); self.assertGreater(v["total"], 0.0)

    def test_difference(self):
        d = sc.difference({"slope": 2.0, "se": 0.3}, {"slope": 1.0, "se": 0.4})
        self.assertAlmostEqual(d["difference"], 1.0); self.assertAlmostEqual(d["se"], 0.5)


class MarginTests(unittest.TestCase):
    """Margins are computed and lagged one year, without Balance of State lines."""

    def test_margin_and_lag(self):
        permits = [
            {"year": 2012, "state_fips": "04", "county_fips": "013", "type": "1", "units": 10, "value": 2_000_000},
            {"year": 2012, "state_fips": "04", "county_fips": "013", "type": "5+", "units": 90, "value": 9_000_000},
            {"year": 2013, "state_fips": "04", "county_fips": "013", "type": "1", "units": 20, "value": 4_000_000},
            {"year": 2013, "state_fips": "04", "county_fips": "000", "type": "1", "units": 5, "value": 1},
        ]
        values = [{"fips": "04013", "year": 2012, "property_value_standardized": 400_000, "land_value_quarter_acre": 100_000},
                  {"fips": "04013", "year": 2013, "property_value_standardized": 400_000, "land_value_quarter_acre": 100_000}]
        rec = sc.county_years(permits, values)
        self.assertEqual(rec[("04013", 2012)]["units"], 100)
        self.assertAlmostEqual(rec[("04013", 2012)]["margin"], 0.25)   # (400k - 100k - 200k) / 400k
        self.assertNotIn(("04000", 2013), rec)
        y, x, g, t = sc.lagged_panel(rec, range(2013, 2014))
        self.assertEqual((y, x, g, t), ([20], [0.25], ["04013"], [2013]))
        y, x, g, t = sc.lagged_panel(rec, range(2012, 2013), lag=0)
        self.assertEqual((y, x), ([100], [0.25]))


if __name__ == "__main__":
    unittest.main()
