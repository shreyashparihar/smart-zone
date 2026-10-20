# SmartZone Mumbai — Dataset Notes & Audit Documentation

## 1. File Overview

- **Filename:** `mumbai_citywide_demand_synthetic.csv`
- **Location:** `data/mumbai_citywide_demand_synthetic.csv` (and project root)
- **Role:** Synthetic aggregate demonstration dataset for the SmartZone Mumbai HCI prototype.

> [!WARNING]
> **Synthetic Demonstration Data Notice:**
> The data in this file is strictly synthetic and aggregated. It does **not** represent verified Mumbai historical trip records, live taxi/cab demand, or empirical passenger counts. It must never be presented to users or stakeholders as live or statistically validated predictive intelligence.

---

## 2. Dataset Structure & Dimensions

The dataset was audited on 13 October 2026 using pandas 3.0.0 and verified as completely free of nulls or missing fields.

| Column | Type | Null Count | Description |
| :--- | :--- | :--- | :--- |
| `zone` | `string` (object) | 0 | Name of the supported locality/zone (48 unique zones). |
| `latitude` | `float64` | 0 | Representative centroid latitude for the zone. |
| `longitude` | `float64` | 0 | Representative centroid longitude for the zone. |
| `hour` | `int64` | 0 | Starting hour integer of the 1-hour time window (6 to 23). |
| `demand` | `int64` | 0 | Synthetic aggregate demand count (range: 13 to 86). |

- **Total Rows:** 864
- **Total Columns:** 5
- **Balance:** Exactly 48 zones × 18 hours = 864 rows. Every zone has exactly 18 hourly observations.
- **Missing Values:** 0 across all columns.

---

## 3. Geographic Scope & Centroid Consistency

### Scope: Greater Mumbai Metropolitan Region
The coordinates span from Colaba/Churchgate in the south to Virar in the north, and eastwards into Navi Mumbai (Belapur, Vashi, Seawoods) and Thane:
- **Latitude Range:** 18.9060 to 19.4550 N
- **Longitude Range:** 72.8030 to 73.0390 E

**Policy Guardrail:**
The application is branded as **SmartZone Mumbai** for the Mumbai region. Mumbai is fixed by configuration; there is no city selector or city input. Zones outside Mumbai Municipal Corporation (MCGM) borders (such as Thane, Vashi, Belapur, Vasai, Virar) are presented as supported localities within the greater Mumbai metropolitan region without claiming they are strictly within municipal city limits.

### Centroid Consistency
Across all 18 hourly slices for every individual zone, latitude and longitude centroids are 100% constant.

---

## 4. Centroid Overlap Flag: BKC vs Bandra Kurla Complex

### Analysis
The dataset contains two zones referring to the same physical locality:
1. `BKC` — Latitude: `19.067`, Longitude: `72.869`
2. `Bandra Kurla Complex` — Latitude: `19.068`, Longitude: `72.869`

- **Distance Apart:** 111.2 meters (0.001° latitude difference).
- **Physical Context:** Both represent the Bandra-Kurla Complex commercial hub, but they feature separate synthetic demand counts in the CSV.
- **Map Impact:** At standard city-scale map zoom levels (zoom 11–13), circular heatmap markers of radius 15–25px placed at these coordinates will visually overlap almost entirely, making one marker physically impossible to click or view.

### Mandatory Display & Selection Treatment
1. **No Data Tampering:** Do not merge, average, or delete either entry in the dataset.
2. **Deterministic Distance Calculation:** Haversine distance calculations must use each zone's actual coordinates as given in the CSV.
3. **Map Layer Offset / Jitter:** In the frontend Leaflet rendering layer only, apply a slight visual display offset (or a consolidated cluster popup) so that both markers remain distinctly clickable.
4. **Accessible List Fallback:** The starting locality selector dropdown and recommendation panels are list-based and keyboard-accessible, ensuring drivers can always pick either locality without relying solely on clicking a tiny map pixel.

---

## 5. Temporal Coverage & Hourly Constraint

- **Hour Range:** Integers `6` through `23` inclusive.
  - `6` = 6:00 AM – 7:00 AM
  - `17` = 5:00 PM – 6:00 PM
  - `23` = 11:00 PM – 12:00 AM (Midnight)
- **Hourly Slots Only:** The dataset does not provide half-hour (30-minute) intervals, date stamps, or day-of-week distinctions.
- **Rule:** The user interface must offer exclusively hourly slots matching 6:00 AM through 11:00 PM. No half-hourly periods or interpolated times may be shown.

---

## 6. Prohibited Assumptions & Modelling Guardrails

1. **No K-Means Clustering:** The dataset already provides well-known, human-understandable named localities. Do not re-cluster these centroids into artificial un-named clusters.
2. **No Fabricated Confidence Scores:** Because there is only a single synthetic observation per zone/hour, statistical confidence cannot be calculated. The UI must state:
   > *"Synthetic demo data — prediction reliability not validated."*
3. **No Fabricated Travel Times:** Without real road routing APIs or live traffic feeds, road travel times cannot be calculated. Distance is reported strictly as **approximate straight-line distance (Haversine)**.
4. **No Automated Reinforcement Learning from Feedback:** Driver feedback collected in Phase 6 is strictly for HCI usability evaluation, not online retraining.
