import React from 'react';
import {
  ShieldAlert,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  MapPin,
  Globe,
  Info,
} from 'lucide-react';
import { Language, LocationData } from '../types/disaster';
import { translations } from '../i18n/translations';

interface HeaderProps {
  currentLang: Language;
  onLanguageChange: (lang: Language) => void;
  location: LocationData;
  isOnline: boolean;
  isSimulatedOffline: boolean;
  onToggleSimulatedOffline: () => void;
  isSirenActive: boolean;
  onToggleSiren: () => void;
  onNavigateToLocation: () => void;
  onOpenArchitecture: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentLang,
  onLanguageChange,
  location,
  isOnline,
  isSimulatedOffline,
  onToggleSimulatedOffline,
  isSirenActive,
  onToggleSiren,
  onNavigateToLocation,
  onOpenArchitecture,
}) => {
  const t = translations[currentLang];

  const languageLabels: Record<Language, { label: string; code: string }> = {
    en: { label: 'English', code: 'EN' },
    te: { label: 'తెలుగు', code: 'తె' },
    ta: { label: 'தமிழ்', code: 'த' },
    hi: { label: 'हिंदी', code: 'हि' },
  };

  const effectivelyOnline = isOnline && !isSimulatedOffline;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-sky-100 shadow-xs transition-colors">
      <div className="max-w-5xl mx-auto px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand Area */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-white shadow-xs shrink-0">
            <ShieldAlert className="w-5 h-5 text-emerald-50" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base sm:text-lg text-slate-900 tracking-tight whitespace-nowrap">
                {t.appName}
              </span>
              <span className="hidden sm:inline-block text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200/60 rounded px-1.5 py-0.2">
                India
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate hidden md:block">
              {t.tagline}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Location Chip Button */}
          <button
            onClick={onNavigateToLocation}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-sky-50/80 hover:bg-sky-100 border border-sky-200/70 rounded-lg transition-colors min-h-[38px] max-w-[140px] sm:max-w-none"
            title="Configure Live / Cached / Manual Location"
          >
            <MapPin className={`w-3.5 h-3.5 shrink-0 ${location.mode === 'gps' ? 'text-emerald-600 animate-pulse' : 'text-sky-700'}`} />
            <span className="truncate max-w-[85px] sm:max-w-[120px]">
              {location.district}
            </span>
            <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
              ({location.mode.toUpperCase()})
            </span>
          </button>

          {/* Connectivity / Drill Toggle Button */}
          <button
            onClick={onToggleSimulatedOffline}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-all min-h-[38px] ${
              effectivelyOnline
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
            }`}
            title="Click to toggle between Online and Simulated Offline Drill Mode"
          >
            {effectivelyOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="hidden sm:inline">Online</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span className="font-semibold">{isSimulatedOffline ? 'Drill' : 'Offline'}</span>
              </>
            )}
          </button>

          {/* Siren Button */}
          <button
            onClick={onToggleSiren}
            className={`p-2 rounded-lg border transition-all min-h-[38px] min-w-[38px] flex items-center justify-center ${
              isSirenActive
                ? 'bg-red-600 text-white border-red-700 animate-bounce shadow-md shadow-red-500/20'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-red-50 hover:text-red-700 hover:border-red-200'
            }`}
            title={isSirenActive ? 'Silence Siren' : 'Emergency Siren'}
            aria-label="Toggle Emergency Siren"
          >
            {isSirenActive ? (
              <VolumeX className="w-4 h-4 text-white" />
            ) : (
              <Volume2 className="w-4 h-4 text-slate-700" />
            )}
          </button>

          {/* Language Selector */}
          <div className="relative inline-flex items-center">
            <label htmlFor="language-select" className="sr-only">
              {t.profile.language}
            </label>
            <div className="flex items-center bg-white border border-slate-200 rounded-lg overflow-hidden text-xs font-medium text-slate-700 shadow-2xs">
              <span className="pl-2 pr-1 text-slate-400">
                <Globe className="w-3.5 h-3.5" />
              </span>
              <select
                id="language-select"
                value={currentLang}
                onChange={(e) => onLanguageChange(e.target.value as Language)}
                className="py-1.5 pr-2.5 pl-0.5 bg-transparent border-0 text-xs font-medium text-slate-800 focus:outline-none cursor-pointer"
              >
                {(['en', 'te', 'ta', 'hi'] as Language[]).map((lang) => (
                  <option key={lang} value={lang}>
                    {languageLabels[lang].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Architecture Roadmap Button */}
          <button
            onClick={onOpenArchitecture}
            className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 border border-slate-200 rounded-lg transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
            title="Technical Architecture & Native Roadmap"
            aria-label="View Technical Architecture"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
