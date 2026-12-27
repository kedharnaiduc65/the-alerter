import React from 'react';
import { X, Bell, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { AppNotification, AlertSeverity } from '../types/disaster';

interface NotificationHistorySheetProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onMarkAsRead: (id: string) => void;
  onSelectAlertById: (alertId: string) => void;
}

export const NotificationHistorySheet: React.FC<NotificationHistorySheetProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAsRead,
  onSelectAlertById,
}) => {
  if (!isOpen) return null;

  const getSeverityBadge = (severity: AlertSeverity) => {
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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/50 backdrop-blur-xs">
      <div className="w-full max-w-lg max-h-[85vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 text-blue-700 rounded-xl">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Disaster Broadcast Notifications
              </h3>
              <p className="text-xs text-slate-500">
                Official Early Warning Dispatch Feed
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Close notifications"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => {
                onMarkAsRead(notif.id);
                if (notif.alertId) {
                  onSelectAlertById(notif.alertId);
                  onClose();
                }
              }}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                notif.read
                  ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  : 'bg-sky-50/70 border-sky-300 text-slate-900 shadow-2xs'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${getSeverityBadge(notif.severity)}`}>
                  {notif.severity}
                </span>
                <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                  <Clock className="w-3 h-3" />
                  {notif.timestamp}
                </span>
              </div>

              <h4 className="text-xs font-bold text-slate-900 mt-1">
                {notif.title}
              </h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {notif.message}
              </p>

              {notif.alertId && (
                <div className="mt-2 text-[11px] text-blue-700 font-semibold flex items-center gap-1">
                  <span>View Full Protocol</span>
                  <span>→</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 text-center text-xs text-slate-500">
          Broadcast alerts cached offline for disaster emergencies
        </div>
      </div>
    </div>
  );
};
