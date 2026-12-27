/**
 * THE ALERTER — useWeather Hook
 *
 * Encapsulates live and cached weather observation retrieval for any
 * coordinates. Never fabricates data; reacts to network changes.
 */

import { useState, useEffect, useCallback } from 'react';
import { WeatherData } from '../types/disaster';
import { WeatherService } from '../services/weatherService';
import { useOfflineStatus } from './useOfflineStatus';

export interface UseWeatherOptions {
  latitude: number;
  longitude: number;
  autoRefresh?: boolean;
  refreshIntervalMs?: number;
}

export interface UseWeatherResult {
  weather: WeatherData | null;
  isLoading: boolean;
  isFresh: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  isOffline: boolean;
}

export function useWeather({
  latitude,
  longitude,
  autoRefresh = false,
  refreshIntervalMs = 60000,
}: UseWeatherOptions): UseWeatherResult {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isFresh, setIsFresh] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const { isOnline } = useOfflineStatus();

  const fetchWeather = useCallback(
    async (force: boolean = false) => {
      setIsLoading(true);
      try {
        const result = await WeatherService.getWeatherForCoordinates(
          latitude,
          longitude,
          force
        );
        setWeather(result.data);
        setIsFresh(result.isFresh);
        setError(result.error || null);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to fetch weather';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [latitude, longitude]
  );

  useEffect(() => {
    fetchWeather(false);
  }, [fetchWeather]);

  // Handle auto-refresh when online
  useEffect(() => {
    if (!autoRefresh || !isOnline) return;

    const intervalId = setInterval(() => {
      fetchWeather(true);
    }, refreshIntervalMs);

    return () => clearInterval(intervalId);
  }, [autoRefresh, isOnline, refreshIntervalMs, fetchWeather]);

  const refresh = useCallback(async () => {
    await fetchWeather(true);
  }, [fetchWeather]);

  return {
    weather,
    isLoading,
    isFresh,
    error,
    refresh,
    isOffline: !isOnline || weather?.dataState === 'CACHED',
  };
}
