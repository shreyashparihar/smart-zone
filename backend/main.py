"""
SmartZone Mumbai — FastAPI Backend (Phase 6)
Anonymously persists driver feedback for HCI project evaluation.
Explicit guardrails:
- No personal identifiers (no names, phone numbers, Ola accounts).
- No continuous GPS tracking.
- No Reinforcement Learning (RL / RLHF) or automatic model retraining.
- Skipped responses are distinctly flagged, never recorded as 0 rides.
"""

import os
from pathlib import Path
from typing import Optional, List, Dict, Any
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
import pandas as pd

from backend.database import (
    init_db,
    insert_feedback,
    get_all_feedback,
    get_feedback_summary,
)

# Load supported zones from dataset to validate submissions
CSV_PATH = Path(__file__).parent.parent / "data" / "mumbai_citywide_demand_synthetic.csv"
if CSV_PATH.is_file():
    df_zones = pd.read_csv(CSV_PATH)
    VALID_ZONES = set(df_zones["zone"].unique())
else:
    VALID_ZONES = {
        "Airoli", "Andheri", "BKC", "Bandra", "Bandra Kurla Complex", "Belapur",
        "Bhandup", "Borivali", "Byculla", "Chembur", "Churchgate", "Colaba",
        "Dadar", "Dahisar", "Fort", "Ghatkopar", "Girgaon", "Goregaon",
        "Govandi", "Jogeshwari", "Kandivali", "Khar", "Kurla", "Kurla East",
        "Lower Parel", "Mahim", "Malad", "Mankhurd", "Marine Lines", "Matunga",
        "Mira Road", "Mulund", "Mumbai Central", "Nalasopara", "Nerul", "Powai",
        "Sanpada", "Santacruz", "Seawoods", "Sion", "Thane", "Vasai", "Vashi",
        "Vikhroli", "Vile Parle", "Virar", "Wadala", "Worli"
    }

ALLOWED_RIDE_COUNTS = {
    "0", "1", "2", "3", "4", "5+",
    "skip", "skip / did not wait", "skip / did not wait in this zone",
}

app = FastAPI(
    title="SmartZone Mumbai Feedback API",
    description="HCI Decision-Support Cab Driver Feedback Storage (Evaluation Only)",
    version="1.0.0",
)

# Enable CORS for frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


class FeedbackCreate(BaseModel):
    zone: str = Field(..., description="Zone where driver waited")
    hour: int = Field(..., ge=6, le=23, description="Starting hour of time slot (6-23)")
    time_slot_label: str = Field(..., description="Human-readable time slot label")
    reported_ride_count: str = Field(..., description="Personal ride count category or Skip")
    displayed_demand: Optional[int] = Field(None, description="Demand estimate displayed during query")
    displayed_rank: Optional[int] = Field(None, description="Rank displayed during query")
    displayed_score: Optional[float] = Field(None, description="Heuristic score displayed during query")

    @field_validator("zone")
    def validate_zone(cls, v: str) -> str:
        clean_zone = v.strip()
        if clean_zone not in VALID_ZONES:
            raise ValueError(
                f"Unsupported locality '{clean_zone}'. Must be one of the 48 supported Mumbai zones."
            )
        return clean_zone

    @field_validator("reported_ride_count")
    def validate_count(cls, v: str) -> str:
        clean_val = v.strip().lower()
        if clean_val not in ALLOWED_RIDE_COUNTS and not clean_val.startswith("skip"):
            raise ValueError(
                f"Invalid ride count '{v}'. Expected one of: 0, 1, 2, 3, 4, 5+, or Skip."
            )
        return v.strip()


class FeedbackResponse(BaseModel):
    status: str
    id: int
    is_skipped: bool
    message: str
    privacy_note: str


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "SmartZone Mumbai Feedback Backend",
        "supported_zones_count": len(VALID_ZONES),
        "online_learning_enabled": False,  # Explicit guardrail
    }


@app.post("/api/feedback", response_model=FeedbackResponse, status_code=status.HTTP_201_CREATED)
def submit_feedback(data: FeedbackCreate):
    is_skipped = data.reported_ride_count.strip().lower().startswith("skip")

    try:
        row_id = insert_feedback(
            zone=data.zone,
            hour=data.hour,
            time_slot_label=data.time_slot_label,
            reported_ride_count=data.reported_ride_count,
            is_skipped=is_skipped,
            displayed_demand=data.displayed_demand,
            displayed_rank=data.displayed_rank,
            displayed_score=data.displayed_score,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to persist feedback: {e}",
        )

    msg = (
        "Skipped feedback response acknowledged and recorded."
        if is_skipped
        else f"Feedback for {data.zone} recorded successfully."
    )

    return FeedbackResponse(
        status="success",
        id=row_id,
        is_skipped=is_skipped,
        message=msg,
        privacy_note=(
            "Response is anonymized and stored locally for HCI project evaluation. "
            "Driver self-reported trips do not retrain or alter synthetic demand rankings."
        ),
    )


@app.get("/api/feedback")
def list_feedback():
    records = get_all_feedback()
    return {
        "count": len(records),
        "records": records,
    }


@app.get("/api/feedback/summary")
def get_summary():
    summary = get_feedback_summary()
    return {
        "status": "success",
        "summary": summary,
        "evaluation_notice": (
            "Self-reported driver rides reflect individual driver waiting experiences "
            "and are not equivalent to total passenger pickup demand."
        ),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
