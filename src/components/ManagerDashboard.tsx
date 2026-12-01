import React, { useEffect, useState } from 'react';
import { 
  Users, 
  Car, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ShieldCheck, 
  MapPin, 
  RefreshCw, 
  Key, 
  Settings, 
  FileText, 
  UserCheck, 
  UserX, 
  Lock, 
  Compass, 
  ArrowRight,
  Sparkles,
  Search,
  ExternalLink,
  Upload
} from 'lucide-react';
import { 
  School, 
  User, 
  Student, 
  PickupRequest, 
  RegistrationRequest, 
  AuditLog, 
  DemoSession,
  Delegation
} from '../types';

type ManagerSection = 'pickups' | 'registrations' | 'delegations' | 'accounts' | 'geofence' | 'audit';

function mapExternalTabToManagerSection(tab?: string): ManagerSection {
  switch (tab) {
    case 'requests':
    case 'pickups':
    case 'dashboard':
      return 'pickups';
    case 'registrations':
      return 'registrations';
    case 'delegations':
      return 'delegations';
    case 'accounts':
      return 'accounts';
    case 'gates':
    case 'settings':
    case 'geofence':
      return 'geofence';
    case 'audit':
      return 'audit';
    default:
      return 'pickups';
  }
}

interface ManagerDashboardProps {
  school: School;
  currentUser: User;
  allUsers: User[];
  students: Student[];
  registrationRequests: RegistrationRequest[];
  pickupRequests: PickupRequest[];
  delegations?: Delegation[];
  auditLogs: AuditLog[];
  demoSession: DemoSession;
  activeTab?: string;
  onTabChange?: (tab: ManagerSection) => void;
  onReviewRegistration: (requestId: string, action: 'approve' | 'reject', reason?: string) => Promise<void>;
  onReviewDelegation?: (delegationId: string, action: 'approve' | 'reject', reason?: string) => Promise<void>;
  onRevokeDelegation?: (delegationId: string) => Promise<void>;
  onUpdatePickupStage: (requestId: string, stage: string, reason?: string) => Promise<void>;
  onVerifyOtp: (requestId: string, otp: string) => Promise<void>;
  onToggleMeetingMode: () => Promise<void>;
  onUpdateGeofence: (radius: number) => Promise<void>;
  onUpdateAccount: (targetUserId: string, action: any, newPwd?: string, days?: number) => Promise<void>;
  onResetDemo: () => Promise<void>;
  onOpenStudentImport?: () => void;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  school,
  currentUser,
  allUsers,
  students,
  registrationRequests,
  pickupRequests,
  delegations = [],
  auditLogs,
  demoSession,
  activeTab: externalActiveTab,
  onTabChange,
  onReviewRegistration,
  onReviewDelegation,
  onRevokeDelegation,
  onUpdatePickupStage,
  onVerifyOtp,
  onToggleMeetingMode,
  onUpdateGeofence,
  onUpdateAccount,
  onResetDemo,
  onOpenStudentImport,
}) => {
  const [internalTab, setInternalTab] = useState<ManagerSection>(() => mapExternalTabToManagerSection(externalActiveTab));
  const [selectedOtpRequest, setSelectedOtpRequest] = useState<PickupRequest | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [geofenceDraft, setGeofenceDraft] = useState<string>(() =>
    String(school.geofenceRadiusMeters)
  );
  const [geofenceError, setGeofenceError] = useState<string | null>(null);
  const [geofenceSaving, setGeofenceSaving] = useState(false);

  useEffect(() => {
    if (externalActiveTab) {
      setInternalTab(mapExternalTabToManagerSection(externalActiveTab));
    }
  }, [externalActiveTab]);

  useEffect(() => {
    setGeofenceDraft(String(school.geofenceRadiusMeters));
    setGeofenceError(null);
  }, [school.geofenceRadiusMeters]);

  const activeTab: ManagerSection = externalActiveTab
    ? mapExternalTabToManagerSection(externalActiveTab)
    : internalTab;

  const setActiveTab = (tab: ManagerSection) => {
    setInternalTab(tab);
    if (onTabChange) {
      onTabChange(tab);
    }
  };

  // Counters
  const pendingRegCount = registrationRequests.filter(r => r.status === 'pending').length;
  const pendingDelCount = delegations.filter(d => d.status === 'pending_approval').length;
  const activePickups = pickupRequests.filter(r => ['pending_approval', 'accepted', 'preparing_student', 'heading_to_gate', 'ready_at_gate', 'verified'].includes(r.status));
  const readyAtGateCount = pickupRequests.filter(r => r.status === 'ready_at_gate').length;
  const deliveredCount = pickupRequests.filter(r => r.status === 'delivered').length;

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOtpRequest || !otpInput) return;
    setOtpError(null);
    setActionLoading(true);
    try {
      await onVerifyOtp(selectedOtpRequest.id, otpInput);
      setSelectedOtpRequest(null);
      setOtpInput('');
    } catch (err: any) {
      setOtpError(err.message || 'رمز OTP غير صحيح');
    } finally {
      setActionLoading(false);
    }
  };

  const trimmedGeofence = geofenceDraft.trim();
  const isGeofenceInt = /^\d+$/.test(trimmedGeofence);
  const parsedGeofence = isGeofenceInt ? Number(trimmedGeofence) : NaN;
  const isGeofenceValid =
    isGeofenceInt && Number.isInteger(parsedGeofence) && parsedGeofence >= 50 && parsedGeofence <= 5000;
  const isGeofenceUnchanged =
    isGeofenceValid && parsedGeofence === school.geofenceRadiusMeters;
  const sliderGeofenceValue = isGeofenceInt
    ? Math.min(5000, Math.max(50, parsedGeofence))
    : Math.min(5000, Math.max(50, school.geofenceRadiusMeters));

  const formatGeofenceKm = (meters: number): string =>
    Number((meters / 1000).toFixed(3)).toString();

  const handleSaveGeofence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedGeofence) {
      setGeofenceError('يرجى إدخال المسافة بالأمتار (من 50 إلى 5000 م).');
      return;
    }
    if (!isGeofenceInt) {
      setGeofenceError('يرجى إدخال عدد صحيح بدون كسور أو رموز.');
      return;
    }
    if (parsedGeofence < 50 || parsedGeofence > 5000) {
      setGeofenceError('يجب أن تكون المسافة بين 50 و 5000 متر.');
      return;
    }
    if (parsedGeofence === school.geofenceRadiusMeters) {
      return;
    }
    setGeofenceError(null);
    setGeofenceSaving(true);
    try {
      await onUpdateGeofence(parsedGeofence);
    } catch (err: any) {
      setGeofenceError(err?.message || 'تعذر حفظ مسافة النطاق الجغرافي.');
    } finally {
      setGeofenceSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Pending Registrations */}
        <div 
          onClick={() => setActiveTab('registrations')}
          className={`p-4 sm:p-5 rounded-2xl bg-white border transition cursor-pointer ${
            pendingRegCount > 0 ? 'border-amber-400 shadow-md ring-1 ring-amber-400' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">حسابات بانتظار الاعتماد</span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-slate-900">
            {pendingRegCount}
          </div>
          <p className="text-[11px] text-amber-700 mt-1 font-medium">
            {pendingRegCount > 0 ? 'يتطلب موافقة فورية' : 'جميع الحسابات معتمدة'}
          </p>
        </div>

        {/* Active Calls */}
        <div 
          onClick={() => setActiveTab('pickups')}
          className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 transition cursor-pointer hover:border-emerald-500"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">طلبات النداء النشطة</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <Car className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-slate-900">
            {activePickups.length}
          </div>
          <p className="text-[11px] text-emerald-700 mt-1 font-medium">
            أولياء أمور في مرحلة الاستلام
          </p>
        </div>

        {/* Ready at Gate */}
        <div 
          onClick={() => setActiveTab('pickups')}
          className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 transition cursor-pointer hover:border-amber-500"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">جاهزون عند البوابة</span>
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-slate-900">
            {readyAtGateCount}
          </div>
          <p className="text-[11px] text-blue-700 mt-1 font-medium">
            بانتظار التحقق من OTP والتسليم
          </p>
        </div>

        {/* Completed Deliveries */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">تم تسليمهم اليوم</span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-slate-900">
            {deliveredCount}
          </div>
          <p className="text-[11px] text-slate-500 mt-1 font-medium">
            استلام موثق بسجل تدقيق كامل
          </p>
        </div>

      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200 text-xs font-bold">
        
        <button
          onClick={() => setActiveTab('pickups')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shrink-0 ${
            activeTab === 'pickups'
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Car className="w-4 h-4" />
          <span>طلبات النداء والاستلام الحية ({activePickups.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('registrations')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shrink-0 ${
            activeTab === 'registrations'
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>طلبات الاعتماد والتسجيل ({pendingRegCount})</span>
          {pendingRegCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('delegations')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shrink-0 ${
            activeTab === 'delegations'
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>اعتماد التفويضات ({pendingDelCount})</span>
          {pendingDelCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('accounts')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shrink-0 ${
            activeTab === 'accounts'
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>إدارة الحسابات ({allUsers.filter(u => u.role !== 'school_admin').length})</span>
        </button>

        <button
          onClick={() => setActiveTab('geofence')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shrink-0 ${
            activeTab === 'geofence'
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>النطاق الجغرافي ووضع اللقاء</span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shrink-0 ${
            activeTab === 'audit'
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>سجل التدقيق ({auditLogs.length})</span>
        </button>

      </div>

      {/* --- TAB 1: LIVE PICKUP CALLS BOARD --- */}
      {activeTab === 'pickups' && (
        <div className="space-y-4">
          
          {currentUser.role === 'school_admin' && onOpenStudentImport && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-800 text-amber-300 flex items-center justify-center shrink-0 shadow-sm">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">استيراد الطلاب</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    ارفع ملف CSV لإضافة الطلاب دفعة واحدة
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenStudentImport}
                className="px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm shrink-0 w-full sm:w-auto"
              >
                <Upload className="w-4 h-4 text-amber-300" />
                <span>فتح استيراد الطلاب</span>
              </button>
            </div>
          )}

          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-sm">
              طلبات النداء المعروضة لحظيًا من أجهزة الحضور
            </h3>
            <span className="text-xs text-slate-500">
              تتحدث الشاشة تلقائيًا عبر البث المباشر (SSE)
            </span>
          </div>

          {activePickups.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
              <Car className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="font-bold text-slate-700 text-base">لا توجد طلبات نداء نشطة حاليًا</p>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                عند قيام ولي أمر أو سائق بإرسال طلب نداء من هاتفه، سيظهر الطلب هنا فورًا وبشكل فوري دون الحاجة لتحديث الصفحة.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activePickups.map(pr => {
                const needsOtp = Boolean(pr.exceptionalOtp?.required && !pr.exceptionalOtp.verified);

                return (
                  <div key={pr.id} className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
                    
                    <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                            {pr.code}
                          </span>
                          <span className="font-bold text-sm text-slate-900">{pr.requesterName}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {pr.requesterPhone} • {pr.requesterRole === 'driver_escort' ? 'سائق/مفوض' : 'ولي أمر'}
                        </p>
                      </div>

                      {/* Status Tag */}
                      <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                        pr.status === 'pending_approval'
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : pr.status === 'ready_at_gate'
                          ? 'bg-purple-100 text-purple-900 border border-purple-300 animate-pulse'
                          : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      }`}>
                        {pr.status === 'pending_approval' && 'بانتظار اعتماد المدرسة'}
                        {pr.status === 'accepted' && 'تم القبول (معتمد)'}
                        {pr.status === 'preparing_student' && 'جاري تجهيز الطلاب بالفصل'}
                        {pr.status === 'heading_to_gate' && 'الطلاب في طريقهم للبوابة'}
                        {pr.status === 'ready_at_gate' && 'الطلاب عند البوابة'}
                        {pr.status === 'verified' && 'تم التحقق من OTP'}
                      </span>
                    </div>

                    {/* Students List */}
                    <div>
                      <p className="text-[11px] font-bold text-slate-500 mb-1.5">الطلاب المطلوب استلامهم:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {pr.studentsData?.map(st => (
                          <div key={st.id} className="bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-800">
                            <span className="font-bold">{st.name}</span>
                            <span className="text-[10px] text-slate-500 mr-1">({st.grade})</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action Controls */}
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      
                      {pr.status === 'pending_approval' && (
                        <button
                          onClick={() => onUpdatePickupStage(pr.id, 'accepted')}
                          className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>قبول النداء والتحويل للتجهيز</span>
                        </button>
                      )}

                      {pr.status === 'accepted' && (
                        <button
                          onClick={() => onUpdatePickupStage(pr.id, 'preparing_student')}
                          className="bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1.5"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>تأكيد تجهيز الطلاب في الفصل</span>
                        </button>
                      )}

                      {(pr.status === 'preparing_student' || pr.status === 'heading_to_gate') && (
                        <button
                          onClick={() => onUpdatePickupStage(pr.id, 'ready_at_gate')}
                          className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1.5"
                        >
                          <Car className="w-3.5 h-3.5" />
                          <span>إعلان الطلاب عند البوابة</span>
                        </button>
                      )}

                      {/* Verify OTP Button (Only when exceptional OTP is required and unverified) */}
                      {needsOtp && ['accepted', 'preparing_student', 'heading_to_gate', 'ready_at_gate'].includes(pr.status) && (
                        <button
                          onClick={() => {
                            setSelectedOtpRequest(pr);
                            setOtpInput('');
                            setOtpError(null);
                          }}
                          className="bg-purple-800 hover:bg-purple-900 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-sm"
                        >
                          <Key className="w-3.5 h-3.5 text-amber-300" />
                          <span>التحقق من OTP والتسليم</span>
                        </button>
                      )}

                      {/* Direct Delivery Button (When OTP is not required or already verified) */}
                      {!needsOtp && ['ready_at_gate', 'verified'].includes(pr.status) && (
                        <button
                          onClick={() => onUpdatePickupStage(pr.id, 'delivered')}
                          className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-sm"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
                          <span>تأكيد التسليم النهائي</span>
                        </button>
                      )}

                      <button
                        onClick={() => onUpdatePickupStage(pr.id, 'cancelled', 'إلغاء من قبل إدارة المدرسة')}
                        className="text-red-600 hover:bg-red-50 text-xs px-2.5 py-1.5 rounded-lg transition"
                      >
                        إلغاء النداء
                      </button>

                    </div>

                  </div>
                );
              })}
            </div>
          )}

          {/* Delivered history preview */}
          {deliveredCount > 0 && (
            <div className="mt-6 pt-6 border-t border-slate-200">
              <h4 className="text-xs font-bold text-slate-500 mb-3">سجل الاستلام المكتمل اليوم:</h4>
              <div className="space-y-2">
                {pickupRequests.filter(r => r.status === 'delivered').slice(0, 5).map(r => (
                  <div key={r.id} className="bg-white p-3 rounded-2xl border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-800">{r.requesterName}</span>
                      <span className="text-slate-400 mx-2">•</span>
                      <span className="text-slate-500 font-mono">{r.code}</span>
                      <span className="text-slate-400 mx-2">•</span>
                      <span className="text-slate-600">{r.studentsData?.map(s => s.name).join('، ')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">
                        تم التسليم
                      </span>
                      <span className="text-slate-400 font-mono text-[10px]">
                        {new Date(r.deliveredAt || r.createdAt).toLocaleTimeString('ar-SA')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

      {/* --- TAB 2: PENDING REGISTRATION APPROVALS --- */}
      {activeTab === 'registrations' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              طلبات الاعتماد وربط الطلاب الجديدة
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              لا يمكن لولي الأمر أو السائق رؤية بيانات الطلاب أو إرسال النداء إلا بعد اعتمادك الصريح للطلب
            </p>
          </div>

          {registrationRequests.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              لا توجد طلبات تسجيل معلقة حاليًا
            </div>
          ) : (
            <div className="space-y-3">
              {registrationRequests.map(req => {
                const userObj = allUsers.find(u => u.id === req.userId);
                const reqStudents = students.filter(s => req.studentIds.includes(s.id));

                return (
                  <div 
                    key={req.id} 
                    className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                      req.status === 'pending' ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{req.userName}</span>
                        <span className="text-xs font-mono bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-700">
                          {req.nationalIdDemo}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {req.userPhone}
                        </span>
                      </div>

                      <div className="mt-2 text-xs text-slate-600">
                        <span className="font-bold text-slate-700">الطلاب المطلوب ربطهم: </span>
                        {reqStudents.length > 0 ? (
                          <span>{reqStudents.map(s => `${s.name} (${s.grade})`).join('، ')}</span>
                        ) : (
                          <span>(طالب تجريبي مرتبط بالحساب)</span>
                        )}
                      </div>

                      <p className="text-[10px] text-slate-400 mt-1">
                        تاريخ الطلب: {new Date(req.requestedAt).toLocaleTimeString('ar-SA')}
                      </p>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                      {req.status === 'pending' ? (
                        <>
                          <button
                            onClick={() => onReviewRegistration(req.id, 'approve')}
                            className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs px-4 py-2 rounded-xl transition flex items-center gap-1 shadow-sm"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>اعتماد الحساب والربط</span>
                          </button>
                          <button
                            onClick={() => onReviewRegistration(req.id, 'reject', 'البيانات المدخلة غير مطابقة لسجلات المدرسة')}
                            className="bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs px-3 py-2 rounded-xl transition border border-red-200"
                          >
                            رفض الطلب
                          </button>
                        </>
                      ) : req.status === 'approved' ? (
                        <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          تم الاعتماد
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-red-800 bg-red-100 px-3 py-1 rounded-full">
                          مرفوض
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* --- TAB 2B: DELEGATIONS APPROVAL & MANAGEMENT --- */}
      {activeTab === 'delegations' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              اعتماد ومتابعة تفويضات المستلمين ({delegations.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              يبدأ كل تفويض جديد بحالة «بانتظار اعتماد المدرسة»، وبعد الاعتماد يظهر حساب المفوض ويتمكن من استلام الطلاب المحددين فقط.
            </p>
          </div>

          {delegations.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              لا توجد تفويضات مسجلة في المدرسة حالياً.
            </div>
          ) : (
            <div className="space-y-3">
              {delegations.map(del => {
                const covered = students.filter(s => del.studentIds.includes(s.id));
                return (
                  <div
                    key={del.id}
                    className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                      del.status === 'pending_approval'
                        ? 'border-amber-300 bg-amber-50/40'
                        : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="space-y-1 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{del.delegateName}</span>
                        <span className="text-slate-500">({del.relationship})</span>
                        <span className="font-mono bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-700">
                          {del.delegatePhone}
                        </span>
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          del.status === 'pending_approval'
                            ? 'bg-amber-100 text-amber-900'
                            : del.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : del.status === 'consumed'
                            ? 'bg-slate-200 text-slate-800'
                            : del.status === 'rejected'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-zinc-100 text-zinc-600'
                        }`}>
                          {del.status === 'pending_approval' && 'بانتظار اعتماد المدرسة'}
                          {del.status === 'active' && 'سارٍ ومعتمد'}
                          {del.status === 'consumed' && 'مستهلك (تم الاستلام)'}
                          {del.status === 'rejected' && 'مرفوض'}
                          {del.status === 'revoked' && 'ملغى'}
                          {del.status === 'expired' && 'منتهي الصلاحية'}
                        </span>
                      </div>

                      <div className="text-slate-600">
                        <span>مفوض من ولي الأمر: <strong>{del.guardianName}</strong></span>
                        <span className="mx-2">•</span>
                        <span>النوع: <strong>{del.type === 'single_use' ? 'لمرة واحدة' : del.type === 'temporary' ? 'لفترة محددة' : 'مستمر'}</strong></span>
                        <span className="mx-2">•</span>
                        <span>حتى: <span className="font-mono">{del.validUntil.split('T')[0]}</span></span>
                      </div>

                      <div className="text-slate-700">
                        <span className="text-slate-500">الطلاب: </span>
                        <strong>{covered.map(s => s.name).join('، ') || del.studentIds.join('، ')}</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {del.status === 'pending_approval' && onReviewDelegation && (
                        <>
                          <button
                            onClick={() => onReviewDelegation(del.id, 'approve')}
                            className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>اعتماد التفويض</span>
                          </button>
                          <button
                            onClick={() => onReviewDelegation(del.id, 'reject', 'رفض من إدارة المدرسة')}
                            className="bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs px-3 py-2 rounded-xl border border-red-200 transition"
                          >
                            رفض
                          </button>
                        </>
                      )}

                      {(del.status === 'active' || del.status === 'pending_approval') && onRevokeDelegation && (
                        <button
                          onClick={() => onRevokeDelegation(del.id)}
                          className="bg-slate-200 hover:bg-red-100 text-slate-700 hover:text-red-700 font-bold text-xs px-3 py-2 rounded-xl transition"
                        >
                          إلغاء
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* --- TAB 3: DEMO ACCOUNTS MANAGEMENT --- */}
      {activeTab === 'accounts' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                إدارة الحسابات التجريبية للحضور ({allUsers.filter(u => u.role !== 'school_admin').length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                يمكنك إيقاف أي حساب، أو إعادة تعيين كلمة المرور إلى (Demo#2026)، أو تمديد الصلاحية
              </p>
            </div>
            <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-xl font-mono">
              كلمة المرور الموحدة: Demo#2026
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {allUsers.filter(u => u.role !== 'school_admin').map(user => (
              <div key={user.id} className="py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{user.name}</span>
                    <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                      {user.nationalIdDemo}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                      user.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {user.status === 'active' ? 'نشط' : 'موقوف'}
                    </span>
                    {user.isLocked && (
                      <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-bold">
                        مقفل (تجاوز المحاولات)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 font-mono">
                    رقم الدخول: {user.phone} • {user.description}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    تنتهي الصلاحية: {new Date(user.expiresAt).toLocaleDateString('ar-SA')}
                  </p>
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => onUpdateAccount(user.id, 'toggle_suspend')}
                    className={`text-xs px-2.5 py-1.5 rounded-xl font-bold transition ${
                      user.status === 'active' 
                        ? 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {user.status === 'active' ? 'إيقاف الحساب' : 'تنشيط الحساب'}
                  </button>

                  <button
                    onClick={() => onUpdateAccount(user.id, 'reset_password')}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs px-2.5 py-1.5 rounded-xl font-bold transition"
                  >
                    إعادة تعيين كلمة المرور
                  </button>

                  <button
                    onClick={() => onUpdateAccount(user.id, 'extend_expiry', undefined, 7)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs px-2.5 py-1.5 rounded-xl font-bold transition"
                  >
                    +7 أيام صلاحية
                  </button>

                  {user.isLocked && (
                    <button
                      onClick={() => onUpdateAccount(user.id, 'unlock')}
                      className="bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs px-2.5 py-1.5 rounded-xl font-bold transition"
                    >
                      فك القفل
                    </button>
                  )}
                </div>

              </div>
            ))}
          </div>

        </div>
      )}

      {/* --- TAB 4: GEOFENCE & MEETING SIMULATION SETTINGS --- */}
      {activeTab === 'geofence' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              إعدادات النطاق الجغرافي ووضع العرض في الاجتماع
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              التحكم في نصف قطر فتح زر النداء وتفعيل وضع محاكاة اللقاء التجريبي
            </p>
          </div>

          {/* Meeting Simulation Card */}
          <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 font-bold text-sm text-amber-950">
                <Compass className="w-4 h-4 text-amber-600" />
                <span>وضع العرض في الاجتماع (Meeting Simulation Mode)</span>
              </div>
              <p className="text-xs text-amber-800 mt-1 max-w-xl">
                عند تفعيله: يعتبر التطبيق جميع الحضور داخل النطاق الجغرافي للمدرسة تلقائيًا، مما يمكنهم من تجربة إرسال النداء والاستلام من داخل قاعة الاجتماع دون التواجد الميداني عند البوابة.
              </p>
            </div>

            <button
              onClick={onToggleMeetingMode}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs transition shrink-0 ${
                school.meetingSimulationMode
                  ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-md'
                  : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
              }`}
            >
              {school.meetingSimulationMode ? 'وضع اللقاء: مفعّل (انقر للإيقاف)' : 'وضع اللقاء: معطل (انقر للتفعيل)'}
            </button>
          </div>

          {/* Geofence Radius Selection */}
          <form onSubmit={handleSaveGeofence} noValidate className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="block text-xs font-bold text-slate-700">
                نصف قطر فتح زر النداء حول بوابة المدرسة (بالمتر):
              </label>
              <span className="text-[11px] font-medium text-slate-500">
                المعتمد حالياً: <strong className="text-emerald-800">{school.geofenceRadiusMeters} م</strong> ({formatGeofenceKm(school.geofenceRadiusMeters)} كم)
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[100, 200, 250, 300, 500].map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setGeofenceDraft(String(r));
                    if (geofenceError) setGeofenceError(null);
                  }}
                  className={`p-3 rounded-2xl border text-center transition ${
                    isGeofenceInt && parsedGeofence === r
                      ? 'bg-emerald-800 text-white font-bold border-emerald-800 shadow-sm'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <div className="text-lg font-black">{r}م</div>
                  <div className="text-[11px] opacity-80">نصف القطر</div>
                </button>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-600 font-bold">
                  <span>تحديد مخصص (50 – 5000 م)</span>
                  <span className="text-emerald-800 font-mono whitespace-nowrap" dir="rtl">
                    {isGeofenceInt
                      ? `${parsedGeofence} م = ${formatGeofenceKm(parsedGeofence)} كم`
                      : 'أدخل رقماً صحيحاً بالمتر'}
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={5000}
                  step={1}
                  value={sliderGeofenceValue}
                  onChange={(e) => {
                    setGeofenceDraft(e.target.value);
                    if (geofenceError) setGeofenceError(null);
                  }}
                  aria-label="شريط تحديد نصف قطر النطاق الجغرافي بالمتر"
                  className="w-full accent-emerald-800 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>50 م</span>
                  <span>5000 م (5 كم)</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="flex-1 flex items-center gap-2 bg-white border border-slate-300 rounded-xl px-3 py-2 focus-within:border-emerald-700">
                  <input
                    type="number"
                    min={50}
                    max={5000}
                    step={1}
                    inputMode="numeric"
                    dir="ltr"
                    value={geofenceDraft}
                    onChange={(e) => {
                      setGeofenceDraft(e.target.value);
                      if (geofenceError) setGeofenceError(null);
                    }}
                    placeholder="50 - 5000"
                    aria-label="نصف القطر بالمتر"
                    className="w-full bg-transparent text-sm font-mono font-bold text-slate-900 text-left focus:outline-none"
                  />
                  <span className="text-xs font-bold text-slate-500 shrink-0">متر</span>
                </div>

                <button
                  type="submit"
                  disabled={geofenceSaving || isGeofenceUnchanged}
                  className="px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs transition shadow-sm disabled:opacity-50 shrink-0 w-full sm:w-auto"
                >
                  {geofenceSaving ? 'جاري الحفظ...' : 'حفظ المسافة'}
                </button>
              </div>

              {geofenceError && (
                <p className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {geofenceError}
                </p>
              )}
            </div>

            <div className="space-y-1 text-[11px] text-slate-500">
              <p className="text-amber-900 font-medium">
                الحد الأدنى 50م لأن دقة تحديد الموقع في الأجهزة قد تخطئ بعشرات الأمتار
              </p>
              <p>
                يتم حساب المسافة التقريبية باستخدام معادلة Haversine من إحداثيات المتصفح دون الحاجة لمفاتيح خارجية.
              </p>
            </div>
          </form>

          {/* School Coordinates info */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
            <p className="font-bold text-slate-700">إحداثيات بوابة مدرسة فرسان النموذجية:</p>
            <p className="font-mono text-slate-600">
              خط العرض: {school.latitude} • خط الطول: {school.longitude} (الأحساء - الهفوف)
            </p>
          </div>

        </div>
      )}

      {/* --- TAB 5: AUDIT LOGS --- */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">سجل التدقيق والعمليات</h3>
              <p className="text-xs text-slate-500">تسجيل عمليات تسجيل الدخول، الاعتماد، النداء، وتأكيد التسليم</p>
            </div>
            <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg font-mono">
              {auditLogs.length} عملية مسجلة
            </span>
          </div>

          <div className="space-y-2 max-h-[550px] overflow-y-auto">
            {auditLogs.map(log => (
              <div key={log.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">{log.actorName}</span>
                    <span className="font-mono text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded">
                      {log.action}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1">{log.details}</p>
                </div>
                <span className="text-[10px] text-slate-400 font-mono shrink-0">
                  {new Date(log.timestamp).toLocaleTimeString('ar-SA')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- OTP VERIFICATION MODAL --- */}
      {selectedOtpRequest && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200">
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-800 flex items-center justify-center mx-auto mb-3">
                <Key className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-black text-slate-900">
                التحقق من رمز OTP للاستلام
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                طلب رقم <span className="font-mono font-bold text-slate-800">{selectedOtpRequest.code}</span> للمستلم <span className="font-bold text-slate-800">{selectedOtpRequest.requesterName}</span>
              </p>
            </div>

            {otpError && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{otpError}</span>
              </div>
            )}

            <form onSubmit={handleVerifyOtpSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 text-center">
                  أدخل الرمز المكون من 6 أرقام الظاهر على هاتف المستلم:
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="------"
                  autoFocus
                  className="w-full text-center tracking-[0.5em] font-mono text-3xl font-black py-3 rounded-2xl border-2 border-slate-300 focus:border-purple-600 focus:ring-2 focus:ring-purple-600 transition"
                  dir="ltr"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-500 text-center">
                <span>اطلب من ولي الأمر أو المفوض إبراز الرمز الظاهر على شاشة هاتفه للتحقق الآمن.</span>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={actionLoading || otpInput.length !== 6}
                  className="w-full bg-emerald-800 hover:bg-emerald-900 text-white font-bold py-3 rounded-xl text-sm transition shadow-md disabled:opacity-50"
                >
                  {actionLoading ? 'جاري التحقق...' : 'تأكيد الرمز وإثبات التسليم'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOtpRequest(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-3 rounded-xl text-sm transition"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
