import React, { useState } from 'react';
import {
  Search,
  Bookmark,
  BookmarkCheck,
  Volume2,
  VolumeX,
  AlertTriangle,
  Clock,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  MapPin,
  ExternalLink,
  Info,
  Radio,
  CheckCircle,
  Eye,
} from 'lucide-react';
import {
  Language,
  DisasterAlert,
  AlertSeverity,
  HazardCategory,
} from '../types/disaster';
import { translations } from '../i18n/translations';
import { audioAlertService } from '../services/audioAlert';
import { AlertEngineService } from '../services/alertEngineService';
import { StorageService } from '../services/storage';

interface AlertsScreenProps {
  currentLang: Language;
  alerts: DisasterAlert[];
  savedAlertIds: string[];
  onToggleSaveAlert: (id: string) => void;
  selectedAlertFromHome?: DisasterAlert | null;
  onClearSelectedAlert?: () => void;
  initialHazardFilter?: HazardCategory | null;
}

export const AlertsScreen: React.FC<AlertsScreenProps> = ({
  currentLang,
  alerts,
  savedAlertIds,
  onToggleSaveAlert,
  selectedAlertFromHome,
  onClearSelectedAlert,
  initialHazardFilter,
}) => {
  const t = translations[currentLang];
  const [selectedSeverity, setSelectedSeverity] = useState<AlertSeverity | 'all'>('all');
  const [selectedHazard, setSelectedHazard] = useState<HazardCategory | 'all'>(
    initialHazardFilter || 'all'
  );
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expired'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'official' | 'community'>('all');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedAlertId, setExpandedAlertId] = useState<string | null>(
    selectedAlertFromHome ? selectedAlertFromHome.id : null
  );
  const [speakingAlertId, setSpeakingAlertId] = useState<string | null>(null);

  // Overall engine statistics
  const stats = AlertEngineService.getStats(alerts, savedAlertIds);

  // Unique districts available in current alerts
  const availableDistricts = Array.from(new Set(alerts.map((a) => a.district).filter(Boolean))).sort();

  const handleToggleSpeak = (alert: DisasterAlert) => {
    if (speakingAlertId === alert.id) {
      audioAlertService.stopReading();
      setSpeakingAlertId(null);
    } else {
      const readText = `${alert.title}. ${alert.headline}. Issued by ${alert.issuedBy}. Important instructions: Do: ${alert.dos.join(', ')}. Don'ts: ${alert.donts.join(', ')}`;
      audioAlertService.readAlert(readText, currentLang);
      setSpeakingAlertId(alert.id);
    }
  };

  const handleToggleExpand = (alertId: string) => {
    if (expandedAlertId === alertId) {
      setExpandedAlertId(null);
    } else {
      setExpandedAlertId(alertId);
      // Mark as read in local persistent storage
      StorageService.markAlertAsRead(alertId);
    }
  };

  const filteredAlerts = alerts.filter((alert) => {
    const isExpired = alert.isExpired ?? AlertEngineService.isAlertExpired(alert);
    if (statusFilter === 'active' && isExpired) return false;
    if (statusFilter === 'expired' && !isExpired) return false;

    const isCommunity = alert.verificationStatus === 'unverified_community';
    if (sourceFilter === 'official' && isCommunity) return false;
    if (sourceFilter === 'community' && !isCommunity) return false;

    if (selectedSeverity !== 'all' && alert.severity !== selectedSeverity) return false;
    if (selectedHazard !== 'all' && alert.hazard !== selectedHazard) return false;
    if (selectedDistrict !== 'all' && alert.district.toLowerCase() !== selectedDistrict.toLowerCase()) return false;
    if (showSavedOnly && !savedAlertIds.includes(alert.id)) return false;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchTitle = alert.title.toLowerCase().includes(query);
      const matchDistrict = alert.district.toLowerCase().includes(query);
      const matchDesc = alert.description.toLowerCase().includes(query);
      const matchHazard = alert.hazard.toLowerCase().includes(query);
      if (!matchTitle && !matchDistrict && !matchDesc && !matchHazard) return false;
    }
    return true;
  });

  const getSeverityBadgeClass = (severity: AlertSeverity) => {
    switch (severity) {
      case 'critical':
        return 'text-red-700 bg-red-100 border-red-300';
      case 'high':
        return 'text-orange-700 bg-orange-100 border-orange-300';
      case 'moderate':
        return 'text-yellow-800 bg-yellow-100 border-yellow-300';
      case 'low':
        return 'text-emerald-700 bg-emerald-100 border-emerald-300';
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Title & Stats */}
      <div className="bg-white rounded-3xl border border-sky-200/90 p-4 sm:p-5 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[11px] font-bold text-blue-700 uppercase tracking-wider mb-0.5">
              Local Disaster Alert Engine
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
              {t.alerts.title}
            </h2>
            <p className="text-xs text-slate-500">
              Official meteorology warnings & localized citizen observations
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs font-extrabold text-slate-900 block tabular-nums">
              {stats.activeCount} Active · {stats.expiredCount} Expired
            </span>
            <span className="text-[11px] text-slate-500">
              {stats.communityCount} Community · {savedAlertIds.length} Saved
            </span>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mt-3.5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.alerts.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Segment 1: Active vs Expired vs Source */}
        <div className="mt-3 grid grid-cols-2 gap-1.5 text-xs">
          {/* Status Segment */}
          <div className="flex p-0.5 bg-slate-100 rounded-xl">
            <button
              onClick={() => setStatusFilter('all')}
              className={`flex-1 py-1 font-bold rounded-lg transition-colors text-center text-[11px] ${
                statusFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              All Status
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`flex-1 py-1 font-bold rounded-lg transition-colors text-center text-[11px] ${
                statusFilter === 'active' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Active ({stats.activeCount})
            </button>
            <button
              onClick={() => setStatusFilter('expired')}
              className={`flex-1 py-1 font-bold rounded-lg transition-colors text-center text-[11px] ${
                statusFilter === 'expired' ? 'bg-white text-slate-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Expired ({stats.expiredCount})
            </button>
          </div>

          {/* Source Segment */}
          <div className="flex p-0.5 bg-slate-100 rounded-xl">
            <button
              onClick={() => setSourceFilter('all')}
              className={`flex-1 py-1 font-bold rounded-lg transition-colors text-center text-[11px] ${
                sourceFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              All Sources
            </button>
            <button
              onClick={() => setSourceFilter('official')}
              className={`flex-1 py-1 font-bold rounded-lg transition-colors text-center text-[11px] ${
                sourceFilter === 'official' ? 'bg-white text-blue-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Official
            </button>
            <button
              onClick={() => setSourceFilter('community')}
              className={`flex-1 py-1 font-bold rounded-lg transition-colors text-center text-[11px] ${
                sourceFilter === 'community' ? 'bg-white text-amber-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Community ({stats.communityCount})
            </button>
          </div>
        </div>

        {/* Severity Filter Tabs */}
        <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setSelectedSeverity('all')}
            className={`px-3 py-1.5 rounded-xl whitespace-nowrap font-bold transition-colors min-h-[34px] ${
              selectedSeverity === 'all'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t.alerts.allSeverities}
          </button>
          <button
            onClick={() => setSelectedSeverity('critical')}
            className={`px-3 py-1.5 rounded-xl whitespace-nowrap font-bold transition-colors min-h-[34px] ${
              selectedSeverity === 'critical'
                ? 'bg-red-600 text-white shadow-2xs'
                : 'bg-red-50 text-red-700 hover:bg-red-100'
            }`}
          >
            {t.alerts.critical}
          </button>
          <button
            onClick={() => setSelectedSeverity('high')}
            className={`px-3 py-1.5 rounded-xl whitespace-nowrap font-bold transition-colors min-h-[34px] ${
              selectedSeverity === 'high'
                ? 'bg-orange-600 text-white shadow-2xs'
                : 'bg-orange-50 text-orange-800 hover:bg-orange-100'
            }`}
          >
            {t.alerts.high}
          </button>
          <button
            onClick={() => setSelectedSeverity('moderate')}
            className={`px-3 py-1.5 rounded-xl whitespace-nowrap font-bold transition-colors min-h-[34px] ${
              selectedSeverity === 'moderate'
                ? 'bg-yellow-600 text-white shadow-2xs'
                : 'bg-yellow-50 text-yellow-800 hover:bg-yellow-100'
            }`}
          >
            {t.alerts.moderate}
          </button>
          <button
            onClick={() => setShowSavedOnly(!showSavedOnly)}
            className={`px-3 py-1.5 rounded-xl whitespace-nowrap font-bold transition-colors min-h-[34px] flex items-center gap-1 ${
              showSavedOnly
                ? 'bg-emerald-700 text-white shadow-2xs'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Saved Offline</span>
          </button>
        </div>

        {/* District & Hazard Selectors */}
        <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1">
            <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full bg-transparent text-slate-700 text-xs font-semibold focus:outline-none"
              aria-label="Filter alerts by Indian district"
            >
              <option value="all">All Districts</option>
              {availableDistricts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <select
              value={selectedHazard}
              onChange={(e) => setSelectedHazard(e.target.value as any)}
              className="w-full bg-transparent text-slate-700 text-xs font-semibold focus:outline-none capitalize"
              aria-label="Filter alerts by hazard type"
            >
              <option value="all">All Hazard Types</option>
              <option value="cyclone">Cyclone</option>
              <option value="flood">Flood</option>
              <option value="flash_flood">Flash Flood</option>
              <option value="heavy_rainfall">Heavy Rainfall</option>
              <option value="heatwave">Heatwave</option>
              <option value="landslide">Landslide</option>
              <option value="earthquake">Earthquake</option>
              <option value="tsunami">Tsunami</option>
              <option value="drought">Drought</option>
              <option value="wildfire">Wildfire</option>
              <option value="lightning">Lightning</option>
              <option value="industrial">Industrial Emergency</option>
            </select>
          </div>
        </div>
      </div>

      {/* Alert Feed List */}
      {filteredAlerts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-slate-500 space-y-2">
          <AlertTriangle className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try resetting your district, hazard, status, or severity filters.
          </p>
          <button
            onClick={() => {
              setSelectedSeverity('all');
              setSelectedHazard('all');
              setSelectedDistrict('all');
              setStatusFilter('all');
              setSourceFilter('all');
              setShowSavedOnly(false);
              setSearchQuery('');
            }}
            className="mt-2 py-1.5 px-3 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAlerts.map((alert) => {
            const isExpanded = expandedAlertId === alert.id;
            const isSaved = savedAlertIds.includes(alert.id);
            const isSpeaking = speakingAlertId === alert.id;
            const isCommunity = alert.verificationStatus === 'unverified_community';
            const isExpired = alert.isExpired ?? AlertEngineService.isAlertExpired(alert);

            return (
              <article
                key={alert.id}
                className={`bg-white rounded-3xl border transition-all overflow-hidden ${
                  isExpired
                    ? 'border-slate-300 opacity-80'
                    : alert.severity === 'critical'
                    ? 'border-red-300 shadow-xs'
                    : 'border-sky-200/90 shadow-2xs'
                }`}
              >
                {/* Card Summary Header */}
                <div className="p-4 sm:p-5">
                  {/* Top Metadata Line */}
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isExpired ? (
                        <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded border bg-slate-200 text-slate-700 border-slate-300">
                          EXPIRED ADVISORY
                        </span>
                      ) : (
                        <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${getSeverityBadgeClass(alert.severity)}`}>
                          {alert.severity}
                        </span>
                      )}
                      <span>·</span>
                      <span className="font-semibold text-slate-800 capitalize">
                        {String(alert?.hazard || 'hazard').replace(/_/g, ' ')}
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-0.5 text-slate-600">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {alert.district}
                      </span>
                      {!isCommunity ? (
                        <span className="text-[9px] font-bold bg-blue-100 text-blue-900 border border-blue-300 px-1.5 py-0.2 rounded inline-flex items-center gap-0.5">
                          <ShieldCheck className="w-2.5 h-2.5 text-blue-700" />
                          OFFICIAL GOV BULLETIN
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold bg-amber-100 text-amber-950 border border-amber-300 px-1.5 py-0.2 rounded">
                          UNVERIFIED CITIZEN REPORT
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Audio Read Button */}
                      <button
                        onClick={() => handleToggleSpeak(alert)}
                        className={`p-1.5 rounded-lg border transition-colors min-h-[34px] min-w-[34px] flex items-center justify-center ${
                          isSpeaking
                            ? 'bg-red-50 text-red-700 border-red-300 animate-pulse'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                        title={isSpeaking ? t.alerts.stopReading : t.alerts.readAloud}
                        aria-label="Read Alert Aloud"
                      >
                        {isSpeaking ? (
                          <VolumeX className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {/* Bookmark Button */}
                      <button
                        onClick={() => onToggleSaveAlert(alert.id)}
                        className={`p-1.5 rounded-lg border transition-colors min-h-[34px] min-w-[34px] flex items-center justify-center ${
                          isSaved
                            ? 'bg-blue-50 text-blue-700 border-blue-300'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                        title={isSaved ? t.alerts.bookmarked : t.alerts.bookmark}
                        aria-label="Save Alert for Offline"
                      >
                        {isSaved ? (
                          <BookmarkCheck className="w-3.5 h-3.5 text-blue-700" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Title & Headline */}
                  <h3 className={`text-base font-bold tracking-tight leading-snug ${isExpired ? 'text-slate-600' : 'text-slate-900'}`}>
                    {alert.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {alert.headline}
                  </p>

                  {/* Issuing Authority & Radius Info */}
                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 pt-2.5 border-t border-slate-100">
                    <span className="truncate max-w-[220px]">
                      Source: <strong className="text-slate-700">{alert.issuedBy}</strong>
                    </span>
                    <button
                      onClick={() => handleToggleExpand(alert.id)}
                      className="text-blue-700 font-bold flex items-center gap-1 hover:text-blue-900 p-1 min-h-[32px]"
                    >
                      {isExpanded ? 'Collapse Protocol' : 'Safety Protocol & Do’s'}
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Disaster Protocol / Do's & Don'ts */}
                {isExpanded && (
                  <div className="p-4 sm:p-5 bg-sky-50/60 border-t border-slate-200 text-xs sm:text-sm space-y-4">
                    {/* Notice if Community Report */}
                    {isCommunity && (
                      <div className="p-3 bg-amber-50 border border-amber-300 rounded-2xl text-xs text-amber-950 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>UNVERIFIED COMMUNITY REPORT:</strong> Stored on this device only. Field observation has not been verified by SDMA or district revenue officials.
                        </span>
                      </div>
                    )}

                    {/* Expiry Notice if Expired */}
                    {isExpired && (
                      <div className="p-3 bg-slate-100 border border-slate-300 rounded-2xl text-xs text-slate-700 flex items-start gap-2">
                        <Clock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        <span>
                          <strong>ADVISORY CONCLUDED:</strong> This alert reached its expiration window and is retained for post-incident review and audit trail only.
                        </span>
                      </div>
                    )}

                    {/* Description Paragraph */}
                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80">
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                        Emergency Situation Brief
                      </h4>
                      <p className="text-slate-600 text-xs leading-relaxed whitespace-pre-line">
                        {alert.description}
                      </p>
                    </div>

                    {/* Do's & Don'ts Split Container */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* Mandatory Do's */}
                      <div className="bg-emerald-50/90 border border-emerald-300 rounded-2xl p-3.5">
                        <div className="flex items-center gap-1.5 font-bold text-emerald-900 text-xs uppercase tracking-wider mb-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-700" />
                          <span>{t.alerts.dos}</span>
                        </div>
                        <ul className="space-y-1.5 text-xs text-emerald-950 pl-1">
                          {alert.dos.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="font-bold text-emerald-700">✓</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Critical Don'ts */}
                      <div className="bg-rose-50/90 border border-rose-300 rounded-2xl p-3.5">
                        <div className="flex items-center gap-1.5 font-bold text-rose-900 text-xs uppercase tracking-wider mb-2">
                          <AlertTriangle className="w-4 h-4 text-rose-600" />
                          <span>{t.alerts.donts}</span>
                        </div>
                        <ul className="space-y-1.5 text-xs text-rose-950 pl-1">
                          {alert.donts.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="font-bold text-rose-700">✕</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Evacuation Route Note */}
                    {alert.evacuationRoutes && (
                      <div className="p-3 bg-white rounded-2xl border border-sky-200 text-xs text-sky-950">
                        <strong className="text-sky-900 block font-semibold mb-0.5">
                          Designated Evacuation Passage:
                        </strong>
                        <p>{alert.evacuationRoutes}</p>
                      </div>
                    )}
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
