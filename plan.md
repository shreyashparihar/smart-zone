# SmartZone Mumbai — Project Plan

## 1. Project purpose

SmartZone Mumbai is an HCI-first web application for cab drivers. It helps a driver choose a current locality and time slot, view a map of estimated demand across supported Mumbai-region zones, review the top recommended destinations, compare two zones, and optionally report the rides they received.

The goal is a clear decision-support experience, not a complicated ML showcase. The map and usability are central. The first version uses a simple, transparent ranking method and the supplied CSV as **synthetic demonstration data**.

## 2. Important decisions — do not change without asking

1. **Mumbai only.** Mumbai is fixed in application configuration. Do not ask users to type or choose a city. Do not send a user-entered city to the model; there is no city selector.
2. **The user chooses their current area.** Use a searchable dropdown/list of supported zone names from the supplied dataset, and optionally allow choosing a zone on the map. This starting area is used for distance calculations, not as a feature for predicting the demand count.
3. **The user chooses a time slot.** The supplied file supports hourly time slots only. Do not offer half-hourly predictions unless a suitable half-hour dataset is supplied later.
4. **The map is the main UI.** Show real map tiles and demand overlays. Do not replace the map with a 3×3 grid or a dashboard made mainly of cards.
5. **Demand data is synthetic.** The current file supports a functional prototype only. Never describe its values as real Mumbai demand, live demand, verified historical ride counts, or evidence of real-world accuracy.
6. **No K-Means on this CSV.** The file already contains named zones, zone coordinates, hourly aggregate demand values, and one row per zone/hour. It is not raw individual pickup-coordinate data. Preserve the named localities; do not cluster the zone centroids into new unnamed regions.
7. **No automatic learning from feedback.** The feedback form is for evaluation in the MVP. Do not implement reinforcement learning, RLHF, or automatic model retraining.
8. **No invented traffic or travel time.** The MVP may compute approximate straight-line distance between zone coordinates. Clearly label it as approximate distance. Road travel time and live traffic are future scope unless an appropriate service/data source is added.
9. **The comparison is part of the recommendations experience.** It should be a side panel, modal, or expandable section—not a mandatory extra page.
10. Keep dependencies and architecture as small as practical. Do not add authentication, payment, live Ola/Uber integrations, or driver tracking.

## 3. Dataset audit — supplied file

File: `mumbai_citywide_demand_synthetic.csv`

Observed structure:

- 864 rows and 5 columns: `zone`, `latitude`, `longitude`, `hour`, `demand`.
- 48 named zones.
- `hour` contains integers 6 through 23. Treat each row's hour as the start of an hourly slot, e.g. `17` means 5:00–6:00 PM.
- Each zone has one row for each of the 18 hours.
- `demand` is an integer aggregate and has no missing values in the inspected file.
- No trip-level records, dates, weekdays, passenger-level information, traffic, driver availability, or repeated daily observations are included.
- The list covers the broader Mumbai metropolitan area, including localities such as Thane, Navi Mumbai, Vasai and Virar. Keep the application branded for Mumbai/Mumbai region and show the supplied zones; do not claim all entries lie within Mumbai Municipal Corporation limits.
- `BKC` and `Bandra Kurla Complex` have the same coordinates. Flag this as a possible duplicate/overlapping zone in the data audit and prevent markers from becoming impossible to select. Do not silently merge their values; document the issue and use a clear display/selection treatment.

### Consequences for the first version

- The heatmap can be based on zone-centre coordinates and demand values. Since no zone polygon boundaries are provided, use coloured circles/heatmap points around zone centres; do not invent exact zone boundaries.
- Prediction means **looking up the synthetic demand value for the selected zone and hour** in this prototype, not training a predictive ML model.
- There is no basis for comparing weekdays versus weekends or reporting changing demand trends across dates. Only the supplied hourly values can be compared.
- The dataset has one synthetic value for each zone/hour and no independent repeated observations. Do not show a fabricated confidence score. For this dataset display: **“Synthetic demo data — prediction reliability not validated.”** You may show missing-data/coverage status, but do not call it statistical confidence.
- Do not represent the data as verified passenger counts. Use labels such as “illustrative estimated demand” and state the source is synthetic demo data.

## 4. Main user journey (six stages)

### Stage 1 — Mumbai entry

Open directly into the SmartZone Mumbai experience. Mumbai is a fixed label/configuration, not an input form and not a user-selected model feature. The entry area may briefly introduce the purpose, but should not ask for a city. Avoid adding a redundant welcome step if a direct-to-app layout is simpler.

### Stage 2 — Select current area

The driver chooses a current locality from the supported zone list, for example Kothrud would only be available if present in the dataset; do not invent it when it is not. Show the selected area clearly. Optional device location can be future scope; the MVP does not require GPS permission.

### Stage 3 — Select time

Show available hourly slots from 6:00–7:00 AM through 11:00 PM–12:00 AM. Use readable 12-hour labels. Default to the current Mumbai/India time if it maps to an available slot; otherwise choose the nearest available slot and explain that the dataset covers only 6 AM–midnight. Let the driver change it manually.

### Stage 4 — Demand heatmap

Show a map centred on the supported Mumbai region. Colour zone-centre circles based on the selected hour's demand level. Include a visible legend, zone labels/popups, selected starting area, and a note that values are synthetic demo estimates. Changing the hour must update the map.

### Stage 5 — Recommendations and comparison

Show Top 5 by default, with a control to expand to Top 10. Rank candidate destinations using a documented balance of demand and proximity. Keep the driver's current area visible on the heatmap and show its demand; by default, prioritise alternative destinations in the recommendation list, while allowing the current area to be selected in a comparison if the driver wants to consider staying.

Include a comparison control so the driver can select two zones and compare them side by side on the same screen.

Comparison fields:
- zone name;
- selected-hour demand estimate;
- demand label/rank;
- approximate straight-line distance from the selected starting area;
- road travel time only if a real routing service is configured; otherwise state “Not available in this version”;
- reliability/data status. With the current CSV, this must say the data is synthetic and reliability is not validated.

Show trade-offs, not a forced decision. For example: “Zone A has higher estimated demand but is farther away; Zone B is closer but has lower estimated demand.” Generate this text only from actual comparison values.

### Stage 6 — Optional driver feedback

After the selected time window, the driver may report how many ride requests/trips they personally received while waiting in a particular zone. Offer `0`, `1`, `2`, `3`, `4`, `5+`, and `Skip / I did not wait there`.

Store the selected zone, time slot, displayed estimate/rank where available, reported count category, and submission timestamp. Keep it anonymous; do not ask for name, phone number, Ola account, or precise ongoing GPS location. A simple FastAPI + SQLite implementation is acceptable to persist feedback locally.

Use feedback initially to evaluate the project, not to retrain automatically. Driver-reported trips are not the same as all passenger pickups in a zone and can be affected by many factors. State this limitation in evaluation documentation.

## 5. Ranking logic (simple and explainable)

Use the supplied `demand` values for the selected hour. Implement a small, documented scoring function rather than a complex ML model.

Suggested starting formula:

- `demand_score`: normalised demand among zones for the selected hour, scaled to 0–1.
- `proximity_score`: inverse normalised straight-line distance from the selected starting zone, scaled to 0–1.
- `ranking_score = 0.70 * demand_score + 0.30 * proximity_score`.

Keep the weights in one named configuration constant so they are easy to adjust after user testing. This is a heuristic, not a scientifically optimal policy. Handle equal min/max values safely. Display demand and distance separately so the final score is not a black box. Do not call this predicted earnings or chance of receiving a ride.

Use the Haversine formula for approximate straight-line distance between zone centroids. Label it clearly as approximate, not road distance. Do not estimate travel time from straight-line distance.

## 6. HCI goals

- The user should understand the workflow without technical knowledge.
- The map is the main component and occupies most of the results screen.
- Users can identify their starting area, selected time, demand legend, and recommended zones quickly.
- Use text labels in addition to colours; ensure contrast, keyboard access, visible focus states, and readable mobile controls.
- Provide clear empty, loading, unsupported-data, and error states.
- Keep recommendation comparison side by side with visible trade-offs.
- Do not interrupt the user with feedback requests while they are driving. Feedback should be optional and shown after the time period or when they return to the app.

## 7. Recommended technology

- Frontend: React + Vite + CSS (use TypeScript only if the existing repository already uses it or Antigravity can keep it consistent).
- Map: Leaflet + React Leaflet + OpenStreetMap tiles.
- Data prep: Python + pandas. Validate the CSV and export clean JSON for the frontend.
- Feedback persistence: a small FastAPI endpoint + SQLite database, if needed for actual saved feedback. Keep prediction data static/precomputed in the MVP.
- Tests: Python tests for data/ranking functions and basic frontend/manual interaction checks.

A map tile connection may require internet. Do not require an API key for the initial map; show a helpful fallback/error if tiles cannot load.

## 8. Suggested repository layout

```text
smartzone-mumbai/
├── README.md
├── plan.md
├── phases.md
├── data/
│   ├── mumbai_citywide_demand_synthetic.csv
│   └── DATASET_NOTES.md
├── scripts/
│   ├── audit_dataset.py
│   └── prepare_demand_data.py
├── backend/
│   ├── main.py
│   ├── feedback.db        # generated locally; do not commit
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── styles/
│   └── package.json
├── public/data/           # cleaned JSON export if used by frontend
├── tests/
└── docs/
    ├── user-flow.md
    ├── usability-test.md
    └── evaluation.md
```

Antigravity may adapt this to an existing repository, but preserve clear separation between UI, dataset processing, ranking, and feedback storage.

## 9. Definition of done

- No city input or city picker exists; Mumbai is fixed by configuration.
- The starting locality is selected from supported CSV zones.
- Time options match the dataset and are displayed as hourly slots.
- Selecting another hour changes demand circles, labels and recommendations.
- The map is genuinely geographic and not replaced by a grid.
- Top 5 recommendations work; Top 10 can be expanded.
- Distance-aware ranking is deterministic and documented.
- Two zones can be compared side by side with clear demand/distance trade-offs.
- Reliability is not fabricated: the current dataset is marked synthetic/unvalidated.
- Feedback can be skipped and real submissions can be persisted locally without personal identifiers.
- No RL/RLHF, automatic retraining, fake traffic values, or claims of guaranteed rides/earnings are added.
- Setup and demo instructions work and known limitations are documented.

## 10. How to use with Antigravity

1. Create/open the project folder in Antigravity.
2. Place `plan.md`, `phases.md`, and `mumbai_citywide_demand_synthetic.csv` in the project root or copy the CSV into `data/` as directed in the first phase.
3. Paste the **Global instruction** from `phases.md` first.
4. Ask Antigravity to execute one phase at a time, in order.
5. Review the result and run the requested checks before starting the next phase. Do not ask it to implement all phases in a single prompt.
