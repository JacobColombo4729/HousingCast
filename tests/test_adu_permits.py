"""Tests that Arizona building permits are sorted correctly into new ADUs and everything else, so the ADU counts can be trusted.

Arizona cities publish every building permit they issue. Only some of those permits are for
accessory dwelling units (ADUs: a second, smaller home on a lot, often called a casita or
guest house in Arizona). src/housing_model/ingest/adu_permits.py reads each permit's category
and description and decides whether it is a new ADU we should count, or something else (a
pool, a repair, a brand-new house...), then removes repeat permits and adds up the rest.

These tests feed it permit descriptions copied from real Mesa and Tempe records and check that
each one lands in the right place, that repeat permits for one project are counted once, and
that the yearly totals add up. If a rule changes, these tests show exactly which real permits move.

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
    """Build one test permit as the download would write it, with defaults for everything but the description.

    The defaults describe a Mesa residential permit issued on 2024-03-01 at property "s1".
    """
    return {"city": city, "permit_number": number, "issued_date": issued,
            "category": category, "subcategory": subcategory,
            "description": description, "site_key": site}


class ClassifyTests(unittest.TestCase):
    """Check the outcome for one permit at a time, one test per real-world permit.

    The nine possible outcomes are listed in order in the adu_permits module docstring.
    Each test names the permit it covers and states the outcome it expects.
    """

    def assertReason(self, row, reason, adu_type=None):
        """Check that classify() gives this permit the expected outcome, and the expected ADU type when one is given."""
        got_reason, got_type = classify(row)
        self.assertEqual(got_reason, reason)
        if adu_type is not None:
            self.assertEqual(got_type, adu_type)

    # --- Permits that ARE new ADUs, and what type of ADU they are ---
    # Counted permits are also labelled detached, attached or conversion, because
    # those types respond differently to policy (a garage conversion needs no new land).

    # Mesa files guest houses under their own "Guesthouse" category, so the category
    # alone tells us it is a detached ADU, even though the text never says "detached".
    def test_mesa_guesthouse_category_is_detached(self):
        self.assertReason(permit("Construction of a 560 S.F. guest house with 60 SF covered porch",
                                 subcategory="Guesthouse"), "counted", "detached")

    # A new ADU built onto the main house: the word "attached" makes it an attached ADU.
    def test_attached_adu(self):
        self.assertReason(permit("New 435 SF attached accessory dwelling unit. No new meters."),
                          "counted", "attached")

    # Turning an existing garage into an ADU is a conversion, even though the garage is
    # described as detached: conversion wording is checked before the detached/attached wording.
    def test_garage_conversion(self):
        self.assertReason(permit("CONVERT 1352 SF DETACHED GARAGE INTO AN ACCESSORY DWELLING UNIT",
                                 subcategory="Renovations/Remodels"), "counted", "conversion")

    # The permit is filed under a single-family category that usually means a new house, but
    # the text says the new thing is the casita, so it is counted as an ADU.
    def test_new_casita_addition_is_not_a_new_home(self):
        self.assertReason(permit("New 1062 SF casita addition with second kitchen.",
                                 subcategory="Single Family (Attached)"), "counted")

    # Tempe text that names a new guest house first and then says "SFR" (single-family
    # residence) permit: the guest house comes first, so it is a counted ADU, typed detached
    # from the word "detached" in the text.
    def test_new_guest_house_with_sfr_permit_label_is_counted(self):
        self.assertReason(permit("New Guest House & Detached Garage SFR Permit", city="Tempe",
                                 category="Single Family Residential Permit", subcategory=""),
                          "counted", "detached")

    # Tempe files this under "New Single Family Residential", but the text builds a new ADU,
    # not a house, so it is counted.
    def test_tempe_new_adu_under_new_single_family_category_is_counted(self):
        self.assertReason(permit("CONSTRUCT NEW SINGLE STORY ADU", city="Tempe",
                                 category="New Single Family Residential", subcategory="Building Permit"),
                          "counted")

    # Demolishing an old structure to put a new detached ADU in its place creates a home,
    # so "replace with" overrides the demolition rule and the permit is counted as detached.
    def test_demolish_and_replace_with_adu_is_counted(self):
        self.assertReason(permit("Demo existing structure and replace with 450 SF detached accessory "
                                 "dwelling unit including MEP", subcategory="Remodeling With Addition"),
                          "counted", "detached")

    # --- Permits that mention an ADU but are NOT a new ADU ---
    # Each test below names one reason a permit that mentions a casita or ADU is left out,
    # so the counts include only ADUs added to a lot that already has a home.

    # A home builder's master plan offers a guest house as an option on new houses: that is
    # a new home with a possible casita, not an ADU added to an existing home.
    def test_builder_master_plan_with_optional_casita(self):
        self.assertReason(permit("MASTER PLAN #5531 FOR DESERT PLACE. SINGLE STORY DWELLING. INCLUDES OPT. "
                                 "GUEST HOUSE", subcategory="Res (SFR) -- Single Family (Detached)"),
                          "new_home")

    # An assisted-living building with a "casita wing" is a commercial (COM) permit, so it is
    # left out as non-residential before any ADU wording is read.
    def test_commercial_permit(self):
        self.assertReason(permit("Assisted living building for 16 residents, attached casita wing",
                                 category="COM", subcategory="Com (MFR) -- Three & Four Family"),
                          "non_residential")

    # A laundry room added to a casita that already exists adds no new home: existing ADU work.
    def test_addition_to_existing_casita(self):
        self.assertReason(permit("80 S.F. Laundry/ Storage room addition to existing casita.",
                                 subcategory="Single Family (Detached)"), "existing_adu_work")

    # Placing a park model (a small factory-built home, often in an RV park) is left out as a
    # park model, even though the text also says "new casita".
    def test_park_model_is_excluded(self):
        self.assertReason(permit("All inclusive permit for park model set, awning and Arizona room. New casita",
                                 subcategory="New Park Model"), "park_model")

    # An addendum that adds a casita option to a builder's master plan is still a new-home permit.
    def test_master_plan_addendum_is_new_home(self):
        self.assertReason(permit("ADDENDA TO MASTER PLAN # 5079. Adds new casita option",
                                 subcategory="Res (SFR) -- Single Family (Detached)"), "new_home")

    # Tempe permit for a new house that mentions a casita on a separate permit: this permit is
    # the house, so it is a new home (the casita's own permit would be judged on its own).
    def test_new_residence_mentioning_separate_casita_is_new_home(self):
        self.assertReason(permit("New Residence (Detached Casita under separate BP231439)", city="Tempe",
                                 category="Residential Addition/Alteration/Remodel",
                                 subcategory="Building Permit"), "new_home")

    # A new house that also includes a new guest house: the house is named first, so the
    # whole permit is a new home rather than an ADU added to an existing home.
    def test_new_house_with_new_guest_house_is_new_home(self):
        self.assertReason(permit("New 4064 SF house with basement. Includes a 3 car garage. new 1204 SF "
                                 "guest house", subcategory="Single Family (Detached)"), "new_home")

    # A description that opens with "Single-family residence" is a new house that includes a
    # casita, so it is a new home.
    def test_single_family_residence_description_is_new_home(self):
        self.assertReason(permit("Single-family residence 1295 sf livable, 524 sf garage. Includes a casita",
                                 subcategory="Single Family (Detached)"), "new_home")

    # A casita that was applied for but never got an issue date was never approved, so it is
    # left out as not issued.
    def test_not_issued(self):
        self.assertReason(permit("New detached casita", issued=""), "not_issued")

    # "ADULT" contains the letters ADU and "GUEST BATH" contains GUEST, but neither is an ADU:
    # both are left out for having no ADU wording.
    def test_adult_and_guest_bath_are_not_adus(self):
        self.assertReason(permit("Tenant improvement for ADULT day care"), "no_adu_term")
        self.assertReason(permit("GUEST BATH REMODEL"), "no_adu_term")

    # A new house whose extra garage space may be built as a casita instead: a new home.
    def test_new_home_with_casita_option(self):
        self.assertReason(permit("New 2687 SF single story residence with a 2 car garage and a 1 car "
                                 "garage or casita in Cadence.", subcategory="Single Family (Detached)"),
                          "new_home")

    # Tempe permit for a new one-story house with a casita, under "New Single Family
    # Residential": a new home, because the house is what is new.
    def test_tempe_new_single_family_category(self):
        self.assertReason(permit("New 1-story residence with 1-story casita.", city="Tempe",
                                 category="New Single Family Residential", subcategory="Building Permit"),
                          "new_home")

    # A water-meter upgrade (Tempe) and a driveway (Mesa) for a new casita are side permits,
    # not the building permit for the casita itself, so both are left out as ancillary.
    def test_water_and_paving_permits_are_ancillary(self):
        self.assertReason(permit("Upgrade water meter for new detached casita", city="Tempe",
                                 category="Single Family Repair/Replace/Upgrade",
                                 subcategory="Water Sewer"), "ancillary_permit")
        self.assertReason(permit("Driveway for new casita", subcategory="Paving Permit"),
                          "ancillary_permit")

    # Tearing down a casita removes a home rather than adding one: left out as demolition.
    def test_demolition(self):
        self.assertReason(permit("Demolish existing casita"), "demolition")

    # Re-stuccoing a casita has no wording that creates a unit, so it is existing ADU work.
    def test_work_on_existing_adu(self):
        self.assertReason(permit("Re-stucco existing casita", subcategory="Renovations/Remodels"),
                          "existing_adu_work")


class DedupTests(unittest.TestCase):
    """Check that one ADU project with several permits is counted once, but a true second ADU counts again.

    A later counted permit at the same property within DEDUP_WINDOW_DAYS (540 days) of the
    last counted one is treated as the same project.
    """

    # A casita permit in January and a revised permit at the same property in September of
    # the same year are one project: the first is counted, the second marked a duplicate of it.
    def test_same_site_within_window_is_one_project(self):
        rows = [permit("New detached casita", number="A", issued="2024-01-10"),
                permit("Revision: new detached casita", number="B", issued="2024-09-01")]
        d = {x["permit_number"]: x for x in decide(rows)}
        self.assertEqual(d["A"]["decision"], "counted")
        self.assertEqual(d["B"]["decision"], "duplicate")
        self.assertEqual(d["B"]["duplicate_of"], "A")

    # A second ADU at the same property more than three years after the first counts again,
    # since HB 2720 allows more than one ADU per lot.
    def test_second_adu_after_window_counts(self):
        rows = [permit("New detached casita", number="A", issued="2021-01-10"),
                permit("New attached ADU", number="B", issued="2024-06-01")]
        self.assertEqual([x["decision"] for x in decide(rows)], ["counted", "counted"])

    # Two identical casita permits at two different properties are two ADUs: both counted.
    def test_different_sites_both_count(self):
        rows = [permit("New detached casita", number="A", site="s1"),
                permit("New detached casita", number="B", site="s2")]
        self.assertEqual([x["decision"] for x in decide(rows)], ["counted", "counted"])

    # The same permit number listed twice by a city is one permit: only one is kept.
    def test_repeated_permit_number_is_dropped(self):
        rows = [permit("New detached casita", number="A"), permit("New detached casita", number="A")]
        self.assertEqual(len(decide(rows)), 1)


class CountTests(unittest.TestCase):
    """Check that the yearly totals for a city account for every downloaded permit exactly once."""

    # Four Mesa permits in 2024 (a detached casita, its revision, a guest bath remodel and a
    # garage conversion) give 2 ADUs (1 detached, 1 conversion), 1 duplicate and 1 excluded,
    # and counted + duplicates + excluded equals all 4 candidate permits.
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
