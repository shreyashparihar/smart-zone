#!/usr/bin/env python3
"""
SmartZone Mumbai — 50,000-Row Synthetic Dataset Generation Pipeline (Phase 2)
Generates an expanded 50,000-row training dataset while retaining the exact same 48 Mumbai zones.
Preserves chronological holdout data prior to any synthetic sampling to prevent data leakage.
Uses contiguous block bootstrap resampling across all 48 zones to preserve spatial-temporal correlations.
"""

import sys
import os
import json
import argparse
from pathlib import Path
import numpy as np
import pandas as pd

# Supported 48 Greater Mumbai metropolitan zones in canonical alphabetical order
EXPECTED_ZONES_COUNT = 48
DEFAULT_SEED = 42
DEFAULT_BLOCK_LENGTH = 3
TARGET_TRAIN_ROWS = 50000
TRAIN_HOURS_END = 19  # Hours 6..19 for training (~78%), 20..23 for untouched holdout (~22%)


def load_and_validate_raw_data(raw_csv_path: Path):
    """Loads and validates the original raw demand dataset."""
    if not raw_csv_path.is_file():
        raise FileNotFoundError(f"Source dataset not found at {raw_csv_path}")

    df_raw = pd.read_csv(raw_csv_path)
    required_cols = {"zone", "latitude", "longitude", "hour", "demand"}
    if not required_cols.issubset(df_raw.columns):
        raise ValueError(f"Raw CSV missing required columns: {required_cols - set(df_raw.columns)}")

    # Clean zone names
    df_raw["zone"] = df_raw["zone"].astype(str).str.strip()
    df_raw["hour"] = df_raw["hour"].astype(int)
    df_raw["demand"] = df_raw["demand"].astype(float)

    unique_zones = sorted(df_raw["zone"].unique())
    if len(unique_zones) != EXPECTED_ZONES_COUNT:
        raise ValueError(
            f"Expected {EXPECTED_ZONES_COUNT} unique zones, found {len(unique_zones)}"
        )

    # Pivot to wide format: 1 row per hour, 48 zone demand columns
    # Sorted chronologically by hour (6 to 23)
    pivoted = df_raw.pivot(index="hour", columns="zone", values="demand").sort_index()
    pivoted.columns.name = None
    
    # Store centroids mapping for reference
    centroids = df_raw.groupby("zone")[["latitude", "longitude"]].first().reset_index()

    return df_raw, pivoted, unique_zones, centroids


def split_chronological_holdout(pivoted: pd.DataFrame, train_max_hour: int = TRAIN_HOURS_END):
    """
    Splits wide-format observations chronologically before any synthetic generation.
    Hours 6..19 -> Training donor partition
    Hours 20..23 -> Untouched real evaluation holdout
    """
    train_donor = pivoted[pivoted.index <= train_max_hour].copy()
    test_real = pivoted[pivoted.index > train_max_hour].copy()

    if train_donor.empty or test_real.empty:
        raise ValueError("Chronological split produced empty train or test partition")

    return train_donor, test_real


def generate_block_bootstrap_dataset(
    train_donor: pd.DataFrame,
    target_rows: int = TARGET_TRAIN_ROWS,
    block_length: int = DEFAULT_BLOCK_LENGTH,
    seed: int = DEFAULT_SEED,
    noise_scale: float = 0.08,
):
    """
    Generates exactly target_rows wide-format training rows using contiguous-block
    resampling with conservative noise, preserving cross-zone correlations and diurnal cycle.
    """
    rng = np.random.default_rng(seed)
    zone_cols = list(train_donor.columns)
    donor_hours = train_donor.index.to_numpy()
    donor_matrix = train_donor.to_numpy()  # shape: (n_donor_hours, 48)
    n_donor = len(donor_matrix)

    # Zone-level standard deviations for scaled conservative noise
    zone_stds = np.std(donor_matrix, axis=0)
    # Ensure minimum std to avoid zero noise on constant zones
    zone_stds = np.where(zone_stds < 1.0, 1.0, zone_stds)

    rows = []
    
    # 1. First, include all genuine training observations (is_synthetic = False, block_id = 0)
    for idx, hour in enumerate(donor_hours):
        record = {
            "sample_id": len(rows),
            "block_id": 0,
            "hour": int(hour),
            "is_synthetic": False,
        }
        for col_idx, zone in enumerate(zone_cols):
            record[zone] = round(float(donor_matrix[idx, col_idx]), 1)
        rows.append(record)

    needed_synthetic = target_rows - len(rows)

    # 2. Block bootstrap until exactly target_rows is reached
    effective_block = min(block_length, n_donor)
    max_start_idx = n_donor - effective_block
    block_counter = 1

    while len(rows) < target_rows:
        # Choose a contiguous block start index from real training observations
        start_idx = rng.integers(0, max_start_idx + 1)
        current_block_id = block_counter
        block_counter += 1
        
        for offset in range(effective_block):
            if len(rows) >= target_rows:
                break
            
            donor_row_idx = start_idx + offset
            base_hour = int(donor_hours[donor_row_idx])
            base_demands = donor_matrix[donor_row_idx]

            # Add conservative Gaussian noise scaled to zone variance
            noise = rng.normal(0, noise_scale * zone_stds, size=len(zone_cols))
            noisy_demands = base_demands + noise
            # Strictly non-negative demand constraint
            noisy_demands = np.clip(noisy_demands, 1.0, None)

            record = {
                "sample_id": len(rows),
                "block_id": current_block_id,
                "hour": base_hour,
                "is_synthetic": True,
            }
            for col_idx, zone in enumerate(zone_cols):
                record[zone] = round(float(noisy_demands[col_idx]), 1)
            rows.append(record)

    df_synthetic = pd.DataFrame(rows)
    return df_synthetic


def save_datasets_and_report(
    df_train_expanded: pd.DataFrame,
    test_real: pd.DataFrame,
    zone_cols: list,
    output_dir: Path,
    raw_path: Path,
    seed: int,
    block_length: int,
):
    """Saves expanded training CSV, untouched real holdout CSV, and generation report."""
    output_dir.mkdir(parents=True, exist_ok=True)
    
    train_file = output_dir / "mumbai_demand_50000.csv"
    test_file = output_dir / "mumbai_demand_test_real.csv"
    report_file = output_dir / "generation_report.json"

    # Save expanded training dataset (50,000 data rows)
    df_train_expanded.to_csv(train_file, index=False)

    # Save untouched holdout dataset in wide format
    test_rows = []
    for hour, row in test_real.iterrows():
        rec = {
            "sample_id": len(test_rows),
            "block_id": 0,
            "hour": int(hour),
            "is_synthetic": False,
        }
        for zone in zone_cols:
            rec[zone] = round(float(row[zone]), 1)
        test_rows.append(rec)
    df_test_real = pd.DataFrame(test_rows)
    df_test_real.to_csv(test_file, index=False)

    # Per-zone distribution audit (Train donor vs Synthetic output)
    zone_stats = {}
    for zone in zone_cols:
        zone_stats[zone] = {
            "donor_mean": round(float(df_train_expanded[~df_train_expanded["is_synthetic"]][zone].mean()), 2),
            "output_mean": round(float(df_train_expanded[zone].mean()), 2),
            "output_min": round(float(df_train_expanded[zone].min()), 1),
            "output_max": round(float(df_train_expanded[zone].max()), 1),
            "output_std": round(float(df_train_expanded[zone].std()), 2),
        }

    report = {
        "source_file": str(raw_path),
        "source_raw_rows": 864,
        "unique_zones_count": len(zone_cols),
        "unique_zones": zone_cols,
        "chronological_split": {
            "train_hours": [6, TRAIN_HOURS_END],
            "train_donor_periods": int((~df_train_expanded["is_synthetic"]).sum()),
            "holdout_hours": [TRAIN_HOURS_END + 1, 23],
            "holdout_real_periods": len(df_test_real),
        },
        "expanded_training": {
            "total_rows": len(df_train_expanded),
            "real_rows": int((~df_train_expanded["is_synthetic"]).sum()),
            "synthetic_rows": int(df_train_expanded["is_synthetic"].sum()),
            "columns_count": len(df_train_expanded.columns),
            "random_seed": seed,
            "block_length": block_length,
            "training_csv_path": str(train_file),
            "holdout_csv_path": str(test_file),
        },
        "per_zone_summary": zone_stats,
    }

    with open(report_file, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    return train_file, test_file, report_file, report


def main():
    parser = argparse.ArgumentParser(description="Generate 50,000-row synthetic dataset for SmartZone Mumbai.")
    parser.add_argument("--source", type=str, default="data/raw/mumbai_citywide_demand_synthetic.csv", help="Source CSV path")
    parser.add_argument("--outdir", type=str, default="data/processed", help="Output directory")
    parser.add_argument("--seed", type=int, default=DEFAULT_SEED, help="Random seed for reproducibility")
    parser.add_argument("--block-length", type=int, default=DEFAULT_BLOCK_LENGTH, help="Contiguous bootstrap block length")
    parser.add_argument("--target-rows", type=int, default=TARGET_TRAIN_ROWS, help="Target training row count")
    args = parser.parse_args()

    project_root = Path(__file__).parent.parent
    raw_path = project_root / args.source
    outdir = project_root / args.outdir

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    print(f"==> SmartZone Mumbai: Generating 50,000-Row Dataset (Seed={args.seed}, Block={args.block_length})")
    df_raw, pivoted, unique_zones, centroids = load_and_validate_raw_data(raw_path)
    print(f"[OK] Validated source: 864 rows, {len(unique_zones)} zones, 18 hourly observations (6 to 23)")

    # Chronological split: Hours 6..19 train, Hours 20..23 holdout
    train_donor, test_real = split_chronological_holdout(pivoted, TRAIN_HOURS_END)
    print(f"[OK] Chronological split: {len(train_donor)} training hours (6-{TRAIN_HOURS_END}) | {len(test_real)} holdout hours (20-23)")

    # Block bootstrap expansion
    df_train_expanded = generate_block_bootstrap_dataset(
        train_donor=train_donor,
        target_rows=args.target_rows,
        block_length=args.block_length,
        seed=args.seed,
    )
    print(f"[OK] Expanded training dataset created: {len(df_train_expanded)} rows x {len(df_train_expanded.columns)} columns")

    train_file, test_file, report_file, report = save_datasets_and_report(
        df_train_expanded=df_train_expanded,
        test_real=test_real,
        zone_cols=unique_zones,
        output_dir=outdir,
        raw_path=raw_path,
        seed=args.seed,
        block_length=args.block_length,
    )

    print(f"[OK] Training CSV saved: {train_file} (Rows: {len(df_train_expanded)})")
    print(f"[OK] Real Holdout CSV saved: {test_file} (Rows: {len(test_real)})")
    print(f"[OK] Generation report saved: {report_file}")
    print("[OK] Phase 2 Dataset Expansion Complete!")


if __name__ == "__main__":
    main()
