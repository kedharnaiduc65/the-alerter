import React from 'react';
import { X, CheckCircle2, AlertTriangle, Smartphone, Cpu, Radio, Shield, Code, Layers } from 'lucide-react';

interface ArchitectureModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ArchitectureModal: React.FC<ArchitectureModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-sky-100 p-5 sm:p-7">
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700">
              <Shield className="w-4 h-4 text-blue-600" />
              THE ALERTER Application Architecture
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
              Web Interactive Prototype vs. Flutter / Native Android Implementation
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-xs sm:text-sm text-slate-600">
          {/* Honest Technology Explanation */}
          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sky-950">
            <h3 className="font-bold text-sm text-sky-900 flex items-center gap-1.5 mb-1.5">
              <Smartphone className="w-4 h-4 text-blue-600" />
              Current Technology: React 19 + TypeScript Mobile Web Prototype
            </h3>
            <p className="leading-relaxed text-xs">
              This interactive environment runs a high-fidelity mobile-first frontend in modern React and TypeScript. <strong>It is not a native Android APK or compiled Flutter binary.</strong> Web browsers cannot directly access low-level Android radio daemons (such as background BLE peripheral advertising without pairing dialogs or baseband Cell Broadcasts). The domain models, UI widgets, and local data persistence have been architected specifically to map cleanly into Flutter in Phase 2.
            </p>
          </div>

          {/* Flutter Code & Architecture Mapping */}
          <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-blue-300">
              <Code className="w-4 h-4" />
              <span>Flutter / Dart 1:1 Implementation Mapping</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
              <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700">
                <strong className="text-white block font-mono">HomeScreen.tsx</strong>
                <span>Maps to Flutter <code>CustomScrollView</code> with <code>SliverAppBar</code>, flexible weather header, and <code>SliverList</code>.</span>
              </div>
              <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700">
                <strong className="text-white block font-mono">BottomNav.tsx</strong>
                <span>Maps to Flutter Material 3 <code>NavigationBar</code> with 3 <code>NavigationDestination</code> widgets.</span>
              </div>
              <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700">
                <strong className="text-white block font-mono">AddReportBottomSheet</strong>
                <span>Maps to Flutter <code>showModalBottomSheet(isScrollControlled: true)</code> with local form validation.</span>
              </div>
              <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700">
                <strong className="text-white block font-mono">StorageService.ts</strong>
                <span>Maps to Flutter <code>Hive</code> or <code>Isar</code> on-device NoSQL database for offline speed.</span>
              </div>
            </div>
          </div>

          {/* Phase 2 Native Android Requirements */}
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-sm text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Required Native Android Plugins in Phase 2</span>
            </div>
            <ul className="space-y-2 text-xs text-amber-900 pl-2">
              <li className="flex items-start gap-1.5">
                <Radio className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                <span><strong>Bluetooth Low Energy (BLE) Mesh:</strong> Android <code>Nearby Connections API</code> (P2P cluster/star topology) for background phone-to-phone advertising without cellular towers.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                <span><strong>On-Device Local SLM:</strong> Google MediaPipe LLM Inference with Gemma 2B running entirely on the smartphone NPU.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                <span><strong>Cell Broadcast Service (CBS):</strong> Android <code>BroadcastReceiver</code> for NDMA emergency alerts broadcast over cellular control channels (Layer 2).</span>
              </li>
            </ul>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={onClose}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors shadow-xs min-h-[44px]"
            >
              Continue Reviewing UI/UX
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
