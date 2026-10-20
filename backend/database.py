"""
SmartZone Mumbai — Feedback Storage SQLite Database Layer
Stores driver-reported ride counts strictly for HCI evaluation.
No personal identifiers, no GPS breadcrumbs, no reinforcement learning retraining.
"""

import sqlite3
import os
from pathlib import Path
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional

DEFAULT_DB_PATH = Path(__file__).parent / "feedback.db"


def get_db_path(custom_path: Optional[str] = None) -> Path:
    if custom_path:
        return Path(custom_path)
    # Check env var or default
    env_path = os.getenv("SMARTZONE_FEEDBACK_DB")
    if env_path:
        return Path(env_path)
    return DEFAULT_DB_PATH


def get_db_connection(db_path: Optional[str] = None) -> sqlite3.Connection:
    target_path = get_db_path(db_path)
    target_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target_path))
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: Optional[str] = None) -> None:
    """Initializes feedback table and indexes if not already created."""
    conn = get_db_connection(db_path)
    cursor = conn.cursor()

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS feedback (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at TEXT NOT NULL,
        zone TEXT NOT NULL,
        hour INTEGER NOT NULL,
        time_slot_label TEXT NOT NULL,
        reported_ride_count TEXT NOT NULL,
        is_skipped INTEGER NOT NULL DEFAULT 0,
        displayed_demand INTEGER,
        displayed_rank INTEGER,
        displayed_score REAL
    );
    """)

    cursor.execute("CREATE INDEX IF NOT EXISTS idx_feedback_zone ON feedback(zone);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_feedback_hour ON feedback(hour);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback(created_at);")

    conn.commit()
    conn.close()


def insert_feedback(
    zone: str,
    hour: int,
    time_slot_label: str,
    reported_ride_count: str,
    is_skipped: bool,
    displayed_demand: Optional[int] = None,
    displayed_rank: Optional[int] = None,
    displayed_score: Optional[float] = None,
    created_at: Optional[str] = None,
    db_path: Optional[str] = None,
) -> int:
    """
    Inserts an anonymous feedback record and returns the new row id.
    """
    init_db(db_path)
    conn = get_db_connection(db_path)
    cursor = conn.cursor()

    timestamp = created_at or datetime.now(timezone.utc).isoformat()

    cursor.execute(
        """
        INSERT INTO feedback (
            created_at, zone, hour, time_slot_label,
            reported_ride_count, is_skipped,
            displayed_demand, displayed_rank, displayed_score
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            timestamp,
            zone,
            hour,
            time_slot_label,
            reported_ride_count,
            1 if is_skipped else 0,
            displayed_demand,
            displayed_rank,
            displayed_score,
        ),
    )

    row_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return row_id


def get_all_feedback(db_path: Optional[str] = None) -> List[Dict[str, Any]]:
    """Returns all recorded feedback records sorted by newest first."""
    init_db(db_path)
    conn = get_db_connection(db_path)
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM feedback ORDER BY id DESC")
    rows = cursor.fetchall()
    conn.close()

    return [dict(r) for r in rows]


def get_feedback_summary(db_path: Optional[str] = None) -> Dict[str, Any]:
    """Generates aggregate summary statistics for evaluation reporting."""
    init_db(db_path)
    conn = get_db_connection(db_path)
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) AS total FROM feedback")
    total = cursor.fetchone()["total"]

    cursor.execute("SELECT COUNT(*) AS skipped FROM feedback WHERE is_skipped = 1")
    skipped = cursor.fetchone()["skipped"]

    cursor.execute("""
        SELECT reported_ride_count, COUNT(*) AS count
        FROM feedback
        WHERE is_skipped = 0
        GROUP BY reported_ride_count
        ORDER BY count DESC
    """)
    ride_distribution = {r["reported_ride_count"]: r["count"] for r in cursor.fetchall()}

    cursor.execute("""
        SELECT zone, COUNT(*) AS count
        FROM feedback
        GROUP BY zone
        ORDER BY count DESC
        LIMIT 10
    """)
    top_zones = {r["zone"]: r["count"] for r in cursor.fetchall()}

    conn.close()

    return {
        "total_submissions": total,
        "completed_submissions": total - skipped,
        "skipped_submissions": skipped,
        "ride_count_distribution": ride_distribution,
        "top_reported_zones": top_zones,
    }
