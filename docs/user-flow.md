# SmartZone Mumbai — HCI User Flow Specification

## 1. Executive Summary & Design Principles

SmartZone Mumbai is a purpose-built, HCI-first decision-support tool for cab drivers operating in the Greater Mumbai metropolitan region. Drivers need rapid, frictionless insight into where ride demand is concentrated across the city without wrestling with complex ML dashboards, multi-step wizards, or deceptive data.

### Core Non-Negotiable Guardrails
1. **Fixed Mumbai Scope:** There is **no city selector**, no city search bar, and no city dropdown. Mumbai is hard-coded into the application's configuration and header.
2. **Searchable Locality Choice:** The driver's only spatial input is their current locality, chosen from the 48 verified zones in the dataset.
3. **Hourly Granularity:** Time slots are strictly 1-hour increments matching the dataset (6:00 AM to 11:00 PM).
4. **Map-First Visual Hierarchy:** The geographic Leaflet map dominates the viewport; recommendations are concise, contextual, and directly linked to map markers.
5. **Radical Transparency:** Synthetic demand values are clearly stated as unvalidated demonstration data. Distances are explicitly labeled as approximate straight-line kilometers.

---

## 2. Six-Stage Driver Journey

```mermaid
flowchart TD
    S1[Stage 1: Direct Entry\nSmartZone Mumbai Fixed Context] --> S2[Stage 2: Select Current Locality\n48-Zone Searchable Picker / Map Click]
    S2 --> S3[Stage 3: Select Hourly Slot\n6 AM – 11 PM 12-Hour Slots]
    S3 --> S4[Stage 4: Geographic Demand Map\nDynamic Heatmap Circles & Legend]
    S4 --> S5[Stage 5: Recommendations & Comparison\nTop 5/10 Ranked List + Inline Compare]
    S5 --> S6[Stage 6: Optional Feedback Form\nPost-Shift Ride Reporting - Skippable]
```

---

### Stage 1: Fixed Mumbai Entry
- **Screen State:** Application opens immediately into the main workspace.
- **Header:** Displays `SmartZone Mumbai` with a subtle badge: `Metropolitan Region • Synthetic Prototype`.
- **HCI Rationale:** Drivers do not have time to dismiss intro modals, select cities, or configure settings. The context is pre-established.
- **Prohibited:** Any input or modal asking "Which city are you driving in?".

---

### Stage 2: Select Current Locality ("Where are you now?")
- **Interaction:**
  - Searchable dropdown / auto-complete list containing all 48 supported zones.
  - Alternatively, clicking any zone marker on the map sets it as the starting zone.
- **Visual Feedback:**
  - The chosen zone is highlighted on the map with a distinct **"You are here"** pin / halo marker.
  - The name is prominently displayed in the active status bar.
- **BKC / Bandra Kurla Complex Handling:**
  - Both `BKC` and `Bandra Kurla Complex` are distinctly listed in the dropdown with disambiguating tags if needed.
- **HCI Rationale:** Driver location is used strictly to calculate proximity to other zones, not as a demand prediction feature.

---

### Stage 3: Select Time Window ("When are you planning for?")
- **Interaction:**
  - Horizontal pill-selector or compact dropdown with 18 hourly options:
    - `06:00 AM – 07:00 AM` (hour 6) through `11:00 PM – 12:00 AM` (hour 23).
  - Defaults to current India Standard Time (IST) mapped to the matching hour; if outside 6:00–23:00, defaults to the nearest available slot with an explanatory note.
- **Reactivity:** Selecting a different hour immediately triggers an animated transition of demand hotspots on the map and updates the ranked recommendations table.
- **HCI Rationale:** Prevents invalid queries; simple 1-click slot adjustments allow drivers to plan ahead for the upcoming hour.

---

### Stage 4: Geographic Demand Heatmap
- **Visual Composition:**
  - Full-screen or high-ratio interactive map centered on Greater Mumbai (18.90°N – 19.45°N, 72.80°E – 73.04°E).
  - OpenStreetMap tiles with high contrast.
  - Zone markers represented by translucent circle markers sized and colored by relative demand:
    - **High Demand:** Warm Amber / Terracotta (#E65100, radius 22px).
    - **Medium Demand:** Golden Ochre (#F57C00, radius 16px).
    - **Low Demand:** Soft Slate / Teal (#78909C, radius 10px).
- **Interactive Tooltips & Popups:**
  - Clicking any zone reveals:
    - Zone Name.
    - Demand Level: e.g., `Demand: 68 (High)`.
    - Approx. straight-line distance from starting locality (e.g., `5.2 km straight-line`).
    - Quick action: `[Compare this zone]` or `[Set as my location]`.
- **Disclaimer Banner:** Persistent non-intrusive footer notice:
  *"Synthetic demo estimates for prototype testing. Prediction reliability not validated."*

---

### Stage 5: Recommendations & Inline Two-Zone Comparison

#### A. Ranked Destination List
- Displays **Top 5 recommended zones** by default, with an expandable `Show Top 10` toggle.
- **Scoring Heuristic:**
  $$\text{Score} = 0.70 \times \text{Demand Score} + 0.30 \times \text{Proximity Score}$$
- Displays transparent breakdown:
  - Estimated Demand Count & Category.
  - Approx. Haversine distance in km.
- **Current Zone Special Handling:** If the driver's current zone ranks high, it is explicitly annotated:
  *"Current area — Consider staying here"*.

#### B. Inline Two-Zone Comparison Panel
- A side-panel or collapsible drawer allows selecting any two zones side-by-side.
- **Comparison Fields:**
  1. Zone Name.
  2. Selected-Hour Demand Estimate.
  3. Demand Rank.
  4. Approx. Straight-Line Distance.
  5. Road Travel Time: *“Not available in this version”* (no fabricated traffic).
  6. Data Reliability: *“Synthetic demo data — not validated”*.
- **Plain-English Trade-Off Summary:**
  Dynamically generated text explaining the trade-off, e.g.:
  > *"Andheri has higher estimated demand (74 vs 52), but is farther away (8.4 km vs 2.1 km straight-line compared to Dadar)."*

---

### Stage 6: Optional Driver Feedback
- **Timing & Placement:**
  - Accessible via a discrete "End of shift / Report rides" tab or button.
  - Never interrupts active navigation or driving.
- **Inputs:**
  - Zone where driver waited (defaults to selected zone).
  - Time slot (defaults to active slot).
  - Rides received: Single-tap selector (`0`, `1`, `2`, `3`, `4`, `5+`, or `Skip / Did not wait here`).
- **Anonymity & Privacy:**
  - Completely anonymous: No names, phone numbers, vehicle registrations, or GPS breadcrumbs.
  - Stored locally in SQLite via lightweight backend API strictly for HCI study evaluation.
- **No Online Learning:** Explicitly documented that feedback does not retrain or bias the synthetic baseline.

---

## 3. Error States & Accessibility Standards

| Scenario | System Behaviour |
| :--- | :--- |
| **Map Tiles Offline / Slow** | Clear fallback warning; user can continue entirely using the searchable list and recommendation table. |
| **Out-of-Hours Access (e.g. 2:00 AM)** | Defaults to 6:00 AM slot with badge: *"Night hours (12 AM–6 AM) not covered by dataset. Showing 6:00 AM."* |
| **Overlapping Zones (BKC)** | Micro-jitter applied to Leaflet coordinates; both zones remain selectable in list and comparison panels. |
| **Keyboard & Screen Reader** | Full keyboard navigation (`Tab`, `Enter`, Arrow keys) across locality selector, hour pills, and zone cards. ARIA labels on all map markers. |
