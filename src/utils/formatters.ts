/**
 * THE ALERTER — String, Date, Phone, and Metric Formatters
 * 
 * Provides consistent formatting across all screens for Indian meteorology,
 * emergency timestamps, phone numbers, and distances.
 */

import { AlertSeverity, HazardCategory } from '../types/disaster';

/**
 * Format an ISO timestamp to Indian Standard Time display
 * e.g., "29 Oct 2026, 04:30 PM"
 */
export function formatIndianDateTime(isoString: string | null | undefined): string {
  if (!isoString) return 'Time not recorded';
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return isoString;
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return isoString;
  }
}

/**
 * Format an ISO timestamp to relative time
 * e.g., "Just now", "5m ago", "2h ago", "Yesterday"
 */
export function formatRelativeTime(isoString: string | null | undefined): string {
  if (!isoString) return 'Unknown';
  try {
    const now = Date.now();
    const then = new Date(isoString).getTime();
    if (isNaN(then)) return 'Unknown';

    const diffMs = now - then;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMs < 0) {
      // Future timestamp (e.g. expiration)
      const absDiffMin = Math.floor(Math.abs(diffSec) / 60);
      const absDiffHours = Math.floor(absDiffMin / 60);
      if (absDiffMin < 60) return `in ${absDiffMin}m`;
      if (absDiffHours < 24) return `in ${absDiffHours}h`;
      return `in ${Math.floor(absDiffHours / 24)}d`;
    }

    if (diffSec < 45) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;

    return formatIndianDateTime(isoString);
  } catch {
    return 'Unknown';
  }
}

/**
 * Format Indian phone numbers cleanly (+91 98490 12345)
 */
export function formatIndianPhoneNumber(phone: string): string {
  if (!phone) return '';
  const cleaned = phone.replace(/[^0-9+]/g, '');
  if (cleaned.startsWith('+91') && cleaned.length === 13) {
    return `+91 ${cleaned.slice(3, 8)} ${cleaned.slice(8)}`;
  }
  if (cleaned.length === 10) {
    return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return phone;
}

/**
 * Format distance in meters or kilometers
 */
export function formatDistance(distanceKm: number | null | undefined): string {
  if (distanceKm === null || distanceKm === undefined || isNaN(distanceKm)) {
    return 'Distance unavailable';
  }
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} m away`;
  }
  return `${distanceKm.toFixed(1)} km away`;
}

/**
 * Format temperature with degree Celsius symbol
 */
export function formatTemperature(tempC: number | null | undefined): string {
  if (tempC === null || tempC === undefined || isNaN(tempC)) {
    return '--°C';
  }
  return `${Math.round(tempC)}°C`;
}

/**
 * Format rainfall in millimeters
 */
export function formatRainfall(rainfallMm: number | null | undefined): string {
  if (rainfallMm === null || rainfallMm === undefined || isNaN(rainfallMm)) {
    return '-- mm';
  }
  return `${rainfallMm.toFixed(1)} mm`;
}

/**
 * Format wind speed in kilometers per hour
 */
export function formatWindSpeed(speedKmph: number | null | undefined): string {
  if (speedKmph === null || speedKmph === undefined || isNaN(speedKmph)) {
    return '-- km/h';
  }
  return `${Math.round(speedKmph)} km/h`;
}

/**
 * Get human readable hazard label
 */
export function getHazardDisplayName(hazard: HazardCategory): string {
  const map: Record<HazardCategory, string> = {
    flood: 'Flood Warning',
    flash_flood: 'Flash Flood Emergency',
    cyclone: 'Tropical Cyclone',
    heavy_rainfall: 'Heavy Rainfall Alert',
    heatwave: 'Severe Heatwave',
    drought: 'Agricultural Drought',
    landslide: 'Landslide Warning',
    wildfire: 'Wildfire Risk',
    earthquake: 'Earthquake Notification',
    tsunami: 'Tsunami Warning',
    lightning: 'Thunderstorm & Lightning',
    climate_risk: 'Climate Vulnerability',
    industrial: 'Hazardous Material / Industrial',
  };
  return map[hazard] || 'Disaster Warning';
}

/**
 * Severity UI styling tokens matching Indian theme
 */
export function getSeverityStyle(severity: AlertSeverity): {
  bg: string;
  text: string;
  border: string;
  badge: string;
  label: string;
} {
  switch (severity) {
    case 'critical':
      return {
        bg: 'bg-red-50',
        text: 'text-red-700',
        border: 'border-red-200',
        badge: 'bg-red-600 text-white',
        label: 'CRITICAL WARNING',
      };
    case 'high':
      return {
        bg: 'bg-amber-50',
        text: 'text-amber-800',
        border: 'border-amber-200',
        badge: 'bg-amber-600 text-white',
        label: 'HIGH ALERT',
      };
    case 'moderate':
      return {
        bg: 'bg-sky-50',
        text: 'text-sky-800',
        border: 'border-sky-200',
        badge: 'bg-sky-600 text-white',
        label: 'MODERATE WATCH',
      };
    case 'low':
    default:
      return {
        bg: 'bg-emerald-50',
        text: 'text-emerald-800',
        border: 'border-emerald-200',
        badge: 'bg-emerald-600 text-white',
        label: 'ADVISORY',
      };
  }
}
