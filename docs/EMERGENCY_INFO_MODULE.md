# Emergency Info & Offline Awareness Guides Module

This document describes the **Emergency Info** module in **THE ALERTER**, covering its user interface, offline disaster awareness content, local persistence, accessibility behavior, and extension workflow for team contributors.

---

## 1. Module Purpose

The Emergency Info module gives citizens instant, **100% offline** access to:
1. Verified Indian emergency helplines (`112` unified hotline + 13 specialized agencies, including `1906` LPG Gas Leak, `1926` Forest Fire, and `104` Health Advisory) and an acoustic distress siren control.
2. Standard Operating Procedure (SOP) disaster safety guides structured into **Before**, **During**, and **After** phases with hazard-specific kit recommendations, plus a collapsible **Common Myths vs. Verified Facts** awareness card.
3. An interactive **72-Hour Survival Kit Checklist** with category filtering and local progress persistence.
4. A cached **Relief Shelters Registry** displaying capacity, occupancy, facilities, and direct desk dialing.

---

## 2. File Map

| File | Responsibility |
| --- | --- |
| `src/screens/EmergencyInfoScreen.tsx` | Main 4-tab UI (`contacts`, `guides`, `kit`, `shelters`), search/filtering, empty states, siren toggle, and accessible accordion controls. |
| `src/data/emergencyGuides.ts` | Bundled `OFFLINE_EMERGENCY_GUIDES` dataset (12 Indian disaster SOP guides mapped to `HazardCategory`). |
| `src/data/disasterData.ts` | Bundled `EMERGENCY_CONTACTS` (14 verified helplines), `SURVIVAL_KIT_ITEMS`, and `RELIEF_CAMPS` datasets. |
| `scripts/test_emergency_info.ts` | Automated data-integrity, hazard-coverage, and helpline cross-reference test suite. |
| `src/types/disaster.ts` | TypeScript contracts (`OfflineEmergencyGuide`, `HazardCategory`, `EmergencyContact`, `SurvivalKitItem`, `ReliefCamp`). |
| `src/services/storage.ts` | Persistence helpers (`getKitItems`, `toggleKitItem`, `setKitItems`) using `localStorage` key `alerter_kit_items` with IndexedDB backup. |
| `src/services/audioAlert.ts` | Client-side Web Audio API distress siren (`startSiren`, `stopSiren`, `isPlayingSiren`). |

---

## 3. UI Tabs & User Interactions

### A. Helplines (`contacts`)
- Displays the unified **All-India Emergency 112** banner with direct `tel:112` action and **Siren** toggle.
- Live search filters by agency name, phone number, organization, or service description.
- Shows a clear empty state with a **Clear search** button when no helpline matches the query.

### B. SOP Guides (`guides`)
- Displays all bundled guides dynamically (`OFFLINE_EMERGENCY_GUIDES.length`) with a local-storage offline notice.
- Supports **hazard filter chips** covering all 12 guide categories (`All Hazards`, `Floods`, `Flash Floods`, `Cyclones`, `Earthquakes`, `Cloudbursts`, `Landslides`, `Heatwaves`, `Droughts`, `Wildfires`, `Lightning`, `Tsunamis`, `Industrial`).
- Full-text search checks `title`, `subtitle`, `hazard`, `ndmaGuidelinesRef`, `before`, `during`, `after`, and `essentialKitTips`.
- Shows a live result count (`Showing X of Y offline guides`), a **Reset filters** action, and an empty state when no guide matches.
- Includes a collapsible **Common Myths vs. Verified Facts** awareness card covering 5 lifesaving misconceptions (cyclone eye, earthquake response, snakebite first aid, lightning victims, and moving floodwater).
- Accordion headers use semantic `<button>` elements with `aria-expanded` and `aria-controls` for keyboard and screen-reader accessibility.

### C. 72h Kit (`kit`)
- Displays overall readiness percentage and progress bar.
- Supports category filter chips (`All Items`, `Water`, `Food`, `First-Aid`, `Tools`, `Documents`) displaying `(checked/total)` counts per category without modifying stored user selections.
- Clicking any item toggles its `checked` state via `StorageService.toggleKitItem(id)`.

### D. Shelters (`shelters`)
- Lists cached relief centers with distance, total capacity, current occupancy percentage, available facilities, and direct `tel:` link to each shelter desk.

---

## 4. Offline SOP Guide Coverage

| Guide ID | Hazard Key | Title | Primary Reference |
| --- | --- | --- | --- |
| `guide-flood` | `flood` | Floods & Urban Waterlogging | NDMA SOP-FL-02 |
| `guide-cyclone` | `cyclone` | Cyclones & Coastal Storm Surges | NDMA Cyclone Guidelines (ISBN 978-81-906483-3-2) |
| `guide-earthquake` | `earthquake` | Earthquakes & Seismic Tremors | NDMA SOP-EQ-01 |
| `guide-heavy-rain` | `heavy_rainfall` | Heavy Rainfall & Cloudbursts | IMD Extreme Precipitation Protocol & CWC Flash Flood Guidance |
| `guide-landslide` | `landslide` | Landslides & Hillside Slips | NDMA Landslides & Snow Avalanches Guidelines |
| `guide-heatwave` | `heatwave` | Heatwaves & Extreme Thermal Stress | NDMA Heatwave Action Plan Guidelines |
| `guide-wildfire` | `wildfire` | Wildfires & Forest Perimeter Fires | MoEFCC & FSI Van Agni Safety Guidelines |
| `guide-lightning` | `lightning` | Lightning & Severe Thunderstorms | NDMA Lightning Action Plan & IMD Damini Advisory |
| `guide-tsunami` | `tsunami` | Tsunamis & Coastal Wave Warnings | NDMA Tsunami Guidelines & INCOIS Early Warning Protocol |
| `guide-industrial` | `industrial` | Industrial & Chemical Gas Leaks | NDMA Chemical (Industrial) Disasters Guidelines |
| `guide-flash-flood` | `flash_flood` | Flash Floods & Sudden Runoff Surges | NDMA Flood Guidelines & CWC Flash Flood Guidance System (FFGS) |
| `guide-drought` | `drought` | Drought & Prolonged Water Scarcity | NDMA Drought Guidelines (2010) & Manual for Drought Management (GoI, 2016) |

---

## 5. How to Extend This Module Safely

### Adding a New SOP Guide
1. Append a new `OfflineEmergencyGuide` object to `OFFLINE_EMERGENCY_GUIDES` in `src/data/emergencyGuides.ts` using a valid `HazardCategory` from `src/types/disaster.ts`.
2. Ensure `id` is unique (convention: `guide-<hazard>`) and include verified NDMA/IMD/INCOIS reference details plus `before`, `during`, `after`, and `essentialKitTips` arrays.
3. In `src/screens/EmergencyInfoScreen.tsx`:
   - Add a matching icon case in `getHazardIcon`.
   - Add a filter chip in the hazard filter bar inside the `guides` tab.
4. Notice banner count and total result count update automatically from `OFFLINE_EMERGENCY_GUIDES.length`.

### Adding a Helpline or Survival Kit Item
- Add new entries to `EMERGENCY_CONTACTS` or `SURVIVAL_KIT_ITEMS` in `src/data/disasterData.ts` with unique `id` values.
- For kit items, use one of the existing categories: `water`, `food`, `first-aid`, `tools`, or `documents`.
- Do not change existing item `id` values so saved user checklists in `localStorage` remain intact.

---

## 6. Verification Checklist

- [ ] Run `npx tsx scripts/test_emergency_info.ts` — all Emergency Info data integrity and cross-reference checks pass.
- [ ] Run `npm run lint` (`tsc --noEmit`) — zero TypeScript errors.
- [ ] Run `npm run build` (`vite build`) — production bundle compiles cleanly.
- [ ] Open **Emergency Info → SOP Guides**: confirm all 12 guides appear (including **Flash Floods** and **Droughts**), hazard chips filter accurately, search matches recovery and kit tips, empty search shows a reset button, and the **Common Myths vs. Verified Facts** card expands/collapses cleanly.
- [ ] Open **Emergency Info → Helplines**: confirm all 14 helplines appear (including `1906`, `1926`, and `104`), search filters results, and unmatched queries show the **Clear search** empty state.
- [ ] Open **Emergency Info → 72h Kit**: confirm category chips display accurate `(checked/total)` counts and toggling items persists after page reload.
- [ ] Verify offline behavior via the Simulated Offline drill in the app header; all 4 tabs must render with zero network dependency.
