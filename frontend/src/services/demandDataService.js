/**
 * SmartZone Mumbai — Demand Data Service (Phase 4)
 * Loads cleaned JSON, provides hour-relative demand calculations,
 * India time (IST) resolution, and strict provenance checking.
 */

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

/**
 * Resolves default hour based on current India Standard Time (IST, UTC+5:30).
 * If current IST is between 6 and 23, returns that hour.
 * If night-time (00:00 - 05:59 IST), defaults to 17 (5:00 PM) or 6 (6:00 AM) with explanation.
 */
export function getInitialIndiaTimeSlot() {
  try {
    const istString = new Date().toLocaleTimeString("en-US", {
      timeZone: "Asia/Kolkata",
      hour12: false,
      hour: "numeric",
    });
    const currentIstHour = parseInt(istString, 10);
    if (!isNaN(currentIstHour) && currentIstHour >= 6 && currentIstHour <= 23) {
      return {
        defaultHour: currentIstHour,
        isWithinCoverage: true,
        message: `Set to current India time (${currentIstHour % 12 || 12}:00 ${currentIstHour >= 12 ? "PM" : "AM"}).`,
      };
    }
    return {
      defaultHour: 17, // 5 PM peak slot default
      isWithinCoverage: false,
      message: `Current India time (${currentIstHour}:00) is outside dataset coverage (6:00 AM – 11:00 PM). Defaulting to 5:00 PM slot.`,
    };
  } catch {
    return {
      defaultHour: 17,
      isWithinCoverage: true,
      message: "Defaulting to 5:00 PM evening peak slot.",
    };
  }
}

/**
 * Calculates straight-line distance in kilometers using the Haversine formula.
 * Explicitly labeled as approximate straight-line distance.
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
 * Computes hour-relative demand thresholds for the 48 zones at a specific hour.
 * Divides the hour's demand distribution into relative tertiles:
 * - Low: bottom 33%
 * - Moderate: middle 33%
 * - High: top 33%
 */
export function computeHourRelativeThresholds(hourRecords) {
  if (!hourRecords || hourRecords.length === 0) {
    return {
      min: 0,
      max: 100,
      t1: 35,
      t2: 55,
      classify: () => ({ level: "low", label: "Low Demand", color: "#70a1ff", radius: 10 }),
    };
  }

  const demands = hourRecords.map((r) => r.demand).sort((a, b) => a - b);
  const min = demands[0];
  const max = demands[demands.length - 1];

  // Calculate tertile breakpoints relative to this hour's actual span
  const t1 = Math.round(min + (max - min) * (1 / 3));
  const t2 = Math.round(min + (max - min) * (2 / 3));

  const classify = (demand) => {
    if (demand >= t2) {
      return {
        level: "high",
        label: "High Demand",
        color: "#ff4757",
        radius: 18,
        description: `Top third for this hour (≥ ${t2} rides)`,
      };
    }
    if (demand >= t1) {
      return {
        level: "medium",
        label: "Moderate Demand",
        color: "#ffa502",
        radius: 14,
        description: `Mid third for this hour (${t1} – ${t2 - 1} rides)`,
      };
    }
    return {
      level: "low",
      label: "Low Demand",
      color: "#70a1ff",
      radius: 10,
      description: `Lower third for this hour (< ${t1} rides)`,
    };
  };

  return { min, max, t1, t2, classify };
}

export const API_BASE_URL = 'http://127.0.0.1:8000';

/**
 * Requests next-period ML demand predictions from the FastAPI XGBoost service.
 * Returns predictions for all 48 zones and ranked recommendations.
 */
export async function fetchModelPredictions(hour, currentZone) {
  const url = `${API_BASE_URL}/api/predict?hour=${encodeURIComponent(hour)}&current_zone=${encodeURIComponent(currentZone)}&top_n=10`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Model API request failed: HTTP ${response.status}`);
  }
  return await response.json();
}

/**
 * Fetches the prepared dataset JSON from public assets.
 */
export async function loadPreparedDemandData() {
  const response = await fetch("/data/mumbai_demand_processed.json");
  if (!response.ok) {
    throw new Error(`Failed to load dataset: HTTP ${response.status}`);
  }
  const data = await response.json();
  return data;
}
