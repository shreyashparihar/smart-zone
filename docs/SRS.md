# Software Requirements Specification (SRS)
## SmartZone Mumbai — HCI Cab Driver Decision Support & Demand Forecasting System

**Document Version:** 2.0.0  
**Standard Compliance:** IEEE Std 830-1998 / ISO/IEC/IEEE 29148  
**Status:** Approved / Base-lined  
**Date:** October 2026  
**Target Region:** Greater Mumbai Metropolitan Region (MMR), Maharashtra, India  

---

### Table of Contents
1. [Introduction](#1-introduction)
   - 1.1 Purpose
   - 1.2 Document Conventions
   - 1.3 Intended Audience and Reading Suggestions
   - 1.4 Product Scope
   - 1.5 References
2. [Overall Description](#2-overall-description)
   - 2.1 Product Perspective & Context
   - 2.2 Product Functions (Core User Journey)
   - 2.3 User Classes and Characteristics
   - 2.4 Operating Environment
   - 2.5 Design and Implementation Constraints (Strict Guardrails)
   - 2.6 Assumptions and Dependencies
3. [External Interface Requirements](#3-external-interface-requirements)
   - 3.1 User Interfaces (UI / HCI Requirements)
   - 3.2 Hardware Interfaces
   - 3.3 Software Interfaces
   - 3.4 Communications Interfaces & API Protocols
4. [System Features & Functional Requirements](#4-system-features--functional-requirements)
   - 4.1 Feature 1: Regional Boundary & Fixed Mumbai Configuration
   - 4.2 Feature 2: Starting Locality Selection & Proximity Anchor
   - 4.3 Feature 3: Temporal Planning Slot Selection & IST Clock Sync
   - 4.4 Feature 4: Interactive Geographic Heatmap Visualization
   - 4.5 Feature 5: Machine Learning Demand Forecasting (XGBoost)
   - 4.6 Feature 6: Distance-Aware Destination Ranking Heuristic
   - 4.7 Feature 7: Side-by-Side Zone Comparison & Trade-off Engine
   - 4.8 Feature 8: Anonymous Driver Feedback Collection & Persistence
   - 4.9 Feature 9: Trilingual Localization (English, Hindi, Marathi)
   - 4.10 Feature 10: Accessible Alternative List View & Resilient Fallback
5. [Non-Functional Requirements (NFRs)](#5-non-functional-requirements-nfrs)
   - 5.1 Performance Requirements
   - 5.2 Safety & Operational Ergonomics
   - 5.3 Privacy & Data Governance (Zero-PII)
   - 5.4 Software Quality Attributes (Availability, Reliability, Maintainability)
   - 5.5 Accessibility Requirements (WCAG 2.1 AA)
6. [Data Requirements & Domain Constraints](#6-data-requirements--domain-constraints)
   - 6.1 Logical Data Model
   - 6.2 Synthetic Demonstration Data Audit & Limitations
   - 6.3 BKC / Bandra Kurla Complex Geographic Disambiguation
7. [Verification & Traceability Matrix](#7-verification--traceability-matrix)

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) document defines the complete functional, behavioural, performance, and interface requirements for **SmartZone Mumbai**. SmartZone Mumbai is an HCI-first (Human-Computer Interaction) decision-support platform engineered specifically for auto-rickshaw, black-and-yellow (*Kaali-Peeli*), and app-based rideshare (Ola/Uber) cab drivers operating across the Greater Mumbai metropolitan region.

This document serves as the formal contractual baseline between product management, machine learning engineers, frontend/backend developers, and usability researchers.

### 1.2 Document Conventions
- **Requirement Priority Levels:**
  - **[MANDATORY]**: Essential requirement; failure to implement invalidates system acceptance.
  - **[HIGH]**: Core functionality with substantial user impact.
  - **[MEDIUM]**: Important capability; acceptable to operate with degraded fallback.
  - **[LOW]**: Supplementary enhancement or future roadmap item.
- **Requirement Identifiers:**
  - `FR-X`: Functional Requirement number `X`.
  - `NFR-X`: Non-Functional Requirement number `X`.
  - `GR-X`: Architectural Guardrail constraint `X`.
  - `UI-X`: User Interface requirement `X`.

### 1.3 Intended Audience and Reading Suggestions
- **HCI & Frontend Engineers:** Focus on Section 2.2, Section 3.1, Section 4 (Features 1–4, 6–7, 9–10), and Section 5.2 (Ergonomics).
- **Backend & ML Engineers:** Focus on Section 3.4, Section 4 (Features 5, 6, 8), Section 5.1, Section 5.3, and Section 6.
- **QA & Usability Evaluators:** Focus on Section 4, Section 5, and Section 7 (Traceability Matrix).

### 1.4 Product Scope
SmartZone Mumbai provides drivers with rapid, low-cognitive-load spatial awareness regarding passenger pickup demand hotspots. Drivers select their current starting locality and target planning hour. The system generates an interactive geographic demand heatmap across 48 verified Mumbai zones, produces a ranked destination list balancing demand against deadheading distance, and enables side-by-side trade-off comparisons.

**Explicit Out-of-Scope (Non-Goals):**
1. Turn-by-turn navigation or road traffic congestion routing (Google Maps / Waze replacement).
2. Driver dispatch, ride hailing, bidding, or passenger ride booking.
3. Financial fare tracking, billing, or earning guarantees.
4. Continuous real-time GPS background tracking or driver surveillance.
5. Automated model retraining via Reinforcement Learning from driver feedback.

### 1.5 References
1. IEEE Std 830-1998: *IEEE Recommended Practice for Software Requirements Specifications*.
2. ISO/IEC/IEEE 29148:2018: *Systems and Software Engineering — Life Cycle Processes — Requirements Engineering*.
3. WCAG 2.1: *Web Content Accessibility Guidelines*, W3C Recommendation.
4. SmartZone Project Documentation: `plan.md`, `phases.md`, `updates.md`, `docs/user-flow.md`, `data/DATASET_NOTES.md`.

---

## 2. Overall Description

### 2.1 Product Perspective & Context
SmartZone Mumbai operates as a lightweight client-server web application accessible via mobile web browsers on in-vehicle dashboard mounts as well as desktop dispatcher screens.

```mermaid
graph TB
    subgraph Client [Driver Client - Mobile / Desktop Web]
        UI[React 19 Presentation Tier]
        Leaflet[Leaflet Map & Heatmap Renderer]
        i18n[Trilingual Localization Engine: EN / HI / MR]
        ClientRanker[Client-Side Heuristic Fallback Engine]
    end

    subgraph Server [Backend Infrastructure - FastAPI]
        API[FastAPI REST Gateway :8000]
        Predictor[XGBoost Demand Predictor Engine]
        DB[(SQLite feedback.db)]
    end

    subgraph DataArtifacts [Data & Model Artifacts]
        ModelPkg[xgboost_demand_model.joblib]
        CleanData[mumbai_demand_prepared.json]
        RawCSV[mumbai_citywide_demand_synthetic.csv]
    end

    UI -->|HTTP GET /api/predict| API
    UI -->|HTTP POST /api/feedback| API
    Leaflet -->|Tile Requests| OSM[OpenStreetMap Tile CDN]
    API --> Predictor
    Predictor --> ModelPkg
    API --> DB
    ClientRanker -.->|Fallback if Offline| CleanData
```

### 2.2 Product Functions (Core User Journey)
The functional workflow consists of a strictly sequential, frictionless 6-stage user journey:
1. **Stage 1 — Fixed Mumbai Context:** App opens instantly into the Greater Mumbai context. No city pickers or landing modals.
2. **Stage 2 — Select Starting Locality:** Driver identifies current location from 48 verified Mumbai metropolitan zones via searchable dropdown or map pin click.
3. **Stage 3 — Select Planning Hour:** Driver chooses an hourly time slot (6:00 AM – 11:00 PM), defaulting to current India Standard Time (IST).
4. **Stage 4 — Geographic Demand Heatmap:** Leaflet canvas displays dynamic demand circle markers categorized into High (Red), Moderate (Amber), and Low (Blue) with visual legends.
5. **Stage 5 — Ranked Recommendations & Inline Comparison:** Displays Top 5/10 ranked zones balancing demand vs. proximity, accompanied by an inline two-zone comparison panel with natural language trade-off explanations.
6. **Stage 6 — Optional Post-Shift Feedback:** Anonymously captures driver-reported ride counts (`0`, `1`, `2`, `3`, `4`, `5+`, `Skip`) for academic evaluation without PII.

### 2.3 User Classes and Characteristics
| User Class | Description | Technical Literacy | Operating Context |
| :--- | :--- | :--- | :--- |
| **Cab / Taxi Driver** (Primary) | Full-time or part-time commercial drivers operating black-and-yellow (*Kaali-Peeli*) or aggregator cabs. | Basic smartphone literacy; preference for vernacular languages (Hindi, Marathi), large touch targets, and high contrast. | In-vehicle mobile phone mount; high ambient glare, intermittent mobile network connectivity. |
| **Auto-Rickshaw Driver** | Three-wheeler drivers operating within suburb/sub-district zones (e.g., Bandra to Dahisar, Thane). | Basic smartphone literacy; relies heavily on quick visual maps rather than complex numeric metrics. | In-vehicle vibration, short transit hops, urgent need for proximity-aware demand. |
| **HCI / SE Researcher** | Evaluator reviewing usability metrics, heuristic efficiency, and anonymous feedback distribution. | Advanced technical & analytical literacy. | Desktop/laptop environment accessing REST endpoints, SQLite exports, and test suites. |

### 2.4 Operating Environment
- **Client Platforms:** Google Chrome (v110+), Safari iOS (v16+), Mozilla Firefox (v115+), Microsoft Edge on Android 10+, iOS 15+, and Windows/macOS.
- **Server Platform:** Python 3.10+ (tested on Python 3.13) running FastAPI and Uvicorn ASGI server on Linux/Windows/macOS hosts.
- **Database:** SQLite 3 with WAL (Write-Ahead Logging) enabled.

### 2.5 Design and Implementation Constraints (Strict Guardrails)
- **[GR-1] Hardcoded City Scope:** The system is hardcoded for the Greater Mumbai metropolitan area. There shall be **no city input, city search box, or multi-city dropdown**.
- **[GR-2] Locality Independence:** The driver's chosen starting locality is used **exclusively as a geometric anchor for straight-line Haversine distance calculations**. It shall never be fed into the machine learning model as a predictive demand feature.
- **[GR-3] Fixed Hourly Slices:** The system shall operate strictly on 1-hour temporal slices between 06:00 and 23:00. Half-hourly increments are prohibited.
- **[GR-4] Map-First UI Dominance:** The geographic interactive map shall occupy the dominant viewport area across all responsive breakpoints.
- **[GR-5] Radical Data Transparency:** All demand scores and figures shall be explicitly labeled as **"Synthetic demonstration data — prediction reliability not validated against live rides"**. Distances shall be explicitly labeled as **"Approximate straight-line distance (km)"**.
- **[GR-6] Absolute Prohibition of Online Retraining:** Driver feedback is collected strictly for offline academic evaluation. The system shall **never apply Reinforcement Learning (RL/RLHF) or automatic model weight updating** from user submissions.
- **[GR-7] No Fabricated Traffic Times:** Road travel duration and traffic congestion shall not be simulated or calculated from straight-line distance; they shall be labeled as *"Not available in this version"*.
- **[GR-8] Zero Personal Identifiers (PII):** The application shall collect zero driver names, phone numbers, vehicle registrations, or background GPS tracking breadcrumbs.

---

## 3. External Interface Requirements

### 3.1 User Interfaces (UI / HCI Requirements)
- **UI-1 (Layout):** Modern dark-slate aesthetic (`#0f172a` primary background, `#1e293b` surface card backgrounds) providing high contrast and minimal night-time glare.
- **UI-2 (Touch Ergonomics):** Minimum interactive touch target size of $44 \times 44\text{ pixels}$ for all mobile buttons, tabs, and pills.
- **UI-3 (Map Rendering):** Real OpenStreetMap cartographic tiles rendered via Leaflet 1.9+, featuring smooth pan/zoom, interactive circle markers, custom current-location cyan halos, and tooltips.
- **UI-4 (Trilingual UI):** Dynamic language toggle supporting English (`en`), Hindi (`hi`), and Marathi (`mr`), localizing all UI labels, headings, status indicators, and zone names.
- **UI-5 (Accessible Table Alternative):** An accessible, screen-reader-compliant tabular view toggled via keyboard shortcut or button for drivers who prefer tabular lists or use assistive technology.

### 3.2 Hardware Interfaces
- **Mobile Smartphone Displays:** Minimum supported resolution: $360 \times 640\text{ pixels}$ in portrait mode.
- **Tablet / In-Vehicle Infotainment:** Minimum supported resolution: $1024 \times 600\text{ pixels}$ in landscape mode.
- **GPS Sensors:** Optional client-side browser geolocation API used strictly for a single "Locate Me" button to pre-select the nearest supported zone centroid. Continuous background GPS streaming is strictly disabled.

### 3.3 Software Interfaces
- **OpenStreetMap (OSM) Tile API:** Standard slippy map tile URLs (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`).
- **XGBoost Runtime:** `xgboost>=2.0.0` C++ core via Python bindings for deterministic regression inference.
- **SQLite Database:** Local embedded storage via Python `sqlite3` driver accessing `backend/feedback.db`.

### 3.4 Communications Interfaces & API Protocols
- **Transport:** HTTP/1.1 and HTTP/2 over TLS (HTTPS in production; HTTP for local loopback).
- **Format:** JSON payload with `UTF-8` encoding.
- **CORS Support:** CORS middleware configured to allow communication between frontend (`http://localhost:5173` or production domain) and backend (`http://127.0.0.1:8000`).

---

## 4. System Features & Functional Requirements

### 4.1 Feature 1: Regional Boundary & Fixed Mumbai Configuration
- **FR-1.1:** The system shall restrict operations to the 48 designated zones in the Greater Mumbai metropolitan region as cataloged in `mumbai_citywide_demand_synthetic.csv`.
- **FR-1.2:** The header and metadata shall permanently display `SmartZone Mumbai` with regional metropolitan boundaries (covering Island City, Suburban Mumbai, Thane, Navi Mumbai, Mira-Bhayandar, and Vasai-Virar).
- **FR-1.3:** The application shall omit any form of city-level text search, geolocation country/city filtering, or multi-city selection.

### 4.2 Feature 2: Starting Locality Selection & Proximity Anchor
- **FR-2.1:** The system shall provide a searchable dropdown/picker displaying all 48 supported zones alphabetically.
- **FR-2.2:** Selecting a zone from the dropdown shall center the map on the zone centroid and render a distinct cyan "You Are Here" pin with a radiating halo.
- **FR-2.3:** Clicking any zone marker directly on the Leaflet map canvas shall provide an action to set that zone as the driver's current starting locality.
- **FR-2.4:** The selected starting locality shall be preserved in local React state and used immediately to recalculate Haversine distances to all 47 other zones.

### 4.3 Feature 3: Temporal Planning Slot Selection & IST Clock Sync
- **FR-3.1:** The system shall expose 18 discrete 1-hour time pills representing hours `6` through `23` (6:00 AM to 11:00 PM).
- **FR-3.2:** On initial launch, the system shall evaluate the client machine's India Standard Time (UTC+05:30). If the current hour falls within 6–23, that hour shall be pre-selected. If the current time is outside this window, the system shall default to hour `6` (or `23`) and display an informational badge: *"Outside operational hours (6 AM–11 PM); showing nearest available slot"*.
- **FR-3.3:** Switching the selected time slot shall instantaneously trigger a re-fetch of demand predictions and update map heatmaps and recommendation rankings.

### 4.4 Feature 4: Interactive Geographic Heatmap Visualization
- **FR-4.1:** The system shall render a geographic circle marker at each of the 48 zone centroid coordinates.
- **FR-4.2:** Each circle marker shall dynamically adjust its radius and fill color based on the predicted demand for the active hour:
  - **High Demand:** Top tertile ($\ge T_2$), colored Vivid Coral Red (`#ff4757`).
  - **Moderate Demand:** Middle tertile ($[T_1, T_2)$), colored Warm Amber (`#ffa502`).
  - **Low Demand:** Bottom tertile ($< T_1$), colored Soft Slate Blue (`#70a1ff`).
- **FR-4.3:** Clicking a marker shall open an interactive Leaflet popup displaying: Zone Name, Predicted Demand Value, Categorical Level, Straight-Line Distance from current locality, and a "+ Compare" quick-action button.
- **FR-4.4:** The map shall display a persistent visual legend explaining the color scale and explicitly noting: *"Hourly synthetic demand estimates"*.

### 4.5 Feature 5: Machine Learning Demand Forecasting (XGBoost)
- **FR-5.1:** The backend shall host a pre-trained `XGBRegressor` model (`models/xgboost_demand_model.joblib`) trained on 50,000 block-bootstrapped rows.
- **FR-5.2:** When queried at `/api/predict?hour={H}&current_zone={Z}&top_n={N}`, the inference engine shall construct the feature vector for hour $H$ and produce demand predictions $\hat{y}_z$ for all 48 zones.
- **FR-5.3:** The backend shall enforce strictly non-negative predictions by applying a clamp: $\hat{y}_{\text{clamped}} = \max(0.0, \hat{y})$.
- **FR-5.4:** The backend shall compute hour-relative tertile bounds ($T_1, T_2$) and normalize raw predictions into a $0–100$ scale relative to the active hour's distribution:
  $$\text{demand\_score}_z = 100 \times \frac{\hat{y}_z - \min(\hat{y})}{\max(\hat{y}) - \min(\hat{y})}$$
- **FR-5.5:** The API response shall include metadata identifying the model type (`XGBRegressor`), total zones predicted (48), and an unvalidated-data disclaimer.

### 4.6 Feature 6: Distance-Aware Destination Ranking Heuristic
- **FR-6.1:** The system shall calculate the approximate straight-line distance $d_z$ between the current starting locality $(lat_0, lon_0)$ and every candidate destination $(lat_z, lon_z)$ using the Haversine formula:
  $$a = \sin^2\left(\frac{\Delta lat}{2}\right) + \cos(lat_0)\cos(lat_z)\sin^2\left(\frac{\Delta lon}{2}\right)$$
  $$d_z = 2 R \cdot \arcsin(\sqrt{a}) \quad \text{where } R = 6371.0\text{ km}$$
- **FR-6.2:** Proximity shall be normalized into a $[0, 1]$ proximity score:
  $$\text{norm\_proximity}_z = \frac{\max(d) - d_z}{\max(d) - \min(d)}$$
- **FR-6.3:** The ranking score shall be determined by a linear multi-attribute heuristic:
  $$\text{ranking\_score}_z = 0.70 \times \text{norm\_demand}_z + 0.30 \times \text{norm\_proximity}_z$$
- **FR-6.4:** Candidate zones shall be sorted in descending order of `ranking_score`. Ties shall be resolved deterministically by: (1) higher predicted demand, (2) shorter straight-line distance, (3) lexicographical zone name.
- **FR-6.5:** The driver's current zone shall be excluded from the recommended destination list and instead highlighted separately as *"Current Area — Consider staying if local demand is High"*.
- **FR-6.6:** The UI shall display a Top 5 list by default, with a one-click toggle to expand to Top 10.

### 4.7 Feature 7: Side-by-Side Zone Comparison & Trade-off Engine
- **FR-7.1:** The UI shall feature an inline comparison panel allowing the driver to select any two zones (Zone A and Zone B) from the 48 supported zones.
- **FR-7.2:** The panel shall display comparative metrics: Zone Names, Predicted Demand, Categorical Levels, Straight-Line Distances, and Travel Time (explicitly marked *"Not available in this version"*).
- **FR-7.3:** The system shall execute a deterministic decision-logic engine that generates natural language trade-off explanations, such as:
  - *"Zone A has significantly higher estimated demand (+24.5) but requires driving 12.4 km further than Zone B."*
  - *"Both zones have comparable demand; Zone B is 8.2 km closer to your current position."*
- **FR-7.4:** The comparison module shall remain an integrated sub-panel within the primary screen and shall not navigate the driver to a separate full-page route.

### 4.8 Feature 8: Anonymous Driver Feedback Collection & Persistence
- **FR-8.1:** The system shall provide an optional, non-intrusive feedback modal accessible via a top navigation button or post-hour notification.
- **FR-8.2:** The driver shall be prompted to record how many ride requests they received while waiting in a specified zone: `0`, `1`, `2`, `3`, `4`, `5+`, or `Skip / Did not wait in this zone`.
- **FR-8.3:** Submitting feedback shall send a `POST /api/feedback` payload containing: `zone`, `hour`, `time_slot_label`, `reported_ride_count`, `is_skipped`, and snapshot values of `displayed_demand` and `displayed_rank`.
- **FR-8.4:** The backend shall record submissions into SQLite table `feedback` with UTC timestamps.
- **FR-8.5:** Submissions marked as skipped shall be stored with `is_skipped = 1` and distinct categorical text, ensuring they are never conflated with `0` rides.
- **FR-8.6:** The feedback system shall enforce strict anonymity: no IP addresses, driver identifiers, or hardware fingerprints shall be stored.

### 4.9 Feature 9: Trilingual Localization (English, Hindi, Marathi)
- **FR-9.1:** The user interface shall provide an instant language switcher for English (`en`), Hindi (`hi`), and Marathi (`mr`).
- **FR-9.2:** All 48 zone names shall have verified, phonetically accurate Marathi and Hindi translations (e.g., Dadar $\rightarrow$ दादर / दादर, Lower Parel $\rightarrow$ लोअर परळ / लोअर परेल, Churchgate $\rightarrow$ चर्चगेट).
- **FR-9.3:** Selected language preference shall be persisted in the browser's `localStorage` and automatically restored on subsequent sessions.

### 4.10 Feature 10: Accessible Alternative List View & Resilient Fallback
- **FR-10.1:** The application shall provide an alternative "Accessible List View" replacing the visual map with a high-contrast HTML table of all 48 zones.
- **FR-10.2:** The accessible table shall support real-time text filtering, keyboard sorting (by demand, distance, and rank), and ARIA attributes for screen readers.
- **FR-10.3:** In the event the FastAPI backend is unreachable or offline, the frontend shall seamlessly fall back to static precomputed JSON (`mumbai_demand_prepared.json`) and calculate rankings client-side without crashing or displaying blocking error dialogs.

---

## 5. Non-Functional Requirements (NFRs)

### 5.1 Performance Requirements
- **NFR-1.1 (Inference Latency):** The backend ML prediction endpoint (`/api/predict`) shall compute 48-zone XGBoost predictions and ranking scores in under **$35\text{ milliseconds}$** on standard host CPUs.
- **NFR-1.2 (Initial Page Load):** The frontend bundle shall achieve First Contentful Paint (FCP) within **$1.5\text{ seconds}$** over a simulated 4G mobile connection.
- **NFR-1.3 (Map Fluidity):** Leaflet circle marker transitions and pan/zoom interactions shall sustain **$\ge 50\text{ frames per second (FPS)}$** on mobile GPUs.
- **NFR-1.4 (Cold Startup):** FastAPI application startup, SQLite verification, and XGBoost model loading into memory shall complete within **$2.0\text{ seconds}$**.

### 5.2 Safety & Operational Ergonomics
- **NFR-2.1 (Glanceable Interface):** Key information (top zone name, demand level color, distance) shall be legible to a driver from a distance of $0.7\text{ meters}$ (typical dashboard mount distance) in under **$3\text{ seconds}$ of glance time**.
- **NFR-2.2 (No Modal Interruption While In-Transit):** The application shall never trigger unprompted popups, modal alerts, or full-screen interruptions while the driver is viewing demand maps. Feedback forms shall remain strictly opt-in.
- **NFR-2.3 (Night-Time Vision Preservation):** The UI shall default to a dark slate theme with low luminance contrast ratios calibrated to preserve night-time scotopic driver vision.

### 5.3 Privacy & Data Governance (Zero-PII)
- **NFR-3.1 (Zero PII Ingestion):** The system shall neither request nor record personal names, mobile numbers, Aadhaar/PAN IDs, taxi license numbers, or Ola/Uber credentials.
- **NFR-3.2 (No GPS Breadcrumb Logging):** The system shall never stream, log, or persist continuous geographic coordinates of the driver's device.
- **NFR-3.3 (Local Data Sovereignty):** All feedback records shall reside in a local SQLite file (`feedback.db`) under the host operator's control, with no third-party telemetry beacons.

### 5.4 Software Quality Attributes
- **NFR-4.1 (Availability):** The web application and API shall provide $\ge 99.5\%$ operational uptime.
- **NFR-4.2 (Fault Tolerance / Offline Resilience):** If the backend server fails, crashes, or drops offline, the client frontend shall automatically switch to client-side heuristic mode, displaying a subtle banner: *"Backend offline — showing baseline estimates"*.
- **NFR-4.3 (Maintainability):** Codebase shall adhere to modular architectural boundaries, achieving $\ge 85\%$ automated unit test coverage across data preparation, ranking heuristics, ML prediction, and API routes.
- **NFR-4.4 (Deterministic Reproducibility):** The synthetic data expansion and XGBoost model training pipeline shall use configurable pseudorandom seeds (`seed=42`) ensuring bitwise identical model artifacts when re-run.

### 5.5 Accessibility Requirements (WCAG 2.1 AA)
- **NFR-5.1 (Contrast Ratio):** All textual elements shall maintain a minimum contrast ratio of $4.5:1$ against their background ($3:1$ for large headings).
- **NFR-5.2 (Non-Color Dependent Coding):** Demand categories shall never be communicated solely through color; each category shall pair color with explicit text labels (`High`, `Moderate`, `Low`) and numeric demand scores.
- **NFR-5.3 (Keyboard Navigation):** All interactive controls (pills, dropdowns, compare buttons, feedback inputs) shall be operable via standard keyboard `Tab`, `Enter`, and Arrow keys with prominent visible focus indicators.

---

## 6. Data Requirements & Domain Constraints

### 6.1 Logical Data Model
The system processes three primary data structures:
1. **Source Raw Demand Dataset (`mumbai_citywide_demand_synthetic.csv`):**
   - 864 rows, 5 columns: `zone` (string), `latitude` (float), `longitude` (float), `hour` (int 6–23), `demand` (float).
2. **Expanded 50,000-Row Training Dataset (`mumbai_demand_50000.csv`):**
   - 50,000 rows generated via contiguous-block bootstrap resampling ($block\_length = 3$) from training donor hours 6–19.
   - Retains exactly the 48 verified zone columns.
3. **Feedback Storage Entity (`feedback.db`):**
   - Schema defined in Section 6.1.1.

#### 6.1.1 Feedback Database Schema
```sql
CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,              -- ISO-8601 UTC timestamp
    zone TEXT NOT NULL,                    -- Selected Mumbai zone name
    hour INTEGER NOT NULL,                 -- Planning hour integer (6-23)
    time_slot_label TEXT NOT NULL,         -- Human-readable slot label (e.g. "05:00 PM - 06:00 PM")
    reported_ride_count TEXT NOT NULL,     -- "0", "1", "2", "3", "4", "5+", or "skip"
    is_skipped INTEGER NOT NULL DEFAULT 0, -- 1 if driver skipped wait confirmation, 0 if reported
    displayed_demand INTEGER,              -- Model demand prediction snapshot
    displayed_rank INTEGER,                -- Heuristic destination rank snapshot
    displayed_score REAL                   -- Heuristic combined score snapshot
);

CREATE INDEX IF NOT EXISTS idx_feedback_zone ON feedback(zone);
CREATE INDEX IF NOT EXISTS idx_feedback_hour ON feedback(hour);
CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback(created_at);
```

### 6.2 Synthetic Demonstration Data Audit & Limitations
- **Data Integrity Audit:** The source file contains 48 unique named localities across Mumbai, Navi Mumbai, and Thane. Each zone has exactly 18 hourly records with zero missing values.
- **No Empirical Ground Truth:** The data is synthetic demonstration data. It does not measure real passenger taxi trips. Presenting this data as real-world evidence of driver earnings is strictly prohibited.
- **Leak-Free Chronological Holdout:** Model evaluation enforces strict chronological partitioning:
  - Training Donor Partition: Hours 6 through 19 (77.8% of hours).
  - Real Untouched Holdout: Hours 20 through 23 (22.2% of hours; 192 real observations).
  - Synthetic expansion is generated exclusively from the training donor partition; zero holdout data is used during bootstrap resampling.

### 6.3 BKC / Bandra Kurla Complex Geographic Disambiguation
- **Geographic Collision:**
  - `BKC`: Latitude $19.067^\circ\text{N}$, Longitude $72.869^\circ\text{E}$
  - `Bandra Kurla Complex`: Latitude $19.068^\circ\text{N}$, Longitude $72.869^\circ\text{E}$
  - Physical Centroid Separation: Exactly **$111.2\text{ meters}$**.
- **Rendering Treatment:** To prevent visual overlap and render occlusion, the map layer shall apply a microscopic radial display offset ($\approx 0.0012^\circ$ latitude) to the `BKC` marker during visual rendering, while preserving exact geographic coordinates in data exports and distance calculations. Both entries shall remain independently selectable in dropdown lists.

---

## 7. Verification & Traceability Matrix

| Requirement ID | Requirement Description | Verification Method | Associated Test / Implementation File |
| :--- | :--- | :--- | :--- |
| **FR-1.1 – 1.3** | Fixed Mumbai scope, no city picker | Inspection / Automated Test | `frontend/src/components/Header.jsx`, `tests/test_ranking.py` |
| **FR-2.1 – 2.4** | 48-Zone locality selection & Haversine anchor | Unit Test / UI Test | `frontend/src/components/LocalityPicker.jsx`, `tests/test_ranking.py` |
| **FR-3.1 – 3.3** | 18 Hourly slots & IST time initialization | Unit Test | `frontend/src/services/demandDataService.js`, `tests/test_phase4_data_binding.py` |
| **FR-4.1 – 4.4** | Geographic Leaflet heatmap & color tertiles | UI & Visual Regression | `frontend/src/components/DemandMap.jsx` |
| **FR-5.1 – 5.5** | XGBoost regression forecasting & API integration | Integration Test | `ml/demand_predictor.py`, `backend/main.py`, `tests/test_prediction_api.py` |
| **FR-6.1 – 6.6** | Deterministic distance-aware ranking heuristic | Unit Test | `scripts/ranking.py`, `frontend/src/services/rankingService.js`, `tests/test_ranking.py` |
| **FR-7.1 – 7.4** | Two-zone side-by-side trade-off comparison | Unit Test / UI Test | `frontend/src/components/ZoneComparison.jsx`, `tests/test_ranking.py` |
| **FR-8.1 – 8.6** | Anonymous feedback persistence & skip handling | Integration Test | `backend/database.py`, `backend/main.py`, `tests/test_feedback.py` |
| **FR-9.1 – 9.3** | Trilingual i18n support (EN, HI, MR) | Unit Test / UI Test | `frontend/src/i18n/LanguageContext.jsx`, `frontend/src/i18n/translations.js` |
| **FR-10.1 – 10.3**| Accessible table view & offline fallback | System Test | `frontend/src/components/RecommendationsList.jsx`, `frontend/src/App.jsx` |
| **GR-1 – GR-8** | Architectural guardrails (No PII, No RL, Fixed City) | Code Audit / Static Analysis | Complete Repository Audit |
| **NFR-1.1** | Inference latency $< 35\text{ ms}$ | Benchmark Test | `tests/test_prediction_api.py` |
| **NFR-5.1 – 5.3** | WCAG 2.1 AA accessibility compliance | Accessibility Audit | Automated axe-core & keyboard traversal |
