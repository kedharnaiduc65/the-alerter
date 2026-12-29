import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Info,
  Wind,
  Droplets,
  Thermometer,
  Activity,
  Zap,
  Mountain,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import {
  Language,
  LocationData,
  WeatherData,
  DisasterAlert,
  HazardCategory,
  HazardAssessmentResult,
} from '../types/disaster';
import { HazardAssessmentService } from '../services/hazardAssessment';

interface HazardAssessmentCardProps {
  location: LocationData;
  weather: WeatherData | null;
  alerts: DisasterAlert[];
  currentLang: Language;
}

const EVALUATED_HAZARDS: { id: HazardCategory; label: string; icon: any }[] = [
  { id: 'cyclone', label: 'Cyclone / Gale', icon: Wind },
  { id: 'flood', label: 'Inundation / Flood', icon: Droplets },
  { id: 'heatwave', label: 'Heatwave', icon: Thermometer },
  { id: 'heavy_rainfall', label: 'Heavy Rainfall', icon: Droplets },
  { id: 'lightning', label: 'Thunderstorm / Lightning', icon: Zap },
  { id: 'landslide', label: 'Landslide', icon: Mountain },
  { id: 'earthquake', label: 'Seismic / Earthquake', icon: Activity },
];

export const HazardAssessmentCard: React.FC<HazardAssessmentCardProps> = ({
  location,
  weather,
  alerts,
}) => {
  const [selectedHazard, setSelectedHazard] = useState<HazardCategory>('cyclone');
  const [isExpanded, setIsExpanded] = useState(false);

  const assessment: HazardAssessmentResult = HazardAssessmentService.assessHazard(
    selectedHazard,
    location.district,
    location.state,
    weather,
    alerts
  );

  const getRiskBadge = (risk: HazardAssessmentResult['riskLevel']) => {
    switch (risk) {
      case 'CRITICAL':
        return 'bg-red-600 text-white border-red-700 animate-pulse';
      case 'HIGH':
        return 'bg-orange-500 text-white border-orange-600';
      case 'MODERATE':
        return 'bg-amber-400 text-slate-900 border-amber-500 font-bold';
      case 'LOW':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'UNKNOWN':
      default:
        return 'bg-slate-200 text-slate-700 border-slate-300';
    }
  };

  return (
    <section aria-label="Authoritative Hazard Assessment Component" className="w-full">
      <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-sky-200/90 transition-all">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 border border-indigo-100">
              <ShieldAlert className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                  Pre-Disaster Hazard Model
                </span>
                <span className="text-[10px] text-slate-400">·</span>
                <span className="text-[10px] text-slate-500 font-medium">NDMA / IMD Protocols</span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                Authoritative Hazard Assessment
              </h3>
            </div>
          </div>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Toggle details"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {/* Hazard Selector Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 no-scrollbar">
          {EVALUATED_HAZARDS.map((h) => {
            const Icon = h.icon;
            const isSelected = selectedHazard === h.id;
            return (
              <button
                key={h.id}
                onClick={() => setSelectedHazard(h.id)}
                className={`py-1.5 px-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{h.label}</span>
              </button>
            );
          })}
        </div>

        {/* Primary Assessment Status Result */}
        <div className="mt-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-bold text-slate-600">
              Assessed Area: <strong className="text-slate-900">{assessment.geographicArea}</strong>
            </span>
            <span
              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border uppercase ${getRiskBadge(
                assessment.riskLevel
              )}`}
            >
              Risk: {assessment.riskLevel}
            </span>
          </div>

          <div className="text-sm font-extrabold text-slate-900 leading-snug">
            {assessment.statusText}
          </div>

          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            {assessment.explanation}
          </p>

          {/* Special Transparency Rule for Earthquakes */}
          {selectedHazard === 'earthquake' && (
            <div className="mt-2.5 p-2 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 flex items-start gap-1.5">
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                <strong>Scientific Integrity Rule:</strong> Earthquake timings cannot be predicted by any known atmospheric or sensor metrics. No risk percentage or forecast time is ever fabricated.
              </span>
            </div>
          )}

          {/* Official Warnings Count */}
          {assessment.officialWarnings.length > 0 && (
            <div className="mt-2.5 pt-2 border-t border-slate-200/70">
              <span className="text-[10px] font-bold uppercase text-red-700 tracking-wider block mb-1">
                Official Agency Warnings Found ({assessment.officialWarnings.length})
              </span>
              <ul className="space-y-1">
                {assessment.officialWarnings.map((w, idx) => (
                  <li key={idx} className="text-xs text-slate-800 font-medium flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Expandable Technical Transparency & Limitations */}
        {isExpanded && (
          <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-[11px] text-slate-600">
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-sky-50/60 p-2 rounded-xl border border-sky-100">
                <span className="text-slate-400 block text-[10px]">Data Authority</span>
                <span className="font-bold text-slate-800">{assessment.source}</span>
              </div>
              <div className="bg-sky-50/60 p-2 rounded-xl border border-sky-100">
                <span className="text-slate-400 block text-[10px]">Model Confidence</span>
                <span className="font-bold text-slate-800 font-mono">{assessment.confidence}</span>
              </div>
            </div>

            <div className="text-[10px] text-slate-500 italic bg-slate-50 p-2 rounded-xl border border-slate-100">
              * Grounded strictly in NDMA / IMD hazard protocols. Never invents synthetic probability scores or predictive alerts without authoritative corroboration.
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
