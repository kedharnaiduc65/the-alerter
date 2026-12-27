/**
 * Local Disaster Alert Engine for THE ALERTER
 *
 * Implements offline evaluation, dynamic validity & expiration tracking,
 * distance calculation (Haversine), deduplication, read/unread state management,
 * and strict separation of official meteorological/NDMA warnings from citizen community reports.
 */

import {
  DisasterAlert,
  AlertSeverity,
  HazardCategory,
  LocationData,
} from '../types/disaster';
import { INDIAN_DISTRICTS } from '../data/disasterData';

/**
 * Standard operational validity durations (in milliseconds) based on NDMA/IMD protocols
 * when an explicit `expiresAt` timestamp is not provided.
 */
const HAZARD_VALIDITY_DURATIONS_MS: Record<HazardCategory, number> = {
  lightning: 6 * 3600 * 1000, // 6 hours
  flash_flood: 12 * 3600 * 1000, // 12 hours
  heavy_rainfall: 18 * 3600 * 1000, // 18 hours
  heatwave: 18 * 3600 * 1000, // 18 hours
  flood: 24 * 3600 * 1000, // 24 hours
  wildfire: 24 * 3600 * 1000, // 24 hours
  cyclone: 36 * 3600 * 1000, // 36 hours
  landslide: 36 * 3600 * 1000, // 36 hours
  earthquake: 72 * 3600 * 1000, // 72 hours (aftershock risk period)
  tsunami: 24 * 3600 * 1000, // 24 hours
  drought: 30 * 24 * 3600 * 1000, // 30 days
  climate_risk: 60 * 24 * 3600 * 1000, // 60 days
  industrial: 24 * 3600 * 1000, // 24 hours
};

const SEVERITY_WEIGHTS: Record<AlertSeverity, number> = {
  critical: 4,
  high: 3,
  moderate: 2,
  low: 1,
};

export interface AlertFilterOptions {
  userCoords?: { latitude: number; longitude: number };
  status?: 'active' | 'expired' | 'all';
  sourceType?: 'all' | 'official' | 'community';
  severity?: AlertSeverity | 'all';
  hazard?: HazardCategory | 'all';
  savedOnly?: boolean;
  savedAlertIds?: string[];
  searchQuery?: string;
  sortBy?: 'severity' | 'issueTime' | 'proximity';
}

export interface AlertEngineStats {
  total: number;
  activeCount: number;
  expiredCount: number;
  officialCount: number;
  communityCount: number;
  criticalCount: number;
  unreadCount: number;
  savedCount: number;
}

export class AlertEngineService {
  /**
   * Determine whether an alert is expired based on explicit expiresAt or issue time + hazard duration
   */
  static isAlertExpired(alert: DisasterAlert, now: number = Date.now()): boolean {
    if (alert.expiresAt) {
      const expTime = new Date(alert.expiresAt).getTime();
      if (!isNaN(expTime)) {
        return now >= expTime;
      }
    }

    const issueTime = new Date(alert.timestamp).getTime();
    if (isNaN(issueTime)) {
      return false;
    }

    const duration = HAZARD_VALIDITY_DURATIONS_MS[alert.hazard] || (24 * 3600 * 1000);
    return now >= (issueTime + duration);
  }

  /**
   * Calculate great-circle distance between two coordinates in kilometers (Haversine formula)
   */
  static calculateDistanceKm(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371; // Earth's mean radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  }

  /**
   * Lookup district centroid coordinates for distance estimation if alert has no direct coords
   */
  static getDistrictCoords(districtName: string): { latitude: number; longitude: number } | null {
    const match = INDIAN_DISTRICTS.find(
      (d) => d.name.toLowerCase() === districtName.toLowerCase()
    );
    return match ? match.coordinates : null;
  }

  /**
   * Enrich raw alert with computed properties: isExpired, isRead, isSaved, distanceKm
   */
  static enrichAlert(
    alert: DisasterAlert,
    options: {
      userCoords?: { latitude: number; longitude: number };
      readIds?: Set<string>;
      savedIds?: Set<string>;
      now?: number;
    } = {}
  ): DisasterAlert {
    const now = options.now || Date.now();
    const isExpired = this.isAlertExpired(alert, now);
    const isRead = options.readIds ? options.readIds.has(alert.id) : alert.isRead ?? false;
    const isSaved = options.savedIds ? options.savedIds.has(alert.id) : alert.isSaved ?? false;

    let distanceKm = alert.distanceKm;
    if (distanceKm === undefined && options.userCoords) {
      const targetCoords = this.getDistrictCoords(alert.district);
      if (targetCoords) {
        distanceKm = this.calculateDistanceKm(
          options.userCoords.latitude,
          options.userCoords.longitude,
          targetCoords.latitude,
          targetCoords.longitude
        );
      }
    }

    return {
      ...alert,
      isExpired,
      isRead,
      isSaved,
      distanceKm,
    };
  }

  /**
   * Deduplicate an array of alerts by unique ID, keeping the latest version
   */
  static deduplicateAlerts(incoming: DisasterAlert[], existing: DisasterAlert[] = []): DisasterAlert[] {
    const map = new Map<string, DisasterAlert>();

    // Put existing first
    for (const alert of existing) {
      if (alert && alert.id) {
        map.set(alert.id, alert);
      }
    }

    // Overwrite or append with incoming
    for (const alert of incoming) {
      if (alert && alert.id) {
        map.set(alert.id, alert);
      }
    }

    return Array.from(map.values());
  }

  /**
   * Filter, sort, and process alerts based on filter criteria
   */
  static filterAndSortAlerts(
    alerts: DisasterAlert[],
    options: AlertFilterOptions = {}
  ): DisasterAlert[] {
    const {
      userCoords,
      status = 'all',
      sourceType = 'all',
      severity = 'all',
      hazard = 'all',
      savedOnly = false,
      savedAlertIds = [],
      searchQuery = '',
      sortBy = 'severity',
    } = options;

    const savedSet = new Set(savedAlertIds);
    const query = searchQuery.trim().toLowerCase();

    // 1. Filter
    const filtered = alerts.filter((alert) => {
      // Expiration check
      const expired = alert.isExpired ?? this.isAlertExpired(alert);
      if (status === 'active' && expired) return false;
      if (status === 'expired' && !expired) return false;

      // Source type (Official vs Community)
      const isCommunity = alert.verificationStatus === 'unverified_community';
      if (sourceType === 'official' && isCommunity) return false;
      if (sourceType === 'community' && !isCommunity) return false;

      // Severity
      if (severity !== 'all' && alert.severity !== severity) return false;

      // Hazard Category
      if (hazard !== 'all' && alert.hazard !== hazard) return false;

      // Saved Offline check
      if (savedOnly && !savedSet.has(alert.id)) return false;

      // Search Query
      if (query) {
        const titleMatch = alert.title?.toLowerCase().includes(query);
        const headlineMatch = alert.headline?.toLowerCase().includes(query);
        const districtMatch = alert.district?.toLowerCase().includes(query);
        const hazardMatch = alert.hazard?.toLowerCase().includes(query);
        const locationMatch = alert.locationName?.toLowerCase().includes(query);
        const descMatch = alert.description?.toLowerCase().includes(query);

        if (!titleMatch && !headlineMatch && !districtMatch && !hazardMatch && !locationMatch && !descMatch) {
          return false;
        }
      }

      return true;
    });

    // 2. Sort
    return filtered.sort((a, b) => {
      if (sortBy === 'severity') {
        const weightA = SEVERITY_WEIGHTS[a.severity] || 0;
        const weightB = SEVERITY_WEIGHTS[b.severity] || 0;
        if (weightA !== weightB) {
          return weightB - weightA; // Critical first
        }
        // Secondary sort by issue time (newest first)
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      }

      if (sortBy === 'proximity') {
        const distA = a.distanceKm ?? 99999;
        const distB = b.distanceKm ?? 99999;
        return distA - distB; // Closest first
      }

      // Default: issueTime
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    });
  }

  /**
   * Compute comprehensive dashboard stats
   */
  static getStats(alerts: DisasterAlert[], savedAlertIds: string[] = []): AlertEngineStats {
    let activeCount = 0;
    let expiredCount = 0;
    let officialCount = 0;
    let communityCount = 0;
    let criticalCount = 0;
    let unreadCount = 0;

    const savedSet = new Set(savedAlertIds);

    for (const alert of alerts) {
      const isExp = alert.isExpired ?? this.isAlertExpired(alert);
      if (isExp) {
        expiredCount++;
      } else {
        activeCount++;
      }

      if (alert.verificationStatus === 'unverified_community') {
        communityCount++;
      } else {
        officialCount++;
      }

      if (!isExp && alert.severity === 'critical') {
        criticalCount++;
      }

      if (!alert.isRead) {
        unreadCount++;
      }
    }

    return {
      total: alerts.length,
      activeCount,
      expiredCount,
      officialCount,
      communityCount,
      criticalCount,
      unreadCount,
      savedCount: savedSet.size,
    };
  }
}
