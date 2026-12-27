import {
  AirQualitySnapshot,
  DailyForecastPoint,
  HourlyForecastPoint,
  WeatherData,
} from '../types/disaster';
import { StorageService } from './storage';
import { connectivityService } from './connectivityService';

export interface WeatherFetchResult {
  data: WeatherData;
  isFresh: boolean;
  error?: string;
}

const FRESH_CACHE_MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes for identical coordinates

export class WeatherService {
  private static readonly ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
  private static readonly AIR_QUALITY_ENDPOINT = 'https://air-quality-api.open-meteo.com/v1/air-quality';
  private static readonly SOURCE_NAME = 'Open-Meteo High-Res Best-Match (ECMWF / GFS / WMO)';

  /**
   * Fetch hyper-local live weather observations, 24h hourly forecast, 7-day forecast,
   * and optional AQI for exact GPS coordinates with automatic offline fallback.
   * Never fabricates numbers. Never generates random values.
   */
  public static async getWeatherForCoordinates(
    latitude: number,
    longitude: number,
    forceRefresh: boolean = false
  ): Promise<WeatherFetchResult> {
    const cached = StorageService.getCachedWeather(latitude, longitude);

    // If device is offline (or simulated offline drill is active), return cached response immediately
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const isSimulatedOffline = StorageService.isSimulatedOffline();

    if (!isOnline || isSimulatedOffline) {
      if (cached) {
        return {
          data: {
            ...cached,
            dataState: 'CACHED',
          },
          isFresh: false,
        };
      }
      return {
        data: WeatherService.createUnavailableWeather(
          latitude,
          longitude,
          'Offline — no cached weather for these coordinates'
        ),
        isFresh: false,
        error: 'Device is offline and no cached weather data exists for this location.',
      };
    }

    // If not forced and we have a very recent (<5m) rich cache within ~1 km, return it right away
    if (
      !forceRefresh &&
      cached &&
      cached.cachedAt &&
      cached.hourlyForecast &&
      cached.hourlyForecast.length > 0 &&
      Date.now() - new Date(cached.cachedAt).getTime() < FRESH_CACHE_MAX_AGE_MS &&
      Math.abs(cached.coordinates.latitude - latitude) < 0.01 &&
      Math.abs(cached.coordinates.longitude - longitude) < 0.01
    ) {
      return {
        data: { ...cached, dataState: 'OBSERVED' },
        isFresh: true,
      };
    }

    try {
      const url = new URL(WeatherService.ENDPOINT);
      url.searchParams.set('latitude', latitude.toFixed(5));
      url.searchParams.set('longitude', longitude.toFixed(5));
      url.searchParams.set('models', 'best_match');
      url.searchParams.set(
        'current',
        [
          'temperature_2m',
          'relative_humidity_2m',
          'apparent_temperature',
          'dew_point_2m',
          'is_day',
          'precipitation',
          'weather_code',
          'cloud_cover',
          'surface_pressure',
          'wind_speed_10m',
          'wind_direction_10m',
          'wind_gusts_10m',
        ].join(',')
      );
      url.searchParams.set(
        'hourly',
        [
          'temperature_2m',
          'apparent_temperature',
          'relative_humidity_2m',
          'precipitation_probability',
          'precipitation',
          'weather_code',
          'wind_speed_10m',
          'wind_gusts_10m',
          'uv_index',
          'visibility',
        ].join(',')
      );
      url.searchParams.set(
        'daily',
        [
          'weather_code',
          'temperature_2m_max',
          'temperature_2m_min',
          'precipitation_sum',
          'precipitation_probability_max',
          'wind_speed_10m_max',
          'wind_gusts_10m_max',
          'uv_index_max',
          'sunrise',
          'sunset',
        ].join(',')
      );
      url.searchParams.set('forecast_days', '7');
      url.searchParams.set('timezone', 'auto');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 9000);

      // Fire weather + optional AQI in parallel
      const [weatherResponse, airQuality] = await Promise.all([
        fetch(url.toString(), {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        }),
        WeatherService.fetchAirQuality(latitude, longitude),
      ]);

      clearTimeout(timeoutId);

      if (!weatherResponse.ok) {
        throw new Error(`Weather feed HTTP ${weatherResponse.status}: ${weatherResponse.statusText}`);
      }

      const json = await weatherResponse.json();

      if (!json.current) {
        throw new Error('Weather feed payload did not contain current observations.');
      }

      const current = json.current;
      const hourly = json.hourly;
      const daily = json.daily;

      const conditionText = WeatherService.mapWmoCodeToCondition(current.weather_code);
      const windDirectionCardinal = WeatherService.degreesToCardinal(current.wind_direction_10m);

      // Build next-24h hourly forecast starting at the current location hour
      const hourlyForecast: HourlyForecastPoint[] = [];
      let currentUvIndex: number | null = null;
      let currentVisibilityKm: number | null = null;

      if (hourly && Array.isArray(hourly.time)) {
        const currentHourPrefix = typeof current.time === 'string' ? current.time.slice(0, 13) : '';
        let startIdx = hourly.time.findIndex((t: string) => t.startsWith(currentHourPrefix));
        if (startIdx < 0) startIdx = 0;

        if (typeof hourly.uv_index?.[startIdx] === 'number') {
          currentUvIndex = Math.round(hourly.uv_index[startIdx] * 10) / 10;
        }
        if (typeof hourly.visibility?.[startIdx] === 'number') {
          currentVisibilityKm = Math.round((hourly.visibility[startIdx] / 1000) * 10) / 10;
        }

        const endIdx = Math.min(startIdx + 24, hourly.time.length);
        for (let i = startIdx; i < endIdx; i++) {
          const code = hourly.weather_code?.[i] ?? 0;
          hourlyForecast.push({
            time: hourly.time[i],
            temperatureC: Math.round((hourly.temperature_2m?.[i] ?? 0) * 10) / 10,
            apparentTemperatureC:
              typeof hourly.apparent_temperature?.[i] === 'number'
                ? Math.round(hourly.apparent_temperature[i] * 10) / 10
                : undefined,
            precipitationMm: Math.round((hourly.precipitation?.[i] ?? 0) * 10) / 10,
            precipitationProbability:
              typeof hourly.precipitation_probability?.[i] === 'number'
                ? Math.round(hourly.precipitation_probability[i])
                : undefined,
            windSpeedKmph: Math.round((hourly.wind_speed_10m?.[i] ?? 0) * 10) / 10,
            windGustsKmph:
              typeof hourly.wind_gusts_10m?.[i] === 'number'
                ? Math.round(hourly.wind_gusts_10m[i] * 10) / 10
                : undefined,
            humidityPercent:
              typeof hourly.relative_humidity_2m?.[i] === 'number'
                ? Math.round(hourly.relative_humidity_2m[i])
                : undefined,
            weatherCode: code,
            conditionText: WeatherService.mapWmoCodeToCondition(code),
            uvIndex:
              typeof hourly.uv_index?.[i] === 'number'
                ? Math.round(hourly.uv_index[i] * 10) / 10
                : undefined,
          });
        }
      }

      // Build 7-day forecast
      const dailyForecast: DailyForecastPoint[] = [];
      if (daily && Array.isArray(daily.time)) {
        for (let i = 0; i < daily.time.length; i++) {
          const code = daily.weather_code?.[i] ?? 0;
          dailyForecast.push({
            date: daily.time[i],
            weatherCode: code,
            conditionText: WeatherService.mapWmoCodeToCondition(code),
            minTempC: Math.round((daily.temperature_2m_min?.[i] ?? 0) * 10) / 10,
            maxTempC: Math.round((daily.temperature_2m_max?.[i] ?? 0) * 10) / 10,
            precipitationSumMm: Math.round((daily.precipitation_sum?.[i] ?? 0) * 10) / 10,
            rainProbabilityMax:
              typeof daily.precipitation_probability_max?.[i] === 'number'
                ? Math.round(daily.precipitation_probability_max[i])
                : undefined,
            windSpeedMaxKmph:
              typeof daily.wind_speed_10m_max?.[i] === 'number'
                ? Math.round(daily.wind_speed_10m_max[i] * 10) / 10
                : undefined,
            windGustsMaxKmph:
              typeof daily.wind_gusts_10m_max?.[i] === 'number'
                ? Math.round(daily.wind_gusts_10m_max[i] * 10) / 10
                : undefined,
            uvIndexMax:
              typeof daily.uv_index_max?.[i] === 'number'
                ? Math.round(daily.uv_index_max[i] * 10) / 10
                : undefined,
            sunrise: daily.sunrise?.[i],
            sunset: daily.sunset?.[i],
          });
        }
      }

      const today = dailyForecast[0];

      const liveWeather: WeatherData = {
        temperatureC: Math.round(current.temperature_2m * 10) / 10,
        apparentTemperatureC:
          typeof current.apparent_temperature === 'number'
            ? Math.round(current.apparent_temperature * 10) / 10
            : null,
        dewPointC:
          typeof current.dew_point_2m === 'number'
            ? Math.round(current.dew_point_2m * 10) / 10
            : null,
        humidityPercent: Math.round(current.relative_humidity_2m),
        surfacePressureHpa:
          typeof current.surface_pressure === 'number'
            ? Math.round(current.surface_pressure)
            : null,
        cloudCoverPercent:
          typeof current.cloud_cover === 'number'
            ? Math.round(current.cloud_cover)
            : null,
        windSpeedKmph: Math.round(current.wind_speed_10m * 10) / 10,
        windGustsKmph:
          typeof current.wind_gusts_10m === 'number'
            ? Math.round(current.wind_gusts_10m * 10) / 10
            : null,
        windDirectionDeg: current.wind_direction_10m,
        windDirectionCardinal,
        precipitationMm: Math.round((current.precipitation ?? 0) * 10) / 10,
        uvIndex: currentUvIndex,
        visibilityKm: currentVisibilityKm,
        isDay: current.is_day === 1,
        conditionText,
        weatherCode: current.weather_code,
        observedAt: current.time,
        timezone: json.timezone || undefined,
        elevationMeters: typeof json.elevation === 'number' ? Math.round(json.elevation) : null,
        source: WeatherService.SOURCE_NAME,
        dataState: 'OBSERVED',
        cachedAt: new Date().toISOString(),
        coordinates: { latitude, longitude },
        forecastToday: today
          ? {
              minTempC: Math.round(today.minTempC),
              maxTempC: Math.round(today.maxTempC),
              precipitationSumMm: today.precipitationSumMm,
              rainProbabilityMax: today.rainProbabilityMax,
              windSpeedMaxKmph: today.windSpeedMaxKmph,
              windGustsMaxKmph: today.windGustsMaxKmph,
              uvIndexMax: today.uvIndexMax,
              sunrise: today.sunrise,
              sunset: today.sunset,
            }
          : undefined,
        hourlyForecast,
        dailyForecast,
        airQuality: airQuality || undefined,
      };

      StorageService.setCachedWeather(liveWeather);
      connectivityService.recordWeatherApiResult(true);

      return {
        data: liveWeather,
        isFresh: true,
      };
    } catch (err: any) {
      connectivityService.recordWeatherApiResult(false);
      const errorMsg = err?.message || 'Network request failed';

      if (cached) {
        return {
          data: {
            ...cached,
            dataState: 'CACHED',
            errorMessage: `Live fetch failed: ${errorMsg}. Displaying previously cached observations.`,
          },
          isFresh: false,
          error: errorMsg,
        };
      }

      return {
        data: WeatherService.createUnavailableWeather(latitude, longitude, errorMsg),
        isFresh: false,
        error: errorMsg,
      };
    }
  }

  /**
   * Optional non-blocking Air Quality fetch (PM2.5, PM10, US AQI) for exact coordinates.
   */
  private static async fetchAirQuality(
    latitude: number,
    longitude: number
  ): Promise<AirQualitySnapshot | null> {
    try {
      const aqUrl = new URL(WeatherService.AIR_QUALITY_ENDPOINT);
      aqUrl.searchParams.set('latitude', latitude.toFixed(4));
      aqUrl.searchParams.set('longitude', longitude.toFixed(4));
      aqUrl.searchParams.set('current', 'us_aqi,european_aqi,pm2_5,pm10');

      const res = await fetch(aqUrl.toString(), {
        signal: AbortSignal.timeout(3500),
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return null;
      const json = await res.json();
      const curr = json.current;
      if (!curr) return null;

      const usAqi = typeof curr.us_aqi === 'number' ? Math.round(curr.us_aqi) : undefined;
      let category: AirQualitySnapshot['category'] = 'Good';
      if (usAqi !== undefined) {
        if (usAqi <= 50) category = 'Good';
        else if (usAqi <= 100) category = 'Moderate';
        else if (usAqi <= 150) category = 'Sensitive';
        else if (usAqi <= 200) category = 'Unhealthy';
        else if (usAqi <= 300) category = 'Very Unhealthy';
        else category = 'Hazardous';
      }

      return {
        usAqi,
        europeanAqi: typeof curr.european_aqi === 'number' ? Math.round(curr.european_aqi) : undefined,
        pm2_5: typeof curr.pm2_5 === 'number' ? Math.round(curr.pm2_5 * 10) / 10 : undefined,
        pm10: typeof curr.pm10 === 'number' ? Math.round(curr.pm10 * 10) / 10 : undefined,
        category,
      };
    } catch {
      return null;
    }
  }

  /**
   * Helper to construct an explicit unavailable state.
   */
  public static createUnavailableWeather(
    latitude: number,
    longitude: number,
    reason: string
  ): WeatherData {
    return {
      temperatureC: null,
      humidityPercent: null,
      windSpeedKmph: null,
      windDirectionDeg: null,
      windDirectionCardinal: undefined,
      precipitationMm: null,
      conditionText: 'Data Unavailable',
      weatherCode: null,
      observedAt: null,
      source: WeatherService.SOURCE_NAME,
      dataState: 'UNAVAILABLE',
      cachedAt: null,
      coordinates: { latitude, longitude },
      errorMessage: reason,
    };
  }

  /**
   * Converts wind degrees (0-360) into compass cardinal directions.
   */
  public static degreesToCardinal(deg: number | null | undefined): string {
    if (deg === null || deg === undefined) return '';
    const directions = [
      'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
      'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
    ];
    const index = Math.round(deg / 22.5) % 16;
    return directions[index];
  }

  /**
   * Maps standard WMO Weather Codes to human-readable meteorological descriptions.
   */
  public static mapWmoCodeToCondition(code: number | null | undefined): string {
    if (code === null || code === undefined) return 'Unknown';
    switch (code) {
      case 0:
        return 'Clear Sky';
      case 1:
        return 'Mainly Clear';
      case 2:
        return 'Partly Cloudy';
      case 3:
        return 'Overcast';
      case 45:
      case 48:
        return 'Fog / Mist';
      case 51:
        return 'Light Drizzle';
      case 53:
        return 'Moderate Drizzle';
      case 55:
        return 'Dense Drizzle';
      case 56:
      case 57:
        return 'Freezing Drizzle';
      case 61:
        return 'Slight Rain';
      case 63:
        return 'Moderate Rain';
      case 65:
        return 'Heavy Rain';
      case 66:
      case 67:
        return 'Freezing Rain';
      case 71:
      case 73:
      case 75:
        return 'Snowfall';
      case 77:
        return 'Snow Grains';
      case 80:
        return 'Light Showers';
      case 81:
        return 'Moderate Showers';
      case 82:
        return 'Violent Rain Showers';
      case 85:
      case 86:
        return 'Snow Showers';
      case 95:
        return 'Thunderstorm';
      case 96:
      case 99:
        return 'Severe Thunderstorm with Hail';
      default:
        return 'Observed Atmosphere';
    }
  }

  /**
   * Formats weather cache age.
   */
  public static formatCacheAge(cachedAtIso: string | null | undefined): string {
    if (!cachedAtIso) return 'No cache';
    try {
      const diffMs = Date.now() - new Date(cachedAtIso).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return `${Math.floor(diffHours / 24)}d ago`;
    } catch {
      return 'Unknown age';
    }
  }
}
