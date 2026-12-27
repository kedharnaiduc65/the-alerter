import React, { useState, useEffect } from 'react';
import { Wifi, BatteryMedium, Signal } from 'lucide-react';

export const AndroidStatusBar: React.FC = () => {
  const [timeString, setTimeString] = useState('09:41');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full select-none">
      {/* Subtle National Tricolour Micro-Strip (Saffron, White, Green) */}
      <div className="h-0.5 w-full flex">
        <div className="h-full w-1/3 bg-[#f97316]" />
        <div className="h-full w-1/3 bg-white" />
        <div className="h-full w-1/3 bg-[#16a34a]" />
      </div>

      {/* Android Status Bar Safe Area */}
      <div className="flex items-center justify-between px-5 pt-2 pb-1 text-slate-700 text-xs font-semibold tracking-tight">
        {/* Left: Clock */}
        <span className="font-mono text-[11px] font-bold text-slate-800">{timeString}</span>

        {/* Right: Cellular, Wi-Fi, Battery */}
        <div className="flex items-center gap-1.5 text-slate-600">
          <Signal className="w-3.5 h-3.5" />
          <Wifi className="w-3.5 h-3.5" />
          <span className="text-[10px] font-mono font-bold">84%</span>
          <BatteryMedium className="w-4 h-4 text-slate-700" />
        </div>
      </div>
    </div>
  );
};
