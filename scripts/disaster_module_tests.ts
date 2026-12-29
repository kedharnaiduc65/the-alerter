/**
 * Automated Disaster Management Module Verification Suite for THE ALERTER
 *
 * Covers:
 * 1. AlertEngineService: NDMA/IMD validity windows, expiration, Haversine proximity, deduplication,
 *    official vs. unverified community segregation, filtering/sorting, and dashboard stats.
 * 2. HazardAssessmentService: Earthquake non-prediction integrity, missing weather fallback,
 *    official-only warning isolation (excluding expired & unverified community reports),
 *    NDMA/IMD thresholds for Cyclone, Heatwave, Flood/Flash Flood/Heavy Rainfall,
 *    Lightning, Landslide, Wildfire, and Drought, plus official advisory risk elevation.
 * 3. Geospatial Utilities (geoUtils): Haversine distance, bearing & cardinal direction,
 *    WGS84 validation, and India geographic bounding box checks.
 */

import assert from 'node:assert/strict';
import { AlertEngineService } from '../src/services/alertEngineService';
import { HazardAssessmentService } from '../src/services/hazardAssessment';
import {
  calculateHaversineDistance,
  calculateBearing,
  bearingToCardinal,
  isValidCoordinate,
  isWithinIndiaBoundingBox,
} from '../src/utils/geoUtils';
import { DisasterAlert, WeatherData } from '../src/types/disaster';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`FAIL: ${name} -> ${err?.message || err}`);
  }
}

const NOW = new Date('2026-12-29T12:00:00Z').getTime();

function makeAlert(overrides: Partial<DisasterAlert> = {}): DisasterAlert {
  return {
    id: 'alert-test-1',
    title: 'Cyclone Warning',
    hazard: 'cyclone',
    severity: 'high',
    climateCategory: 'immediate_weather',
    locationName: 'Coastal Ward 1',
    district: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    timestamp: new Date(NOW - 2 * 3600 * 1000).toISOString(), // 2h ago
    headline: 'Gale winds expected',
    description: 'IMD coastal warning',
    dos: ['Stay indoors'],
    donts: ['Do not venture into sea'],
    issuedBy: 'IMD Cyclone Warning Division',
    affectedRadiusKm: 50,
    verificationStatus: 'official',
    ...overrides,
  };
}

function makeWeather(overrides: Partial<WeatherData> = {}): WeatherData {
  return {
    temperatureC: 29,
    apparentTemperatureC: 31,
    humidityPercent: 75,
    surfacePressureHpa: 1008,
    windSpeedKmph: 15,
    windGustsKmph: 22,
    windDirectionCardinal: 'SE',
    precipitationMm: 0,
    conditionText: 'Partly Cloudy',
    weatherCode: 2,
    observedAt: '2026-12-29T11:45:00Z',
    source: 'Open-Meteo WMO',
    dataState: 'OBSERVED',
    coordinates: { latitude: 17.6868, longitude: 83.2185 },
    forecastToday: {
      minTempC: 24,
      maxTempC: 31,
      precipitationSumMm: 2,
      rainProbabilityMax: 20,
      windSpeedMaxKmph: 20,
      windGustsMaxKmph: 28,
      uvIndexMax: 6,
    },
    ...overrides,
  };
}

console.log('\n=== 1. AlertEngineService Validation ===');

test('isAlertExpired respects explicit expiresAt timestamp', () => {
  const active = makeAlert({ expiresAt: new Date(NOW + 3600 * 1000).toISOString() });
  const expired = makeAlert({ expiresAt: new Date(NOW - 1000).toISOString() });
  assert.equal(AlertEngineService.isAlertExpired(active, NOW), false);
  assert.equal(AlertEngineService.isAlertExpired(expired, NOW), true);
});

test('isAlertExpired applies NDMA/IMD hazard validity windows when expiresAt is absent', () => {
  // Lightning validity = 6h; Cyclone validity = 36h
  const lightning7h = makeAlert({
    hazard: 'lightning',
    timestamp: new Date(NOW - 7 * 3600 * 1000).toISOString(),
  });
  const cyclone24h = makeAlert({
    hazard: 'cyclone',
    timestamp: new Date(NOW - 24 * 3600 * 1000).toISOString(),
  });
  assert.equal(AlertEngineService.isAlertExpired(lightning7h, NOW), true);
  assert.equal(AlertEngineService.isAlertExpired(cyclone24h, NOW), false);
});

test('deduplicateAlerts keeps latest incoming alert for matching IDs', () => {
  const oldAlert = makeAlert({ id: 'a1', title: 'Old Title' });
  const newAlert = makeAlert({ id: 'a1', title: 'Updated Title' });
  const other = makeAlert({ id: 'a2', title: 'Second Alert' });
  const merged = AlertEngineService.deduplicateAlerts([newAlert, other], [oldAlert]);
  assert.equal(merged.length, 2);
  assert.equal(merged.find((a) => a.id === 'a1')?.title, 'Updated Title');
});

test('filterAndSortAlerts separates official vs community and sorts by severity', () => {
  const alerts = [
    makeAlert({ id: 'comm-1', severity: 'critical', verificationStatus: 'unverified_community', isExpired: false }),
    makeAlert({ id: 'off-mod', severity: 'moderate', verificationStatus: 'official', isExpired: false }),
    makeAlert({ id: 'off-crit', severity: 'critical', verificationStatus: 'official', isExpired: false }),
  ];
  const officialOnly = AlertEngineService.filterAndSortAlerts(alerts, {
    sourceType: 'official',
    status: 'active',
    sortBy: 'severity',
  });
  assert.equal(officialOnly.length, 2);
  assert.equal(officialOnly[0].id, 'off-crit');
  assert.equal(officialOnly[1].id, 'off-mod');
});

test('getStats computes accurate active, expired, official, community, and critical counts', () => {
  const alerts = [
    makeAlert({ id: '1', severity: 'critical', verificationStatus: 'official', isExpired: false, isRead: false }),
    makeAlert({ id: '2', severity: 'high', verificationStatus: 'unverified_community', isExpired: false, isRead: true }),
    makeAlert({ id: '3', severity: 'critical', verificationStatus: 'official', isExpired: true, isRead: false }),
  ];
  const stats = AlertEngineService.getStats(alerts, ['1']);
  assert.equal(stats.total, 3);
  assert.equal(stats.activeCount, 2);
  assert.equal(stats.expiredCount, 1);
  assert.equal(stats.officialCount, 2);
  assert.equal(stats.communityCount, 1);
  assert.equal(stats.criticalCount, 1); // Only active critical alerts
  assert.equal(stats.unreadCount, 2);
  assert.equal(stats.savedCount, 1);
});

console.log('\n=== 2. HazardAssessmentService (NDMA / IMD Protocols) ===');

test('Earthquake assessment never fabricates predictions', () => {
  const res = HazardAssessmentService.assessHazard('earthquake', 'Visakhapatnam', 'Andhra Pradesh', makeWeather(), []);
  assert.equal(res.riskLevel, 'UNKNOWN');
  assert.equal(res.confidence, 'INSUFFICIENT_DATA');
  assert.equal(res.currentObservations.predictionPossible, false);
});

test('Missing or UNAVAILABLE weather returns UNKNOWN or HIGH if official warning exists', () => {
  const resNoAlert = HazardAssessmentService.assessHazard('cyclone', 'Visakhapatnam', 'Andhra Pradesh', null, []);
  assert.equal(resNoAlert.riskLevel, 'UNKNOWN');

  const activeOfficial = makeAlert({ hazard: 'cyclone', district: 'Visakhapatnam', severity: 'high' });
  const resWithAlert = HazardAssessmentService.assessHazard(
    'cyclone',
    'Visakhapatnam',
    'Andhra Pradesh',
    makeWeather({ dataState: 'UNAVAILABLE' }),
    [activeOfficial]
  );
  assert.equal(resWithAlert.riskLevel, 'HIGH');
  assert.equal(resWithAlert.officialWarnings.length, 1);
});

test('Official warnings exclude unverified community reports and expired alerts', () => {
  const communityReport = makeAlert({
    id: 'comm',
    hazard: 'flood',
    district: 'Visakhapatnam',
    severity: 'critical',
    verificationStatus: 'unverified_community',
  });
  const expiredOfficial = makeAlert({
    id: 'exp',
    hazard: 'flood',
    district: 'Visakhapatnam',
    severity: 'critical',
    verificationStatus: 'official',
    expiresAt: new Date(Date.now() - 60_000).toISOString(),
  });
  const res = HazardAssessmentService.assessHazard(
    'flood',
    'Visakhapatnam',
    'Andhra Pradesh',
    makeWeather({ precipitationMm: 0 }),
    [communityReport, expiredOfficial]
  );
  assert.equal(res.officialWarnings.length, 0);
  assert.equal(res.riskLevel, 'LOW');
});

test('Cyclone, Heatwave, and Flood thresholds align with NDMA/IMD levels', () => {
  const cycloneCrit = HazardAssessmentService.assessHazard(
    'cyclone',
    'Visakhapatnam',
    'Andhra Pradesh',
    makeWeather({ windSpeedKmph: 95, windGustsKmph: 118 }),
    []
  );
  assert.equal(cycloneCrit.riskLevel, 'CRITICAL');

  const heatHigh = HazardAssessmentService.assessHazard(
    'heatwave',
    'Vijayawada',
    'Andhra Pradesh',
    makeWeather({ temperatureC: 43, apparentTemperatureC: 45, forecastToday: { minTempC: 30, maxTempC: 43, precipitationSumMm: 0 } }),
    []
  );
  assert.equal(heatHigh.riskLevel, 'HIGH');

  const floodCrit = HazardAssessmentService.assessHazard(
    'flood',
    'Patna',
    'Bihar',
    makeWeather({ precipitationMm: 55 }),
    []
  );
  assert.equal(floodCrit.riskLevel, 'CRITICAL');
});

test('Official critical warning elevates Heatwave risk even if current temp is moderate', () => {
  const officialHeatRed = makeAlert({
    id: 'heat-red',
    hazard: 'heatwave',
    district: 'Nagpur',
    severity: 'critical',
    verificationStatus: 'official',
    timestamp: new Date().toISOString(),
  });
  const res = HazardAssessmentService.assessHazard(
    'heatwave',
    'Nagpur',
    'Maharashtra',
    makeWeather({ temperatureC: 34, apparentTemperatureC: 35, forecastToday: { minTempC: 25, maxTempC: 36, precipitationSumMm: 0 } }),
    [officialHeatRed]
  );
  assert.equal(res.riskLevel, 'CRITICAL');
  assert.equal(res.officialWarnings.length, 1);
});

test('Lightning, Landslide, Wildfire, and Drought assessments follow NDMA/IMD logic', () => {
  const lightning = HazardAssessmentService.assessHazard(
    'lightning',
    'Chennai',
    'Tamil Nadu',
    makeWeather({ weatherCode: 96, conditionText: 'Thunderstorm with hail', windGustsKmph: 65 }),
    []
  );
  assert.equal(lightning.riskLevel, 'CRITICAL');

  const landslide = HazardAssessmentService.assessHazard(
    'landslide',
    'Munnar',
    'Kerala',
    makeWeather({ precipitationMm: 30, forecastToday: { minTempC: 18, maxTempC: 22, precipitationSumMm: 80 } }),
    []
  );
  assert.equal(landslide.riskLevel, 'HIGH');

  const wildfire = HazardAssessmentService.assessHazard(
    'wildfire',
    'Nainital',
    'Uttarakhand',
    makeWeather({ temperatureC: 39, humidityPercent: 20, windSpeedKmph: 30, precipitationMm: 0 }),
    []
  );
  assert.equal(wildfire.riskLevel, 'CRITICAL');

  const drought = HazardAssessmentService.assessHazard(
    'drought',
    'Anantapur',
    'Andhra Pradesh',
    makeWeather(),
    []
  );
  assert.equal(drought.riskLevel, 'UNKNOWN');
  assert.equal(drought.confidence, 'INSUFFICIENT_DATA');
});

console.log('\n=== 3. Geospatial Utilities (geoUtils) ===');

test('calculateHaversineDistance accurately computes Visakhapatnam to Kakinada (~125-145 km)', () => {
  const vizag = { latitude: 17.6868, longitude: 83.2185 };
  const kakinada = { latitude: 16.9891, longitude: 82.2475 };
  const dist = calculateHaversineDistance(vizag, kakinada);
  assert.ok(dist > 120 && dist < 145, `Expected 120-145 km, got ${dist}`);
});

test('calculateBearing and bearingToCardinal return accurate compass directions', () => {
  const south = { latitude: 13.0, longitude: 80.0 };
  const north = { latitude: 17.0, longitude: 80.0 };
  const bearing = calculateBearing(south, north);
  assert.equal(bearingToCardinal(bearing), 'N');
});

test('isValidCoordinate and isWithinIndiaBoundingBox validate geographic bounds', () => {
  assert.equal(isValidCoordinate(17.6868, 83.2185), true);
  assert.equal(isValidCoordinate(95, 83), false);
  assert.equal(isWithinIndiaBoundingBox({ latitude: 17.6868, longitude: 83.2185 }), true);
  assert.equal(isWithinIndiaBoundingBox({ latitude: 51.5074, longitude: -0.1278 }), false);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
