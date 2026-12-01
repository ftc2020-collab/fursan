import React, { useState } from 'react';
import { 
  Upload, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertTriangle, 
  RotateCcw, 
  Archive, 
  X, 
  FileText,
  HelpCircle
} from 'lucide-react';
import { StudentImportBatch } from '../types';

interface StudentImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  importBatches: StudentImportBatch[];
  onImportStudents: (rows: any[], fileName: string, academicTerm: string) => Promise<any>;
  onRollbackBatch: (batchId: string) => Promise<any>;
  onArchiveTerm: (currentTerm: string, newTerm: string) => Promise<any>;
}

export const StudentImportModal: React.FC<StudentImportModalProps> = ({
  isOpen,
  onClose,
  importBatches,
  onImportStudents,
  onRollbackBatch,
  onArchiveTerm,
}) => {
  const [activeTab, setActiveTab] = useState<'import' | 'history' | 'archive'>('import');
  const [fileName, setFileName] = useState('');
  const [academicTerm, setAcademicTerm] = useState('الفصل الدراسي الأول 1447-1448');
  const [csvRawText, setCsvRawText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rollbackSuccess, setRollbackSuccess] = useState<string | null>(null);

  // Term archive form
  const [currentTermName, setCurrentTermName] = useState('الفصل الدراسي الأول 1447-1448');
  const [newTermName, setNewTermName] = useState('الفصل الدراسي الثاني 1447-1448');
  const [archiveSuccess, setArchiveSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  // CSV parser helper
  const parseCSV = (text: string) => {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim().replace(/^["']|["']$/g, ''));
    const rows: any[] = [];

    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(',').map(p => p.trim().replace(/^["']|["']$/g, ''));
      if (parts.length === 0 || !parts[0]) continue;
      const obj: any = {};
      headers.forEach((h, idx) => {
        obj[h] = parts[idx] || '';
      });
      rows.push(obj);
    }
    return rows;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setCsvRawText(content);
    };
    reader.readAsText(file);
  };

  const handleExecuteImport = async () => {
    if (!csvRawText) return;
    setErrorMsg(null);
    try {
      setIsProcessing(true);
      const rows = parseCSV(csvRawText);
      const res = await onImportStudents(rows, fileName || 'students_upload.csv', academicTerm);
      setLastResult(res);
      setCsvRawText('');
      setFileName('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'تعذر تنفيذ استيراد الطلاب');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRollback = async (batchId: string) => {
    setErrorMsg(null);
    setRollbackSuccess(null);
    try {
      setIsProcessing(true);
      const res = await onRollbackBatch(batchId);
      const count = res?.removedCount ?? 0;
      setRollbackSuccess(`تم التراجع عن الدفعة بنجاح وتم حذف ${count} طالباً`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'فشل التراجع عن الدفعة');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleArchive = async () => {
    setErrorMsg(null);
    setArchiveSuccess(null);
    try {
      setIsProcessing(true);
      const res = await onArchiveTerm(currentTermName, newTermName);
      setArchiveSuccess(`تمت أرشفة ${res.archivedCount} طالباً وتدشين الفصل: ${res.newTermName}`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'تعذر أرشفة الفصل الدراسي');
    } finally {
      setIsProcessing(false);
    }
  };

  const loadSampleCSV = () => {
    const sample = `اسم الطالب,السجل المدني,الصف,الشعبة,جوال ولي الأمر
ريان خالد الشمري,1098765432,الصف الثالث ابتدائي,أ,0501234567
سعود فيصل الحربي,1087654321,الصف الرابع ابتدائي,ب,0559876543
عبدالله محمد القحطاني,1076543210,الصف الخامس ابتدائي,أ,0543210987
فهد عبدالعزيز الدوسري,1065432109,الصف الثاني ابتدائي,ج,0567890123`;
    setCsvRawText(sample);
    setFileName('نموذج_استيراد_طلاب_فرسان.csv');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full text-right shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-zinc-100 flex items-center justify-between bg-emerald-950 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black">معالج استيراد الطلاب وأرشفة الفصول</h3>
              <p className="text-xs text-emerald-300/80">استيراد جماعي عبر CSV (يمكن حفظ ملف Excel بصيغة CSV) مع إمكانية التراجع</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-emerald-400 hover:text-white rounded-lg hover:bg-emerald-900 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-zinc-100 bg-zinc-50 px-6 pt-3 shrink-0">
          <button
            onClick={() => { setActiveTab('import'); setErrorMsg(null); setRollbackSuccess(null); }}
            className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 ${
              activeTab === 'import'
                ? 'border-emerald-800 text-emerald-900 font-black'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            استيراد ملف جديد
          </button>

          <button
            onClick={() => { setActiveTab('history'); setErrorMsg(null); setRollbackSuccess(null); }}
            className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 ${
              activeTab === 'history'
                ? 'border-emerald-800 text-emerald-900 font-black'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            سجل الدفعات والتراجع (Rollback)
          </button>

          <button
            onClick={() => { setActiveTab('archive'); setErrorMsg(null); setRollbackSuccess(null); }}
            className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 ${
              activeTab === 'archive'
                ? 'border-emerald-800 text-emerald-900 font-black'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            أرشفة الفصل الدراسي السابق
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 text-xs">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          
          {/* TAB 1: IMPORT */}
          {activeTab === 'import' && (
            <div className="space-y-4">
              
              {lastResult && (
                <div className={`p-4 rounded-2xl border ${
                  lastResult.errors?.length > 0 ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                }`}>
                  <div className="flex items-center gap-2 font-bold mb-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>نتيجة الاستيراد المباشر:</span>
                  </div>
                  <p className="text-xs">
                    تم استيراد <strong className="text-emerald-700 font-black">{lastResult.importedCount}</strong> طالباً بنجاح من إجمالي {lastResult.totalRows} صفاً. 
                    (تم تخطي {lastResult.skippedCount} صفوف لتكرار البيانات أو نقص الحقول).
                  </p>
                  {lastResult.errors?.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-amber-200 text-[11px] space-y-1">
                      <span className="font-bold block">ملاحظات التحقق:</span>
                      {lastResult.errors.map((err: string, i: number) => (
                        <div key={i} className="text-amber-800">• {err}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="font-bold text-zinc-700 block mb-1">تحديد الفصل الدراسي</label>
                <input
                  type="text"
                  value={academicTerm}
                  onChange={e => setAcademicTerm(e.target.value)}
                  className="w-full border border-zinc-200 rounded-xl p-2.5"
                />
              </div>

              {/* Upload Drop Zone */}
              <div className="border-2 border-dashed border-zinc-200 hover:border-emerald-500 rounded-2xl p-6 text-center transition-all bg-zinc-50/50">
                <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
                <p className="font-bold text-zinc-700 text-sm">اختر ملف CSV (يمكن حفظ ملف Excel بصيغة CSV) للطلاب</p>
                <p className="text-zinc-500 text-[11px] mt-1">يجب أن يتضمن: اسم الطالب، السجل المدني، الصف، الشعبة، جوال ولي الأمر</p>
                
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="csv-file-input"
                />
                <div className="flex items-center justify-center gap-3 mt-4">
                  <label
                    htmlFor="csv-file-input"
                    className="px-4 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-bold cursor-pointer transition-all shadow-sm"
                  >
                    تصفح من جهازك
                  </label>
                  <button
                    type="button"
                    onClick={loadSampleCSV}
                    className="px-3 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold transition-all"
                  >
                    تحميل نموذج تجريبي جاهز
                  </button>
                </div>
              </div>

              {/* CSV Preview / Text area */}
              {csvRawText && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-zinc-700">معاينة نص الملف ({fileName || 'بيانات مدخلة'}):</label>
                    <span className="text-[11px] text-zinc-400 font-mono">
                      {csvRawText.split('\n').filter(Boolean).length - 1} طلاب
                    </span>
                  </div>
                  <textarea
                    rows={6}
                    value={csvRawText}
                    onChange={e => setCsvRawText(e.target.value)}
                    className="w-full border border-zinc-200 rounded-xl p-3 font-mono text-[11px] bg-zinc-50"
                  />
                </div>
              )}

              <div className="flex justify-end pt-3">
                <button
                  disabled={!csvRawText || isProcessing}
                  onClick={handleExecuteImport}
                  className={`px-6 py-2.5 rounded-xl font-black text-xs transition-all shadow-md ${
                    !csvRawText || isProcessing
                      ? 'bg-zinc-200 text-zinc-400 cursor-not-allowed'
                      : 'bg-emerald-900 hover:bg-emerald-800 text-amber-300'
                  }`}
                >
                  {isProcessing ? 'جاري الفحص والاستيراد...' : 'بدء معالجة واعتماد الطلاب'}
                </button>
              </div>

            </div>
          )}

          {/* TAB 2: HISTORY & ROLLBACK */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              <p className="text-zinc-500">
                في حال وجود أي خطأ في ملف الاستيراد، يمكنك التراجع فوراً واستعادة قاعدة الطلاب إلى ما قبل الرفع:
              </p>

              {rollbackSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 font-bold">
                  ✓ {rollbackSuccess}
                </div>
              )}

              {importBatches.length === 0 ? (
                <div className="p-8 text-center text-zinc-400 bg-zinc-50 rounded-2xl border border-zinc-100">
                  لا توجد دفعات استيراد مسجلة حتى الآن.
                </div>
              ) : (
                importBatches.map(batch => (
                  <div key={batch.id} className="p-4 rounded-2xl border border-zinc-200 bg-zinc-50 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-emerald-950">{batch.fileName}</span>
                        <span className="text-[11px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">
                          {batch.importedCount} طالب
                        </span>
                      </div>
                      <p className="text-zinc-500 mt-1 text-[11px]">
                        {batch.academicTerm} • تاريخ الرفع: {new Date(batch.importedAt).toLocaleString('ar-SA')}
                      </p>
                    </div>

                    {batch.canRollback ? (
                      <button
                        onClick={() => handleRollback(batch.id)}
                        disabled={isProcessing}
                        className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-bold border border-red-200 transition-all flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>تراجع عن الدفعة (Rollback)</span>
                      </button>
                    ) : (
                      <span className="text-zinc-400 font-medium">
                        {Array.isArray(batch.studentIds) ? 'تم التراجع سابقاً' : 'دفعة قديمة (غير قابلة للتراجع)'}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: ARCHIVE */}
          {activeTab === 'archive' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-amber-900">
                <div className="flex items-center gap-2 font-bold mb-1">
                  <Archive className="w-4 h-4 text-amber-600" />
                  <span>أرشفة آمنة دون حذف السجلات:</span>
                </div>
                <p className="text-xs">
                  تحافظ هذه العملية على التاريخ الكامل لطلبات الاستلام وسجلات الطلاب في الفصل السابق، مع تهيئة المنظومة لاستقبال قوائم الفصل الدراسي الجديد.
                </p>
              </div>

              {archiveSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 font-bold">
                  ✓ {archiveSuccess}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">الفصل الحالي المراد أرشفته</label>
                  <input
                    type="text"
                    value={currentTermName}
                    onChange={e => setCurrentTermName(e.target.value)}
                    className="w-full border border-zinc-200 rounded-xl p-2.5"
                  />
                </div>
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">اسم الفصل الجديد</label>
                  <input
                    type="text"
                    value={newTermName}
                    onChange={e => setNewTermName(e.target.value)}
                    className="w-full border border-zinc-200 rounded-xl p-2.5"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-3">
                <button
                  onClick={handleArchive}
                  disabled={isProcessing}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold transition-all shadow-md flex items-center gap-2"
                >
                  <Archive className="w-4 h-4" />
                  <span>تأكيد أرشفة الفصل وتدشين الجديد</span>
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
