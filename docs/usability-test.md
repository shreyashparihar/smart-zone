# SmartZone Mumbai — Usability Test Protocol & Observation Template

## 1. Study Purpose & HCI Objectives

This usability testing protocol is designed to evaluate the Human-Computer Interaction (HCI) effectiveness of **SmartZone Mumbai** for cab and taxi drivers operating across the Greater Mumbai metropolitan region.

The core evaluation questions are:
1. **Low Cognitive Load:** Can drivers quickly determine their starting area and relevant hourly time slot without confusion?
2. **Geographic Legibility:** Is the map-first interface intuitive, and can drivers easily distinguish high vs moderate vs low demand zones?
3. **Decision Support & Trade-Offs:** Does the two-zone side-by-side comparison help drivers understand the trade-off between higher estimated demand and longer travel distance?
4. **Data Transparency:** Do drivers clearly understand that the data is synthetic demonstration data and that distances are approximate straight-line kilometers?
5. **Non-Intrusive Feedback:** Is the optional ride feedback form respectful of the driver's workflow and easily skippable?

---

## 2. Participant Profile & Setup

- **Target Participants:** Active cab, auto-rickshaw, or rideshare drivers (Ola, Uber, Kaali-Peeli) operating in the Mumbai metropolitan area.
- **Testing Environments:**
  - In-vehicle / mobile smartphone test (portrait viewport, touch interaction).
  - Dispatch / tablet / desktop test (landscape viewport, mouse/keyboard).
- **Facilitator Script:**
  > *"SmartZone Mumbai is an experimental decision-support prototype created to help cab drivers see where ride demand is concentrated across Mumbai and compare localities. You will be asked to complete 5 short tasks. Please think aloud as you navigate. There are no right or wrong answers—we are testing the software, not you."*

---

## 3. Standard Test Scenarios & Tasks

### Task 1: Establish Current Location
- **Prompt:** *"Imagine you have just finished a drop in Dadar. Set your starting locality to Dadar."*
- **Success Criteria:** Driver successfully selects "Dadar" from the starting locality dropdown or clicks the Dadar marker on the map; observes the cyan "You Are Here" pin.
- **HCI Check:** Did the driver look for a city selector? (There should be none).

### Task 2: Select a Target Planning Hour
- **Prompt:** *"You want to plan where to wait during the evening rush hour from 5:00 PM to 6:00 PM. Select that time slot."*
- **Success Criteria:** Driver clicks the "5 PM" pill; observes the time indicator and notice that the map updates for Hour 17:00.
- **HCI Check:** Was the 12-hour format readable? Did the driver understand that slots are hourly?

### Task 3: Identify a High-Demand Hotspot
- **Prompt:** *"Looking at the map and legend for 5:00 PM, identify which nearby zones have high estimated demand."*
- **Success Criteria:** Driver uses the legend (red = High Demand) or the recommendations list to identify top zones (e.g., BKC or Andheri).
- **HCI Check:** Did the driver understand the circle colors and size without confusion?

### Task 4: Compare Two Zones Side-by-Side
- **Prompt:** *"You are considering driving to BKC or Lower Parel. Compare these two zones and tell me what the trade-off is."*
- **Success Criteria:** Driver clicks "+ Compare" on both zones; reviews the side-by-side comparison panel and reads/interprets the Decision Insight trade-off banner.
- **HCI Check:** Did the driver understand that the distance is straight-line? Did they notice road travel times are labeled "Not available"?

### Task 5: Post-Shift Feedback (Submit or Skip)
- **Prompt:** *"At the end of your shift, you want to report that you received 3 ride requests while waiting in Dadar. Submit this feedback, or show how you would skip it if you didn't wait there."*
- **Success Criteria:** Driver opens the feedback modal, selects "3" and submits, or selects "Skip / Did not wait here".
- **HCI Check:** Did the driver understand the submission was anonymous and optional?

---

## 4. Usability Observation Template (Empirical Records)

> *Note: Observation sheets must be completed during actual user sessions. Do not fabricate participant data.*

### Participant Session Form

| Field | Record |
| :--- | :--- |
| **Participant ID** | `[ P01 / P02 / ... ]` *(Left blank until test)* |
| **Driver Experience** | `[ Years driving in Mumbai: _____ ]` |
| **Primary Platform** | `[ Uber / Ola / Kaali-Peeli / Independent ]` |
| **Device Tested** | `[ Mobile (iOS / Android) / Tablet / Desktop ]` |
| **Test Date & Time** | `[ YYYY-MM-DD HH:MM ]` |

---

### Task Performance Matrix

| Task | Status | Completion Time | Selection Errors | Participant Remarks |
| :--- | :---: | :---: | :---: | :--- |
| **Task 1: Select Current Locality** | `[ Pass / Fail ]` | `___ sec` | `[ 0 / 1 / 2+ ]` | |
| **Task 2: Select Hourly Slot** | `[ Pass / Fail ]` | `___ sec` | `[ 0 / 1 / 2+ ]` | |
| **Task 3: Identify Hotspots via Legend**| `[ Pass / Fail ]` | `___ sec` | `[ 0 / 1 / 2+ ]` | |
| **Task 4: Compare Two Zones & Trade-offs** | `[ Pass / Fail ]` | `___ sec` | `[ 0 / 1 / 2+ ]` | |
| **Task 5: Submit / Skip Feedback** | `[ Pass / Fail ]` | `___ sec` | `[ 0 / 1 / 2+ ]` | |

---

### Qualitative Comprehension Ratings (Post-Test Interview)

Rate on a scale of 1 to 5 ($1 = \text{Very Confusing}, 5 = \text{Very Clear}$):

1. **Clarity of Fixed Mumbai Context:**
   - Score: `[ / 5 ]`
   - *Driver comment:* `________________________________________________`

2. **Understanding of Map Legend & Heatmap Circles:**
   - Score: `[ / 5 ]`
   - *Driver comment:* `________________________________________________`

3. **Understanding of Approx. Straight-Line Distance vs Road Distance:**
   - Score: `[ / 5 ]`
   - *Driver comment:* `________________________________________________`

4. **Ability to Interpret Synthetic / Unvalidated Reliability Notice:**
   - Score: `[ / 5 ]`
   - *Driver comment:* `________________________________________________`

5. **Helpfulness of Side-by-Side Trade-off Decision Insight:**
   - Score: `[ / 5 ]`
   - *Driver comment:* `________________________________________________`

6. **Overall Usability Confidence (Would you use this before a shift?):**
   - Score: `[ / 5 ]`
   - *Driver comment:* `________________________________________________`

---

## 5. Post-Test Debrief Questions

1. *"What was the most useful part of the screen when deciding where to wait?"*
2. *"Was there any information you expected to see that was missing (e.g. traffic, bridge tolls)?"*
3. *"Did you find any marker on the map difficult to tap or select?"*
4. *"How did the comparison trade-off text feel compared to making the choice in your head?"*
