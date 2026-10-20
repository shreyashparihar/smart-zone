#!/usr/bin/env python3
"""
Unit tests for SmartZone Mumbai Feedback API & Persistence (Phase 6).
Tests:
- Valid feedback submission
- Unsupported zone rejection
- Invalid hour range rejection (< 6 or > 23)
- Invalid ride count rejection
- Skipped feedback handling (properly flags is_skipped, avoids false 0)
- SQLite database persistence & summary calculations
- Model non-mutation verification (ranking and demand are untouched)
"""

import unittest
import tempfile
import os
from pathlib import Path
from fastapi.testclient import TestClient

from backend.main import app
from backend.database import (
    init_db,
    insert_feedback,
    get_all_feedback,
    get_feedback_summary,
)
from scripts.ranking import rank_zones


class TestFeedbackAPI(unittest.TestCase):

    def setUp(self):
        # Create an isolated temporary SQLite database for each test
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.test_db_path = Path(self.tmp_dir.name) / "test_feedback.db"
        os.environ["SMARTZONE_FEEDBACK_DB"] = str(self.test_db_path)
        init_db(str(self.test_db_path))

        self.client = TestClient(app)

    def tearDown(self):
        if "SMARTZONE_FEEDBACK_DB" in os.environ:
            del os.environ["SMARTZONE_FEEDBACK_DB"]
        self.tmp_dir.cleanup()

    def test_valid_submission(self):
        """Test submitting valid feedback for Dadar at hour 17."""
        payload = {
            "zone": "Dadar",
            "hour": 17,
            "time_slot_label": "05:00 PM – 06:00 PM",
            "reported_ride_count": "2",
            "displayed_demand": 68,
            "displayed_rank": 3,
            "displayed_score": 0.825,
        }
        res = self.client.post("/api/feedback", json=payload)
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertEqual(data["status"], "success")
        self.assertFalse(data["is_skipped"])
        self.assertIn("recorded successfully", data["message"])
        self.assertIn("anonymized", data["privacy_note"].lower())

        # Verify persisted in SQLite
        records = get_all_feedback(str(self.test_db_path))
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["zone"], "Dadar")
        self.assertEqual(records[0]["hour"], 17)
        self.assertEqual(records[0]["reported_ride_count"], "2")
        self.assertEqual(records[0]["is_skipped"], 0)

    def test_invalid_unsupported_zone(self):
        """Test that submitting a non-Mumbai or unsupported zone fails."""
        payload = {
            "zone": "Kothrud",  # Not in the Mumbai CSV dataset
            "hour": 17,
            "time_slot_label": "05:00 PM – 06:00 PM",
            "reported_ride_count": "3",
        }
        res = self.client.post("/api/feedback", json=payload)
        self.assertEqual(res.status_code, 422)  # Unprocessable Entity
        self.assertIn("Unsupported locality", res.text)

    def test_invalid_hour_range(self):
        """Test that hours < 6 or > 23 fail validation."""
        # Low hour (5 AM)
        payload_low = {
            "zone": "Andheri",
            "hour": 5,
            "time_slot_label": "05:00 AM – 06:00 AM",
            "reported_ride_count": "1",
        }
        res_low = self.client.post("/api/feedback", json=payload_low)
        self.assertEqual(res_low.status_code, 422)

        # High hour (24)
        payload_high = {
            "zone": "Andheri",
            "hour": 24,
            "time_slot_label": "12:00 AM",
            "reported_ride_count": "1",
        }
        res_high = self.client.post("/api/feedback", json=payload_high)
        self.assertEqual(res_high.status_code, 422)

    def test_invalid_ride_count_option(self):
        """Test that invalid ride counts are rejected."""
        payload = {
            "zone": "BKC",
            "hour": 10,
            "time_slot_label": "10:00 AM – 11:00 AM",
            "reported_ride_count": "100",  # Not an allowed category
        }
        res = self.client.post("/api/feedback", json=payload)
        self.assertEqual(res.status_code, 422)
        self.assertIn("Invalid ride count", res.text)

    def test_skipped_feedback_handling(self):
        """
        Test that skipping feedback is explicitly flagged as is_skipped=True,
        and never recorded as numeric 0 rides.
        """
        payload = {
            "zone": "Colaba",
            "hour": 20,
            "time_slot_label": "08:00 PM – 09:00 PM",
            "reported_ride_count": "Skip / Did not wait in this zone",
        }
        res = self.client.post("/api/feedback", json=payload)
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertTrue(data["is_skipped"])

        # Check SQLite
        records = get_all_feedback(str(self.test_db_path))
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["is_skipped"], 1)
        self.assertNotEqual(records[0]["reported_ride_count"], "0")

        # Check summary breakdown
        summary = get_feedback_summary(str(self.test_db_path))
        self.assertEqual(summary["total_submissions"], 1)
        self.assertEqual(summary["skipped_submissions"], 1)
        self.assertEqual(summary["completed_submissions"], 0)

    def test_feedback_does_not_mutate_rankings_or_demand(self):
        """
        CRITICAL GUARDRAIL: Feedback must NEVER retrain model, alter weights,
        or change demand values in the MVP.
        """
        test_zones = [
            {"zone": "Dadar", "latitude": 19.0178, "longitude": 72.8478, "demand": 50},
            {"zone": "Andheri", "latitude": 19.1136, "longitude": 72.8697, "demand": 80},
            {"zone": "BKC", "latitude": 19.067, "longitude": 72.869, "demand": 85},
        ]

        # 1. Ranking before any feedback
        initial_ranking = rank_zones("Dadar", test_zones, top_n=2)
        initial_scores = [(r["zone"], r["ranking_score"], r["demand"]) for r in initial_ranking]

        # 2. Submit high ride count for Andheri and low for BKC
        self.client.post("/api/feedback", json={
            "zone": "Andheri", "hour": 17, "time_slot_label": "05:00 PM – 06:00 PM", "reported_ride_count": "5+"
        })
        self.client.post("/api/feedback", json={
            "zone": "BKC", "hour": 17, "time_slot_label": "05:00 PM – 06:00 PM", "reported_ride_count": "0"
        })

        # 3. Ranking after feedback must remain 100% IDENTICAL
        post_ranking = rank_zones("Dadar", test_zones, top_n=2)
        post_scores = [(r["zone"], r["ranking_score"], r["demand"]) for r in post_ranking]

        self.assertEqual(initial_scores, post_scores, "Feedback illegally altered ranking heuristic!")


if __name__ == "__main__":
    unittest.main()
