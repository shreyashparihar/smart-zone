#!/usr/bin/env python3
"""
SmartZone Mumbai — XGBoost Demand Model Training Pipeline
Trains an XGBoost regression model on the 50,000-row expanded training dataset.
Evaluates chronologically on untouched real holdout data (hours 20..23) against a persistence baseline.
Saves model artifact, metadata, and evaluation metrics.
"""

import sys
import os
import json
import argparse
from datetime import datetime, timezone
from pathlib import Path
import numpy as np
import pandas as pd
import joblib
from xgboost import XGBRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

DEFAULT_SEED = 42
DEFAULT_TRAIN_DATA = "data/processed/mumbai_demand_50000.csv"
DEFAULT_TEST_DATA = "data/processed/mumbai_demand_test_real.csv"
DEFAULT_RAW_DATA = "data/raw/mumbai_citywide_demand_synthetic.csv"
DEFAULT_MODEL_DIR = "models"


def load_raw_centroids_and_profiles(raw_path: Path):
    """Loads zone centroids and baseline hourly profiles from raw data."""
    df_raw = pd.read_csv(raw_path)
    df_raw["zone"] = df_raw["zone"].astype(str).str.strip()
    df_raw["hour"] = df_raw["hour"].astype(int)
    df_raw["demand"] = df_raw["demand"].astype(float)

    centroids = {}
    for _, row in df_raw.groupby("zone")[["latitude", "longitude"]].first().iterrows():
        centroids[row.name] = {
            "latitude": float(row["latitude"]),
            "longitude": float(row["longitude"]),
        }

    # Reference profile for hourly baseline lookup: {hour: {zone: demand}}
    profiles = {}
    for hour, group in df_raw.groupby("hour"):
        profiles[int(hour)] = {
            row["zone"]: float(row["demand"]) for _, row in group.iterrows()
        }

    return centroids, profiles, sorted(list(centroids.keys()))


def prepare_long_training_examples(df_train_wide: pd.DataFrame, zone_cols: list, centroids: dict):
    """
    Transforms wide-format bootstrap blocks into leak-free long training examples.
    Lags are computed strictly within each block_id to prevent cross-block leakage.
    """
    records = []
    
    # Group by block_id to ensure lag computations never cross block boundaries
    for block_id, block_df in df_train_wide.groupby("block_id"):
        block_sorted = block_df.sort_values(by="sample_id")
        hours = block_sorted["hour"].to_numpy()
        n_rows = len(block_sorted)
        if n_rows < 2:
            continue

        for zone in zone_cols:
            demands = block_sorted[zone].to_numpy()
            lat = centroids[zone]["latitude"]
            lon = centroids[zone]["longitude"]

            for i in range(1, n_rows):
                target_demand = float(demands[i])
                target_hour = int(hours[i])
                lag_1 = float(demands[i - 1])
                lag_2 = float(demands[i - 2]) if i >= 2 else lag_1
                rolling_mean_2 = (lag_1 + lag_2) / 2.0
                demand_diff = lag_1 - lag_2

                sin_hour = np.sin(2 * np.pi * target_hour / 24.0)
                cos_hour = np.cos(2 * np.pi * target_hour / 24.0)

                rec = {
                    "zone": zone,
                    "target_hour": target_hour,
                    "latitude": lat,
                    "longitude": lon,
                    "sin_hour": sin_hour,
                    "cos_hour": cos_hour,
                    "lag_1": lag_1,
                    "lag_2": lag_2,
                    "rolling_mean_2": rolling_mean_2,
                    "demand_diff": demand_diff,
                    "target_demand": target_demand,
                }
                records.append(rec)

    df_long = pd.DataFrame(records)
    return df_long


def prepare_real_holdout_examples(
    df_test_real: pd.DataFrame,
    df_raw: pd.DataFrame,
    zone_cols: list,
    centroids: dict,
):
    """
    Prepares test examples for the real untouched holdout hours (20..23).
    Lags are built chronologically from true previous hours (e.g. hour 19 from raw).
    """
    # Build complete chronological raw profile for test lags
    pivoted_raw = df_raw.pivot(index="hour", columns="zone", values="demand").sort_index()

    test_records = []
    holdout_hours = sorted(df_test_real["hour"].unique())

    for target_hour in holdout_hours:
        for zone in zone_cols:
            lat = centroids[zone]["latitude"]
            lon = centroids[zone]["longitude"]

            # Actual demand in holdout
            target_demand = float(pivoted_raw.loc[target_hour, zone])

            # True chronological lags
            prev_hour_1 = target_hour - 1
            prev_hour_2 = target_hour - 2

            lag_1 = float(pivoted_raw.loc[prev_hour_1, zone])
            lag_2 = float(pivoted_raw.loc[prev_hour_2, zone]) if prev_hour_2 in pivoted_raw.index else lag_1
            rolling_mean_2 = (lag_1 + lag_2) / 2.0
            demand_diff = lag_1 - lag_2

            sin_hour = np.sin(2 * np.pi * target_hour / 24.0)
            cos_hour = np.cos(2 * np.pi * target_hour / 24.0)

            rec = {
                "zone": zone,
                "target_hour": target_hour,
                "latitude": lat,
                "longitude": lon,
                "sin_hour": sin_hour,
                "cos_hour": cos_hour,
                "lag_1": lag_1,
                "lag_2": lag_2,
                "rolling_mean_2": rolling_mean_2,
                "demand_diff": demand_diff,
                "target_demand": target_demand,
                "baseline_pred": lag_1,  # Persistence baseline: predict previous period's demand
            }
            test_records.append(rec)

    return pd.DataFrame(test_records)


def encode_features(df: pd.DataFrame, zone_cols: list, feature_cols: list):
    """Encodes features into a model-ready matrix."""
    # One-hot encoding for zones
    zone_dummies = pd.get_dummies(df["zone"], prefix="zone", dtype=float)
    # Ensure all 48 zone dummy columns exist in alphabetical order
    for z in zone_cols:
        col = f"zone_{z}"
        if col not in zone_dummies.columns:
            zone_dummies[col] = 0.0
    zone_dummies = zone_dummies[[f"zone_{z}" for z in zone_cols]]

    numeric_features = df[
        ["latitude", "longitude", "target_hour", "sin_hour", "cos_hour", "lag_1", "lag_2", "rolling_mean_2", "demand_diff"]
    ].copy()

    X = pd.concat([numeric_features, zone_dummies], axis=1)
    # Align to feature_cols
    X = X[feature_cols]
    return X


def train_and_evaluate(
    df_train_long: pd.DataFrame,
    df_test_holdout: pd.DataFrame,
    zone_cols: list,
    seed: int = DEFAULT_SEED,
):
    """Trains XGBoost Regressor and evaluates against baseline on holdout."""
    zone_dummy_names = [f"zone_{z}" for z in zone_cols]
    feature_cols = [
        "latitude", "longitude", "target_hour", "sin_hour", "cos_hour",
        "lag_1", "lag_2", "rolling_mean_2", "demand_diff"
    ] + zone_dummy_names

    X_train = encode_features(df_train_long, zone_cols, feature_cols)
    y_train = df_train_long["target_demand"].to_numpy()

    X_test = encode_features(df_test_holdout, zone_cols, feature_cols)
    y_test = df_test_holdout["target_demand"].to_numpy()
    y_baseline = df_test_holdout["baseline_pred"].to_numpy()

    print(f"Training XGBoost on {len(X_train)} samples across {len(feature_cols)} features...")
    
    # Train XGBoost regressor
    xgb = XGBRegressor(
        n_estimators=120,
        max_depth=5,
        learning_rate=0.08,
        subsample=0.85,
        colsample_bytree=0.85,
        tree_method="hist",
        random_state=seed,
        n_jobs=-1,
    )
    xgb.fit(X_train, y_train)

    # Predictions (strictly clamped to non-negative)
    y_pred_xgb = np.clip(xgb.predict(X_test), 0.0, None)

    # Compute holdout metrics
    mae_baseline = float(mean_absolute_error(y_test, y_baseline))
    rmse_baseline = float(np.sqrt(mean_squared_error(y_test, y_baseline)))

    mae_xgb = float(mean_absolute_error(y_test, y_pred_xgb))
    rmse_xgb = float(np.sqrt(mean_squared_error(y_test, y_pred_xgb)))

    print(f"--> Baseline (Persistence) | MAE: {mae_baseline:.3f} | RMSE: {rmse_baseline:.3f}")
    print(f"--> XGBoost Regressor       | MAE: {mae_xgb:.3f} | RMSE: {rmse_xgb:.3f}")

    # Per-zone metrics
    df_test_holdout["y_pred_xgb"] = y_pred_xgb
    zone_metrics = {}
    for zone, group in df_test_holdout.groupby("zone"):
        z_true = group["target_demand"].to_numpy()
        z_pred = group["y_pred_xgb"].to_numpy()
        z_base = group["baseline_pred"].to_numpy()
        zone_metrics[zone] = {
            "baseline_mae": round(float(mean_absolute_error(z_true, z_base)), 3),
            "xgb_mae": round(float(mean_absolute_error(z_true, z_pred)), 3),
            "xgb_rmse": round(float(np.sqrt(mean_squared_error(z_true, z_pred))), 3),
        }

    return xgb, feature_cols, {
        "overall": {
            "xgb_mae": round(mae_xgb, 4),
            "xgb_rmse": round(rmse_xgb, 4),
            "baseline_mae": round(mae_baseline, 4),
            "baseline_rmse": round(rmse_baseline, 4),
            "mae_improvement_pct": round(((mae_baseline - mae_xgb) / mae_baseline) * 100.0, 2),
            "rmse_improvement_pct": round(((rmse_baseline - rmse_xgb) / rmse_baseline) * 100.0, 2),
            "test_observations_count": len(df_test_holdout),
            "training_examples_count": len(df_train_long),
        },
        "per_zone": zone_metrics,
    }


def main():
    parser = argparse.ArgumentParser(description="Train XGBoost model on expanded SmartZone dataset.")
    parser.add_argument("--train-data", type=str, default=DEFAULT_TRAIN_DATA)
    parser.add_argument("--test-data", type=str, default=DEFAULT_TEST_DATA)
    parser.add_argument("--raw-data", type=str, default=DEFAULT_RAW_DATA)
    parser.add_argument("--outdir", type=str, default=DEFAULT_MODEL_DIR)
    parser.add_argument("--seed", type=int, default=DEFAULT_SEED)
    args = parser.parse_args()

    project_root = Path(__file__).parent.parent
    train_path = project_root / args.train_data
    test_path = project_root / args.test_data
    raw_path = project_root / args.raw_data
    outdir = project_root / args.outdir
    outdir.mkdir(parents=True, exist_ok=True)

    print(f"==> SmartZone Mumbai: Training XGBoost Regressor (Seed={args.seed})")

    centroids, hourly_profiles, zone_cols = load_raw_centroids_and_profiles(raw_path)
    print(f"[OK] Loaded metadata: {len(zone_cols)} zones, {len(centroids)} centroids")

    df_train_wide = pd.read_csv(train_path)
    df_test_real = pd.read_csv(test_path)
    df_raw = pd.read_csv(raw_path)

    print(f"[OK] Read expanded training dataset: {len(df_train_wide)} rows")
    print(f"[OK] Read real holdout dataset: {len(df_test_real)} hours")

    df_train_long = prepare_long_training_examples(df_train_wide, zone_cols, centroids)
    print(f"[OK] Created {len(df_train_long)} long training examples without cross-block leakage")

    df_test_holdout = prepare_real_holdout_examples(df_test_real, df_raw, zone_cols, centroids)
    print(f"[OK] Created {len(df_test_holdout)} real holdout evaluation examples (hours 20..23)")

    model, feature_cols, metrics = train_and_evaluate(
        df_train_long=df_train_long,
        df_test_holdout=df_test_holdout,
        zone_cols=zone_cols,
        seed=args.seed,
    )

    # Save model package
    model_artifact_path = outdir / "xgboost_demand_model.joblib"
    model_package = {
        "version": "1.0.0",
        "model": model,
        "feature_names": feature_cols,
        "zone_names": zone_cols,
        "zone_centroids": centroids,
        "hourly_profiles": hourly_profiles,
        "metrics": metrics["overall"],
        "seed": args.seed,
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }
    joblib.dump(model_package, model_artifact_path)
    print(f"[OK] Model package saved to {model_artifact_path}")

    # Save metadata JSON
    metadata_path = outdir / "model_metadata.json"
    metadata = {
        "model_type": "XGBRegressor",
        "version": "1.0.0",
        "random_seed": args.seed,
        "training_data_path": str(train_path),
        "holdout_data_path": str(test_path),
        "training_rows_wide": len(df_train_wide),
        "training_examples_long": len(df_train_long),
        "holdout_observations_count": len(df_test_holdout),
        "zone_count": len(zone_cols),
        "feature_count": len(feature_cols),
        "features": feature_cols,
        "zones": zone_cols,
        "trained_at": model_package["trained_at"],
        "hyperparameters": {
            "n_estimators": 120,
            "max_depth": 5,
            "learning_rate": 0.08,
            "subsample": 0.85,
            "colsample_bytree": 0.85,
            "tree_method": "hist",
        },
    }
    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    print(f"[OK] Metadata saved to {metadata_path}")

    # Save metrics JSON
    metrics_path = outdir / "metrics.json"
    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)
    print(f"[OK] Evaluation metrics saved to {metrics_path}")

    print("[OK] XGBoost Model Training & Evaluation Complete!")


if __name__ == "__main__":
    main()
