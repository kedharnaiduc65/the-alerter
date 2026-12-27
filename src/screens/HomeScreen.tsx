import React, { useState } from 'react';
import {
  Menu,
  Bell,
  Search,
  Mic,
  MapPin,
  Plus,
  RefreshCw,
  Compass,
  AlertTriangle,
  ArrowRight,
  Clock,
  CloudSun,
  CloudRain,
  Sun,
  Droplets,
  Wind,
  ShieldAlert,
  ChevronRight,
  BookOpen,
  Bot,
  CloudLightning,
  Radio,
  CheckCircle2,
  Navigation,
  Database,
  Wifi,
  WifiOff,
  Info,
} from 'lucide-react';
import {
  Language,
  LocationData,
  DisasterAlert,
  WeatherData,
} from '../types/disaster';
import { translations } from '../i18n/translations';
import { WeatherHeaderIllustrations, LandscapeWaves } from '../components/WeatherHeaderIllustrations';
import { LocationService, LocationAcquisitionProgress } from '../services/locationService';
import { WeatherService } from '../services/weatherService';
import { AlertEngineService } from '../services/alertEngineService';
import { HazardAssessmentCard } from '../components/HazardAssessmentCard';

interface HomeScreenProps {
  currentLang: Language;
  location: LocationData;
  weather: WeatherData | null;
  isWeatherLoading: boolean;
  isLocationLoading: boolean;
  isOnline: boolean;
  isSimulatedOffline: boolean;
  alerts: DisasterAlert[];
  savedAlertIds: string[];
  unreadNotificationCount: number;
  locationError?: string | null;
  locationErrorCanOpenSettings?: boolean;
  locationProgress?: LocationAcquisitionProgress | null;
  onAcquireGps?: () => void;
  onRefreshAll: () => void;
  onOpenDrawer: () => void;
  onOpenNotifications: () => void;
  onOpenAddReport: () => void;
  onNavigateToLocation: () => void;
  onNavigateToTab: (tab: 'home' | 'communication' | 'profile') => void;
  onNavigateToClimateAlerts: () => void;
  onNavigateToEmergencyInfo: () => void;
  onNavigateToAssistant: () => void;
  onSelectAlert: (alert: DisasterAlert) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  currentLang,
  location,
  weather,
  isWeatherLoading,
  isLocationLoading,
  isOnline,
  isSimulatedOffline,
  alerts,
  savedAlertIds,
  unreadNotificationCount,
  locationError,
  locationErrorCanOpenSettings,
  locationProgress,
  onAcquireGps,
  onRefreshAll,
  onOpenDrawer,
  onOpenNotifications,
  onOpenAddReport,
  onNavigateToLocation,
  onNavigateToTab,
  onNavigateToClimateAlerts,
  onNavigateToEmergencyInfo,
  onNavigateToAssistant,
  onSelectAlert,
}) => {
  const t = translations[currentLang];
  const [searchQuery, setSearchQuery] = useState('');
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [simulateEmptyAlerts, setSimulateEmptyAlerts] = useState(false);
  const [alertFeedFilter, setAlertFeedFilter] = useState<'active' | 'all' | 'community'>('active');
  const [forecastView, setForecastView] = useState<'hourly' | 'daily'>('hourly');

  const effectivelyOnline = isOnline && !isSimulatedOffline;

  // Compute live local engine statistics
  const alertStats = AlertEngineService.getStats(alerts, savedAlertIds);

  // Filter alerts by status, community flag, and search query
  const displayedAlerts = simulateEmptyAlerts
    ? []
    : alerts.filter((a) => {
        // Expiry check
        const isExp = a.isExpired ?? AlertEngineService.isAlertExpired(a);
        if (alertFeedFilter === 'active' && isExp) return false;
        if (alertFeedFilter === 'community' && a.verificationStatus !== 'unverified_community') return false;

        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.headline.toLowerCase().includes(q) ||
          a.district.toLowerCase().includes(q) ||
          a.hazard.toLowerCase().includes(q)
        );
      });

  const handleVoiceSearch = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice recognition is not supported in this browser. Please type your search query.');
      return;
    }
    try {
      const recognition = new SpeechRecognition();
      const langCodes: Record<Language, string> = {
        en: 'en-IN',
        te: 'te-IN',
        ta: 'ta-IN',
        hi: 'hi-IN',
      };
      recognition.lang = langCodes[currentLang] || 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setIsVoiceActive(true);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0]?.[0]?.transcript;
        if (transcript) {
          setSearchQuery(transcript);
        }
        setIsVoiceActive(false);
      };

      recognition.onerror = () => {
        setIsVoiceActive(false);
      };

      recognition.onend = () => {
        setIsVoiceActive(false);
      };

      recognition.start();
    } catch {
      setIsVoiceActive(false);
    }
  };

  const locationAge = location?.lastUpdated
    ? LocationService.formatFixAge(location.lastUpdated)
    : 'Cached';
  const weatherAge = weather?.cachedAt ? WeatherService.formatCacheAge(weather.cachedAt) : null;

  const fixType = location?.fixType || 'CACHED';
  const getLocationBadgeStyle = () => {
    switch (fixType) {
      case 'LIVE':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'APPROXIMATE':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'CACHED':
        return 'bg-sky-100 text-sky-800 border-sky-300';
      case 'MANUALLY_SELECTED':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  const isRefreshing = isWeatherLoading || isLocationLoading;

  return (
    <div className="relative min-h-full flex flex-col justify-between">
      <div className="space-y-4">
        {/* ========================================================= */}
        {/* SECTION 1: HEADER WITH HAMBURGER, BELL, SUN & CLOUDS      */}
        {/* ========================================================= */}
        <section className="relative pt-2 pb-1 px-1">
          {/* Decorative Vector Sun & Fluffy Clouds (Self-contained vector elements) */}
          <WeatherHeaderIllustrations />

          {/* Top Bar Safe Action Icons */}
          <div className="relative z-10 flex items-center justify-between mb-2">
            {/* Hamburger Menu Button */}
            <button
              onClick={onOpenDrawer}
              className="w-11 h-11 bg-white/90 hover:bg-white text-slate-800 rounded-2xl shadow-xs border border-sky-200/80 flex items-center justify-center transition-transform active:scale-95"
              aria-label="Open menu drawer"
            >
              <Menu className="w-5 h-5 text-slate-800" />
            </button>

            {/* Notification Bell Button with Live Unread Counter */}
            <button
              onClick={onOpenNotifications}
              className="w-11 h-11 bg-white/90 hover:bg-white text-slate-800 rounded-2xl shadow-xs border border-sky-200/80 flex items-center justify-center transition-transform active:scale-95 relative"
              aria-label="Open notifications"
            >
              <Bell className="w-5 h-5 text-slate-800" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs">
                  {unreadNotificationCount}
                </span>
              )}
            </button>
          </div>

          {/* Centred App Title & Tagline with Subtle Tricolour Accent */}
          <div className="relative z-10 text-center px-4 py-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none drop-shadow-xs">
              THE ALERTER
            </h1>
            <div className="flex items-center justify-center gap-1.5 mt-1.5">
              <span className="w-4 h-0.5 bg-[#f97316] rounded-full" />
              <p className="text-xs sm:text-sm font-bold text-slate-700 tracking-wide">
                {t.tagline}
              </p>
              <span className="w-4 h-0.5 bg-[#16a34a] rounded-full" />
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* SECTION 2: LARGE WHITE SEARCH BAR WITH MIC ICON           */}
        {/* ========================================================= */}
        <section aria-label="Search alerts and safety information">
          <div className="relative flex items-center bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-sky-200/90 px-3.5 py-1.5 transition-all focus-within:ring-2 focus-within:ring-blue-500">
            <Search className="w-5 h-5 text-slate-400 shrink-0 ml-1" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.home.searchPlaceholder}
              className="w-full px-3 py-2 text-xs sm:text-sm text-slate-800 bg-transparent placeholder-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-xs text-slate-400 hover:text-slate-600 px-1 font-bold"
              >
                Clear
              </button>
            )}
            <button
              onClick={handleVoiceSearch}
              className={`p-2 rounded-xl transition-all min-h-[38px] min-w-[38px] flex items-center justify-center shrink-0 ${
                isVoiceActive
                  ? 'bg-red-500 text-white animate-pulse'
                  : 'text-blue-600 hover:bg-sky-50'
              }`}
              title="Voice search query"
              aria-label="Voice search query"
            >
              <Mic className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* ========================================================= */}
        {/* SECTION 3: REAL LOCATION & GENUINE WEATHER OBSERVATION    */}
        {/* ========================================================= */}
        <section aria-label="Real Location and Weather Status">
          <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-sky-200/90 transition-all">
            {/* Top Bar: Location Title, Accuracy, Fix Type & Refresh */}
            <div className="flex items-start justify-between gap-2">
              <div
                onClick={onNavigateToLocation}
                className="flex items-center gap-2.5 min-w-0 cursor-pointer group flex-1"
              >
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-100 group-hover:bg-blue-100 transition-colors">
                  <MapPin className="w-5 h-5 text-blue-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${getLocationBadgeStyle()}`}>
                      {fixType === 'LIVE'
                        ? location?.accuracyMeters && location.accuracyMeters <= 25
                          ? 'High-Precision GPS'
                          : 'Live GPS'
                        : fixType === 'APPROXIMATE'
                        ? 'Approximate GPS'
                        : fixType === 'MANUALLY_SELECTED'
                        ? 'Manually Selected'
                        : 'Cached Location'}
                    </span>
                    <span className="text-[10px] text-slate-400">·</span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      {fixType === 'LIVE' ? `Fix: ${locationAge}` : `Fix: ${locationAge}`}
                    </span>
                    {location?.accuracyMeters !== undefined && location?.accuracyMeters !== null && (
                      <>
                        <span className="text-[10px] text-slate-400">·</span>
                        <span
                          className={`text-[10px] font-mono font-bold ${
                            location.accuracyMeters <= 25
                              ? 'text-emerald-700'
                              : location.accuracyMeters <= 100
                              ? 'text-blue-700'
                              : 'text-amber-700'
                          }`}
                        >
                          ±{location.accuracyMeters}m
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight leading-snug truncate group-hover:text-blue-700 transition-colors">
                    {location?.locality ? `${location.locality}, ` : ''}
                    {location?.district || 'Current District'}, {location?.state || 'India'}
                  </h3>
                  <div className="text-[10px] font-mono text-slate-500 flex items-center gap-1.5 flex-wrap">
                    <span>
                      {location?.coordinates?.latitude !== undefined
                        ? Math.abs(location.coordinates.latitude).toFixed(5)
                        : '0.00000'}°{(location?.coordinates?.latitude ?? 0) >= 0 ? 'N' : 'S'},{' '}
                      {location?.coordinates?.longitude !== undefined
                        ? Math.abs(location.coordinates.longitude).toFixed(5)
                        : '0.00000'}°{(location?.coordinates?.longitude ?? 0) >= 0 ? 'E' : 'W'}
                    </span>
                    {location?.postcode && <span>· {location.postcode}</span>}
                    {location?.altitudeMeters !== null && location?.altitudeMeters !== undefined && (
                      <span>· Alt: {location.altitudeMeters}m</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Refresh Location & Weather Trigger */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={onRefreshAll}
                  disabled={isRefreshing}
                  className="p-2.5 rounded-2xl bg-sky-50 hover:bg-sky-100 text-blue-700 border border-sky-200 transition-all disabled:opacity-50 min-h-[42px] min-w-[42px] flex items-center justify-center active:scale-95 shadow-2xs"
                  title="Lock high-accuracy GPS & fetch live weather prediction"
                  aria-label="Refresh location and weather"
                >
                  <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Live Satellite Refinement Progress Bar */}
            {isLocationLoading && (
              <div className="mt-2.5 px-3 py-2 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-2 text-[11px] text-blue-900">
                <div className="flex items-center gap-2 min-w-0">
                  <Navigation className="w-3.5 h-3.5 text-blue-600 animate-spin shrink-0" />
                  <span className="font-semibold truncate">
                    {locationProgress?.statusText || 'Locking high-accuracy GPS satellites...'}
                  </span>
                </div>
                {locationProgress?.accuracyMeters !== null && locationProgress?.accuracyMeters !== undefined && (
                  <span className="font-mono font-bold text-blue-700 shrink-0">
                    ±{locationProgress.accuracyMeters}m
                  </span>
                )}
              </div>
            )}

            {/* Prominent Acquire Device GPS Fix Action (if not currently LIVE) */}
            {location?.fixType !== 'LIVE' && onAcquireGps && (
              <div className="mt-3 pt-2.5 border-t border-sky-100 flex items-center gap-2">
                <button
                  onClick={onAcquireGps}
                  disabled={isLocationLoading}
                  className="py-1.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active:scale-95 disabled:opacity-50"
                >
                  <Navigation className={`w-3.5 h-3.5 ${isLocationLoading ? 'animate-spin' : ''}`} />
                  <span>{isLocationLoading ? 'Locking GPS Satellites...' : 'Acquire Live GPS Fix'}</span>
                </button>
                <button
                  onClick={onNavigateToLocation}
                  className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Manual District
                </button>
              </div>
            )}

            {/* GPS Sensor Notice Banner (If permission denied or hardware unavailable) */}
            {locationError && (
              <div className="mt-3 p-2.5 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="font-bold block text-[11px]">Hardware Location Status:</span>
                  <p className="text-[11px] leading-tight text-amber-900 mt-0.5">{locationError}</p>
                  <div className="mt-1.5 flex items-center gap-3 flex-wrap">
                    {locationErrorCanOpenSettings && (
                      <button
                        onClick={() => LocationService.openNativeLocationSettings()}
                        className="px-2.5 py-1 bg-amber-700 text-white font-bold rounded-lg text-[11px]"
                      >
                        Turn On Phone GPS
                      </button>
                    )}
                    <button
                      onClick={onNavigateToLocation}
                      className="text-blue-700 font-bold underline text-[11px]"
                    >
                      Select District Manually →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Weather Condition Banner */}
            <div className="mt-3.5 p-3 rounded-2xl bg-sky-50/70 border border-sky-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {weather?.weatherCode !== null && weather?.weatherCode !== undefined && weather.weatherCode >= 95 ? (
                  <CloudLightning className="w-6 h-6 text-indigo-600 shrink-0" />
                ) : weather?.weatherCode !== null && weather?.weatherCode !== undefined && weather.weatherCode >= 51 ? (
                  <CloudRain className="w-6 h-6 text-blue-600 shrink-0" />
                ) : weather?.weatherCode === 0 || weather?.weatherCode === 1 ? (
                  <Sun className="w-6 h-6 text-amber-500 shrink-0" />
                ) : (
                  <CloudSun className="w-6 h-6 text-blue-600 shrink-0" />
                )}
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm font-bold text-slate-900 block leading-tight truncate">
                    {weather ? weather.conditionText : 'Weather data unavailable offline'}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {weather?.apparentTemperatureC !== null && weather?.apparentTemperatureC !== undefined
                      ? `Feels like ${weather.apparentTemperatureC}°C`
                      : weather?.dataState === 'OBSERVED'
                      ? 'Live High-Res Forecast'
                      : weather?.dataState === 'CACHED'
                      ? `Cached Weather (${weatherAge})`
                      : 'Weather unavailable offline'}
                    {weather?.forecastToday?.rainProbabilityMax !== undefined
                      ? ` · Rain chance ${weather.forecastToday.rainProbabilityMax}%`
                      : ''}
                  </span>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono tracking-tight">
                  {weather?.temperatureC !== null && weather?.temperatureC !== undefined
                    ? `${weather.temperatureC}°C`
                    : '--'}
                </span>
                {weather?.dataState === 'CACHED' && (
                  <span className="text-[9px] text-amber-800 font-bold block uppercase tracking-tight">
                    Cached ({weatherAge})
                  </span>
                )}
                {weather?.forecastToday && (
                  <span className="text-[10px] text-slate-500 block font-mono">
                    H: {weather.forecastToday.maxTempC}° L: {weather.forecastToday.minTempC}°
                  </span>
                )}
              </div>
            </div>

            {/* Real Weather Measurements Strip */}
            <div className="mt-2.5 grid grid-cols-4 gap-2 text-center text-xs">
              {/* Temperature / Feels Like */}
              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase block font-semibold">
                  {weather?.dataState === 'CACHED' ? 'Last Temp' : 'Feels Like'}
                </span>
                <span className="font-extrabold text-slate-900 font-mono text-xs sm:text-sm">
                  {weather?.apparentTemperatureC !== null && weather?.apparentTemperatureC !== undefined
                    ? `${weather.apparentTemperatureC}°C`
                    : weather?.temperatureC !== null && weather?.temperatureC !== undefined
                    ? `${weather.temperatureC}°C`
                    : '--'}
                </span>
              </div>

              {/* Rainfall */}
              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase block font-semibold">
                  Rainfall
                </span>
                <span className="font-extrabold text-blue-700 font-mono text-xs sm:text-sm">
                  {weather?.precipitationMm !== null && weather?.precipitationMm !== undefined
                    ? `${weather.precipitationMm} mm`
                    : '--'}
                </span>
              </div>

              {/* Humidity */}
              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase block font-semibold">
                  Humidity
                </span>
                <span className="font-extrabold text-slate-900 font-mono text-xs sm:text-sm">
                  {weather?.humidityPercent !== null && weather?.humidityPercent !== undefined
                    ? `${weather.humidityPercent}%`
                    : '--'}
                </span>
              </div>

              {/* Wind Speed & Cardinal Direction */}
              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase block font-semibold">
                  Wind
                </span>
                <span className="font-extrabold text-slate-900 font-mono text-xs sm:text-sm">
                  {weather?.windSpeedKmph !== null && weather?.windSpeedKmph !== undefined
                    ? `${weather.windSpeedKmph}k`
                    : '--'}
                  <span className="text-[9px] font-sans font-bold text-blue-700 ml-0.5">
                    {weather?.windDirectionCardinal || ''}
                  </span>
                </span>
              </div>
            </div>

            {/* Secondary Atmospheric Metrics (Gusts, Pressure, UV, AQI) */}
            {(weather?.windGustsKmph !== undefined ||
              weather?.surfacePressureHpa !== undefined ||
              weather?.uvIndex !== undefined ||
              weather?.airQuality?.usAqi !== undefined) && (
              <div className="mt-2 grid grid-cols-4 gap-2 text-center text-[10px]">
                <div className="bg-sky-50/50 py-1.5 px-1 rounded-xl border border-sky-100/80">
                  <span className="text-slate-400 block uppercase font-semibold">Gusts</span>
                  <span className="font-bold text-slate-800 font-mono">
                    {weather?.windGustsKmph !== null && weather?.windGustsKmph !== undefined
                      ? `${weather.windGustsKmph}k`
                      : '--'}
                  </span>
                </div>
                <div className="bg-sky-50/50 py-1.5 px-1 rounded-xl border border-sky-100/80">
                  <span className="text-slate-400 block uppercase font-semibold">Pressure</span>
                  <span className="font-bold text-slate-800 font-mono">
                    {weather?.surfacePressureHpa ? `${weather.surfacePressureHpa}hPa` : '--'}
                  </span>
                </div>
                <div className="bg-sky-50/50 py-1.5 px-1 rounded-xl border border-sky-100/80">
                  <span className="text-slate-400 block uppercase font-semibold">UV Index</span>
                  <span className="font-bold text-slate-800 font-mono">
                    {weather?.uvIndex !== null && weather?.uvIndex !== undefined ? weather.uvIndex : '--'}
                  </span>
                </div>
                <div className="bg-sky-50/50 py-1.5 px-1 rounded-xl border border-sky-100/80">
                  <span className="text-slate-400 block uppercase font-semibold">AQI</span>
                  <span className="font-bold text-slate-800 font-mono">
                    {weather?.airQuality?.usAqi !== undefined
                      ? `${weather.airQuality.usAqi} ${weather.airQuality.category.slice(0, 4)}`
                      : '--'}
                  </span>
                </div>
              </div>
            )}

            {/* Hyper-Local Weather Prediction Strip (Next 12h Hourly & 7-Day Forecast) */}
            {((weather?.hourlyForecast && weather.hourlyForecast.length > 0) ||
              (weather?.dailyForecast && weather.dailyForecast.length > 0)) && (
              <div className="mt-3 pt-2.5 border-t border-sky-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span>Location Weather Prediction</span>
                  </span>
                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
                    <button
                      onClick={() => setForecastView('hourly')}
                      className={`px-2 py-0.5 rounded-md transition-colors ${
                        forecastView === 'hourly'
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      Next 12h
                    </button>
                    <button
                      onClick={() => setForecastView('daily')}
                      className={`px-2 py-0.5 rounded-md transition-colors ${
                        forecastView === 'daily'
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      5-Day
                    </button>
                  </div>
                </div>

                {forecastView === 'hourly' && weather?.hourlyForecast && (
                  <div className="flex items-stretch gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    {weather.hourlyForecast.slice(0, 12).map((h, idx) => {
                      const hourLabel = idx === 0
                        ? 'Now'
                        : new Date(h.time).toLocaleTimeString([], { hour: 'numeric', hour12: true });
                      return (
                        <div
                          key={h.time}
                          className={`min-w-[62px] p-2 rounded-xl border text-center shrink-0 ${
                            idx === 0
                              ? 'bg-blue-50 border-blue-200'
                              : 'bg-slate-50/90 border-slate-100'
                          }`}
                        >
                          <span className="text-[10px] font-bold text-slate-600 block">
                            {hourLabel}
                          </span>
                          <span className="text-xs font-extrabold text-slate-900 font-mono block mt-0.5">
                            {Math.round(h.temperatureC)}°
                          </span>
                          <span className="text-[9px] font-bold text-blue-700 block mt-0.5">
                            {h.precipitationProbability !== undefined
                              ? `${h.precipitationProbability}%`
                              : `${h.precipitationMm}mm`}
                          </span>
                          <span className="text-[9px] text-slate-400 block truncate">
                            {h.windSpeedKmph}k
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {forecastView === 'daily' && weather?.dailyForecast && (
                  <div className="space-y-1.5">
                    {weather.dailyForecast.slice(0, 5).map((d, idx) => {
                      const dayLabel =
                        idx === 0
                          ? 'Today'
                          : new Date(`${d.date}T12:00:00`).toLocaleDateString([], {
                              weekday: 'short',
                              day: 'numeric',
                            });
                      return (
                        <div
                          key={d.date}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px]"
                        >
                          <span className="font-bold text-slate-800 w-16 shrink-0">{dayLabel}</span>
                          <span className="text-slate-600 truncate flex-1 px-1.5">
                            {d.conditionText}
                          </span>
                          <span className="text-[10px] font-bold text-blue-700 w-12 text-right shrink-0">
                            {d.rainProbabilityMax !== undefined ? `${d.rainProbabilityMax}%` : '--'}
                          </span>
                          <span className="font-mono font-bold text-slate-900 w-16 text-right shrink-0">
                            {Math.round(d.maxTempC)}°/{Math.round(d.minTempC)}°
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Provider, Data Type & Timestamp Transparency Strip */}
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-col gap-1.5 text-[11px]">
              <div className="flex items-center justify-between flex-wrap gap-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {weather?.dataState === 'OBSERVED' ? (
                    <span className="text-emerald-700 font-bold flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                      LIVE METEOROLOGICAL FEED
                    </span>
                  ) : weather?.dataState === 'CACHED' ? (
                    <span className="text-amber-800 font-bold flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-amber-600" />
                      CACHED WEATHER (Updated {weatherAge})
                    </span>
                  ) : (
                    <span className="text-slate-500 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      Weather unavailable offline
                    </span>
                  )}
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500 font-mono text-[10px]">
                    {weather?.observedAt
                      ? `Observed: ${new Date(weather.observedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                      : 'No timestamp'}
                  </span>
                </div>

                <button
                  onClick={onNavigateToLocation}
                  className="text-blue-700 font-bold hover:underline flex items-center gap-0.5 text-xs"
                >
                  <span>Location & GPS</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              {/* Provider & Geographic Association */}
              <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-50 gap-2">
                <span className="truncate">
                  Model: {weather?.source || 'Open-Meteo High-Res Best-Match'}
                </span>
                <span className="shrink-0">
                  {weather?.coordinates?.latitude !== undefined
                    ? weather.coordinates.latitude.toFixed(4)
                    : location?.coordinates?.latitude.toFixed(4)}°,{' '}
                  {weather?.coordinates?.longitude !== undefined
                    ? weather.coordinates.longitude.toFixed(4)
                    : location?.coordinates?.longitude.toFixed(4)}°
                </span>
              </div>
            </div>

            {/* Error Message if present */}
            {weather?.errorMessage && weather.dataState !== 'OBSERVED' && (
              <div className="mt-2 p-2 bg-amber-50 rounded-xl border border-amber-200 text-[10px] text-amber-900 flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                <span>{weather.errorMessage}</span>
              </div>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* SECTION 3B: AUTHORITATIVE HAZARD ASSESSMENT COMPONENT     */}
        {/* ========================================================= */}
        <HazardAssessmentCard
          location={location || {
            fixType: 'CACHED',
            coordinates: { latitude: 17.6868, longitude: 83.2185 },
            district: 'Visakhapatnam',
            state: 'Andhra Pradesh',
            lastUpdated: new Date().toISOString()
          }}
          weather={weather}
          alerts={alerts || []}
          currentLang={currentLang}
        />

        {/* ========================================================= */}
        {/* SECTION 4: LARGE DISASTER ALERTS CARD WITH PLUS (+) BUTTON*/}
        {/* ========================================================= */}
        <section aria-label="Disaster Alerts Card">
          <div className="relative bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-sky-200/90 overflow-hidden">
            {/* Header: Title, Active vs Expired Status Indicator, and PLUS Button */}
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                    {t.home.disasterAlertsCardTitle}
                  </h3>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-200">
                    {alertStats.activeCount} Active
                  </span>
                  {alertStats.expiredCount > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                      {alertStats.expiredCount} Expired
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Offline-evaluated warnings and local community reports
                </p>
              </div>

              {/* Prominent Circular Blue PLUS (+) Button */}
              <button
                onClick={onOpenAddReport}
                className="w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg shadow-blue-500/30 flex items-center justify-center transition-all hover:scale-105 active:scale-95 shrink-0 min-h-[48px] min-w-[48px]"
                title="Add Community Hazard Report"
                aria-label="Add Community Hazard Report"
              >
                <Plus className="w-6 h-6 stroke-[2.6]" />
              </button>
            </div>

            {/* In-Card Segmented Filter: Active vs All vs Community */}
            <div className="mb-3 flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs">
              <button
                onClick={() => setAlertFeedFilter('active')}
                className={`flex-1 py-1.5 font-bold rounded-lg transition-colors text-center ${
                  alertFeedFilter === 'active'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Active ({alertStats.activeCount})
              </button>
              <button
                onClick={() => setAlertFeedFilter('all')}
                className={`flex-1 py-1.5 font-bold rounded-lg transition-colors text-center ${
                  alertFeedFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All / Past ({alertStats.total})
              </button>
              <button
                onClick={() => setAlertFeedFilter('community')}
                className={`flex-1 py-1.5 font-bold rounded-lg transition-colors text-center ${
                  alertFeedFilter === 'community'
                    ? 'bg-white text-amber-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Community ({alertStats.communityCount})
              </button>
            </div>

            {/* Empty State vs. Alerts List */}
            {displayedAlerts.length === 0 ? (
              <div className="py-8 px-4 text-center space-y-2 bg-sky-50/50 rounded-2xl border border-dashed border-sky-200">
                <ShieldAlert className="w-10 h-10 text-slate-400 mx-auto" />
                <h4 className="text-sm font-bold text-slate-800">
                  {alertFeedFilter === 'community'
                    ? 'No Community Reports on this Device'
                    : t.home.noActiveAlerts}
                </h4>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  {alertFeedFilter === 'community'
                    ? 'Tap the circular PLUS (+) button to record a localized field hazard observation.'
                    : t.home.noActiveAlertsSubtitle}
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => {
                      setSimulateEmptyAlerts(false);
                      setAlertFeedFilter('all');
                      setSearchQuery('');
                    }}
                    className="text-xs font-bold text-blue-700 underline"
                  >
                    View All Advisories & Reports
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {displayedAlerts.slice(0, 3).map((alert) => {
                  const isCritical = alert.severity === 'critical';
                  const isHigh = alert.severity === 'high';
                  const isCommunity = alert.verificationStatus === 'unverified_community';
                  const isExpired = alert.isExpired ?? AlertEngineService.isAlertExpired(alert);

                  return (
                    <article
                      key={alert.id}
                      onClick={() => onSelectAlert(alert)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer hover:shadow-2xs ${
                        isExpired
                          ? 'bg-slate-50 border-slate-300 opacity-80'
                          : isCritical
                          ? 'bg-red-50/80 border-red-200'
                          : isHigh
                          ? 'bg-orange-50/80 border-orange-200'
                          : 'bg-slate-50/90 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {isExpired ? (
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded border bg-slate-200 text-slate-700 border-slate-300">
                              EXPIRED ADVISORY
                            </span>
                          ) : (
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                                isCritical
                                  ? 'bg-red-200 text-red-900 border-red-300'
                                  : isHigh
                                  ? 'bg-orange-200 text-orange-900 border-orange-300'
                                  : 'bg-yellow-100 text-yellow-900 border-yellow-300'
                              }`}
                            >
                              {alert.severity}
                            </span>
                          )}
                          <span>·</span>
                          <span className="font-semibold text-slate-700 capitalize">
                            {String(alert?.hazard || 'hazard').replace(/_/g, ' ')}
                          </span>
                          {isCommunity && (
                            <span className="text-[9px] font-bold bg-amber-200 text-amber-950 px-1.5 py-0.2 rounded border border-amber-300">
                              UNVERIFIED COMMUNITY REPORT
                            </span>
                          )}
                        </div>

                        <span className="text-[10px] text-slate-500 font-mono">
                          {alert.district}
                        </span>
                      </div>

                      <h4 className={`text-xs sm:text-sm font-bold leading-snug ${isExpired ? 'text-slate-600' : 'text-slate-900'}`}>
                        {alert.title}
                      </h4>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                        {alert.headline}
                      </p>

                      <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 truncate max-w-[200px]">
                          Source: {alert.issuedBy}
                        </span>
                        <span className="text-blue-700 font-bold flex items-center gap-0.5">
                          View Protocol <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Bottom Actions */}
            <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <button
                onClick={() => setAlertFeedFilter(alertFeedFilter === 'active' ? 'all' : 'active')}
                className="hover:text-blue-700 font-semibold"
              >
                {alertFeedFilter === 'active' ? 'Show All Advisories' : 'Show Active Only'}
              </button>
              <button
                onClick={onNavigateToClimateAlerts}
                className="text-blue-700 font-bold flex items-center gap-1 hover:text-blue-900"
              >
                <span>View All 13 Hazard Feeds</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* SECTION 5: QUICK ACTIONS CARDS                            */}
        {/* ========================================================= */}
        <section aria-label="Emergency Quick Actions">
          <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2.5 px-1">
            {t.home.quickActions}
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {/* 1. Emergency Information */}
            <button
              onClick={onNavigateToEmergencyInfo}
              className="p-3 bg-white hover:bg-sky-50 rounded-2xl border border-sky-200/90 shadow-2xs text-left transition-all active:scale-95 flex flex-col justify-between min-h-[92px]"
            >
              <div className="w-8 h-8 rounded-xl bg-red-100 text-red-700 flex items-center justify-center mb-1.5 shadow-2xs">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block leading-tight">
                  Emergency Info
                </span>
                <span className="text-[10px] text-slate-500">112 Helplines & 72h Kit</span>
              </div>
            </button>

            {/* 2. Disaster Assistant */}
            <button
              onClick={onNavigateToAssistant}
              className="p-3 bg-white hover:bg-sky-50 rounded-2xl border border-sky-200/90 shadow-2xs text-left transition-all active:scale-95 flex flex-col justify-between min-h-[92px]"
            >
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center mb-1.5 shadow-2xs">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block leading-tight">
                  Disaster Assistant
                </span>
                <span className="text-[10px] text-slate-500">Offline Survival SOPs</span>
              </div>
            </button>

            {/* 3. Climate Alerts */}
            <button
              onClick={onNavigateToClimateAlerts}
              className="p-3 bg-white hover:bg-sky-50 rounded-2xl border border-sky-200/90 shadow-2xs text-left transition-all active:scale-95 flex flex-col justify-between min-h-[92px]"
            >
              <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-1.5 shadow-2xs">
                <CloudLightning className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block leading-tight">
                  Climate Alerts
                </span>
                <span className="text-[10px] text-slate-500">Immediate vs Long-term</span>
              </div>
            </button>

            {/* 4. Offline Communication */}
            <button
              onClick={() => onNavigateToTab('communication')}
              className="p-3 bg-white hover:bg-sky-50 rounded-2xl border border-sky-200/90 shadow-2xs text-left transition-all active:scale-95 flex flex-col justify-between min-h-[92px]"
            >
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center mb-1.5 shadow-2xs">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block leading-tight">
                  Offline Mesh
                </span>
                <span className="text-[10px] text-slate-500">P2P Devices & SOS</span>
              </div>
            </button>
          </div>
        </section>
      </div>

      {/* ========================================================= */}
      {/* SECTION 6: SOFT-GREEN LANDSCAPE WAVES NEAR THE BOTTOM     */}
      {/* ========================================================= */}
      <LandscapeWaves />
    </div>
  );
};
