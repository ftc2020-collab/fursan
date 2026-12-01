import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Car,
  Send,
  Key,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  Users,
  Timer,
  Bell,
  Plus,
  Trash2,
  User as UserIcon,
  GraduationCap,
  FileText,
  XCircle,
} from 'lucide-react';
import {
  User,
  Student,
  StudentAwaitingConfirmation,
  PickupRequest,
  School,
  Delegation,
  AppNotification,
} from '../types';
import { assistDelegation } from '../lib/api';

interface GuardianViewProps {
  currentUser: User;
  school: School;
  students: Student[];
  studentsAwaitingConfirmation?: StudentAwaitingConfirmation[];
  pickupRequests: PickupRequest[];
  delegations?: Delegation[];
  notifications?: AppNotification[];
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  onSubmitRegistration?: (studentIds?: string[]) => Promise<void>;
  onConfirmStudent?: (studentId: string, decision: 'confirm' | 'not_mine') => Promise<void>;
  onCreatePickup: (studentIds: string[], lat?: number, lon?: number) => Promise<void>;
  onCreateDelegation?: (data: any) => Promise<void>;
  onRevokeDelegation?: (delegationId: string) => Promise<void>;
  registrationPending: boolean;
}

const getRiyadhDateYmd = (offsetDays = 0): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(Date.now() + offsetDays * 24 * 3600 * 1000));

const parseYmdUtcDayMs = (ymd: string): number | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  const d = new Date(utc);
  if (d.getUTCFullYear() !== year || d.getUTCMonth() + 1 !== month || d.getUTCDate() !== day) {
    return null;
  }
  return utc;
};

const formatArabicDays = (days: number): string => {
  if (days === 1) return 'يوم واحد';
  if (days === 2) return 'يومان';
  if (days >= 3 && days <= 10) return `${days} أيام`;
  return `${days} يوماً`;
};

const mapAssistRelationToOption = (rawRelation: string): string => {
  const norm = rawRelation.replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' ').trim();
  if (norm.includes('سائق')) return 'سائق خاص';
  if (norm.includes('عم') || norm.includes('خال')) return 'العم / الخال';
  if (norm.includes('اخ')) return 'الأخ الأكبر';
  if (norm.includes('جد')) return 'الجد';
  return 'مستلم مفوض';
};

export const GuardianView: React.FC<GuardianViewProps> = ({
  currentUser,
  school,
  students,
  studentsAwaitingConfirmation = [],
  pickupRequests,
  delegations = [],
  notifications = [],
  activeTab = 'guardian_home',
  onTabChange,
  onConfirmStudent,
  onCreatePickup,
  onCreateDelegation,
  onRevokeDelegation,
  registrationPending,
}) => {
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [confirmBusyId, setConfirmBusyId] = useState<string | null>(null);
  const [pendingNotMineId, setPendingNotMineId] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [submittingPickup, setSubmittingPickup] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [pickupError, setPickupError] = useState<string | null>(null);

  // Delegation inline form state
  const [showAddDelegate, setShowAddDelegate] = useState(false);
  const [delName, setDelName] = useState('');
  const [delPhone, setDelPhone] = useState('');
  const [delRelation, setDelRelation] = useState('سائق خاص');
  const [delType, setDelType] = useState<'single_use' | 'temporary' | 'recurring'>('single_use');
  const [delValidFrom, setDelValidFrom] = useState(() => getRiyadhDateYmd(0));
  const [delValidUntil, setDelValidUntil] = useState(
    () => getRiyadhDateYmd(7)
  );
  const [delStudentIds, setDelStudentIds] = useState<string[]>([]);
  const [delError, setDelError] = useState<string | null>(null);
  const [delSubmitting, setDelSubmitting] = useState(false);

  // Delegation Arabic assistant state
  const [assistText, setAssistText] = useState('');
  const [assistLoading, setAssistLoading] = useState(false);
  const [assistError, setAssistError] = useState<string | null>(null);
  const [assistMissing, setAssistMissing] = useState<string[]>([]);
  const [assistApplied, setAssistApplied] = useState(false);

  // Strict reset when switching users or when current user's students change
  useEffect(() => {
    const allowedIds = students.map(s => s.id);
    setSelectedStudentIds(allowedIds);
    setDelStudentIds(allowedIds);
    setDelValidFrom(getRiyadhDateYmd(0));
    setPickupError(null);
    setDelError(null);
    setConfirmBusyId(null);
    setPendingNotMineId(null);
    setConfirmError(null);
    setShowAddDelegate(false);
    setAssistText('');
    setAssistError(null);
    setAssistMissing([]);
    setAssistApplied(false);
  }, [currentUser.id, students]);

  // Filter strictly to current user's records
  const myPickups = pickupRequests.filter(pr => pr.requesterId === currentUser.id);
  const myDelegations = delegations.filter(d => d.guardianId === currentUser.id);
  const myNotifications = notifications.filter(n => n.userId === currentUser.id);

  // Active pickup request for this user (not delivered or cancelled/rejected)
  const activePickup = myPickups.find(pr =>
    ['submitted', 'pending_approval', 'accepted', 'preparing_student', 'heading_to_gate', 'ready_at_gate', 'verified'].includes(pr.status)
  );

  const lastDelivered = myPickups.find(pr => pr.status === 'delivered');

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('المتصفح لا يدعم Geolocation API');
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setGeoLoading(false);
      },
      () => {
        setGeoLoading(false);
        setGeoError('تعذر تحديد الموقع بدقة، يمكنك الاعتماد على وضع محاكاة العرض');
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const toggleStudent = (id: string) => {
    if (!students.some(s => s.id === id)) return;
    setSelectedStudentIds(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const toggleDelegateStudent = (id: string) => {
    if (!students.some(s => s.id === id)) return;
    setDelStudentIds(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const handleConfirmDecision = async (studentId: string, decision: 'confirm' | 'not_mine') => {
    if (!onConfirmStudent) return;
    setConfirmError(null);
    setConfirmBusyId(studentId);
    try {
      await onConfirmStudent(studentId, decision);
      setPendingNotMineId(null);
    } catch (err: any) {
      setConfirmError(err?.message || 'تعذر تسجيل قرارك للطالب، يرجى المحاولة مجدداً');
    } finally {
      setConfirmBusyId(null);
    }
  };

  const handleCallPickup = async () => {
    const validSelected = selectedStudentIds.filter(id => students.some(s => s.id === id));
    if (validSelected.length === 0) return;
    setPickupError(null);
    setSubmittingPickup(true);
    try {
      await onCreatePickup(validSelected, coords?.lat, coords?.lon);
    } catch (err: any) {
      setPickupError(err?.message || 'تعذر إرسال طلب النداء، يرجى المحاولة مجدداً');
    } finally {
      setSubmittingPickup(false);
    }
  };

  const todayRiyadh = getRiyadhDateYmd(0);
  const validFromMs = parseYmdUtcDayMs(delValidFrom);
  const validUntilMs = parseYmdUtcDayMs(delValidUntil);
  const delegationDaysCount =
    validFromMs !== null && validUntilMs !== null && validUntilMs >= validFromMs
      ? Math.round((validUntilMs - validFromMs) / (24 * 3600 * 1000)) + 1
      : null;
  const isDelegationRangeValid =
    delegationDaysCount !== null && delValidUntil >= todayRiyadh;

  const isOutsideGeofenceError = Boolean(
    pickupError && pickupError.includes('خارج النطاق الجغرافي')
  );

  const handleDelegateInstead = () => {
    const allowedIds = new Set(students.map(s => s.id));
    const preselected = selectedStudentIds.filter(id => allowedIds.has(id));
    setDelStudentIds(preselected.length > 0 ? preselected : students.map(s => s.id));
    setDelValidFrom(getRiyadhDateYmd(0));
    setDelError(null);
    setShowAddDelegate(true);
    onTabChange?.('guardian_delegates');
  };

  const handleCreateDelegationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateDelegation) return;
    setDelError(null);

    const validStudents = delStudentIds.filter(id => students.some(s => s.id === id));
    if (!delName.trim() || !delPhone.trim() || validStudents.length === 0) {
      setDelError('يرجى إدخال اسم المفوض ورقم الجوال وتحديد طالب واحد على الأقل من أبنائك');
      return;
    }

    setDelSubmitting(true);
    try {
      await onCreateDelegation({
        delegateName: delName.trim(),
        delegatePhone: delPhone.trim(),
        relationship: delRelation,
        studentIds: validStudents,
        type: delType,
        validFrom: delValidFrom,
        validUntil: delValidUntil,
      });
      setShowAddDelegate(false);
      setDelName('');
      setDelPhone('');
      setDelRelation('سائق خاص');
      setDelType('single_use');
      setDelValidFrom(getRiyadhDateYmd(0));
      setDelValidUntil(getRiyadhDateYmd(7));
      setDelStudentIds(students.map(s => s.id));
      setAssistText('');
      setAssistError(null);
      setAssistMissing([]);
      setAssistApplied(false);
    } catch (err: any) {
      setDelError(err?.message || 'تعذر إضافة المفوض');
    } finally {
      setDelSubmitting(false);
    }
  };

  const handleAssistDelegation = async () => {
    setAssistError(null);
    const trimmed = assistText.trim();
    if (trimmed.length < 5 || trimmed.length > 300) {
      setAssistError('يرجى كتابة جملة واضحة من 5 إلى 300 حرف');
      return;
    }

    setAssistLoading(true);
    try {
      const draft = await assistDelegation(trimmed);
      if (draft.delegateName !== null) {
        setDelName(draft.delegateName);
      }
      if (draft.phone !== null) {
        setDelPhone(draft.phone);
      }
      if (draft.relation !== null) {
        setDelRelation(mapAssistRelationToOption(draft.relation));
      }
      const allowedIds = new Set(students.map(s => s.id));
      const matchedIds = Array.isArray(draft.studentIds)
        ? draft.studentIds.filter(id => allowedIds.has(id))
        : [];
      setDelStudentIds(matchedIds);

      if (draft.fromDate !== null) {
        setDelValidFrom(draft.fromDate);
      }
      if (draft.untilDate !== null) {
        setDelValidUntil(draft.untilDate);
      }

      setAssistMissing(Array.isArray(draft.missing) ? draft.missing : []);
      setAssistApplied(true);
    } catch (err: any) {
      setAssistError(err?.message || 'المساعد غير متاح الآن، أكمل النموذج يدوياً');
    } finally {
      setAssistLoading(false);
    }
  };

  const getStageStep = (status: string) => {
    switch (status) {
      case 'submitted':
      case 'pending_approval':
        return 1;
      case 'accepted':
        return 2;
      case 'preparing_student':
        return 3;
      case 'heading_to_gate':
        return 4;
      case 'ready_at_gate':
        return 5;
      case 'verified':
      case 'delivered':
        return 6;
      default:
        return 0;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'submitted':
      case 'pending_approval':
        return 'بانتظار اعتماد المدرسة';
      case 'accepted':
        return 'تم القبول (قيد التجهيز)';
      case 'preparing_student':
        return 'جاري التجهيز بالفصل';
      case 'heading_to_gate':
        return 'متجه إلى البوابة';
      case 'ready_at_gate':
        return 'جاهز عند البوابة';
      case 'verified':
        return 'تم التحقق من الرمز';
      case 'delivered':
        return 'تم التسليم بنجاح';
      case 'rejected':
        return 'مرفوض';
      case 'cancelled':
        return 'ملغى';
      default:
        return status;
    }
  };

  const getDelegationStatusBadge = (status: string) => {
    switch (status) {
      case 'pending_approval':
        return <span className="bg-amber-100 text-amber-900 text-[11px] font-bold px-2.5 py-0.5 rounded-full">بانتظار اعتماد المدرسة</span>;
      case 'active':
        return <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">سارٍ ومعتمد</span>;
      case 'consumed':
        return <span className="bg-slate-200 text-slate-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">مستهلك (تم الاستلام)</span>;
      case 'revoked':
        return <span className="bg-zinc-100 text-zinc-600 text-[11px] font-bold px-2.5 py-0.5 rounded-full">ملغى</span>;
      case 'rejected':
        return <span className="bg-red-100 text-red-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">مرفوض من المدرسة</span>;
      case 'expired':
        return <span className="bg-zinc-100 text-zinc-500 text-[11px] font-bold px-2.5 py-0.5 rounded-full">منتهي الصلاحية</span>;
      default:
        return <span className="bg-zinc-100 text-zinc-600 text-[11px] font-bold px-2.5 py-0.5 rounded-full">{status}</span>;
    }
  };

  const renderAwaitingConfirmationCard = () => {
    if (studentsAwaitingConfirmation.length === 0) return null;

    return (
      <div
        dir="rtl"
        className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border-2 border-emerald-700/30 space-y-4 text-right"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>هؤلاء أبناؤك المسجلون في المدرسة</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              سجلت المدرسة الطلاب التالية أسماؤهم برقم جوالك. يرجى تأكيد ارتباطهم بحسابك أو الإبلاغ إن لم يكونوا من أبنائك.
            </p>
          </div>
          <span className="text-[11px] font-bold bg-amber-100 text-amber-900 px-2.5 py-1 rounded-full shrink-0">
            {studentsAwaitingConfirmation.length} بانتظار التأكيد
          </span>
        </div>

        {confirmError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{confirmError}</span>
          </div>
        )}

        <div className="space-y-3">
          {studentsAwaitingConfirmation.map(st => {
            const isBusy = confirmBusyId === st.id;
            const isConfirmingNotMine = pendingNotMineId === st.id;

            return (
              <div
                key={st.id}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/80 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm text-slate-900">{st.name}</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {st.grade} • شعبة ({st.class})
                    </div>
                  </div>

                  {!isConfirmingNotMine && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={confirmBusyId !== null}
                        onClick={() => handleConfirmDecision(st.id, 'confirm')}
                        className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isBusy ? 'جاري التأكيد...' : 'أؤكد'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={confirmBusyId !== null}
                        onClick={() => {
                          setConfirmError(null);
                          setPendingNotMineId(st.id);
                        }}
                        className="px-4 py-2 rounded-xl bg-white hover:bg-red-50 text-red-700 border border-red-200 text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>ليس ابني</span>
                      </button>
                    </div>
                  )}
                </div>

                {isConfirmingNotMine && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 space-y-2.5 text-xs">
                    <p className="font-bold text-red-900">
                      تأكيد نهائي: هل أنت متأكد أن الطالب ({st.name}) ليس من أبنائك؟ لن يتم منحك صلاحية استلامه وسيُرسل تنبيه لإدارة المدرسة.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={confirmBusyId !== null}
                        onClick={() => handleConfirmDecision(st.id, 'not_mine')}
                        className="px-3.5 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white font-bold disabled:opacity-50"
                      >
                        {isBusy ? 'جاري الإرسال...' : 'نعم، ليس ابني'}
                      </button>
                      <button
                        type="button"
                        disabled={confirmBusyId !== null}
                        onClick={() => setPendingNotMineId(null)}
                        className="px-3.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold hover:bg-slate-50"
                      >
                        تراجع
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // --- UNAPPROVED STATE ---
  if (!currentUser.isApproved && activeTab !== 'guardian_profile' && activeTab !== 'guardian_notifications') {
    return (
      <div dir="rtl" className="max-w-2xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700 shrink-0">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                الخطوة الأولى: اعتماد الحساب
              </span>
              <h2 className="text-xl font-bold text-slate-900 mt-2">
                مرحبًا بك، {currentUser.name}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                رقم الحساب: <span className="font-mono font-bold text-slate-800">{currentUser.phone}</span>
              </p>
            </div>
          </div>

          <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>ضوابط الأمان والخصوصية (نظام فرسان)</span>
            </div>
            <p>
              وفق سياسة الخصوصية وحماية بيانات الطلاب، تسجّل المدرسة بيانات الطلاب أولاً، ثم يؤكد ولي الأمر أبناءه المسجلين برقم جواله قبل متابعة الاستلام والتفويض.
            </p>
          </div>

          {registrationPending && (
            <div className="mt-6 pt-6 border-t border-slate-100">
              <div className="w-full p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-amber-200 flex items-center justify-center animate-spin">
                    <RefreshCw className="w-4 h-4 text-amber-800" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-amber-900">بانتظار اعتماد مدير المدرسة...</p>
                    <p className="text-xs text-amber-700">طلبك معروض الآن لحظيًا في شاشة المدير للموافقة عليه فورًا</p>
                  </div>
                </div>
                <span className="text-xs bg-amber-200 text-amber-900 px-3 py-1 rounded-full font-bold">قيد المراجعة</span>
              </div>
            </div>
          )}

          {!registrationPending && studentsAwaitingConfirmation.length === 0 && (
            <div className="mt-6 pt-6 border-t border-slate-100">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-bold flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
                <span>لا يوجد طلاب مسجلون برقم جوالك. تواصل مع إدارة المدرسة.</span>
              </div>
            </div>
          )}
        </div>

        {renderAwaitingConfirmationCard()}
      </div>
    );
  }

  // --- APPROVED STATE WITH FULL TAB NAVIGATION ---
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header Profile & Approval Badge */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              {currentUser.isApproved ? 'حساب معتمد وموثق' : 'بانتظار الاعتماد'}
            </span>
            <span className="text-xs text-slate-500 font-mono">
              {currentUser.nationalIdMasked}
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">
            {currentUser.name}
          </h2>
          <p className="text-xs text-slate-500">
            {school.name} • {currentUser.isDemoAccount ? 'حساب تجريبي' : 'حساب ولي أمر'}
          </p>
        </div>

        <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs w-full sm:w-auto text-right">
          <div className="text-slate-500 font-medium">نطاق الاستلام المعتمد</div>
          <div className="font-bold text-slate-800 flex items-center gap-1.5 mt-0.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            <span>{school.geofenceRadiusMeters} متر حول البوابة</span>
          </div>
          {school.meetingSimulationMode && (
            <span className="text-[10px] text-amber-700 font-bold bg-amber-100 px-1.5 py-0.2 rounded mt-1 inline-block">
              محاكاة الاجتماع نشطة
            </span>
          )}
        </div>
      </div>

      {renderAwaitingConfirmationCard()}

      {/* TAB: أبنائي (guardian_students) */}
      {activeTab === 'guardian_students' && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-700" />
                <span>أبنائي المرتبطون بحسابي ({students.length})</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">تظهر هنا بيانات الطلاب المرتبطين بحسابك فقط في {school.name}</p>
            </div>
            {onTabChange && (
              <button
                onClick={() => onTabChange('guardian_home')}
                className="text-xs font-bold bg-emerald-800 hover:bg-emerald-900 text-white px-3.5 py-2 rounded-xl transition"
              >
                إرسال نداء استلام
              </button>
            )}
          </div>

          {students.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs bg-slate-50 rounded-2xl border border-slate-100">
              لا يوجد طلاب مرتبطون بحسابك حالياً.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {students.map(st => {
                const gate = school.gates?.find(g => g.id === st.assignedGateId);
                return (
                  <div key={st.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900">{st.name}</span>
                      <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                        {st.status === 'active' ? 'منتظم' : st.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{st.grade} • الشعبة ({st.section})</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/70">
                      <span>{gate?.name || 'البوابة الرئيسية'}</span>
                      <span className="font-mono">{st.nationalIdMasked}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: طلبات الاستلام (guardian_requests) */}
      {activeTab === 'guardian_requests' && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-700" />
                <span>سجل طلبات الاستلام الخاصة بي ({myPickups.length})</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">متابعة كافة طلبات النداء النشطة والمكتملة لحسابك</p>
            </div>
          </div>

          {myPickups.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs bg-slate-50 rounded-2xl border border-slate-100">
              لم ترسل أي طلبات استلام حتى الآن.
            </div>
          ) : (
            <div className="space-y-3">
              {myPickups.map(pr => {
                const otpToShow = pr.exceptionalOtp?.plainCodeForRequesterOnly || pr.otpCode;
                return (
                  <div key={pr.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold bg-white border border-slate-200 px-2.5 py-0.5 rounded-lg text-slate-800">
                          {pr.code}
                        </span>
                        <span className="text-xs font-bold text-slate-700">{pr.gateName}</span>
                      </div>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        pr.status === 'delivered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : pr.status === 'rejected' || pr.status === 'cancelled'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-900'
                      }`}>
                        {getStatusLabel(pr.status)}
                      </span>
                    </div>

                    <div className="text-xs text-slate-700">
                      <span className="text-slate-500">الطلاب: </span>
                      <span className="font-bold">
                        {pr.studentsData?.map(s => s.name).join('، ') || pr.studentIds.join('، ')}
                      </span>
                    </div>

                    {otpToShow && pr.status !== 'delivered' && pr.status !== 'rejected' && pr.status !== 'cancelled' && (
                      <div className="p-2.5 rounded-xl bg-emerald-950 text-white flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                          <Key className="w-3.5 h-3.5" />
                          رمز OTP للاستلام:
                        </span>
                        <span className="font-mono text-lg font-black tracking-widest text-white">{otpToShow}</span>
                      </div>
                    )}

                    {pr.rejectionReason && (
                      <p className="text-[11px] text-red-600 font-medium">السبب: {pr.rejectionReason}</p>
                    )}

                    <div className="text-[10px] text-slate-400 font-mono flex items-center justify-between pt-1">
                      <span>وقت الإرسال: {new Date(pr.createdAt).toLocaleTimeString('ar-SA')}</span>
                      {pr.deliveredAt && (
                        <span>وقت التسليم: {new Date(pr.deliveredAt).toLocaleTimeString('ar-SA')}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: المفوضون (guardian_delegates) */}
      {activeTab === 'guardian_delegates' && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-700" />
                <span>المستلمون المفوضون ({myDelegations.length})</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                فوّض مستلماً لأبنائك فقط (لمرة واحدة أو لفترة) ويخضع للاعتماد الفوري من مدير المدرسة
              </p>
            </div>

            {onCreateDelegation && !showAddDelegate && (
              <button
                type="button"
                onClick={() => {
                  setDelError(null);
                  setDelValidFrom(getRiyadhDateYmd(0));
                  setDelStudentIds(students.map(s => s.id));
                  setAssistError(null);
                  setAssistMissing([]);
                  setAssistApplied(false);
                  setShowAddDelegate(true);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة مفوض جديد</span>
              </button>
            )}
          </div>

          {showAddDelegate && (
            <form onSubmit={handleCreateDelegationSubmit} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm">بيانات المفوض الجديد</h4>
                <button
                  type="button"
                  onClick={() => setShowAddDelegate(false)}
                  className="text-slate-500 hover:text-slate-800 font-bold"
                >
                  إغلاق
                </button>
              </div>

              {/* مساعد التفويض بالعربية */}
              <div dir="rtl" className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-950 text-xs">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>مساعد التفويض بالعربية</span>
                  </div>
                  <span className="text-[10px] text-emerald-700 font-mono" dir="ltr">
                    {assistText.length}/300
                  </span>
                </div>

                <textarea
                  value={assistText}
                  onChange={e => setAssistText(e.target.value)}
                  maxLength={300}
                  rows={2}
                  dir="rtl"
                  placeholder="مثال: خالي أبو سعد بياخذ سارة بكرة"
                  className="w-full border border-emerald-200 bg-white rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-700 resize-none"
                />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleAssistDelegation}
                    disabled={assistLoading}
                    className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-60 transition shrink-0 w-full sm:w-auto"
                  >
                    {assistLoading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>جاري التعبئة...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>عبّئ المسودة</span>
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-emerald-900/80 leading-relaxed">
                    مسودة من الذكاء الاصطناعي: راجعها قبل الإرسال، ولا تُعتمد إلا من المدرسة. استخدم بيانات تجريبية فقط.
                  </p>
                </div>

                {assistError && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold flex items-center gap-2 text-[11px]">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{assistError}</span>
                  </div>
                )}

                {assistApplied && !assistError && (
                  <div className={`p-2.5 rounded-xl border text-[11px] font-medium ${
                    assistMissing.length > 0
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-white border-emerald-200 text-emerald-900'
                  }`}>
                    {assistMissing.length > 0 ? (
                      <div>
                        <span className="font-bold">الحقول الناقصة (يرجى إكمالها يدوياً): </span>
                        <span>{assistMissing.join('، ')}</span>
                      </div>
                    ) : (
                      <span className="font-bold">تمت تعبئة جميع الحقول الأساسية في المسودة؛ راجعها قبل الإرسال.</span>
                    )}
                  </div>
                )}
              </div>

              {delError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{delError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">اسم المفوض</label>
                  <input
                    type="text"
                    required
                    value={delName}
                    onChange={e => setDelName(e.target.value)}
                    placeholder="مثال: خالد سعد السبيعي"
                    className="w-full border border-slate-300 bg-white rounded-xl p-2.5 focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">رقم الجوال</label>
                  <input
                    type="tel"
                    required
                    value={delPhone}
                    onChange={e => setDelPhone(e.target.value)}
                    placeholder="05XXXXXXXX"
                    dir="ltr"
                    className="w-full border border-slate-300 bg-white rounded-xl p-2.5 font-mono text-left focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">صلة القرابة / الصفة</label>
                  <select
                    value={delRelation}
                    onChange={e => setDelRelation(e.target.value)}
                    className="w-full border border-slate-300 bg-white rounded-xl p-2.5"
                  >
                    <option value="سائق خاص">سائق خاص</option>
                    <option value="العم / الخال">العم / الخال</option>
                    <option value="الأخ الأكبر">الأخ الأكبر</option>
                    <option value="الجد">الجد</option>
                    <option value="مستلم مفوض">مستلم مفوض</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">نوع التفويض</label>
                  <select
                    value={delType}
                    onChange={e => setDelType(e.target.value as any)}
                    className="w-full border border-slate-300 bg-white rounded-xl p-2.5"
                  >
                    <option value="single_use">لمرة واحدة فقط (يُستهلك بعد أول تسليم)</option>
                    <option value="temporary">مؤقت لفترة محددة</option>
                    <option value="recurring">دائم ومستمر</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">تاريخ الانتهاء</label>
                  <input
                    type="date"
                    required
                    value={delValidUntil}
                    onChange={e => setDelValidUntil(e.target.value)}
                    className="w-full border border-slate-300 bg-white rounded-xl p-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-2">
                  تحديد الطلاب المشمولين بالتفويض (من أبنائك فقط):
                </label>
                {students.length === 0 ? (
                  <p className="text-red-600 font-medium">لا يوجد أبناء مرتبطون بحسابك للتفويض.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {students.map(st => {
                      const checked = delStudentIds.includes(st.id);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => toggleDelegateStudent(st.id)}
                          className={`p-2.5 rounded-xl border text-right flex items-center justify-between transition ${
                            checked
                              ? 'border-emerald-700 bg-emerald-50 text-emerald-950 font-bold'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          <div>
                            <div>{st.name}</div>
                            <div className="text-[10px] text-slate-500 font-normal">{st.grade} • شعبة {st.section}</div>
                          </div>
                          <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                            checked ? 'bg-emerald-700 border-emerald-700 text-white' : 'border-slate-300'
                          }`}>
                            {checked && <CheckCircle2 className="w-3 h-3" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div
                dir="rtl"
                className={`p-3.5 rounded-2xl border text-xs space-y-1.5 ${
                  isDelegationRangeValid
                    ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                <div className="flex items-start gap-2 font-bold">
                  {isDelegationRangeValid ? (
                    <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    {validFromMs === null || validUntilMs === null ? (
                      <span>يرجى تحديد تاريخ انتهاء صالح (بتوقيت الرياض Asia/Riyadh) لحساب فترة صلاحية التفويض.</span>
                    ) : validUntilMs < validFromMs ? (
                      <span>
                        تاريخ الانتهاء (<span className="font-mono" dir="ltr">{delValidUntil}</span>) أقدم من تاريخ البداية (<span className="font-mono" dir="ltr">{delValidFrom}</span>) بتوقيت الرياض (Asia/Riyadh).
                      </span>
                    ) : delValidUntil < todayRiyadh ? (
                      <span>
                        تاريخ الانتهاء (<span className="font-mono" dir="ltr">{delValidUntil}</span>) أقدم من تاريخ اليوم (<span className="font-mono" dir="ltr">{todayRiyadh}</span>) بتوقيت الرياض (Asia/Riyadh).
                      </span>
                    ) : (
                      <span>
                        فترة الصلاحية (بتوقيت الرياض Asia/Riyadh): من{' '}
                        <span className="font-mono" dir="ltr">{delValidFrom}</span> إلى{' '}
                        <span className="font-mono" dir="ltr">{delValidUntil}</span> ({formatArabicDays(delegationDaysCount!)})
                      </span>
                    )}
                  </div>
                </div>
                {isDelegationRangeValid && (
                  <p className="text-[11px] leading-relaxed text-amber-900 pr-6">
                    {delType === 'single_use' ? (
                      <>
                        يتوقف العمل بهذا التفويض تلقائياً بنهاية يوم{' '}
                        <span className="font-mono" dir="ltr">{delValidUntil}</span>{' '}
                        (23:59 بتوقيت الرياض) أو فور إتمام أول تسليم مكتمل أيهما أقرب، ولا تُقبل طلبات استلام جديدة بعد انتهائه.
                      </>
                    ) : delType === 'recurring' ? (
                      <>
                        رغم اختيار «دائم ومستمر»، يتوقف العمل بهذا التفويض تلقائياً بنهاية يوم{' '}
                        <span className="font-mono" dir="ltr">{delValidUntil}</span>{' '}
                        (23:59 بتوقيت الرياض) وفق تاريخ الانتهاء المحدد أعلاه، ولا تُقبل طلبات استلام جديدة بعده.
                      </>
                    ) : (
                      <>
                        يتوقف العمل بهذا التفويض تلقائياً بنهاية يوم{' '}
                        <span className="font-mono" dir="ltr">{delValidUntil}</span>{' '}
                        (23:59 بتوقيت الرياض)، ولا تُقبل طلبات استلام جديدة بعد انتهائه.
                      </>
                    )}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddDelegate(false)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={delSubmitting || delStudentIds.length === 0}
                  className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold disabled:opacity-50"
                >
                  {delSubmitting ? 'جاري الإرسال...' : 'إرسال للاعتماد'}
                </button>
              </div>
            </form>
          )}

          {myDelegations.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs bg-slate-50 rounded-2xl border border-slate-100">
              لا توجد تفويضات مسجلة لحسابك حالياً.
            </div>
          ) : (
            <div className="space-y-3">
              {myDelegations.map(del => {
                const covered = students.filter(s => del.studentIds.includes(s.id));
                return (
                  <div key={del.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{del.delegateName}</span>
                        <span className="text-slate-500">({del.relationship})</span>
                        {getDelegationStatusBadge(del.status)}
                      </div>
                      <span className="font-mono text-slate-600 font-bold">{del.delegatePhone}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-slate-600">
                      <span>
                        النوع:{' '}
                        <strong>
                          {del.type === 'single_use' ? 'لمرة واحدة' : del.type === 'temporary' ? 'لفترة محددة' : 'مستمر'}
                        </strong>
                      </span>
                      <span>•</span>
                      <span>صالح حتى: {del.validUntil.split('T')[0]}</span>
                    </div>

                    <div>
                      <span className="text-slate-500">الأبناء المشمولون: </span>
                      <span className="font-bold text-slate-800">
                        {covered.map(s => s.name).join('، ') || del.studentIds.join('، ')}
                      </span>
                    </div>

                    {del.rejectionReason && (
                      <p className="text-red-600 font-medium">سبب الرفض: {del.rejectionReason}</p>
                    )}

                    {(del.status === 'active' || del.status === 'pending_approval') && onRevokeDelegation && (
                      <div className="pt-2 border-t border-slate-200/70 flex justify-end">
                        <button
                          type="button"
                          onClick={() => onRevokeDelegation(del.id)}
                          className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>إلغاء التفويض</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: الإشعارات (guardian_notifications) */}
      {activeTab === 'guardian_notifications' && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-emerald-700" />
              <span>إشعاراتي ({myNotifications.length})</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">التنبيهات اللحظية الخاصة بطلبات الاستلام والتفويضات لحسابك</p>
          </div>

          {myNotifications.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs bg-slate-50 rounded-2xl border border-slate-100">
              لا توجد إشعارات مسجلة لحسابك حتى الآن.
            </div>
          ) : (
            <div className="space-y-2.5">
              {myNotifications.map(n => (
                <div key={n.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{n.title}</span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(n.createdAt).toLocaleTimeString('ar-SA')}
                    </span>
                  </div>
                  <p className="text-slate-600">{n.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: الحساب (guardian_profile) */}
      {activeTab === 'guardian_profile' && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4 text-xs">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-emerald-700" />
              <span>بيانات حسابي</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-slate-400 block">الاسم الكامل</span>
              <span className="font-bold text-slate-900 text-sm">{currentUser.name}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-slate-400 block">رقم الجوال</span>
              <span className="font-mono font-bold text-slate-900 text-sm">{currentUser.phone}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-slate-400 block">رقم الهوية (مقنّع)</span>
              <span className="font-mono font-bold text-slate-900">{currentUser.nationalIdMasked}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-slate-400 block">المدرسة</span>
              <span className="font-bold text-slate-900">{school.name}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-slate-400 block">حالة الاعتماد</span>
              <span className="font-bold text-emerald-800">{currentUser.isApproved ? 'معتمد ونشط' : 'قيد المراجعة'}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-slate-400 block">ملخص الارتباط</span>
              <span className="font-bold text-slate-900">
                {students.length} أبناء • {myDelegations.filter(d => d.status === 'active').length} تفويض نشط
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB: الرئيسية (guardian_home / default) */}
      {(activeTab === 'guardian_home' || activeTab === 'dashboard' || ![
        'guardian_students',
        'guardian_requests',
        'guardian_delegates',
        'guardian_notifications',
        'guardian_profile',
      ].includes(activeTab)) && (
        <>
          {activePickup && (
            <div className="bg-white rounded-3xl p-6 shadow-lg border-2 border-emerald-700 relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                    طلب نداء نشط • {activePickup.code}
                  </span>
                  <p className="text-xs text-slate-500 mt-1">
                    تاريخ الإرسال: {new Date(activePickup.createdAt).toLocaleTimeString('ar-SA')}
                  </p>
                </div>

                {activePickup.isSimulatedLocation && (
                  <span className="text-[11px] bg-amber-100 text-amber-900 font-bold px-2 py-1 rounded-md border border-amber-300 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    محاكاة النطاق
                  </span>
                )}
              </div>

              {/* Lifecycle Stages */}
              <div className="py-6">
                <p className="text-xs font-bold text-slate-500 mb-3">مراحل مسار الاستلام اللحظي:</p>
                <div className="grid grid-cols-6 gap-1 sm:gap-2 text-center">
                  <div className={`p-2 rounded-xl text-[10px] sm:text-[11px] transition ${
                    getStageStep(activePickup.status) >= 1 ? 'bg-emerald-800 text-white font-bold' : 'bg-slate-100 text-slate-400'
                  }`}>
                    <div className="w-5 h-5 mx-auto rounded-full bg-white/20 flex items-center justify-center mb-1 text-[10px]">1</div>
                    تم النداء
                  </div>
                  <div className={`p-2 rounded-xl text-[10px] sm:text-[11px] transition ${
                    getStageStep(activePickup.status) >= 2 ? 'bg-emerald-800 text-white font-bold' : 'bg-slate-100 text-slate-400'
                  }`}>
                    <div className="w-5 h-5 mx-auto rounded-full bg-white/20 flex items-center justify-center mb-1 text-[10px]">2</div>
                    قبول المدرسة
                  </div>
                  <div className={`p-2 rounded-xl text-[10px] sm:text-[11px] transition ${
                    getStageStep(activePickup.status) >= 3 ? 'bg-emerald-800 text-white font-bold' : 'bg-slate-100 text-slate-400'
                  }`}>
                    <div className="w-5 h-5 mx-auto rounded-full bg-white/20 flex items-center justify-center mb-1 text-[10px]">3</div>
                    تجهيز الفصل
                  </div>
                  <div className={`p-2 rounded-xl text-[10px] sm:text-[11px] transition ${
                    getStageStep(activePickup.status) >= 4 ? 'bg-amber-600 text-white font-bold animate-pulse' : 'bg-slate-100 text-slate-400'
                  }`}>
                    <div className="w-5 h-5 mx-auto rounded-full bg-white/20 flex items-center justify-center mb-1 text-[10px]">4</div>
                    نحو البوابة
                  </div>
                  <div className={`p-2 rounded-xl text-[10px] sm:text-[11px] transition ${
                    getStageStep(activePickup.status) >= 5 ? 'bg-amber-700 text-white font-bold' : 'bg-slate-100 text-slate-400'
                  }`}>
                    <div className="w-5 h-5 mx-auto rounded-full bg-white/20 flex items-center justify-center mb-1 text-[10px]">5</div>
                    عند البوابة
                  </div>
                  <div className={`p-2 rounded-xl text-[10px] sm:text-[11px] transition ${
                    getStageStep(activePickup.status) >= 6 ? 'bg-emerald-900 text-white font-bold' : 'bg-slate-100 text-slate-400'
                  }`}>
                    <div className="w-5 h-5 mx-auto rounded-full bg-white/20 flex items-center justify-center mb-1 text-[10px]">6</div>
                    تم التسليم
                  </div>
                </div>
              </div>

              {(activePickup.exceptionalOtp?.plainCodeForRequesterOnly || activePickup.otpCode) ? (
                <div className="mt-2 p-5 rounded-2xl bg-gradient-to-br from-emerald-950 to-emerald-900 text-white text-center shadow-lg border border-amber-400/30">
                  <div className="flex items-center justify-center gap-2 text-amber-300 text-xs font-bold mb-1">
                    <Key className="w-4 h-4" />
                    <span>رمز التحقق الآمن للاستلام (OTP)</span>
                  </div>
                  <p className="text-xs text-emerald-200 mb-3">
                    أبرز هذا الرمز لمشرف البوابة عند الوصول لتأكيد هويتك واستلام الأبناء
                  </p>
                  <div className="inline-block bg-white text-slate-900 px-6 py-3 rounded-2xl font-mono text-3xl sm:text-4xl font-black tracking-widest shadow-inner border-2 border-amber-400">
                    {activePickup.exceptionalOtp?.plainCodeForRequesterOnly || activePickup.otpCode}
                  </div>
                  <div className="mt-3 flex items-center justify-center gap-4 text-xs text-emerald-200">
                    <span className="flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5 text-amber-400" />
                      صالح للاستلام • استخدام مرة واحدة فقط
                    </span>
                    <span className="text-amber-400 font-bold">• بدون رسائل SMS</span>
                  </div>
                </div>
              ) : (
                <div className="mt-2 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-600">
                  <Clock className="w-4 h-4 mx-auto mb-1 text-slate-400" />
                  طلب الاستلام قيد المعالجة الميدانية، ولا يتطلب رمز OTP إضافي في الحالات الاعتيادية.
                </div>
              )}

              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-600 mb-2">الطلاب المشمولون في هذا النداء:</p>
                <div className="flex flex-wrap gap-2">
                  {activePickup.studentsData?.map(st => (
                    <div key={st.id} className="bg-slate-100 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 border border-slate-200">
                      <span>{st.name}</span>
                      <span className="text-[10px] text-slate-500 font-normal">({st.grade})</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!activePickup && (
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  اختيار الطلاب وإرسال النداء
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  حدد الطلاب الذين تود استدعاءهم الآن عند اقترابك من بوابة المدرسة
                </p>
              </div>

              <div className="space-y-2.5">
                {students.map(st => {
                  const isSelected = selectedStudentIds.includes(st.id);
                  return (
                    <div
                      key={st.id}
                      onClick={() => toggleStudent(st.id)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? 'border-emerald-700 bg-emerald-50/60 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-lg border flex items-center justify-center transition ${
                          isSelected ? 'bg-emerald-800 border-emerald-800 text-white' : 'border-slate-300'
                        }`}>
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </div>
                        <div>
                          <div className="font-bold text-sm text-slate-900">{st.name}</div>
                          <div className="text-xs text-slate-500">
                            {st.grade} • الشعبة ({st.section})
                          </div>
                        </div>
                      </div>

                      <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                        {st.tag}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                    <span>التحقق من الموقع الجغرافي (Geolocation & Haversine)</span>
                  </div>
                  <p className="text-slate-500 mt-0.5">
                    {school.meetingSimulationMode
                      ? 'وضع المحاكاة مفعّل: يمكنك إرسال النداء مباشرة لأغراض العرض'
                      : geoError
                      ? geoError
                      : coords
                      ? `تم تحديد الإحداثيات: ${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}`
                      : 'يلزم تحديد موقعك للتأكد من القرب من المدرسة'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleGetLocation}
                  disabled={geoLoading}
                  className="bg-white hover:bg-slate-100 text-slate-700 font-bold px-3 py-1.5 rounded-xl border border-slate-300 transition shrink-0"
                >
                  {geoLoading ? 'جاري التحديد...' : 'قراءة موقعي الآن'}
                </button>
              </div>

              {pickupError && (
                <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{pickupError}</span>
                  </div>
                  {isOutsideGeofenceError && onCreateDelegation && (
                    <button
                      type="button"
                      onClick={handleDelegateInstead}
                      className="px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shrink-0 w-full sm:w-auto"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>فوّض شخصاً آخر</span>
                    </button>
                  )}
                </div>
              )}

              <button
                onClick={handleCallPickup}
                disabled={submittingPickup || selectedStudentIds.filter(id => students.some(s => s.id === id)).length === 0}
                className="w-full bg-emerald-800 hover:bg-emerald-900 text-white font-bold py-4 px-6 rounded-2xl text-base transition shadow-md hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submittingPickup ? (
                  <span>جاري إرسال النداء للمدرسة...</span>
                ) : (
                  <>
                    <Car className="w-5 h-5" />
                    <span>
                      إرسال طلب النداء والاستلام ({selectedStudentIds.filter(id => students.some(s => s.id === id)).length} طلاب)
                    </span>
                  </>
                )}
              </button>
            </div>
          )}

          {lastDelivered && (
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>آخر عملية استلام مكتملة وموثقة: {lastDelivered.code}</span>
              </div>
              <span className="font-mono text-slate-500">
                {new Date(lastDelivered.deliveredAt || lastDelivered.createdAt).toLocaleTimeString('ar-SA')}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
};
