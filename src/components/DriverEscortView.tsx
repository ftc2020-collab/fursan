import React, { useState, useEffect } from 'react';
import {
  Bus,
  Key,
  AlertCircle,
  Send,
  Check,
  FileText,
  UserCheck,
  User as UserIcon,
  GraduationCap,
} from 'lucide-react';
import { User, Student, PickupRequest, School, Delegation } from '../types';

interface DriverEscortViewProps {
  currentUser: User;
  school: School;
  students: Student[];
  pickupRequests: PickupRequest[];
  delegations?: Delegation[];
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  onSubmitRegistration?: (studentIds?: string[]) => Promise<void>;
  onCreatePickup: (studentIds: string[], lat?: number, lon?: number) => Promise<void>;
  registrationPending?: boolean;
}

export const DriverEscortView: React.FC<DriverEscortViewProps> = ({
  currentUser,
  school,
  students,
  pickupRequests,
  delegations = [],
  activeTab = 'driver_call',
  onTabChange,
  onCreatePickup,
}) => {
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [submittingPickup, setSubmittingPickup] = useState(false);
  const [pickupError, setPickupError] = useState<string | null>(null);

  // Strict reset when switching users or when authorized student list changes
  useEffect(() => {
    setSelectedStudentIds([]);
    setPickupError(null);
    setSubmittingPickup(false);
  }, [currentUser.id, students]);

  const myPickups = pickupRequests.filter(pr => pr.requesterId === currentUser.id);
  const myDelegations = delegations.filter(
    d => d.delegatePhone === currentUser.phone || d.delegateNationalIdMasked === currentUser.nationalIdMasked
  );

  // Active pickup
  const activePickup = myPickups.find(pr =>
    ['submitted', 'pending_approval', 'accepted', 'preparing_student', 'heading_to_gate', 'ready_at_gate', 'verified'].includes(pr.status)
  );

  const toggleSelectAll = () => {
    if (selectedStudentIds.length === students.length && students.length > 0) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(students.map(s => s.id));
    }
  };

  const toggleStudent = (id: string) => {
    if (!students.some(s => s.id === id)) return;
    if (selectedStudentIds.includes(id)) {
      setSelectedStudentIds(selectedStudentIds.filter(s => s !== id));
    } else {
      setSelectedStudentIds([...selectedStudentIds, id]);
    }
  };

  const handleSendGroupPickup = async () => {
    const validSelected = selectedStudentIds.filter(id => students.some(s => s.id === id));
    if (validSelected.length === 0) return;
    setPickupError(null);
    setSubmittingPickup(true);
    try {
      if (school.meetingSimulationMode) {
        await onCreatePickup(validSelected, school.latitude, school.longitude);
        setSubmittingPickup(false);
      } else {
        if ('geolocation' in navigator) {
          let settled = false;
          const timerId = window.setTimeout(() => {
            if (settled) return;
            settled = true;
            setPickupError('انتهت مهلة تحديد الموقع الجغرافي (8 ثوانٍ) دون استجابة. يرجى السماح بالوصول للموقع والمحاولة مجدداً.');
            setSubmittingPickup(false);
          }, 8000);

          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              if (settled) return;
              settled = true;
              window.clearTimeout(timerId);
              try {
                await onCreatePickup(validSelected, pos.coords.latitude, pos.coords.longitude);
              } catch (err: any) {
                setPickupError(err.message || 'فشل إرسال النداء');
              } finally {
                setSubmittingPickup(false);
              }
            },
            async () => {
              if (settled) return;
              settled = true;
              window.clearTimeout(timerId);
              try {
                await onCreatePickup(validSelected, undefined, undefined);
              } catch (apiErr: any) {
                setPickupError(apiErr.message || 'تعذر تحديد الموقع الجغرافي، يرجى السماح بتحديد الموقع والمحاولة مجدداً');
              } finally {
                setSubmittingPickup(false);
              }
            },
            { timeout: 8000, enableHighAccuracy: true }
          );
          return;
        } else {
          await onCreatePickup(validSelected, undefined, undefined);
          setSubmittingPickup(false);
        }
      }
    } catch (err: any) {
      setPickupError(err.message || 'تعذر إرسال النداء');
      setSubmittingPickup(false);
    }
  };

  const getStatusArabic = (status: string) => {
    switch (status) {
      case 'submitted':
      case 'pending_approval':
        return 'بانتظار موافقة مشرف المدرسة';
      case 'accepted':
        return 'تم اعتماد النداء وجاري التجهيز';
      case 'preparing_student':
        return 'جاري تجهيز الطلاب بالفصل';
      case 'heading_to_gate':
        return 'الطلاب في طريقهم للبوابة';
      case 'ready_at_gate':
        return 'جاهزون الآن عند البوابة';
      case 'verified':
        return 'تم التحقق ومطابقة الهوية';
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

  const getDelegationBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">سارٍ ومعتمد</span>;
      case 'pending_approval':
        return <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">بانتظار اعتماد المدرسة</span>;
      case 'consumed':
        return <span className="bg-slate-200 text-slate-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">مستهلك (تم الاستلام)</span>;
      case 'revoked':
        return <span className="bg-zinc-100 text-zinc-600 text-[11px] font-bold px-2.5 py-0.5 rounded-full">ملغى</span>;
      case 'rejected':
        return <span className="bg-red-100 text-red-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">مرفوض من المدرسة</span>;
      case 'expired':
        return <span className="bg-zinc-100 text-zinc-500 text-[11px] font-bold px-2.5 py-0.5 rounded-full">منتهي الصلاحية</span>;
      default:
        return null;
    }
  };

  const otpCodeToDisplay = activePickup?.exceptionalOtp?.plainCodeForRequesterOnly || activePickup?.otpCode;

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-right">
      {/* Top Banner */}
      <div className="bg-emerald-950 border border-emerald-800 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Bus className="w-5 h-5 text-amber-400" />
            <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-400/40 px-2.5 py-0.5 rounded font-bold">
              واجهة المستلم المفوض / سائق النقل
            </span>
          </div>
          <h2 className="text-xl font-black text-white">{currentUser.name}</h2>
          <p className="text-xs text-emerald-300/80 mt-1">
            {school.name} • يظهر لك فقط الطلاب المشمولون بتفويض سارٍ ومعتمد.
          </p>
        </div>

        <div className="bg-emerald-900/80 px-4 py-2 rounded-2xl border border-emerald-700/80 text-xs">
          <span className="text-emerald-300/80 block">الطلاب المتاحون حالياً:</span>
          <span className="font-mono text-xl font-black text-amber-300">{students.length} طالب</span>
        </div>
      </div>

      {/* TAB: الطلاب المفوضون (driver_students) */}
      {activeTab === 'driver_students' && (
        <div className="bg-white rounded-3xl p-6 shadow-md border border-emerald-100 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h3 className="text-base font-black text-emerald-950 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-700" />
                <span>الطلاب المفوضون لاستلامهم ({students.length})</span>
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">الطلاب المرتبطون بتفويض نشط لحسابك</p>
            </div>
            {onTabChange && (
              <button
                onClick={() => onTabChange('driver_call')}
                className="text-xs font-bold bg-emerald-900 hover:bg-emerald-800 text-amber-300 px-3.5 py-2 rounded-xl transition"
              >
                الانتقال لإرسال نداء
              </button>
            )}
          </div>

          {students.length === 0 ? (
            <div className="p-8 text-center text-zinc-400 bg-zinc-50 rounded-2xl text-xs">
              لا يوجد طلاب مرتبطون بتفويض نشط لحسابك حالياً.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {students.map(st => (
                <div key={st.id} className="p-4 rounded-2xl border border-zinc-200 bg-zinc-50/70">
                  <h4 className="font-bold text-sm text-emerald-950">{st.name}</h4>
                  <p className="text-xs text-zinc-500 mt-1">{st.grade} • شعبة {st.section}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: الطلبات (driver_requests) */}
      {activeTab === 'driver_requests' && (
        <div className="bg-white rounded-3xl p-6 shadow-md border border-emerald-100 space-y-4">
          <div className="pb-3 border-b border-zinc-100">
            <h3 className="text-base font-black text-emerald-950 flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-700" />
              <span>سجل طلبات الاستلام ({myPickups.length})</span>
            </h3>
          </div>

          {myPickups.length === 0 ? (
            <div className="p-8 text-center text-zinc-400 bg-zinc-50 rounded-2xl text-xs">
              لم تقم بإرسال أي طلب استلام حتى الآن.
            </div>
          ) : (
            <div className="space-y-3">
              {myPickups.map(pr => (
                <div key={pr.id} className="p-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-emerald-950 bg-white border border-zinc-200 px-2.5 py-0.5 rounded-lg">
                      {pr.code}
                    </span>
                    <span className="font-bold text-emerald-800">{getStatusArabic(pr.status)}</span>
                  </div>
                  <div className="text-zinc-700">
                    الطلاب: <strong>{pr.studentsData?.map(s => s.name).join('، ') || pr.studentIds.join('، ')}</strong>
                  </div>
                  <div className="text-[10px] text-zinc-400 font-mono">
                    {new Date(pr.createdAt).toLocaleTimeString('ar-SA')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: التفويضات (driver_delegations) */}
      {activeTab === 'driver_delegations' && (
        <div className="bg-white rounded-3xl p-6 shadow-md border border-emerald-100 space-y-4">
          <div className="pb-3 border-b border-zinc-100">
            <h3 className="text-base font-black text-emerald-950 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-700" />
              <span>التفويضات المسجلة لي ({myDelegations.length})</span>
            </h3>
          </div>

          {myDelegations.length === 0 ? (
            <div className="p-8 text-center text-zinc-400 bg-zinc-50 rounded-2xl text-xs">
              لا توجد سجلات تفويض لهذا الحساب.
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {myDelegations.map(del => (
                <div key={del.id} className="p-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-emerald-950">تفويض من: {del.guardianName}</span>
                    {getDelegationBadge(del.status)}
                  </div>
                  <div className="text-zinc-600">
                    النوع: <strong>{del.type === 'single_use' ? 'لمرة واحدة' : del.type === 'temporary' ? 'مؤقت' : 'مستمر'}</strong>
                    <span className="mx-2">•</span>
                    صالح حتى: <span className="font-mono">{del.validUntil.split('T')[0]}</span>
                  </div>
                  {del.status === 'consumed' && (
                    <p className="text-amber-800 bg-amber-50 p-2 rounded-xl border border-amber-200 font-medium">
                      تم استهلاك تفويض المرة الواحدة بعد إتمام التسليم ولا يمكن استخدامه لطلب ثانٍ.
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: الحساب (driver_profile) */}
      {activeTab === 'driver_profile' && (
        <div className="bg-white rounded-3xl p-6 shadow-md border border-emerald-100 space-y-4 text-xs">
          <div className="pb-3 border-b border-zinc-100">
            <h3 className="text-base font-black text-emerald-950 flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-emerald-700" />
              <span>بيانات حساب المستلم المفوض</span>
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200">
              <span className="text-zinc-400 block">الاسم</span>
              <span className="font-bold text-sm text-emerald-950">{currentUser.name}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200">
              <span className="text-zinc-400 block">رقم الجوال</span>
              <span className="font-mono font-bold text-sm text-emerald-950">{currentUser.phone}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200">
              <span className="text-zinc-400 block">المدرسة</span>
              <span className="font-bold text-emerald-950">{school.name}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200">
              <span className="text-zinc-400 block">حالة الاعتماد</span>
              <span className="font-bold text-emerald-800">{currentUser.isApproved ? 'معتمد' : 'بانتظار الاعتماد'}</span>
            </div>
          </div>
        </div>
      )}

      {/* DEFAULT TAB: إرسال نداء (driver_call) */}
      {(activeTab === 'driver_call' || ![
        'driver_students',
        'driver_requests',
        'driver_delegations',
        'driver_profile',
      ].includes(activeTab)) && (
        <>
          {pickupError && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{pickupError}</span>
            </div>
          )}

          {/* ACTIVE PICKUP CARD */}
          {activePickup && (
            <div className="bg-white rounded-3xl p-6 shadow-xl border-2 border-emerald-600 space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <div>
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
                    طلب نداء نشط • {activePickup.code}
                  </span>
                  <p className="text-xs text-zinc-500 mt-1">
                    المرحلة الحالية: <strong className="text-emerald-950 font-bold">{getStatusArabic(activePickup.status)}</strong>
                  </p>
                </div>
                <span className="text-xs font-bold bg-amber-50 text-amber-800 px-3 py-1 rounded-xl border border-amber-200">
                  {activePickup.gateName}
                </span>
              </div>

              {otpCodeToDisplay && (
                <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-950 to-emerald-900 text-white text-center shadow-lg border border-amber-400/40">
                  <div className="flex items-center justify-center gap-2 text-amber-300 text-xs font-bold mb-1">
                    <Key className="w-4 h-4" />
                    <span>رمز التحقق الاستثنائي (OTP)</span>
                  </div>
                  <p className="text-xs text-emerald-200 mb-3">
                    أبرز هذا الرمز لمشرف البوابة لتسليم الطلاب المفوضين
                  </p>
                  <div className="inline-block bg-white text-emerald-950 px-6 py-3 rounded-2xl font-mono text-4xl font-black tracking-widest shadow-inner border-2 border-amber-400">
                    {otpCodeToDisplay}
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-bold text-zinc-600 mb-2">الطلاب الجاري استلامهم:</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {activePickup.studentsData?.map(st => (
                    <div key={st.id} className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100 text-xs text-emerald-950 font-bold">
                      <div>{st.name}</div>
                      <div className="text-[10px] text-emerald-700 font-normal">{st.grade} • شعبة {st.section}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SELECT STUDENTS & CALL DISPATCH */}
          <div className="bg-white rounded-3xl p-6 shadow-md border border-emerald-100">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100 mb-4">
              <div>
                <h3 className="text-base font-black text-emerald-950">قائمة الطلاب المتاح استلامهم</h3>
                <p className="text-xs text-zinc-500 mt-0.5">اختر الطلاب الذين ترغب في استدعائهم الآن للبوابة</p>
              </div>

              {students.length > 0 && (
                <button
                  onClick={toggleSelectAll}
                  className="text-xs font-bold text-emerald-800 hover:text-emerald-900 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 transition-all"
                >
                  {selectedStudentIds.length === students.length ? 'إلغاء تحديد الكل' : 'تحديد جميع الطلاب'}
                </button>
              )}
            </div>

            {students.length === 0 ? (
              <div className="p-8 text-center text-zinc-400 bg-zinc-50 rounded-2xl text-xs">
                {myDelegations.some(d => d.status === 'consumed')
                  ? 'تم استهلاك تفويض المرة الواحدة ولا يوجد تفويض نشط آخر حالياً.'
                  : 'لا يوجد طلاب مرتبطون بتفويض نشط لحسابك حالياً.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                {students.map(st => {
                  const isSelected = selectedStudentIds.includes(st.id);
                  return (
                    <div
                      key={st.id}
                      onClick={() => toggleStudent(st.id)}
                      className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                        isSelected
                          ? 'border-emerald-700 bg-emerald-50/80 text-emerald-950 shadow-sm'
                          : 'border-zinc-200 hover:border-emerald-300 bg-white'
                      }`}
                    >
                      <div>
                        <h4 className="font-bold text-sm">{st.name}</h4>
                        <p className="text-xs text-zinc-500 mt-0.5">{st.grade} • شعبة {st.section}</p>
                      </div>

                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center border ${
                        isSelected ? 'bg-emerald-700 border-emerald-700 text-white' : 'border-zinc-300 bg-zinc-50'
                      }`}>
                        {isSelected && <Check className="w-4 h-4" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              onClick={handleSendGroupPickup}
              disabled={selectedStudentIds.length === 0 || submittingPickup || !!activePickup || students.length === 0}
              className={`w-full py-3.5 rounded-2xl font-black text-sm transition-all shadow-lg flex items-center justify-center gap-2 ${
                selectedStudentIds.length === 0 || submittingPickup || !!activePickup || students.length === 0
                  ? 'bg-zinc-200 text-zinc-400 cursor-not-allowed'
                  : 'bg-emerald-900 hover:bg-emerald-800 text-amber-300'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>
                {submittingPickup
                  ? 'جاري فحص النطاق الجغرافي وإرسال الطلب...'
                  : `إرسال نداء استلام لـ (${selectedStudentIds.length}) طلاب`}
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
