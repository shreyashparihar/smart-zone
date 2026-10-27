"""
SmartZone Mumbai — Unit Tests for XGBoost Demand Pipeline & Artifacts
Validates 50,000-row expanded training dataset integrity, 48-zone schema consistency,
model artifact persistence, holdout evaluation metrics, and inference predictions.
"""

import unittest
import json
from pathlib import Path
import numpy as np
import pandas as pd
import joblib

PROJECT_ROOT = Path(__file__).parent.parent
EXPANDED_CSV = PROJECT_ROOT / "data" / "processed" / "mumbai_demand_50000.csv"
HOLDOUT_CSV = PROJECT_ROOT / "data" / "processed" / "mumbai_demand_test_real.csv"
RAW_CSV = PROJECT_ROOT / "data" / "raw" / "mumbai_citywide_demand_synthetic.csv"
MODEL_FILE = PROJECT_ROOT / "models" / "xgboost_demand_model.joblib"
METRICS_FILE = PROJECT_ROOT / "models" / "metrics.json"
METADATA_FILE = PROJECT_ROOT / "models" / "model_metadata.json"


class TestXGBoostDemandPipeline(unittest.TestCase):
    """Verifies all acceptance criteria for dataset generation, model artifacts, and predictor."""

    def test_01_expanded_dataset_dimensions_and_zones(self):
        """Expanded training CSV must contain exactly 50,000 data rows and identical 48 zones."""
        self.assertTrue(EXPANDED_CSV.is_file(), f"Expanded dataset missing at {EXPANDED_CSV}")
        df_train = pd.read_csv(EXPANDED_CSV)

        # Exactly 50,000 data rows
        self.assertEqual(len(df_train), 50000, f"Expected 50,000 rows, found {len(df_train)}")

        # Check raw zones
        df_raw = pd.read_csv(RAW_CSV)
        expected_zones = sorted(df_raw["zone"].unique())
        self.assertEqual(len(expected_zones), 48)

        # Check metadata columns and zone columns in expanded CSV
        for meta_col in ["sample_id", "block_id", "hour", "is_synthetic"]:
            self.assertIn(meta_col, df_train.columns)

        zone_cols_found = [c for c in df_train.columns if c not in ["sample_id", "block_id", "hour", "is_synthetic"]]
        self.assertEqual(sorted(zone_cols_found), expected_zones)

        # No null/NaN values allowed in expanded training set
        self.assertEqual(df_train.isna().sum().sum(), 0)

        # Demand values must be non-negative
        for z in expected_zones:
            self.assertTrue((df_train[z] >= 0).all())

    def test_02_prevent_synthetic_leakage(self):
        """Holdout hours (20-23) must not be present in training donor hours (6-19)."""
        df_train = pd.read_csv(EXPANDED_CSV)
        df_holdout = pd.read_csv(HOLDOUT_CSV)

        # Real training hours must only span hours 6 to 19
        train_hours = set(df_train["hour"].unique())
        holdout_hours = set(df_holdout["hour"].unique())

        self.assertTrue(train_hours.issubset(set(range(6, 20))), f"Training data contains unauthorized hours: {train_hours}")
        self.assertEqual(holdout_hours, {20, 21, 22, 23})
        # Mutual exclusion
        self.assertEqual(len(train_hours.intersection(holdout_hours)), 0)

    def test_03_model_artifact_integrity(self):
        """Joblib model package must reload correctly with 48 zones and 57 features."""
        self.assertTrue(MODEL_FILE.is_file(), f"Model file missing at {MODEL_FILE}")
        package = joblib.load(MODEL_FILE)

        self.assertIn("model", package)
        self.assertIn("feature_names", package)
        self.assertIn("zone_names", package)
        self.assertIn("zone_centroids", package)
        self.assertIn("hourly_profiles", package)

        self.assertEqual(len(package["zone_names"]), 48)
        self.assertEqual(len(package["zone_centroids"]), 48)
        self.assertEqual(len(package["feature_names"]), 57)

    def test_04_evaluation_metrics_reported(self):
        """Metrics JSON must contain MAE and RMSE for both XGBoost and persistence baseline."""
        self.assertTrue(METRICS_FILE.is_file(), f"Metrics file missing at {METRICS_FILE}")
        with open(METRICS_FILE, "r", encoding="utf-8") as f:
            metrics = json.load(f)

        overall = metrics.get("overall", {})
        self.assertIn("xgb_mae", overall)
        self.assertIn("xgb_rmse", overall)
        self.assertIn("baseline_mae", overall)
        self.assertIn("baseline_rmse", overall)
        self.assertEqual(overall["test_observations_count"], 192)

        # Per-zone metrics check
        per_zone = metrics.get("per_zone", {})
        self.assertEqual(len(per_zone), 48)
        self.assertIn("Dadar", per_zone)
        self.assertIn("BKC", per_zone)

    def test_05_demand_predictor_inference(self):
        """DemandPredictor must produce finite non-negative predictions for all 48 zones."""
        from ml.demand_predictor import DemandPredictor

        predictor = DemandPredictor.get_instance()
        result = predictor.predict_all_zones(hour=17, current_zone="Dadar", top_n=10)

        self.assertEqual(result["model"], "xgboost_regressor")
        self.assertEqual(result["target_slot"], 17)
        self.assertEqual(result["current_zone"], "Dadar")
        self.assertEqual(len(result["predictions"]), 48)
        self.assertEqual(len(result["recommendations"]), 10)

        # Check each zone prediction
        for pred in result["predictions"]:
            self.assertIn("zone", pred)
            self.assertIn("predicted_demand", pred)
            self.assertIn("demand_score", pred)
            self.assertIn("demand_level", pred)
            self.assertIn(pred["demand_level"], ["High", "Moderate", "Low"])
            self.assertGreaterEqual(pred["predicted_demand"], 0.0)
            self.assertTrue(np.isfinite(pred["predicted_demand"]))
            self.assertGreaterEqual(pred["approx_distance_km"], 0.0)

        # Starting zone distance must be 0.0
        current_pred = next(p for p in result["predictions"] if p["zone"] == "Dadar")
        self.assertEqual(current_pred["approx_distance_km"], 0.0)
        self.assertTrue(current_pred["is_current"])

        # Check top recommendations order
        recs = result["recommendations"]
        self.assertEqual(recs[0]["rank"], 1)
        for i in range(len(recs) - 1):
            self.assertGreaterEqual(recs[i]["ranking_score"], recs[i + 1]["ranking_score"])


if __name__ == "__main__":
    unittest.main()
