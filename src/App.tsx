import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { MeetingBanner } from './components/MeetingBanner';
import { LoginView } from './components/LoginView';
import { GuardianView } from './components/GuardianView';
import { DriverEscortView } from './components/DriverEscortView';
import { ManagerDashboard } from './components/ManagerDashboard';
import { SupervisorView } from './components/SupervisorView';
import { HallDisplayScreen } from './components/HallDisplayScreen';
import { AuditLogView } from './components/AuditLogView';
import { PrivacyTermsModal } from './components/PrivacyTermsModal';
import { TeacherPrepView } from './components/TeacherPrepView';
import { AudioCallScreen } from './components/AudioCallScreen';
import { PWAInstallGuideModal } from './components/PWAInstallGuideModal';
import { StudentImportModal } from './components/StudentImportModal';
import { DelegationManagementModal } from './components/DelegationManagementModal';
import { PlatformOwnerDashboard } from './components/PlatformOwnerDashboard';
import { ReportsView } from './components/ReportsView';

import { 
  School, 
  User, 
  Student, 
  StudentAwaitingConfirmation,
  PickupRequest, 
  RegistrationRequest, 
  AuditLog, 
  DemoSession,
  Delegation,
  StudentImportBatch,
  SubscriptionTier,
  AppNotification
} from './types';
import { api } from './lib/api';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [demoUsers, setDemoUsers] = useState<User[]>([]);
  const [school, setSchool] = useState<School | null>(null);
  const [schools, setSchools] = useState<School[]>([]);
  const [systemMode, setSystemMode] = useState<'DEMO' | 'PRODUCTION'>('DEMO');
  const [students, setStudents] = useState<Student[]>([]);
  const [studentsAwaitingConfirmation, setStudentsAwaitingConfirmation] = useState<StudentAwaitingConfirmation[]>([]);
  const [registrationRequests, setRegistrationRequests] = useState<RegistrationRequest[]>([]);
  const [pickupRequests, setPickupRequests] = useState<PickupRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [demoSession, setDemoSession] = useState<DemoSession | null>(null);
  const [delegations, setDelegations] = useState<Delegation[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [importBatches, setImportBatches] = useState<StudentImportBatch[]>([]);

  const [urlKioskCode, setUrlKioskCode] = useState<string | undefined>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('kiosk') || undefined;
    }
    return undefined;
  });

  // Navigation & Modals
  const [currentView, setCurrentView] = useState<'app' | 'hall_screen' | 'audit' | 'privacy'>(() =>
    urlKioskCode ? 'hall_screen' : 'app'
  );
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showPwaModal, setShowPwaModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showDelegationModal, setShowDelegationModal] = useState(false);

  const [sseConnected, setSseConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Show Toast
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  // Sync state from server response
  const applyState = useCallback((data: any) => {
    if (!data) return;
    if (data.school) setSchool(data.school);
    if (data.schools) setSchools(data.schools);
    if (data.systemMode) setSystemMode(data.systemMode);
    if ('currentUser' in data) setCurrentUser(data.currentUser ?? null);
    if (data.users) setAllUsers(data.users);
    if (data.demoUsers) setDemoUsers(data.demoUsers);
    if (data.students) setStudents(data.students);
    if (Array.isArray(data.studentsAwaitingConfirmation)) {
      setStudentsAwaitingConfirmation(data.studentsAwaitingConfirmation);
    } else if ('currentUser' in data && !data.currentUser) {
      setStudentsAwaitingConfirmation([]);
    }
    if (data.registrationRequests) setRegistrationRequests(data.registrationRequests);
    if (data.pickupRequests) setPickupRequests(data.pickupRequests);
    if (data.auditLogs) setAuditLogs(data.auditLogs);
    if (data.demoSession) setDemoSession(data.demoSession);
    if (data.delegations) setDelegations(data.delegations);
    if (data.notifications) setNotifications(data.notifications);
    if (data.importBatches) setImportBatches(data.importBatches);
  }, []);

  const refreshState = useCallback(async () => {
    const state = await api.getState();
    applyState(state);
    return state;
  }, [applyState]);

  // Initial load from server session
  useEffect(() => {
    async function init() {
      try {
        await refreshState();
      } catch (err: any) {
        console.error('Failed to initialize state:', err);
        showToast(err?.message || 'تعذر الاتصال بالخادم وتحديث البيانات', 'error');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [refreshState, showToast]);

  // Real-time SSE connection (re-binds on session user change and refreshes projected state on events)
  useEffect(() => {
    if (!currentUser?.id) {
      setSseConnected(false);
      return;
    }

    const sse = api.connectEvents(
      (data) => {
        setSseConnected(true);
        if (data?.type && data.type !== 'CONNECTED') {
          refreshState().catch((err) => {
            console.error('SSE refresh error:', err);
          });
        }
      },
      () => {
        setSseConnected(false);
      }
    );

    return () => {
      sse.close();
    };
  }, [currentUser?.id, refreshState]);

  // PWA Service Worker Registration
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(err => {
        console.log('SW registration skipped:', err);
      });
    }
  }, []);

  // Set active tab default when user or role changes
  useEffect(() => {
    if (currentUser?.role === 'platform_owner') {
      setActiveTab('schools');
    } else if (currentUser?.role === 'school_admin') {
      setActiveTab('dashboard');
    } else if (currentUser?.role === 'request_approver') {
      setActiveTab('approver_queue');
    } else if (currentUser?.role === 'teacher_prep') {
      setActiveTab('prep_queue');
    } else if (currentUser?.role === 'gate_supervisor') {
      setActiveTab('supervisor_approved');
    } else if (currentUser?.role === 'driver_escort') {
      setActiveTab('driver_call');
    } else if (currentUser?.role === 'guardian') {
      setActiveTab('guardian_home');
    } else {
      setActiveTab('dashboard');
    }
  }, [currentUser?.id, currentUser?.role]);

  // Login handler
  const handleLogin = async (phone: string, pwd: string) => {
    setAuthError(null);
    try {
      const res = await api.login(phone, pwd);
      if (res.user) {
        setCurrentUser(res.user);
        await refreshState();
        showToast(`مرحبًا بك، ${res.user.name}`, 'success');
      }
    } catch (err: any) {
      const msg = err.message || 'فشل تسجيل الدخول';
      setAuthError(msg);
      showToast(msg, 'error');
      throw err;
    }
  };

  // Quick switch user (Demo accounts only, issues a new server session and refreshes state)
  const handleQuickSelectUser = async (userId: string) => {
    try {
      const res = await api.quickSwitch(userId);
      if (res.user) {
        setCurrentUser(res.user);
        await refreshState();
        showToast(`تم التبديل لحساب: ${res.user.name}`, 'info');
      }
    } catch (err: any) {
      showToast(err?.message || 'تعذر تبديل الحساب التجريبي', 'error');
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
      setCurrentUser(null);
      setAllUsers([]);
      setDemoUsers([]);
      await refreshState();
      showToast('تم تسجيل الخروج', 'info');
    } catch (err: any) {
      showToast(err?.message || 'فشل تسجيل الخروج', 'error');
    }
  };

  // Submit registration request (Attendee)
  const handleSubmitRegistration = async (studentIds?: string[]) => {
    if (!currentUser) return;
    try {
      await api.submitRegistration(currentUser.id, studentIds);
      await refreshState();
      showToast('تم إرسال طلب الاعتماد لمدير المدرسة لحظيًا', 'success');
    } catch (err: any) {
      showToast(err.message || 'حدث خطأ أثناء إرسال الطلب', 'error');
    }
  };

  // Guardian confirms or declines a student registered by the school matching their phone
  const handleConfirmStudent = async (studentId: string, decision: 'confirm' | 'not_mine') => {
    if (!currentUser) return;
    try {
      await api.confirmGuardianStudent(studentId, decision);
      await refreshState();
      showToast(
        decision === 'confirm'
          ? 'تم تأكيد ارتباط الطالب بحسابك بنجاح'
          : 'تم تسجيل إفادتك بأن الطالب غير تابع لك وإبلاغ إدارة المدرسة',
        decision === 'confirm' ? 'success' : 'info'
      );
    } catch (err: any) {
      showToast(err?.message || 'تعذر تسجيل قرارك للطالب', 'error');
      throw err;
    }
  };

  // Create Pickup Request (Call student)
  const handleCreatePickup = async (studentIds: string[], lat?: number, lon?: number) => {
    if (!currentUser) return;
    try {
      await api.createPickup(currentUser.id, studentIds, lat, lon);
      await refreshState();
      showToast('تم إرسال طلب النداء بنجاح إلى شاشة المدرسة', 'success');
    } catch (err: any) {
      showToast(err.message || 'تعذر إرسال النداء', 'error');
      throw err;
    }
  };

  // Review registration (Manager)
  const handleReviewRegistration = async (requestId: string, action: 'approve' | 'reject', reason?: string) => {
    if (!currentUser) return;
    try {
      await api.reviewRegistration(requestId, action, reason);
      await refreshState();
      showToast(action === 'approve' ? 'تم اعتماد الحساب وربط الطلاب بنجاح' : 'تم رفض الطلب', 'success');
    } catch (err: any) {
      showToast(err.message || 'فشلت معالجة الطلب', 'error');
    }
  };

  // Update pickup stage (Manager / Supervisor)
  const handleUpdatePickupStage = async (requestId: string, stage: string, reason?: string) => {
    if (!currentUser) return;
    try {
      await api.updatePickupStage(requestId, stage, currentUser.name, reason);
      await refreshState();
      showToast('تم تحديث مسار الطلب لحظيًا', 'success');
    } catch (err: any) {
      showToast(err.message || 'فشل التحديث', 'error');
    }
  };

  // Verify OTP
  const handleVerifyOtp = async (requestId: string, otp: string) => {
    if (!currentUser) return;
    try {
      await api.verifyOtp(requestId, otp, currentUser.name);
      await refreshState();
      showToast('تم التحقق بنجاح وإثبات تسليم الطالب موثقًا بسجل التدقيق', 'success');
    } catch (err: any) {
      showToast(err.message || 'رمز OTP غير صحيح أو منتهي الصلاحية', 'error');
      throw err;
    }
  };

  // Toggle Meeting Simulation Mode
  const handleToggleMeetingMode = async () => {
    try {
      const res = await api.toggleMeetingMode();
      await refreshState();
      const enabled = res.school?.meetingSimulationMode ?? res.simulationMode;
      showToast(
        enabled
          ? 'تم تفعيل وضع محاكاة اللقاء (تخطي Geofence وتسهيل التجربة)'
          : 'تم إيقاف وضع المحاكاة والعودة للتحقق الجغرافي الفعلي',
        'info'
      );
    } catch (err: any) {
      showToast(err.message || 'فشل تغيير الوضع', 'error');
    }
  };

  // Update Geofence Radius
  const handleUpdateGeofence = async (radius: number) => {
    try {
      await api.updateGeofence(radius);
      await refreshState();
      showToast(`تم ضبط نصف قطر الاستلام إلى ${radius} متر`, 'success');
    } catch (err: any) {
      showToast(err.message || 'فشل التعديل', 'error');
    }
  };

  // Account management
  const handleUpdateAccount = async (targetUserId: string, action: any, newPwd?: string, days?: number) => {
    try {
      await api.updateAccount(targetUserId, action, newPwd, days);
      await refreshState();
      showToast('تم تحديث إعدادات الحساب بنجاح', 'success');
    } catch (err: any) {
      showToast(err.message || 'فشل التحديث', 'error');
    }
  };

  // Reset Demo to fresh state
  const handleResetDemo = async () => {
    if (!window.confirm('هل أنت متأكد من رغبتك في إعادة ضبط تجربة اللقاء؟ سيتم مسح الطلبات التجريبية وإعادة الحسابات لحالتها الأولى.')) {
      return;
    }
    try {
      const res = await api.resetDemo();
      applyState(res);
      await refreshState();
      showToast('تمت إعادة ضبط تجربة اللقاء بنجاح', 'success');
    } catch (err: any) {
      showToast(err?.message || 'فشلت إعادة الضبط', 'error');
    }
  };

  // Review pickup (School Admin with OTP option)
  const handleReviewPickupRequest = async (requestId: string, action: 'accept' | 'reject', requireExceptionalOtp: boolean = false, reason?: string, gateId?: string) => {
    try {
      await api.reviewPickup(requestId, action, requireExceptionalOtp, reason, gateId);
      await refreshState();
      showToast(action === 'accept' ? 'تم اعتماد النداء وإحالته لفصل التجهيز' : 'تم رفض الطلب', 'success');
    } catch (err: any) {
      showToast(err.message || 'فشلت معالجة الطلب', 'error');
    }
  };

  // Prepare pickup (Teacher)
  const handlePrepareStudents = async (requestId: string, studentStatuses?: Record<string, any>, step: 'preparing_student' | 'heading_to_gate' = 'heading_to_gate') => {
    try {
      await api.preparePickup(requestId, studentStatuses, step);
      await refreshState();
      showToast(step === 'heading_to_gate' ? 'تم إرسال الطلاب للبوابة' : 'جاري التجهيز بالفصل', 'success');
    } catch (err: any) {
      showToast(err.message || 'فشل تحديث التجهيز', 'error');
    }
  };

  // Deliver pickup (Gate supervisor)
  const handleDeliverPickupRequest = async (requestId: string, step: 'ready_at_gate' | 'delivered' = 'delivered', studentStatuses?: Record<string, any>) => {
    try {
      await api.deliverPickup(requestId, step, studentStatuses);
      await refreshState();
      showToast(step === 'delivered' ? 'تم إثبات تسليم الطالب وركوب المركبة بنجاح' : 'الطلاب جاهزون عند البوابة', 'success');
    } catch (err: any) {
      showToast(err.message || 'فشل تأكيد التسليم', 'error');
    }
  };

  // Student Import & Rollback & Archival
  const handleImportStudents = async (rows: any[], fileName: string, academicTerm: string) => {
    try {
      const res = await api.importStudents(rows, fileName, academicTerm);
      await refreshState();
      showToast(`تم استيراد ${res.importedCount} طالباً بنجاح`, 'success');
      return res;
    } catch (err: any) {
      showToast(err.message || 'فشل الاستيراد', 'error');
      throw err;
    }
  };

  const handleRollbackBatch = async (batchId: string) => {
    try {
      const res = await api.rollbackImport(batchId);
      await refreshState();
      const count = res.removedCount ?? 0;
      showToast(`تم التراجع عن الدفعة بنجاح (تم حذف ${count} طالباً)`, 'info');
      return res;
    } catch (err: any) {
      showToast(err?.message || 'فشل التراجع عن الدفعة', 'error');
      throw err;
    }
  };

  const handleArchiveTerm = async (currentTerm: string, newTerm: string) => {
    try {
      const res = await api.archiveTerm(currentTerm, newTerm);
      await refreshState();
      showToast(`تمت أرشفة الفصل وتدشين ${res.newTermName}`, 'success');
      return res;
    } catch (err: any) {
      showToast(err.message || 'فشلت الأرشفة', 'error');
      throw err;
    }
  };

  // Delegations
  const handleCreateDelegation = async (data: any) => {
    try {
      await api.createDelegation(data);
      await refreshState();
      showToast('تم تسجيل المفوض بنجاح وإرساله للاعتماد', 'success');
    } catch (err: any) {
      showToast(err.message || 'فشل إنشاء التفويض', 'error');
      throw err;
    }
  };

  const handleReviewDelegation = async (delegationId: string, action: 'approve' | 'reject', reason?: string) => {
    try {
      await api.reviewDelegation(delegationId, action, reason);
      await refreshState();
      showToast(action === 'approve' ? 'تم اعتماد التفويض بنجاح' : 'تم رفض التفويض', 'success');
    } catch (err: any) {
      showToast(err.message || 'فشل معالجة التفويض', 'error');
    }
  };

  const handleRevokeDelegation = async (delegationId: string) => {
    try {
      await api.revokeDelegation(delegationId);
      await refreshState();
      showToast('تم إلغاء التفويض فوراً', 'info');
    } catch (err: any) {
      showToast(err.message || 'فشل إلغاء التفويض', 'error');
    }
  };

  // Platform Owner Handlers
  const handleToggleSystemMode = async (mode: 'DEMO' | 'PRODUCTION') => {
    try {
      await api.setPlatformSystemMode(mode);
      await refreshState();
      showToast(`تم تحويل وضع المنظومة العام إلى: ${mode === 'DEMO' ? 'تجريبي (Demo)' : 'إنتاج وتشغيل (Live)'}`, 'info');
    } catch (err: any) {
      showToast(err.message || 'فشل تغيير وضع المنصة', 'error');
    }
  };

  const handleSavePlatformSchool = async (schoolData: any) => {
    try {
      await api.savePlatformSchool(schoolData);
      await refreshState();
      showToast('تم حفظ وتحديث بيانات المدرسة وترخيصها بنجاح', 'success');
    } catch (err: any) {
      showToast(err.message || 'فشل حفظ المدرسة', 'error');
    }
  };

  const handleExtendSubscription = async (schoolId: string, daysToAdd: number, tier?: SubscriptionTier) => {
    try {
      await api.extendPlatformSubscription(schoolId, daysToAdd, tier);
      await refreshState();
      showToast('تم تمديد وترخيص اشتراك المدرسة بنجاح', 'success');
    } catch (err: any) {
      showToast(err.message || 'فشل التمديد', 'error');
    }
  };

  const handleSwitchSchool = async (schoolId: string) => {
    try {
      await api.switchActiveSchool(schoolId);
      await refreshState();
      showToast('تم التبديل إلى المدرسة المحددة بنجاح', 'info');
    } catch (err: any) {
      showToast(err.message || 'فشل التبديل', 'error');
    }
  };

  // Filter students belonging to current user (guardian and driver_escort already receive scoped students from /api/state)
  const userStudents =
    currentUser?.role === 'guardian' || currentUser?.role === 'driver_escort'
      ? students
      : students.filter(s =>
          s.guardianIds?.includes(currentUser?.id || '') ||
          currentUser?.studentIds?.includes(s.id)
        );
  
  // Active registration request for current user
  const userRegistrationPending = registrationRequests.some(
    r => r.userId === currentUser?.id && r.status === 'pending'
  );

  // User's own pickup requests
  const userPickups = pickupRequests.filter(r => r.requesterId === currentUser?.id);

  if (loading || !school) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white font-sans" dir="rtl">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-600 p-1 mb-4 shadow-xl animate-pulse">
          <div className="w-full h-full bg-emerald-950 rounded-[14px] flex items-center justify-center text-amber-400 font-black text-2xl">
            ★
          </div>
        </div>
        <h1 className="text-xl font-bold">فرسان — منظومة الاستلام المدرسي الآمن</h1>
        <p className="text-xs text-slate-400 mt-1">جاري تهيئة المنظومة الآمنة...</p>
      </div>
    );
  }

  // Hall Screen View (Standalone Projector / Kiosk Screen)
  if (currentView === 'hall_screen' || activeTab === 'hall_screen') {
    return (
      <div dir="rtl" className="font-sans antialiased min-h-screen bg-slate-950">
        <HallDisplayScreen
          school={school}
          pickupRequests={pickupRequests}
          students={students}
          kioskCode={urlKioskCode}
          onExit={() => {
            if (urlKioskCode && typeof window !== 'undefined') {
              window.history.replaceState(null, '', window.location.pathname);
              setUrlKioskCode(undefined);
            }
            setCurrentView('app');
            setActiveTab('dashboard');
          }}
        />
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-zinc-100/70 text-zinc-900 font-sans antialiased flex flex-col selection:bg-emerald-800 selection:text-white">
      
      {/* Simulation Banner */}
      <MeetingBanner
        school={school}
        currentUser={currentUser}
        onToggleMeetingMode={handleToggleMeetingMode}
      />

      {/* Main Header with Role Tabs */}
      <Header
        currentUser={currentUser}
        school={school}
        allUsers={allUsers}
        demoUsers={demoUsers}
        currentRoleView={activeTab}
        setCurrentRoleView={(tab: string) => {
          if (tab === 'privacy') setShowPrivacyModal(true);
          else if (tab === 'pwa') setShowPwaModal(true);
          else if (tab === 'student_import') setShowImportModal(true);
          else if (currentUser?.role === 'school_admin' && tab === 'students') setShowImportModal(true);
          else if (currentUser?.role !== 'school_admin' && tab === 'delegations') setShowDelegationModal(true);
          else if (tab === 'hall_screen') setCurrentView('hall_screen');
          else setActiveTab(tab);
        }}
        systemMode={systemMode}
        onLogout={handleLogout}
        onResetDemo={handleResetDemo}
        onOpenKiosk={() => setCurrentView('hall_screen')}
        onOpenAudioScreen={() => setActiveTab('audio_call')}
        onOpenPwaGuide={() => setShowPwaModal(true)}
        unreadNotifsCount={
          currentUser?.role === 'school_admin' || currentUser?.role === 'request_approver'
            ? registrationRequests.filter(r => r.status === 'pending').length + delegations.filter(d => d.status === 'pending_approval').length
            : notifications.filter(n => n.userId === currentUser?.id && !n.isRead).length
        }
        onOpenNotifications={() => {
          if (currentUser?.role === 'guardian') setActiveTab('guardian_notifications');
          else if (currentUser?.role === 'driver_escort') setActiveTab('driver_requests');
          else setActiveTab('registrations');
        }}
        onSwitchUser={handleQuickSelectUser}
        isSyncing={!sseConnected}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-bounce">
          <div className={`px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold flex items-center gap-2 max-w-md ${
            toast.type === 'success'
              ? 'bg-emerald-900 text-white border-emerald-700'
              : toast.type === 'error'
              ? 'bg-red-900 text-white border-red-700'
              : 'bg-zinc-900 text-white border-zinc-700'
          }`}>
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        
        {/* Unauthenticated View */}
        {!currentUser ? (
          <LoginView
            onLogin={handleLogin}
            onQuickSelect={handleQuickSelectUser}
            allUsers={allUsers}
            loading={false}
            error={authError}
          />
        ) : currentView === 'audit' ? (
          <AuditLogView
            auditLogs={auditLogs}
            onRefresh={async () => {
              try {
                await refreshState();
              } catch (err: any) {
                showToast(err?.message || 'فشل تحديث سجل التدقيق', 'error');
              }
            }}
          />
        ) : currentUser.role === 'platform_owner' ? (
          // 1. Platform Owner View (وكالة فارس الرقمية)
          <PlatformOwnerDashboard
            schools={schools}
            auditLogs={auditLogs}
            systemMode={systemMode}
            currentTab={activeTab}
            onToggleSystemMode={handleToggleSystemMode}
            onCreateOrEditSchool={handleSavePlatformSchool}
            onExtendSubscription={handleExtendSubscription}
            onAuthorizeSupportAccess={async (schId, reason) => {
              await handleSwitchSchool(schId);
              showToast(`تم تفويض جلسة الدعم الفني لمدرسة ${schId} لغرض: ${reason}`, 'info');
            }}
          />
        ) : currentUser.role === 'request_approver' ? (
          activeTab === 'audio_call' ? (
            <AudioCallScreen
              pickupRequests={pickupRequests}
              students={students}
              onClose={() => setActiveTab('approver_queue')}
            />
          ) : (
            <ManagerDashboard
              school={school}
              currentUser={currentUser}
              allUsers={allUsers}
              students={students}
              registrationRequests={registrationRequests}
              pickupRequests={pickupRequests}
              auditLogs={auditLogs}
              demoSession={demoSession || { sessionId: 'demo-live-01', meetingName: 'العرض التجريبي', simulationActive: Boolean(school.meetingSimulationMode), lastResetAt: new Date().toISOString(), resetCount: 0 }}
              onReviewRegistration={handleReviewRegistration}
              onUpdatePickupStage={handleUpdatePickupStage}
              onVerifyOtp={handleVerifyOtp}
              onToggleMeetingMode={handleToggleMeetingMode}
              onUpdateGeofence={handleUpdateGeofence}
              onUpdateAccount={handleUpdateAccount}
              onResetDemo={handleResetDemo}
            />
          )
        ) : currentUser.role === 'school_admin' ? (
          // 2. School Admin View (with sub-views)
          activeTab === 'teacher_prep' ? (
            <TeacherPrepView
              pickupRequests={pickupRequests}
              students={students}
              onPrepareStudent={async (requestId, step) => {
                await handlePrepareStudents(requestId, undefined, step);
              }}
            />
          ) : activeTab === 'audio_call' ? (
            <AudioCallScreen
              pickupRequests={pickupRequests}
              students={students}
              onClose={() => setActiveTab('dashboard')}
            />
          ) : activeTab === 'reports' ? (
            <ReportsView
              school={school}
              pickupRequests={pickupRequests}
              students={students}
              delegations={delegations}
            />
          ) : (
            <ManagerDashboard
              school={school}
              currentUser={currentUser}
              allUsers={allUsers}
              students={students}
              registrationRequests={registrationRequests}
              pickupRequests={pickupRequests}
              delegations={delegations}
              auditLogs={auditLogs}
              demoSession={demoSession || { sessionId: 'demo-live-01', meetingName: 'العرض التجريبي', simulationActive: Boolean(school.meetingSimulationMode), lastResetAt: new Date().toISOString(), resetCount: 0 }}
              activeTab={activeTab}
              onTabChange={(tab) =>
                setActiveTab((prev) => {
                  if (tab === 'geofence' && (prev === 'gates' || prev === 'settings')) return prev;
                  if (tab === 'pickups' && (prev === 'dashboard' || prev === 'requests')) return prev;
                  return tab;
                })
              }
              onReviewRegistration={handleReviewRegistration}
              onReviewDelegation={handleReviewDelegation}
              onRevokeDelegation={handleRevokeDelegation}
              onUpdatePickupStage={handleUpdatePickupStage}
              onVerifyOtp={handleVerifyOtp}
              onToggleMeetingMode={handleToggleMeetingMode}
              onUpdateGeofence={handleUpdateGeofence}
              onUpdateAccount={handleUpdateAccount}
              onResetDemo={handleResetDemo}
              onOpenStudentImport={() => setShowImportModal(true)}
            />
          )
        ) : currentUser.role === 'gate_supervisor' ? (
          // 3. Gate Supervisor View
          <SupervisorView
            school={school}
            currentUser={currentUser}
            pickupRequests={pickupRequests}
            students={students}
            currentSubTab={activeTab}
            onVerifyOtp={handleVerifyOtp}
            onConfirmDelivery={handleDeliverPickupRequest}
            onPartialDeliver={async (reqId, stId, status) => {
              await handleDeliverPickupRequest(reqId, 'delivered', { [stId]: { status } });
            }}
          />
        ) : currentUser.role === 'teacher_prep' ? (
          // 4. Teacher Prep View
          <TeacherPrepView
            pickupRequests={pickupRequests}
            students={students}
            onPrepareStudent={async (requestId, step) => {
              await handlePrepareStudents(requestId, undefined, step);
            }}
          />
        ) : currentUser.role === 'driver_escort' ? (
          // 5. Driver / Escort View
          <DriverEscortView
            key={currentUser.id}
            currentUser={currentUser}
            school={school}
            students={userStudents}
            pickupRequests={userPickups}
            delegations={delegations}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onSubmitRegistration={handleSubmitRegistration}
            onCreatePickup={handleCreatePickup}
            registrationPending={userRegistrationPending}
          />
        ) : (
          // 6. Guardian View
          <GuardianView
            key={currentUser.id}
            currentUser={currentUser}
            school={school}
            students={userStudents}
            studentsAwaitingConfirmation={studentsAwaitingConfirmation}
            pickupRequests={userPickups}
            delegations={delegations}
            notifications={notifications}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onSubmitRegistration={handleSubmitRegistration}
            onConfirmStudent={handleConfirmStudent}
            onCreatePickup={handleCreatePickup}
            onCreateDelegation={handleCreateDelegation}
            onRevokeDelegation={handleRevokeDelegation}
            registrationPending={userRegistrationPending}
          />
        )}

      </main>

      {/* Footer with Compliance & Pricing */}
      <footer className="bg-white border-t border-zinc-200 py-6 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right">
          <div>
            <span className="font-bold text-zinc-900">فرسان — منظومة الاستلام المدرسي الآمن</span>
            <span className="text-zinc-400 mx-2">•</span>
            <span>{school.name}</span>
            <span className="text-zinc-400 mx-2">•</span>
            <span className="text-emerald-700 font-bold">تطبيق PWA مثبت على الجهاز</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowPwaModal(true)}
              className="text-zinc-600 hover:text-emerald-800 font-bold"
            >
              تثبيت التطبيق (PWA)
            </button>
            <span className="text-zinc-300">•</span>
            <button
              onClick={() => setShowPrivacyModal(true)}
              className="text-zinc-600 hover:text-emerald-800 font-bold underline"
            >
              سياسة الخصوصية والأمان
            </button>
            <span className="text-zinc-300">•</span>
            <span>وكالة فارس الرقمية © 2026</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      {showPrivacyModal && (
        <PrivacyTermsModal onClose={() => setShowPrivacyModal(false)} />
      )}

      {showPwaModal && (
        <PWAInstallGuideModal isOpen={showPwaModal} onClose={() => setShowPwaModal(false)} />
      )}

      {showImportModal && (
        <StudentImportModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          importBatches={importBatches}
          onImportStudents={handleImportStudents}
          onRollbackBatch={handleRollbackBatch}
          onArchiveTerm={handleArchiveTerm}
        />
      )}

      {showDelegationModal && currentUser && (
        <DelegationManagementModal
          isOpen={showDelegationModal}
          onClose={() => setShowDelegationModal(false)}
          currentUser={currentUser}
          delegations={delegations}
          students={currentUser.role === 'school_admin' ? students : userStudents}
          onCreateDelegation={handleCreateDelegation}
          onReviewDelegation={handleReviewDelegation}
          onRevokeDelegation={handleRevokeDelegation}
        />
      )}

    </div>
  );
}
