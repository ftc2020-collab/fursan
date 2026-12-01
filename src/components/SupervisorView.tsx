import React, { useState } from 'react';
import { 
  Key, 
  Car, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ShieldCheck, 
  Search,
  Users,
  Check,
  DoorOpen,
  Send,
  AlertTriangle,
  FileCheck
} from 'lucide-react';
import { PickupRequest, School, User, Student } from '../types';

interface SupervisorViewProps {
  school: School;
  currentUser: User;
  pickupRequests: PickupRequest[];
  students?: Student[];
  currentSubTab?: string;
  onVerifyOtp: (requestId: string, otp: string) => Promise<void>;
  onConfirmDelivery: (requestId: string, step: 'ready_at_gate' | 'delivered') => Promise<void>;
  onPartialDeliver?: (requestId: string, studentId: string, status: string) => Promise<void>;
}

export const SupervisorView: React.FC<SupervisorViewProps> = ({
  school,
  currentUser,
  pickupRequests,
  students = [],
  currentSubTab = 'supervisor_approved',
  onVerifyOtp,
  onConfirmDelivery,
  onPartialDeliver,
}) => {
  const [selectedRequestForOtp, setSelectedRequestForOtp] = useState<PickupRequest | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Filter requests according to Gate Supervisor role
  // Stages: heading_to_gate, ready_at_gate, verified, delivered
  const activeRequests = pickupRequests.filter(r => 
    ['heading_to_gate', 'ready_at_gate', 'verified'].includes(r.status)
  );

  const deliveredRequests = pickupRequests.filter(r => 
    r.status === 'delivered' || r.status === 'partial_group_delivered'
  );

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequestForOtp || !otpInput) return;
    setOtpError(null);
    setLoading(true);
    try {
      await onVerifyOtp(selectedRequestForOtp.id, otpInput);
      setSelectedRequestForOtp(null);
      setOtpInput('');
    } catch (err: any) {
      setOtpError(err.message || 'رمز التحقق غير صحيح، يرجى المحاولة مجدداً');
    } finally {
      setLoading(false);
    }
  };

  const getStudentById = (id: string) => {
    return students.find(s => s.id === id);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-right">
      
      {/* Top Banner */}
      <div className="bg-emerald-950 border border-emerald-800 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <DoorOpen className="w-5 h-5 text-amber-400" />
            <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-400/40 px-2.5 py-0.5 rounded font-bold">
              {currentUser.assignedGateId ? `مشرف بوابة معتمد` : 'مشرف عام البوابات'}
            </span>
          </div>
          <h2 className="text-xl font-black text-white">منصة مشرف البوابة والحارس الميداني</h2>
          <p className="text-xs text-emerald-300/80 mt-1">
            {school.name} • مطابقة الطلاب وتأكيد ركوب المركبة وتوثيق الخروج الآمن.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-emerald-900/80 px-4 py-2.5 rounded-2xl border border-emerald-700/80 text-xs">
          <div>
            <span className="text-emerald-300/80 block">الطلاب الواصلون للبوابة:</span>
            <span className="font-mono text-xl font-black text-amber-300">{activeRequests.length}</span>
          </div>
          <div className="pr-3 border-r border-emerald-800">
            <span className="text-emerald-300/80 block">المسلّمون اليوم:</span>
            <span className="font-mono text-xl font-black text-emerald-300">{deliveredRequests.length}</span>
          </div>
        </div>
      </div>

      {/* Sub-View: Active Arrivals at Gate */}
      {(currentSubTab === 'supervisor_approved' || currentSubTab === 'supervisor_gate' || !currentSubTab) && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-emerald-950">الطلاب المعتمد خروجهم نحو البوابة</h3>
            <span className="text-xs text-zinc-500">{activeRequests.length} طلب بانتظار التسليم</span>
          </div>

          {activeRequests.length === 0 ? (
            <div className="bg-white rounded-3xl border border-emerald-100 p-12 text-center shadow-sm">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
              <h4 className="text-base font-bold text-emerald-950">طابور البوابة فارغ</h4>
              <p className="text-xs text-zinc-500 mt-1">لا يوجد طلاب متجهين للبوابة حالياً.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeRequests.map(req => {
                const reqStudents = req.studentIds.map(getStudentById).filter(Boolean) as Student[];
                const needsOtp = req.exceptionalOtp?.required && !req.exceptionalOtp.verified;

                return (
                  <div
                    key={req.id}
                    className="bg-white rounded-3xl border border-emerald-100 shadow-md p-5 flex flex-col justify-between hover:border-emerald-300 transition-all"
                  >
                    <div>
                      {/* Top Code & Gate */}
                      <div className="flex items-center justify-between pb-3 border-b border-zinc-100 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-black bg-emerald-50 text-emerald-900 px-2.5 py-1 rounded-xl border border-emerald-200">
                            {req.code}
                          </span>
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            req.requesterRole === 'guardian' ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'
                          }`}>
                            {req.requesterRole === 'guardian' ? 'ولي الأمر' : 'سائق / مفوض'}
                          </span>
                        </div>
                        <span className="text-xs font-bold bg-amber-50 text-amber-800 px-2.5 py-1 rounded-xl border border-amber-200">
                          {req.gateName}
                        </span>
                      </div>

                      {/* Requester name */}
                      <div className="mb-3">
                        <p className="text-xs text-zinc-400">المستلم المنتظر بالمركبة:</p>
                        <p className="text-sm font-bold text-emerald-950">{req.requesterName}</p>
                        {req.vehicle && (
                          <div className="flex items-center gap-1.5 text-xs text-zinc-600 mt-1">
                            <Car className="w-3.5 h-3.5 text-emerald-700" />
                            <span>{req.vehicle.plateNumber} ({req.vehicle.model} - {req.vehicle.color})</span>
                          </div>
                        )}
                      </div>

                      {/* Students List inside request */}
                      <div className="space-y-2 mb-4">
                        <p className="text-[11px] font-bold text-zinc-500">الطلاب المطلوب تسليمهم ({reqStudents.length}):</p>
                        {reqStudents.map(student => {
                          const subStatus = req.studentStatuses?.[student.id]?.status || req.status;

                          return (
                            <div key={student.id} className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-100 flex items-center justify-between">
                              <div>
                                <p className="text-xs font-bold text-emerald-950">{student.name}</p>
                                <p className="text-[10px] text-zinc-500">{student.grade} • شعبة {student.section}</p>
                              </div>

                              {/* Partial Delivery Toggle */}
                              {onPartialDeliver && (
                                <div className="flex items-center gap-1">
                                  {subStatus === 'delivered' ? (
                                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                                      ✓ تم الاستلام
                                    </span>
                                  ) : (
                                    <button
                                      onClick={() => onPartialDeliver(req.id, student.id, 'delivered')}
                                      className="text-[10px] font-bold bg-zinc-200 hover:bg-emerald-100 hover:text-emerald-800 px-2 py-1 rounded-lg transition-all"
                                    >
                                      تسليم فردي
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Exceptional OTP Required Warning */}
                      {needsOtp && (
                        <div className="mb-4 bg-amber-50 border border-amber-300 rounded-xl p-3 flex items-center gap-2 text-amber-900 text-xs">
                          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                          <div>
                            <span className="font-bold block">مطلوب التحقق الاستثنائي (OTP)</span>
                            <span className="text-[11px] text-amber-800">{req.exceptionalOtp?.reason || 'تحقق إضافي مطلوب من المدرسة'}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-2 pt-3 border-t border-zinc-100">
                      {req.status === 'heading_to_gate' && (
                        <button
                          onClick={() => onConfirmDelivery(req.id, 'ready_at_gate')}
                          className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-emerald-950 font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                        >
                          <Clock className="w-4 h-4" />
                          <span>تأكيد وصول الطالب للبوابة (جاهز)</span>
                        </button>
                      )}

                      {needsOtp ? (
                        <button
                          onClick={() => {
                            setSelectedRequestForOtp(req);
                            setOtpInput('');
                            setOtpError(null);
                          }}
                          className="w-full py-2.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                        >
                          <Key className="w-4 h-4" />
                          <span>إدخال وتحقق من رمز OTP</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => onConfirmDelivery(req.id, 'delivered')}
                          className="w-full py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-4 h-4" />
                          <span>تأكيد ركوب المركبة والتسليم النهائي</span>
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

      {/* Sub-View: Delivery History */}
      {currentSubTab === 'supervisor_history' && (
        <div className="bg-white rounded-3xl border border-emerald-100 shadow-xl p-6">
          <h3 className="text-base font-black text-emerald-950 mb-1">سجل الطلاب المسلّمين عبر البوابة اليوم</h3>
          <p className="text-xs text-zinc-500 mb-4">توثيق بالدقيقة والثانية لكافة عمليات التسليم.</p>

          <div className="space-y-2.5">
            {deliveredRequests.length === 0 ? (
              <p className="text-xs text-zinc-400 py-6 text-center">لم تسجل عمليات تسليم مكتملة بعد.</p>
            ) : (
              deliveredRequests.map(req => (
                <div key={req.id} className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200/80 flex items-center justify-between text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-emerald-900">{req.code}</span>
                      <span className="font-bold text-zinc-900">{req.requesterName}</span>
                      <span className="text-zinc-400">({req.gateName})</span>
                    </div>
                    <p className="text-zinc-500 text-[11px] mt-0.5">
                      عدد الطلاب: {req.studentIds.length} • وقت التسليم: {req.deliveredAt ? new Date(req.deliveredAt).toLocaleTimeString('ar-SA') : 'مكتمل'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                    ✓ تم التسليم بنجاح
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* OTP Verification Modal */}
      {selectedRequestForOtp && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-right shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto mb-3">
              <Key className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-black text-emerald-950 text-center">التحقق الاستثنائي من رمز OTP</h3>
            <p className="text-xs text-zinc-500 text-center mt-1">
              اطلب من المستلم إبراز الرمز المكون من 6 أرقام الظاهر على شاشة هاتفه
            </p>

            {otpError && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{otpError}</span>
              </div>
            )}

            <form onSubmit={handleVerify} className="mt-5 space-y-4">
              <input
                type="text"
                maxLength={6}
                value={otpInput}
                onChange={e => setOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="------"
                autoFocus
                className="w-full text-center tracking-[0.4em] font-mono text-3xl font-black py-3 rounded-2xl border-2 border-zinc-300 focus:border-emerald-600 focus:outline-none"
                dir="ltr"
              />

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedRequestForOtp(null)}
                  className="w-1/3 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-xs"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={loading || otpInput.length !== 6}
                  className="w-2/3 py-2.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-black text-xs shadow-md transition-all disabled:opacity-50"
                >
                  {loading ? 'جاري التحقق...' : 'تأكيد الرمز ومطابقة الهوية'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
