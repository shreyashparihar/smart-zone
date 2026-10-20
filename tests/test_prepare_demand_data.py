#!/usr/bin/env python3
"""
Unit tests for scripts/prepare_demand_data.py
Tests:
- Valid dataset processing & schema
- Missing columns detection
- Missing/null values detection
- Invalid hours detection
- Inconsistent coordinates detection
- Duplicate / near-coincident coordinates detection & flagging
"""

import unittest
import tempfile
import json
from pathlib import Path
import pandas as pd

from scripts.prepare_demand_data import (
    validate_dataframe,
    prepare_demand_data,
    REQUIRED_COLUMNS,
    haversine_km,
)


class TestPrepareDemandData(unittest.TestCase):

    def setUp(self):
        # Sample minimal valid data
        self.sample_valid_data = pd.DataFrame([
            {"zone": "Dadar", "latitude": 19.0178, "longitude": 72.8478, "hour": 6, "demand": 45},
            {"zone": "Dadar", "latitude": 19.0178, "longitude": 72.8478, "hour": 7, "demand": 50},
            {"zone": "Andheri", "latitude": 19.1136, "longitude": 72.8697, "hour": 6, "demand": 60},
            {"zone": "Andheri", "latitude": 19.1136, "longitude": 72.8697, "hour": 7, "demand": 65},
        ])

    def test_valid_input_processing(self):
        """Test that valid input passes validation and produces expected schema."""
        result = validate_dataframe(self.sample_valid_data)
        self.assertTrue(result["is_valid"])
        self.assertEqual(result["row_count"], 4)
        self.assertEqual(result["unique_zones_count"], 2)
        self.assertEqual(result["hour_range"], [6, 7])
        self.assertEqual(result["demand_range"], [45, 65])

    def test_missing_columns(self):
        """Test that omitting any required column raises ValueError."""
        for col in REQUIRED_COLUMNS:
            df_missing = self.sample_valid_data.drop(columns=[col])
            with self.assertRaises(ValueError) as ctx:
                validate_dataframe(df_missing)
            self.assertIn("missing required columns", str(ctx.exception).lower())

    def test_missing_values(self):
        """Test that null/missing values in required columns raise ValueError."""
        df_nulls = self.sample_valid_data.copy()
        df_nulls.loc[0, "demand"] = None
        with self.assertRaises(ValueError) as ctx:
            validate_dataframe(df_nulls)
        self.assertIn("contain missing/null values", str(ctx.exception).lower())

    def test_invalid_hours(self):
        """Test that hours outside 6-23 range raise ValueError."""
        # Test hour too low (< 6)
        df_low_hour = self.sample_valid_data.copy()
        df_low_hour.loc[0, "hour"] = 5
        with self.assertRaises(ValueError) as ctx:
            validate_dataframe(df_low_hour)
        self.assertIn("invalid hours", str(ctx.exception).lower())

        # Test hour too high (> 23)
        df_high_hour = self.sample_valid_data.copy()
        df_high_hour.loc[0, "hour"] = 24
        with self.assertRaises(ValueError) as ctx:
            validate_dataframe(df_high_hour)
        self.assertIn("invalid hours", str(ctx.exception).lower())

    def test_inconsistent_coordinates_per_zone(self):
        """Test that inconsistent coordinates for the same zone raise ValueError."""
        df_inconsistent = self.sample_valid_data.copy()
        # Change Dadar's coordinates in the second row
        df_inconsistent.loc[1, "latitude"] = 19.0500
        with self.assertRaises(ValueError) as ctx:
            validate_dataframe(df_inconsistent)
        self.assertIn("inconsistent coordinates", str(ctx.exception).lower())

    def test_duplicate_and_near_coincident_coordinates(self):
        """
        Test that zones with identical or near-coincident coordinates (< 500m)
        are flagged in overlaps without altering their data.
        """
        # BKC and Bandra Kurla Complex at 111m distance
        df_near = pd.DataFrame([
            {"zone": "BKC", "latitude": 19.067, "longitude": 72.869, "hour": 6, "demand": 70},
            {"zone": "Bandra Kurla Complex", "latitude": 19.068, "longitude": 72.869, "hour": 6, "demand": 75},
        ])
        result = validate_dataframe(df_near)
        self.assertTrue(result["is_valid"])
        overlaps = result["flagged_overlaps"]
        self.assertEqual(len(overlaps), 1)
        self.assertIn("BKC", overlaps[0]["zones"])
        self.assertIn("Bandra Kurla Complex", overlaps[0]["zones"])
        self.assertAlmostEqual(overlaps[0]["distance_meters"], 111.2, places=0)
        self.assertIn("Preserve distinct records", overlaps[0]["treatment"])

    def test_full_dataset_execution_and_metadata(self):
        """
        Test end-to-end processing of the actual mumbai_citywide_demand_synthetic.csv
        and verify metadata integrity.
        """
        with tempfile.TemporaryDirectory() as tmpdir:
            out_json = Path(tmpdir) / "output.json"
            payload = prepare_demand_data(
                "data/mumbai_citywide_demand_synthetic.csv",
                output_paths=[out_json]
            )

            # 1. Output file exists
            self.assertTrue(out_json.exists())

            # 2. Metadata compliance
            meta = payload["metadata"]
            self.assertEqual(meta["city"], "Mumbai")
            self.assertEqual(meta["data_type"], "synthetic_demo")
            self.assertIn("reliability not validated", meta["reliability"].lower())
            self.assertEqual(meta["total_records"], 864)
            self.assertEqual(meta["unique_zones_count"], 48)
            self.assertEqual(meta["hour_range"], [6, 23])

            # 3. Check BKC overlap was flagged in metadata
            flagged = meta["flagged_overlaps"]
            self.assertTrue(any("BKC" in f["zones"] for f in flagged))

            # 4. Check record schema
            first_rec = payload["records"][0]
            self.assertIn("zone", first_rec)
            self.assertIn("latitude", first_rec)
            self.assertIn("longitude", first_rec)
            self.assertIn("hour", first_rec)
            self.assertIn("demand", first_rec)
            self.assertEqual(first_rec["data_type"], "synthetic_demo")

            # 5. Check by_zone_hour lookup structure
            self.assertIn("Dadar", payload["by_zone_hour"])
            self.assertEqual(len(payload["by_zone_hour"]["Dadar"]), 18)


if __name__ == "__main__":
    unittest.main()
