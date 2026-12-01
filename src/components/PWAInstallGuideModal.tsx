import React, { useState, useEffect } from 'react';
import { 
  Smartphone, 
  Share, 
  PlusSquare, 
  Download, 
  X, 
  CheckCircle2, 
  ArrowLeft,
  Sparkles,
  Layers
} from 'lucide-react';

interface PWAInstallGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PWAInstallGuideModal: React.FC<PWAInstallGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'ios' | 'android'>('ios');
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Detect if already installed as standalone PWA
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone) {
      setIsInstalled(true);
    }

    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setActiveTab('android');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  if (!isOpen) return null;

  const triggerNativeInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-emerald-950 border border-emerald-800 rounded-3xl shadow-2xl max-w-lg w-full text-white overflow-hidden text-right">
        
        {/* Header */}
        <div className="p-5 border-b border-emerald-800/80 flex items-center justify-between bg-emerald-900/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">تثبيت تطبيق فُرسان على الجوال</h3>
              <p className="text-xs text-emerald-300/80">يعمل كـ PWA خفيف وسريع بدون تحميل من المتاجر</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-emerald-400 hover:text-white rounded-lg hover:bg-emerald-900 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6">
          
          {isInstalled ? (
            <div className="bg-emerald-900/60 border border-emerald-600 rounded-2xl p-6 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
              <h4 className="text-base font-bold text-white mb-1">التطبيق مثبت بالفعل على جهازك</h4>
              <p className="text-xs text-emerald-200/80">
                أنت الآن تتصفح منظومة فرسان عبر النسخة المثبتة كـ Progressive Web App.
              </p>
            </div>
          ) : (
            <>
              {/* Device Selector Tabs */}
              <div className="grid grid-cols-2 gap-2 bg-emerald-900/40 p-1.5 rounded-xl border border-emerald-800 mb-6">
                <button
                  onClick={() => setActiveTab('ios')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    activeTab === 'ios'
                      ? 'bg-amber-500 text-emerald-950 shadow-md'
                      : 'text-emerald-200 hover:text-white'
                  }`}
                >
                  <span>أجهزة الآيفون (iOS / Safari)</span>
                </button>
                <button
                  onClick={() => setActiveTab('android')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    activeTab === 'android'
                      ? 'bg-amber-500 text-emerald-950 shadow-md'
                      : 'text-emerald-200 hover:text-white'
                  }`}
                >
                  <span>أجهزة الأندرويد (Android / Chrome)</span>
                </button>
              </div>

              {/* iOS Guide */}
              {activeTab === 'ios' && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 bg-emerald-900/30 p-3.5 rounded-xl border border-emerald-800/80">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 font-bold flex items-center justify-center shrink-0 text-xs">
                      1
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">افتح الرابط في متصفح سفاري (Safari)</p>
                      <p className="text-[11px] text-emerald-300/80 mt-0.5">تأكد أنك تتصفح عبر متصفح Safari الرسمي الخاص بشركة Apple.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 bg-emerald-900/30 p-3.5 rounded-xl border border-emerald-800/80">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 font-bold flex items-center justify-center shrink-0 text-xs">
                      2
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white flex items-center gap-1.5">
                        اضغط على أيقونة «مشاركة»
                        <Share className="w-4 h-4 text-cyan-400 inline" />
                      </p>
                      <p className="text-[11px] text-emerald-300/80 mt-0.5">ستجدها في شريط الأدوات بالأسفل على شاشة الآيفون.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 bg-emerald-900/30 p-3.5 rounded-xl border border-emerald-800/80">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 font-bold flex items-center justify-center shrink-0 text-xs">
                      3
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white flex items-center gap-1.5">
                        اختر «إضافة إلى الصفحة الرئيسية»
                        <PlusSquare className="w-4 h-4 text-emerald-400 inline" />
                      </p>
                      <p className="text-[11px] text-emerald-300/80 mt-0.5">ثم اضغط «إضافة» بالأعلى ليظهر التطبيق مع برامج هاتفك بشاشة كاملة.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Android Guide */}
              {activeTab === 'android' && (
                <div className="space-y-4">
                  {deferredPrompt && (
                    <button
                      onClick={triggerNativeInstall}
                      className="w-full py-3 bg-gradient-to-r from-amber-400 to-amber-500 text-emerald-950 font-black text-sm rounded-xl shadow-lg hover:from-amber-300 hover:to-amber-400 transition-all flex items-center justify-center gap-2 mb-2"
                    >
                      <Download className="w-4 h-4" />
                      <span>تثبيت التطبيق الآن بضغطة واحدة</span>
                    </button>
                  )}

                  <div className="flex items-start gap-3 bg-emerald-900/30 p-3.5 rounded-xl border border-emerald-800/80">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 font-bold flex items-center justify-center shrink-0 text-xs">
                      1
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">افتح الرابط في متصفح كروم (Google Chrome)</p>
                      <p className="text-[11px] text-emerald-300/80 mt-0.5">يدعم كروم تقنية Progressive Web Apps التلقائية.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 bg-emerald-900/30 p-3.5 rounded-xl border border-emerald-800/80">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 font-bold flex items-center justify-center shrink-0 text-xs">
                      2
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">اضغط زر القائمة (الثلاث نقاط) أعلى المتصفح</p>
                      <p className="text-[11px] text-emerald-300/80 mt-0.5">ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 bg-emerald-900/30 p-3.5 rounded-xl border border-emerald-800/80">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 font-bold flex items-center justify-center shrink-0 text-xs">
                      3
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">أكّد التثبيت</p>
                      <p className="text-[11px] text-emerald-300/80 mt-0.5">سيتم تنزيل الأيقونة الرسمية لمنظومة فرسان وستفتح بشاشة كاملة دون الحاجة لمتصفح خارجي.</p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-emerald-900/60 border-t border-emerald-800/80 text-center">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-emerald-100 font-bold text-xs transition-all"
          >
            إغلاق الإرشادات
          </button>
        </div>

      </div>
    </div>
  );
};
