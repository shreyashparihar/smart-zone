"""
SmartZone Mumbai — Integration Tests for FastAPI XGBoost Demand Endpoints
Tests /api/health, /api/model/info, /api/predict (GET and POST), and error handling.
"""

import unittest
from fastapi.testclient import TestClient
from backend.main import app


class TestPredictionApi(unittest.TestCase):
    """Verifies all backend prediction routes and validation rules."""

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_01_health_check_endpoint(self):
        """Health check returns 200 with model loaded status."""
        resp = self.client.get("/api/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "healthy")
        self.assertEqual(data["supported_zones_count"], 48)
        self.assertEqual(data["online_learning_enabled"], False)
        self.assertTrue(data["ml_model_loaded"])
        self.assertEqual(data["ml_model_type"], "XGBRegressor")

    def test_02_model_info_endpoint(self):
        """Model info endpoint returns model version, 48 zones, 57 features, and metrics."""
        resp = self.client.get("/api/model/info")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["model_type"], "XGBRegressor")
        self.assertEqual(data["zones_count"], 48)
        self.assertEqual(data["features_count"], 57)
        self.assertIn("metrics", data)
        self.assertIn("xgb_mae", data["metrics"])

    def test_03_predict_get_endpoint_valid(self):
        """GET /api/predict returns 48 zones and 10 ranked recommendations."""
        resp = self.client.get("/api/predict?hour=17&current_zone=Dadar&top_n=10")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["model"], "xgboost_regressor")
        self.assertEqual(data["target_slot"], 17)
        self.assertEqual(data["current_zone"], "Dadar")
        self.assertEqual(len(data["predictions"]), 48)
        self.assertEqual(len(data["recommendations"]), 10)

        # Check prediction structure
        bkc = next(p for p in data["predictions"] if p["zone"] == "BKC")
        self.assertIn("predicted_demand", bkc)
        self.assertIn("demand_score", bkc)
        self.assertIn("demand_level", bkc)
        self.assertIn("approx_distance_km", bkc)

    def test_04_predict_post_endpoint_valid(self):
        """POST /api/predict with valid payload returns 200."""
        payload = {
            "hour": 9,
            "current_zone": "Andheri",
            "top_n": 5,
        }
        resp = self.client.post("/api/predict", json=payload)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["target_slot"], 9)
        self.assertEqual(data["current_zone"], "Andheri")
        self.assertEqual(len(data["recommendations"]), 5)

    def test_05_predict_invalid_hour_rejected(self):
        """Invalid hour (e.g. 5 or 24) must return 400 or 422 error."""
        resp = self.client.get("/api/predict?hour=25&current_zone=Dadar")
        self.assertIn(resp.status_code, [400, 422])

        resp_early = self.client.get("/api/predict?hour=4&current_zone=Dadar")
        self.assertIn(resp_early.status_code, [400, 422])

    def test_06_predict_unsupported_zone_rejected(self):
        """Locality outside the 48 Mumbai zones must return 400 error."""
        resp = self.client.get("/api/predict?hour=17&current_zone=Kothrud")
        self.assertEqual(resp.status_code, 400)
        self.assertIn("Unsupported locality", resp.json()["detail"])


if __name__ == "__main__":
    unittest.main()
