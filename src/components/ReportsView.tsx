import React from 'react';
import {
  BarChart3,
  Clock,
  CheckCircle2,
  Download,
  Users,
  ShieldCheck,
  FileText,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { Delegation, PickupRequest, School, Student } from '../types';

interface ReportsViewProps {
  school: School;
  pickupRequests: PickupRequest[];
  students?: Student[];
  delegations?: Delegation[];
}

const escapeCsvField = (value: string | number): string => {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const ReportsView: React.FC<ReportsViewProps> = ({
  school,
  pickupRequests,
  students = [],
  delegations = [],
}) => {
  const totalRequestsCount = pickupRequests.length;
  const activeRequestsCount = pickupRequests.filter(
    r => !['delivered', 'cancelled', 'rejected'].includes(r.status)
  ).length;
  const deliveredRequests = pickupRequests.filter(r => r.status === 'delivered');
  const completedHandoversCount = deliveredRequests.length;
  const deliveredStudentsCount = deliveredRequests.reduce(
    (acc, r) => acc + r.studentIds.length,
    0
  );
  const cancelledRequestsCount = pickupRequests.filter(r => r.status === 'cancelled').length;
  const rejectedRequestsCount = pickupRequests.filter(r => r.status === 'rejected').length;

  const totalStudentsCount = students.length;
  const activeStudentsCount = students.filter(s => s.status === 'active').length;

  const delegationCounts = {
    total: delegations.length,
    active: delegations.filter(d => d.status === 'active').length,
    pending_approval: delegations.filter(d => d.status === 'pending_approval').length,
    consumed: delegations.filter(d => d.status === 'consumed').length,
    rejected: delegations.filter(d => d.status === 'rejected').length,
    revoked: delegations.filter(d => d.status === 'revoked').length,
    expired: delegations.filter(d => d.status === 'expired').length,
  };

  const validDurationsMs = deliveredRequests
    .map(r => {
      if (!r.createdAt || !r.deliveredAt) return null;
      const start = new Date(r.createdAt).getTime();
      const end = new Date(r.deliveredAt).getTime();
      if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;
      return end - start;
    })
    .filter((ms): ms is number => ms !== null);

  const avgDurationLabel =
    validDurationsMs.length > 0
      ? (() => {
          const avgSec = Math.round(
            validDurationsMs.reduce((a, b) => a + b, 0) / validDurationsMs.length / 1000
          );
          if (avgSec < 60) return `${avgSec} ثانية`;
          return `${(avgSec / 60).toFixed(1)} دقيقة`;
        })()
      : 'لا توجد بيانات كافية';

  // Export CSV from actual pickupRequests records only
  const handleExportCSV = () => {
    const headers = [
      'رقم الطلب',
      'المستلم',
      'الصفة',
      'عدد الطلاب',
      'البوابة',
      'الحالة',
      'وقت النداء',
      'وقت التسليم',
    ];
    const rows = pickupRequests.map(r => [
      r.code,
      r.requesterName,
      r.requesterRole === 'guardian' ? 'ولي أمر' : 'مستلم مفوض',
      r.studentIds.length,
      r.gateName,
      r.status,
      r.createdAt ? new Date(r.createdAt).toLocaleString('ar-SA') : '—',
      r.deliveredAt ? new Date(r.deliveredAt).toLocaleString('ar-SA') : '—',
    ]);

    const csvContent = [
      headers.map(escapeCsvField).join(','),
      ...rows.map(row => row.map(escapeCsvField).join(',')),
    ].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `تقرير_طلبات_الاستلام_${school.code}_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 text-right">
      {/* Top Banner */}
      <div className="bg-emerald-950 border border-emerald-800 rounded-3xl p-6 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="w-5 h-5 text-amber-400" />
            <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-400/40 px-2.5 py-0.5 rounded font-bold">
              ملخص السجلات الحالية
            </span>
          </div>
          <h2 className="text-xl font-black text-white">تقرير طلبات الاستلام والتفويضات</h2>
          <p className="text-xs text-emerald-300/80 mt-1">
            {school.name} • ملخص مباشر محسوب من السجلات المتوفرة حالياً في الجلسة.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-emerald-950 font-black text-xs shadow-md transition-all flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          <span>تصدير الطلبات (CSV)</span>
        </button>
      </div>

      {/* Explicit Demo Notice */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-bold flex items-center gap-2.5">
        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
        <span>أرقام محسوبة من بيانات تجريبية وهمية في هذه النسخة، وليست نتائج قياس ميداني</span>
      </div>

      {/* Computed Pickup & Student Counts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-emerald-100 shadow-md p-5">
          <div className="flex items-center justify-between text-zinc-500 text-xs mb-2">
            <span>إجمالي طلبات الاستلام</span>
            <FileText className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-3xl font-black text-emerald-950 font-mono">{totalRequestsCount}</p>
          <p className="text-[11px] text-zinc-500 mt-2">
            الطلبات النشطة حالياً: <span className="font-bold font-mono">{activeRequestsCount}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-100 shadow-md p-5">
          <div className="flex items-center justify-between text-zinc-500 text-xs mb-2">
            <span>التسليمات المكتملة</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-3xl font-black text-emerald-950 font-mono">{completedHandoversCount}</p>
          <p className="text-[11px] text-zinc-500 mt-2">
            عدد الطلاب المسلّمين فيها: <span className="font-bold font-mono">{deliveredStudentsCount}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-100 shadow-md p-5">
          <div className="flex items-center justify-between text-zinc-500 text-xs mb-2">
            <span>الطلبات الملغاة والمرفوضة</span>
            <XCircle className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-3xl font-black text-emerald-950 font-mono">{cancelledRequestsCount}</p>
          <p className="text-[11px] text-zinc-500 mt-2">
            طلبات ملغاة: <span className="font-bold font-mono">{cancelledRequestsCount}</span> • مرفوضة:{' '}
            <span className="font-bold font-mono">{rejectedRequestsCount}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-100 shadow-md p-5">
          <div className="flex items-center justify-between text-zinc-500 text-xs mb-2">
            <span>متوسط مدة التسليم المكتمل</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-emerald-950 font-mono">{avgDurationLabel}</p>
          <p className="text-[11px] text-zinc-500 mt-2">
            محسوب من {validDurationsMs.length} طلب مكتمل بطوابع زمنية صالحة
          </p>
        </div>
      </div>

      {/* Students & Delegations Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-3xl border border-emerald-100 shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-black text-emerald-950">الطلاب المسجلون في المدرسة</h3>
            <Users className="w-5 h-5 text-emerald-700" />
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200">
              <span className="text-zinc-500 block">إجمالي الطلاب</span>
              <span className="text-2xl font-black text-emerald-950 font-mono mt-1 block">
                {totalStudentsCount}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200">
              <span className="text-zinc-500 block">الطلاب النشطون</span>
              <span className="text-2xl font-black text-emerald-800 font-mono mt-1 block">
                {activeStudentsCount}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-emerald-100 shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-black text-emerald-950">
              التفويضات حسب الحالة ({delegationCounts.total})
            </h3>
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-emerald-800 block">سارية ومعتمدة</span>
              <span className="text-lg font-black text-emerald-950 font-mono">{delegationCounts.active}</span>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <span className="text-amber-800 block">بانتظار الاعتماد</span>
              <span className="text-lg font-black text-amber-950 font-mono">{delegationCounts.pending_approval}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-600 block">مستهلكة</span>
              <span className="text-lg font-black text-slate-900 font-mono">{delegationCounts.consumed}</span>
            </div>
            <div className="p-3 rounded-xl bg-red-50 border border-red-200">
              <span className="text-red-700 block">مرفوضة</span>
              <span className="text-lg font-black text-red-900 font-mono">{delegationCounts.rejected}</span>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200">
              <span className="text-zinc-600 block">ملغاة</span>
              <span className="text-lg font-black text-zinc-900 font-mono">{delegationCounts.revoked}</span>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200">
              <span className="text-zinc-600 block">منتهية الصلاحية</span>
              <span className="text-lg font-black text-zinc-900 font-mono">{delegationCounts.expired}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
