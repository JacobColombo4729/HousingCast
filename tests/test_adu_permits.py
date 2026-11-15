"""Tests that the ADU permit rules classify, de-duplicate and count permits as documented.

Covers src/housing_model/ingest/adu_permits.py.

Run from the repository root:
    PYTHONPATH=src python3 -m unittest discover -s tests
"""

import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from housing_model.ingest.adu_permits import classify, count, decide  # noqa: E402


def permit(description, category="RES", subcategory="Additions", issued="2024-03-01",
           city="Mesa", number="P1", site="s1"):
    """One candidate permit row, with defaults for every column but the description."""
    return {"city": city, "permit_number": number, "issued_date": issued,
            "category": category, "subcategory": subcategory,
            "description": description, "site_key": site}


class ClassifyTests(unittest.TestCase):
    """One decision per permit, as listed in the adu_permits module docstring."""

    def assertReason(self, row, reason, adu_type=None):
        """Assert classify() gives this reason, and this ADU type when one is given."""
        got_reason, got_type = classify(row)
        self.assertEqual(got_reason, reason)
        if adu_type is not None:
            self.assertEqual(got_type, adu_type)

    # --- Counted, with type ---
    def test_mesa_guesthouse_category_is_detached(self):
        self.assertReason(permit("Construction of a 560 S.F. guest house with 60 SF covered porch",
                                 subcategory="Guesthouse"), "counted", "detached")

    def test_attached_adu(self):
        self.assertReason(permit("New 435 SF attached accessory dwelling unit. No new meters."),
                          "counted", "attached")

    def test_garage_conversion(self):
        self.assertReason(permit("CONVERT 1352 SF DETACHED GARAGE INTO AN ACCESSORY DWELLING UNIT",
                                 subcategory="Renovations/Remodels"), "counted", "conversion")

    def test_new_casita_addition_is_not_a_new_home(self):
        self.assertReason(permit("New 1062 SF casita addition with second kitchen.",
                                 subcategory="Single Family (Attached)"), "counted")

    def test_new_guest_house_with_sfr_permit_label_is_counted(self):
        self.assertReason(permit("New Guest House & Detached Garage SFR Permit", city="Tempe",
                                 category="Single Family Residential Permit", subcategory=""),
                          "counted", "detached")

    def test_tempe_new_adu_under_new_single_family_category_is_counted(self):
        self.assertReason(permit("CONSTRUCT NEW SINGLE STORY ADU", city="Tempe",
                                 category="New Single Family Residential", subcategory="Building Permit"),
                          "counted")

    def test_demolish_and_replace_with_adu_is_counted(self):
        self.assertReason(permit("Demo existing structure and replace with 450 SF detached accessory "
                                 "dwelling unit including MEP", subcategory="Remodeling With Addition"),
                          "counted", "detached")

    # --- Excluded ---
    def test_builder_master_plan_with_optional_casita(self):
        self.assertReason(permit("MASTER PLAN #5531 FOR DESERT PLACE. SINGLE STORY DWELLING. INCLUDES OPT. "
                                 "GUEST HOUSE", subcategory="Res (SFR) -- Single Family (Detached)"),
                          "new_home")

    def test_commercial_permit(self):
        self.assertReason(permit("Assisted living building for 16 residents, attached casita wing",
                                 category="COM", subcategory="Com (MFR) -- Three & Four Family"),
                          "non_residential")

    def test_addition_to_existing_casita(self):
        self.assertReason(permit("80 S.F. Laundry/ Storage room addition to existing casita.",
                                 subcategory="Single Family (Detached)"), "existing_adu_work")

    def test_park_model_is_excluded(self):
        self.assertReason(permit("All inclusive permit for park model set, awning and Arizona room. New casita",
                                 subcategory="New Park Model"), "park_model")

    def test_master_plan_addendum_is_new_home(self):
        self.assertReason(permit("ADDENDA TO MASTER PLAN # 5079. Adds new casita option",
                                 subcategory="Res (SFR) -- Single Family (Detached)"), "new_home")

    def test_new_residence_mentioning_separate_casita_is_new_home(self):
        self.assertReason(permit("New Residence (Detached Casita under separate BP231439)", city="Tempe",
                                 category="Residential Addition/Alteration/Remodel",
                                 subcategory="Building Permit"), "new_home")

    def test_new_house_with_new_guest_house_is_new_home(self):
        self.assertReason(permit("New 4064 SF house with basement. Includes a 3 car garage. new 1204 SF "
                                 "guest house", subcategory="Single Family (Detached)"), "new_home")

    def test_single_family_residence_description_is_new_home(self):
        self.assertReason(permit("Single-family residence 1295 sf livable, 524 sf garage. Includes a casita",
                                 subcategory="Single Family (Detached)"), "new_home")

    def test_not_issued(self):
        self.assertReason(permit("New detached casita", issued=""), "not_issued")

    def test_adult_and_guest_bath_are_not_adus(self):
        self.assertReason(permit("Tenant improvement for ADULT day care"), "no_adu_term")
        self.assertReason(permit("GUEST BATH REMODEL"), "no_adu_term")

    def test_new_home_with_casita_option(self):
        self.assertReason(permit("New 2687 SF single story residence with a 2 car garage and a 1 car "
                                 "garage or casita in Cadence.", subcategory="Single Family (Detached)"),
                          "new_home")

    def test_tempe_new_single_family_category(self):
        self.assertReason(permit("New 1-story residence with 1-story casita.", city="Tempe",
                                 category="New Single Family Residential", subcategory="Building Permit"),
                          "new_home")

    def test_water_and_paving_permits_are_ancillary(self):
        self.assertReason(permit("Upgrade water meter for new detached casita", city="Tempe",
                                 category="Single Family Repair/Replace/Upgrade",
                                 subcategory="Water Sewer"), "ancillary_permit")
        self.assertReason(permit("Driveway for new casita", subcategory="Paving Permit"),
                          "ancillary_permit")

    def test_demolition(self):
        self.assertReason(permit("Demolish existing casita"), "demolition")

    def test_work_on_existing_adu(self):
        self.assertReason(permit("Re-stucco existing casita", subcategory="Renovations/Remodels"),
                          "existing_adu_work")


class DedupTests(unittest.TestCase):
    """Later permits at the same property within DEDUP_WINDOW_DAYS are the same project."""

    def test_same_site_within_window_is_one_project(self):
        rows = [permit("New detached casita", number="A", issued="2024-01-10"),
                permit("Revision: new detached casita", number="B", issued="2024-09-01")]
        d = {x["permit_number"]: x for x in decide(rows)}
        self.assertEqual(d["A"]["decision"], "counted")
        self.assertEqual(d["B"]["decision"], "duplicate")
        self.assertEqual(d["B"]["duplicate_of"], "A")

    def test_second_adu_after_window_counts(self):
        rows = [permit("New detached casita", number="A", issued="2021-01-10"),
                permit("New attached ADU", number="B", issued="2024-06-01")]
        self.assertEqual([x["decision"] for x in decide(rows)], ["counted", "counted"])

    def test_different_sites_both_count(self):
        rows = [permit("New detached casita", number="A", site="s1"),
                permit("New detached casita", number="B", site="s2")]
        self.assertEqual([x["decision"] for x in decide(rows)], ["counted", "counted"])

    def test_repeated_permit_number_is_dropped(self):
        rows = [permit("New detached casita", number="A"), permit("New detached casita", number="A")]
        self.assertEqual(len(decide(rows)), 1)


class CountTests(unittest.TestCase):
    """The counts by city and year add up to the candidate permits."""

    def test_counts_add_up(self):
        rows = [permit("New detached casita", number="A", site="s1"),
                permit("Revision new detached casita", number="B", site="s1", issued="2024-05-01"),
                permit("GUEST BATH REMODEL", number="C", site="s2"),
                permit("Convert garage into ADU", number="D", site="s3")]
        (row,) = count(decide(rows))
        self.assertEqual(row["adu_total"], 2)
        self.assertEqual(row["detached"], 1)
        self.assertEqual(row["conversion"], 1)
        self.assertEqual(row["duplicates"], 1)
        self.assertEqual(row["excluded_no_adu_term"], 1)
        self.assertEqual(row["candidate_permits"], 4)
        excluded = sum(v for k, v in row.items() if k.startswith("excluded_"))
        self.assertEqual(row["adu_total"] + row["duplicates"] + excluded, row["candidate_permits"])


if __name__ == "__main__":
    unittest.main()
