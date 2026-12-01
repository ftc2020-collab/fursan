import React, { useState } from 'react';
import { 
  Building2, 
  CalendarCheck, 
  Users, 
  Sliders, 
  ShieldCheck, 
  KeyRound, 
  BarChart3, 
  FileText, 
  Plus, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  ArrowUpRight, 
  RotateCw, 
  Search,
  Lock,
  Edit,
  ExternalLink
} from 'lucide-react';
import { School, User, AuditLog, SubscriptionTier } from '../types';

interface PlatformOwnerDashboardProps {
  schools: School[];
  auditLogs: AuditLog[];
  systemMode: 'DEMO' | 'PRODUCTION';
  currentTab: string;
  onToggleSystemMode: (mode: 'DEMO' | 'PRODUCTION') => Promise<void>;
  onCreateOrEditSchool: (schoolData: any) => Promise<void>;
  onExtendSubscription: (schoolId: string, daysToAdd: number, tier?: SubscriptionTier) => Promise<void>;
  onAuthorizeSupportAccess: (schoolId: string, reason: string) => Promise<void>;
}

export const PlatformOwnerDashboard: React.FC<PlatformOwnerDashboardProps> = ({
  schools,
  auditLogs,
  systemMode,
  currentTab,
  onToggleSystemMode,
  onCreateOrEditSchool,
  onExtendSubscription,
  onAuthorizeSupportAccess,
}) => {
  const [isSchoolModalOpen, setIsSchoolModalOpen] = useState(false);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [schoolForm, setSchoolForm] = useState<any>({
    name: '',
    code: '',
    city: 'الرياض',
    latitude: 24.7136,
    longitude: 46.6753,
    geofenceRadiusMeters: 200,
    tier: 'launch_promo_y1',
    annualFee: 600,
    academicTerm: 'الفصل الدراسي الأول 1447-1448',
  });
  const [extendDays, setExtendDays] = useState(365);
  const [supportReason, setSupportReason] = useState('');
  const [supportAuthorized, setSupportAuthorized] = useState<Record<string, boolean>>({});

  const handleOpenEdit = (sch: School) => {
    setSelectedSchool(sch);
    setSchoolForm({
      schoolId: sch.id,
      name: sch.name,
      code: sch.code,
      city: sch.city,
      latitude: sch.latitude,
      longitude: sch.longitude,
      geofenceRadiusMeters: sch.geofenceRadiusMeters,
      tier: sch.subscription?.tier || 'launch_promo_y1',
      annualFee: sch.subscription?.annualFee || 600,
      academicTerm: sch.subscription?.academicTerm || 'الفصل الدراسي الأول 1447-1448',
      kioskCode: sch.kioskCode,
    });
    setIsSchoolModalOpen(true);
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreateOrEditSchool(schoolForm);
    setIsSchoolModalOpen(false);
  };

  const handleOpenRenew = (sch: School) => {
    setSelectedSchool(sch);
    setIsRenewModalOpen(true);
  };

  const handleConfirmRenew = async () => {
    if (!selectedSchool) return;
    await onExtendSubscription(selectedSchool.id, extendDays, schoolForm.tier);
    setIsRenewModalOpen(false);
  };

  const calculateDaysRemaining = (endDateStr?: string) => {
    if (!endDateStr) return 0;
    const diff = new Date(endDateStr).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
  };

  const getTierLabel = (tier?: string) => {
    switch (tier) {
      case 'trial_free':
        return 'تجريبي مجاني (ضمن المدارس الـ 5 الأولى)';
      case 'launch_promo_y1':
        return 'عرض الإطلاق — السنة الأولى (600 ريال)';
      case 'launch_promo_y2':
        return 'عرض الإطلاق — السنة الثانية (900 ريال)';
      case 'launch_promo_y3':
        return 'عرض الإطلاق — السنة الثالثة (1,200 ريال)';
      case 'official_annual':
        return 'الباقة السنوية الرسمية (1,500 ريال)';
      default:
        return 'باقة مخصصة';
    }
  };

  return (
    <div className="space-y-6 text-right">
      
      {/* Top Welcome & Mode Control Banner */}
      <div className="bg-emerald-950 border border-emerald-800 rounded-3xl p-6 text-white shadow-2xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-3 h-3 rounded-full bg-amber-400 animate-pulse"></span>
              <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-400/40 px-2.5 py-0.5 rounded font-bold">
                وكالة فارس الرقمية • مالك المنصة
              </span>
            </div>
            <h1 className="text-2xl font-black text-white">لوحة الإدارة المركزية لحسابات واشتراكات المدارس</h1>
            <p className="text-xs text-emerald-300/80 mt-1">
              إدارة التراخيص السنوية، متابعة التجديدات، فحص الأمان وسجلات التدقيق عبر المدارس.
            </p>
          </div>

          {/* System Mode Switcher */}
          <div className="flex items-center gap-3 bg-emerald-900/80 p-2 rounded-2xl border border-emerald-700/80">
            <span className="text-xs font-bold text-emerald-200">وضع المنظومة العام:</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => onToggleSystemMode('DEMO')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  systemMode === 'DEMO'
                    ? 'bg-amber-500 text-emerald-950 shadow-md'
                    : 'text-emerald-300 hover:text-white'
                }`}
              >
                تجريبي (Demo)
              </button>
              <button
                onClick={() => onToggleSystemMode('PRODUCTION')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  systemMode === 'PRODUCTION'
                    ? 'bg-emerald-500 text-emerald-950 shadow-md'
                    : 'text-emerald-300 hover:text-white'
                }`}
              >
                إنتاج وتشغيل (Live)
              </button>
            </div>
          </div>
        </div>

        {/* Global Key Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-emerald-800/80">
          <div className="bg-emerald-900/40 p-3.5 rounded-xl border border-emerald-800/60">
            <p className="text-xs text-emerald-300/80 font-medium">المدارس المشتركة</p>
            <p className="text-2xl font-black text-white font-mono mt-1">{schools.length}</p>
          </div>
          <div className="bg-emerald-900/40 p-3.5 rounded-xl border border-emerald-800/60">
            <p className="text-xs text-emerald-300/80 font-medium">الاشتراكات النشطة</p>
            <p className="text-2xl font-black text-amber-300 font-mono mt-1">
              {schools.filter(s => s.subscription?.status === 'active').length}
            </p>
          </div>
          <div className="bg-emerald-900/40 p-3.5 rounded-xl border border-emerald-800/60">
            <p className="text-xs text-emerald-300/80 font-medium">إجمالي البوابات المنظمة</p>
            <p className="text-2xl font-black text-emerald-300 font-mono mt-1">
              {schools.reduce((acc, s) => acc + (s.gates?.length || 1), 0)}
            </p>
          </div>
          <div className="bg-emerald-900/40 p-3.5 rounded-xl border border-emerald-800/60">
            <p className="text-xs text-emerald-300/80 font-medium">سجلات التدقيق والأمان</p>
            <p className="text-2xl font-black text-cyan-300 font-mono mt-1">{auditLogs.length}</p>
          </div>
        </div>
      </div>

      {/* Main Tab Views */}

      {/* Tab: Schools & Subscriptions */}
      {(currentTab === 'schools' || currentTab === 'subscriptions') && (
        <div className="bg-white rounded-3xl border border-emerald-100 shadow-xl p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-5 border-b border-zinc-100 gap-4 mb-6">
            <div>
              <h2 className="text-lg font-black text-emerald-950">قائمة تراخيص واشتراكات المدارس</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                تطبيق سياسة التسعير المعتمدة (1500 ريال سنوياً، مع باقات الإطلاق التفضيلية والمدارس الـ 5 الأولى).
              </p>
            </div>

            <button
              onClick={() => {
                setSelectedSchool(null);
                setSchoolForm({
                  name: '',
                  code: `SCH-${Math.floor(100 + Math.random() * 900)}`,
                  city: 'الرياض',
                  latitude: 24.7136,
                  longitude: 46.6753,
                  geofenceRadiusMeters: 200,
                  tier: 'launch_promo_y1',
                  annualFee: 600,
                  academicTerm: 'الفصل الدراسي الأول 1447-1448',
                });
                setIsSchoolModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-bold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة مدرسة جديدة</span>
            </button>
          </div>

          {/* Schools Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="bg-zinc-50 text-zinc-600 border-b border-zinc-200">
                  <th className="p-3.5 font-bold">كود واسم المدرسة</th>
                  <th className="p-3.5 font-bold">المدينة</th>
                  <th className="p-3.5 font-bold">باقة الاشتراك والرسوم</th>
                  <th className="p-3.5 font-bold">الفصل الدراسي</th>
                  <th className="p-3.5 font-bold">حالة الاشتراك والمدة</th>
                  <th className="p-3.5 font-bold text-center">إجراءات الترخيص</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {schools.map(sch => {
                  const daysLeft = calculateDaysRemaining(sch.subscription?.endDate);
                  const isExpiringSoon = daysLeft <= 15;
                  const isExpired = sch.subscription?.status === 'expired' || daysLeft === 0;

                  return (
                    <tr key={sch.id} className="hover:bg-zinc-50/80 transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-emerald-700 shrink-0" />
                          <div>
                            <p className="font-bold text-emerald-950">{sch.name}</p>
                            <span className="font-mono text-[11px] text-zinc-400">{sch.code}</span>
                          </div>
                        </div>
                      </td>

                      <td className="p-3.5 font-medium text-zinc-700">{sch.city}</td>

                      <td className="p-3.5">
                        <span className="font-bold text-emerald-900 block">
                          {getTierLabel(sch.subscription?.tier)}
                        </span>
                        <span className="text-[11px] text-zinc-500 font-mono">
                          {sch.subscription?.annualFee} ريال / سنوياً
                        </span>
                      </td>

                      <td className="p-3.5 text-zinc-600 font-medium">
                        {sch.subscription?.academicTerm || 'العام الدراسي 1447-1448'}
                      </td>

                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded-full font-bold text-[11px] ${
                            isExpired 
                              ? 'bg-red-100 text-red-800' 
                              : isExpiringSoon 
                              ? 'bg-amber-100 text-amber-800 animate-pulse' 
                              : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {isExpired ? 'منتهي' : `نشط (متبقي ${daysLeft} يوم)`}
                          </span>
                        </div>
                        <span className="text-[10px] text-zinc-400 block mt-0.5">
                          ينتهي: {sch.subscription?.endDate ? sch.subscription.endDate.split('T')[0] : 'غير محدد'}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleOpenRenew(sch)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold border border-emerald-200 transition-all flex items-center gap-1"
                            title="تمديد أو تجديد الاشتراك"
                          >
                            <CalendarCheck className="w-3.5 h-3.5" />
                            <span>تجديد</span>
                          </button>

                          <button
                            onClick={() => handleOpenEdit(sch)}
                            className="px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold transition-all flex items-center gap-1"
                            title="تعديل بيانات المدرسة"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>تعديل</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Security & Audit Logs */}
      {(currentTab === 'audit' || currentTab === 'security') && (
        <div className="bg-white rounded-3xl border border-emerald-100 shadow-xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-100 mb-4">
            <div>
              <h2 className="text-lg font-black text-emerald-950">سجل التدقيق الأمني لمنظومة فرسان</h2>
              <p className="text-xs text-zinc-500 mt-0.5">توثيق كامل للعمليات، محاولات الدخول، وإجراءات الخروج الميداني.</p>
            </div>
            <span className="text-xs font-mono font-bold bg-zinc-100 text-zinc-700 px-3 py-1 rounded-full">
              {auditLogs.length} عملية موثقة
            </span>
          </div>

          <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
            {auditLogs.slice(0, 50).map(log => (
              <div key={log.id} className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-emerald-950 font-mono bg-emerald-100/60 text-emerald-900 px-2 py-0.5 rounded">
                      {log.action}
                    </span>
                    <span className="font-semibold text-zinc-800">{log.actorName} ({log.actorRole})</span>
                  </div>
                  <p className="text-zinc-600 mt-1">{log.details}</p>
                </div>
                <div className="text-left sm:shrink-0 text-[11px] text-zinc-400 font-mono">
                  {new Date(log.timestamp).toLocaleString('ar-SA')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Create or Edit School */}
      {isSchoolModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl text-right">
            <h3 className="text-lg font-black text-emerald-950 mb-1">
              {selectedSchool ? 'تعديل بيانات المدرسة' : 'إضافة مدرسة جديدة إلى المنصة'}
            </h3>
            <p className="text-xs text-zinc-500 mb-5">تحديد إحداثيات النطاق الجغرافي وباقة الاشتراك السنوية.</p>

            <form onSubmit={handleSaveSchool} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-zinc-700 block mb-1">اسم المدرسة الرسمي</label>
                <input
                  type="text"
                  required
                  value={schoolForm.name}
                  onChange={e => setSchoolForm({ ...schoolForm, name: e.target.value })}
                  placeholder="مثال: مدرسة فرسان النموذجية"
                  className="w-full border border-zinc-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">كود المدرسة الفريد</label>
                  <input
                    type="text"
                    required
                    value={schoolForm.code}
                    onChange={e => setSchoolForm({ ...schoolForm, code: e.target.value.toUpperCase() })}
                    className="w-full border border-zinc-200 rounded-xl p-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">المدينة</label>
                  <input
                    type="text"
                    required
                    value={schoolForm.city}
                    onChange={e => setSchoolForm({ ...schoolForm, city: e.target.value })}
                    className="w-full border border-zinc-200 rounded-xl p-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-zinc-700 block mb-1">باقة الاشتراك</label>
                <select
                  value={schoolForm.tier}
                  onChange={e => {
                    const tier = e.target.value;
                    let fee = 1500;
                    if (tier === 'launch_promo_y1') fee = 600;
                    else if (tier === 'launch_promo_y2') fee = 900;
                    else if (tier === 'launch_promo_y3') fee = 1200;
                    else if (tier === 'trial_free') fee = 0;
                    setSchoolForm({ ...schoolForm, tier, annualFee: fee });
                  }}
                  className="w-full border border-zinc-200 rounded-xl p-2.5"
                >
                  <option value="trial_free">تجريبي مجاني (ضمن المدارس الـ 5 الأولى)</option>
                  <option value="launch_promo_y1">عرض الإطلاق — السنة الأولى (600 ريال)</option>
                  <option value="launch_promo_y2">عرض الإطلاق — السنة الثانية (900 ريال)</option>
                  <option value="launch_promo_y3">عرض الإطلاق — السنة الثالثة (1,200 ريال)</option>
                  <option value="official_annual">الباقة الرسمية (1,500 ريال / سنوياً)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">نصف قطر السياج (متر)</label>
                  <input
                    type="number"
                    value={schoolForm.geofenceRadiusMeters}
                    onChange={e => setSchoolForm({ ...schoolForm, geofenceRadiusMeters: parseInt(e.target.value) })}
                    className="w-full border border-zinc-200 rounded-xl p-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">كود شاشة البهو (Kiosk)</label>
                  <input
                    type="text"
                    value={schoolForm.kioskCode || ''}
                    onChange={e => setSchoolForm({ ...schoolForm, kioskCode: e.target.value.toUpperCase() })}
                    placeholder="مثال: AHSA-KIOSK"
                    className="w-full border border-zinc-200 rounded-xl p-2.5 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setIsSchoolModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-bold shadow-md"
                >
                  حفظ البيانات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Renew Subscription */}
      {isRenewModalOpen && selectedSchool && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl text-right">
            <h3 className="text-lg font-black text-emerald-950 mb-1">تجديد اشتراك الترخيص</h3>
            <p className="text-xs text-zinc-500 mb-4">المدرسة: {selectedSchool.name}</p>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-zinc-700 block mb-1">مدة التمديد المعتمدة</label>
                <select
                  value={extendDays}
                  onChange={e => setExtendDays(parseInt(e.target.value))}
                  className="w-full border border-zinc-200 rounded-xl p-2.5"
                >
                  <option value={365}>تمديد سنة كاملة (365 يوم)</option>
                  <option value={180}>تمديد فصل دراسي (180 يوم)</option>
                  <option value={30}>تمديد استثنائي (30 يوم)</option>
                </select>
              </div>

              <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200 text-emerald-950">
                <p className="font-bold">سياسة التسعير المطبقة:</p>
                <p className="text-[11px] text-emerald-800 mt-1">
                  1500 ريال سنوياً (أو ما يقابل باقات الإطلاق: 600 / 900 / 1200 ريال). سيتم تسجيل العملية وتحديث تاريخ الانتهاء تلقائياً فور الاعتماد.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setIsRenewModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRenew}
                  className="px-5 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-bold shadow-md"
                >
                  اعتماد التجديد فوراً
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
