# Software Design Document (SDD)
## SmartZone Mumbai — HCI Cab Driver Decision Support & Demand Forecasting System

**Document Version:** 2.0.0  
**Standard Compliance:** IEEE Std 1016-2009 / ISO/IEC/IEEE 42010:2011  
**Status:** Approved / Base-lined  
**Date:** October 2026  
**Target Region:** Greater Mumbai Metropolitan Region (MMR), Maharashtra, India  

---

### Table of Contents
1. [Introduction & Architectural Goals](#1-introduction--architectural-goals)
   - 1.1 Purpose & Scope
   - 1.2 Design Philosophy & Core Principles
   - 1.3 Architectural Guardrails (Non-Negotiable Decisions)
   - 1.4 Definitions and Acronyms
2. [System Architecture & High-Level Design](#2-system-architecture--high-level-design)
   - 2.1 Architectural Pattern
   - 2.2 System Component Decomposition
   - 2.3 System Topology Diagram
   - 2.4 Offline-First Resilient Architecture
3. [Frontend Subsystem Design (Presentation Tier)](#3-frontend-subsystem-design-presentation-tier)
   - 3.1 Component Hierarchy & Tree Structure
   - 3.2 State Management & React Data Flow
   - 3.3 Leaflet Cartographic Rendering Subsystem
   - 3.4 Trilingual Localization Architecture (`i18n`)
   - 3.5 Accessible Table & Low-Bandwidth Mode
4. [Backend API Subsystem Design (Application Tier)](#4-backend-api-subsystem-design-application-tier)
   - 4.1 FastAPI Application Architecture
   - 4.2 Route Handlers & Controller Design
   - 4.3 Data Transfer Objects (Pydantic DTOs)
   - 4.4 Error Handling & Middleware
5. [Machine Learning & Demand Forecasting Engine](#5-machine-learning--demand-forecasting-engine)
   - 5.1 `DemandPredictor` Singleton Subsystem
   - 5.2 Model Specification & Hyperparameters
   - 5.3 Feature Matrix Construction & Pipeline
   - 5.4 Non-Negative Clamping & Tertile Classification
   - 5.5 Model Persistence & Artifacts
6. [Decision-Support & Ranking Heuristic Subsystem](#6-decision-support--ranking-heuristic-subsystem)
   - 6.1 Multi-Attribute Utility Function
   - 6.2 Haversine Great-Circle Distance Metric
   - 6.3 Normalization & Tertile Slicing Algorithms
   - 6.4 Natural Language Trade-Off Generator
7. [Persistence & Data Storage Subsystem](#7-persistence--data-storage-subsystem)
   - 7.1 SQLite Storage Schema
   - 7.2 Connection Pooling & Concurrency
   - 7.3 Data Privacy & Anonymization Engine
8. [Synthetic Data & ML Training Pipeline Design](#8-synthetic-data--ml-training-pipeline-design)
   - 8.1 50,000-Row Block-Bootstrap Resampling
   - 8.2 Chronological Leak-Free Holdout Partitioning
   - 8.3 Persistence Baseline vs. XGBoost Comparator
9. [Dynamic Sequence & Interaction Flows](#9-dynamic-sequence--interaction-flows)
   - 9.1 Sequence 1: ML Demand Forecasting & Map Rendering
   - 9.2 Sequence 2: Side-by-Side Two-Zone Comparison
   - 9.3 Sequence 3: Anonymous Driver Feedback Ingestion
   - 9.4 Sequence 4: Graceful Offline Degradation
10. [HCI Ergonomics & Visual Design System](#10-hci-ergonomics--visual-design-system)
    - 10.1 Dark Slate Color System & Semantic Tokens
    - 10.2 Spatial Hierarchy & Glanceability Calibration
    - 10.3 Touch Target & Mobile Ergonomics
11. [Traceability Matrix & Operational Topology](#11-traceability-matrix--operational-topology)

---

## 1. Introduction & Architectural Goals

### 1.1 Purpose & Scope
This Software Design Document (SDD) describes the detailed system architecture, component design, data structures, algorithm specifications, and user interface engineering for **SmartZone Mumbai**.

SmartZone Mumbai is an HCI-first (Human-Computer Interaction) decision-support system tailored for commercial cab, auto-rickshaw, and rideshare drivers in the Greater Mumbai metropolitan region. The system bridges complex machine learning demand forecasts (XGBoost) and transparent spatial ergonomics through an intuitive, map-dominant interface.

### 1.2 Design Philosophy & Core Principles
1. **Cognitive Lightness over Algorithmic Vanity:** Drivers operating in dense Mumbai traffic cannot parse complex statistical dashboards. Every UI state must communicate actionable spatial insight within $3\text{ seconds}$ of glance time.
2. **Transparent Trade-Offs over Prescriptive Commands:** The system does not order a driver where to go. It presents explicit trade-offs between passenger demand potential and deadheading travel distance.
3. **Resilient Offline Grace:** Network drops across tunnels, coastal corridors, and suburban transit belts must never crash the interface. Static precomputed heuristics instantly take over if the server disconnects.
4. **Radical Data Honesty:** Predictive limitations are explicitly displayed. No fabricated certainty or fake traffic times are exposed to the driver.

### 1.3 Architectural Guardrails (Non-Negotiable Decisions)
- **Fixed Mumbai Scope:** Hardcoded configuration for Mumbai; no city selection widget exists.
- **Starting Locality Independence:** The driver's chosen current zone acts strictly as a distance anchor, never as a model input feature.
- **Hourly Slices:** Strictly 1-hour temporal resolution (06:00 to 23:00); no half-hourly interpolation.
- **No Online Model Retraining:** Driver feedback is isolated for offline academic evaluation; no automated Reinforcement Learning from feedback.
- **Zero Personal Identifiers:** Zero driver names, phone numbers, or GPS location breadcrumb tracks are stored.

### 1.4 Definitions and Acronyms
- **HCI:** Human-Computer Interaction.
- **MMR:** Greater Mumbai Metropolitan Region (covers Mumbai City, Mumbai Suburban, Thane, Navi Mumbai, and Vasai-Virar).
- **Haversine Formula:** Mathematical spherical trigonometric formula for calculating the great-circle distance between two geographic coordinates.
- **Tertile Classification:** Dividing ordered demand scores into three equal percentile partitions: High ($\text{Top } 33\%$), Moderate ($\text{Middle } 33\%$), and Low ($\text{Bottom } 33\%$).
- **Deadheading:** Driving an empty commercial vehicle while searching for or traveling to passengers.
- **PII:** Personally Identifiable Information.

---

## 2. System Architecture & High-Level Design

### 2.1 Architectural Pattern
SmartZone Mumbai employs a **Decoupled Tiered Client-Server Architecture** complemented by an **Autonomous Client-Side Heuristic Fallback Engine**. 

```mermaid
graph TD
    subgraph PresentationTier [Presentation Tier - React 19 / Vite]
        App[App Orchestrator]
        State[React State Engine]
        MapSub[Leaflet Map Subsystem]
        i18nSub[Trilingual Localization Engine]
        CompareSub[Trade-Off Comparison Engine]
        FallbackEngine[Client-Side Heuristic Engine]
    end

    subgraph ServiceTier [Application Tier - FastAPI Gateway]
        Router[API REST Router]
        InferenceAdapter[ML Inference Adapter]
        FeedbackManager[Feedback Ingestion Manager]
    end

    subgraph MLTier [Inference & ML Pipeline]
        Predictor[DemandPredictor Singleton]
        XGBModel[XGBRegressor Engine]
        FeatureSynth[Feature Vector Synthesizer]
    end

    subgraph PersistenceTier [Data & Model Artifacts]
        SQLite[(feedback.db SQLite)]
        ModelArtifact[xgboost_demand_model.joblib]
        MetaJSON[model_metadata.json]
        BaselineJSON[mumbai_demand_prepared.json]
    end

    App --> State
    State --> MapSub
    State --> CompareSub
    State --> i18nSub
    State -->|HTTP Async /api/predict| Router
    State -.->|Fallback if Offline| FallbackEngine
    FallbackEngine --> BaselineJSON

    Router --> InferenceAdapter
    Router --> FeedbackManager
    FeedbackManager --> SQLite

    InferenceAdapter --> Predictor
    Predictor --> FeatureSynth
    Predictor --> XGBModel
    XGBModel --> ModelArtifact
    Predictor --> MetaJSON
```

### 2.2 System Component Decomposition
The system is partitioned into four decoupled layers:
1. **Presentation Tier (Frontend):** Built with React 19, Vite, and Leaflet. Manages user interactions, reactive state bindings, map tile transformations, multilingual string resolution, and accessibility rendering.
2. **Application Tier (Backend API):** Built with FastAPI and Uvicorn. Validates incoming requests, manages CORS headers, translates HTTP parameters into typed Pydantic models, and dispatches tasks to ML or database services.
3. **Machine Learning Tier:** Encapsulated in the `DemandPredictor` class. Hosts the `XGBRegressor`, builds time-aware feature matrices, clamps predictions to non-negative boundaries, and computes hour-relative tertile thresholds.
4. **Data & Persistence Tier:** Manages the thread-safe SQLite database (`feedback.db`) for anonymous driver feedback, as well as static JSON/CSV datasets and joblib model artifacts.

### 2.3 System Topology Diagram
```mermaid
flowchart LR
    Browser["Client Web Browser\n(Mobile / Desktop)"] -- "Port 5173 / HTTP" --> ViteDev["Vite Dev Server /\nStatic Web Host"]
    Browser -- "Port 8000 / REST API" --> FastAPI["FastAPI ASGI Server\n(Uvicorn)"]
    FastAPI -- "In-Memory C++ Bridge" --> XGBoost["XGBoost Regressor\nEngine"]
    FastAPI -- "File I/O (WAL Mode)" --> SQLiteDB[("SQLite Database\n(feedback.db)")]
    Browser -- "HTTPS Tile Stream" --> OSM["OpenStreetMap CDN\nTile Servers"]
```

### 2.4 Offline-First Resilient Architecture
To ensure continuous operation under spotty mobile coverage:
1. On initial mount, `App.jsx` eagerly downloads `mumbai_demand_prepared.json` (48 zones $\times$ 18 hours precomputed baseline).
2. During runtime, queries target the FastAPI backend (`http://127.0.0.1:8000/api/predict`).
3. If the backend fails or network connection drops, the frontend catches the network exception, raises an unobtrusive status notification (*"Backend offline — showing baseline estimates"*), and executes the ranking heuristic directly in the browser via `rankingService.js`.

---

## 3. Frontend Subsystem Design (Presentation Tier)

### 3.1 Component Hierarchy & Tree Structure
```
App.jsx (Root State & Journey Orchestrator)
├── Header.jsx (Fixed Mumbai Context, Language Switcher, Feedback Launcher)
├── LocalityPicker.jsx (48-Zone Searchable Dropdown & Centroid Selector)
├── TimeSlotPicker.jsx (18 Discrete Hourly Pills: 6 AM to 11 PM)
├── DemandMap.jsx (Leaflet Canvas, Circle Markers, Legend, Current Pin)
├── RecommendationsList.jsx (Top 5 / Top 10 Ranked Zone Cards)
├── ZoneComparison.jsx (Inline Side-by-Side Trade-off Panel)
├── FeedbackModal.jsx (Opt-In Post-Shift Ride Feedback Dialog)
└── AccessibleListView.jsx (Alternative Screen-Reader Compliant Table)
```

### 3.2 State Management & React Data Flow
State is centrally managed in `App.jsx` using React 19 functional hooks:

| State Variable | Data Type | Purpose & Scope |
| :--- | :--- | :--- |
| `selectedZoneName` | `string` | Current starting locality (default: `'Dadar'`). Anchors all distance calculations. |
| `selectedHour` | `number` | Planning target hour (integer `6` through `23`). |
| `datasetPayload` | `Object` | Cleaned baseline dataset loaded from `mumbai_demand_prepared.json`. |
| `modelResult` | `Object` | Live prediction payload received from `/api/predict`. |
| `compareZones` | `{zoneA, zoneB}` | The two active zones being evaluated in the comparison panel. |
| `isFeedbackOpen` | `boolean` | Modal visibility flag for driver ride reporting. |
| `viewMode` | `'map' \| 'table'` | UI toggle between interactive Leaflet map and accessible table. |

### 3.3 Leaflet Cartographic Rendering Subsystem
- **Coordinate Centering:** Initialized at Mumbai center $[19.0760^\circ\text{N}, 72.8777^\circ\text{E}]$, Zoom level `11`.
- **Dynamic Demand Heatmap Markers:**
  - Circle marker radius dynamically scales from $8\text{px}$ to $22\text{px}$ proportional to predicted demand.
  - Fill color mapped to demand tertile:
    - High Demand ($\ge T_2$): `#ff4757` (Vivid Coral Red).
    - Moderate Demand ($[T_1, T_2)$): `#ffa502` (Amber).
    - Low Demand ($< T_1$): `#70a1ff` (Soft Slate Blue).
- **BKC Disambiguation Rendering:**
  - `BKC` coordinates: $[19.067, 72.869]$; `Bandra Kurla Complex`: $[19.068, 72.869]$ ($111.2\text{m}$ separation).
  - The map renderer applies a microscopic radial visual offset ($\approx 0.0012^\circ\text{ Lat}$) to `BKC` during marker rendering to avoid visual occlusion while keeping underlying mathematical centroids untouched.
- **Current Locality Anchor:** Rendered as a distinctive Cyan marker (`#00f2fe`) with an animated pulsing CSS halo ring (`@keyframes pulse-ring`).

### 3.4 Trilingual Localization Architecture (`i18n`)
- **Engine:** React Context-driven provider (`LanguageProvider` / `useLanguage`).
- **Supported Locales:**
  - English (`en`) — Default international locale.
  - Hindi (`hi`) — Devanagari script, colloquial Mumbai Hindi driver terms.
  - Marathi (`mr`) — Official state language, phonetically verified Mumbai localities.
- **Zone Translation Dictionary:** `ZONE_TRANSLATIONS` maps all 48 zones across languages:
  - Example: `Lower Parel` $\rightarrow$ `लोअर परेल` (HI) $\rightarrow$ `लोअर परळ` (MR).
  - Example: `Churchgate` $\rightarrow$ `चर्चगेट` (HI) $\rightarrow$ `चर्चगेट` (MR).
- **Storage:** Persisted in browser `localStorage.getItem('smartzone_language')` and bound to `<html lang="...">`.

### 3.5 Accessible Table & Low-Bandwidth Mode
- Drivers with visual impairment or devices struggling with WebGL map rendering can activate the **Accessible List View**.
- Rendered as an HTML5 `<table>` with semantic `<thead>`, `<tbody>`, `scope="col"`, and keyboard-sortable headers (`aria-sort`).
- Full text search input allows immediate filtering by zone name in English, Hindi, or Marathi.

---

## 4. Backend API Subsystem Design (Application Tier)

### 4.1 FastAPI Application Architecture
The backend is implemented in `backend/main.py` using FastAPI:
- **Asynchronous Loop:** Powered by `asyncio` and `uvicorn`.
- **CORS Middleware:** Configured with `allow_origins=["*"]`, `allow_methods=["*"]`, and `allow_headers=["*"]`.
- **Lifecycle Management:** Eagerly instantiates the `DemandPredictor` singleton upon server startup.

### 4.2 Route Handlers & Controller Design
```mermaid
classDiagram
    class FastAPIApp {
        +get_health() Dict
        +get_model_info() Dict
        +predict_demand(hour: int, current_zone: str, top_n: int) PredictionResponse
        +submit_feedback(data: FeedbackRequest) FeedbackResponse
        +list_feedback() Dict
        +get_summary() Dict
    }

    class DemandPredictor {
        -model: XGBRegressor
        -zone_centroids: Dict
        -zone_names: List[str]
        +get_instance() DemandPredictor
        +predict_all_zones(hour: int, current_zone: str, top_n: int) Dict
    }

    class DatabaseManager {
        +init_db()
        +insert_feedback(...) int
        +get_all_feedback() List
        +get_feedback_summary() Dict
    }

    FastAPIApp --> DemandPredictor : invokes ML inference
    FastAPIApp --> DatabaseManager : invokes feedback storage
```

### 4.3 Data Transfer Objects (Pydantic DTOs)
```python
class FeedbackRequest(BaseModel):
    zone: str = Field(..., description="Selected Mumbai zone name")
    hour: int = Field(..., ge=6, le=23, description="Hour slot (6-23)")
    time_slot_label: str = Field(..., min_length=3)
    reported_ride_count: str = Field(..., description="0, 1, 2, 3, 4, 5+, or skip")
    is_skipped: Optional[bool] = False
    displayed_demand: Optional[int] = None
    displayed_rank: Optional[int] = None
    displayed_score: Optional[float] = None

class ZoneDemandItem(BaseModel):
    zone: str
    latitude: float
    longitude: float
    predicted_demand: float
    demand_score: float
    demand_level: str
    level_color: str
    approx_distance_km: float
    is_current: bool
    status_label: str

class RankedDestinationItem(ZoneDemandItem):
    norm_demand_score: float
    norm_proximity_score: float
    ranking_score: float
    rank: int

class PredictionResponse(BaseModel):
    hour: int
    time_slot_label: str
    current_zone: str
    model_type: str
    total_zones: int
    data_type: str
    reliability_warning: str
    current_zone_summary: Dict[str, Any]
    zones: List[ZoneDemandItem]
    recommendations: List[RankedDestinationItem]
```

---

## 5. Machine Learning & Demand Forecasting Engine

### 5.1 `DemandPredictor` Singleton Subsystem
Defined in `ml/demand_predictor.py`, the `DemandPredictor` uses a thread-safe singleton pattern:
- **Initialization:** Loads `models/xgboost_demand_model.joblib` and `models/model_metadata.json`.
- **Centroid Ingestion:** Ingests the 48 zone coordinates from `data/mumbai_citywide_demand_synthetic.csv`.

### 5.2 Model Specification & Hyperparameters
- **Estimator Class:** `xgboost.XGBRegressor`
- **Objective:** `reg:squarederror`
- **Trained Hyperparameters:**
  ```json
  {
    "n_estimators": 100,
    "max_depth": 5,
    "learning_rate": 0.08,
    "subsample": 0.85,
    "colsample_bytree": 0.85,
    "random_state": 42
  }
  ```

### 5.3 Feature Matrix Construction & Pipeline
For an inference request at target hour $H \in [6, 23]$:
1. The engine constructs a feature matrix $X \in \mathbb{R}^{48 \times K}$ where each row represents one of the 48 zones.
2. **Features Generated:**
   - Temporal Cyclical Features: $\sin\left(\frac{2\pi H}{24}\right)$, $\cos\left(\frac{2\pi H}{24}\right)$.
   - Peak Period Indicator Flags: Morning Peak ($H \in [8, 11]$), Evening Peak ($H \in [17, 21]$).
   - Geographic Coordinates: Zone Centroid Latitude and Longitude.
   - Historical Lag & Rolling Synthetic Aggregates: Mean historical demand for zone at hour $H-1$ and $H-2$.

### 5.4 Non-Negative Clamping & Tertile Classification
1. **Raw Predictions:** $\hat{y}_{\text{raw}} = \text{model.predict}(X)$.
2. **Non-Negative Post-Processing:**
   $$\hat{y}_z = \max(0.0, \hat{y}_{\text{raw}, z}) \quad \forall z \in [1, 48]$$
3. **Tertile Boundaries:**
   $$\text{demand\_span} = \max(\hat{y}) - \min(\hat{y})$$
   $$T_1 = \min(\hat{y}) + \frac{1}{3} \cdot \text{demand\_span}$$
   $$T_2 = \min(\hat{y}) + \frac{2}{3} \cdot \text{demand\_span}$$
4. **Classification:**
   $$\text{Demand Level} = \begin{cases} \text{"High"} & \text{if } \hat{y}_z \ge T_2 \\ \text{"Moderate"} & \text{if } T_1 \le \hat{y}_z < T_2 \\ \text{"Low"} & \text{if } \hat{y}_z < T_1 \end{cases}$$

---

## 6. Decision-Support & Ranking Heuristic Subsystem

### 6.1 Multi-Attribute Utility Function
To prevent advising drivers to embark on unprofitable, fuel-draining journeys to distant hotspots, SmartZone Mumbai uses a multi-attribute utility function:

$$\text{ranking\_score}_z = w_{\text{demand}} \cdot \text{norm\_demand}_z + w_{\text{prox}} \cdot \text{norm\_proximity}_z$$

Where the default policy configuration is:
$$w_{\text{demand}} = 0.70, \quad w_{\text{prox}} = 0.30$$

### 6.2 Haversine Great-Circle Distance Metric
Calculated between starting locality $(lat_0, lon_0)$ and destination $(lat_z, lon_z)$:
$$\Delta lat = \text{radians}(lat_z - lat_0), \quad \Delta lon = \text{radians}(lon_z - lon_0)$$
$$a = \sin^2\left(\frac{\Delta lat}{2}\right) + \cos(\text{radians}(lat_0))\cos(\text{radians}(lat_z))\sin^2\left(\frac{\Delta lon}{2}\right)$$
$$d_z = 2 R \cdot \arctan2(\sqrt{a}, \sqrt{1 - a}) \quad \text{where } R = 6371.0088\text{ km}$$

### 6.3 Normalization & Tertile Slicing Algorithms
$$\text{norm\_demand}_z = \frac{\hat{y}_z - \min(\hat{y})}{\max(\max(\hat{y}) - \min(\hat{y}), 10^{-4})}$$
$$\text{norm\_proximity}_z = \frac{\max(d) - d_z}{\max(\max(d) - \min(d), 10^{-4})}$$

**Deterministic Tie-Breaking:**
If two zones achieve identical `ranking_score`, order is strictly broken by:
1. Higher predicted demand $\hat{y}_z$.
2. Shorter Haversine distance $d_z$.
3. Lexicographical ascending order of the zone name.

### 6.4 Natural Language Trade-Off Generator
The engine in `ZoneComparison.jsx` evaluates comparison pairs $(A, B)$ using deterministic logic rules:
- **Case 1 (Demand Winner vs. Proximity Winner):**
  If $\hat{y}_A > \hat{y}_B$ and $d_A > d_B$:
  > *"Zone A has higher estimated demand (+$\Delta \hat{y}$), but requires driving $\Delta d\text{ km}$ farther than Zone B."*
- **Case 2 (Dominant Superiority):**
  If $\hat{y}_A \ge \hat{y}_B$ and $d_A \le d_B$:
  > *"Zone A offers both higher estimated demand (+$\Delta \hat{y}$) and is closer ($\Delta d\text{ km}$ shorter drive) than Zone B."*
- **Case 3 (Comparable Demand):**
  If $|\hat{y}_A - \hat{y}_B| \le 3.0$:
  > *"Both zones show comparable estimated demand; Zone B saves $\Delta d\text{ km}$ of deadhead travel."*

---

## 7. Persistence & Data Storage Subsystem

### 7.1 SQLite Storage Schema
Stored locally at `backend/feedback.db`:
```sql
CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,              -- ISO-8601 UTC timestamp
    zone TEXT NOT NULL,                    -- Verified zone name
    hour INTEGER NOT NULL,                 -- Hour integer (6 to 23)
    time_slot_label TEXT NOT NULL,         -- Human readable label (e.g., "05:00 PM - 06:00 PM")
    reported_ride_count TEXT NOT NULL,     -- '0', '1', '2', '3', '4', '5+', 'skip'
    is_skipped INTEGER NOT NULL DEFAULT 0, -- 1 if skipped, 0 if reported
    displayed_demand INTEGER,              -- Snapshot of demand at time of feedback
    displayed_rank INTEGER,                -- Snapshot of rank at time of feedback
    displayed_score REAL                   -- Snapshot of composite ranking score
);

CREATE INDEX IF NOT EXISTS idx_feedback_zone ON feedback(zone);
CREATE INDEX IF NOT EXISTS idx_feedback_hour ON feedback(hour);
CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback(created_at);
```

### 7.2 Connection Pooling & Concurrency
- Python `sqlite3.connect()` with `check_same_thread=False` and timeout set to $10.0\text{ seconds}$.
- Concurrency managed via SQLite Write-Ahead Logging (WAL) mode for simultaneous read/write operations without locking conflicts.

### 7.3 Data Privacy & Anonymization Engine
- **No IP Address Recording:** The API handler discards `request.client.host`.
- **No User-Agent Logging:** Browser finger-printing headers are ignored.
- **No Temporal Cross-Correlation:** Timestamps are recorded in UTC; submissions are not tied to persistent device UUIDs.

---

## 8. Synthetic Data & ML Training Pipeline Design

### 8.1 50,000-Row Block-Bootstrap Resampling
Implemented in `scripts/generate_synthetic_demand.py`:
- **Source Dataset:** `mumbai_citywide_demand_synthetic.csv` (864 rows $\times$ 5 columns).
- **Transformation to Wide Format:** Pivot to 18 hourly rows $\times$ 48 zone columns.
- **Contiguous Block-Bootstrap Resampling:**
  - Block length: $L = 3\text{ hours}$.
  - Resampling preserves intra-zone spatial correlations and contiguous temporal patterns across all 48 zones simultaneously.
  - Expands the training donor partition to exactly **50,000 data rows**.

```mermaid
graph TD
    RawCSV["mumbai_citywide_demand_synthetic.csv\n(864 rows, 48 zones)"] --> Pivot[Wide Pivot Transformation]
    Pivot --> ChronoSplit{Chronological Split}
    ChronoSplit -->|Hours 6 to 19| TrainDonor["Training Donor Partition\n(14 Hours × 48 Zones)"]
    ChronoSplit -->|Hours 20 to 23| Holdout["Untouched Real Evaluation Holdout\n(4 Hours × 48 Zones = 192 Observations)"]
    TrainDonor --> BlockBootstrap["Contiguous Block-Bootstrap Engine\n(Block Length = 3, Seed = 42)"]
    BlockBootstrap --> SyntheticCSV["Expanded Training Dataset\n(50,000 rows × 48 zones)"]
    SyntheticCSV --> TrainScript["train_demand_model.py\n(Long-Format Sequence Transform)"]
    TrainScript --> XGBFit["Fit XGBRegressor\n(Early Stopping)"]
    XGBFit --> ModelArtifact["models/xgboost_demand_model.joblib"]
    Holdout --> EvalScript["Evaluate vs Persistence Baseline"]
    EvalScript --> Metrics["models/metrics.json"]
```

### 8.2 Chronological Leak-Free Holdout Partitioning
- **Training Donor Partition:** Hours 6 through 19 (77.8% of daily profile).
- **Untouched Real Holdout:** Hours 20 through 23 (22.2% of daily profile; 192 real observations).
- **Leak-Free Guarantee:** Zero synthetic observations are derived from hours 20–23.

### 8.3 Persistence Baseline vs. XGBoost Comparator
Evaluated against real holdout observations in `models/metrics.json`:
- **Persistence Baseline (Lag-1):** $\text{MAE} = 7.505, \quad \text{RMSE} = 12.743$
- **XGBoost Regressor:** $\text{MAE} = 12.960, \quad \text{RMSE} = 15.939$
- **Methodological Evaluation Finding:** Because late-night synthetic profiles exhibit near-static variation, the simple persistence rule remains competitive. The project documentation transparently records this finding rather than concealing it.

---

## 9. Dynamic Sequence & Interaction Flows

### 9.1 Sequence 1: ML Demand Forecasting & Map Rendering
```mermaid
sequenceDiagram
    autonumber
    actor Driver as Cab Driver
    participant UI as React Frontend (App.jsx)
    participant API as FastAPI Gateway (:8000)
    participant ML as DemandPredictor (XGBoost)
    participant Leaflet as Leaflet Canvas

    Driver->>UI: Selects Starting Locality ("Dadar") & Hour ("5 PM")
    UI->>API: GET /api/predict?hour=17&current_zone=Dadar&top_n=5
    activate API
    API->>ML: predict_all_zones(hour=17, current_zone="Dadar", top_n=5)
    activate ML
    ML->>ML: Build feature matrix (48 x K)
    ML->>ML: Model inference & non-negative clamping
    ML->>ML: Calculate Haversine distances from Dadar
    ML->>ML: Compute norm_demand, norm_proximity, ranking_score
    ML->>ML: Classify High/Moderate/Low tertiles
    ML-->>API: Return Dict(zones, recommendations, metadata)
    deactivate ML
    API-->>UI: 200 OK (PredictionResponse JSON)
    deactivate API
    UI->>Leaflet: Update circle marker coordinates, radii, and tertile colors
    UI->>UI: Render Top 5 Recommendation Cards
    Leaflet-->>Driver: Visual Heatmap & Cyan "You Are Here" Marker displayed
```

### 9.2 Sequence 2: Side-by-Side Two-Zone Comparison
```mermaid
sequenceDiagram
    autonumber
    actor Driver as Cab Driver
    participant UI as React Frontend
    participant Compare as ZoneComparison Component
    participant Engine as Trade-off Rule Engine

    Driver->>UI: Clicks "+ Compare" on BKC (Rank 1)
    UI->>Compare: Set Zone A = BKC
    Driver->>UI: Clicks "+ Compare" on Lower Parel (Rank 5)
    UI->>Compare: Set Zone B = Lower Parel
    Compare->>Engine: evaluate_tradeoffs(BKC, Lower Parel)
    activate Engine
    Engine->>Engine: Delta Demand = 84.8 - 72.2 = +12.6
    Engine->>Engine: Delta Distance = 6.1 km - 2.6 km = +3.5 km
    Engine->>Engine: Synthesize trade-off narrative
    Engine-->>Compare: Return comparison insights
    deactivate Engine
    Compare-->>Driver: Display side-by-side cards with Decision Insight Banner
```

### 9.3 Sequence 3: Anonymous Driver Feedback Ingestion
```mermaid
sequenceDiagram
    autonumber
    actor Driver as Cab Driver
    participant Modal as FeedbackModal.jsx
    participant API as FastAPI Gateway
    participant DB as SQLite (feedback.db)

    Driver->>Modal: Opens feedback modal & selects 3 rides for Dadar
    Driver->>Modal: Clicks "Submit Anonymous Feedback"
    Modal->>API: POST /api/feedback {zone: "Dadar", hour: 17, count: "3", ...}
    activate API
    API->>API: Validate zone exists in 48 verified zones
    API->>DB: INSERT INTO feedback (...) VALUES (...)
    activate DB
    DB-->>API: Row ID #142 committed
    deactivate DB
    API-->>Modal: 200 OK {status: "success", id: 142}
    deactivate API
    Modal-->>Driver: Display green confirmation toast & close modal
```

### 9.4 Sequence 4: Graceful Offline Degradation
```mermaid
sequenceDiagram
    autonumber
    actor Driver as Cab Driver
    participant UI as React Frontend
    participant API as FastAPI Gateway
    participant Fallback as Client Ranking Engine
    participant JSON as Prepared Baseline JSON

    Driver->>UI: Selects Hour "8 PM"
    UI->>API: GET /api/predict?hour=20&current_zone=Dadar
    Note over UI,API: Backend unreachable / Network down
    API--xUI: Connection Refused (ECONNREFUSED)
    UI->>UI: Catch network error
    UI->>Fallback: execute_client_fallback(hour=20, zone="Dadar")
    activate Fallback
    Fallback->>JSON: Read preloaded baseline demand for hour 20
    Fallback->>Fallback: Compute Haversine distances & ranking scores
    Fallback-->>UI: Return fallback predictions & rankings
    deactivate Fallback
    UI-->>Driver: Display demand heatmap with amber banner:\n"Backend offline — showing baseline estimates"
```

---

## 10. HCI Ergonomics & Visual Design System

### 10.1 Dark Slate Color System & Semantic Tokens
To accommodate night-time cab driving conditions, reduce ocular fatigue, and prevent headlight/dashboard glare, SmartZone Mumbai uses a curated dark palette:

```css
:root {
  /* Surface & Background Tokens */
  --bg-primary: #0f172a;      /* Deep Slate Navy (Page Canvas) */
  --bg-surface: #1e293b;      /* Slate Card Surface */
  --bg-surface-hover: #334155;/* Interactive State Hover */
  --border-subtle: #334155;   /* 1px Structural Divider */
  --border-focus: #00f2fe;    /* High-Visibility Focus Outline */

  /* Text Contrast Tokens */
  --text-primary: #f8fafc;    /* High-contrast pure white/slate (14.2:1 ratio) */
  --text-secondary: #94a3b8;  /* Muted metadata slate (6.8:1 ratio) */
  --text-tertiary: #64748b;   /* De-emphasized footnotes (4.5:1 ratio) */

  /* Semantic Demand Tertiles */
  --demand-high: #ff4757;     /* High Demand Coral Red */
  --demand-moderate: #ffa502; /* Moderate Demand Warm Amber */
  --demand-low: #70a1ff;      /* Low Demand Soft Blue */

  /* Identity & Anchor Accents */
  --accent-cyan: #00f2fe;     /* Current Driver Pin & Primary Accent */
  --accent-blue: #4facfe;     /* Active Tab / Gradient Highlight */
}
```

### 10.2 Spatial Hierarchy & Glanceability Calibration
1. **Dominant Viewport Share:** Map canvas occupies $60\%\text{ to }70\%$ of screen area on desktop and full upper viewport on mobile.
2. **Glanceable KPI Badges:** Top recommendations present Zone Name, Distance (km), and Demand in $18\text{px}+$ semi-bold type, readable from a typical $0.7\text{m}$ dashboard mount.
3. **Tertile Redundancy:** Color is **never** used alone. Every demand level is accompanied by a text badge (`High` / `Moderate` / `Low`) and numerical demand score.

### 10.3 Touch Target & Mobile Ergonomics
- All interactive pills, buttons, and dropdowns enforce a minimum dimension of $44 \times 44\text{ pixels}$ per Apple HIG and Android Material guidelines.
- Hourly time pills support one-finger horizontal scrolling with CSS smooth scrolling and momentum touch Physics (`-webkit-overflow-scrolling: touch`).

---

## 11. Traceability Matrix & Operational Topology

| SDD Component | Design Element | Addressed SRS Requirements | Implementation Source Path |
| :--- | :--- | :--- | :--- |
| **Presentation Tier** | `App.jsx`, `Header.jsx` | FR-1.1, FR-1.2, FR-1.3, NFR-2.1 | `frontend/src/App.jsx`, `Header.jsx` |
| **Locality Selector** | `LocalityPicker.jsx` | FR-2.1, FR-2.2, FR-2.4 | `frontend/src/components/LocalityPicker.jsx` |
| **Temporal Picker** | `TimeSlotPicker.jsx` | FR-3.1, FR-3.2, FR-3.3 | `frontend/src/components/TimeSlotPicker.jsx` |
| **Heatmap Renderer** | `DemandMap.jsx` | FR-4.1, FR-4.2, FR-4.3, FR-4.4 | `frontend/src/components/DemandMap.jsx` |
| **ML Inference Engine** | `DemandPredictor.py` | FR-5.1, FR-5.2, FR-5.3, FR-5.4, NFR-1.1 | `ml/demand_predictor.py` |
| **Ranking Subsystem** | `ranking.py`, `rankingService.js` | FR-6.1, FR-6.2, FR-6.3, FR-6.4 | `scripts/ranking.py`, `frontend/src/services/` |
| **Comparison Engine** | `ZoneComparison.jsx` | FR-7.1, FR-7.2, FR-7.3, FR-7.4 | `frontend/src/components/ZoneComparison.jsx` |
| **Feedback Subsystem** | `main.py`, `database.py` | FR-8.1, FR-8.2, FR-8.3, FR-8.4, NFR-3.1 | `backend/main.py`, `backend/database.py` |
| **i18n Localization** | `LanguageContext.jsx`, `translations.js` | FR-9.1, FR-9.2, FR-9.3 | `frontend/src/i18n/` |
| **Accessible Table** | `AccessibleListView.jsx` | FR-10.1, FR-10.2, NFR-5.1, NFR-5.3 | `frontend/src/components/RecommendationsList.jsx`|
| **Offline Fallback** | `demandDataService.js` | FR-10.3, NFR-4.2 | `frontend/src/services/demandDataService.js` |
| **Training Pipeline** | `train_demand_model.py` | FR-5.1, NFR-4.4 | `scripts/train_demand_model.py` |

---

### Production Deployment & Launch Commands

```powershell
# 1. Start FastAPI ML & Feedback Backend (Port 8000)
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload

# 2. Start React 19 Frontend Web Application (Port 5173)
cd frontend
npm run dev

# 3. Execute Complete Automated Test Suite (37 Unit & Integration Tests)
python -m unittest discover tests
```
