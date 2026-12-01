import React, { useState, useEffect } from 'react';
import { 
  Tv, 
  Maximize2, 
  Minimize2, 
  CheckCircle2, 
  Clock, 
  ArrowLeft,
  Sparkles,
  Wifi,
  ChevronRight,
  ShieldAlert,
  GraduationCap
} from 'lucide-react';
import { api } from '../lib/api';
import { PickupRequest, School, Student } from '../types';

interface HallDisplayScreenProps {
  school: School;
  pickupRequests: PickupRequest[];
  students?: Student[];
  kioskCode?: string;
  onExit: () => void;
}

export const HallDisplayScreen: React.FC<HallDisplayScreenProps> = ({
  school,
  pickupRequests,
  students = [],
  kioskCode,
  onExit,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState('');
  const [kioskFeedQueue, setKioskFeedQueue] = useState<any[] | null>(null);
  const [kioskSchoolName, setKioskSchoolName] = useState<string | null>(null);
  const [kioskError, setKioskError] = useState<string | null>(null);

  const effectiveKioskCode = kioskCode || school.kioskCode;

  useEffect(() => {
    if (!effectiveKioskCode) return;
    let active = true;
    const loadFeed = async () => {
      try {
        const res = await api.getKioskFeed(effectiveKioskCode);
        if (!active) return;
        setKioskFeedQueue(res.queue || []);
        setKioskSchoolName(res.schoolName || null);
        setKioskError(null);
      } catch (err: any) {
        if (!active) return;
        setKioskError(err?.message || 'تعذر تحديث شاشة البهو');
      }
    };
    loadFeed();
    const interval = setInterval(loadFeed, 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [effectiveKioskCode]);

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Helper to extract clean student display objects without sensitive PII
  const getStudentCards = (reqList: PickupRequest[]) => {
    const cards: {
      id: string;
      code: string;
      studentName: string;
      grade: string;
      section: string;
      gateName: string;
      status: string;
      isReady: boolean;
    }[] = [];

    reqList.forEach(req => {
      req.studentIds.forEach(sid => {
        const student = (req.studentsData && req.studentsData.find(s => s.id === sid)) 
          || students.find(s => s.id === sid);
        
        const rawName = student?.name || 'طالب فرسان';
        const parts = rawName.split(' ');
        const privacyName = parts.length > 2 ? `${parts[0]} ${parts[parts.length - 1]}` : rawName;

        cards.push({
          id: `${req.id}-${sid}`,
          code: req.code,
          studentName: privacyName,
          grade: student?.grade || 'المرحلة الابتدائية',
          section: student?.section ? `شعبة ${student.section}` : '',
          gateName: req.gateName || 'البوابة الرئيسية',
          status: req.status,
          isReady: req.status === 'ready_at_gate',
        });
      });
    });

    return cards;
  };

  const mapFeedItems = (items: any[]) =>
    items.map(item => ({
      id: item.id,
      code: item.requestCode,
      studentName: item.studentName,
      grade: item.grade || 'المرحلة الابتدائية',
      section: item.section ? `شعبة ${item.section}` : '',
      gateName: item.gateName || 'البوابة الرئيسية',
      status: item.requestStatus || item.status,
      isReady: (item.requestStatus || item.status) === 'ready_at_gate' || item.status === 'ready',
    }));

  const announcedCards = kioskFeedQueue
    ? mapFeedItems(kioskFeedQueue.filter(i => (i.requestStatus || i.status) === 'accepted'))
    : getStudentCards(pickupRequests.filter(r => r.status === 'accepted'));

  const preparingCards = kioskFeedQueue
    ? mapFeedItems(kioskFeedQueue.filter(i => (i.requestStatus || i.status) === 'preparing_student'))
    : getStudentCards(pickupRequests.filter(r => r.status === 'preparing_student'));

  const headingCards = kioskFeedQueue
    ? mapFeedItems(kioskFeedQueue.filter(i => ['heading_to_gate', 'ready_at_gate'].includes(i.requestStatus || i.status)))
    : getStudentCards(pickupRequests.filter(r => r.status === 'heading_to_gate' || r.status === 'ready_at_gate'));

  return (
    <div className="min-h-screen bg-emerald-950 text-white p-4 sm:p-6 lg:p-8 flex flex-col justify-between select-none overflow-hidden font-sans">
      
      {/* Top Banner (Header) */}
      <div className="flex items-center justify-between border-b border-emerald-800/80 pb-4 shrink-0">
        
        {/* School branding */}
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 shadow-xl flex items-center justify-center">
            <div className="w-full h-full bg-emerald-900 rounded-[14px] flex items-center justify-center text-amber-400 font-black text-2xl">
              ★
            </div>
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-wide">
                شاشة النداء الذكي — بهو وفناء المدرسة
              </h1>
              <span className="bg-amber-500 text-emerald-950 font-black text-xs px-3 py-1 rounded-full shadow-md animate-pulse">
                بث مباشر
              </span>
            </div>
            <p className="text-sm text-emerald-300/80 font-medium mt-0.5">
              {kioskSchoolName || school.name} • منظومة فرسان الآمنة
              {effectiveKioskCode && (
                <>
                  {' '}• كود البهو: <span className="font-mono text-amber-300 font-bold">{effectiveKioskCode}</span>
                </>
              )}
              {kioskError && <span className="mr-2 text-red-300">({kioskError})</span>}
            </p>
          </div>
        </div>

        {/* Status, Time & Controls */}
        <div className="flex items-center gap-4">
          
          {/* Live connection badge */}
          <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-900/80 border border-emerald-700/60 text-emerald-200 text-xs font-bold">
            <Wifi className="w-4 h-4 text-emerald-400" />
            <span>متصل لحظياً بالسحابة</span>
          </div>

          {/* Clock */}
          <div className="flex items-center gap-2 bg-emerald-900/90 border border-amber-500/40 px-4 py-2 rounded-xl text-amber-300 font-mono text-lg font-bold shadow-inner">
            <Clock className="w-5 h-5 text-amber-400" />
            <span>{currentTime}</span>
          </div>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            className="p-3 bg-emerald-900/80 hover:bg-emerald-800 text-emerald-200 hover:text-white rounded-xl border border-emerald-700 transition-all shadow-md"
            title="ملء الشاشة"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>

          {/* Exit Button */}
          <button
            onClick={onExit}
            className="p-3 bg-emerald-900/80 hover:bg-red-900/80 text-emerald-200 hover:text-red-100 rounded-xl border border-emerald-700 transition-all shadow-md flex items-center gap-1.5 text-xs font-bold"
            title="رجوع للوحة التحكم"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden md:inline">خروج</span>
          </button>

        </div>

      </div>

      {/* Main 3-Column Display for Hall TVs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-6 flex-1 min-h-0">
        
        {/* Column 1: تم النداء (Announced) */}
        <div className="bg-emerald-900/40 rounded-2xl border-2 border-emerald-700/60 p-4 flex flex-col shadow-xl overflow-hidden">
          <div className="flex items-center justify-between pb-3 border-b border-emerald-700/60 mb-3 shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-400 animate-ping"></span>
              <h2 className="text-lg font-black text-amber-300">١. تم النداء (بانتظار التجهيز)</h2>
            </div>
            <span className="bg-amber-400/20 text-amber-300 font-mono text-sm px-2.5 py-0.5 rounded-full font-bold border border-amber-400/40">
              {announcedCards.length}
            </span>
          </div>

          <div className="space-y-3 overflow-y-auto flex-1 pr-1 scrollbar-none">
            {announcedCards.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-emerald-400/50 text-center p-6">
                <GraduationCap className="w-12 h-12 mb-2 stroke-1" />
                <p className="text-sm font-medium">لا توجد نداءات واردة الآن</p>
                <p className="text-xs text-emerald-400/40 mt-1">تظهر هنا فور اعتماد طلب ولي الأمر</p>
              </div>
            ) : (
              announcedCards.map((card) => (
                <div
                  key={card.id}
                  className="bg-emerald-950/80 border border-amber-400/30 rounded-xl p-3.5 shadow-md flex items-center justify-between"
                >
                  <div>
                    <h3 className="text-lg font-black text-white">{card.studentName}</h3>
                    <p className="text-xs text-emerald-300/80 mt-0.5">
                      {card.grade} • {card.section}
                    </p>
                  </div>
                  <div className="text-left">
                    <span className="text-xs font-mono font-bold bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded-lg border border-amber-400/30">
                      {card.gateName}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 2: جاري التجهيز (In Preparation) */}
        <div className="bg-emerald-900/40 rounded-2xl border-2 border-indigo-700/60 p-4 flex flex-col shadow-xl overflow-hidden">
          <div className="flex items-center justify-between pb-3 border-b border-indigo-700/60 mb-3 shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-indigo-400 animate-pulse"></span>
              <h2 className="text-lg font-black text-indigo-300">٢. جاري تجهيز الطالب بالفصل</h2>
            </div>
            <span className="bg-indigo-400/20 text-indigo-300 font-mono text-sm px-2.5 py-0.5 rounded-full font-bold border border-indigo-400/40">
              {preparingCards.length}
            </span>
          </div>

          <div className="space-y-3 overflow-y-auto flex-1 pr-1 scrollbar-none">
            {preparingCards.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-emerald-400/50 text-center p-6">
                <Sparkles className="w-12 h-12 mb-2 stroke-1" />
                <p className="text-sm font-medium">لا توجد طلبات قيد التجهيز</p>
                <p className="text-xs text-emerald-400/40 mt-1">يحدثها المعلم فور انطلاق الطالب</p>
              </div>
            ) : (
              preparingCards.map((card) => (
                <div
                  key={card.id}
                  className="bg-emerald-950/80 border border-indigo-400/30 rounded-xl p-3.5 shadow-md flex items-center justify-between"
                >
                  <div>
                    <h3 className="text-lg font-black text-white">{card.studentName}</h3>
                    <p className="text-xs text-indigo-200/80 mt-0.5">
                      {card.grade} • {card.section}
                    </p>
                  </div>
                  <div className="text-left">
                    <span className="text-xs font-mono font-bold bg-indigo-500/20 text-indigo-300 px-2.5 py-1 rounded-lg border border-indigo-400/30">
                      {card.gateName}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 3: التوجه إلى البوابة (Heading / Ready at Gate) */}
        <div className="bg-emerald-900/40 rounded-2xl border-2 border-emerald-500/60 p-4 flex flex-col shadow-xl overflow-hidden">
          <div className="flex items-center justify-between pb-3 border-b border-emerald-500/60 mb-3 shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-400"></span>
              <h2 className="text-lg font-black text-emerald-300">٣. التوجه إلى البوابة / جاهز</h2>
            </div>
            <span className="bg-emerald-400/20 text-emerald-300 font-mono text-sm px-2.5 py-0.5 rounded-full font-bold border border-emerald-400/40">
              {headingCards.length}
            </span>
          </div>

          <div className="space-y-3 overflow-y-auto flex-1 pr-1 scrollbar-none">
            {headingCards.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-emerald-400/50 text-center p-6">
                <CheckCircle2 className="w-12 h-12 mb-2 stroke-1" />
                <p className="text-sm font-medium">طابور البوابة فارغ</p>
                <p className="text-xs text-emerald-400/40 mt-1">يصل الطلاب هنا عند خروجهم للبوابة المخصصة</p>
              </div>
            ) : (
              headingCards.map((card) => (
                <div
                  key={card.id}
                  className={`rounded-xl p-3.5 shadow-md flex items-center justify-between border ${
                    card.isReady
                      ? 'bg-emerald-800/80 border-amber-400 text-white shadow-amber-400/10'
                      : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-100'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-black text-white">{card.studentName}</h3>
                      {card.isReady && (
                        <span className="text-[10px] bg-amber-400 text-emerald-950 px-2 py-0.5 rounded font-black">
                          جاهز الآن
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-emerald-200/80 mt-0.5">
                      {card.grade} • {card.section}
                    </p>
                  </div>
                  <div className="text-left">
                    <span className="text-sm font-bold bg-amber-500 text-emerald-950 px-3 py-1 rounded-lg shadow-sm">
                      {card.gateName}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Bottom Privacy & Security Guarantee Bar */}
      <div className="border-t border-emerald-800/80 pt-3 flex flex-col sm:flex-row items-center justify-between text-xs text-emerald-300/70 shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>شاشة بهو عامة مخصصة للطلاب — محكومة ببروتوكول الخصوصية الصارم (بدون أرقام هوية أو جوالات أو أسماء أولياء الأمور أو رموز OTP).</span>
        </div>
        <div className="mt-1 sm:mt-0 font-medium">
          منظومة فرسان • معتمدة للمدارس الذكية
        </div>
      </div>

    </div>
  );
};
