"""
SmartZone Mumbai — XGBoost Demand Predictor & Inference Service
Loads persisted XGBoost model and produces 48-zone next-hour demand predictions,
deterministic distance-aware ranking, and demand level classifications.
"""

import math
from pathlib import Path
from typing import Dict, List, Any, Optional, Tuple
import numpy as np
import pandas as pd
import joblib

DEFAULT_MODEL_PATH = Path(__file__).parent.parent / "models" / "xgboost_demand_model.joblib"


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Computes straight-line distance in kilometers using the Haversine formula."""
    if lat1 == lat2 and lon1 == lon2:
        return 0.0
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2.0) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2.0) ** 2)
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(R * c, 1)


class DemandPredictor:
    """Inference engine for XGBoost-based next-period Mumbai demand forecasting."""

    _instance = None

    def __init__(self, model_path: Optional[Path] = None):
        self.model_path = Path(model_path) if model_path else DEFAULT_MODEL_PATH
        self.loaded = False
        self.model = None
        self.feature_names: List[str] = []
        self.zone_names: List[str] = []
        self.zone_centroids: Dict[str, Dict[str, float]] = {}
        self.hourly_profiles: Dict[int, Dict[str, float]] = {}
        self.metrics: Dict[str, Any] = {}
        self.version: str = "1.0.0"
        self._load_model()

    @classmethod
    def get_instance(cls, model_path: Optional[Path] = None):
        """Singleton accessor for efficient reuse across API requests."""
        if cls._instance is None:
            cls._instance = cls(model_path)
        return cls._instance

    def _load_model(self):
        """Loads persisted model package from joblib artifact."""
        if not self.model_path.is_file():
            raise FileNotFoundError(
                f"Trained XGBoost model artifact not found at {self.model_path}. "
                f"Please run `python scripts/train_demand_model.py` first."
            )

        package = joblib.load(self.model_path)
        self.model = package["model"]
        self.feature_names = package["feature_names"]
        self.zone_names = package["zone_names"]
        self.zone_centroids = package["zone_centroids"]
        self.hourly_profiles = package["hourly_profiles"]
        self.metrics = package.get("metrics", {})
        self.version = package.get("version", "1.0.0")
        self.loaded = True

    def validate_inputs(self, hour: int, current_zone: str):
        """Validates planning hour and locality."""
        if not isinstance(hour, int) or hour < 6 or hour > 23:
            raise ValueError(f"Invalid planning hour '{hour}'. Must be an integer between 6 and 23.")

        clean_zone = current_zone.strip()
        if clean_zone not in self.zone_centroids:
            raise ValueError(
                f"Unsupported locality '{current_zone}'. Must be one of the 48 supported Mumbai zones."
            )
        return hour, clean_zone

    def build_features(self, target_hour: int) -> pd.DataFrame:
        """
        Builds feature matrix for all 48 zones for the target hour,
        strictly mirroring the training feature engineering.
        """
        rows = []
        sin_hour = np.sin(2 * np.pi * target_hour / 24.0)
        cos_hour = np.cos(2 * np.pi * target_hour / 24.0)

        for zone in self.zone_names:
            centroid = self.zone_centroids[zone]
            lat = centroid["latitude"]
            lon = centroid["longitude"]

            # Chronological lags from baseline profiles
            if target_hour > 6:
                prev_h1 = target_hour - 1
                prev_h2 = target_hour - 2 if target_hour - 2 >= 6 else prev_h1
                lag_1 = float(self.hourly_profiles.get(prev_h1, {}).get(zone, 30.0))
                lag_2 = float(self.hourly_profiles.get(prev_h2, {}).get(zone, lag_1))
            else:
                # Early morning hour 6: use previous night or base profile
                lag_1 = float(self.hourly_profiles.get(23, {}).get(zone, 25.0))
                lag_2 = float(self.hourly_profiles.get(22, {}).get(zone, lag_1))

            rolling_mean_2 = (lag_1 + lag_2) / 2.0
            demand_diff = lag_1 - lag_2

            row = {
                "zone": zone,
                "latitude": lat,
                "longitude": lon,
                "target_hour": target_hour,
                "sin_hour": sin_hour,
                "cos_hour": cos_hour,
                "lag_1": lag_1,
                "lag_2": lag_2,
                "rolling_mean_2": rolling_mean_2,
                "demand_diff": demand_diff,
            }
            # Zone one-hot dummies
            for z in self.zone_names:
                row[f"zone_{z}"] = 1.0 if z == zone else 0.0

            rows.append(row)

        df_feats = pd.DataFrame(rows)
        X = df_feats[self.feature_names]
        return X

    def predict_all_zones(
        self,
        hour: int,
        current_zone: str,
        top_n: int = 10,
        demand_weight: float = 0.70,
        proximity_weight: float = 0.30,
    ) -> Dict[str, Any]:
        """
        Executes ML prediction for all 48 zones, computes normalized scores,
        tertile demand levels, straight-line distances, and ranked recommendations.
        """
        target_hour, clean_current_zone = self.validate_inputs(hour, current_zone)
        curr_centroid = self.zone_centroids[clean_current_zone]
        curr_lat = curr_centroid["latitude"]
        curr_lon = curr_centroid["longitude"]

        # Build feature matrix and predict
        X = self.build_features(target_hour)
        raw_predictions = self.model.predict(X)

        # Strictly non-negative post-processing
        clamped_preds = np.clip(raw_predictions, 0.0, None)

        min_demand = float(np.min(clamped_preds))
        max_demand = float(np.max(clamped_preds))
        demand_span = max(max_demand - min_demand, 1e-4)

        # Tertile thresholds for High/Moderate/Low classification
        t1 = min_demand + demand_span * (1.0 / 3.0)
        t2 = min_demand + demand_span * (2.0 / 3.0)

        zone_items = []
        for idx, zone in enumerate(self.zone_names):
            pred_demand = round(float(clamped_preds[idx]), 1)
            dist_km = haversine_km(curr_lat, curr_lon, self.zone_centroids[zone]["latitude"], self.zone_centroids[zone]["longitude"])
            
            # Scaled 0-100 display score relative to current hour's distribution
            demand_score = round(100.0 * (pred_demand - min_demand) / demand_span, 1)

            if pred_demand >= t2:
                demand_level = "High"
                level_color = "#ff4757"
            elif pred_demand >= t1:
                demand_level = "Moderate"
                level_color = "#ffa502"
            else:
                demand_level = "Low"
                level_color = "#70a1ff"

            is_current = (zone == clean_current_zone)

            zone_items.append({
                "zone": zone,
                "latitude": self.zone_centroids[zone]["latitude"],
                "longitude": self.zone_centroids[zone]["longitude"],
                "predicted_demand": pred_demand,
                "demand_score": demand_score,
                "demand_level": demand_level,
                "level_color": level_color,
                "approx_distance_km": dist_km,
                "is_current": is_current,
                "status_label": "Current area / consider staying" if is_current else "Recommended destination",
            })

        # Rank candidate destinations (excluding current zone by default)
        candidates = [z for z in zone_items if not z["is_current"]]
        min_dist = min(c["approx_distance_km"] for c in candidates)
        max_dist = max(c["approx_distance_km"] for c in candidates)
        dist_span = max(max_dist - min_dist, 1e-4)

        scored_candidates = []
        for c in candidates:
            # 0..1 normalized scores for ranking formula
            norm_demand = (c["predicted_demand"] - min_demand) / demand_span
            norm_prox = (max_dist - c["approx_distance_km"]) / dist_span
            ranking_score = round(demand_weight * norm_demand + proximity_weight * norm_prox, 4)

            item = dict(c)
            item["norm_demand_score"] = round(norm_demand, 4)
            item["norm_proximity_score"] = round(norm_prox, 4)
            item["ranking_score"] = ranking_score
            scored_candidates.append(item)

        # Deterministic sort: ranking score DESC, predicted demand DESC, distance ASC, zone ASC
        scored_candidates.sort(
            key=lambda x: (-x["ranking_score"], -x["predicted_demand"], x["approx_distance_km"], x["zone"])
        )

        for rank_idx, item in enumerate(scored_candidates):
            item["rank"] = rank_idx + 1

        top_recommendations = scored_candidates[:top_n]

        return {
            "model": "xgboost_regressor",
            "model_version": self.version,
            "forecast_horizon": "next_hour",
            "target_slot": target_hour,
            "current_zone": clean_current_zone,
            "is_synthetic_demo": True,
            "provenance_note": (
                "Demand predictions generated by XGBoost Regressor trained on 50,000-row expanded training dataset. "
                "Illustrative decision-support demonstration only; prediction reliability not validated on real historical taxi bookings."
            ),
            "distance_calculation": "Haversine approximate straight-line distance (km)",
            "ranking_formula": f"{demand_weight:.2f} * normalized_demand + {proximity_weight:.2f} * normalized_proximity",
            "thresholds": {
                "min_predicted_demand": round(min_demand, 1),
                "max_predicted_demand": round(max_demand, 1),
                "moderate_cutoff": round(t1, 1),
                "high_cutoff": round(t2, 1),
            },
            "predictions_count": len(zone_items),
            "predictions": zone_items,
            "recommendations": top_recommendations,
        }
