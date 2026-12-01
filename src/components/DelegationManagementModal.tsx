import React, { useState, useEffect } from 'react';
import { 
  UserCheck, 
  Plus, 
  Trash2, 
  X, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Car, 
  ShieldAlert, 
  Ban, 
  Check, 
  AlertCircle
} from 'lucide-react';
import { Delegation, Student, User } from '../types';

interface DelegationManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  delegations: Delegation[];
  students: Student[];
  onCreateDelegation: (data: any) => Promise<void>;
  onReviewDelegation?: (delegationId: string, action: 'approve' | 'reject', reason?: string) => Promise<void>;
  onRevokeDelegation: (delegationId: string) => Promise<void>;
}

const getRiyadhDateYmd = (offsetDays = 0): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(Date.now() + offsetDays * 24 * 3600 * 1000));

export const DelegationManagementModal: React.FC<DelegationManagementModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  delegations,
  students,
  onCreateDelegation,
  onReviewDelegation,
  onRevokeDelegation,
}) => {
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [formData, setFormData] = useState<any>({
    delegateName: '',
    delegatePhone: '',
    delegateNationalId: '',
    relationship: 'مستلم مفوض',
    studentIds: students.map(s => s.id),
    type: 'single_use',
    validFrom: getRiyadhDateYmd(0),
    validUntil: getRiyadhDateYmd(30),
    vehiclePlate: '',
    vehicleModel: '',
    vehicleColor: '',
    notes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    setFormData((prev: any) => ({
      ...prev,
      studentIds: students.map(s => s.id),
    }));
    setSubmitError(null);
  }, [currentUser.id, students]);

  if (!isOpen) return null;

  const isSchoolAdmin = currentUser.role === 'school_admin';

  const toggleFormStudent = (studentId: string) => {
    if (!students.some(s => s.id === studentId)) return;
    setFormData((prev: any) => {
      const exists = prev.studentIds.includes(studentId);
      return {
        ...prev,
        studentIds: exists
          ? prev.studentIds.filter((id: string) => id !== studentId)
          : [...prev.studentIds, studentId],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!formData.delegateName || !formData.delegatePhone || formData.studentIds.length === 0) {
      setSubmitError('يرجى إدخال اسم المفوض ورقم الجوال وتحديد طالب واحد على الأقل');
      return;
    }

    try {
      setIsSubmitting(true);
      await onCreateDelegation({
        delegateName: formData.delegateName,
        delegatePhone: formData.delegatePhone,
        delegateNationalId: formData.delegateNationalId,
        relationship: formData.relationship,
        studentIds: formData.studentIds,
        type: formData.type,
        validFrom: formData.validFrom,
        validUntil: formData.validUntil,
        vehicle: formData.vehiclePlate ? {
          plateNumber: formData.vehiclePlate,
          model: formData.vehicleModel || 'غير محدد',
          color: formData.vehicleColor || 'غير محدد',
        } : undefined,
        notes: formData.notes,
      });
      setIsAddingNew(false);
      setFormData({
        delegateName: '',
        delegatePhone: '',
        delegateNationalId: '',
        relationship: 'مستلم مفوض',
        studentIds: students.map(s => s.id),
        type: 'temporary',
        validFrom: getRiyadhDateYmd(0),
        validUntil: getRiyadhDateYmd(30),
        vehiclePlate: '',
        vehicleModel: '',
        vehicleColor: '',
        notes: '',
      });
    } catch (err: any) {
      setSubmitError(err?.message || 'فشل إنشاء التفويض');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">سارٍ ومعتمد</span>;
      case 'pending_approval':
        return <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full animate-pulse">بانتظار اعتماد المدرسة</span>;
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

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'single_use':
        return 'لمرة واحدة فقط';
      case 'temporary':
        return 'مؤقت لفترة محددة';
      case 'recurring':
        return 'دائم ومستمر';
      case 'transport_fleet':
        return 'أسطول نقل / باص مدرسي';
      default:
        return type;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full text-right shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-zinc-100 flex items-center justify-between bg-emerald-950 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black">إدارة المستلمين المفوضين</h3>
              <p className="text-xs text-emerald-300/80">
                {isSchoolAdmin ? 'اعتماد ومراجعة تفويضات أولياء الأمور' : 'تفويض سائق خاص أو قريب لاستلام الأبناء بأمان'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-emerald-400 hover:text-white rounded-lg hover:bg-emerald-900 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 text-xs">
          
          {!isAddingNew ? (
            <div className="space-y-4">
              
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div>
                  <h4 className="font-bold text-emerald-950 text-sm">التفويضات المسجلة ({delegations.length})</h4>
                  <p className="text-[11px] text-zinc-500 mt-0.5">يخضع كل مفوض للتحقق ومطابقة الهوية قبل التسليم الميداني.</p>
                </div>

                {!isSchoolAdmin && (
                  <button
                    onClick={() => setIsAddingNew(true)}
                    className="px-4 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-bold transition-all shadow-md flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة مفوض جديد</span>
                  </button>
                )}
              </div>

              {delegations.length === 0 ? (
                <div className="p-10 text-center text-zinc-400 bg-zinc-50 rounded-2xl border border-zinc-100">
                  <UserCheck className="w-10 h-10 text-zinc-300 mx-auto mb-2" />
                  <p className="font-bold">لا يوجد مفوضون مسجلون حالياً</p>
                  <p className="text-[11px] mt-1">يمكنك إضافة سائق أو قريب لاستلام الأبناء عند الحاجة.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {delegations.map(del => {
                    const coveredStudents = students.filter(s => del.studentIds.includes(s.id));

                    return (
                      <div
                        key={del.id}
                        className="p-4 rounded-2xl border border-zinc-200 bg-zinc-50/80 hover:bg-white hover:border-emerald-300 transition-all shadow-sm"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-zinc-200/60 gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-emerald-950">{del.delegateName}</span>
                            <span className="text-[11px] text-zinc-500">({del.relationship})</span>
                            {getStatusBadge(del.status)}
                          </div>

                          <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/60 px-2.5 py-0.5 rounded-full">
                            {getTypeLabel(del.type)}
                          </span>
                        </div>

                        {/* Details grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2.5 text-zinc-600">
                          <div>
                            <span className="text-[10px] text-zinc-400 block">رقم الجوال:</span>
                            <span className="font-mono font-bold">{del.delegatePhone}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-400 block">رقم الهوية / الإقامة:</span>
                            <span className="font-mono">{del.delegateNationalIdMasked}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-400 block">صلاحية التفويض:</span>
                            <span>حتى {del.validUntil.split('T')[0]}</span>
                          </div>
                        </div>

                        {/* Vehicle details if any */}
                        {del.vehicle && (
                          <div className="mt-2 text-[11px] bg-white p-2 rounded-xl border border-zinc-200/70 flex items-center gap-2 text-zinc-700">
                            <Car className="w-3.5 h-3.5 text-emerald-700" />
                            <span>بيانات المركبة: {del.vehicle.plateNumber} ({del.vehicle.model} - {del.vehicle.color})</span>
                          </div>
                        )}

                        {/* Covered students */}
                        <div className="mt-2 text-[11px]">
                          <span className="text-zinc-500">الطلاب المفوض باستلامهم: </span>
                          <span className="font-bold text-emerald-950">
                            {coveredStudents.map(s => s.name).join('، ') || 'جميع الأبناء'}
                          </span>
                        </div>

                        {/* Actions */}
                        <div className="mt-3 pt-2 border-t border-zinc-200/60 flex items-center justify-between">
                          <span className="text-[10px] text-zinc-400 font-mono">
                            تم الإنشاء: {new Date(del.createdAt).toLocaleDateString('ar-SA')}
                          </span>

                          <div className="flex items-center gap-2">
                            {/* Admin Approval Buttons */}
                            {isSchoolAdmin && del.status === 'pending_approval' && onReviewDelegation && (
                              <>
                                <button
                                  onClick={() => onReviewDelegation(del.id, 'approve')}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>اعتماد التفويض</span>
                                </button>
                                <button
                                  onClick={() => onReviewDelegation(del.id, 'reject', 'بيانات غير مكتملة')}
                                  className="px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 font-bold text-xs flex items-center gap-1"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>رفض</span>
                                </button>
                              </>
                            )}

                            {/* Revoke Button */}
                            {(del.status === 'active' || del.status === 'pending_approval') && (
                              <button
                                onClick={() => onRevokeDelegation(del.id)}
                                className="px-3 py-1 rounded-lg bg-zinc-200 hover:bg-red-100 text-zinc-700 hover:text-red-700 font-bold transition-all flex items-center gap-1 text-[11px]"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>إلغاء التفويض فوراً</span>
                              </button>
                            )}
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              )}

            </div>
          ) : (
            // ADD NEW DELEGATION FORM
            <form onSubmit={handleSubmit} className="space-y-4">
              {submitError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}
              <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
                <h4 className="font-black text-emerald-950 text-sm">تسجيل مفوض استلام جديد</h4>
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className="text-zinc-500 hover:text-zinc-800 font-bold"
                >
                  رجوع للقائمة
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">اسم المفوض الثلاثي</label>
                  <input
                    type="text"
                    required
                    value={formData.delegateName}
                    onChange={e => setFormData({ ...formData, delegateName: e.target.value })}
                    placeholder="مثال: صالح بن سعد الغامدي"
                    className="w-full border border-zinc-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">رقم الجوال</label>
                  <input
                    type="tel"
                    required
                    value={formData.delegatePhone}
                    onChange={e => setFormData({ ...formData, delegatePhone: e.target.value })}
                    placeholder="05XXXXXXXX"
                    className="w-full border border-zinc-200 rounded-xl p-2.5 font-mono focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">رقم الهوية / الإقامة</label>
                  <input
                    type="text"
                    value={formData.delegateNationalId}
                    onChange={e => setFormData({ ...formData, delegateNationalId: e.target.value })}
                    placeholder="10XXXXXXXX"
                    className="w-full border border-zinc-200 rounded-xl p-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">صلة القرابة / الصفة</label>
                  <select
                    value={formData.relationship}
                    onChange={e => setFormData({ ...formData, relationship: e.target.value })}
                    className="w-full border border-zinc-200 rounded-xl p-2.5"
                  >
                    <option value="سائق خاص">سائق خاص</option>
                    <option value="العم / الخال">العم / الخال</option>
                    <option value="الجد">الجد</option>
                    <option value="الأخ الأكبر">الأخ الأكبر</option>
                    <option value="باص نقل مدرسي">باص نقل مدرسي</option>
                    <option value="مستلم مفوض">مستلم مفوض آخر</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">نوع التفويض</label>
                  <select
                    value={formData.type}
                    onChange={e => setFormData({ ...formData, type: e.target.value })}
                    className="w-full border border-zinc-200 rounded-xl p-2.5"
                  >
                    <option value="temporary">مؤقت لفترة محددة</option>
                    <option value="single_use">لمرة واحدة فقط (اليوم)</option>
                    <option value="recurring">دائم ومستمر للعام الدراسي</option>
                    <option value="transport_fleet">أسطول نقل / باص</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">صالح حتى تاريخ</label>
                  <input
                    type="date"
                    value={formData.validUntil}
                    onChange={e => setFormData({ ...formData, validUntil: e.target.value })}
                    className="w-full border border-zinc-200 rounded-xl p-2.5"
                  />
                </div>
              </div>

              {/* Students selection (strictly current user's children) */}
              <div>
                <label className="font-bold text-zinc-700 block mb-2">
                  تحديد الطلاب المشمولين بالتفويض (من أبنائك فقط):
                </label>
                {students.length === 0 ? (
                  <p className="text-red-600 font-bold">لا يوجد طلاب مرتبطون بحسابك للتفويض.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {students.map(st => {
                      const checked = formData.studentIds.includes(st.id);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => toggleFormStudent(st.id)}
                          className={`p-2.5 rounded-xl border text-right flex items-center justify-between transition ${
                            checked
                              ? 'border-emerald-700 bg-emerald-50 text-emerald-950 font-bold'
                              : 'border-zinc-200 bg-white text-zinc-700'
                          }`}
                        >
                          <div>
                            <div>{st.name}</div>
                            <div className="text-[10px] text-zinc-500 font-normal">{st.grade} • شعبة {st.section}</div>
                          </div>
                          <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                            checked ? 'bg-emerald-700 border-emerald-700 text-white' : 'border-zinc-300'
                          }`}>
                            {checked && <Check className="w-3 h-3" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Vehicle info (Optional) */}
              <div className="bg-zinc-50 p-3 rounded-2xl border border-zinc-200/80">
                <label className="font-bold text-zinc-800 block mb-2">بيانات المركبة (اختياري لتسهيل المطابقة):</label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="رقم اللوحة"
                    value={formData.vehiclePlate}
                    onChange={e => setFormData({ ...formData, vehiclePlate: e.target.value })}
                    className="border border-zinc-200 rounded-xl p-2 text-center font-mono"
                  />
                  <input
                    type="text"
                    placeholder="الموديل / النوع"
                    value={formData.vehicleModel}
                    onChange={e => setFormData({ ...formData, vehicleModel: e.target.value })}
                    className="border border-zinc-200 rounded-xl p-2 text-center"
                  />
                  <input
                    type="text"
                    placeholder="اللون"
                    value={formData.vehicleColor}
                    onChange={e => setFormData({ ...formData, vehicleColor: e.target.value })}
                    className="border border-zinc-200 rounded-xl p-2 text-center"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-bold shadow-md"
                >
                  {isSubmitting ? 'جاري الحفظ...' : 'حفظ وإرسال للاعتماد'}
                </button>
              </div>
            </form>
          )}

        </div>

      </div>
    </div>
  );
};
