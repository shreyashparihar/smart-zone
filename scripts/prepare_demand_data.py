#!/usr/bin/env python3
"""
SmartZone Mumbai — Data Preparation Script (Phase 3)
Validates mumbai_citywide_demand_synthetic.csv, checks constraints,
flags coordinate overlaps (BKC vs Bandra Kurla Complex), and exports
a clean, structured JSON file with explicit synthetic demonstration metadata.
"""

import sys
import os
import json
import math
from pathlib import Path
from datetime import datetime, timezone
import pandas as pd

REQUIRED_COLUMNS = ["zone", "latitude", "longitude", "hour", "demand"]
VALID_HOUR_MIN = 6
VALID_HOUR_MAX = 23
MUMBAI_LAT_MIN = 18.5
MUMBAI_LAT_MAX = 20.0
MUMBAI_LON_MIN = 72.5
MUMBAI_LON_MAX = 73.5


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great-circle distance between two points in km."""
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2.0) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2.0) ** 2)
    return 2.0 * R * math.asin(math.sqrt(a))


def validate_dataframe(df: pd.DataFrame) -> dict:
    """
    Validates the demand DataFrame against schema and business constraints.
    Returns a dict with validation results and flags.
    Raises ValueError on fatal schema violations.
    """
    # 1. Check required columns
    missing_cols = [col for col in REQUIRED_COLUMNS if col not in df.columns]
    if missing_cols:
        raise ValueError(f"Schema violation: missing required columns: {missing_cols}")

    # 2. Check missing / null values
    null_counts = df[REQUIRED_COLUMNS].isnull().sum()
    cols_with_nulls = null_counts[null_counts > 0].to_dict()
    if cols_with_nulls:
        raise ValueError(f"Data violation: columns contain missing/null values: {cols_with_nulls}")

    # 3. Type parsing & validation
    parsed_df = df.copy()
    try:
        parsed_df["zone"] = parsed_df["zone"].astype(str).str.strip()
        parsed_df["latitude"] = parsed_df["latitude"].astype(float)
        parsed_df["longitude"] = parsed_df["longitude"].astype(float)
        parsed_df["hour"] = parsed_df["hour"].astype(int)
        parsed_df["demand"] = parsed_df["demand"].astype(int)
    except Exception as e:
        raise ValueError(f"Data type conversion failed: {e}")

    # 4. Check hour range (6 through 23)
    invalid_hours = parsed_df[~parsed_df["hour"].between(VALID_HOUR_MIN, VALID_HOUR_MAX)]
    if not invalid_hours.empty:
        raise ValueError(
            f"Invalid hours detected: expected range {VALID_HOUR_MIN}-{VALID_HOUR_MAX}, "
            f"found invalid values: {invalid_hours['hour'].unique().tolist()}"
        )

    # 5. Check latitude & longitude bounds
    invalid_lats = parsed_df[~parsed_df["latitude"].between(MUMBAI_LAT_MIN, MUMBAI_LAT_MAX)]
    if not invalid_lats.empty:
        raise ValueError(
            f"Latitude out of Mumbai bounds ({MUMBAI_LAT_MIN}-{MUMBAI_LAT_MAX}): "
            f"{invalid_lats['latitude'].unique().tolist()}"
        )

    invalid_lons = parsed_df[~parsed_df["longitude"].between(MUMBAI_LON_MIN, MUMBAI_LON_MAX)]
    if not invalid_lons.empty:
        raise ValueError(
            f"Longitude out of Mumbai bounds ({MUMBAI_LON_MIN}-{MUMBAI_LON_MAX}): "
            f"{invalid_lons['longitude'].unique().tolist()}"
        )

    # 6. Check coordinate consistency per zone
    coords_per_zone = parsed_df.groupby("zone")[["latitude", "longitude"]].nunique()
    inconsistent = coords_per_zone[(coords_per_zone["latitude"] > 1) | (coords_per_zone["longitude"] > 1)]
    if not inconsistent.empty:
        raise ValueError(f"Inconsistent coordinates detected for zones:\n{inconsistent}")

    # 7. Check for duplicate or near-coincident zone centroids
    unique_zones_df = parsed_df[["zone", "latitude", "longitude"]].drop_duplicates()
    zone_records = unique_zones_df.to_dict("records")
    flagged_overlaps = []

    for i in range(len(zone_records)):
        for j in range(i + 1, len(zone_records)):
            z1 = zone_records[i]
            z2 = zone_records[j]
            dist_km = haversine_km(z1["latitude"], z1["longitude"], z2["latitude"], z2["longitude"])
            if dist_km < 0.5:  # within 500 meters
                flagged_overlaps.append({
                    "zones": [z1["zone"], z2["zone"]],
                    "coordinates": {
                        z1["zone"]: [z1["latitude"], z1["longitude"]],
                        z2["zone"]: [z2["latitude"], z2["longitude"]],
                    },
                    "distance_meters": round(dist_km * 1000.0, 1),
                    "treatment": (
                        "Preserve distinct records without merging or deletion. "
                        "Coordinates remain exact for Haversine distance calculations. "
                        "Apply visual jitter / offset in map rendering layer only."
                    ),
                })

    return {
        "is_valid": True,
        "parsed_df": parsed_df,
        "row_count": len(parsed_df),
        "unique_zones_count": len(unique_zones_df),
        "hour_range": [int(parsed_df["hour"].min()), int(parsed_df["hour"].max())],
        "demand_range": [int(parsed_df["demand"].min()), int(parsed_df["demand"].max())],
        "flagged_overlaps": flagged_overlaps,
    }


def prepare_demand_data(csv_path: str, output_paths: list = None) -> dict:
    """
    Loads CSV, validates integrity, constructs structured payload with metadata,
    and writes to specified output paths.
    """
    resolved_path = Path(csv_path)
    if not resolved_path.is_file():
        # Fallbacks
        for candidate in [
            Path("data/mumbai_citywide_demand_synthetic.csv"),
            Path("mumbai_citywide_demand_synthetic.csv"),
            Path(__file__).parent.parent / "data" / "mumbai_citywide_demand_synthetic.csv",
        ]:
            if candidate.is_file():
                resolved_path = candidate
                break

    if not resolved_path.is_file():
        raise FileNotFoundError(f"Source dataset not found at {csv_path}")

    print(f"Reading dataset from: {resolved_path.resolve()}")
    df = pd.read_csv(resolved_path)

    # Validate
    validation = validate_dataframe(df)
    parsed_df = validation["parsed_df"]

    # Build unique zones list
    zones_df = parsed_df[["zone", "latitude", "longitude"]].drop_duplicates().sort_values("zone")
    zones_list = [
        {
            "zone": row["zone"],
            "latitude": float(row["latitude"]),
            "longitude": float(row["longitude"]),
        }
        for _, row in zones_df.iterrows()
    ]

    # Build clean record items
    records = []
    for _, row in parsed_df.iterrows():
        records.append({
            "zone": row["zone"],
            "latitude": float(row["latitude"]),
            "longitude": float(row["longitude"]),
            "hour": int(row["hour"]),
            "demand": int(row["demand"]),
            "data_type": "synthetic_demo",
        })

    # Build fast indexed lookups by hour and by zone
    by_hour = {}
    for hour in range(VALID_HOUR_MIN, VALID_HOUR_MAX + 1):
        hour_df = parsed_df[parsed_df["hour"] == hour]
        by_hour[str(hour)] = [
            {
                "zone": r["zone"],
                "latitude": float(r["latitude"]),
                "longitude": float(r["longitude"]),
                "demand": int(r["demand"]),
            }
            for _, r in hour_df.iterrows()
        ]

    by_zone_hour = {}
    for zone in zones_df["zone"]:
        z_df = parsed_df[parsed_df["zone"] == zone]
        by_zone_hour[zone] = {str(int(r["hour"])): int(r["demand"]) for _, r in z_df.iterrows()}

    # Construct final payload with rich metadata
    payload = {
        "metadata": {
            "city": "Mumbai",
            "scope": "Greater Mumbai Metropolitan Region",
            "data_type": "synthetic_demo",
            "reliability": "Synthetic demo data — prediction reliability not validated against live or historical trip records",
            "notes": (
                "Dataset provides synthetic aggregate hourly demand estimates across 48 named zones. "
                "No raw trips, passenger information, or road traffic are included. "
                "Road travel times are not available in this version."
            ),
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "source_file": resolved_path.name,
            "total_records": len(records),
            "unique_zones_count": len(zones_list),
            "hour_range": validation["hour_range"],
            "demand_range": validation["demand_range"],
            "flagged_overlaps": validation["flagged_overlaps"],
        },
        "zones": zones_list,
        "by_hour": by_hour,
        "by_zone_hour": by_zone_hour,
        "records": records,
    }

    # Determine output destinations
    if not output_paths:
        output_paths = [
            Path("data/mumbai_demand_processed.json"),
            Path("frontend/public/data/mumbai_demand_processed.json"),
        ]

    for out in output_paths:
        out_path = Path(out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
        print(f"Exported clean JSON to: {out_path.resolve()} ({out_path.stat().st_size / 1024:.1f} KB)")

    print("\nData Preparation Summary:")
    print(f"  - Total records: {payload['metadata']['total_records']}")
    print(f"  - Unique zones: {payload['metadata']['unique_zones_count']}")
    print(f"  - Hours covered: {payload['metadata']['hour_range'][0]} to {payload['metadata']['hour_range'][1]}")
    print(f"  - Demand range: {payload['metadata']['demand_range'][0]} to {payload['metadata']['demand_range'][1]}")
    print(f"  - Flagged overlaps: {len(payload['metadata']['flagged_overlaps'])} zone pair(s) flagged (< 500m apart)")
    for o in payload["metadata"]["flagged_overlaps"]:
        print(f"    * {o['zones'][0]} vs {o['zones'][1]} ({o['distance_meters']}m)")

    return payload


if __name__ == "__main__":
    src = sys.argv[1] if len(sys.argv) > 1 else "data/mumbai_citywide_demand_synthetic.csv"
    prepare_demand_data(src)
