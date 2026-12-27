export type Language = 'en' | 'te' | 'ta' | 'hi';

export type HazardCategory =
  | 'flood'
  | 'flash_flood'
  | 'cyclone'
  | 'heavy_rainfall'
  | 'heatwave'
  | 'drought'
  | 'landslide'
  | 'wildfire'
  | 'earthquake'
  | 'tsunami'
  | 'lightning'
  | 'climate_risk'
  | 'industrial';

export type AlertSeverity = 'critical' | 'high' | 'moderate' | 'low';

export type ClimateCategory = 'immediate_weather' | 'short_term_risk' | 'long_term_climate';

export interface DisasterAlert {
  id: string;
  title: string;
  hazard: HazardCategory;
  severity: AlertSeverity;
  climateCategory: ClimateCategory;
  locationName: string;
  district: string;
  state: string;
  timestamp: string;
  expiresAt?: string;
  isExpired?: boolean;
  isRead?: boolean;
  headline: string;
  description: string;
  dos: string[];
  donts: string[];
  evacuationRoutes?: string;
  issuedBy: string;
  isSaved?: boolean;
  affectedRadiusKm: number;
  verificationStatus: 'official' | 'unverified_community';
  distanceKm?: number;
  weatherMetrics?: {
    temperatureC?: number;
    rainfallMm?: number;
    humidityPercent?: number;
    windSpeedKmph?: number;
  };
}

export interface OfflineEmergencyGuide {
  id: string;
  hazard: HazardCategory;
  title: string;
  subtitle: string;
  severityProfile: string;
  before: string[];
  during: string[];
  after: string[];
  essentialKitTips: string[];
  ndmaGuidelinesRef: string;
}

export interface CommunityReportInput {
  hazard: HazardCategory;
  affectedLocation: string;
  district: string;
  state: string;
  description: string;
  severity: AlertSeverity;
  dateTime: string;
  supportingInfo?: string;
}

// -------------------------------------------------------------
// Real Location Types
// -------------------------------------------------------------
export type LocationMode = 'gps' | 'cached' | 'manual';

export type LocationFixType = 'LIVE' | 'CACHED' | 'APPROXIMATE' | 'MANUALLY_SELECTED';

export type LocationPermissionState = 'prompt' | 'granted' | 'denied' | 'unavailable' | 'unknown';

export interface LocationData {
  mode: LocationMode;
  fixType: LocationFixType;
  locality?: string;
  district: string;
  state: string;
  postcode?: string;
  country?: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  accuracyMeters?: number | null;
  altitudeMeters?: number | null;
  speedMps?: number | null;
  headingDeg?: number | null;
  provider?: string;
  nearestDistrictKm?: number | null;
  lastUpdated: string;
  vulnerabilityRating: 'High' | 'Moderate' | 'Low';
  zoneClassification: string;
  weatherSummary?: {
    temperatureC: number;
    condition: string;
    rainfallMm: number;
    humidityPercent: number;
    windSpeedKmph: number;
  };
  weather?: WeatherData;
}

// -------------------------------------------------------------
// Real Weather Types & Offline Caching
// -------------------------------------------------------------
export type WeatherDataState = 'OBSERVED' | 'CACHED' | 'UNAVAILABLE' | 'ERROR';

export interface HourlyForecastPoint {
  time: string;
  temperatureC: number;
  apparentTemperatureC?: number;
  precipitationMm: number;
  precipitationProbability?: number;
  windSpeedKmph: number;
  windGustsKmph?: number;
  humidityPercent?: number;
  weatherCode: number;
  conditionText: string;
  uvIndex?: number;
}

export interface DailyForecastPoint {
  date: string;
  weatherCode: number;
  conditionText: string;
  minTempC: number;
  maxTempC: number;
  precipitationSumMm: number;
  rainProbabilityMax?: number;
  windSpeedMaxKmph?: number;
  windGustsMaxKmph?: number;
  uvIndexMax?: number;
  sunrise?: string;
  sunset?: string;
}

export interface AirQualitySnapshot {
  usAqi?: number;
  europeanAqi?: number;
  pm2_5?: number;
  pm10?: number;
  category: 'Good' | 'Moderate' | 'Sensitive' | 'Unhealthy' | 'Very Unhealthy' | 'Hazardous';
}

export interface WeatherData {
  temperatureC: number | null;
  apparentTemperatureC?: number | null;
  dewPointC?: number | null;
  humidityPercent: number | null;
  surfacePressureHpa?: number | null;
  cloudCoverPercent?: number | null;
  windSpeedKmph: number | null;
  windGustsKmph?: number | null;
  windDirectionDeg?: number | null;
  windDirectionCardinal?: string;
  precipitationMm: number | null;
  uvIndex?: number | null;
  visibilityKm?: number | null;
  isDay?: boolean;
  conditionText: string;
  weatherCode: number | null;
  observedAt: string | null;
  timezone?: string;
  elevationMeters?: number | null;
  source: string;
  dataState: WeatherDataState;
  cachedAt?: string | null;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  forecastToday?: {
    minTempC: number;
    maxTempC: number;
    precipitationSumMm: number;
    rainProbabilityMax?: number;
    windSpeedMaxKmph?: number;
    windGustsMaxKmph?: number;
    uvIndexMax?: number;
    sunrise?: string;
    sunset?: string;
  };
  hourlyForecast?: HourlyForecastPoint[];
  dailyForecast?: DailyForecastPoint[];
  airQuality?: AirQualitySnapshot;
  errorMessage?: string;
}

// -------------------------------------------------------------
// Disaster Hazard Assessment Model
// -------------------------------------------------------------
export type HazardRiskLevel = 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW' | 'UNKNOWN';

export type HazardConfidence = 'HIGH' | 'MODERATE' | 'LOW' | 'INSUFFICIENT_DATA';

export interface HazardAssessmentResult {
  hazardType: HazardCategory;
  geographicArea: string;
  currentObservations: Record<string, string | number | boolean>;
  forecastInputs: Record<string, string | number | boolean>;
  officialWarnings: string[];
  riskLevel: HazardRiskLevel;
  statusText: string;
  explanation: string;
  source: string;
  dataFreshness: string;
  confidence: HazardConfidence;
  limitationsNote?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  category?: string;
  actionSteps?: string[];
  criticalNotice?: string;
  followUps?: { label: string; query: string }[];
  helplineShortcuts?: string[];
  confidence?: 'high' | 'moderate' | 'fallback';
  quickActions?: { label: string; query: string }[];
  recordId?: string;
  userQuery?: string;
  feedback?: 'helpful' | 'not_helpful';
  storageSource?: 'android_sqlite' | 'indexeddb' | 'bundled_json';
  languageUsed?: Language;
}

export interface PeerDevice {
  id: string;
  name: string;
  role: 'Resident' | 'First Responder' | 'Relief Volunteer' | 'Community Relay Node';
  distanceMeters: number;
  rssi: number;
  lastSeen: string;
  status: 'active' | 'relaying' | 'standby';
  batteryPercent: number;
  isDirectHop: boolean;
}

export interface PeerMessage {
  id: string;
  conversationId: string;
  senderName: string;
  text: string;
  timestamp: string;
  isOutgoing: boolean;
  deliveryStatus: 'delivered' | 'relaying' | 'queued' | 'not_sent';
  hopCount: number;
}

export interface Conversation {
  id: string;
  title: string;
  type: 'direct' | 'group' | 'emergency-broadcast';
  lastMessage: string;
  lastTimestamp: string;
  unreadCount: number;
  isPeerConnected: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  severity: AlertSeverity;
  read: boolean;
  alertId?: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  organization: string;
  phone: string;
  tollFree?: boolean;
  service: string;
  description: string;
}

export interface ReliefCamp {
  id: string;
  name: string;
  district: string;
  distanceKm: number;
  capacity: number;
  currentOccupancy: number;
  facilities: string[];
  contactNumber: string;
  address: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  elevationMeters?: number;
  type?: 'cyclone_shelter' | 'flood_center' | 'school_relief' | 'hospital_base';
}

export type HazardZoneType = 'flood' | 'cyclone' | 'landslide' | 'waterlogging' | 'surge';

export interface DisasterHazardZone {
  id: string;
  districtId: string;
  name: string;
  hazardType: HazardZoneType;
  severity: 'critical' | 'high' | 'moderate';
  description: string;
  evacuationStatus: 'mandatory' | 'advisory' | 'monitoring';
  centerCoords: { latitude: number; longitude: number };
  radiusKm: number;
  polygonOffsets: Array<{ dLat: number; dLon: number }>;
  recommendedShelterId?: string;
  advisoryNote: string;
}


export interface SurvivalKitItem {
  id: string;
  category: 'water' | 'food' | 'first-aid' | 'tools' | 'documents';
  item: string;
  quantity: string;
  checked: boolean;
}

export interface UserEmergencyProfile {
  fullName: string;
  bloodGroup: string;
  primaryEmergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  secondaryEmergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  allergies: string;
  chronicConditions: string;
  organDonor: boolean;
  notificationsEnabled: boolean;
  criticalAlertSound: boolean;
  locationSharingOffline: boolean;
}
