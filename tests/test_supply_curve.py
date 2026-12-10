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

    # With one term, the fit with several terms gives the same slope and error as the one-term fit.
    def test_terms_fit_matches_the_one_term_fit(self):
        y, x, g, t = self._panel(1.2, seed=3)
        one = sc.fit_poisson_fe(y, x, g, t)
        many = sc.fit_poisson_fe_terms(y, [[v] for v in x], g, t)
        self.assertAlmostEqual(many["slopes"][0], one["slope"], places=6)
        self.assertAlmostEqual(many["se"][0], one["se"], places=6)

    # Two terms with different true slopes are told apart, and their difference's interval covers the truth.
    def test_two_terms_recovered(self):
        rng = np.random.default_rng(4)
        a = rng.normal(3, 1, 80); b = rng.normal(0, 0.3, 12)
        y, X, g, t = [], [], [], []
        for i in range(80):
            for j in range(12):
                p, c = rng.normal(0.6, 0.15), rng.normal(-0.3, 0.1)
                y.append(rng.poisson(np.exp(a[i] + b[j] + 2.0 * p + 0.5 * c)))
                X.append([p, c]); g.append(f"c{i}"); t.append(2013 + j)
        fit = sc.fit_poisson_fe_terms(y, X, g, t)
        self.assertAlmostEqual(fit["slopes"][0], 2.0, delta=0.4)
        self.assertAlmostEqual(fit["slopes"][1], 0.5, delta=0.6)
        d = sc.combination(fit, [-1, 1])
        self.assertLess(d["low"], -1.5); self.assertGreater(d["high"], -1.5)

    # The price part and the cost part add up to the margin, and missing lags drop the row.
    def test_lagged_terms(self):
        rec = {"units": 5, "cost": 200.0, "value": 400.0, "land": 100.0, "margin": (400 - 100 - 200) / 400}
        records = {("04001", 2012): rec, ("04001", 2013): dict(rec), ("04001", 2014): dict(rec)}
        y, X, g, t = sc.lagged_terms(records, range(2013, 2015), [("price part", 1), ("cost part", 1)])
        self.assertEqual(t, [2013, 2014])
        self.assertAlmostEqual(X[0][0] + X[0][1], rec["margin"])
        y, X, g, t = sc.lagged_terms(records, range(2013, 2015), [("margin", 1), ("margin", 2)])
        self.assertEqual(t, [2014])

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
