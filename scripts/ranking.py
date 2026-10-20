#!/usr/bin/env python3
"""
SmartZone Mumbai — Distance-Aware Ranking Logic (Phase 5)
Deterministic, explainable heuristic balancing normalized demand and proximity.

Formula:
  ranking_score = 0.70 * demand_score + 0.30 * proximity_score
where:
  demand_score = (demand - min_demand) / (max_demand - min_demand)
  proximity_score = (max_distance - distance) / (max_distance - min_distance)
"""

import math
from typing import List, Dict, Any, Tuple, Optional

# Named configuration constant for weights and documentation
RANKING_CONFIG = {
    "DEMAND_WEIGHT": 0.70,
    "PROXIMITY_WEIGHT": 0.30,
    "HEURISTIC_NOTE": (
        "Documented heuristic balancing normalized hourly demand and proximity. "
        "This is an explainable decision-support heuristic, not a scientifically optimal policy. "
        "Does not represent predicted earnings or guaranteed ride chance."
    ),
    "RELIABILITY_STATUS": "Synthetic demo data — reliability not validated",
    "TRAVEL_TIME_STATUS": "Not available in this version (road routing disabled)",
}


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Approximate straight-line distance in kilometers using the Haversine formula."""
    if lat1 == lat2 and lon1 == lon2:
        return 0.0
    R = 6371.0  # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2.0) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2.0) ** 2)
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(R * c, 1)


def rank_zones(
    starting_zone_name: str,
    zones_data: List[Dict[str, Any]],
    top_n: int = 5,
    include_current_zone: bool = False,
    demand_weight: float = None,
    proximity_weight: float = None,
) -> List[Dict[str, Any]]:
    """
    Ranks candidate zones deterministically based on demand and proximity.

    Args:
        starting_zone_name: Name of the driver's current zone.
        zones_data: List of dicts with 'zone', 'latitude', 'longitude', 'demand'.
        top_n: Number of zones to return (e.g. 5 or 10).
        include_current_zone: Whether to include the starting zone in the destinations list.
        demand_weight: Custom weight for demand (defaults to RANKING_CONFIG).
        proximity_weight: Custom weight for proximity (defaults to RANKING_CONFIG).

    Returns:
        List of ranked zone dicts with scores, distances, and ranks.
    """
    w_demand = demand_weight if demand_weight is not None else RANKING_CONFIG["DEMAND_WEIGHT"]
    w_prox = proximity_weight if proximity_weight is not None else RANKING_CONFIG["PROXIMITY_WEIGHT"]

    # Locate starting zone
    starting_zone = next((z for z in zones_data if z["zone"] == starting_zone_name), None)
    if not starting_zone:
        raise ValueError(f"Starting zone '{starting_zone_name}' not found in zones data")

    # Compute distances for all zones
    zones_with_dist = []
    for z in zones_data:
        dist = haversine_km(
            starting_zone["latitude"], starting_zone["longitude"],
            z["latitude"], z["longitude"]
        )
        is_current = (z["zone"] == starting_zone_name)
        zones_with_dist.append({
            **z,
            "approx_distance_km": dist,
            "is_current_zone": is_current,
            "status_label": "Current area / consider staying" if is_current else "Recommended destination",
            "reliability_status": RANKING_CONFIG["RELIABILITY_STATUS"],
            "road_travel_time": RANKING_CONFIG["TRAVEL_TIME_STATUS"],
        })

    # Separate candidates from current zone if required
    candidates = zones_with_dist if include_current_zone else [z for z in zones_with_dist if not z["is_current_zone"]]
    if not candidates:
        return []

    # Calculate min/max for normalization
    demands = [c["demand"] for c in candidates]
    min_demand = min(demands)
    max_demand = max(demands)

    distances = [c["approx_distance_km"] for c in candidates]
    min_dist = min(distances)
    max_dist = max(distances)

    # Compute scores
    scored = []
    for c in candidates:
        # Demand score: 0 to 1
        if max_demand == min_demand:
            d_score = 1.0
        else:
            d_score = (c["demand"] - min_demand) / (max_demand - min_demand)

        # Proximity score: 0 to 1 (closer is higher)
        if max_dist == min_dist:
            p_score = 1.0
        else:
            p_score = (max_dist - c["approx_distance_km"]) / (max_dist - min_dist)

        total_score = round((w_demand * d_score) + (w_prox * p_score), 4)

        scored.append({
            **c,
            "demand_score": round(d_score, 4),
            "proximity_score": round(p_score, 4),
            "ranking_score": total_score,
        })

    # Deterministic multi-key sort:
    # 1. ranking_score descending
    # 2. demand descending
    # 3. distance ascending
    # 4. zone name ascending
    scored.sort(
        key=lambda x: (
            -x["ranking_score"],
            -x["demand"],
            x["approx_distance_km"],
            x["zone"]
        )
    )

    # Assign ranks
    for idx, item in enumerate(scored):
        item["rank"] = idx + 1

    return scored[:top_n]


def generate_trade_off_text(
    zone_a: Dict[str, Any],
    zone_b: Dict[str, Any],
    starting_zone_name: str
) -> str:
    """
    Generates plain-language, data-driven trade-off explanation between two zones.
    Avoids claiming guaranteed rides or earnings.
    """
    if not zone_a or not zone_b:
        return "Select two zones to view side-by-side trade-offs."
    if zone_a["zone"] == zone_b["zone"]:
        return f"Both selections are '{zone_a['zone']}'. Choose two distinct zones to compare trade-offs."

    demand_diff = zone_a["demand"] - zone_b["demand"]
    dist_diff = zone_a.get("approx_distance_km", 0.0) - zone_b.get("approx_distance_km", 0.0)

    # Edge case: identical demand and distance
    if abs(demand_diff) <= 2 and abs(dist_diff) <= 1.0:
        return (
            f"{zone_a['zone']} and {zone_b['zone']} offer very similar estimated demand "
            f"({zone_a['demand']} vs {zone_b['demand']}) and distance "
            f"({zone_a['approx_distance_km']} km vs {zone_b['approx_distance_km']} km straight-line)."
        )

    # Dominance case A
    if zone_a["demand"] >= zone_b["demand"] and zone_a["approx_distance_km"] <= zone_b["approx_distance_km"]:
        return (
            f"{zone_a['zone']} has higher estimated demand ({zone_a['demand']} vs {zone_b['demand']}) "
            f"and is closer ({zone_a['approx_distance_km']} km vs {zone_b['approx_distance_km']} km approx. straight-line from {starting_zone_name})."
        )

    # Dominance case B
    if zone_b["demand"] >= zone_a["demand"] and zone_b["approx_distance_km"] <= zone_a["approx_distance_km"]:
        return (
            f"{zone_b['zone']} has higher estimated demand ({zone_b['demand']} vs {zone_a['demand']}) "
            f"and is closer ({zone_b['approx_distance_km']} km vs {zone_a['approx_distance_km']} km approx. straight-line from {starting_zone_name})."
        )

    # True trade-off: A higher demand, but further
    if zone_a["demand"] > zone_b["demand"] and zone_a["approx_distance_km"] > zone_b["approx_distance_km"]:
        return (
            f"Trade-off: {zone_a['zone']} has higher estimated demand ({zone_a['demand']} vs {zone_b['demand']}) "
            f"but requires longer travel ({zone_a['approx_distance_km']} km vs {zone_b['approx_distance_km']} km approx. straight-line from {starting_zone_name}). "
            f"{zone_b['zone']} is closer but has lower estimated demand."
        )

    # True trade-off: B higher demand, but further
    return (
        f"Trade-off: {zone_b['zone']} has higher estimated demand ({zone_b['demand']} vs {zone_a['demand']}) "
        f"but requires longer travel ({zone_b['approx_distance_km']} km vs {zone_a['approx_distance_km']} km approx. straight-line from {starting_zone_name}). "
        f"{zone_a['zone']} is closer but has lower estimated demand."
    )
