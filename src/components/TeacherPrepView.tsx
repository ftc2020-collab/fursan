import React, { useState } from 'react';
import { 
  Users, 
  Clock, 
  ArrowLeft, 
  Send, 
  CheckCircle2, 
  Search, 
  Filter, 
  Sparkles,
  GraduationCap,
  DoorOpen
} from 'lucide-react';
import { PickupRequest, Student } from '../types';

interface TeacherPrepViewProps {
  pickupRequests: PickupRequest[];
  students: Student[];
  onPrepareStudent: (requestId: string, step: 'preparing_student' | 'heading_to_gate') => Promise<void>;
}

export const TeacherPrepView: React.FC<TeacherPrepViewProps> = ({
  pickupRequests,
  students,
  onPrepareStudent,
}) => {
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Active requests needing prep attention:
  // Statuses: 'accepted' (waiting prep), 'preparing_student' (in prep), 'heading_to_gate' (on the way)
  const activeRequests = pickupRequests.filter(pr => 
    ['accepted', 'preparing_student', 'heading_to_gate'].includes(pr.status)
  );

  const getStudentById = (id: string) => students.find(s => s.id === id);

  // Unique grades list for filtering
  const availableGrades = Array.from(new Set(students.map(s => s.grade))).filter(Boolean);

  const handleAction = async (requestId: string, step: 'preparing_student' | 'heading_to_gate') => {
    try {
      setProcessingId(requestId);
      await onPrepareStudent(requestId, step);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-emerald-950 border border-emerald-800 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-indigo-400 animate-pulse"></span>
              <h2 className="text-xl font-black">طابور تجهيز وتوجيه الطلاب بالفصول</h2>
            </div>
            <p className="text-xs text-emerald-300/80 mt-1">
              واجهة مخصصة للمعلمين ومشرفي الأجنحة لتوجيه الطلاب مباشرة فور اعتماد النداء الآلي.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-emerald-900/60 px-3.5 py-2 rounded-xl border border-emerald-700/60 text-xs font-bold">
            <GraduationCap className="w-4 h-4 text-amber-400" />
            <span>الطلاب المطلوبون حالياً: <strong className="text-amber-300 font-mono text-sm">{activeRequests.length}</strong></span>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-6 pt-4 border-t border-emerald-800/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-emerald-400 absolute right-3 top-3" />
            <input
              type="text"
              placeholder="البحث باسم الطالب أو رقم الطلب..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-emerald-900/60 border border-emerald-700 rounded-xl pr-9 pl-4 py-2 text-xs text-white placeholder-emerald-400/60 focus:outline-none focus:border-amber-400"
            />
          </div>

          {/* Grade Selector */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-emerald-400 shrink-0" />
            <select
              value={selectedGrade}
              onChange={e => setSelectedGrade(e.target.value)}
              className="w-full bg-emerald-900/60 border border-emerald-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            >
              <option value="all">جميع الصفوف الدراسية</option>
              {availableGrades.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Queue Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeRequests.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-emerald-100 p-12 text-center shadow-sm">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-emerald-950">طابور التجهيز مكتمل</h3>
            <p className="text-xs text-zinc-500 mt-1">لا توجد طلبات نداء معلقة في الانتظار حالياً.</p>
          </div>
        ) : (
          activeRequests.map(req => {
            const reqStudents = req.studentIds.map(getStudentById).filter(Boolean) as Student[];
            
            // Filter match
            const matchesSearch = !searchQuery || 
              req.code.includes(searchQuery) ||
              reqStudents.some(s => s.name.includes(searchQuery));
            
            const matchesGrade = selectedGrade === 'all' || 
              reqStudents.some(s => s.grade === selectedGrade);

            if (!matchesSearch || !matchesGrade) return null;

            return (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-emerald-100 shadow-md p-5 flex flex-col justify-between hover:border-emerald-300 transition-all text-right"
              >
                <div>
                  {/* Top Bar: Code & Gate */}
                  <div className="flex items-center justify-between pb-3 border-b border-zinc-100 mb-3">
                    <span className="text-xs font-mono font-black bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg border border-emerald-200">
                      {req.code}
                    </span>
                    <span className="text-xs font-bold bg-amber-50 text-amber-800 px-2.5 py-1 rounded-lg border border-amber-200">
                      {req.gateName}
                    </span>
                  </div>

                  {/* Students inside this request */}
                  <div className="space-y-2 mb-4">
                    {reqStudents.map(student => (
                      <div key={student.id} className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-100">
                        <p className="text-sm font-bold text-emerald-950">{student.name}</p>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          {student.grade} • شعبة {student.section}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Status indicator */}
                  <div className="mb-4">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-bold inline-block ${
                      req.status === 'accepted'
                        ? 'bg-amber-100 text-amber-800'
                        : req.status === 'preparing_student'
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {req.status === 'accepted' && 'بانتظار بدء التجهيز'}
                      {req.status === 'preparing_student' && 'جاري التجهيز بالفصل'}
                      {req.status === 'heading_to_gate' && 'الطالب في طريقه للبوابة'}
                    </span>
                  </div>
                </div>

                {/* Workflow Buttons */}
                <div className="space-y-2 pt-2 border-t border-zinc-100">
                  {req.status === 'accepted' && (
                    <button
                      onClick={() => handleAction(req.id, 'preparing_student')}
                      disabled={processingId === req.id}
                      className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>بدء تجهيز الطالب</span>
                    </button>
                  )}

                  {req.status === 'preparing_student' && (
                    <button
                      onClick={() => handleAction(req.id, 'heading_to_gate')}
                      disabled={processingId === req.id}
                      className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                    >
                      <DoorOpen className="w-3.5 h-3.5" />
                      <span>تم توجيه الطالب للبوابة</span>
                    </button>
                  )}

                  {req.status === 'heading_to_gate' && (
                    <div className="text-center py-1.5 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200">
                      ✓ متجه للبوابة (بانتظار تأكيد الحارس)
                    </div>
                  )}
                </div>

              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
