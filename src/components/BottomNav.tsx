import React from 'react';
import { Home, AlertTriangle, Bot, Radio, User } from 'lucide-react';
import { Language } from '../types/disaster';
import { translations } from '../i18n/translations';

export type MainMobileTab = 'home' | 'alerts' | 'assistant' | 'communication' | 'profile';

interface BottomNavProps {
  activeTab: MainMobileTab;
  onTabChange: (tab: MainMobileTab) => void;
  currentLang: Language;
  unreadAlertCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,
  currentLang,
  unreadAlertCount,
}) => {
  const t = translations[currentLang] || translations.en;

  const tabs: { id: MainMobileTab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'home', label: t.nav.home || 'Home', icon: Home },
    { id: 'alerts', label: t.nav.alerts || 'Alerts', icon: AlertTriangle, badge: unreadAlertCount },
    { id: 'assistant', label: t.nav.assistant || 'Assistant', icon: Bot },
    { id: 'communication', label: 'CHAT', icon: Radio },
    { id: 'profile', label: t.nav.profile || 'Profile', icon: User },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 px-2 pb-2 pt-1 pointer-events-none select-none"
      aria-label="Mobile Bottom Navigation"
    >
      <div className="max-w-md mx-auto bg-white/95 backdrop-blur-md rounded-3xl shadow-xl border border-sky-100/90 pointer-events-auto">
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-col items-center justify-center h-full w-full relative transition-all active:scale-95 ${
                  isActive
                    ? 'text-blue-700 font-bold'
                    : 'text-slate-500 hover:text-slate-800 font-medium'
                }`}
              >
                <div
                  className={`p-1.5 rounded-2xl transition-all relative ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-white">
                      {tab.badge > 9 ? '9+' : tab.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] tracking-tight mt-0.5 truncate max-w-[64px]">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
