/**
 * Core Data Models and Types for Fursan (فرسان)
 * Safe Multi-Tenant School Dismissal and Pickup SaaS Platform
 */

export type UserRole = 
  | 'platform_owner'     // وكالة فارس الرقمية - مالك المنصة
  | 'school_admin'       // مشرف المدرسة (المسؤول الأعلى داخل مدرسته)
  | 'request_approver'   // مسؤول اعتماد الطلبات
  | 'teacher_prep'       // المعلم أو مشرف تجهيز الطلاب
  | 'gate_supervisor'    // مشرف البوابة أو الحارس
  | 'guardian'           // ولي الأمر
  | 'driver_escort';     // المستلم المفوض أو السائق

export type AccountStatus = 'active' | 'suspended' | 'expired';

export type ApprovalStatus = 'pending_approval' | 'approved' | 'rejected';

export type PickupRequestStatus = 
  | 'submitted'                // تم إرسال الطلب
  | 'pending_approval'         // بانتظار اعتماد المدرسة
  | 'accepted'                 // تم القبول
  | 'preparing_student'        // جاري تجهيز الطالب
  | 'heading_to_gate'          // الطالب متجه إلى البوابة
  | 'ready_at_gate'            // جاهز عند البوابة
  | 'verified'                 // تم التحقق
  | 'delivered'                // تم التسليم
  | 'cancelled'                // ملغي
  | 'rejected'                 // مرفوض
  | 'undeliverable'             // تعذر التسليم
  | 'partial_group_delivered'; // استلام جزئي للمجموعة

export type SubscriptionTier = 
  | 'trial_free'        // الباقة التجريبية للمدارس الخمس (مجانية لنهاية الفصل)
  | 'launch_promo_y1'   // عرض الإطلاق: السنة الأولى (600 ريال)
  | 'launch_promo_y2'   // عرض الإطلاق: السنة الثانية (900 ريال)
  | 'launch_promo_y3'   // عرض الإطلاق: السنة الثالثة (1200 ريال)
  | 'official_annual';  // السعر الرسمي السنوي (1500 ريال)

export interface Subscription {
  tier: SubscriptionTier;
  status: 'active' | 'expired' | 'trial' | 'grace';
  startDate: string;
  endDate: string;
  annualFee: number;
  academicTerm: string;
  maxStudents: number;
  warningDaysLeft?: number;
  notes?: string;
}

export interface SchoolGate {
  id: string;
  schoolId: string;
  name: string;
  code: string;
  description?: string;
  isActive: boolean;
}

export interface VehicleInfo {
  type?: string;        // نوع المركبة (مثلاً: جمس، لاندكروزر، كامري)
  model?: string;       // طراز أو موديل المركبة
  color?: string;       // لون المركبة
  plateNumber?: string; // رقم اللوحة
  plateLast4?: string;  // آخر أربعة أرقام من اللوحة فقط
  laneNumber?: string;  // رقم المسار أو موقف الاستلام
}

export interface School {
  id: string;
  name: string;
  code: string;
  city: string;
  latitude: number;
  longitude: number;
  geofenceRadiusMeters: number;
  meetingSimulationMode: boolean;
  dismissalWindowStart: string;
  dismissalWindowEnd: string;
  isActive: boolean;
  kioskCode?: string;
  subscription?: Subscription;
  gates: SchoolGate[];
}

export interface User {
  id: string;
  nationalIdMasked: string;
  nationalIdDemo?: string;
  phone: string;
  name: string;
  role: UserRole;
  schoolId: string;
  status: AccountStatus;
  isApproved: boolean;
  expiresAt: string;
  isLocked: boolean;
  failedLoginAttempts: number;
  isDemoAccount: boolean;
  studentIds?: string[];
  assignedGateId?: string;
  demoGroupType?: 'single' | 'multi' | 'driver_small' | 'driver_fleet';
  description?: string;
}

export interface Student {
  id: string;
  name: string;
  grade: string;
  section: string;
  schoolId: string;
  nationalIdMasked: string;
  tag?: 'بيانات تجريبية';
  guardianIds: string[];
  primaryGuardianPhone?: string;
  assignedGateId?: string;
  status: 'active' | 'absent' | 'graduated' | 'archived';
  academicTerm: string;
}

export interface GuardianStudentLink {
  id: string;
  guardianId: string;
  studentId: string;
  relationship: string;
  status: ApprovalStatus;
  requestedAt: string;
  approvedAt?: string;
  rejectionReason?: string;
}

export interface Delegation {
  id: string;
  schoolId: string;
  guardianId: string;
  guardianName: string;
  delegateName: string;
  delegatePhone: string;
  delegateNationalIdMasked: string;
  relationship: string;
  studentIds: string[];
  type: 'single_use' | 'temporary' | 'recurring' | 'transport_fleet';
  status: 'pending_approval' | 'active' | 'consumed' | 'revoked' | 'expired' | 'rejected';
  validFrom: string;
  validUntil: string;
  allowedDays?: string[];
  vehicle?: VehicleInfo;
  notes?: string;
  createdAt: string;
  approvedAt?: string;
  approvedBy?: string;
  consumedAt?: string;
  consumedRequestId?: string;
  rejectionReason?: string;
}

export interface RegistrationRequest {
  id: string;
  userId: string;
  schoolId: string;
  userName: string;
  userPhone: string;
  userRole: UserRole;
  nationalIdDemo: string;
  studentIds: string[];
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface ExceptionalOtp {
  required: boolean;
  expiresAt?: string;
  attempts: number;
  verified: boolean;
  plainCodeForRequesterOnly?: string;
  codeHash?: string;
  reason?: string;
}

export interface PickupRequest {
  id: string;
  code: string;
  schoolId: string;
  requesterId: string;
  requesterName: string;
  requesterPhone: string;
  requesterRole: 'guardian' | 'driver_escort';
  studentIds: string[];
  studentsData?: Student[];
  delegationIds?: string[];
  gateId: string;
  gateName: string;
  status: PickupRequestStatus;
  otpCode?: string;
  studentStatuses?: Record<string, {
    status: 'preparing' | 'heading_to_gate' | 'ready' | 'delivered' | 'absent' | 'undeliverable';
    deliveredAt?: string;
    notes?: string;
  }>;
  distanceMeters: number;
  isSimulatedLocation: boolean;
  vehicle?: VehicleInfo;
  exceptionalOtp?: ExceptionalOtp;
  createdAt: string;
  acceptedAt?: string;
  preparedAt?: string;
  dispatchedAt?: string;
  readyAt?: string;
  deliveredAt?: string;
  supervisorName?: string;
  approverName?: string;
  rejectionReason?: string;
  notes?: string;
}

export interface AuditLog {
  id: string;
  schoolId?: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole?: string;
  action: string;
  entity: string;
  details: string;
  ipAddress?: string;
}

export interface StudentImportBatch {
  id: string;
  schoolId: string;
  academicTerm: string;
  fileName: string;
  totalRows: number;
  importedCount: number;
  skippedCount: number;
  errors: string[];
  importedAt: string;
  canRollback: boolean;
  studentIds?: string[];
}

export interface AppNotification {
  id: string;
  userId: string;
  schoolId: string;
  title: string;
  body: string;
  type: 'order_status' | 'delegation' | 'subscription' | 'system';
  isRead: boolean;
  createdAt: string;
}

export interface DemoSession {
  sessionId: string;
  meetingName: string;
  simulationActive: boolean;
  lastResetAt: string;
  resetCount: number;
}

export interface StudentAwaitingConfirmation {
  id: string;
  name: string;
  grade: string;
  class: string;
}

export interface ServerStateResponse {
  school: School;
  schools?: School[];
  currentUser: User | null;
  users: User[];
  demoUsers?: User[];
  students: Student[];
  studentsAwaitingConfirmation?: StudentAwaitingConfirmation[];
  gates: SchoolGate[];
  links: GuardianStudentLink[];
  delegations: Delegation[];
  registrationRequests: RegistrationRequest[];
  pickupRequests: PickupRequest[];
  auditLogs: AuditLog[];
  notifications: AppNotification[];
  systemMode: 'DEMO' | 'PRODUCTION';
  demoSession?: DemoSession;
  importBatches?: StudentImportBatch[];
  isSupportSessionActive?: boolean;
}
