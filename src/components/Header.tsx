import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Users, 
  LogOut, 
  Radio, 
  Tv, 
  FileText,
  Smartphone,
  ChevronDown,
  Volume2,
  BarChart3,
  Bell,
  Sliders,
  Download,
  KeyRound,
  Layers,
  Building2,
  CalendarCheck
} from 'lucide-react';
import { User, School } from '../types';

interface HeaderProps {
  currentUser: User | null;
  school: School;
  allUsers: User[];
  demoUsers?: User[];
  currentRoleView: string;
  setCurrentRoleView: (subView: string) => void;
  systemMode: 'DEMO' | 'PRODUCTION';
  onLogout: () => void;
  onResetDemo: () => void;
  onOpenKiosk: () => void;
  onOpenAudioScreen: () => void;
  onOpenPwaGuide: () => void;
  unreadNotifsCount: number;
  onOpenNotifications: () => void;
  onSwitchUser?: (userId: string) => void;
  isSyncing: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  school,
  allUsers,
  demoUsers = [],
  currentRoleView,
  setCurrentRoleView,
  systemMode,
  onLogout,
  onResetDemo,
  onOpenKiosk,
  onOpenAudioScreen,
  onOpenPwaGuide,
  unreadNotifsCount,
  onOpenNotifications,
  onSwitchUser,
  isSyncing,
}) => {
  const [showSwitchDropdown, setShowSwitchDropdown] = useState(false);
  const [resetConfirming, setResetConfirming] = useState(false);

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'platform_owner':
        return <span className="bg-amber-400/20 text-amber-300 text-xs px-2.5 py-1 rounded-full font-bold border border-amber-400/40">مالك المنصة — وكالة فارس</span>;
      case 'school_admin':
        return <span className="bg-emerald-400/20 text-emerald-200 text-xs px-2.5 py-1 rounded-full font-bold border border-emerald-400/40">مشرف المدرسة</span>;
      case 'request_approver':
        return <span className="bg-cyan-400/20 text-cyan-200 text-xs px-2.5 py-1 rounded-full font-bold border border-cyan-400/40">مسؤول اعتماد الطلبات</span>;
      case 'teacher_prep':
        return <span className="bg-indigo-400/20 text-indigo-200 text-xs px-2.5 py-1 rounded-full font-bold border border-indigo-400/40">مشرف تجهيز الطلاب</span>;
      case 'gate_supervisor':
        return <span className="bg-blue-400/20 text-blue-200 text-xs px-2.5 py-1 rounded-full font-bold border border-blue-400/40">مشرف البوابة والحارس</span>;
      case 'driver_escort':
        return <span className="bg-purple-400/20 text-purple-200 text-xs px-2.5 py-1 rounded-full font-bold border border-purple-400/40">مستلم مفوض / سائق</span>;
      default:
        return <span className="bg-emerald-400/20 text-emerald-200 text-xs px-2.5 py-1 rounded-full font-bold border border-emerald-400/40">ولي أمر</span>;
    }
  };

  // Nav Items customized specifically per role (Requirement 15)
  const renderRoleNavTabs = () => {
    if (!currentUser) return null;

    let tabs: { id: string; label: string; icon?: any }[] = [];

    if (currentUser.role === 'platform_owner') {
      tabs = [
        { id: 'schools', label: 'المدارس', icon: Building2 },
        { id: 'subscriptions', label: 'الاشتراكات', icon: CalendarCheck },
        { id: 'accounts', label: 'الحسابات', icon: Users },
        { id: 'operations', label: 'التشغيل', icon: Sliders },
        { id: 'support', label: 'الدعم', icon: ShieldCheck },
        { id: 'security', label: 'الأمان', icon: KeyRound },
        { id: 'reports', label: 'التقارير العامة', icon: BarChart3 },
        { id: 'audit', label: 'سجل المنصة', icon: FileText },
      ];
    } else if (currentUser.role === 'school_admin') {
      tabs = [
        { id: 'dashboard', label: 'لوحة المدرسة', icon: Layers },
        { id: 'requests', label: 'الطلبات' },
        { id: 'students', label: 'الطلاب' },
        { id: 'accounts', label: 'الحسابات والصلاحيات' },
        { id: 'delegations', label: 'التفويضات' },
        { id: 'gates', label: 'البوابات' },
        { id: 'audio_call', label: 'شاشة النداء', icon: Volume2 },
        { id: 'reports', label: 'التقارير', icon: BarChart3 },
        { id: 'audit', label: 'سجل التدقيق', icon: FileText },
        { id: 'settings', label: 'الإعدادات' },
      ];
    } else if (currentUser.role === 'request_approver') {
      tabs = [
        { id: 'approver_queue', label: 'طلبات النداء الواردة' },
        { id: 'approver_gates', label: 'إسناد البوابات' },
        { id: 'audio_call', label: 'شاشة النداء الصوتي', icon: Volume2 },
      ];
    } else if (currentUser.role === 'teacher_prep') {
      tabs = [
        { id: 'prep_queue', label: 'طابور التجهيز' },
        { id: 'prep_students', label: 'الطلاب المطلوبون' },
        { id: 'prep_dispatched', label: 'تم التوجيه للبوابة' },
      ];
    } else if (currentUser.role === 'gate_supervisor') {
      tabs = [
        { id: 'supervisor_gate', label: 'بوابتي' },
        { id: 'supervisor_approved', label: 'الطلاب المعتمد خروجهم' },
        { id: 'supervisor_otp', label: 'التحقق الاستثنائي' },
        { id: 'supervisor_history', label: 'سجل التسليم' },
      ];
    } else if (currentUser.role === 'driver_escort') {
      tabs = [
        { id: 'driver_students', label: 'الطلاب المفوضون' },
        { id: 'driver_call', label: 'إرسال نداء' },
        { id: 'driver_requests', label: 'الطلبات' },
        { id: 'driver_delegations', label: 'التفويضات' },
        { id: 'driver_profile', label: 'الحساب' },
      ];
    } else {
      // Guardian
      tabs = [
        { id: 'guardian_home', label: 'الرئيسية' },
        { id: 'guardian_students', label: 'أبنائي' },
        { id: 'guardian_requests', label: 'طلبات الاستلام' },
        { id: 'guardian_delegates', label: 'المفوضون' },
        { id: 'guardian_notifications', label: 'الإشعارات' },
        { id: 'guardian_profile', label: 'الحساب' },
      ];
    }

    return (
      <div className="flex items-center gap-1 overflow-x-auto min-w-0 flex-1 max-w-full py-1.5 scrollbar-none">
        {tabs.map(tab => {
          const isActive =
            currentUser.role === 'school_admin'
              ? currentRoleView === tab.id ||
                (tab.id === 'requests' && currentRoleView === 'pickups') ||
                (tab.id === 'dashboard' && currentRoleView === 'registrations') ||
                (tab.id === 'settings' && currentRoleView === 'geofence')
              : currentRoleView === tab.id;
          const IconComponent = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setCurrentRoleView(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                isActive
                  ? 'bg-amber-500 text-emerald-950 shadow-md'
                  : 'text-emerald-200 hover:text-white hover:bg-emerald-900/60'
              }`}
            >
              {IconComponent && <IconComponent className="w-3.5 h-3.5" />}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <header className="bg-emerald-950 text-white shadow-xl sticky top-0 z-40 border-b border-emerald-800">
      {/* Top Primary Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative">
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 gap-y-2 py-2.5 sm:py-2 sm:min-h-16">
          
          {/* Brand & School Logo */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 max-w-full">
            <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 shadow-md flex items-center justify-center">
              <div className="w-full h-full bg-emerald-900 rounded-[10px] flex items-center justify-center text-amber-400 font-black text-lg">
                ★
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-xl font-black tracking-wide text-white shrink-0">فُرسان</span>
                <span className={`text-[10px] sm:text-[11px] px-2 py-0.5 rounded font-bold border whitespace-nowrap shrink-0 ${
                  systemMode === 'DEMO'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                }`}>
                  {systemMode === 'DEMO' ? 'بيئة تجريبية' : 'بيئة تشغيلية (Live)'}
                </span>
              </div>
              <p className="text-xs text-emerald-200/80 font-medium truncate max-w-[180px] sm:max-w-[200px] xl:max-w-xs">
                {currentUser?.role === 'platform_owner' ? 'وكالة فارس الرقمية — إدارة المنصة' : school.name}
              </p>
            </div>
          </div>

          {/* Quick External Actions */}
          <div className="flex items-center flex-wrap sm:flex-nowrap gap-1.5 sm:gap-2 ms-auto max-w-full sm:shrink-0">
            
            {/* Audio Announcement Screen Shortcut */}
            {(currentUser?.role === 'school_admin' || currentUser?.role === 'request_approver') && (
              <button
                type="button"
                onClick={onOpenAudioScreen}
                title="فتح شاشة النداء الصوتي الآلي"
                aria-label="فتح شاشة النداء الصوتي الآلي"
                className="flex items-center gap-1.5 bg-emerald-900/80 hover:bg-emerald-800 text-emerald-100 p-2 lg:px-3 lg:py-1.5 rounded-lg border border-emerald-700 text-xs font-bold transition-all shrink-0 whitespace-nowrap"
              >
                <Volume2 className="w-4 h-4 text-amber-400" />
                <span className="hidden lg:inline">النداء الصوتي</span>
              </button>
            )}

            {/* TV Kiosk Screen Shortcut */}
            {(currentUser?.role === 'school_admin' || currentUser?.role === 'platform_owner') && (
              <button
                type="button"
                onClick={onOpenKiosk}
                title="فتح شاشة الساحة والبهو الذكي"
                aria-label="فتح شاشة الساحة والبهو الذكي"
                className="flex items-center gap-1.5 bg-emerald-900/80 hover:bg-emerald-800 text-emerald-100 p-2 lg:px-3 lg:py-1.5 rounded-lg border border-emerald-700 text-xs font-bold transition-all shrink-0 whitespace-nowrap"
              >
                <Tv className="w-4 h-4 text-cyan-400" />
                <span className="hidden lg:inline">شاشة البهو</span>
              </button>
            )}

            {/* PWA Install Guide */}
            <button
              type="button"
              onClick={onOpenPwaGuide}
              title="تثبيت التطبيق على الهاتف"
              aria-label="تثبيت التطبيق على الهاتف"
              className="flex items-center gap-1.5 bg-emerald-900/60 hover:bg-emerald-800/80 text-emerald-200 hover:text-white p-2 lg:px-2.5 lg:py-1.5 rounded-lg border border-emerald-700/60 text-xs font-bold transition-all shrink-0 whitespace-nowrap"
            >
              <Smartphone className="w-4 h-4 text-amber-300" />
              <span className="hidden lg:inline">تثبيت PWA</span>
            </button>

            {/* Notifications Bell (Shown only for roles with a notifications view) */}
            {currentUser?.role === 'guardian' && (
              <button
                type="button"
                onClick={onOpenNotifications}
                className="relative p-2 rounded-lg bg-emerald-900/60 hover:bg-emerald-800 text-emerald-200 hover:text-white transition-all border border-emerald-700/60 shrink-0"
                title="التنبيهات"
                aria-label="التنبيهات"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifsCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-emerald-950 font-black text-[10px] w-4 h-4 rounded-full flex items-center justify-center shadow-sm">
                    {unreadNotifsCount}
                  </span>
                )}
              </button>
            )}

            {/* User Profile Badge & Logout */}
            {currentUser && (
              <div className="flex items-center gap-1.5 sm:gap-2 pr-1.5 sm:pr-2 border-r border-emerald-800 lg:mr-2 shrink-0">
                <div className="text-right hidden lg:block">
                  <p className="text-xs font-bold text-white leading-tight truncate max-w-[140px] xl:max-w-none">{currentUser.name}</p>
                  <div className="mt-0.5">{getRoleBadge(currentUser.role)}</div>
                </div>

                {/* Switch Demo User (Shown strictly in DEMO mode only for demo accounts) */}
                {systemMode === 'DEMO' && currentUser.isDemoAccount && onSwitchUser && (demoUsers.length > 0 || allUsers.some(u => u.isDemoAccount)) && (
                  <div className="sm:relative">
                    <button
                      type="button"
                      onClick={() => setShowSwitchDropdown(!showSwitchDropdown)}
                      className="flex items-center gap-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 px-2 lg:px-2.5 py-2 lg:py-1.5 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap"
                      title="تبديل حساب اللقاء التجريبي"
                      aria-label="تبديل حساب اللقاء التجريبي"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span className="hidden lg:inline">تبديل الحساب</span>
                      <ChevronDown className="w-3 h-3" />
                    </button>

                    {showSwitchDropdown && (
                      <div className="absolute top-full left-3 right-3 mt-1 sm:left-0 sm:right-auto sm:w-72 sm:mt-2 bg-emerald-950 border border-amber-500/40 rounded-xl shadow-2xl py-2 z-50 text-right">
                        <div className="px-3 py-1.5 border-b border-emerald-800 text-xs text-amber-400 font-bold">
                          اختر حساب العرض التجريبي:
                        </div>
                        <div className="max-h-64 overflow-y-auto">
                          {(demoUsers.length > 0 ? demoUsers : allUsers.filter(u => u.isDemoAccount)).map(u => (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => {
                                onSwitchUser(u.id);
                                setShowSwitchDropdown(false);
                              }}
                              className={`w-full text-right px-3 py-2 text-xs hover:bg-emerald-900 flex flex-col border-b border-emerald-900/50 ${
                                u.id === currentUser.id ? 'bg-emerald-900/80 font-bold text-amber-300' : 'text-emerald-100'
                              }`}
                            >
                              <span className="font-bold">{u.name}</span>
                              <span className="text-[11px] text-emerald-300/80">{u.description || u.role}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Logout Button */}
                <button
                  type="button"
                  onClick={onLogout}
                  className="p-2 rounded-lg bg-red-950/60 hover:bg-red-900/80 text-red-200 border border-red-800/60 transition-all shrink-0"
                  title="تسجيل الخروج"
                  aria-label="تسجيل الخروج"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}

          </div>

        </div>
      </div>

      {/* Role-Specific Secondary Navigation Bar (Requirement 15) */}
      <div className="bg-emerald-900/90 border-t border-emerald-800/80 px-3 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between min-w-0">
          {renderRoleNavTabs()}

          {/* Sync status indicator (only when signed in) */}
          {currentUser && (
            <div className="hidden lg:flex items-center gap-2 text-[11px] text-emerald-300/80 font-medium py-1 shrink-0">
              <span className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`}></span>
              <span>{isSyncing ? 'مزامنة حية...' : 'مزامنة السحابة نشطة'}</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
