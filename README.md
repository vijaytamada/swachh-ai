# SwachhAI: Point. Report. Connect. Resolve.
*A Hyperlocal Waste Intelligence & Closed-Loop Circular Economy Platform*

---

## 1. Executive Summary & Vision

**SwachhAI** is a living, breathing civic intelligence layer and circular economy platform that turns every citizen into a waste reporter, every ragpicker into a verified service provider, and every unresolved civic issue into public accountability data. 

Unlike conventional civic reporting tools that act as simple "complaint boxes," SwachhAI is a **closed-loop system** combining two powerful ideas powered by Google's state-of-the-art AI and mapping technologies:

1. **GarbageMap (Report & Track):** Point-and-shoot garbage logging. Citizens take a picture of public waste, and Gemini AI instantly analyzes the category, volume, hazard level, and urgency score, plotting it on a live heatmapped map.
2. **ScrapHero (Connect & Resolve):** Micro-incentive recycling. Citizens post recyclable waste (paper, metal, plastic, e-waste, glass) with AI-estimated values. Nearby verified ragpickers/recyclers claim the jobs, navigate to the location via Google Maps, perform the pickup, and pay the citizen, resolving the request in real time.

SwachhAI bridges the gap between citizens, informal waste workers (the backbone of waste management), and municipal authorities, creating a self-sustaining system of cleanliness, economic incentive, and municipal accountability.

---

## 2. The Problem Statement

Rapid urbanization has led to massive waste management crises in cities, characterized by:
* **Fragmented Reporting:** Waste dumped on streets has no structured reporting mechanism. Citizens don't know who to tell, and when they do, complaints vanish into bureaucracy.
* **Invisible Workforce:** Independent waste pickers (ragpickers) and recyclers operate in isolation without digital identity, safety, or access to high-yield recyclables.
* **Critical Health Hazards:** Dead animals decompose on streets in extreme heat within 24–48 hours, spreading bacterial infections and contaminating water. No existing civic app handles dead animal removal as a specialized, high-priority case.
* **Municipal Blind Spots:** Authorities have no real-time visual data on active garbage hotspots, leading to inefficient resource allocation.
* **Zero Accountability:** SLA targets are routinely breached because there is no public-facing mechanism to track delays or hold departments accountable.

---

## 3. The Solution: Closed-Loop Civic Intelligence

SwachhAI solves these pain points by offering an end-to-end, role-based platform that coordinates reporting, matching, tracking, resolving, and learning.

```mermaid
graph TD
    Citizen[Citizen reports issue / posts scrap] -->|Gemini Vision| AI[AI Auto-Categorizes & Scores]
    AI -->|SLA & Priority Tier| Map[Live Map Pin & Priority Queue]
    Map -->|Scrap Pickups| Recycler[Ragpicker / Recycler matching & navigation]
    Map -->|Public Dumps / Hazards| Specialist[Sanitation Specialist dispatched]
    Recycler & Specialist -->|Photo Proof| Resolution[SLA Closed & Green Points Awarded]
    Resolution -->|Data Feed| Predictor[Gemini AI Hotspot Forecasts & Health Scores]
```

* **Report:** A citizen uploads a photo. Gemini AI conducts instant visual analysis.
* **Connect:** Gemini matches recyclable materials to the nearest specialized recycler.
* **Track:** A live map, real-time status updates, and countdown timers enforce accountability.
* **Resolve:** Workers resolve issues by uploading photo proof of cleanup.
* **Learn:** Historical patterns feed into a predictive model to identify future dumping grounds before they overflow.

---

## 4. System Roles & Detailed Workflows

SwachhAI features three primary roles and one specialized sub-role, each accessing a dedicated dashboard interface:

### 4.1. The Citizen (The Aesthetic Reporter)
* **AI-Powered Garbage Reporting:** Snap or upload a photo of street litter. Gemini AI automatically titles, describes, categorizes, and assigns an urgency score (1–10).
* **Scrap Posting (ScrapHero):** Post household recyclables (paper, plastic, metal, e-waste). Gemini estimates scrap weight and monetary value in INR, matches them with local recyclers, and coordinates pickups.
* **Community Verification:** Upvote issues flagged by other residents. Add supplementary photos to escalate active reports.
* **Gamification & Green Points:** Earn Green Points for reporting (10 pts), getting reports verified (5 pts), and completing scrap pickups (20 pts). Points unlock badges (e.g., *First Reporter*, *Verified Hero*, *Recycler Champion*).
* **Personal Impact Dashboard:** Tracks total kilograms of waste reported, scrap recycled, Green Points balance, and local neighborhood ranking.

### 4.2. The Ragpicker / Recycler (The SLA Resolver)
* **Job Feed:** Real-time list of nearby scrap pickup requests. Filterable by distance (1km, 3km, 5km), material type, and estimated scrap value.
* **Garbage Dump Jobs:** Access municipal cleanup assignments. Accepting a job triggers navigation, cleanup, and photo-proof upload.
* **Profile & Digital Reputation:** Showcases specialized materials handled (e.g., plastic only), service radius, and citizen rating-based reputation score.
* **AI Route Optimizer:** Gemini analyzes multiple accepted jobs and outputs the most fuel-efficient sequence (e.g., *"Complete jobs in this order to save 4km and 25 minutes of travel"*).
* **Earnings Tracker:** Monitors daily, weekly, and monthly income from scrap collections.

### 4.3. The Municipal Admin / Ward Officer (The Predictive Strategist)
* **Live Command Dashboard:** Real-time map displaying all active issues in their jurisdiction, color-coded by urgency (Red: Critical, Orange: High, Yellow: Medium, Green: Resolved).
* **AI Priority Queue:** Automatically sorts and lists the top 10 issues to address daily, using a formula combining urgency scores, hazard levels, and community upvote counts.
* **AI Hotspot Predictor:** Gemini analyzes 30 days of historical data to highlight zones at risk of waste overflow (e.g., *"Indiranagar Market zone likely to experience organic waste overflow this weekend"*).
* **Weekly Report Generator:** One-click compilation of formal municipal reports summarizing outstanding issues, resolution percentages, and resource recommendations.
* **Street Health Analyzer:** Computes a real-time health score (0–100) and letter grade (A–F) for any target street.

### 4.4. Sanitation Specialist (Dedicated Sub-Role)
* Informal waste workers are not equipped to handle hazardous waste or decomposing animals.
* **Sanitation Specialists** are certified municipal workers dispatched exclusively for **CRITICAL** biohazards and dead animals.
* Equipped with specialized containment tools and disinfected disposal gear, they are tracked via a dedicated timeline for extreme accountability.

---

## 5. Critical Dead Animal & Biohazard Alert System

The decomposition of animal remains on streets is a severe civic health risk, especially in warm climates. SwachhAI treats this as a core, specialized pipeline.

* **Gemini Vision Analysis:** Recognizes species (dog, cat, cow, rat), size, estimated time of death, proximity to public landmarks (water bodies, school, food market), and calculates an infectious disease risk score (1–10).
* **Neighborhood Health Alerts:** Once a dead animal is reported, the system automatically triggers a neighborhood health alert. Citizens within a 500-meter radius receive immediate push notifications with safety advice (e.g., avoiding the street corner, boiling water) and status updates.
* **Auto-Escalation:** Bypasses regular queues, auto-assigns to the *Sanitation Specialist* pool, and starts a strict **6-hour SLA countdown**.

---

## 6. The Gemini AI Brain

Gemini 1.5 Flash serves as the intelligent core of SwachhAI, executing seven critical functions across the platform:

| User Action / Event | Gemini's Role & Output | Model Used |
| :--- | :--- | :--- |
| **Photo uploaded by citizen** | **Vision Analysis:** Extracts waste type, volume, hazard level, urgency score, titles, descriptions, and checks for dead animals. | Gemini 1.5 Flash (Vision) |
| **Recyclable scrap posted** | **Scrap Value Estimator:** Identifies material, estimates weight, estimates market value in INR, and suggests sorting tips. | Gemini 1.5 Flash (Vision) |
| **Multiple reports in an area** | **5-Step Agentic Reasoning:** Identifies patterns, cross-references location history, drafts formal complaint letters to authorities, and recommends permanent fixes. | Gemini 1.5 Flash (Text) |
| **Historical data reviewed** | **AI Hotspot Predictor:** Analyzes last 30 days of data to forecast next week's hazard zones. | Gemini 1.5 Flash (Text) |
| **Citizen comment submitted** | **Sentiment Urgency Scorer:** Evaluates comment sentiment (e.g., *"My child tripped over this pile"* -> auto-escalates priority). | Gemini 1.5 Flash (Text) |
| **Admin requests weekly update** | **Weekly Report Generator:** Writes a 3-paragraph formal municipal dispatch summary with recommendations. | Gemini 1.5 Flash (Text) |
| **Admin requests street health** | **Street Health Score:** Analyzes active reports, SLA breaches, and verifications to output a score from 0-100 and grade. | Gemini 1.5 Flash (Text) |

### The 5-Step Agentic Reasoning Flow
For every major issue, the Gemini Agent executes a structured reasoning loop:
1. **Identify:** Categorize the waste type and analyze severity from the photo.
2. **Cross-Reference:** Analyze location history (e.g., *"This street had three clogged drain reports last month"*).
3. **Hypothesize Root Cause:** Diagnose underlying causes (e.g., *"Likely commercial food vendors dumping oil, clogging grates"*).
4. **Draft Complaint:** Compose a formal, ready-to-send email/letter addressed to the Ward Commissioner.
5. **Suggest Strategy:** Propose a permanent solution (e.g., installing grease traps), rather than just dispatching a sweeper.

---

## 7. Complete End-to-End User Flow

To demonstrate the closed-loop nature of the platform, here is the lifecycle of a critical issue:

1. **Citizen reports:** A resident uploads a photo of a dead animal near a playground.
2. **AI Categorization:** Gemini Vision identifies the dead dog, labels it **CRITICAL**, sets a **6-hour SLA**, and calculates a **9/10 Disease Risk Score**.
3. **System Dispatch:** The database fires an immediate critical alert. A neighborhood health alert goes out to all citizens within 500 meters.
4. **Admin Dashboard:** The issue flashes red at the top of the Admin's AI Priority Queue.
5. **Specialist Action:** A Sanitation Specialist accepts the job, routes to the coordinate via Google Maps, disposes of the carcass safely, and uploads a "Cleaned" photo.
6. **SLA Resolved:** The issue status changes to "Resolved," the SLA timer stops, the citizen is notified (resolved in 2.5 hours vs. 6-hour SLA), and the street health score regenerates.
7. **Machine Learning:** Gemini notes the incident location and flags the area for stray dog management coordination.

---

## 8. Technology Stack

SwachhAI is built using a modern, scalable web stack optimized for rapid performance, offline fallback, and rich visual feedback:

* **Frontend:** React 19 (TypeScript) + Tailwind CSS + Lucide Icons. Designed with premium dark/emerald styling, responsive 3-role views, and micro-animations.
* **AI Core:** Gemini 1.5 Flash API (utilizing official `@google/genai` REST protocols) for multimodal vision analysis, text generation, sentiment analysis, and predictive scoring.
* **Maps & Geospatial:** Google Maps JavaScript API (for live pins, interactive heatmaps, and route rendering).
* **Database & Auth:** Firebase Firestore (real-time collections for Issues, Scrap Requests, Users, and Comments) and Firebase Auth (Google Sign-In with role-based metadata).
* **Local Fallback:** Robust localStorage syncing. If Firebase is offline or in sandbox mode, the app functions seamlessly with demo data and local state, allowing judges to test without network interruptions.

---