import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  MapPin,
  Calendar,
  Save,
  CheckCircle2,
  FileText,
  ShieldAlert,
} from 'lucide-react';
import {
  HazardCategory,
  AlertSeverity,
  DisasterAlert,
  Language,
} from '../types/disaster';
import { translations } from '../i18n/translations';

interface AddReportBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  currentDistrict: string;
  currentState: string;
  onSaveReport: (report: DisasterAlert) => void;
}

export const AddReportBottomSheet: React.FC<AddReportBottomSheetProps> = ({
  isOpen,
  onClose,
  currentLang,
  currentDistrict,
  currentState,
  onSaveReport,
}) => {
  if (!isOpen) return null;

  const t = translations[currentLang];

  const [hazard, setHazard] = useState<HazardCategory>('flood');
  const [affectedLocation, setAffectedLocation] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<AlertSeverity>('high');
  const [dateTime, setDateTime] = useState(() => new Date().toISOString().slice(0, 16));
  const [supportingInfo, setSupportingInfo] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!affectedLocation.trim()) {
      setValidationError('Please specify the affected location or landmark.');
      return;
    }
    if (!description.trim()) {
      setValidationError('Please provide a brief description of the observed hazard.');
      return;
    }

    const newReport: DisasterAlert = {
      id: `comm-report-${Date.now()}`,
      title: `[Community] ${String(hazard || 'hazard').replace(/_/g, ' ').toUpperCase()}: ${affectedLocation.trim()}`,
      hazard,
      severity,
      climateCategory: 'immediate_weather',
      locationName: affectedLocation.trim(),
      district: currentDistrict,
      state: currentState,
      timestamp: new Date().toISOString(),
      headline: description.trim(),
      description: `${description.trim()}${supportingInfo ? `\n\nSupporting Field Observations: ${supportingInfo.trim()}` : ''}`,
      dos: [
        'Proceed with extreme caution in reported vicinity.',
        'Verify local road clearance before transit.',
        'Inform neighborhood emergency wardens.',
      ],
      donts: [
        'Do not treat community observations as official evacuations without local revenue officer confirmation.',
        'Do not spread unverified hearsay.',
      ],
      issuedBy: 'Citizen Field Observation (Unverified Community Report)',
      affectedRadiusKm: 5,
      verificationStatus: 'unverified_community',
      isSaved: true,
    };

    onSaveReport(newReport);
    onClose();
  };

  const hazardsList: { id: HazardCategory; label: string }[] = [
    { id: 'flood', label: t.hazards.flood },
    { id: 'flash_flood', label: t.hazards.flash_flood },
    { id: 'cyclone', label: t.hazards.cyclone },
    { id: 'heavy_rainfall', label: t.hazards.heavy_rainfall },
    { id: 'heatwave', label: t.hazards.heatwave },
    { id: 'drought', label: t.hazards.drought },
    { id: 'landslide', label: t.hazards.landslide },
    { id: 'wildfire', label: t.hazards.wildfire },
    { id: 'earthquake', label: t.hazards.earthquake },
    { id: 'tsunami', label: t.hazards.tsunami },
    { id: 'lightning', label: t.hazards.lightning },
    { id: 'climate_risk', label: t.hazards.climate_risk },
    { id: 'industrial', label: t.hazards.industrial },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-lg max-h-[92vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Handle Bar on Mobile */}
        <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto mt-2.5 mb-1 sm:hidden" />

        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-600 text-white rounded-xl">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {t.addReport.title}
              </h3>
              <p className="text-xs text-slate-500">
                {t.addReport.subtitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Close report form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mandatory Transparency Banner */}
        <div className="mx-4 mt-3 p-3 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-950 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="text-amber-900 block font-bold">
              UNVERIFIED COMMUNITY REPORT NOTICE
            </strong>
            {t.addReport.unverifiedNotice}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
          {validationError && (
            <div className="p-2.5 bg-red-50 border border-red-200 text-red-800 rounded-xl">
              {validationError}
            </div>
          )}

          {/* Hazard Type */}
          <div>
            <label className="font-bold text-slate-800 block mb-1">
              {t.addReport.hazardType} *
            </label>
            <select
              value={hazard}
              onChange={(e) => setHazard(e.target.value as HazardCategory)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 text-xs"
            >
              {hazardsList.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.label}
                </option>
              ))}
            </select>
          </div>

          {/* Location */}
          <div>
            <label className="font-bold text-slate-800 block mb-1">
              {t.addReport.affectedLocation} *
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={affectedLocation}
                onChange={(e) => {
                  setAffectedLocation(e.target.value);
                  setValidationError(null);
                }}
                placeholder="e.g., RK Beach Road Colony, Near Fish Market Gate"
                className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                required
              />
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Default District: {currentDistrict}, {currentState}
            </span>
          </div>

          {/* Severity Segmented Selection */}
          <div>
            <label className="font-bold text-slate-800 block mb-1">
              {t.addReport.severity} *
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { id: 'low' as AlertSeverity, label: 'Low', color: 'bg-emerald-50 text-emerald-800 border-emerald-300' },
                { id: 'moderate' as AlertSeverity, label: 'Moderate', color: 'bg-yellow-50 text-yellow-800 border-yellow-300' },
                { id: 'high' as AlertSeverity, label: 'High', color: 'bg-orange-50 text-orange-800 border-orange-300' },
                { id: 'critical' as AlertSeverity, label: 'Critical', color: 'bg-red-50 text-red-800 border-red-300' },
              ].map((s) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => setSeverity(s.id)}
                  className={`py-2 text-xs font-bold rounded-xl border transition-all text-center min-h-[38px] ${
                    severity === s.id
                      ? `${s.color} ring-2 ring-blue-600 shadow-2xs font-extrabold`
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="font-bold text-slate-800 block mb-1">
              {t.addReport.description} *
            </label>
            <textarea
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setValidationError(null);
              }}
              rows={3}
              placeholder="Describe what you see: water level rising, tree fell on power line, storm surges..."
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
              required
            />
          </div>

          {/* Date and Time */}
          <div>
            <label className="font-bold text-slate-800 block mb-1">
              {t.addReport.dateTime}
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-mono"
              />
            </div>
          </div>

          {/* Optional Supporting Notes */}
          <div>
            <label className="font-bold text-slate-800 block mb-1">
              {t.addReport.supportingInfo} (Optional)
            </label>
            <input
              type="text"
              value={supportingInfo}
              onChange={(e) => setSupportingInfo(e.target.value)}
              placeholder="e.g., Water depth 2.5 ft, boat needed, 4 families stranded"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl min-h-[44px]"
            >
              {t.addReport.cancel}
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition-all min-h-[44px]"
            >
              <Save className="w-4 h-4" />
              <span>{t.addReport.saveLocally}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
