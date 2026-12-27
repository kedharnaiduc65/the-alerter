import React from 'react';
import {
  X,
  Home,
  Bell,
  CloudLightning,
  Radio,
  BookOpen,
  Bot,
  User,
  Info,
  Globe,
  Shield,
  MapPin,
  ChevronRight,
  Download,
} from 'lucide-react';
import { Language, LocationData } from '../types/disaster';
import { translations } from '../i18n/translations';

interface DrawerMenuProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  onLanguageChange: (lang: Language) => void;
  location: LocationData;
  onNavigate: (destination: string) => void;
  onOpenArchitecture: () => void;
}

export const DrawerMenu: React.FC<DrawerMenuProps> = ({
  isOpen,
  onClose,
  currentLang,
  onLanguageChange,
  location,
  onNavigate,
  onOpenArchitecture,
}) => {
  if (!isOpen) return null;

  const t = translations[currentLang];

  const menuItems = [
    { id: 'home', label: t.nav.home, icon: Home, badge: '' },
    { id: 'alerts', label: t.nav.alerts, icon: Bell, badge: 'Live' },
    { id: 'climate', label: t.nav.climateAlerts, icon: CloudLightning, badge: 'New' },
    { id: 'communication', label: t.nav.communication, icon: Radio, badge: 'P2P' },
    { id: 'emergency', label: t.nav.emergencyInfo, icon: BookOpen, badge: '112' },
    { id: 'assistant', label: t.nav.assistant, icon: Bot, badge: 'Offline' },
    { id: 'profile', label: t.nav.profile, icon: User, badge: '' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity"
      />

      {/* Drawer Panel */}
      <div className="relative w-72 max-w-[85vw] h-full bg-white shadow-2xl z-10 flex flex-col justify-between overflow-y-auto">
        <div>
          {/* Drawer Header with App Identity */}
          <div className="p-5 bg-gradient-to-b from-sky-100 to-sky-50 border-b border-sky-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                  <Shield className="w-5 h-5 text-sky-100" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 tracking-tight leading-none">
                    THE ALERTER
                  </h2>
                  <span className="text-[10px] font-bold text-blue-700 tracking-wider">
                    INDIA EDITION
                  </span>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/80 transition-colors"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-[11px] font-semibold text-slate-600">
              {t.tagline}
            </p>

            {/* Current District Tag */}
            <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-700 bg-white/80 py-1.5 px-2.5 rounded-lg border border-sky-200/80">
              <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="font-semibold truncate">{location.district}, {location.state}</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-slate-700 hover:bg-sky-50 hover:text-blue-800 transition-colors min-h-[44px]"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-slate-500" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Drawer Footer with Language & Architecture */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 space-y-3">
          {/* Language Selector */}
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              <Globe className="w-3.5 h-3.5" />
              <span>Language / భాష / மொழி / भाषा</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs font-medium">
              {[
                { id: 'en' as Language, label: 'English' },
                { id: 'te' as Language, label: 'తెలుగు' },
                { id: 'ta' as Language, label: 'தமிழ்' },
                { id: 'hi' as Language, label: 'हिंदी' },
              ].map((l) => (
                <button
                  key={l.id}
                  onClick={() => onLanguageChange(l.id)}
                  className={`py-1.5 px-2 rounded-lg text-center transition-colors text-xs ${
                    currentLang === l.id
                      ? 'bg-blue-600 text-white font-bold shadow-2xs'
                      : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {/* Flutter Architecture Roadmap Button */}
          <button
            onClick={() => {
              onOpenArchitecture();
              onClose();
            }}
            className="w-full py-2 px-3 bg-white hover:bg-sky-50 text-blue-800 border border-blue-200 rounded-xl text-xs font-bold flex items-center justify-between transition-colors shadow-2xs"
          >
            <div className="flex items-center gap-1.5">
              <Info className="w-4 h-4 text-blue-600" />
              <span>Flutter Architecture Roadmap</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {/* Download Full Source Code ZIP */}
          <a
            href="/the_alerter_source_code.zip"
            download="the_alerter_source_code.zip"
            className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-between transition-colors shadow-xs"
          >
            <div className="flex items-center gap-1.5">
              <Download className="w-4 h-4 text-white" />
              <span>Download Project ZIP</span>
            </div>
            <span className="text-[10px] bg-emerald-700/80 px-1.5 py-0.5 rounded font-mono">18 MB</span>
          </a>
        </div>
      </div>
    </div>
  );
};
