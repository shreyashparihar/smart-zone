/**
 * SmartZone Mumbai — Phase 2 Mock Data & Helpers
 * Contains the 48 verified Mumbai metropolitan region zones and deterministic
 * demo demand values for UI rendering and testing.
 * 
 * IMPORTANT GUARDRAIL: All values here are SYNTHETIC DEMONSTRATION DATA.
 */

import zonesJson from './mockZones.json';

export const METROPOLITAN_SCOPE = "Greater Mumbai Metropolitan Region";

// 18 hourly slots matching dataset integers 6 through 23
export const HOURLY_TIME_SLOTS = [
  { hour: 6, label: "06:00 AM – 07:00 AM", shortLabel: "6 AM" },
  { hour: 7, label: "07:00 AM – 08:00 AM", shortLabel: "7 AM" },
  { hour: 8, label: "08:00 AM – 09:00 AM", shortLabel: "8 AM" },
  { hour: 9, label: "09:00 AM – 10:00 AM", shortLabel: "9 AM" },
  { hour: 10, label: "10:00 AM – 11:00 AM", shortLabel: "10 AM" },
  { hour: 11, label: "11:00 AM – 12:00 PM", shortLabel: "11 AM" },
  { hour: 12, label: "12:00 PM – 01:00 PM", shortLabel: "12 PM" },
  { hour: 13, label: "01:00 PM – 02:00 PM", shortLabel: "1 PM" },
  { hour: 14, label: "02:00 PM – 03:00 PM", shortLabel: "2 PM" },
  { hour: 15, label: "03:00 PM – 04:00 PM", shortLabel: "3 PM" },
  { hour: 16, label: "04:00 PM – 05:00 PM", shortLabel: "4 PM" },
  { hour: 17, label: "05:00 PM – 06:00 PM", shortLabel: "5 PM" },
  { hour: 18, label: "06:00 PM – 07:00 PM", shortLabel: "6 PM" },
  { hour: 19, label: "07:00 PM – 08:00 PM", shortLabel: "7 PM" },
  { hour: 20, label: "08:00 PM – 09:00 PM", shortLabel: "8 PM" },
  { hour: 21, label: "09:00 PM – 10:00 PM", shortLabel: "9 PM" },
  { hour: 22, label: "10:00 PM – 11:00 PM", shortLabel: "10 PM" },
  { hour: 23, label: "11:00 PM – 12:00 AM", shortLabel: "11 PM" },
];

export const ALL_ZONES = zonesJson;

// Haversine formula for approx straight-line distance in km
export function calculateApproxDistanceKm(lat1, lon1, lat2, lon2) {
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

// Demand categorization helper
export function getDemandCategory(demand) {
  if (demand >= 55) return { label: "High Demand", color: "#FF5722", level: "high" };
  if (demand >= 35) return { label: "Moderate Demand", color: "#FF9800", level: "medium" };
  return { label: "Low Demand", color: "#607D8B", level: "low" };
}

// Pseudo-deterministic demo demand generator for mock phase
export function getDemoDemand(zoneName, hour) {
  let hash = 0;
  for (let i = 0; i < zoneName.length; i++) {
    hash = (hash << 5) - hash + zoneName.charCodeAt(i);
    hash |= 0;
  }
  const base = Math.abs(hash) % 40 + 20; // 20 to 60
  // Peak adjustments for typical Mumbai rush hours (9-11 AM, 5-8 PM)
  let peak = 0;
  if ((hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20)) {
    peak = (Math.abs(hash * 3) % 25) + 5;
  }
  return Math.min(86, Math.max(15, base + peak));
}

// Generate demo recommendations for Phase 2 UI preview
export function getDemoRecommendations(currentZoneName, hour, topN = 5) {
  const currentZone = ALL_ZONES.find((z) => z.zone === currentZoneName) || ALL_ZONES[0];
  
  const scored = ALL_ZONES.map((zone) => {
    const demand = getDemoDemand(zone.zone, hour);
    const distanceKm = calculateApproxDistanceKm(
      currentZone.latitude,
      currentZone.longitude,
      zone.latitude,
      zone.longitude
    );
    const isCurrent = zone.zone === currentZoneName;
    return {
      ...zone,
      demand,
      category: getDemandCategory(demand),
      distanceKm,
      isCurrent,
      isSyntheticDemo: true,
      reliabilityNote: "Synthetic demo data — prediction reliability not validated",
      travelTimeLabel: "Not available in this version (road routing disabled)",
    };
  });

  // Sort by a combination of demand (high) and distance (low), with current zone placed contextually
  const destinations = scored.filter((s) => !s.isCurrent);
  destinations.sort((a, b) => {
    // Phase 2 display score: simple heuristic
    const scoreA = a.demand * 0.7 - a.distanceKm * 0.3;
    const scoreB = b.demand * 0.7 - b.distanceKm * 0.3;
    return scoreB - scoreA;
  });

  return destinations.slice(0, topN);
}

// Generate honest, data-driven trade-off explanation between any two zones
export function generateTradeOffSummary(zoneA, zoneB, currentZoneName) {
  if (!zoneA || !zoneB) return "Select two zones to view side-by-side trade-offs.";
  if (zoneA.zone === zoneB.zone) return "You have selected the same zone for both comparisons.";

  const demandDiff = zoneA.demand - zoneB.demand;
  const distDiff = zoneA.distanceKm - zoneB.distanceKm;

  let tradeOff = "";

  if (Math.abs(demandDiff) <= 3 && Math.abs(distDiff) <= 1.5) {
    tradeOff = `${zoneA.zone} and ${zoneB.zone} offer very comparable estimated demand (${zoneA.demand} vs ${zoneB.demand}) and similar proximity (${zoneA.distanceKm} km vs ${zoneB.distanceKm} km).`;
  } else if (zoneA.demand > zoneB.demand && zoneA.distanceKm < zoneB.distanceKm) {
    tradeOff = `${zoneA.zone} is both closer (${zoneA.distanceKm} km vs ${zoneB.distanceKm} km) and has higher estimated demand (${zoneA.demand} vs ${zoneB.demand}) compared to ${zoneB.zone}.`;
  } else if (zoneB.demand > zoneA.demand && zoneB.distanceKm < zoneA.distanceKm) {
    tradeOff = `${zoneB.zone} is both closer (${zoneB.distanceKm} km vs ${zoneA.distanceKm} km) and has higher estimated demand (${zoneB.demand} vs ${zoneA.demand}) compared to ${zoneA.zone}.`;
  } else if (zoneA.demand > zoneB.demand && zoneA.distanceKm > zoneB.distanceKm) {
    tradeOff = `Trade-off: ${zoneA.zone} has higher estimated demand (${zoneA.demand} vs ${zoneB.demand}) but requires longer travel (${zoneA.distanceKm} km vs ${zoneB.distanceKm} km approx. straight-line from ${currentZoneName}).`;
  } else {
    tradeOff = `Trade-off: ${zoneB.zone} has higher estimated demand (${zoneB.demand} vs ${zoneA.demand}) but is farther away (${zoneB.distanceKm} km vs ${zoneA.distanceKm} km approx. straight-line from ${currentZoneName}).`;
  }

  return tradeOff + " Note: All values are synthetic demo estimates.";
}
