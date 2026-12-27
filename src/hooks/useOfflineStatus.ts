/**
 * THE ALERTER — useOfflineStatus Hook
 *
 * Provides reactive access to real-time network connectivity, API reachability,
 * and emergency drill simulation mode across components.
 */

import { useState, useEffect, useCallback } from 'react';
import { connectivityService, ConnectivitySnapshot } from '../services/connectivityService';

export interface UseOfflineStatusResult {
  snapshot: ConnectivitySnapshot;
  isOnline: boolean;
  isUsableConnection: boolean;
  apiReachability: ConnectivitySnapshot['apiReachability'];
  isSimulatedOffline: boolean;
  lastCheckedAt: string;
  toggleSimulatedOffline: (enabled?: boolean) => void;
  checkNow: () => Promise<boolean>;
}

export function useOfflineStatus(): UseOfflineStatusResult {
  const [snapshot, setSnapshot] = useState<ConnectivitySnapshot>(() =>
    connectivityService.getSnapshot()
  );

  useEffect(() => {
    const unsubscribe = connectivityService.subscribe((newSnapshot) => {
      setSnapshot(newSnapshot);
    });
    return unsubscribe;
  }, []);

  const toggleSimulatedOffline = useCallback((enabled?: boolean) => {
    const current = connectivityService.getSnapshot().isSimulatedOffline;
    const target = enabled !== undefined ? enabled : !current;
    connectivityService.setSimulatedOffline(target);
  }, []);

  const checkNow = useCallback(async () => {
    return await connectivityService.checkUsableConnection();
  }, []);

  return {
    snapshot,
    isOnline: snapshot.networkStatus === 'ONLINE' && !snapshot.isSimulatedOffline,
    isUsableConnection: snapshot.isUsableConnection,
    apiReachability: snapshot.apiReachability,
    isSimulatedOffline: snapshot.isSimulatedOffline,
    lastCheckedAt: snapshot.lastCheckedAt,
    toggleSimulatedOffline,
    checkNow,
  };
}
