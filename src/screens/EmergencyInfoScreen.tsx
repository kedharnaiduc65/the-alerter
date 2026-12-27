import React, { useState } from 'react';
import {
  PhoneCall,
  Shield,
  Package,
  Home as ShelterIcon,
  CheckCircle2,
  Circle,
  Users,
  MapPin,
  Search,
  BookOpen,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Flame,
  CloudRain,
  Wind,
  Sun,
  Activity,
  Layers,
  Info,
  Check,
  Volume2,
  Zap,
  Waves,
  Factory,
  Droplets,
  RotateCcw,
} from 'lucide-react';
import {
  Language,
  EmergencyContact,
  ReliefCamp,
  SurvivalKitItem,
  HazardCategory,
} from '../types/disaster';
import { translations } from '../i18n/translations';
import {
  EMERGENCY_CONTACTS,
  RELIEF_CAMPS,
} from '../data/disasterData';
import { OFFLINE_EMERGENCY_GUIDES } from '../data/emergencyGuides';
import { StorageService } from '../services/storage';
import { audioAlertService } from '../services/audioAlert';

interface EmergencyInfoScreenProps {
  currentLang: Language;
  initialTab?: 'contacts' | 'guides' | 'kit' | 'shelters';
}

export const EmergencyInfoScreen: React.FC<EmergencyInfoScreenProps> = ({
  currentLang,
  initialTab = 'contacts',
}) => {
  const t = translations[currentLang];
  const [activeTab, setActiveTab] = useState<'contacts' | 'guides' | 'kit' | 'shelters'>(initialTab);
  const [kitItems, setKitItems] = useState<SurvivalKitItem[]>(() => StorageService.getKitItems());
  const [isSirenActive, setIsSirenActive] = useState<boolean>(() => audioAlertService.isPlayingSiren());

  const handleToggleSiren = () => {
    if (isSirenActive) {
      audioAlertService.stopSiren();
      setIsSirenActive(false);
    } else {
      const started = audioAlertService.startSiren();
      if (started) {
        setIsSirenActive(true);
      } else {
        alert('Web Audio siren could not be initialized on this device.');
      }
    }
  };

  // Search & Filter States
  const [contactSearch, setContactSearch] = useState('');
  const [guideSearch, setGuideSearch] = useState('');
  const [selectedGuideHazard, setSelectedGuideHazard] = useState<HazardCategory | 'all'>('all');
  const [expandedGuideId, setExpandedGuideId] = useState<string | null>('guide-flood');
  const [selectedKitCategory, setSelectedKitCategory] = useState<SurvivalKitItem['category'] | 'all'>('all');
  const [showMythVsFact, setShowMythVsFact] = useState<boolean>(false);

  const handleToggleItem = (id: string) => {
    const updated = StorageService.toggleKitItem(id);
    setKitItems(updated);
  };

  const checkedCount = kitItems.filter((i) => i.checked).length;
  const progressPercent = Math.round((checkedCount / (kitItems.length || 1)) * 100);

  // Filter Helplines
  const filteredContacts = EMERGENCY_CONTACTS.filter((c) => {
    if (!contactSearch.trim()) return true;
    const q = contactSearch.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.organization.toLowerCase().includes(q) ||
      c.service.toLowerCase().includes(q)
    );
  });

  // Filter Guides
  const filteredGuides = OFFLINE_EMERGENCY_GUIDES.filter((g) => {
    if (selectedGuideHazard !== 'all' && g.hazard !== selectedGuideHazard) return false;
    if (guideSearch.trim()) {
      const q = guideSearch.toLowerCase();
      const matchTitle = g.title.toLowerCase().includes(q);
      const matchSubtitle = g.subtitle.toLowerCase().includes(q);
      const matchHazard = g.hazard.toLowerCase().includes(q);
      const matchRef = g.ndmaGuidelinesRef.toLowerCase().includes(q);
      const matchBefore = g.before.some((b) => b.toLowerCase().includes(q));
      const matchDuring = g.during.some((d) => d.toLowerCase().includes(q));
      const matchAfter = g.after.some((a) => a.toLowerCase().includes(q));
      const matchKitTips = g.essentialKitTips.some((k) => k.toLowerCase().includes(q));
      return (
        matchTitle ||
        matchSubtitle ||
        matchHazard ||
        matchRef ||
        matchBefore ||
        matchDuring ||
        matchAfter ||
        matchKitTips
      );
    }
    return true;
  });

  // Filter Survival Kit Items by Category
  const filteredKitItems = kitItems.filter((item) =>
    selectedKitCategory === 'all' ? true : item.category === selectedKitCategory
  );

  const hasActiveGuideFilters = selectedGuideHazard !== 'all' || guideSearch.trim().length > 0;

  const getHazardIcon = (hazard: HazardCategory) => {
    switch (hazard) {
      case 'flood':
        return <CloudRain className="w-4 h-4 text-blue-600" />;
      case 'flash_flood':
        return <CloudRain className="w-4 h-4 text-rose-600" />;
      case 'cyclone':
        return <Wind className="w-4 h-4 text-teal-600" />;
      case 'earthquake':
        return <Activity className="w-4 h-4 text-amber-600" />;
      case 'heavy_rainfall':
        return <CloudRain className="w-4 h-4 text-indigo-600" />;
      case 'landslide':
        return <Layers className="w-4 h-4 text-orange-600" />;
      case 'heatwave':
        return <Sun className="w-4 h-4 text-rose-600" />;
      case 'drought':
        return <Droplets className="w-4 h-4 text-amber-700" />;
      case 'wildfire':
        return <Flame className="w-4 h-4 text-red-600" />;
      case 'lightning':
        return <Zap className="w-4 h-4 text-yellow-600" />;
      case 'tsunami':
        return <Waves className="w-4 h-4 text-cyan-700" />;
      case 'industrial':
        return <Factory className="w-4 h-4 text-purple-700" />;
      default:
        return <Shield className="w-4 h-4 text-blue-600" />;
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Title & Segmented Navigation */}
      <div className="bg-white rounded-3xl border border-sky-200/90 p-4 sm:p-5 shadow-xs">
        <div>
          <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider mb-0.5">
            100% Offline Disaster Playbooks & Helplines
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
            {t.emergencyInfo.title}
          </h2>
          <p className="text-xs text-slate-500">
            Verified Indian emergency services, survival checklists & NDMA safety SOPs
          </p>
        </div>

        {/* 4-Tab Segmented Control */}
        <div className="mt-4 grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-2xl">
          <button
            onClick={() => setActiveTab('contacts')}
            className={`py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all min-h-[38px] ${
              activeTab === 'contacts'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Helplines
          </button>
          <button
            onClick={() => setActiveTab('guides')}
            className={`py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all min-h-[38px] ${
              activeTab === 'guides'
                ? 'bg-white text-blue-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            SOP Guides
          </button>
          <button
            onClick={() => setActiveTab('kit')}
            className={`py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all min-h-[38px] flex items-center justify-center gap-1 ${
              activeTab === 'kit'
                ? 'bg-white text-emerald-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>72h Kit</span>
            <span className="text-[10px] font-mono opacity-80">({checkedCount})</span>
          </button>
          <button
            onClick={() => setActiveTab('shelters')}
            className={`py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all min-h-[38px] ${
              activeTab === 'shelters'
                ? 'bg-white text-sky-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Shelters
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: OFFICIAL INDIAN EMERGENCY HELPLINES (11 NUMBERS)   */}
      {/* ========================================================= */}
      {activeTab === 'contacts' && (
        <div className="space-y-3">
          {/* National Unified Emergency 112 Banner */}
          <div className="p-4 bg-red-600 text-white rounded-3xl shadow-md flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
                <PhoneCall className="w-6 h-6 text-white stroke-[2.5]" />
              </div>
              <div>
                <span className="text-xs uppercase font-extrabold tracking-wider text-red-100 block">
                  All-India Unified Emergency Hotline
                </span>
                <span className="text-xl font-extrabold tracking-tight">112</span>
                <p className="text-[11px] text-red-100 mt-0.5 leading-snug">
                  Police · Fire · Medical · NDRF · Accessible without SIM or balance
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleToggleSiren}
                className={`px-3 py-2 text-xs font-black rounded-2xl shadow-xs transition-transform active:scale-95 min-h-[44px] flex items-center gap-1.5 ${
                  isSirenActive
                    ? 'bg-amber-300 text-amber-950 animate-pulse border border-amber-400'
                    : 'bg-red-800 text-white hover:bg-red-900 border border-red-500'
                }`}
                title="Acoustic Distress Siren"
              >
                <Volume2 className="w-4 h-4 stroke-[2.5]" />
                <span>{isSirenActive ? 'Silence' : 'Siren'}</span>
              </button>
              <a
                href="tel:112"
                className="px-4 py-2.5 bg-white text-red-700 hover:bg-red-50 text-xs font-extrabold rounded-2xl shadow-xs transition-transform active:scale-95 min-h-[44px] flex items-center justify-center"
              >
                Call 112
              </a>
            </div>
          </div>

          {/* Search Helpline */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={contactSearch}
              onChange={(e) => setContactSearch(e.target.value)}
              aria-label="Search emergency helplines"
              placeholder="Search by agency, number, or emergency service (e.g., NDRF, 1078, Police, Coast Guard)..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-2xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
            />
          </div>

          {/* Grid of Verified Helplines */}
          {filteredContacts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">No matching helplines found</p>
              <p className="text-xs text-slate-500">
                No emergency contact matched &ldquo;{contactSearch}&rdquo;. Try searching by number (112, 1078, 108) or agency.
              </p>
              <button
                type="button"
                onClick={() => setContactSearch('')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold rounded-xl border border-blue-200 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear search</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filteredContacts.map((contact) => (
              <div
                key={contact.id}
                className="bg-white rounded-3xl border border-sky-100 p-4 shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-extrabold text-slate-900 tracking-tight">
                      {contact.name}
                    </span>
                    <span className="text-xs font-mono font-extrabold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-xl">
                      {contact.phone}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    {contact.organization}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {contact.description}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-semibold">
                    {contact.tollFree ? 'Toll-Free 24x7' : 'Standard Helpline'}
                  </span>
                  <a
                    href={`tel:${contact.phone}`}
                    className="flex items-center gap-1 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-2xs transition-colors min-h-[34px]"
                  >
                    <PhoneCall className="w-3 h-3" />
                    <span>Dial {contact.phone}</span>
                  </a>
                </div>
              </div>
            ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: OFFLINE DISASTER SAFETY GUIDES (10 MAJOR HAZARDS) */}
      {/* ========================================================= */}
      {activeTab === 'guides' && (
        <div className="space-y-3">
          {/* Header notice */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-blue-950 flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <span>
              All {OFFLINE_EMERGENCY_GUIDES.length} disaster action guides are saved locally in app storage and available with zero network connectivity. Follow standard NDMA procedures.
            </span>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={guideSearch}
              onChange={(e) => setGuideSearch(e.target.value)}
              aria-label="Search offline disaster safety guides"
              placeholder="Search SOPs, recovery & kit tips (e.g., 'earthquake cover', 'lightning', 'ORS', 'gas leak')..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-2xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
            />
          </div>

          {/* Hazard Filter Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {[
              { id: 'all', label: 'All Hazards' },
              { id: 'flood', label: 'Floods' },
              { id: 'flash_flood', label: 'Flash Floods' },
              { id: 'cyclone', label: 'Cyclones' },
              { id: 'earthquake', label: 'Earthquakes' },
              { id: 'heavy_rainfall', label: 'Cloudbursts' },
              { id: 'landslide', label: 'Landslides' },
              { id: 'heatwave', label: 'Heatwaves' },
              { id: 'drought', label: 'Droughts' },
              { id: 'wildfire', label: 'Wildfires' },
              { id: 'lightning', label: 'Lightning' },
              { id: 'tsunami', label: 'Tsunamis' },
              { id: 'industrial', label: 'Industrial' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedGuideHazard(tab.id as HazardCategory | 'all')}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap min-h-[34px] transition-colors ${
                  selectedGuideHazard === tab.id
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Result Count & Filter Reset */}
          <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
            <span>
              Showing <strong className="text-slate-800">{filteredGuides.length}</strong> of {OFFLINE_EMERGENCY_GUIDES.length} offline guides
            </span>
            {hasActiveGuideFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedGuideHazard('all');
                  setGuideSearch('');
                }}
                className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 font-bold"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset filters</span>
              </button>
            )}
          </div>

          {/* Guides List Accordion */}
          {filteredGuides.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">No matching safety guides found</p>
              <p className="text-xs text-slate-500">
                Try a different keyword (such as &ldquo;boil water&rdquo;, &ldquo;crouch&rdquo;, &ldquo;high ground&rdquo;, or &ldquo;upwind&rdquo;) or reset the hazard filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedGuideHazard('all');
                  setGuideSearch('');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold rounded-xl border border-blue-200 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Show all {OFFLINE_EMERGENCY_GUIDES.length} guides</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredGuides.map((guide) => {
                const isExpanded = expandedGuideId === guide.id;
                const panelId = `${guide.id}-panel`;

                return (
                  <article
                    key={guide.id}
                    className="bg-white rounded-3xl border border-sky-100 shadow-xs overflow-hidden transition-all"
                  >
                    {/* Accessible Header Bar */}
                    <button
                      type="button"
                      onClick={() => setExpandedGuideId(isExpanded ? null : guide.id)}
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      className="w-full text-left p-4 sm:p-5 flex items-start justify-between cursor-pointer hover:bg-slate-50/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
                          {getHazardIcon(guide.hazard)}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                              NDMA Standard SOP
                            </span>
                            <span className="text-xs text-slate-400 capitalize">
                              {String(guide?.hazard || 'hazard').replace(/_/g, ' ')}
                            </span>
                          </div>
                          <h3 className="text-base font-extrabold text-slate-900 tracking-tight mt-0.5">
                            {guide.title}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {guide.subtitle}
                          </p>
                        </div>
                      </div>

                      <span
                        className="p-2 text-slate-400 min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
                        aria-hidden="true"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </span>
                    </button>

                    {/* Expanded Guide Content */}
                    {isExpanded && (
                      <div id={panelId} className="p-4 sm:p-5 bg-sky-50/40 border-t border-slate-100 space-y-4 text-xs">
                      {/* Severity Profile & NDMA ref */}
                      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                          Hazard Severity & Risk Profile
                        </div>
                        <p className="text-slate-700 leading-relaxed font-medium">
                          {guide.severityProfile}
                        </p>
                        <div className="mt-2 text-[10px] text-blue-700 font-mono">
                          Ref: {guide.ndmaGuidelinesRef}
                        </div>
                      </div>

                      {/* 3 Chronological Phases: Before, During, After */}
                      <div className="space-y-3">
                        {/* 1. BEFORE (Preparedness) */}
                        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5">
                          <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                            <span>1. BEFORE — Mitigation & Advance Preparedness</span>
                          </h4>
                          <ul className="space-y-1.5 text-amber-950 pl-1">
                            {guide.before.map((point, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-amber-700 font-bold shrink-0">•</span>
                                <span className="leading-relaxed">{point}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* 2. DURING (Immediate Survival Actions) */}
                        <div className="bg-rose-50/80 border border-rose-200 rounded-2xl p-3.5">
                          <h4 className="text-xs font-bold text-rose-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse" />
                            <span>2. DURING — Immediate Survival Actions & Do's/Don'ts</span>
                          </h4>
                          <ul className="space-y-1.5 text-rose-950 pl-1">
                            {guide.during.map((point, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-rose-700 font-bold shrink-0">!</span>
                                <span className="leading-relaxed font-semibold">{point}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* 3. AFTER (Recovery & Rehabilitation) */}
                        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5">
                          <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-600" />
                            <span>3. AFTER — Safe Inspection & Recovery</span>
                          </h4>
                          <ul className="space-y-1.5 text-emerald-950 pl-1">
                            {guide.after.map((point, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-emerald-700 font-bold shrink-0">✓</span>
                                <span className="leading-relaxed">{point}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Kit Packing Recommendations */}
                      {guide.essentialKitTips && guide.essentialKitTips.length > 0 && (
                        <div className="p-3 bg-white rounded-2xl border border-sky-200 text-slate-700">
                          <span className="text-[11px] font-bold text-blue-900 uppercase tracking-wider block mb-1">
                            Specific Supplies Recommended for this Hazard:
                          </span>
                          <ul className="space-y-1 text-[11px] text-slate-600">
                            {guide.essentialKitTips.map((tip, idx) => (
                              <li key={idx} className="flex items-center gap-1.5">
                                <span className="text-blue-600">→</span>
                                <span>{tip}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
            </div>
          )}

          {/* Disaster Awareness: Quick Myth vs. Fact Reference */}
          <section className="bg-white rounded-3xl border border-amber-200 shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowMythVsFact((prev) => !prev)}
              aria-expanded={showMythVsFact}
              aria-controls="myth-vs-fact-panel"
              className="w-full text-left p-4 flex items-center justify-between hover:bg-amber-50/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4 text-amber-800" />
                </div>
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                    Disaster Awareness
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Common Myths vs. Verified Facts
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    5 lifesaving misconceptions to avoid during emergencies
                  </p>
                </div>
              </div>
              <span className="p-1.5 text-slate-400 shrink-0" aria-hidden="true">
                {showMythVsFact ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </span>
            </button>

            {showMythVsFact && (
              <div
                id="myth-vs-fact-panel"
                className="p-4 pt-2 border-t border-amber-100 bg-amber-50/30 space-y-2.5 text-xs"
              >
                {[
                  {
                    hazard: 'Cyclone',
                    myth: 'When winds suddenly go calm, the cyclone is over.',
                    fact: 'That is the calm "eye" of the storm. Violent winds will resume from the opposite direction within minutes—wait for the official All Clear.',
                  },
                  {
                    hazard: 'Earthquake',
                    myth: 'Stand in a doorway or rush outdoors while the ground shakes.',
                    fact: 'Falling glass and masonry cause most injuries. Drop, Cover under sturdy furniture, and Hold On until shaking stops.',
                  },
                  {
                    hazard: 'Snakebite',
                    myth: 'Cut the wound, suck out the venom, or tie a tight tourniquet.',
                    fact: 'These worsen tissue damage. Immobilize the limb below heart level, calm the person, and transport urgently for anti-venom (call 108).',
                  },
                  {
                    hazard: 'Lightning',
                    myth: 'It is dangerous to touch someone struck by lightning.',
                    fact: 'Lightning victims carry no residual electrical charge. Call 108/112 and start Hands-Only CPR immediately if unresponsive and not breathing.',
                  },
                  {
                    hazard: 'Floods',
                    myth: 'Ankle- or knee-deep moving water is safe to cross on foot or bike.',
                    fact: 'Just 15 cm (6 in) of fast-moving water can sweep an adult off balance, and 60 cm (2 ft) can float most passenger vehicles.',
                  },
                ].map((item) => (
                  <div
                    key={item.hazard}
                    className="bg-white rounded-2xl border border-amber-100 p-3 space-y-1.5"
                  >
                    <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {item.hazard}
                    </span>
                    <p className="text-rose-800 leading-snug">
                      <span className="font-extrabold">Myth:</span> {item.myth}
                    </p>
                    <p className="text-emerald-900 leading-snug">
                      <span className="font-extrabold">Fact:</span> {item.fact}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: 72-HOUR SURVIVAL KIT CHECKLIST                    */}
      {/* ========================================================= */}
      {activeTab === 'kit' && (
        <div className="space-y-3">
          {/* Progress Card */}
          <div className="bg-white rounded-3xl border border-sky-100 p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-slate-900 mb-1.5">
              <span>{t.emergencyInfo.checklistProgress}</span>
              <span className="font-mono text-emerald-800">
                {progressPercent}% Ready ({checkedCount}/{kitItems.length})
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
              <div
                className="bg-emerald-600 h-3 rounded-full transition-all duration-300 shadow-xs"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              Check off items as you verify them in your physical bag. All checks are saved automatically to your device's persistent storage.
            </p>
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {([
              { id: 'all', label: 'All Items' },
              { id: 'water', label: 'Water' },
              { id: 'food', label: 'Food' },
              { id: 'first-aid', label: 'First-Aid' },
              { id: 'tools', label: 'Tools' },
              { id: 'documents', label: 'Documents' },
            ] as const).map((cat) => {
              const catItems =
                cat.id === 'all' ? kitItems : kitItems.filter((item) => item.category === cat.id);
              const catChecked = catItems.filter((item) => item.checked).length;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedKitCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap min-h-[34px] transition-colors flex items-center gap-1 ${
                    selectedKitCategory === cat.id
                      ? 'bg-emerald-700 text-white shadow-2xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span className="text-[10px] font-mono opacity-80">
                    ({catChecked}/{catItems.length})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Checklist Items */}
          <div className="space-y-2">
            {filteredKitItems.map((item) => (
              <div
                key={item.id}
                onClick={() => handleToggleItem(item.id)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between min-h-[56px] ${
                  item.checked
                    ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950 shadow-2xs'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <button
                    type="button"
                    className="shrink-0 text-emerald-700 p-0.5"
                    aria-label={`Toggle ${item.item}`}
                  >
                    {item.checked ? (
                      <CheckCircle2 className="w-5 h-5 fill-emerald-600 text-white" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <span
                      className={`text-xs sm:text-sm font-bold block truncate ${
                        item.checked ? 'line-through text-slate-500' : 'text-slate-900'
                      }`}
                    >
                      {item.item}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Qty: {item.quantity} · <span className="capitalize font-semibold">{item.category}</span>
                    </span>
                  </div>
                </div>

                <span className="text-[10px] uppercase font-bold text-slate-400 font-mono shrink-0">
                  {item.checked ? 'Packed' : 'Pending'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: RELIEF SHELTERS REGISTRY                          */}
      {/* ========================================================= */}
      {activeTab === 'shelters' && (
        <div className="space-y-3">
          <div className="p-3 bg-sky-50 border border-sky-200 rounded-2xl text-xs text-sky-950 flex items-start gap-2">
            <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <span>
              Shelter registry cached offline on this device. In extreme cyclones and river breaches, proceed to the nearest center following designated evacuation routes.
            </span>
          </div>

          <div className="space-y-3">
            {RELIEF_CAMPS.map((camp) => (
              <div
                key={camp.id}
                className="bg-white rounded-3xl border border-sky-100 p-4 sm:p-5 shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                      {camp.name}
                    </h3>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{camp.address}</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl whitespace-nowrap">
                    ~{camp.distanceKm} km
                  </span>
                </div>

                {/* Capacity & Occupancy Bar */}
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Shelter Capacity</span>
                    <span className="font-extrabold text-slate-900 font-mono text-sm">
                      {camp.capacity} Persons
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Current Occupancy</span>
                    <span className="font-extrabold text-emerald-800 font-mono text-sm">
                      {camp.currentOccupancy} / {camp.capacity} ({Math.round((camp.currentOccupancy / camp.capacity) * 100)}%)
                    </span>
                  </div>
                </div>

                {/* Facilities */}
                <div className="mt-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Emergency Facilities Available
                  </span>
                  <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-700">
                    {camp.facilities.map((fac, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-0.5 bg-slate-100 border border-slate-200 rounded-lg font-medium"
                      >
                        {fac}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-mono">
                    Desk: {camp.contactNumber}
                  </span>
                  <a
                    href={`tel:${camp.contactNumber}`}
                    className="flex items-center gap-1 px-3 py-1.5 bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold rounded-xl transition-colors min-h-[34px]"
                  >
                    <PhoneCall className="w-3 h-3" />
                    <span>Call Shelter Desk</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
