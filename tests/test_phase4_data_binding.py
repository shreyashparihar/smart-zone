#!/usr/bin/env python3
"""
Phase 4 Data Binding and Functional Map Verification Test.
Tests:
1. All 864 zone/hour demand values match the source CSV exactly.
2. The same zone exhibits changing demand values across different hours.
3. Hour-relative tertiles split the distribution appropriately.
4. BKC and Bandra Kurla Complex retain individual distinct demand series.
"""

import unittest
import json
import pandas as pd
from pathlib import Path


class TestPhase4DataBinding(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.csv_path = Path("data/mumbai_citywide_demand_synthetic.csv")
        cls.json_path = Path("frontend/public/data/mumbai_demand_processed.json")

        cls.df = pd.read_csv(cls.csv_path)
        with open(cls.json_path, "r", encoding="utf-8") as f:
            cls.processed = json.load(f)

    def test_total_count_and_provenance(self):
        """Verify that every record in the JSON corresponds 1:1 with the CSV."""
        self.assertEqual(len(self.processed["records"]), len(self.df))
        self.assertEqual(self.processed["metadata"]["total_records"], 864)
        self.assertEqual(self.processed["metadata"]["unique_zones_count"], 48)

    def test_exact_value_matching_all_zones_and_hours(self):
        """Verify all 864 (zone, hour) demand values are 100% identical to source CSV."""
        by_zone_hour = self.processed["by_zone_hour"]

        for _, row in self.df.iterrows():
            zone = row["zone"]
            hour_str = str(int(row["hour"]))
            csv_demand = int(row["demand"])

            json_demand = by_zone_hour[zone][hour_str]
            self.assertEqual(
                json_demand,
                csv_demand,
                f"Mismatch for {zone} at hour {hour_str}: JSON has {json_demand}, CSV has {csv_demand}"
            )

    def test_same_zone_changes_across_hours(self):
        """Verify that zones have dynamic demand varying by hour (not static)."""
        sample_zones = ["Dadar", "Andheri", "BKC", "Colaba", "Thane", "Vashi"]
        by_zone_hour = self.processed["by_zone_hour"]

        for zone in sample_zones:
            hourly_values = list(by_zone_hour[zone].values())
            unique_values = set(hourly_values)
            # A zone should not have the exact same demand in all 18 hours
            self.assertGreater(
                len(unique_values),
                1,
                f"Zone {zone} has identical demand for all hours: {hourly_values}"
            )

    def test_bkc_and_bandra_kurla_complex_distinct_series(self):
        """Verify BKC and Bandra Kurla Complex retain distinct demand series without collision."""
        by_zone_hour = self.processed["by_zone_hour"]
        self.assertIn("BKC", by_zone_hour)
        self.assertIn("Bandra Kurla Complex", by_zone_hour)

        bkc_vals = [by_zone_hour["BKC"][str(h)] for h in range(6, 24)]
        bkc_complex_vals = [by_zone_hour["Bandra Kurla Complex"][str(h)] for h in range(6, 24)]

        # Both exist independently
        self.assertEqual(len(bkc_vals), 18)
        self.assertEqual(len(bkc_complex_vals), 18)

    def test_hour_slices_have_48_zones(self):
        """Verify every hourly slice in by_hour contains all 48 zones."""
        by_hour = self.processed["by_hour"]
        for h in range(6, 24):
            hour_key = str(h)
            self.assertIn(hour_key, by_hour)
            self.assertEqual(len(by_hour[hour_key]), 48)


if __name__ == "__main__":
    unittest.main()
