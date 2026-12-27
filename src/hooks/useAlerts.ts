/**
 * THE ALERTER — useAlerts Hook
 *
 * Encapsulates alert engine operations: filtering, active vs expired partitioning,
 * community reporting, and read/save state persistence.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { DisasterAlert, CommunityReportInput } from '../types/disaster';
import {
  AlertEngineService,
  AlertFilterOptions,
  AlertEngineStats,
} from '../services/alertEngineService';
import { StorageService } from '../services/storage';
import { INITIAL_ALERTS } from '../data/disasterData';

export interface UseAlertsOptions {
  userCoords?: { latitude: number; longitude: number };
  initialFilter?: Partial<AlertFilterOptions>;
}

export interface UseAlertsResult {
  allAlerts: DisasterAlert[];
  filteredAlerts: DisasterAlert[];
  activeAlerts: DisasterAlert[];
  expiredAlerts: DisasterAlert[];
  officialAlerts: DisasterAlert[];
  communityAlerts: DisasterAlert[];
  stats: AlertEngineStats;
  filter: AlertFilterOptions;
  setFilter: (update: Partial<AlertFilterOptions> | ((prev: AlertFilterOptions) => AlertFilterOptions)) => void;
  resetFilter: () => void;
  toggleSave: (alertId: string) => void;
  markAsRead: (alertId: string) => void;
  submitCommunityReport: (report: CommunityReportInput) => DisasterAlert;
  refreshAlerts: () => void;
}

const DEFAULT_FILTER: AlertFilterOptions = {
  status: 'active',
  sourceType: 'all',
  severity: 'all',
  hazard: 'all',
  savedOnly: false,
  sortBy: 'severity',
  searchQuery: '',
};

export function useAlerts(options?: UseAlertsOptions): UseAlertsResult {
  const [filter, setFilterState] = useState<AlertFilterOptions>({
    ...DEFAULT_FILTER,
    userCoords: options?.userCoords,
    ...options?.initialFilter,
  });

  const [alertsVersion, setAlertsVersion] = useState<number>(0);

  const refreshAlerts = useCallback(() => {
    setAlertsVersion((v) => v + 1);
  }, []);

  const savedAlertIds = useMemo(() => {
    return StorageService.getSavedAlertIds();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertsVersion]);

  const readAlertIds = useMemo(() => {
    return new Set(StorageService.getReadAlertIds());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertsVersion]);

  const allAlerts = useMemo(() => {
    const communityReports = StorageService.getCommunityReports();
    const combined = AlertEngineService.deduplicateAlerts(communityReports, INITIAL_ALERTS);
    const savedSet = new Set(savedAlertIds);

    return combined.map((alert: DisasterAlert) =>
      AlertEngineService.enrichAlert(alert, {
        userCoords: options?.userCoords,
        readIds: readAlertIds,
        savedIds: savedSet,
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertsVersion, options?.userCoords, savedAlertIds, readAlertIds]);

  const filteredAlerts = useMemo(() => {
    return AlertEngineService.filterAndSortAlerts(allAlerts, {
      ...filter,
      userCoords: options?.userCoords || filter.userCoords,
      savedAlertIds,
    });
  }, [allAlerts, filter, options?.userCoords, savedAlertIds]);

  const stats = useMemo(() => {
    return AlertEngineService.getStats(allAlerts, savedAlertIds);
  }, [allAlerts, savedAlertIds]);

  const activeAlerts = useMemo(
    () => allAlerts.filter((a: DisasterAlert) => !a.isExpired),
    [allAlerts]
  );

  const expiredAlerts = useMemo(
    () => allAlerts.filter((a: DisasterAlert) => a.isExpired),
    [allAlerts]
  );

  const officialAlerts = useMemo(
    () => allAlerts.filter((a: DisasterAlert) => a.verificationStatus === 'official'),
    [allAlerts]
  );

  const communityAlerts = useMemo(
    () => allAlerts.filter((a: DisasterAlert) => a.verificationStatus === 'unverified_community'),
    [allAlerts]
  );

  const setFilter = useCallback(
    (update: Partial<AlertFilterOptions> | ((prev: AlertFilterOptions) => AlertFilterOptions)) => {
      setFilterState((prev) => {
        if (typeof update === 'function') {
          return update(prev);
        }
        return { ...prev, ...update };
      });
    },
    []
  );

  const resetFilter = useCallback(() => {
    setFilterState({
      ...DEFAULT_FILTER,
      userCoords: options?.userCoords,
    });
  }, [options?.userCoords]);

  const toggleSave = useCallback((alertId: string) => {
    StorageService.toggleSaveAlert(alertId);
    setAlertsVersion((v) => v + 1);
  }, []);

  const markAsRead = useCallback((alertId: string) => {
    StorageService.markAlertAsRead(alertId);
    setAlertsVersion((v) => v + 1);
  }, []);

  const submitCommunityReport = useCallback((reportInput: CommunityReportInput) => {
    const newAlert: DisasterAlert = {
      id: `comm-rpt-${Date.now()}`,
      title: `${reportInput.hazard.toUpperCase().replace('_', ' ')}: ${reportInput.affectedLocation}`,
      hazard: reportInput.hazard,
      severity: reportInput.severity,
      climateCategory: 'immediate_weather',
      locationName: reportInput.affectedLocation,
      district: reportInput.district,
      state: reportInput.state,
      timestamp: reportInput.dateTime || new Date().toISOString(),
      headline: `Citizen Verified Report: ${reportInput.description.slice(0, 80)}...`,
      description: reportInput.description,
      dos: ['Follow verified local authorities', 'Stay in designated safe shelters'],
      donts: ['Do not spread unverified rumors', 'Do not enter waterlogged passages'],
      issuedBy: 'Citizen Emergency Field Report (Unverified)',
      affectedRadiusKm: 5,
      verificationStatus: 'unverified_community',
      isRead: true,
    };

    StorageService.saveCommunityReport(newAlert);
    setAlertsVersion((v) => v + 1);
    return newAlert;
  }, []);

  // Update userCoords in filter if options.userCoords change
  useEffect(() => {
    if (options?.userCoords) {
      setFilterState((prev) => ({
        ...prev,
        userCoords: options.userCoords,
      }));
    }
  }, [options?.userCoords]);

  return {
    allAlerts,
    filteredAlerts,
    activeAlerts,
    expiredAlerts,
    officialAlerts,
    communityAlerts,
    stats,
    filter,
    setFilter,
    resetFilter,
    toggleSave,
    markAsRead,
    submitCommunityReport,
    refreshAlerts,
  };
}
