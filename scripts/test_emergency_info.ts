/**
 * Automated Verification Suite for the Emergency Info & Disaster Awareness Module
 *
 * Covers:
 * 1. Unique IDs and required fields across all offline SOP guides
 * 2. Complete coverage of active disaster alert hazards in OFFLINE_EMERGENCY_GUIDES
 * 3. UI filter-chip coverage in EmergencyInfoScreen.tsx
 * 4. Verified Indian emergency helplines uniqueness and guide cross-references (e.g., 112, 108, 101, 1077, 1926, 1906, 104)
 * 5. Survival kit item uniqueness and valid categories
 * 6. Relief shelter capacity/occupancy bounds and contact details
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { OFFLINE_EMERGENCY_GUIDES } from '../src/data/emergencyGuides.ts';
import {
  EMERGENCY_CONTACTS,
  INITIAL_ALERTS,
  RELIEF_CAMPS,
  SURVIVAL_KIT_ITEMS,
} from '../src/data/disasterData.ts';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err: unknown) {
    failed++;
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`FAIL: ${name} -> ${msg}`);
  }
}

const VALID_HAZARDS = new Set([
  'flood',
  'flash_flood',
  'cyclone',
  'heavy_rainfall',
  'heatwave',
  'drought',
  'landslide',
  'wildfire',
  'earthquake',
  'tsunami',
  'lightning',
  'climate_risk',
  'industrial',
]);

const VALID_KIT_CATEGORIES = new Set(['water', 'food', 'first-aid', 'tools', 'documents']);

test('All offline SOP guides have unique IDs, valid hazards, and non-empty phase arrays', () => {
  assert.ok(OFFLINE_EMERGENCY_GUIDES.length >= 12, `Expected >= 12 guides, found ${OFFLINE_EMERGENCY_GUIDES.length}`);
  const seenIds = new Set<string>();
  const seenHazards = new Set<string>();

  for (const guide of OFFLINE_EMERGENCY_GUIDES) {
    assert.ok(!seenIds.has(guide.id), `Duplicate guide id: ${guide.id}`);
    seenIds.add(guide.id);

    assert.ok(!seenHazards.has(guide.hazard), `Duplicate guide hazard: ${guide.hazard}`);
    seenHazards.add(guide.hazard);

    assert.ok(VALID_HAZARDS.has(guide.hazard), `Invalid hazard category: ${guide.hazard}`);
    assert.ok(guide.title.trim().length > 0, `Empty title on ${guide.id}`);
    assert.ok(guide.subtitle.trim().length > 0, `Empty subtitle on ${guide.id}`);
    assert.ok(guide.severityProfile.trim().length > 0, `Empty severityProfile on ${guide.id}`);
    assert.ok(guide.ndmaGuidelinesRef.trim().length > 0, `Missing NDMA reference on ${guide.id}`);
    assert.ok(guide.before.length >= 3, `${guide.id} should have >= 3 'before' steps`);
    assert.ok(guide.during.length >= 3, `${guide.id} should have >= 3 'during' steps`);
    assert.ok(guide.after.length >= 3, `${guide.id} should have >= 3 'after' steps`);
    assert.ok(guide.essentialKitTips.length >= 2, `${guide.id} should have >= 2 kit tips`);
  }
});

test('All operational hazards in INITIAL_ALERTS have a matching offline SOP guide', () => {
  const guideHazards = new Set(OFFLINE_EMERGENCY_GUIDES.map((g) => g.hazard));
  for (const alert of INITIAL_ALERTS) {
    // Long-term climate trend brief is informational rather than an incident SOP
    if (alert.hazard === 'climate_risk') continue;
    assert.ok(
      guideHazards.has(alert.hazard),
      `Alert ${alert.id} (${alert.hazard}) has no offline SOP guide`
    );
  }
});

test('Drought and flash_flood guides are explicitly present with official references', () => {
  const drought = OFFLINE_EMERGENCY_GUIDES.find((g) => g.id === 'guide-drought');
  assert.ok(drought, 'Missing guide-drought');
  assert.equal(drought.hazard, 'drought');
  assert.match(drought.ndmaGuidelinesRef, /NDMA|Drought/i);

  const flashFlood = OFFLINE_EMERGENCY_GUIDES.find((g) => g.id === 'guide-flash-flood');
  assert.ok(flashFlood, 'Missing guide-flash-flood');
  assert.equal(flashFlood.hazard, 'flash_flood');
  assert.match(flashFlood.ndmaGuidelinesRef, /NDMA|FFGS|Flash Flood/i);
});

test('EmergencyInfoScreen.tsx defines filter chips for every bundled SOP guide hazard and Myth vs. Fact panel', () => {
  const screenPath = path.resolve(import.meta.dirname, '..', 'src', 'screens', 'EmergencyInfoScreen.tsx');
  const source = fs.readFileSync(screenPath, 'utf-8');

  for (const guide of OFFLINE_EMERGENCY_GUIDES) {
    assert.ok(
      source.includes(`id: '${guide.hazard}'`),
      `Missing hazard filter chip for '${guide.hazard}' in EmergencyInfoScreen.tsx`
    );
  }
  assert.ok(
    source.includes('id="myth-vs-fact-panel"'),
    'Missing accessible Myth vs. Fact awareness panel in EmergencyInfoScreen.tsx'
  );
  assert.ok(
    source.includes('aria-controls="myth-vs-fact-panel"'),
    'Missing aria-controls attribute for Myth vs. Fact toggle button'
  );
});

test('Emergency helplines have unique IDs and phone numbers and cover guide cross-references', () => {
  assert.ok(EMERGENCY_CONTACTS.length >= 14, `Expected >= 14 contacts, found ${EMERGENCY_CONTACTS.length}`);
  const seenIds = new Set<string>();
  const seenPhones = new Set<string>();

  for (const contact of EMERGENCY_CONTACTS) {
    assert.ok(!seenIds.has(contact.id), `Duplicate contact id: ${contact.id}`);
    seenIds.add(contact.id);

    assert.ok(!seenPhones.has(contact.phone), `Duplicate helpline number: ${contact.phone}`);
    seenPhones.add(contact.phone);

    assert.match(contact.phone, /^[0-9]+$/, `Helpline phone should be digits: ${contact.phone}`);
    assert.ok(contact.name.trim().length > 0, `Empty name on ${contact.id}`);
    assert.ok(contact.description.trim().length > 0, `Empty description on ${contact.id}`);
  }

  for (const requiredNumber of ['112', '1078', '1070', '1077', '100', '101', '108', '1906', '1926', '104']) {
    assert.ok(
      seenPhones.has(requiredNumber),
      `Expected helpline ${requiredNumber} in EMERGENCY_CONTACTS`
    );
  }
});

test('Survival kit items have unique IDs and valid categories', () => {
  const seenIds = new Set<string>();
  for (const item of SURVIVAL_KIT_ITEMS) {
    assert.ok(!seenIds.has(item.id), `Duplicate survival kit item id: ${item.id}`);
    seenIds.add(item.id);
    assert.ok(VALID_KIT_CATEGORIES.has(item.category), `Invalid kit category: ${item.category}`);
    assert.ok(item.item.trim().length > 0, `Empty item label on ${item.id}`);
    assert.ok(item.quantity.trim().length > 0, `Empty quantity on ${item.id}`);
  }
});

test('Relief shelters have unique IDs, valid occupancy bounds, and non-empty facilities', () => {
  const seenIds = new Set<string>();
  for (const camp of RELIEF_CAMPS) {
    assert.ok(!seenIds.has(camp.id), `Duplicate shelter id: ${camp.id}`);
    seenIds.add(camp.id);
    assert.ok(camp.capacity > 0, `Invalid capacity on ${camp.id}`);
    assert.ok(
      camp.currentOccupancy >= 0 && camp.currentOccupancy <= camp.capacity,
      `Occupancy out of bounds on ${camp.id}: ${camp.currentOccupancy}/${camp.capacity}`
    );
    assert.ok(camp.facilities.length > 0, `Empty facilities on ${camp.id}`);
    assert.ok(camp.contactNumber.trim().length > 0, `Empty contact number on ${camp.id}`);
  }
});

console.log(`\nEmergency Info Verification Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
