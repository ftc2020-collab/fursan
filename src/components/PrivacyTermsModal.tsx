import React from 'react';
import { ShieldCheck, Lock, FileCheck, CheckCircle2, X } from 'lucide-react';

interface PrivacyTermsModalProps {
  onClose: () => void;
}

export const PrivacyTermsModal: React.FC<PrivacyTermsModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900">سياسة الخصوصية وضوابط الأمان — فرسان</h3>
              <p className="text-xs text-slate-500">وثيقة المتطلبات التشغيلية والأمنية لحماية بيانات الطلاب</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4 text-xs text-slate-700 leading-relaxed max-h-[60vh] overflow-y-auto pr-1">
          
          <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-200 text-amber-950 font-medium">
            <span className="font-bold block mb-1">١. طبيعة النسخة التجريبية والتنبيه الأمني:</span>
            هذه نسخة تجريبية ببيانات وهمية لأغراض العرض والاختبار فقط، ولم تخضع لتدقيق أمني مستقل؛ لذا يجب عدم استخدامها مع أي بيانات حقيقية للطلاب أو أولياء الأمور أو المدارس.
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 text-sm">٢. طبيعة البيانات التجريبية:</h4>
            <p>
              جميع بيانات الطلاب وأولياء الأمور المعروضة في هذا العرض هي «بيانات تجريبية وهمية» معدة لأغراض اختبار تدفق العمليات، ولا تحتوي على أي سجلات مدنية حقيقية أو بيانات شخصية فعلية.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 text-sm">٣. السجلات المعروضة في النسخة التجريبية:</h4>
            <p>
              تُعرض أرقام الهوية بصيغة مقنّعة في البيانات التجريبية فقط (مثل 109****211)، ولا ينبغي إدخال أي أرقام هوية وطنية أو بيانات شخصية حقيقية في هذه النسخة.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 text-sm">٤. رمز التحقق الآمن OTP:</h4>
            <p>
              يولد النظام رمز تحقق مؤقت من ستة أرقام ينتهي تلقائيًا بعد 5 دقائق. الرمز صالح للاستخدام لمرة واحدة فقط، ولا يُعرض للمستلم إلا بعد موافقة المدرسة على طلب النداء، ويقفل بعد المحاولات المتكررة الخاطئة.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 text-sm">٥. النطاق الجغرافي ومعادلة Haversine:</h4>
            <p>
              يتم التحقق من المسافة الجغرافية بين ولي الأمر والمدرسة باستخدام إحداثيات المتصفح الدقيقة ومعادلة Haversine الرياضية، ولا يتم تتبع المسار المستمر لولي الأمر، حيث تُحفظ القراءة اللحظية فقط عند إرسال الطلب.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 text-sm">٦. الإجراء الاحتياطي:</h4>
            <p>
              في حال انقطاع خدمة الإنترنت أو تعطل الأجهزة، تعود المدرسة فوراً للإجراء اليدوي الورقي المعتمد لديها. لا يؤدي أي عطل تقني إلى تعليق خروج الطالب أو التنازل عن التحقق من هوية المستلم.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 text-sm">٧. مسح البيانات وإعادة الضبط:</h4>
            <p>
              يملك مدير المدرسة صلاحية مطلقة لمسح كافة الطلبات التجريبية وإعادة المنظومة لحالتها الأساسية بضغطة زر واحدة من لوحة التحكم («إعادة ضبط تجربة اللقاء»).
            </p>
          </div>

        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 font-medium">
            وكالة فارس الرقمية • فرسان © 2026
          </span>
          <button
            onClick={onClose}
            className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition"
          >
            إغلاق وقبول الضوابط
          </button>
        </div>

      </div>
    </div>
  );
};
