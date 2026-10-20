# SmartZone Mumbai — Antigravity Phase-by-Phase Prompts

Read `plan.md` before starting. The supplied `mumbai_citywide_demand_synthetic.csv` must also be available in the project folder. Paste the Global Instruction once, then use one phase prompt at a time.

## Global instruction for Antigravity

> You are developing SmartZone Mumbai, an HCI-first web application for cab drivers. Read `plan.md` and this `phases.md` before coding. Mumbai is the only supported city and is fixed in configuration: do not create a city search box, city dropdown, or city input to any model. The user only selects a current locality and an hourly time slot.
>
> The supplied `mumbai_citywide_demand_synthetic.csv` is synthetic aggregate demo data with columns `zone`, `latitude`, `longitude`, `hour`, `demand`. It contains named zones and a single demand value per zone/hour; it is not raw trip-level data. Do not run K-Means on it, do not invent missing dates or individual trips, and do not claim real-world accuracy. Use the named zones and their coordinates for map visualisation. The CSV's `hour` is the beginning of an hourly time slot.
>
> Prioritise the geographic map, readable demand hotspots, simple interaction and HCI usability. Use a transparent demand-plus-distance ranking heuristic. The driver feedback form is for evaluation only and must not retrain the model. Do not add RL, RLHF, authentication, payments, real Ola/Uber integrations, live driver GPS tracking, or fake traffic/travel-time values. Road routing/traffic is future scope.
>
> Implement only the phase requested in the current prompt. Preserve working code, keep dependencies small, write setup instructions and tests, and report what was changed and verified. Never fabricate data, user-study findings, confidence percentages, pickup counts, or accuracy metrics.

---

## Phase 1 — Inspect the repository, audit the CSV, and lock requirements

### Prompt

> Execute Phase 1 only. Do not build the full application yet.
>
> 1. Inspect the existing repository and read `plan.md` and `phases.md`.
> 2. Locate `mumbai_citywide_demand_synthetic.csv`. If it is not at the project root, search the provided project files and ask for the path rather than silently creating a different dataset.
> 3. Create `scripts/audit_dataset.py` using pandas. Report row/column counts, column names/types, missing values, unique zones, hour range, demand range, rows per zone, coordinate consistency per zone, and repeated zone-centre coordinates.
> 4. Create `data/DATASET_NOTES.md` that records the actual file structure and its limitations. Explicitly state that it is synthetic aggregate data and not verified Mumbai trip history.
> 5. Flag that `BKC` and `Bandra Kurla Complex` share coordinates. Do not silently merge them or change their values. Explain the potential map overlap and propose a display/selection treatment.
> 6. Verify that the hour values are 6 through 23 and plan hourly slots only. Do not offer half-hourly periods based on this data.
> 7. Create `docs/user-flow.md` documenting the fixed-Mumbai flow. No city selector or city input to the model is allowed.
> 8. Report findings and any data quality issues. Do not fabricate fixes or change the source CSV.

### Exit checklist
- [ ] Dataset audit runs.
- [ ] Synthetic-data limitations are documented.
- [ ] The possible duplicate coordinates are flagged.
- [ ] No UI or ML logic has been prematurely implemented.

---

## Phase 2 — Build the first UI and core screens (static data only)

### Prompt

> Execute Phase 2 only. Build a polished responsive React + Vite UI using the existing repository conventions where possible. Use mock display data only where needed, but mark it as demo data. Do not implement demand processing or feedback persistence yet.
>
> Main requirement: SmartZone is **Mumbai-only**. Do not create a city field, city dropdown, or location search for cities. Show “SmartZone Mumbai” as fixed context. The first meaningful choice is the driver's current locality, selected from the supported zone list. Do not send city as a model feature.
>
> Implement the six-stage user journey described in `plan.md`: fixed Mumbai entry; current locality selection; hourly time selection; geographic demand map; ranked recommendations with an inline two-zone comparison; optional ride feedback screen/form.
>
> Use a simple, accessible visual style. The results view must be map-first: the map occupies most of the available space and the recommendation list is compact. Do not use a 3×3 schematic grid, a decorative static map image, or oversized dashboard cards.
>
> Include loading, no-data and error states; readable text and a demand legend; keyboard focus states; mobile responsiveness; labels in addition to colour; and a clear note that current values are synthetic demo estimates. Add README setup instructions and report the files changed. Run build checks.

### Exit checklist
- [ ] No city picker exists.
- [ ] The UI is map-first and works at mobile and desktop sizes.
- [ ] Locality/time controls are present.
- [ ] Comparison fits within recommendations rather than creating a mandatory extra screen.
- [ ] Demo values are clearly labelled.

---

## Phase 3 — Clean the CSV and prepare the data for the frontend

### Prompt

> Execute Phase 3 only. Keep the Phase 2 UI working.
>
> 1. Implement `scripts/prepare_demand_data.py` using pandas. Load the supplied CSV; validate required columns `zone`, `latitude`, `longitude`, `hour`, `demand`; parse/cast values safely; and report invalid rows.
> 2. Validate that each zone has a consistent coordinate and that hour values are in the supported 6–23 range. Do not make up missing demand rows or timestamps.
> 3. Generate a clean JSON file with records containing zone, latitude, longitude, hour, demand, and a clear `data_type: synthetic_demo` indicator or equivalent metadata. Include dataset-level metadata stating that reliability/real-world accuracy has not been validated.
> 4. Preserve the original zone names and demand values. Flag duplicate centre coordinates, especially BKC/Bandra Kurla Complex. Do not silently average, merge, or delete records. Make coincident markers selectable through an offset/jitter display treatment in the map layer only, without changing stored coordinates or distance calculations; provide accessible list selection as a fallback.
> 5. Add tests for valid input, missing columns, missing values, invalid hours, inconsistent coordinates, and duplicate coordinates.
> 6. Do not create trip-level records or introduce K-Means. The data is already aggregated by named zone and hour.
>
> Run the script and tests. Include the exact command and output location in README.

### Exit checklist
- [ ] CSV validation is reproducible.
- [ ] The clean JSON retains synthetic-data metadata.
- [ ] Duplicate coordinate handling is documented.
- [ ] No fake raw trips or new features have been invented.

---

## Phase 4 — Make the geographic heatmap and hourly selection functional

### Prompt

> Execute Phase 4 only. Connect the UI to the prepared JSON. Use React Leaflet and OpenStreetMap tiles unless the repository already has an equivalent working map.
>
> 1. Render a geographic map covering all supplied supported Mumbai-region zones, using each zone's provided coordinates. The dataset includes localities in the wider Mumbai metropolitan region, such as Thane, Navi Mumbai, Vasai and Virar; use the supplied geographic extent and describe it as Mumbai region rather than claiming every zone is within Mumbai municipal limits.
> 2. Since the data supplies zone-centre points rather than zone boundary polygons, show coloured circles/heatmap points around those centres. Do not invent polygon boundaries.
> 3. Colour and size points using the selected hour's demand relative to the other zones at that same hour. Include Low/Medium/High labels in popups and a clear legend. Define the level thresholds in one documented helper.
> 4. Populate current-area choices from `zone`. Do not hardcode unsupported localities such as Kothrud if they are not in the CSV. Selecting a current area should mark it clearly as “You are here” (a selected zone, not verified GPS location).
> 5. Show hourly time slots for hour values 6–23, e.g. hour 17 as 5:00–6:00 PM. Read the system clock in India time for the default slot when possible; if current time lies outside dataset coverage, choose a sensible available default and explain the covered range. Users can still change the slot manually.
> 6. When the hour changes, update all heatmap circles, popups, demand labels and the data shown in recommendations. Do not imply the map changes because live demand is being detected; it changes because the user selected a different synthetic hourly data slice.
> 7. Include graceful tile-load/no-data/error handling and a map-free accessible zone list fallback.
>
> Test that the same zone can show different values at different hours and that all displayed values come from the CSV/clean JSON. Run and report the checks.

### Exit checklist
- [ ] Real geographic map loads.
- [ ] Hour selection updates the displayed values.
- [ ] The map uses only named-zone coordinates supplied in the CSV.
- [ ] Demo/fictional values are not portrayed as live demand.

---

## Phase 5 — Implement Top 5/Top 10, distance-aware ranking, reliability status, and compare two zones

### Prompt

> Execute Phase 5 only. Implement and test the recommendation logic separately from the UI.
>
> **Distance-aware ranking**
> 1. Use the selected current-area zone centroid as the starting point.
> 2. Compute approximate straight-line distance from the starting zone to each candidate zone using the Haversine formula. Label this as “approx. straight-line distance”; do not call it road distance or invent travel time.
> 3. Normalise the selected-hour demand across zones and normalise proximity to a 0–1 score. Use a transparent configurable starting score: `ranking_score = 0.70 * demand_score + 0.30 * proximity_score`. Keep the weights in one named configuration constant and document that this is a heuristic, not an optimised policy.
> 4. Sort deterministically, handle normalisation edge cases, and display demand and distance separately so the score can be understood.
> 5. Show Top 5 by default with a control to expand to Top 10. The current zone remains visible on the map and can be selected for comparison, but should not be framed as a destination to drive to. If it appears in the list, label it “Current area / consider staying” rather than “go there.”
>
> **Prediction reliability status**
> 6. Do not create a fake confidence percentage. Because this file is synthetic and has one aggregate value for each zone/hour, show “Synthetic demo data — reliability not validated.” You may separately show whether a zone/hour record is present. Do not label the synthetic values “high confidence.”
>
> **Compare two zones inside the recommendations view**
> 7. Allow users to choose two zones from the recommendations or map and compare them side by side. Show zone name, selected-hour demand estimate, demand level, approximate distance from the selected starting area, ranking score/rank, and data/reliability status.
> 8. Road travel time should say “Not available in this version” unless a real routing service is implemented. Do not infer minutes from straight-line kilometres.
> 9. Generate a concise trade-off summary from the actual values, e.g. “Zone A has higher estimated demand but is farther away; Zone B is closer but has lower estimated demand.” Avoid claiming either zone guarantees a ride.
> 10. Add unit tests for distances, ranking order, ties, top-5/top-10, missing data, current-zone handling, and comparison trade-off text.
>
> Run the tests and show a few clearly labelled example outputs using the supplied synthetic data.

### Exit checklist
- [ ] Ranking is deterministic, tested and documented.
- [ ] Approximate distance is accurately labelled.
- [ ] Compare view shows the important trade-offs.
- [ ] No invented travel times or confidence scores.
- [ ] Top 5 and Top 10 work.

---

## Phase 6 — Implement optional feedback storage (not RL)

### Prompt

> Execute Phase 6 only. Implement the optional feedback feature and persistence. Do not add reinforcement learning, RLHF, online learning, or automatic model retraining.
>
> 1. Add an optional feedback form for after the time slot. It should ask which zone the driver actually waited in and how many ride requests/trips they personally received during that time. Options: `0`, `1`, `2`, `3`, `4`, `5+`, and `Skip / I did not wait in this zone`.
> 2. Do not require feedback to use the site. Do not pop up while the user may be driving; make it a deliberate optional form.
> 3. Persist submitted feedback using a small FastAPI endpoint and SQLite, if a backend is not already configured. Store submission timestamp, zone, selected hour/time slot, reported ride-count category, and available prediction/rank details for the zone. Do not collect a name, phone number, Ola account, or continuous GPS location.
> 4. Validate input, handle failed saves politely, and avoid storing skipped responses as actual zero rides. Include the original selected time slot with every response.
> 5. Add a simple export/report command for the team to review anonymised submissions during project evaluation.
> 6. Include a privacy note explaining that responses are self-reported and used for evaluation. A driver's received rides are not the same as all passenger pickups in the zone.
> 7. Feedback must not alter rankings or demand values in the MVP. Store it for later analysis only.
> 8. Add tests for valid submission, invalid zone/time/count, skipped feedback and database persistence.
>
> Update README with frontend/backend run instructions. Run the tests and report what was verified.

### Exit checklist
- [ ] Feedback can be skipped.
- [ ] Real submissions persist locally.
- [ ] No personal identifiers are required.
- [ ] Feedback does not silently retrain the model or change rankings.

---

## Phase 7 — HCI review, usability testing, and final polish

### Prompt

> Execute Phase 7 only. Do not add new ML features.
>
> 1. Review the whole app against `plan.md` and create `docs/usability-test.md` containing realistic user tasks: choose a starting locality, pick a time, identify a high-demand zone, compare two zones, and submit or skip feedback.
> 2. Add a short observation template for task completion, time taken, selection errors, understanding of legend, understanding of distance, ability to interpret reliability status, and confidence. Do not fabricate participants or results.
> 3. Verify desktop and mobile layouts, keyboard access, visible focus, text/colour accessibility, error states, and map tile failure behaviour.
> 4. Ensure the first experience never asks for a city. Mumbai is fixed. Ensure no screen sends city as an ML input.
> 5. Ensure all demand data is visibly labelled synthetic/demo until real validated data replaces it.
> 6. Check BKC/Bandra Kurla Complex overlapping markers and ensure each can still be selected accessibly.
> 7. Create `docs/evaluation.md` with sections for data limitations, the simple ranking heuristic, usability findings (left blank until actual user tests), and future scope (real time-stamped pickup data, validated reliability, road routing/traffic). Do not make unsupported accuracy or earnings claims.
> 8. Update the README with setup instructions, architecture, how to load the CSV, known limitations, and a 3–4 minute demo script.
> 9. Run all tests and a production build. Report commands run, results, known bugs and manual checks still needed.

### Exit checklist
- [ ] App starts from documented commands.
- [ ] All main interactions work end to end.
- [ ] Usability evaluation materials are ready, with no fabricated results.
- [ ] Limitations and synthetic-data warnings are prominent.
- [ ] Tests/build pass or remaining failures are precisely reported.

---

## Suggested final demo sequence (3–4 minutes)

1. Open SmartZone; show that Mumbai is fixed and there is no city picker.
2. Select a current area from the supported list.
3. Choose 5:00–6:00 PM and show the coloured map for that hour.
4. Show how the map and ranked list update when selecting another hour.
5. Show Top 5 and expand to Top 10.
6. Compare two zones and explain the demand-versus-distance trade-off.
7. Point out that the dataset is synthetic and reliability has not been validated.
8. Submit a sample feedback response and show that the form is optional and saved.
