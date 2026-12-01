import React, { useState, useEffect, useRef } from 'react';
import { 
  Volume2, 
  VolumeX, 
  RotateCcw, 
  Play, 
  Square, 
  AlertTriangle, 
  CheckCircle2, 
  Sliders, 
  Clock, 
  X,
  Sparkles,
  ListOrdered
} from 'lucide-react';
import { PickupRequest, Student } from '../types';

interface AudioCallScreenProps {
  pickupRequests: PickupRequest[];
  students: Student[];
  onClose?: () => void;
}

interface CallQueueItem {
  id: string;
  requestId: string;
  requestCode: string;
  studentName: string;
  gateName: string;
  timestamp: string;
  spokenCount: number;
}

export const AudioCallScreen: React.FC<AudioCallScreenProps> = ({
  pickupRequests,
  students,
  onClose,
}) => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [volume, setVolume] = useState(1.0); // 0.0 to 1.0
  const [repeatCount, setRepeatCount] = useState(2); // 1, 2, or 3 times
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [arabicVoiceAvailable, setArabicVoiceAvailable] = useState(true);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  
  // Call queue & history
  const [queue, setQueue] = useState<CallQueueItem[]>([]);
  const [history, setHistory] = useState<CallQueueItem[]>([]);
  const [currentlyCalling, setCurrentlyCalling] = useState<CallQueueItem | null>(null);

  const processedRequestsRef = useRef<Set<string>>(new Set());
  const isSpeakingRef = useRef(false);

  // Initialize SpeechSynthesis and find Arabic voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechSupported(false);
      return;
    }

    const loadVoices = () => {
      const allVoices = window.speechSynthesis.getVoices();
      setVoices(allVoices);
      // Look for Arabic voices (e.g., ar-SA, ar-EG, ar)
      const arVoice = allVoices.find(v => v.lang.startsWith('ar') || v.lang.includes('Arabic'));
      if (arVoice) {
        setSelectedVoice(arVoice);
        setArabicVoiceAvailable(true);
      } else {
        setArabicVoiceAvailable(false);
      }
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Monitor incoming accepted requests and enqueue announcements
  useEffect(() => {
    const acceptedRequests = pickupRequests.filter(pr => 
      ['accepted', 'preparing_student', 'heading_to_gate'].includes(pr.status)
    );

    acceptedRequests.forEach(req => {
      if (!processedRequestsRef.current.has(req.id)) {
        processedRequestsRef.current.add(req.id);

        req.studentIds.forEach(sid => {
          const student = students.find(s => s.id === sid);
          if (student) {
            const newItem: CallQueueItem = {
              id: `${req.id}-${student.id}-${Date.now()}`,
              requestId: req.id,
              requestCode: req.code,
              studentName: student.name,
              gateName: req.gateName || 'البوابة الرئيسية',
              timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }),
              spokenCount: 0,
            };

            setQueue(prev => [...prev, newItem]);
          }
        });
      }
    });
  }, [pickupRequests, students]);

  // Queue Processing Worker (Prevents overlapping voices)
  useEffect(() => {
    if (!isEnabled || isSpeakingRef.current || queue.length === 0) {
      return;
    }

    const nextItem = queue[0];
    playAnnouncement(nextItem);
  }, [queue, isEnabled]);

  const playAnnouncement = (item: CallQueueItem) => {
    if (!window.speechSynthesis || !isEnabled) return;

    isSpeakingRef.current = true;
    setIsSpeaking(true);
    setCurrentlyCalling(item);

    // Phrase: «الطالب [اسم الطالب]، التوجه إلى [اسم البوابة]»
    const textToSpeak = `الطالب ${item.studentName}، التوجه إلى ${item.gateName}`;

    // Speak with repetition loop
    let currentIteration = 0;

    const speakOneIteration = () => {
      if (!isEnabled || currentIteration >= repeatCount) {
        // Finished repetition
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        setCurrentlyCalling(null);

        // Remove from queue and add to history
        setQueue(prev => prev.filter(q => q.id !== item.id));
        setHistory(prev => [{ ...item, spokenCount: item.spokenCount + 1 }, ...prev.slice(0, 29)]);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = 'ar-SA';
      utterance.volume = volume;
      utterance.rate = 0.92; // Clear, comfortable pacing for school hall speakers
      utterance.pitch = 1.0;

      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      utterance.onend = () => {
        currentIteration++;
        setTimeout(speakOneIteration, 600); // 600ms breath between repetitions
      };

      utterance.onerror = () => {
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        setCurrentlyCalling(null);
        setQueue(prev => prev.filter(q => q.id !== item.id));
      };

      window.speechSynthesis.speak(utterance);
    };

    speakOneIteration();
  };

  // Re-announce student button
  const handleReAnnounce = (item: CallQueueItem) => {
    const reItem: CallQueueItem = {
      ...item,
      id: `re-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }),
    };
    setQueue(prev => [reItem, ...prev]);
  };

  // Stop / Mute speech immediately
  const handleStopAudio = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    isSpeakingRef.current = false;
    setIsSpeaking(false);
    setCurrentlyCalling(null);
  };

  return (
    <div className="bg-emerald-950 text-white rounded-2xl border border-emerald-800 shadow-2xl p-6 relative overflow-hidden">
      {/* Visual Header */}
      <div className="flex items-center justify-between pb-5 border-b border-emerald-800/80 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shadow-md">
            <Volume2 className={`w-6 h-6 ${isSpeaking ? 'animate-bounce text-amber-300' : ''}`} />
          </div>
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              شاشة النداء الصوتي الآلي الداخلي
              <span className="text-xs bg-amber-500 text-emerald-950 font-bold px-2 py-0.5 rounded-full">
                نظام البهو المدرسي
              </span>
            </h2>
            <p className="text-xs text-emerald-300/80 mt-0.5">
              يعمل النداء تلقائياً فور قبول الطلب: «الطالب [الاسم]، التوجه إلى [البوابة]»
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Audio Engine Status Badge */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-900/60 border border-emerald-700 text-xs font-bold">
            <span className={`w-2.5 h-2.5 rounded-full ${
              !speechSupported ? 'bg-red-500' : isEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'
            }`}></span>
            <span>
              {!speechSupported 
                ? 'غير مدعوم بالجهاز' 
                : !arabicVoiceAvailable 
                ? 'تنبيه مرئي (لا يوجد صوت عربي)' 
                : isEnabled 
                ? (isSpeaking ? 'جاري النطق الآن...' : 'يعمل تلقائياً') 
                : 'متوقف مؤقتاً'}
            </span>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="p-2 text-emerald-400 hover:text-white rounded-lg hover:bg-emerald-900 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Arabic Voice Warning Banner if unavailable on device */}
      {!arabicVoiceAvailable && speechSupported && (
        <div className="mb-6 bg-amber-500/10 border border-amber-400/40 rounded-xl p-3.5 flex items-center gap-3 text-amber-300 text-xs">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400" />
          <div>
            <p className="font-bold">تنبيه: محرك الصوت العربي الافتراضي غير مثبت على هذا المتصفح.</p>
            <p className="text-amber-300/80 mt-0.5">
              سيتم استخدام الصوت المتاح بالنظام، مع وميض بصري ملفت باللون الذهبي لشاشة البهو عند وصول كل نداء.
            </p>
          </div>
        </div>
      )}

      {/* Audio Controls Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-emerald-900/40 p-4 rounded-xl border border-emerald-800/80 mb-6">
        
        {/* Toggle Audio Master */}
        <div className="flex items-center justify-between md:justify-start gap-3 bg-emerald-950/60 px-4 py-2.5 rounded-lg border border-emerald-800">
          <span className="text-xs font-bold text-emerald-200">حالة النداء الصوتي:</span>
          <button
            onClick={() => {
              if (isEnabled) handleStopAudio();
              setIsEnabled(!isEnabled);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 ${
              isEnabled 
                ? 'bg-emerald-500 text-emerald-950 shadow-md' 
                : 'bg-zinc-700 text-zinc-300'
            }`}
          >
            {isEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{isEnabled ? 'مفعل' : 'معطل'}</span>
          </button>
        </div>

        {/* Repetition Count */}
        <div className="flex items-center justify-between gap-2 bg-emerald-950/60 px-4 py-2.5 rounded-lg border border-emerald-800">
          <span className="text-xs font-bold text-emerald-200">مرات التكرار:</span>
          <div className="flex items-center gap-1">
            {[1, 2, 3].map(num => (
              <button
                key={num}
                onClick={() => setRepeatCount(num)}
                className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                  repeatCount === num
                    ? 'bg-amber-500 text-emerald-950'
                    : 'bg-emerald-900 text-emerald-200 hover:bg-emerald-800'
                }`}
              >
                {num}x
              </button>
            ))}
          </div>
        </div>

        {/* Volume Slider */}
        <div className="flex items-center justify-between gap-3 bg-emerald-950/60 px-4 py-2.5 rounded-lg border border-emerald-800">
          <span className="text-xs font-bold text-emerald-200">مستوى الصوت:</span>
          <div className="flex items-center gap-2 w-28">
            <input
              type="range"
              min="0.2"
              max="1.0"
              step="0.1"
              value={volume}
              onChange={e => setVolume(parseFloat(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
            />
            <span className="text-xs font-mono text-amber-300">{Math.round(volume * 100)}%</span>
          </div>
        </div>

        {/* Stop Audio Button */}
        <div className="flex items-center justify-end">
          <button
            onClick={handleStopAudio}
            disabled={!isSpeaking}
            className={`w-full py-2.5 px-4 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 border ${
              isSpeaking
                ? 'bg-red-900/60 text-red-200 border-red-700 hover:bg-red-800 shadow-md'
                : 'bg-emerald-950/40 text-emerald-500 border-emerald-800/40 cursor-not-allowed'
            }`}
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>إيقاف الصوت الجاري فوراً</span>
          </button>
        </div>

      </div>

      {/* Currently Announcing Hero Banner */}
      {currentlyCalling && (
        <div className="bg-gradient-to-r from-amber-500/20 via-amber-400/20 to-amber-500/20 border-2 border-amber-400/80 rounded-2xl p-5 mb-6 text-center shadow-2xl animate-pulse">
          <div className="flex items-center justify-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wider mb-2">
            <Sparkles className="w-4 h-4 animate-spin" />
            <span>جاري النداء عبر مكبرات الصوت الآن</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-amber-300">
            « الطالب {currentlyCalling.studentName} — التوجه إلى {currentlyCalling.gateName} »
          </p>
          <p className="text-xs text-emerald-200/90 mt-2">
            رقم الطلب {currentlyCalling.requestCode} • النداء الآلي المنسق
          </p>
        </div>
      )}

      {/* Dual Columns: Active Call Queue & Recent Announcement History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left: Queue Waiting to Speak */}
        <div className="bg-emerald-900/30 rounded-xl p-4 border border-emerald-800/80">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-emerald-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ListOrdered className="w-4 h-4 text-amber-400" />
              طابور النداء المجدول ({queue.length})
            </h3>
            <span className="text-[11px] text-emerald-300/70 font-medium">يمنع التداخل وينظم التتابع</span>
          </div>

          {queue.length === 0 ? (
            <div className="py-8 text-center text-emerald-300/60 text-xs">
              لا يوجد طلاب في طابور النداء حالياً. عند اعتماد أي طلب استلام سينطلق النداء تلقائياً.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {queue.map((item, idx) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-lg border flex items-center justify-between ${
                    idx === 0
                      ? 'bg-amber-500/10 border-amber-400/40 text-amber-200'
                      : 'bg-emerald-950/60 border-emerald-800 text-emerald-100'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-white">{item.studentName}</span>
                      <span className="text-[10px] bg-emerald-800/80 text-emerald-200 px-2 py-0.5 rounded font-mono">
                        {item.requestCode}
                      </span>
                    </div>
                    <p className="text-xs text-emerald-300/80 mt-0.5">
                      التوجه إلى: <strong className="text-amber-300">{item.gateName}</strong>
                    </p>
                  </div>

                  <span className="text-[11px] font-bold px-2 py-1 rounded bg-emerald-900 text-emerald-300">
                    {idx === 0 ? 'التالي فوراً' : `في الانتظار #${idx + 1}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Broadcast History with Re-Announce button */}
        <div className="bg-emerald-900/30 rounded-xl p-4 border border-emerald-800/80">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-emerald-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-emerald-400" />
              سجل النداء المنفذ مؤخراً ({history.length})
            </h3>
            <span className="text-[11px] text-emerald-300/70 font-medium">إمكانية إعادة النداء بضغطة زر</span>
          </div>

          {history.length === 0 ? (
            <div className="py-8 text-center text-emerald-300/60 text-xs">
              لم يتم تنفيذ نداءات صوتية بعد في هذه الجلسة.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{item.studentName}</span>
                      <span className="text-[10px] text-emerald-400 font-mono">{item.timestamp}</span>
                    </div>
                    <p className="text-emerald-300/70 mt-0.5">
                      {item.gateName} • نودي {item.spokenCount} {item.spokenCount === 1 ? 'مرة' : 'مرات'}
                    </p>
                  </div>

                  <button
                    onClick={() => handleReAnnounce(item)}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 text-xs font-bold transition-all flex items-center gap-1"
                    title="إعادة نداء هذا الطالب مرة أخرى"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>إعادة النداء</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Footer Instructions Note */}
      <div className="mt-6 pt-4 border-t border-emerald-800/80 flex flex-col sm:flex-row items-center justify-between text-[11px] text-emerald-300/70">
        <span>💡 يرجى إبقاء هذه الشاشة مفتوحة على جهاز المدرسة المتصل بمكبرات الصوت لبث النداء الصوتي الآلي.</span>
        <span className="mt-1 sm:mt-0 font-mono">Web Speech API • تقنية فرسان المعتمدة</span>
      </div>
    </div>
  );
};
