import React, { useState, useEffect } from 'react';
import { ShieldCheck, Lock, Smartphone, ArrowRight, UserCheck, CheckCircle2, AlertCircle, School, Users, KeyRound } from 'lucide-react';
import { User } from '../types';

interface LoginViewProps {
  onLogin: (phone: string, password: string) => Promise<void>;
  onQuickSelect: (userId: string) => Promise<void>;
  allUsers: User[];
  loading: boolean;
  error?: string | null;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  onQuickSelect,
  allUsers,
  loading,
  error,
}) => {
  // Detect portal from URL: ?portal=admin or #admin
  const [portalMode, setPortalMode] = useState<'attendee' | 'admin'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('portal') === 'admin' || window.location.hash === '#admin') {
        return 'admin';
      }
    }
    return 'attendee';
  });

  const [phone, setPhone] = useState(portalMode === 'admin' ? '0599999900' : '0599999901');
  const [password, setPassword] = useState(portalMode === 'admin' ? 'FursanDemo#2026' : 'Demo#2026');
  const [formError, setFormError] = useState<string | null>(null);

  // Sync state when toggling portal mode
  const switchPortal = (mode: 'attendee' | 'admin') => {
    setPortalMode(mode);
    setFormError(null);
    if (mode === 'admin') {
      setPhone('0599999900');
      setPassword('FursanDemo#2026');
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', '?portal=admin');
      }
    } else {
      setPhone('0599999901');
      setPassword('Demo#2026');
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', '?portal=attendee');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!phone || !password) {
      setFormError('يرجى إدخال رقم الدخول وكلمة المرور');
      return;
    }
    try {
      await onLogin(phone, password);
    } catch (err: any) {
      setFormError(err.message || 'فشل تسجيل الدخول');
    }
  };

  // Demo accounts for attendees (no passwords displayed)
  const attendeeAccounts = allUsers.filter(u => u.role === 'guardian' || u.role === 'driver_escort');
  const gateSupervisor = allUsers.find(u => u.role === 'gate_supervisor');

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        
        {/* Header Branding */}
        <div className={`p-8 text-center text-white relative transition-colors duration-300 ${
          portalMode === 'admin'
            ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950'
            : 'bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800'
        }`}>
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-600 p-1 mb-4 shadow-lg">
            <div className={`w-full h-full rounded-[14px] flex items-center justify-center text-amber-400 font-black text-2xl ${
              portalMode === 'admin' ? 'bg-slate-950' : 'bg-emerald-950'
            }`}>
              {portalMode === 'admin' ? <School className="w-8 h-8 text-amber-400" /> : '★'}
            </div>
          </div>
          
          <h2 className="text-2xl font-black tracking-tight text-white mb-1">
            فرسان
          </h2>
          <p className="text-amber-400 font-bold text-sm">
            {portalMode === 'admin' ? 'بوابة إدارة المدرسة ومنظم اللقاء' : 'بوابة أولياء الأمور والمستلمين'}
          </p>
          <p className="text-xs text-emerald-200/80 mt-1">
            {portalMode === 'admin'
              ? 'التحكم الإداري المباشر واعتماد طلبات الاستلام والنداء'
              : 'النداء الآمن وإثبات الاستلام عبر رمز التحقق المباشر'}
          </p>
          
          <div className="mt-4 inline-block bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-emerald-100 border border-white/10">
            مدرسة فرسان النموذجية بالأحساء
          </div>
        </div>

        {/* Portal Switcher Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold">
          <button
            type="button"
            onClick={() => switchPortal('attendee')}
            className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 border-b-2 transition ${
              portalMode === 'attendee'
                ? 'border-emerald-700 text-emerald-900 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>بوابة الحضور وأولياء الأمور</span>
          </button>
          
          <button
            type="button"
            onClick={() => switchPortal('admin')}
            className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 border-b-2 transition ${
              portalMode === 'admin'
                ? 'border-amber-600 text-amber-950 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <School className="w-4 h-4" />
            <span>بوابة مدير المدرسة</span>
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8">
          
          {(error || formError) && (
            <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{error || formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {portalMode === 'admin' ? 'رقم جوال مدير المدرسة' : 'رقم الجوال'}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="05XXXXXXXX"
                  className="w-full text-left pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 text-sm font-mono transition"
                  dir="ltr"
                />
                <Smartphone className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                كلمة المرور
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-left pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 text-sm font-mono transition"
                  dir="ltr"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full font-bold py-3 px-4 rounded-xl text-sm transition shadow-md hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 mt-2 text-white ${
                portalMode === 'admin'
                  ? 'bg-amber-700 hover:bg-amber-800'
                  : 'bg-emerald-800 hover:bg-emerald-900'
              }`}
            >
              {loading ? (
                <span>جاري التحقق...</span>
              ) : (
                <>
                  <span>{portalMode === 'admin' ? 'دخول لوحة إدارة المدرسة' : 'تسجيل الدخول للمنظومة'}</span>
                  <ArrowRight className="w-4 h-4 rotate-180" />
                </>
              )}
            </button>
          </form>

          {/* Attendee Meeting Selection Helper (No passwords displayed) */}
          {portalMode === 'attendee' && (attendeeAccounts.length > 0 || gateSupervisor) && (
            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-600 mb-2.5 text-center">
                أو اختر دورك التجريبي لحضور الاجتماع:
              </p>
              
              <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                {attendeeAccounts.slice(0, 4).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      setPhone(acc.phone);
                      setPassword('Demo#2026');
                    }}
                    className={`p-2.5 rounded-xl border text-right transition flex items-center justify-between ${
                      phone === acc.phone
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{acc.name}</div>
                      <div className="text-[11px] text-slate-500">{acc.description || acc.role}</div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                      اختيار
                    </span>
                  </button>
                ))}

                {gateSupervisor && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhone(gateSupervisor.phone);
                      setPassword('Demo#2026');
                    }}
                    className={`p-2.5 rounded-xl border text-right transition flex items-center justify-between ${
                      phone === gateSupervisor.phone
                        ? 'border-blue-600 bg-blue-50 text-blue-950 font-bold'
                        : 'border-blue-200 bg-blue-50/40 hover:bg-blue-100/50 text-blue-950'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{gateSupervisor.name}</div>
                      <div className="text-[11px] text-blue-700">مشرف البوابة (التحقق من رمز OTP)</div>
                    </div>
                    <span className="text-[10px] font-bold text-blue-800 bg-blue-200 px-2 py-0.5 rounded">
                      اختيار
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Admin Fast Access Button (No password displayed) */}
          {portalMode === 'admin' && (
            <div className="mt-6 pt-5 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setPhone('0599999900');
                  setPassword('FursanDemo#2026');
                }}
                className="w-full p-3 rounded-xl border border-amber-300 bg-amber-50/80 hover:bg-amber-100 text-amber-950 text-xs font-bold flex items-center justify-center gap-2 transition"
              >
                <KeyRound className="w-4 h-4 text-amber-700" />
                <span>تعبئة اعتماد مدير المدرسة للعرض المباشر</span>
              </button>
            </div>
          )}

          {/* Footer Statement */}
          <div className="mt-6 text-center text-[11px] text-slate-500 font-medium">
            منظومة فرسان • نسخة تجريبية ببيانات وهمية
          </div>

        </div>
      </div>
    </div>
  );
};
