# Disaster Management Module Analysis, Planning & Validation

**Author:** Cheekatla Mohansai  
**Responsibilities:** Disaster Management Research · Module Planning · Feature Analysis · Application Testing & Validation

---

## 1. Disaster Management Research (NDMA / IMD Alignment)

THE ALERTER models Indian disaster workflows around **National Disaster Management Authority (NDMA)** and **India Meteorological Department (IMD)** operational protocols:

| Hazard Category | Authoritative Basis | Key Operational Thresholds / Rules |
| --- | --- | --- |
| **Cyclone** (`cyclone`) | IMD Cyclone Warning Division | Sustained winds `≥ 90 km/h` or gusts `≥ 110 km/h` (Critical); `≥ 60 km/h` or gusts `≥ 75 km/h` (High); 36h default alert validity. |
| **Heatwave** (`heatwave`) | NDMA Heat Action Plan | Air temp `≥ 45°C` or feels-like `≥ 48°C` (Critical / Red); `≥ 42°C` or feels-like `≥ 44°C` (High / Orange); 18h default validity. |
| **Flood / Flash Flood / Heavy Rainfall** (`flood`, `flash_flood`, `heavy_rainfall`) | IMD Rainfall & CWC Telemetry | 24h forecast `≥ 115 mm` or current `≥ 50 mm/h` (Critical); `≥ 64.5 mm` 24h or `≥ 25 mm/h` (High). |
| **Thunderstorm & Lightning** (`lightning`) | IMD Thunderstorm Nowcast & NDMA 30-30 Rule | WMO convective codes `95/96/99` (thunderstorm/hail) & gusts `≥ 60 km/h`; 6h default validity. |
| **Landslide** (`landslide`) | NDMA / GSI Landslide Thresholds | Heavy rainfall saturation (`≥ 115.5 mm/24h` Critical, `≥ 64.5 mm/24h` High); 36h default validity; explicitly notes GSI terrain/soil limitations. |
| **Wildfire** (`wildfire`) | NDMA Forest Fire & FSI Indicators | Hot-dry-windy fire weather (`≥ 38°C`, `≤ 25%` RH, `≥ 25 km/h` wind, `< 1 mm` rain). |
| **Earthquake** (`earthquake`) | National Center for Seismology (NCS) | **Zero-fabrication rule:** earthquake timing cannot be predicted; returns `UNKNOWN` / `INSUFFICIENT_DATA` unless an active NCS aftershock advisory exists. |
| **Drought** (`drought`) | IMD SPI & NDMA Drought Manual | Slow-onset hydrological hazard requiring multi-week Standardized Precipitation Index (SPI) & CWC reservoir storage; never inferred from single-day weather. |

---

## 2. Feature Analysis & Module Improvements

An audit of `src/services/hazardAssessment.ts`, `src/services/alertEngineService.ts`, and `src/components/HazardAssessmentCard.tsx` identified three concrete gaps:

1. **Official vs. Community Alert Isolation in Hazard Assessment:**
   - *Gap:* `HazardAssessmentService.assessHazard()` previously filtered `activeAlerts` by district and hazard without checking `verificationStatus === 'official'` or alert expiration, allowing unverified citizen reports or expired bulletins to appear under `officialWarnings`.
   - *Fix:* Enforced `verificationStatus === 'official'` and `!AlertEngineService.isAlertExpired(a)` before populating `officialWarnings` or elevating risk levels.
2. **Consistent Official Warning Risk Elevation:**
   - *Gap:* Active `critical`/`high` official IMD/SDMA warnings elevated `cyclone` risk, but were not consistently applied to `heatwave`, `flood`, `flash_flood`, and `heavy_rainfall`.
   - *Fix:* Added a shared `elevateRiskWithOfficialWarnings` helper so official bulletins always raise the assessed `riskLevel` to at least the official warning's severity.
3. **Expanded Hazard Model Coverage:**
   - *Gap:* `lightning`, `landslide`, `wildfire`, and `drought` were defined in `HazardCategory` (`src/types/disaster.ts`) but fell through to a generic `UNKNOWN` fallback even when live weather data was present.
   - *Fix:* Implemented dedicated NDMA/IMD assessment logic for all four categories and exposed `Thunderstorm / Lightning` and `Landslide` selectors in `HazardAssessmentCard.tsx`.

---

## 3. Application Testing & Validation

Added an automated disaster module verification suite at [`scripts/disaster_module_tests.ts`](../scripts/disaster_module_tests.ts) (`npm run test:disaster`) covering:

- **Alert Engine (`AlertEngineService`):** NDMA/IMD validity durations, explicit `expiresAt` overrides, deduplication, official vs. community filtering, severity sorting, and dashboard statistics.
- **Hazard Assessment (`HazardAssessmentService`):** Earthquake non-prediction integrity, missing/unavailable weather fallbacks, official-only warning isolation, NDMA/IMD thresholds across 9 hazard types, and official warning elevation.
- **Geospatial Utilities (`geoUtils`):** Haversine distance accuracy, compass bearing & cardinal direction conversion, WGS84 validation, and India bounding-box checks.
