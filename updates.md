# SmartZone Mumbai — XGBoost Demand Forecasting Upgrade

## Purpose of this file

Use this document as the implementation brief for updating the **existing SmartZone Mumbai project**. Inspect the current repository and adapt the implementation to its existing architecture. Implement the update, do not only describe a plan.

The project currently lets a cab driver select a starting locality (for example, Dadar) and an hourly planning slot, then shows a Mumbai demand heatmap and a ranked list of recommended areas. The UI already shows demand levels/scores, approximate straight-line distances, a current-location marker, a demand legend, and area comparison actions.

The main change is to replace or augment the current rule-based/calculated demand estimates with an **XGBoost regression model that predicts demand for each of the same 48 Mumbai zones**. Preserve the existing UI and behavior wherever possible.

---

## 1. Required outcome

Implement the following end-to-end workflow:

1. Inspect the existing dataset, its schema, and the current demand calculation code.
2. Preserve a copy of the original dataset (currently about **865 observations × 48 zone columns**).
3. Generate an expanded **50,000-row training dataset** while retaining exactly the same **48 zone names**. Do not create additional geographic zones.
4. Use the expanded training data to train an **XGBoost Regressor** for next-period demand prediction.
5. Evaluate against real, chronologically held-out observations wherever the existing data supports this.
6. Save the trained model and the preprocessing/configuration needed to use it consistently.
7. Integrate predictions with the existing backend and map, so selecting a planning time slot updates the predicted demand scores and ranked recommendations for all 48 zones.
8. Add clear errors, logging, tests, and documentation so the app can be run by another team member.

**Important data integrity rule:** 50,000 rows means 50,000 data records, excluding the CSV header. The 48 zone columns must remain the same. Timestamp, date/time features, a sample ID, or a synthetic-data flag may be kept as metadata columns if required; these are not new zones.

## 2. Inspect the repository before editing

Before implementing, inspect the existing codebase and identify:

- The dataset file path, file format, the exact 48 zone column names, demand value type/range, missing values, and duplicate rows.
- Whether a timestamp/date/time-slot column exists and whether rows are chronological.
- Whether a row represents an hour, another fixed time interval, or a different type of observation.
- Where the present demand score is calculated and how the frontend gets it.
- The current API/backend route, if any, and its response schema.
- How the current UI expects demand scores, demand categories, area names, and distances.
- Existing tests, environment files, dependency files, and launch commands.

Follow existing project conventions. Do not introduce a second backend or duplicate an existing prediction endpoint if one can be extended safely. Do not replace the UI with a new design.

## 3. Dataset handling and 50,000-row expansion

### 3.1 Preserve the source

- Never silently destroy the original 865-row dataset.
- Keep a raw/source copy in an appropriate existing location (for example, `data/raw/`). If the repository already has a raw-data convention, use that.
- Write the expanded dataset to a clearly named processed/training file (for example, `data/processed/mumbai_demand_50000.csv`) and configure the training pipeline to use it.
- If the project specifically requires the existing dataset path to point to the new data, update the configuration/reference safely while retaining a backup of the original.
- Do not hard-code a machine-specific absolute file path.

### 3.2 Validate the data

- Identify the 48 zone columns from the real file; do not assume names from the screenshot.
- Preserve zone names and their order consistently between dataset, model input, API output, and map.
- Convert zone demand values to numeric values where appropriate and report invalid values.
- Handle missing values explicitly. Do not silently fill all missing demand values with zero unless zero genuinely means no demand.
- Keep demand values non-negative if the source semantics require non-negative demand.
- If timestamps are present, parse them and check the interval and chronology.
- Do not invent exact real-world dates/timestamps if the source provides no evidence for them. If the interval/order cannot be established, document the limitation and implement only the forecast behavior that can be supported by the data.

### 3.3 Generate exactly 50,000 training observations

Generate **exactly 50,000 data rows** in the expanded training file, with the same 48 zone columns. Use a reproducible random seed (default `42`) and make the seed configurable.

Preferred method for this small dataset:

- Use **whole-row, contiguous-block resampling** (block bootstrap) from the real training portion, rather than independently sampling each zone column. A complete row represents all 48 zones at one time; sampling rows together helps preserve cross-zone relationships.
- Sample contiguous blocks to retain some temporal pattern. Choose a block length that fits the verified data interval and dataset size; make it configurable and explain the selected default.
- If controlled noise is needed, scale it to variation observed in the training data, apply it conservatively, and preserve valid bounds. Do not generate extreme or impossible demand values.
- Retain the original observations in the expanded training file where appropriate, then add synthetic observations until the file has exactly 50,000 rows.
- Mark generated records using metadata such as `is_synthetic`/`sample_type` in the training artifact or in a parallel audit file. Never use this flag as a model input.
- Write a small generation report with the source file, source row count, output row count, random seed, block length, and per-zone source/output summary statistics.

**Avoid:** simply duplicating random rows, adding unbounded random noise, generating each zone independently, or presenting generated rows as real rides or real recorded history.

### 3.4 Prevent synthetic-data leakage

This requirement is mandatory:

1. If chronological timestamps exist, split the original real data chronologically **before generating synthetic data**. Start with approximately 80% earlier observations for training and 20% later observations for evaluation, adjusting only if the data volume or interval demands it.
2. Generate synthetic records only from the real training partition. Never use held-out rows as donors for generated training records.
3. Keep a separate untouched real evaluation file/artifact for final metrics. Do not add synthetic copies of these evaluation records to training.
4. Keep the untouched raw dataset available for auditing. If a 50,000-row training artifact is required, it may contain the real training partition plus synthetic records, while held-out real observations remain separate. Document this clearly.
5. If no reliable time order exists, do not claim a valid time-series evaluation. Use a documented alternative split only if appropriate to the actual data semantics.

Synthetic expansion increases the number of training examples but **does not create new real-world evidence**. The application and project report must describe the additional records as synthetic.

## 4. Forecasting target and feature design

### 4.1 Preferred formulation

Treat demand forecasting as a regression problem. For each zone, predict demand for the **next observed time interval** (normally the next hour only if the data confirms that observations are hourly).

If the existing dataset is wide (one row per time period and 48 demand columns), transform it into a long model-training table with one record per `(time/sample, zone)`. The model target is the zone's demand in the next interval. This can yield up to 50,000 × 48 training examples before rows that lack the history required for lag features are removed.

### 4.2 Features to use when supported by the source

Use features that are known at forecast time, such as:

- Zone identifier, using proper categorical/one-hot encoding rather than treating arbitrary zone IDs as a meaningful numeric ranking.
- Hour of day and day of week, if a reliable timestamp/calendar value is available.
- Weekend indicator, if the date is available.
- Previous demand for the same zone (`lag_1`, `lag_2`, and additional lags only when there is sufficient history).
- Rolling means or medians over recent observations, computed from past observations only.
- The selected target hour/day features, when they are known at prediction time.
- Other existing features only if they are present, valid, and available before the target interval.

Do not use future demand, target-derived data, the synthetic flag, row IDs, or any other information that would not actually be known when making a forecast. Compute lag and rolling features separately within each valid sequence/zone and avoid rolling across unrelated resampled blocks.

### 4.3 Handle missing timestamps honestly

If the data has no timestamp but row order is confirmed to represent consecutive, equally spaced observations, preserve that order for lag features and document the assumed interval. Do not invent day-of-week features without supporting dates. If neither timestamps nor reliable sequence order exists, stop short of claiming next-hour forecasting; document the limitation and use a clearly labelled demand-estimation mode until valid time information is available.

## 5. Model training

Implement **XGBoost Regressor** as the main model.

- Use `XGBRegressor` with parameters appropriate to the data size; begin with a modest configuration and tune only using the training/validation period.
- Fix random seeds for reproducibility.
- Keep all preprocessing/encoding logic consistent between training and inference.
- Use a chronological validation strategy when temporal data is available. Do not randomly shuffle time steps for evaluation.
- Train on the 50,000-row expanded training artifact (using its valid time-series/zone training examples), while reserving the real holdout data exclusively for evaluation.
- Add a simple baseline such as previous-interval demand and/or same-time-previous-day demand when available.
- Compare the XGBoost model against the baseline before presenting it as an improvement.
- Save the trained model and required preprocessing/schema metadata using the project's existing model artifact convention (for example, `models/xgboost_demand_model.joblib`).
- Record the model version, feature list, zone list, training data path, random seed, and training timestamp in a metadata/report file.
- If XGBoost is missing from the environment, add a compatible pinned/ranged dependency to the existing requirements file rather than creating an unrelated environment.

Do not silently fall back to the old rule-based score while labelling the response as an ML prediction. If the model is missing or fails to load, return a clear backend error and log the reason; an explicitly labelled legacy fallback is acceptable only if the existing project needs graceful degradation.

## 6. Evaluation and reporting

Evaluate only on untouched real observations from the later time period when possible. Report at minimum:

- MAE (Mean Absolute Error).
- RMSE (Root Mean Squared Error).
- A baseline's MAE/RMSE using exactly the same holdout periods.
- Overall metrics and, if useful, metrics by zone.
- The number of real records, synthetic training records, valid model examples, and held-out real records.

Save metrics to a machine-readable file such as `models/metrics.json` or the project's existing metrics location. Explain in the README or project notes that metrics evaluated only against synthetic data do not establish real-world predictive accuracy.

Do not claim the system predicts actual taxi bookings accurately unless the source target has a defensible connection to observed ride demand and the model performs acceptably on representative real held-out data. If the existing scores are heuristic/synthetic demand indices, name the output a **predicted demand index/score**, not a real ride count.

## 7. Inference API / backend integration

Adapt the existing backend/API rather than adding an unnecessary separate service. If there is already a demand endpoint, extend it; otherwise create a clear prediction route following project conventions.

The inference path should:

1. Load the persisted model once at startup or through the project's established model loader, not retrain on every request.
2. Validate the selected/current locality and target planning slot.
3. Build features using the exact same preprocessing and history rules as training.
4. Predict demand for **all 48 zones** for the requested target slot.
5. Return stable zone identifiers/names, predicted demand values, a display score if required by the existing UI, and a demand category.
6. Rank areas using predicted demand and preserve the existing straight-line distance calculation or service.
7. Exclude invalid predictions, handle missing lag history, and return a useful validation/error response rather than crashing.

A response should be compatible with the current frontend contract where practical. Conceptually it may contain:

```json
{
  "model": "xgboost_regressor",
  "forecast_horizon": "next_observation_or_next_hour_if_confirmed",
  "target_slot": "selected_planning_slot",
  "current_zone": "Dadar",
  "predictions": [
    {
      "zone": "BKC",
      "predicted_demand": 0.0,
      "demand_score": 0.0,
      "demand_level": "High"
    }
  ],
  "recommendations": []
}
```

The values above are placeholders, not actual forecasts. Adapt field names to the existing app; do not break current map/list components for the sake of matching this example.

### Demand score and levels

- If the current dataset already contains a 0–100 demand score, predictions should remain on that same scale where the model target supports it.
- If the target represents ride counts or another unit, preserve its unit as `predicted_demand`; do not incorrectly label the raw value as a 0–100 score.
- If the UI needs a relative map score, derive it through a documented, deterministic mapping across the 48 predicted zone values and keep the raw prediction available separately.
- Use the current High/Moderate/Low threshold rules only if they are appropriate to the scale. Otherwise set and document defensible thresholds using the training data; do not invent unexplained cutoffs.
- Clamp negative predictions to zero only if demand is inherently non-negative, and record that post-processing behavior.

## 8. Frontend and heatmap requirements

Preserve the current SmartZone Mumbai look and existing interactions. Do not rebuild the page.

- Keep the locality selector, hourly planning-slot selector, geographic map, accessible list view, full-screen mode, language selector, current-location marker, demand guide, and compare actions working.
- For the selected planning slot, display model-predicted values for all existing 48 zones.
- Update the heatmap circle colors/radii and recommended-area cards from the prediction response, using the existing design conventions.
- Continue to calculate straight-line distance from the current locality using the existing coordinate data/logic. Distance must not be fabricated by the ML model.
- Rank recommended areas using the project's agreed score; if distance is included in the ranking, define and document the weighting. Keep predicted demand and distance separately visible.
- Make the selected time slot visible in the result header and keep list/map views synchronized.
- Add an unobtrusive loading state while predictions are requested, and a useful error/empty state if the prediction API fails.
- Clearly label results as **Predicted demand** or **Predicted demand index** so they are not confused with observed demand.
- Avoid exposing synthetic training data or fictional timestamps in the user-facing UI as if they were real historical rides.

## 9. Suggested deliverables (adapt to the current repository)

Use existing directory conventions when available. Do not force this exact layout if the project already has a better one.

- A reproducible data-expansion script, e.g. `scripts/generate_synthetic_demand.py`.
- A training script, e.g. `scripts/train_demand_model.py`.
- An inference/helper module shared by the API and tests, e.g. `ml/demand_predictor.py`.
- An expanded 50,000-row training dataset, e.g. `data/processed/mumbai_demand_50000.csv`.
- An untouched real holdout dataset/artifact, e.g. `data/processed/mumbai_demand_test_real.csv` (only if a chronological split is supported).
- A saved XGBoost model plus feature/zone schema metadata.
- A generation report and evaluation metrics report.
- A brief README section documenting regeneration, model training, serving, and limitations.
- Unit/integration tests for dataset dimensions, model prediction output, all 48 zones, and endpoint compatibility.

Do not commit tokens, API keys, user secrets, or unnecessarily large debug artifacts. Follow the project's existing `.gitignore` conventions for generated files and model binaries.

## 10. Testing and acceptance criteria

The update is complete only when these checks pass:

### Data
- [ ] The expanded training CSV has exactly 50,000 data rows.
- [ ] The model's zone feature/target schema has exactly the original 48 zones, with unchanged names/order.
- [ ] Original raw data remains recoverable.
- [ ] Generation is reproducible with the same seed.
- [ ] Synthetic rows are documented/traceable and are never represented as real observations.
- [ ] No held-out real records were used to generate training data.

### Model
- [ ] XGBoost model trains successfully on the expanded training examples.
- [ ] Model and preprocessing/schema metadata are saved and reload correctly.
- [ ] Model produces finite, valid predictions for all 48 zones.
- [ ] MAE/RMSE are computed against untouched real holdout records where the data supports this.
- [ ] The baseline is evaluated with the same holdout records.
- [ ] Any limitations from sparse/ambiguous time information are documented.

### Application
- [ ] Existing locality/time-slot controls still work.
- [ ] A prediction request returns all 48 zones for the requested planning slot.
- [ ] The heatmap and recommended areas use the ML prediction response.
- [ ] Distances still come from the existing geographic calculation.
- [ ] Loading/error states are handled without breaking the page.
- [ ] Existing features and layout remain functional.

### Handover
- [ ] Add run commands for generation, training, backend, and frontend to the README or existing developer documentation.
- [ ] Summarize files changed, model features, dataset generation method, evaluation results, and any known limitations.

## 11. Implementation order

1. Map the current repository/data/API/UI architecture.
2. Confirm the schema and the 48 zone columns, and preserve the raw data.
3. Implement validation and deterministic 50,000-row synthetic training-data generation.
4. Split real time-ordered records before any synthetic sampling; keep a real-only holdout.
5. Build target/lag/time features without leakage.
6. Implement and train XGBoost; evaluate it against a simple baseline using real holdout data.
7. Save model artifacts and reports.
8. Integrate a prediction service/API with the existing app.
9. Update map/list/ranking data flow while preserving the UI.
10. Run tests and verify the acceptance checklist.
11. Report exact results and limitations; do not claim a performance improvement unless metrics demonstrate one.

## Final instruction

Implement this as an upgrade to the existing SmartZone Mumbai repository, not as a separate demo. The key deliverable is a working pipeline that generates a reproducible 50,000-row synthetic training dataset with the same 48 zones, trains an XGBoost regression model, evaluates it against untouched real data wherever possible, and feeds its per-zone demand predictions into the existing heatmap and recommendations. Be transparent that synthetic volume is for experimentation and does not replace real historical ride data.
