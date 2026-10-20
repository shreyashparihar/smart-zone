# SmartZone Mumbai — Evaluation & Limitations Report

## 1. Executive Summary & Evaluation Framework

SmartZone Mumbai is an HCI-first decision-support interface engineered to assist cab and taxi drivers in the Greater Mumbai metropolitan region. Rather than functioning as a black-box machine learning system, the application prioritizes usability, transparent trade-offs, and geographic legibility.

This document details the analytical foundation of the system, its empirical data limitations, the mathematical properties of its ranking heuristic, and future research directions.

---

## 2. Dataset Characteristics & Empirical Limitations

### Nature of the Data
- **Synthetic Aggregate Data:** The dataset (`mumbai_citywide_demand_synthetic.csv`) contains synthetic demonstration values generated for functional prototyping.
- **Strict Guardrail:** The data does **not** represent verified historical ride counts, live taxi demand, or empirical passenger pickups. Prediction reliability is unvalidated.

### Structural Limitations
1. **Single Observation per Hour/Zone:**
   - The file provides exactly 18 hourly observations (hours 6 through 23) for each of the 48 named zones ($48 \times 18 = 864$ rows).
   - There are no repeated observations, no date stamps, and no distinction between weekdays and weekends.
   - *Statistical Consequence:* Sample variance cannot be estimated; calculating or presenting a "confidence score" or "prediction accuracy percentage" would be mathematically dishonest. Reliability is explicitly marked **"Synthetic demo data — reliability not validated"**.

2. **Absence of Trip-Level Records:**
   - No origin-destination pairs, trip durations, fares, passenger wait times, or vehicle types exist in the data.

3. **Geographic Extent:**
   - Covers localities across the broader Mumbai Metropolitan Region (MMR), including Thane, Navi Mumbai (Vashi, Belapur, Seawoods), and the northern suburbs (Vasai, Virar).
   - The application is branded for the Mumbai region and presents all 48 zones without falsely claiming all localities fall within Mumbai Municipal Corporation limits.

4. **BKC vs Bandra Kurla Complex Overlap:**
   - `BKC` ($19.067^\circ\text{N}, 72.869^\circ\text{E}$) and `Bandra Kurla Complex` ($19.068^\circ\text{N}, 72.869^\circ\text{E}$) are separated by only **111.2 meters**.
   - *Treatment Applied:* Neither record was deleted, merged, or averaged. In the map rendering layer, a subtle visual offset is applied so both markers remain distinctly clickable, while both are independently accessible in select lists.

---

## 3. Distance-Aware Ranking Heuristic Analysis

### Objective & Formula
To prevent cab drivers from being advised to undertake long, uneconomical deadhead trips to distant high-demand zones, candidate zones are ranked using a transparent, explainable heuristic:

$$\text{ranking\_score} = 0.70 \times \text{demand\_score} + 0.30 \times \text{proximity\_score}$$

Where:
- $\text{demand\_score} = \frac{\text{demand} - \min(\text{demands})}{\max(\text{demands}) - \min(\text{demands})}$
- $\text{proximity\_score} = \frac{\max(\text{distances}) - \text{distance}}{\max(\text{distances}) - \min(\text{distances})}$ (where distance is approximate straight-line Haversine km)

### Properties of the Heuristic
1. **Configurable & Transparent:** Weights are stored in `RANKING_CONFIG` and explained to drivers via the "Formula Info" toggle.
2. **Deterministic Tie-Breaking:** Ties are broken strictly by higher demand, then shorter distance, then alphabetical zone name.
3. **Current Zone Treatment:** The driver's current zone is excluded from candidate destinations and labeled *"Current area / consider staying"* if local demand is already high.
4. **Honest Labeling:** The score is never labeled as "predicted earnings" or "chance of getting a ride."

---

## 4. Driver Feedback Limitations

The driver feedback module (Phase 6) collects post-shift self-reported ride counts (`0`, `1`, `2`, `3`, `4`, `5+`, and `Skip`).

### Critical Limitations
1. **Self-Reported Individual Trips $\neq$ Total Zone Demand:** A driver reporting 2 rides reflects only their individual experience in that hour. It does not measure total passenger pickups or passenger wait times in the zone.
2. **No Online Reinforcement Learning:** Submissions are stored locally in SQLite (`backend/feedback.db`) strictly for project evaluation. The feedback **does not retrain the model, adjust demand values, or bias rankings in the MVP**.
3. **Privacy:** Submissions are 100% anonymous, collecting zero personal identifiers, phone numbers, or GPS breadcrumbs.

---

## 5. Usability Evaluation Findings

*(This section will be populated with empirical data upon conducting formal driver usability sessions outlined in `docs/usability-test.md`. In accordance with project instructions, no participant data has been fabricated.)*

### Target Metrics
- **Task Success Rate:** Target $\ge 90\%$ across all 5 standard tasks.
- **Time to Select Starting Area & Time:** Target $< 15\text{ seconds}$.
- **Legend & Trade-Off Comprehension:** Target $\ge 4.0 / 5.0$ Likert rating.
- **Accessibility Compliance:** Keyboard navigable, high-contrast dark theme, full accessible table fallback.

---

## 6. Scope Boundaries & MVP Non-Goals

1. **No Live Traffic or Travel Times:** Straight-line distances are computed via the Haversine formula. Road travel times and live congestion are explicitly labeled as *"Not available in this version"*.
2. **No GPS Tracking:** The starting locality is chosen by the driver via a searchable dropdown or map tap. GPS tracking permissions are not required.
3. **No Commercial Aggregator Integrations:** No Ola/Uber driver API integrations, authentication, or payment systems.
4. **No Multi-City Selector:** Mumbai is hardcoded into the application architecture.

---

## 7. Future Roadmap

1. **Empirical Pickup Data Integration:** Ingest real, time-stamped trip record datasets from municipal transportation authorities or taxi fleet operators.
2. **Road Network Routing:** Integrate Open Source Routing Machine (OSRM) or OpenStreetMap directions APIs to provide actual road distances and time estimates.
3. **Statistical Confidence Intervals:** When multi-week historical observation datasets are available, compute empirical standard deviations and confidence bands for hourly demand estimates.
4. **Driver Preference Tuning:** Allow drivers to personalize the demand-versus-proximity weighting based on vehicle fuel efficiency or CNG station proximity.
