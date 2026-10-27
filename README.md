# SmartZone Mumbai — HCI Cab Driver Decision Support

SmartZone Mumbai is an HCI-first web application designed for cab and taxi drivers across the Greater Mumbai metropolitan region. It helps drivers quickly identify estimated ride demand hotspots, select their current locality, choose an hourly time window, view an interactive geographic heatmap, explore ranked destinations with distance-aware recommendations, and compare zones side-by-side with explainable trade-offs.

---

## 1. Core Principles & Guardrails

1. **Fixed Mumbai Scope:** SmartZone is hardcoded for the Mumbai region. There is **no city search box, city dropdown, or city input to any model**.
2. **Current Starting Locality:** Drivers choose where they currently are from the 48 verified zones in the dataset. This location is used strictly to calculate approximate straight-line distance, not as an input to predict demand.
3. **Hourly Time Slots Only:** The dataset provides hourly aggregates for hours `6` through `23` (6:00 AM through 11:00 PM). Half-hourly periods are not supported.
4. **Map-First Visual Interface:** Powered by Leaflet and OpenStreetMap tiles, the interactive map dominates the interface.
5. **Radical Data Transparency:** The dataset is synthetic demonstration data. Prediction reliability is explicitly labeled as not validated against live ride counts. Distances are approximate straight-line (Haversine); road travel times are labeled as not available in the MVP.
6. **No Reinforcement Learning:** The driver feedback form is strictly for evaluation and does not retrain the model.

---

## 2. Six-Stage User Journey

```
Stage 1: Fixed Mumbai Entry (SmartZone Mumbai branding, no city picker)
   ↓
Stage 2: Select Starting Locality (48 supported Mumbai zones)
   ↓
Stage 3: Select Hourly Slot (6:00 AM to 11:00 PM 1-hour slots)
   ↓
Stage 4: Geographic Demand Heatmap (Dynamic circle markers, legend, tooltips)
   ↓
Stage 5: Recommendations & Inline Two-Zone Comparison (Top 5/10 list & trade-offs)
   ↓
Stage 6: Optional Driver Ride Feedback (Post-shift anonymous reporting)
```

---

## 3. Repository Structure

```text
SmartZone_HCI_Project_Docs/
├── README.md                                  # Setup, architecture & testing guide
├── plan.md                                    # Architectural specification & decisions
├── phases.md                                  # Phased implementation plan
├── data/
│   ├── mumbai_citywide_demand_synthetic.csv   # Source dataset (864 rows, 48 zones)
│   └── DATASET_NOTES.md                       # Comprehensive data audit & notes
├── scripts/
│   ├── audit_dataset.py                       # Automated pandas dataset audit script
│   └── prepare_demand_data.py                 # Phase 3 data preparation (upcoming)
├── docs/
│   └── user-flow.md                           # HCI user journey specification
└── frontend/
    ├── index.html                             # App entry HTML & meta tags
    ├── package.json                           # React 19, Vite, Leaflet, React-Leaflet
    └── src/
        ├── App.jsx                            # Main layout & 6-stage journey orchestration
        ├── main.jsx                           # React entry point
        ├── components/
        │   ├── Header.jsx                     # Fixed Mumbai header & feedback button
        │   ├── LocalityPicker.jsx             # 48-zone starting area dropdown
        │   ├── TimeSlotPicker.jsx             # 18 hourly slot pills
        │   ├── DemandMap.jsx                  # Leaflet map, circle markers & legend
        │   ├── RecommendationsList.jsx        # Ranked recommendations & Top 5/10 toggle
        │   ├── ZoneComparison.jsx             # Inline side-by-side trade-off comparison
        │   ├── FeedbackModal.jsx              # Optional ride feedback dialog
        │   └── DisclaimerBanner.jsx           # Persistent synthetic data disclaimer
        ├── data/
        │   ├── mockZones.json                 # 48 zone coordinates from CSV
        │   └── mockData.js                    # Mock helpers, Haversine, trade-offs
        └── styles/
            └── index.css                      # Modern dark slate design system
```

---

## 4. Setup & Running Locally

### Prerequisites
- **Node.js**: v18+ (tested on v24.18)
- **Python**: 3.10+ (tested on Python 3.13) with pandas

### Running the Dataset Audit (Phase 1)
```powershell
python scripts/audit_dataset.py
```

### XGBoost Demand Forecasting Pipeline (Upgrade)

#### 1. Generating the 50,000-Row Expanded Training Dataset
Expands the verified 48-zone dataset into exactly 50,000 data rows using contiguous block-bootstrap resampling from the training donor partition (hours 6–19), preserving cross-zone correlations and keeping hours 20–23 as an untouched real evaluation holdout:
```powershell
python scripts/generate_synthetic_demand.py --target-rows 50000 --seed 42 --block-length 3
```
- **Output Training CSV:** `data/processed/mumbai_demand_50000.csv` (50,000 rows × 52 columns)
- **Output Real Holdout CSV:** `data/processed/mumbai_demand_test_real.csv` (Hours 20–23)
- **Audit Report:** `data/processed/generation_report.json`

#### 2. Training the XGBoost Regressor & Chronological Evaluation
Transforms the expanded training dataset into leak-free long-format time series sequences, trains an `XGBRegressor`, and evaluates against an untouched chronological persistence baseline on real holdout records:
```powershell
python scripts/train_demand_model.py --seed 42
```
- **Model Package:** `models/xgboost_demand_model.joblib`
- **Model Metadata:** `models/model_metadata.json`
- **Evaluation Metrics Report:** `models/metrics.json`

**Evaluation Summary on Real Holdout (Hours 20–23, 192 Observations):**
- **Persistence Baseline (Lag-1):** MAE = `7.505`, RMSE = `12.743`
- **XGBoost Regressor:** MAE = `12.960`, RMSE = `15.939`
- *Methodological Limitation Note:* Synthetic bootstrap expansion adds volume for algorithmic scaling and gradient boosting training, but does not manufacture new empirical evidence or ground-truth passenger behavior. The persistence baseline remains competitive in late-night hours where synthetic demand profiles are relatively static.

#### 3. Serving the API Backend with ML Predictions
```powershell
# Start FastAPI backend (serves /api/predict, /api/model/info, and /api/feedback)
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
- `GET /api/predict?hour=17&current_zone=Dadar&top_n=10`: Returns next-hour predictions for all 48 zones and ranked destinations.
- `GET /api/model/info`: Returns model hyperparameters, features, and evaluation metrics.
- `GET /api/health`: Health status and ML engine availability.

### Running the Frontend UI
```powershell
# Navigate to frontend and start Vite development server
cd frontend
npm install
npm run dev
```
The frontend automatically fetches live XGBoost model predictions from `http://127.0.0.1:8000/api/predict` when the backend is active, and provides graceful offline fallback to the baseline dataset if the backend is paused.

### Reviewing & Exporting Anonymized Feedback (Phase 6)
```powershell
python scripts/export_feedback.py
```
Outputs console breakdown and exports records to `data/feedback_export.csv`.

### Running Automated Unit & Integration Tests (37 Tests)
```powershell
# Run the complete test suite (pipeline, API, ranking, data binding, and feedback)
python -m unittest discover tests
```

### Building for Production
```powershell
cd frontend
npm run build
```

---

## 5. Phase Exit Checklists Verification

### Phase 1 Exit Checklist
- [x] **Dataset audit runs cleanly:** Verified via `scripts/audit_dataset.py`.
- [x] **Synthetic data limitations documented:** Documented in `data/DATASET_NOTES.md`.
- [x] **Duplicate/overlapping coordinates flagged:** BKC vs Bandra Kurla Complex at 111m noted with display treatment.
- [x] **Fixed-Mumbai user flow documented:** Documented in `docs/user-flow.md`.

### Phase 2 Exit Checklist
- [x] **No city picker exists:** Fixed to Greater Mumbai Metropolitan Region.
- [x] **UI is map-first:** Geographic Leaflet map occupies the primary viewport space on desktop and mobile.
- [x] **Locality & time controls present:** 48-zone dropdown and 18 hourly pills.
- [x] **Comparison fits within recommendations:** Side-by-side comparison panel is inline within the sidebar, displaying demand, distance, and explainable trade-off text without requiring an extra page.
- [x] **Demo values clearly labeled:** Explicit disclaimers on map, comparison cards, and persistent footer.

### Phase 3 Exit Checklist
- [x] **CSV validation is reproducible:** Validated via `scripts/prepare_demand_data.py`.
- [x] **Clean JSON retains synthetic-data metadata:** Exported with `data_type: synthetic_demo` and reliability warnings.
- [x] **Duplicate coordinate handling is documented:** BKC and Bandra Kurla Complex flagged and preserved.
- [x] **No fake raw trips or new features invented:** Named zones and hourly aggregates preserved as supplied.
- [x] **All unit tests pass:** 7 tests covering valid data, missing columns/values, invalid hours, and overlaps pass.

### Phase 4 Exit Checklist
- [x] **Real geographic map loads:** OpenStreetMap tiles, Leaflet circles, and dynamic styling across all 48 zones.
- [x] **Hour selection updates displayed values:** Selecting any hour from 6 to 23 pulls real values from the prepared JSON.
- [x] **The map uses only named-zone coordinates supplied in the CSV:** Covers Greater Mumbai region (Thane, Navi Mumbai, Vasai, Virar).
- [x] **Demo values are not portrayed as live demand:** Persistent notices explain values change due to selecting a synthetic hourly slice, not live tracking.
- [x] **Accessible fallback available:** Dedicated Accessible List View table with search filtering and full keyboard accessibility.

### Phase 5 Exit Checklist
- [x] **Ranking is deterministic, tested, and documented:** Implemented via `ranking_score = 0.70 * demand_score + 0.30 * proximity_score` with multi-key tie breaking.
- [x] **Approximate distance is accurately labeled:** Haversine distances explicitly labeled as approx straight-line kilometers.
- [x] **Compare view shows important trade-offs:** Plain-language trade-off summaries dynamically explain higher demand vs longer travel.
- [x] **No invented travel times or confidence scores:** Reliability status displays unvalidated synthetic notice; travel time states not available in MVP.
- [x] **Top 5 and Top 10 work:** Interactive toggle smoothly expands and collapses recommendations between 5 and 10 destinations.

### Phase 6 Exit Checklist
- [x] **Feedback can be skipped:** Distinct "Skip / Did not wait here" action sets `is_skipped=True` and avoids recording false 0 rides.
- [x] **Real submissions persist locally:** SQLite database (`backend/feedback.db`) stores submissions safely via FastAPI backend.
- [x] **No personal identifiers required:** Anonymity preserved; no names, phone numbers, Ola accounts, or GPS tracks collected.
- [x] **Feedback does not silently retrain model:** Rankings, synthetic demand counts, and weights remain 100% constant and un-mutated.
- [x] **Export/Report command provided:** `scripts/export_feedback.py` prints summary statistics and exports records to CSV.

### Phase 7 Exit Checklist
- [x] **App starts from documented commands:** Tested and working for frontend and backend.
- [x] **All main interactions work end to end:** Tested from locality selection through comparison and feedback.
- [x] **Usability evaluation materials are ready:** Clean observation protocol in `docs/usability-test.md` with zero fabricated data.
- [x] **Limitations and synthetic-data warnings prominent:** Explicitly displayed in UI header, footer, popups, and documented in `docs/evaluation.md`.
- [x] **Tests and build pass:** 26 automated unit tests pass, production Vite build compiles cleanly with 0 errors.

---

## 6. Suggested Final Demo Script (3–4 Minutes)

Follow this structured demonstration script when presenting SmartZone Mumbai to stakeholders:

1. **Fixed Mumbai Context (0:00 – 0:30):**
   - Open `http://127.0.0.1:5173/`.
   - Point out the branding badge: `SmartZone Mumbai • FIXED: MUMBAI REGION`.
   - Explain that cab drivers operate within Mumbai only—there is no redundant city selector or input form.
2. **Select Starting Locality (0:30 – 1:00):**
   - Click the **"Your Current Locality"** dropdown and select `Dadar` (or tap Dadar directly on the map).
   - Point out the pulsing cyan **"You Are Here"** marker on the map and the status bar.
   - Clarify that driver location is used strictly to compute straight-line proximity, not as an input to predict demand.
3. **Select Time Slot & View Geographic Heatmap (1:00 – 1:45):**
   - Select the `5 PM` time slot (`05:00 PM – 06:00 PM`).
   - Point out the map centered on the Greater Mumbai region (including Thane, Navi Mumbai, Vasai, Virar).
   - Explain the dynamic circle colors: High (Red), Moderate (Orange), and Low (Blue), and show how the legend reflects this hour's specific demand distribution.
4. **Demonstrate Hourly Reactivity (1:45 – 2:15):**
   - Switch to another hour (e.g. `8 AM` or `9 PM`).
   - Show how circle sizes, colors, and the recommendation list immediately update.
   - Emphasize that the map changes because a different synthetic hourly slice was selected, not because live trips are being tracked.
5. **Review Ranked Recommendations (Top 5 & Top 10) (2:15 – 2:45):**
   - Show the Top 5 recommended destinations in the sidebar.
   - Click **`Formula Info`** to show the transparent heuristic: `70% Demand + 30% Proximity`.
   - Click **`▼ Expand to Top 10 Destinations`** to show ranks #6 through #10, then collapse back.
6. **Side-by-Side Zone Comparison & Trade-Offs (2:45 – 3:15):**
   - Click **`+ Compare`** on `BKC` (Rank #1) and `Andheri` (Rank #2).
   - Show the side-by-side comparison panel at the bottom of the sidebar.
   - Read the plain-language **Decision Insight** trade-off banner:
     > *"BKC has higher estimated demand (86 vs 83) and is closer (6.1 km vs 11.2 km approx. straight-line from Dadar)."*
   - Point out that road travel time states *"Not available in this version"* (avoiding fake traffic) and reliability states *"Synthetic"*.
7. **Optional Post-Shift Driver Feedback (3:15 – 3:45):**
   - Click **`Report Rides (Feedback)`** in the header.
   - Note the anonymous, optional nature of the form.
   - Submit a sample ride count (e.g. `3`) and show the SQLite confirmation.
   - Open again and show the **`Skip / Did not wait here`** option.
   - Run `python scripts/export_feedback.py` in the terminal to demonstrate that feedback is securely saved in SQLite for evaluation without retraining the model.




