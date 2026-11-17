"""Tests that the pro forma adds up a project's costs correctly and says when it pencils.

proforma.py prices one project: land, construction, parking, fees and soft costs against what the homes
are worth. These tests use a fourplex worked out by hand, then check the cases a policymaker would ask
about: a fee cut lowers the cost by exactly the fee saved (plus the soft costs on it), removing parking
lowers it by the spaces' cost, a project worth nothing never pencils, and a missing input is refused.
"""

import unittest

from housing_model import proforma

# A fourplex: 4 homes of 1,000 sq ft at $200 a sq ft, $200,000 of land, $50,000 fees a home,
# one $20,000 parking space a home, soft costs 30% of the total, worth $400,000 a home, 15% margin needed.
FOURPLEX = {
    "homes": 4, "home_square_feet": 1000, "construction_cost_per_square_foot": 200, "land_cost": 200_000,
    "fees_per_home": 50_000, "parking_spaces_per_home": 1, "parking_cost_per_space": 20_000,
    "soft_cost_share": 0.30, "value_per_home": 400_000, "required_margin": 0.15,
}


class PencilTests(unittest.TestCase):
    """Check one project's lines and the policy cases."""

    # Land 200,000 + construction 800,000 + parking 80,000 + fees 200,000 = 1,280,000 before soft costs;
    # soft costs make that 70% of the total, so the total is 1,280,000 / 0.7. Value is 1,600,000.
    def test_fourplex_worked_by_hand(self):
        result = proforma.pencil(FOURPLEX)
        self.assertEqual(result["construction"], 800_000)
        self.assertAlmostEqual(result["total_cost"], 1_280_000 / 0.7)
        self.assertAlmostEqual(result["margin"], 1_600_000 / (1_280_000 / 0.7) - 1)
        self.assertFalse(result["pencils"])  # about a 12.5% margin, short of the 15% needed

    # Halving the $50,000 fee saves $25,000 a home, grossed up by the soft costs charged on it.
    def test_fee_cut_saves_exactly_the_fee(self):
        before = proforma.pencil(FOURPLEX)["total_cost"]
        after = proforma.pencil(proforma.with_changes(FOURPLEX, fees_per_home=25_000))["total_cost"]
        self.assertAlmostEqual(before - after, 4 * 25_000 / 0.7)

    # Dropping the parking space saves the four spaces' $80,000, grossed up the same way by the soft costs.
    def test_removing_parking(self):
        before = proforma.pencil(FOURPLEX)["total_cost"]
        after = proforma.pencil(proforma.with_changes(FOURPLEX, parking_spaces_per_home=0))["total_cost"]
        self.assertAlmostEqual(before - after, 80_000 / 0.7)

    # A project worth more than its break-even value pencils; one worth a little less does not.
    def test_break_even_is_the_tipping_point(self):
        break_even = proforma.pencil(FOURPLEX)["break_even_value_per_home"]
        self.assertTrue(proforma.pencil(proforma.with_changes(FOURPLEX, value_per_home=break_even + 1))["pencils"])
        self.assertFalse(proforma.pencil(proforma.with_changes(FOURPLEX, value_per_home=break_even - 1))["pencils"])

    # A project worth nothing never pencils; its break-even value does not depend on its value.
    def test_limiting_cases(self):
        worthless = proforma.pencil(proforma.with_changes(FOURPLEX, value_per_home=0))
        self.assertFalse(worthless["pencils"])
        self.assertAlmostEqual(worthless["break_even_value_per_home"],
                               proforma.pencil(FOURPLEX)["break_even_value_per_home"])

    # A missing input, or a soft cost share of 100%, is refused rather than guessed.
    def test_bad_inputs_are_refused(self):
        incomplete = dict(FOURPLEX)
        del incomplete["land_cost"]
        with self.assertRaises(ValueError):
            proforma.pencil(incomplete)
        with self.assertRaises(ValueError):
            proforma.pencil(proforma.with_changes(FOURPLEX, soft_cost_share=1.0))


if __name__ == "__main__":
    unittest.main()
