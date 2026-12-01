import React from 'react';
import { AlertTriangle, Compass, ShieldAlert, Sparkles } from 'lucide-react';
import { School, User } from '../types';

interface MeetingBannerProps {
  school: School;
  currentUser: User | null;
  onToggleMeetingMode?: () => void;
}

export const MeetingBanner: React.FC<MeetingBannerProps> = ({
  school,
  currentUser,
  onToggleMeetingMode,
}) => {
  const isManager = currentUser?.role === 'school_admin' || currentUser?.role === 'platform_owner';

  if (!isManager) {
    return null;
  }

  return (
    <div className="bg-slate-900 border-b border-slate-800 text-slate-100 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-2">
          
          {/* Simulation Notice */}
          <div className="flex items-center gap-2">
            {school.meetingSimulationMode ? (
              <span className="flex items-center gap-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-1 rounded-md font-bold">
                <Compass className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
                محاكاة النطاق الجغرافي للعرض فقط
              </span>
            ) : (
              <span className="flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-md font-bold">
                <Compass className="w-3.5 h-3.5 text-emerald-400" />
                النطاق الجغرافي الحقيقي مفعّل ({school.geofenceRadiusMeters}م)
              </span>
            )}

            <span className="text-slate-300 hidden sm:inline">
              {school.meetingSimulationMode
                ? 'يسمح للحضور بإرسال طلبات النداء في الاجتماع دون اشتراط التواجد الميداني عند بوابة المدرسة.'
                : 'يُشترط التواجد الفعلي ضمن نصف القطر المحدد لفتح زر النداء.'}
            </span>
          </div>

          {/* Right side: Demo Badge & Manager Toggle */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 bg-slate-800/80 px-2.5 py-0.5 rounded border border-slate-700">
              <ShieldAlert className="w-3 h-3 text-amber-400" />
              بيانات تجريبية وهمية (DEMO)
            </span>

            {isManager && onToggleMeetingMode && (
              <button
                onClick={onToggleMeetingMode}
                className={`text-[11px] font-bold px-2.5 py-1 rounded transition flex items-center gap-1 ${
                  school.meetingSimulationMode
                    ? 'bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/50'
                    : 'bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-500/50'
                }`}
              >
                {school.meetingSimulationMode ? 'إيقاف وضع اللقاء' : 'تفعيل وضع اللقاء'}
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
