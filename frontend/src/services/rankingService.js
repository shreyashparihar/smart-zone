/**
 * SmartZone Mumbai — Ranking Service (Phase 5)
 * Deterministic distance-aware ranking heuristic balancing demand (70%) and proximity (30%).
 * 
 * Formula:
 *   ranking_score = 0.70 * demand_score + 0.30 * proximity_score
 */

export const RANKING_CONFIG = {
  DEMAND_WEIGHT: 0.70,
  PROXIMITY_WEIGHT: 0.30,
  HEURISTIC_NOTE:
    "Documented heuristic balancing normalized hourly demand (70%) and proximity (30%). " +
    "This is an explainable decision-support heuristic, not a scientifically optimal policy. " +
    "Does not represent predicted earnings or guaranteed ride chance.",
  RELIABILITY_STATUS: "Synthetic demo data — reliability not validated",
  TRAVEL_TIME_STATUS: "Not available in this version (road routing disabled)",
};

/**
 * Approximate straight-line distance in kilometers using the Haversine formula.
 */
export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  if (lat1 === lat2 && lon1 === lon2) return 0;
  const R = 6371.0;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

/**
 * Deterministically ranks zones relative to starting zone and selected hour.
 */
export function rankZones(
  startingZoneName,
  zonesData,
  topN = 5,
  includeCurrentZone = false,
  demandWeight = RANKING_CONFIG.DEMAND_WEIGHT,
  proximityWeight = RANKING_CONFIG.PROXIMITY_WEIGHT
) {
  if (!zonesData || zonesData.length === 0) return [];

  const startingZone = zonesData.find((z) => z.zone === startingZoneName) || zonesData[0];

  // Compute distances for all zones
  const zonesWithDist = zonesData.map((z) => {
    const dist = haversineDistanceKm(
      startingZone.latitude,
      startingZone.longitude,
      z.latitude,
      z.longitude
    );
    const isCurrent = z.zone === startingZoneName;

    return {
      ...z,
      distanceKm: dist,
      approx_distance_km: dist,
      isCurrent,
      statusLabel: isCurrent
        ? "Current area / consider staying"
        : "Recommended destination",
      reliabilityStatus: RANKING_CONFIG.RELIABILITY_STATUS,
      travelTimeLabel: RANKING_CONFIG.TRAVEL_TIME_STATUS,
    };
  });

  // Separate candidates
  const candidates = includeCurrentZone
    ? zonesWithDist
    : zonesWithDist.filter((z) => !z.isCurrent);

  if (candidates.length === 0) return [];

  // Compute min/max for normalization
  const demands = candidates.map((c) => c.demand);
  const minDemand = Math.min(...demands);
  const maxDemand = Math.max(...demands);

  const distances = candidates.map((c) => c.distanceKm);
  const minDist = Math.min(...distances);
  const maxDist = Math.max(...distances);

  const scored = candidates.map((c) => {
    // Demand score (0 to 1)
    const demandScore =
      maxDemand === minDemand ? 1.0 : (c.demand - minDemand) / (maxDemand - minDemand);

    // Proximity score (0 to 1, closer = higher score)
    const proximityScore =
      maxDist === minDist ? 1.0 : (maxDist - c.distanceKm) / (maxDist - minDist);

    const rankingScore = Number(
      (demandWeight * demandScore + proximityWeight * proximityScore).toFixed(4)
    );

    return {
      ...c,
      demandScore: Number(demandScore.toFixed(4)),
      proximityScore: Number(proximityScore.toFixed(4)),
      rankingScore,
    };
  });

  // Deterministic multi-key sort
  scored.sort((a, b) => {
    if (b.rankingScore !== a.rankingScore) return b.rankingScore - a.rankingScore;
    if (b.demand !== a.demand) return b.demand - a.demand;
    if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
    return a.zone.localeCompare(b.zone);
  });

  // Assign ranks
  scored.forEach((item, index) => {
    item.rank = index + 1;
  });

  return scored.slice(0, topN);
}

/**
 * Generates transparent, plain-language trade-off summary between two zones.
 */
export function generateTradeOffText(zoneA, zoneB, startingZoneName) {
  if (!zoneA || !zoneB) return "Select two zones from the list or map to compare trade-offs.";
  if (zoneA.zone === zoneB.zone) {
    return `Both selections are '${zoneA.zone}'. Choose two different zones to compare trade-offs.`;
  }

  const demandDiff = zoneA.demand - zoneB.demand;
  const distDiff = zoneA.distanceKm - zoneB.distanceKm;

  if (Math.abs(demandDiff) <= 2 && Math.abs(distDiff) <= 1.0) {
    return (
      `${zoneA.zone} and ${zoneB.zone} offer very similar estimated demand ` +
      `(${zoneA.demand} vs ${zoneB.demand}) and distance ` +
      `(${zoneA.distanceKm} km vs ${zoneB.distanceKm} km approx. straight-line from ${startingZoneName}).`
    );
  }

  if (zoneA.demand >= zoneB.demand && zoneA.distanceKm <= zoneB.distanceKm) {
    return (
      `${zoneA.zone} has higher estimated demand (${zoneA.demand} vs ${zoneB.demand}) ` +
      `and is closer (${zoneA.distanceKm} km vs ${zoneB.distanceKm} km approx. straight-line from ${startingZoneName}).`
    );
  }

  if (zoneB.demand >= zoneA.demand && zoneB.distanceKm <= zoneA.distanceKm) {
    return (
      `${zoneB.zone} has higher estimated demand (${zoneB.demand} vs ${zoneA.demand}) ` +
      `and is closer (${zoneB.distanceKm} km vs ${zoneA.distanceKm} km approx. straight-line from ${startingZoneName}).`
    );
  }

  if (zoneA.demand > zoneB.demand && zoneA.distanceKm > zoneB.distanceKm) {
    return (
      `Trade-off: ${zoneA.zone} has higher estimated demand (${zoneA.demand} vs ${zoneB.demand}) ` +
      `but requires longer travel (${zoneA.distanceKm} km vs ${zoneB.distanceKm} km approx. straight-line from ${startingZoneName}). ` +
      `${zoneB.zone} is closer but has lower estimated demand.`
    );
  }

  return (
    `Trade-off: ${zoneB.zone} has higher estimated demand (${zoneB.demand} vs ${zoneA.demand}) ` +
    `but requires longer travel (${zoneB.distanceKm} km vs ${zoneA.distanceKm} km approx. straight-line from ${startingZoneName}). ` +
    `${zoneA.zone} is closer but has lower estimated demand.`
  );
}
