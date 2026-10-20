#!/usr/bin/env python3
"""
Unit tests for distance-aware ranking logic (Phase 5).
Tests:
- Haversine distance accuracy and 0-distance handling
- Ranking formula & 0.70/0.30 weight balance
- Deterministic ordering and multi-key tie breaking
- Top 5 and Top 10 slicing
- Current zone handling ("Current area / consider staying")
- Normalization edge cases (equal min/max values)
- Plain-language trade-off summary text generation
- Real synthetic dataset example outputs verification
"""

import unittest
import json
from pathlib import Path

from scripts.ranking import (
    haversine_km,
    rank_zones,
    generate_trade_off_text,
    RANKING_CONFIG,
)


class TestRankingLogic(unittest.TestCase):

    def setUp(self):
        # Controlled mock dataset for exact score verification
        self.mock_zones = [
            {"zone": "Dadar", "latitude": 19.0178, "longitude": 72.8478, "demand": 50},
            {"zone": "Lower Parel", "latitude": 19.0000, "longitude": 72.8300, "demand": 70},
            {"zone": "Andheri", "latitude": 19.1136, "longitude": 72.8697, "demand": 80},
            {"zone": "Colaba", "latitude": 18.9067, "longitude": 72.8147, "demand": 40},
            {"zone": "Borivali", "latitude": 19.2300, "longitude": 72.8567, "demand": 85},
            {"zone": "Bandra", "latitude": 19.0544, "longitude": 72.8402, "demand": 60},
            {"zone": "Kurla", "latitude": 19.0650, "longitude": 72.8790, "demand": 55},
        ]

    def test_haversine_distances(self):
        """Test Haversine distance calculations."""
        # 1. Zero distance for identical coordinates
        self.assertEqual(haversine_km(19.0178, 72.8478, 19.0178, 72.8478), 0.0)

        # 2. Known distance between Dadar and Bandra (~4-5 km)
        dist_dadar_bandra = haversine_km(19.0178, 72.8478, 19.0544, 72.8402)
        self.assertTrue(3.5 <= dist_dadar_bandra <= 5.5, f"Expected ~4.1 km, got {dist_dadar_bandra}")

        # 3. Overlapping zones BKC and Bandra Kurla Complex (0.1 km / 111m)
        dist_bkc = haversine_km(19.067, 72.869, 19.068, 72.869)
        self.assertEqual(dist_bkc, 0.1)

    def test_ranking_weights_and_configuration(self):
        """Test that weights adhere to the locked 0.70 / 0.30 formula."""
        self.assertEqual(RANKING_CONFIG["DEMAND_WEIGHT"], 0.70)
        self.assertEqual(RANKING_CONFIG["PROXIMITY_WEIGHT"], 0.30)
        self.assertIn("reliability not validated", RANKING_CONFIG["RELIABILITY_STATUS"].lower())

    def test_top5_and_top10_slicing(self):
        """Test top 5 and top 10 bounds."""
        top5 = rank_zones("Dadar", self.mock_zones, top_n=5)
        self.assertEqual(len(top5), 5)
        self.assertEqual(top5[0]["rank"], 1)
        self.assertEqual(top5[4]["rank"], 5)

        # Asking for top 10 from 6 candidate zones returns all 6 candidates
        top10 = rank_zones("Dadar", self.mock_zones, top_n=10)
        self.assertEqual(len(top10), 6)

    def test_current_zone_handling(self):
        """Test that current zone is excluded by default or annotated if included."""
        # By default, current zone should NOT be in destination recommendations
        recs = rank_zones("Dadar", self.mock_zones, top_n=5, include_current_zone=False)
        self.assertFalse(any(r["zone"] == "Dadar" for r in recs))

        # If included, current zone must have the specific status label
        recs_with_current = rank_zones("Dadar", self.mock_zones, top_n=10, include_current_zone=True)
        dadar_rec = next(r for r in recs_with_current if r["zone"] == "Dadar")
        self.assertTrue(dadar_rec["is_current_zone"])
        self.assertEqual(dadar_rec["status_label"], "Current area / consider staying")

    def test_deterministic_ties(self):
        """Test tie-breaking: identical score falls back to demand, distance, and name."""
        tied_zones = [
            {"zone": "Start", "latitude": 19.0, "longitude": 72.8, "demand": 50},
            {"zone": "Zone B", "latitude": 19.1, "longitude": 72.8, "demand": 60},
            {"zone": "Zone A", "latitude": 19.1, "longitude": 72.8, "demand": 60},
        ]
        recs = rank_zones("Start", tied_zones, top_n=2)
        # Zone A and Zone B have identical demand and distance. Alphabetical tie-break: Zone A first
        self.assertEqual(recs[0]["zone"], "Zone A")
        self.assertEqual(recs[1]["zone"], "Zone B")

    def test_normalization_edge_cases(self):
        """Test safety when all demands or all distances are identical."""
        # Case 1: Identical demand across all zones
        same_demand = [
            {"zone": "Center", "latitude": 19.0, "longitude": 72.8, "demand": 50},
            {"zone": "Near", "latitude": 19.01, "longitude": 72.8, "demand": 50},
            {"zone": "Far", "latitude": 19.5, "longitude": 72.8, "demand": 50},
        ]
        recs = rank_zones("Center", same_demand, top_n=2)
        # Demand scores should be 1.0; closer zone should rank first due to proximity
        self.assertEqual(recs[0]["zone"], "Near")
        self.assertEqual(recs[0]["demand_score"], 1.0)
        self.assertEqual(recs[1]["zone"], "Far")

        # Case 2: Identical distance across all zones
        same_dist = [
            {"zone": "Center", "latitude": 19.0, "longitude": 72.8, "demand": 50},
            {"zone": "HighDemand", "latitude": 19.05, "longitude": 72.8, "demand": 80},
            {"zone": "LowDemand", "latitude": 19.05, "longitude": 72.8, "demand": 30},
        ]
        recs2 = rank_zones("Center", same_dist, top_n=2)
        self.assertEqual(recs2[0]["zone"], "HighDemand")
        self.assertEqual(recs2[0]["proximity_score"], 1.0)

    def test_trade_off_text_generation(self):
        """Test trade-off explanation logic between zones."""
        zone_high_far = {"zone": "Andheri", "demand": 80, "approx_distance_km": 15.0}
        zone_low_near = {"zone": "Bandra", "demand": 55, "approx_distance_km": 4.0}

        # Trade-off case
        text = generate_trade_off_text(zone_high_far, zone_low_near, "Dadar")
        self.assertIn("Trade-off:", text)
        self.assertIn("higher estimated demand (80 vs 55)", text)
        self.assertIn("longer travel", text)

        # Dominance case
        zone_dominant = {"zone": "Kurla", "demand": 85, "approx_distance_km": 3.0}
        text2 = generate_trade_off_text(zone_dominant, zone_low_near, "Dadar")
        self.assertIn("higher estimated demand (85 vs 55)", text2)
        self.assertIn("is closer (3.0 km vs 4.0 km", text2)

    def test_real_synthetic_dataset_examples(self):
        """
        Loads the actual processed synthetic dataset and tests ranking from Dadar at 17:00 (5 PM).
        Prints formatted example outputs for audit review.
        """
        json_path = Path("frontend/public/data/mumbai_demand_processed.json")
        with open(json_path, "r", encoding="utf-8") as f:
            data = json.load(f)

        hour_17_records = data["by_hour"]["17"]
        self.assertEqual(len(hour_17_records), 48)

        # Rank Top 5 from Dadar at 17:00
        top5_dadar = rank_zones("Dadar", hour_17_records, top_n=5)
        self.assertEqual(len(top5_dadar), 5)

        print("\n" + "=" * 70)
        print("EXAMPLE OUTPUT: TOP 5 RECOMMENDATIONS (FROM DADAR @ 17:00 / 5 PM)")
        print("=" * 70)
        for r in top5_dadar:
            print(
                f"Rank #{r['rank']} | {r['zone']:<22} | "
                f"Demand: {r['demand']:2d} (norm: {r['demand_score']:.2f}) | "
                f"Dist: {r['approx_distance_km']:4.1f} km (norm: {r['proximity_score']:.2f}) | "
                f"Score: {r['ranking_score']:.3f}"
            )

        # Compare Rank 1 and Rank 2
        tradeoff = generate_trade_off_text(top5_dadar[0], top5_dadar[1], "Dadar")
        print("\nSIDE-BY-SIDE TRADE-OFF SUMMARY (RANK #1 vs RANK #2):")
        print(f"  {tradeoff}")
        print("=" * 70 + "\n")


if __name__ == "__main__":
    unittest.main()
