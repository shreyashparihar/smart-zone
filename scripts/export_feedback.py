#!/usr/bin/env python3
"""
SmartZone Mumbai — Feedback Export & Reporting Script (Phase 6)
Exports and summarizes anonymous driver feedback collected in SQLite for HCI evaluation.
"""

import sys
import os
from pathlib import Path
import pandas as pd

# Add repo root to sys.path
sys.path.insert(0, str(Path(__file__).parent.parent))

from backend.database import get_all_feedback, get_feedback_summary, DEFAULT_DB_PATH


def export_feedback(db_path: str = None, csv_out_path: str = None) -> None:
    records = get_all_feedback(db_path)
    summary = get_feedback_summary(db_path)

    print("=" * 75)
    print("SMARTZONE MUMBAI — DRIVER FEEDBACK EVALUATION REPORT")
    print("=" * 75)
    print(f"Database: {db_path or DEFAULT_DB_PATH}\n")

    print(f"1. Total Submissions: {summary['total_submissions']}")
    print(f"   - Completed responses : {summary['completed_submissions']}")
    print(f"   - Skipped responses   : {summary['skipped_submissions']}")

    print("\n2. Reported Ride Count Distribution (Completed Submissions):")
    if summary["ride_count_distribution"]:
        for rides, count in summary["ride_count_distribution"].items():
            print(f"   - {rides:>5} rides : {count} submissions")
    else:
        print("   (No completed submissions yet)")

    print("\n3. Top Reported Zones:")
    if summary["top_reported_zones"]:
        for zone, count in summary["top_reported_zones"].items():
            print(f"   - {zone:<20} : {count} submissions")
    else:
        print("   (No submissions yet)")

    # Print table if records exist
    if records:
        df = pd.DataFrame(records)
        print("\n4. Recent Submissions (Latest 10):")
        cols_to_show = ["id", "created_at", "zone", "hour", "reported_ride_count", "is_skipped"]
        if "displayed_demand" in df.columns:
            cols_to_show.append("displayed_demand")
        display_df = df[cols_to_show].head(10)
        print(display_df.to_string(index=False))

        # Export to CSV
        target_csv = Path(csv_out_path or "data/feedback_export.csv")
        target_csv.parent.mkdir(parents=True, exist_ok=True)
        df.to_csv(target_csv, index=False)
        print(f"\n[OK] Full export written to: {target_csv.resolve()} ({len(df)} rows)")
    else:
        print("\n4. Submissions: Database is currently empty.")

    print("\n" + "=" * 75)
    print("NOTE: Feedback is anonymous and used exclusively for HCI evaluation.")
    print("It does NOT alter synthetic demand values or recommendation ranking models.")
    print("=" * 75)


if __name__ == "__main__":
    db = sys.argv[1] if len(sys.argv) > 1 else None
    csv_out = sys.argv[2] if len(sys.argv) > 2 else "data/feedback_export.csv"
    export_feedback(db, csv_out)
