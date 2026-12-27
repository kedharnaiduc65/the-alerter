import React, { useState } from 'react';
import {
  CloudLightning,
  AlertTriangle,
  Flame,
  Droplets,
  Wind,
  Sun,
  Activity,
  Mountain,
  Waves,
  Zap,
  Globe,
  Filter,
  Search,
  Bookmark,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
  Clock,
  Shield,
  Info,
} from 'lucide-react';
import {
  Language,
  DisasterAlert,
  ClimateCategory,
  HazardCategory,
  AlertSeverity,
} from '../types/disaster';
import { translations } from '../i18n/translations';
import { audioAlertService } from '../services/audioAlert';

interface ClimateAlertsScreenProps {
  currentLang: Language;
  alerts: DisasterAlert[];
  savedAlertIds: string[];
  onToggleSaveAlert: (id: string) => void;
  onSelectAlert: (alert: DisasterAlert) => void;
}

export const ClimateAlertsScreen: React.FC<ClimateAlertsScreenProps> = ({
  currentLang,
  alerts,
  savedAlertIds,
  onToggleSaveAlert,
  onSelectAlert,
}) => {
  const t = translations[currentLang];

  const [activeClimateTab, setActiveClimateTab] = useState<ClimateCategory | 'all'>('all');
  const [selectedHazard, setSelectedHazard] = useState<HazardCategory | 'all'>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<AlertSeverity | 'all'>('all');
  const [locationQuery, setLocationQuery] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleToggleSpeak = (alert: DisasterAlert) => {
    if (speakingId === alert.id) {
      audioAlertService.stopReading();
      setSpeakingId(null);
    } else {
      const speech = `${alert.title}. ${alert.headline}. Source: ${alert.issuedBy}. Recommended action: ${alert.dos.join(', ')}`;
      audioAlertService.readAlert(speech, currentLang);
      setSpeakingId(alert.id);
    }
  };

  const filteredAlerts = alerts.filter((a) => {
    if (activeClimateTab !== 'all' && a.climateCategory !== activeClimateTab) return false;
    if (selectedHazard !== 'all' && a.hazard !== selectedHazard) return false;
    if (selectedSeverity !== 'all' && a.severity !== selectedSeverity) return false;
    if (locationQuery.trim()) {
      const q = locationQuery.toLowerCase();
      const matchLoc = a.locationName.toLowerCase().includes(q) || a.district.toLowerCase().includes(q);
      const matchTitle = a.title.toLowerCase().includes(q);
      const matchHazard = a.hazard.toLowerCase().includes(q);
      if (!matchLoc && !matchTitle && !matchHazard) return false;
    }
    return true;
  });

  const getHazardIcon = (hazard: HazardCategory) => {
    switch (hazard) {
      case 'flood':
      case 'flash_flood':
      case 'heavy_rainfall':
        return Droplets;
      case 'cyclone':
        return Wind;
      case 'heatwave':
      case 'drought':
        return Sun;
      case 'wildfire':
        return Flame;
      case 'earthquake':
        return Activity;
      case 'landslide':
        return Mountain;
      case 'tsunami':
        return Waves;
      case 'lightning':
        return Zap;
      case 'climate_risk':
      default:
        return Globe;
    }
  };

  const getSeverityStyle = (severity: AlertSeverity) => {
    switch (severity) {
      case 'critical':
        return {
          badge: 'bg-red-100 text-red-800 border-red-300',
          indicator: 'bg-red-600',
          border: 'border-red-300',
        };
      case 'high':
        return {
          badge: 'bg-orange-100 text-orange-800 border-orange-300',
          indicator: 'bg-orange-500',
          border: 'border-orange-300',
        };
      case 'moderate':
        return {
          badge: 'bg-yellow-100 text-yellow-800 border-yellow-300',
          indicator: 'bg-yellow-500',
          border: 'border-yellow-200',
        };
      case 'low':
        return {
          badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          indicator: 'bg-emerald-500',
          border: 'border-emerald-200',
        };
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Screen Title & Distinction Notice */}
      <div className="bg-white rounded-2xl border border-sky-100 p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-600 text-white rounded-xl">
            <CloudLightning className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Climate & Severe Weather Alerts
            </h2>
            <p className="text-xs text-slate-500">
              Differentiating Immediate Warnings vs Short-Term Risks vs Decadal Climate Trends
            </p>
          </div>
        </div>

        {/* 3-Tier Category Distinction Tabs */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            onClick={() => setActiveClimateTab('immediate_weather')}
            className={`p-2.5 rounded-xl text-left border transition-all text-xs ${
              activeClimateTab === 'immediate_weather'
                ? 'bg-red-50 border-red-300 text-red-950 font-bold shadow-2xs'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="font-bold flex items-center justify-between">
              <span>1. Immediate Warnings</span>
              <span className="w-2 h-2 rounded-full bg-red-600" />
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5 font-normal">
              Flash floods, squalls, lightning strikes (0-6 hours)
            </p>
          </button>

          <button
            onClick={() => setActiveClimateTab('short_term_risk')}
            className={`p-2.5 rounded-xl text-left border transition-all text-xs ${
              activeClimateTab === 'short_term_risk'
                ? 'bg-orange-50 border-orange-300 text-orange-950 font-bold shadow-2xs'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="font-bold flex items-center justify-between">
              <span>2. Short-Term Risks</span>
              <span className="w-2 h-2 rounded-full bg-orange-500" />
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5 font-normal">
              Heatwaves, river basin swell, depressions (24-72h)
            </p>
          </button>

          <button
            onClick={() => setActiveClimateTab('long_term_climate')}
            className={`p-2.5 rounded-xl text-left border transition-all text-xs ${
              activeClimateTab === 'long_term_climate'
                ? 'bg-blue-50 border-blue-300 text-blue-950 font-bold shadow-2xs'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="font-bold flex items-center justify-between">
              <span>3. Long-Term Climate</span>
              <span className="w-2 h-2 rounded-full bg-blue-600" />
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5 font-normal">
              Drought trends, sea surface temps, groundwater
            </p>
          </button>
        </div>

        {activeClimateTab !== 'all' && (
          <div className="mt-2 text-right">
            <button
              onClick={() => setActiveClimateTab('all')}
              className="text-xs text-blue-700 font-semibold underline"
            >
              Show All Categories ({alerts.length})
            </button>
          </div>
        )}
      </div>

      {/* Filter Interface Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
          <span className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-blue-600" />
            Filter Alert Cards
          </span>
          <span className="text-[11px] font-mono text-slate-500">
            {filteredAlerts.length} Matching
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          {/* Location Query */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
            <input
              type="text"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder="Filter by district/location..."
              className="w-full pl-8 pr-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
            />
          </div>

          {/* Hazard Dropdown */}
          <div>
            <select
              value={selectedHazard}
              onChange={(e) => setSelectedHazard(e.target.value as any)}
              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs text-slate-800 font-medium"
            >
              <option value="all">All Hazards (13 Types)</option>
              <option value="cyclone">Cyclone / Storm</option>
              <option value="flood">River Flood</option>
              <option value="flash_flood">Flash Flood</option>
              <option value="heavy_rainfall">Heavy Rainfall</option>
              <option value="lightning">Lightning & Thunderstorm</option>
              <option value="heatwave">Heatwave</option>
              <option value="drought">Drought</option>
              <option value="landslide">Landslide</option>
              <option value="wildfire">Wildfire</option>
              <option value="earthquake">Earthquake</option>
              <option value="tsunami">Tsunami</option>
              <option value="climate_risk">Long-Term Climate Risk</option>
            </select>
          </div>

          {/* Severity Dropdown */}
          <div>
            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value as any)}
              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs text-slate-800 font-medium"
            >
              <option value="all">All Severity Levels</option>
              <option value="critical">Critical (Red)</option>
              <option value="high">High (Orange)</option>
              <option value="moderate">Moderate (Yellow)</option>
              <option value="low">Low (Green / Advisory)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Alert Cards Feed */}
      {filteredAlerts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
          <AlertTriangle className="w-8 h-8 text-slate-400 mx-auto" />
          <h4 className="text-sm font-bold text-slate-800">No matching climate alerts</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try resetting the category filter or searching for another Indian district.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAlerts.map((alert) => {
            const Icon = getHazardIcon(alert.hazard);
            const style = getSeverityStyle(alert.severity);
            const isSaved = savedAlertIds.includes(alert.id);
            const isSpeaking = speakingId === alert.id;
            const isExpanded = expandedId === alert.id;

            return (
              <article
                key={alert.id}
                className={`bg-white rounded-2xl border ${style.border} shadow-2xs overflow-hidden transition-all`}
              >
                {/* Card Header Strip */}
                <div className="p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${style.badge}`}>
                        {alert.severity}
                      </span>
                      <span>·</span>
                      <span className="font-semibold text-slate-800 capitalize flex items-center gap-1">
                        <Icon className="w-3.5 h-3.5 text-blue-600" />
                        {String(alert?.hazard || 'hazard').replace(/_/g, ' ')}
                      </span>
                      <span>·</span>
                      <span className="text-slate-600">{alert.district}, {alert.state}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleToggleSpeak(alert)}
                        className={`p-1.5 rounded-lg border text-xs min-h-[34px] min-w-[34px] flex items-center justify-center ${
                          isSpeaking
                            ? 'bg-red-50 text-red-700 border-red-300 animate-pulse'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                        title="Read alert aloud"
                      >
                        {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        onClick={() => onToggleSaveAlert(alert.id)}
                        className={`p-1.5 rounded-lg border text-xs min-h-[34px] min-w-[34px] flex items-center justify-center ${
                          isSaved
                            ? 'bg-blue-50 text-blue-700 border-blue-300'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                        title="Save offline"
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Title & Headline */}
                  <h3 className="text-base font-bold text-slate-900 tracking-tight leading-snug">
                    {alert.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {alert.headline}
                  </p>

                  {/* Weather Indicators when present */}
                  {alert.weatherMetrics && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 grid grid-cols-4 gap-2 text-center text-[10px] text-slate-600 font-mono bg-sky-50/60 p-2 rounded-xl">
                      <div>
                        <span className="text-slate-400 block text-[9px]">TEMP</span>
                        <span className="font-bold text-slate-900">{alert.weatherMetrics.temperatureC}°C</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[9px]">RAIN</span>
                        <span className="font-bold text-slate-900">{alert.weatherMetrics.rainfallMm} mm</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[9px]">HUMIDITY</span>
                        <span className="font-bold text-slate-900">{alert.weatherMetrics.humidityPercent}%</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[9px]">WIND</span>
                        <span className="font-bold text-slate-900">{alert.weatherMetrics.windSpeedKmph} km/h</span>
                      </div>
                    </div>
                  )}

                  {/* Verification & Source */}
                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate max-w-[220px]">
                      Source: <strong className="text-slate-700">{alert.issuedBy}</strong>
                    </span>
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : alert.id)}
                      className="text-blue-700 font-bold flex items-center gap-1 hover:text-blue-900 min-h-[32px]"
                    >
                      <span>{isExpanded ? 'Collapse' : 'Protocol'}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Protocol Section */}
                {isExpanded && (
                  <div className="p-4 bg-sky-50/60 border-t border-slate-200 text-xs space-y-3">
                    <p className="text-slate-700 leading-relaxed">
                      {alert.description}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="p-3 bg-white rounded-xl border border-emerald-200">
                        <strong className="text-emerald-800 block mb-1 font-bold">
                          Mandatory Do’s:
                        </strong>
                        <ul className="space-y-1 text-slate-700 text-[11px]">
                          {alert.dos.map((d, i) => (
                            <li key={i} className="flex items-start gap-1">
                              <span className="text-emerald-600 font-bold">✓</span>
                              <span>{d}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-3 bg-white rounded-xl border border-red-200">
                        <strong className="text-red-800 block mb-1 font-bold">
                          Critical Don’ts:
                        </strong>
                        <ul className="space-y-1 text-slate-700 text-[11px]">
                          {alert.donts.map((d, i) => (
                            <li key={i} className="flex items-start gap-1">
                              <span className="text-red-600 font-bold">✕</span>
                              <span>{d}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
