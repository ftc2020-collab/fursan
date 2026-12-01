import crypto from 'crypto';
import { 
  School, 
  SchoolGate,
  User, 
  Student, 
  GuardianStudentLink, 
  Delegation,
  RegistrationRequest, 
  PickupRequest, 
  AuditLog, 
  AppNotification,
  StudentImportBatch,
  DemoSession 
} from '../src/types.js';

export function hashPassword(password: string, salt: string): string {
  return crypto.createHash('sha256').update(password + salt).digest('hex');
}

export function generateSalt(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function generate6DigitOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update('fursan_otp_salt_' + otp).digest('hex');
}

/**
 * Calculates distance in meters between two lat/lng coordinates using Haversine formula.
 */
export function calculateHaversineDistance(
  lat1: number, 
  lon1: number, 
  lat2: number, 
  lon2: number
): number {
  const R = 6371e3; // Earth's radius in meters
  const toRad = (angle: number) => (angle * Math.PI) / 180;
  
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const deltaPhi = toRad(lat2 - lat1);
  const deltaLambda = toRad(lon2 - lon1);

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) *
    Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function createInitialDatabase() {
  // 1. School Gates
  const gatesSchoolAhsa: SchoolGate[] = [
    {
      id: 'gate-ahsa-1',
      schoolId: 'school-fursan-ahsa',
      name: 'بوابة 1 — بنين الرئيسية',
      code: 'GATE-01',
      description: 'المدخل الشرقي الرئيسي للسيارات والنداء السريع',
      isActive: true,
    },
    {
      id: 'gate-ahsa-2',
      schoolId: 'school-fursan-ahsa',
      name: 'بوابة 2 — الروضة والصفوف المبكرة',
      code: 'GATE-02',
      description: 'المدخل الشمالي المخصص للطلاب الصغار',
      isActive: true,
    },
    {
      id: 'gate-ahsa-3',
      schoolId: 'school-fursan-ahsa',
      name: 'بوابة 3 — الحافلات والنقل المدرسي',
      code: 'GATE-03',
      description: 'المدخل الجنوبي لحافلات النقل المشترك والسائقين المعتمدين',
      isActive: true,
    }
  ];

  const gatesSchoolRiyadh: SchoolGate[] = [
    {
      id: 'gate-ryd-1',
      schoolId: 'school-fursan-riyadh',
      name: 'بوابة 1 — الإدارة والاستلام العام',
      code: 'GATE-RYD-01',
      isActive: true,
    },
    {
      id: 'gate-ryd-2',
      schoolId: 'school-fursan-riyadh',
      name: 'بوابة 2 — الساحة والمسارات السريعة',
      code: 'GATE-RYD-02',
      isActive: true,
    }
  ];

  // 2. Schools with Subscriptions & Multi-Tenant Setup
  const now = new Date();
  const endOfCurrentTerm = new Date(now.getFullYear(), now.getMonth() + 4, 1);
  const oneYearFromNow = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());

  const schoolAhsa: School = {
    id: 'school-fursan-ahsa',
    name: 'مدرسة فرسان النموذجية بالأحساء',
    code: 'FURSAN-AHSA-01',
    city: 'الأحساء - الهفوف',
    latitude: 25.3789,
    longitude: 49.5855,
    geofenceRadiusMeters: 250,
    meetingSimulationMode: true,
    dismissalWindowStart: '12:00',
    dismissalWindowEnd: '14:30',
    isActive: true,
    kioskCode: 'AHSA-KIOSK-2026',
    subscription: {
      tier: 'trial_free', // 5 pilot schools free until term end
      status: 'active',
      startDate: new Date(now.getFullYear(), 0, 1).toISOString(),
      endDate: endOfCurrentTerm.toISOString(),
      annualFee: 0,
      academicTerm: 'الفصل الدراسي الأول 1447-1448',
      maxStudents: 800,
      warningDaysLeft: Math.max(1, Math.round((endOfCurrentTerm.getTime() - now.getTime()) / (1000 * 3600 * 24))),
      notes: 'إحدى المدارس الخمس الرائدة المختارة — مجانية حتى نهاية الفصل الحالي',
    },
    gates: gatesSchoolAhsa,
  };

  const schoolRiyadh: School = {
    id: 'school-fursan-riyadh',
    name: 'مدارس فرسان الرياض الأهلية',
    code: 'FURSAN-RYD-02',
    city: 'الرياض - حي الياسمين',
    latitude: 24.8122,
    longitude: 46.6341,
    geofenceRadiusMeters: 300,
    meetingSimulationMode: false,
    dismissalWindowStart: '12:30',
    dismissalWindowEnd: '15:00',
    isActive: true,
    kioskCode: 'RYD-KIOSK-2026',
    subscription: {
      tier: 'launch_promo_y1', // 600 SAR promo Year 1
      status: 'active',
      startDate: now.toISOString(),
      endDate: oneYearFromNow.toISOString(),
      annualFee: 600,
      academicTerm: 'الفصل الدراسي الأول 1447-1448',
      maxStudents: 1200,
      warningDaysLeft: 365,
      notes: 'عرض الإطلاق لأول 30 مدرسة: السنة الأولى 600 ريال (ثم 900 ثم 1200 ثم 1500)',
    },
    gates: gatesSchoolRiyadh,
  };

  const schools: School[] = [schoolAhsa, schoolRiyadh];

  const saltCommon = 'fursan_salt_demo_2026';

  const ownerPassword = process.env.PLATFORM_OWNER_PASSWORD?.trim() || crypto.randomBytes(24).toString('hex');
  const ownerSalt = generateSalt();

  // 3. User Accounts across All Specified Roles
  // (A) Platform Owner: Fares Digital Agency (أعلى صلاحية في النظام)
  const platformOwnerUser: User & { passwordHash: string; passwordSalt: string } = {
    id: 'usr-fares-owner',
    nationalIdMasked: '101****001',
    phone: '0500000000',
    name: 'مهندس فهد بن خالد الفارس',
    role: 'platform_owner',
    schoolId: 'platform',
    status: 'active',
    isApproved: true,
    expiresAt: new Date(now.getFullYear() + 5, 0, 1).toISOString(),
    isLocked: false,
    failedLoginAttempts: 0,
    isDemoAccount: true,
    description: 'وكالة فارس الرقمية — مالك المنصة (أعلى صلاحية تشغيلية وإدارية)',
    passwordHash: hashPassword(ownerPassword, ownerSalt),
    passwordSalt: ownerSalt,
  };

  // (B) School Admin: Sultan Al-Qahtani (مشرف مدرسة الأحساء)
  const managerUser: User & { passwordHash: string; passwordSalt: string } = {
    id: 'usr-000',
    nationalIdMasked: '102****770',
    phone: '0599999900',
    name: 'أ. سلطان بن عبدالعزيز القحطاني',
    role: 'school_admin',
    schoolId: schoolAhsa.id,
    status: 'active',
    isApproved: true,
    expiresAt: new Date(now.getTime() + 90 * 24 * 3600 * 1000).toISOString(),
    isLocked: false,
    failedLoginAttempts: 0,
    isDemoAccount: true,
    description: 'مشرف مدرسة فرسان بالأحساء — المسؤول الأعلى داخل المدرسة',
    passwordHash: hashPassword('FursanDemo#2026', saltCommon),
    passwordSalt: saltCommon,
  };

  // (C) Request Approver: Majid Al-Otaibi (مسؤول اعتماد الطلبات)
  const approverUser: User & { passwordHash: string; passwordSalt: string } = {
    id: 'usr-approver',
    nationalIdMasked: '103****882',
    phone: '0599999955',
    name: 'أ. ماجد بن سعود العتيبي',
    role: 'request_approver',
    schoolId: schoolAhsa.id,
    status: 'active',
    isApproved: true,
    expiresAt: new Date(now.getTime() + 90 * 24 * 3600 * 1000).toISOString(),
    isLocked: false,
    failedLoginAttempts: 0,
    isDemoAccount: true,
    description: 'مسؤول اعتماد طلبات النداء والخروج وتحديد البوابات',
    passwordHash: hashPassword('Demo#2026', saltCommon),
    passwordSalt: saltCommon,
  };

  // (D) Teacher / Student Preparation Supervisor: Khalid Al-Shammari (مشرف تجهيز الطلاب)
  const teacherUser: User & { passwordHash: string; passwordSalt: string } = {
    id: 'usr-teacher',
    nationalIdMasked: '104****993',
    phone: '0599999977',
    name: 'أ. خالد بن إبراهيم الشمري',
    role: 'teacher_prep',
    schoolId: schoolAhsa.id,
    status: 'active',
    isApproved: true,
    expiresAt: new Date(now.getTime() + 90 * 24 * 3600 * 1000).toISOString(),
    isLocked: false,
    failedLoginAttempts: 0,
    isDemoAccount: true,
    description: 'معلم ومشرف تجهيز وتوجيه الطلاب من الفصول إلى البوابات',
    passwordHash: hashPassword('Demo#2026', saltCommon),
    passwordSalt: saltCommon,
  };

  // (E) Gate Supervisor / Guard: Badr Al-Harbi (مشرف البوابة 1)
  const gateSupervisorUser: User & { passwordHash: string; passwordSalt: string } = {
    id: 'usr-supervisor',
    nationalIdMasked: '105****114',
    phone: '0599999999',
    name: 'أ. بدر بن فيصل الحربي',
    role: 'gate_supervisor',
    schoolId: schoolAhsa.id,
    assignedGateId: 'gate-ahsa-1',
    status: 'active',
    isApproved: true,
    expiresAt: new Date(now.getTime() + 90 * 24 * 3600 * 1000).toISOString(),
    isLocked: false,
    failedLoginAttempts: 0,
    isDemoAccount: true,
    description: 'مشرف البوابة رقم 1 والحارس — مطابقة الطلاب واعتماد التسليم',
    passwordHash: hashPassword('Demo#2026', saltCommon),
    passwordSalt: saltCommon,
  };

  // (F) Guardians (أولياء الأمور)
  const guardianConfigs = [
    { id: 'usr-001', national: '109****211', phone: '0599999901', name: 'فهد بن محمد الشمري', type: 'single' as const, desc: 'ولي أمر (طالب واحد: ريان)' },
    { id: 'usr-002', national: '110****342', phone: '0599999902', name: 'عبدالرحمن بن خالد الدوسري', type: 'single' as const, desc: 'ولي أمر (طالبان: راكان، سارة)' },
    { id: 'usr-003', national: '108****899', phone: '0599999903', name: 'منيرة بنت عبدالعزيز الغامدي', type: 'single' as const, desc: 'ولي أمر (طالبة واحدة: نورة)' },
    { id: 'usr-004', national: '107****112', phone: '0599999904', name: 'عبدالله بن سعد المطيري', type: 'multi' as const, desc: 'ولي أمر (3 طلاب: تركي، فيصل، لانا)' },
    { id: 'usr-005', national: '108****921', phone: '0599999905', name: 'سارة بنت حمد العتيبي', type: 'single' as const, desc: 'ولي أمر (طالبان: زياد، مريم)' },
    { id: 'usr-006', national: '109****881', phone: '0599999906', name: 'مشعل بن ناصر الهاجري', type: 'multi' as const, desc: 'ولي أمر (3 طلاب: طلال، جود، نايف)' },
    { id: 'usr-007', national: '107****665', phone: '0599999907', name: 'خالد بن إبراهيم العمري', type: 'multi' as const, desc: 'ولي أمر (4 طلاب: أحمد، بتول، عمر، وسن)' },
    { id: 'usr-008', national: '108****712', phone: '0599999908', name: 'فاطمة بنت صالح الزهراني', type: 'multi' as const, desc: 'ولي أمر (3 طلاب: ياسر، لين، تميم)' },
  ];

  const guardianUsers: (User & { passwordHash: string; passwordSalt: string })[] = guardianConfigs.map(c => ({
    id: c.id,
    nationalIdMasked: c.national,
    phone: c.phone,
    name: c.name,
    role: 'guardian' as const,
    schoolId: schoolAhsa.id,
    status: 'active',
    isApproved: true,
    expiresAt: new Date(now.getTime() + 90 * 24 * 3600 * 1000).toISOString(),
    isLocked: false,
    failedLoginAttempts: 0,
    isDemoAccount: true,
    demoGroupType: c.type,
    description: c.desc,
    passwordHash: hashPassword('Demo#2026', saltCommon),
    passwordSalt: saltCommon,
  }));

  // (G) Drivers and Delegated Escorts (السائقون والمستلمون المفوضون)
  const driverConfigs = [
    { 
      id: 'usr-009', 
      national: '241****809', 
      phone: '0599999909', 
      name: 'أبو محمد — كومار رانجيت', 
      role: 'driver_escort' as const, 
      type: 'driver_small' as const, 
      desc: 'سائق عائلي مفوض (مجموعة 4 طلاب بتفويض معتمد)' 
    },
    { 
      id: 'usr-010', 
      national: '106****510', 
      phone: '0599999910', 
      name: 'الكابتن صالح بن علي النعيمي', 
      role: 'driver_escort' as const, 
      type: 'driver_fleet' as const, 
      desc: 'مشرف نقل مدرسي مفوض (مجموعة حتى 12 طالباً)' 
    },
  ];

  const driverUsers: (User & { passwordHash: string; passwordSalt: string })[] = driverConfigs.map(c => ({
    id: c.id,
    nationalIdMasked: c.national,
    phone: c.phone,
    name: c.name,
    role: c.role,
    schoolId: schoolAhsa.id,
    status: 'active',
    isApproved: true,
    expiresAt: new Date(now.getTime() + 90 * 24 * 3600 * 1000).toISOString(),
    isLocked: false,
    failedLoginAttempts: 0,
    isDemoAccount: true,
    demoGroupType: c.type,
    description: c.desc,
    passwordHash: hashPassword('Demo#2026', saltCommon),
    passwordSalt: saltCommon,
  }));

  const allUsers = [
    platformOwnerUser,
    managerUser,
    approverUser,
    teacherUser,
    gateSupervisorUser,
    ...guardianUsers,
    ...driverUsers,
  ];

  // 4. Students Database (Tagged as 'بيانات تجريبية')
  const students: Student[] = [
    // usr-001 (1 kid)
    { id: 'stu-001', name: 'ريان فهد الشمري', grade: 'الصف الثاني ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '109****211', tag: 'بيانات تجريبية', guardianIds: ['usr-001'], primaryGuardianPhone: '0599999901', assignedGateId: 'gate-ahsa-1', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    
    // usr-002 (2 kids)
    { id: 'stu-002', name: 'راكان عبدالرحمن الدوسري', grade: 'الصف الرابع ابتدائي', section: 'ب', schoolId: schoolAhsa.id, nationalIdMasked: '110****342', tag: 'بيانات تجريبية', guardianIds: ['usr-002'], primaryGuardianPhone: '0599999902', assignedGateId: 'gate-ahsa-1', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-003', name: 'سارة عبدالرحمن الدوسري', grade: 'الصف الأول ابتدائي', section: 'ج', schoolId: schoolAhsa.id, nationalIdMasked: '111****554', tag: 'بيانات تجريبية', guardianIds: ['usr-002'], primaryGuardianPhone: '0599999902', assignedGateId: 'gate-ahsa-2', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    
    // usr-003 (1 kid)
    { id: 'stu-004', name: 'نورة منيرة الغامدي', grade: 'الصف الثالث ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '108****899', tag: 'بيانات تجريبية', guardianIds: ['usr-003'], primaryGuardianPhone: '0599999903', assignedGateId: 'gate-ahsa-2', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    
    // usr-004 (3 kids)
    { id: 'stu-005', name: 'تركي عبدالله المطيري', grade: 'الصف السادس ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '107****112', tag: 'بيانات تجريبية', guardianIds: ['usr-004'], primaryGuardianPhone: '0599999904', assignedGateId: 'gate-ahsa-1', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-006', name: 'فيصل عبدالله المطيري', grade: 'الصف الرابع ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '109****443', tag: 'بيانات تجريبية', guardianIds: ['usr-004'], primaryGuardianPhone: '0599999904', assignedGateId: 'gate-ahsa-1', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-007', name: 'لانا عبدالله المطيري', grade: 'الصف الثاني ابتدائي', section: 'ب', schoolId: schoolAhsa.id, nationalIdMasked: '110****776', tag: 'بيانات تجريبية', guardianIds: ['usr-004'], primaryGuardianPhone: '0599999904', assignedGateId: 'gate-ahsa-2', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    
    // usr-005 (2 kids)
    { id: 'stu-008', name: 'زياد حمد العتيبي', grade: 'الصف الخامس ابتدائي', section: 'ب', schoolId: schoolAhsa.id, nationalIdMasked: '108****921', tag: 'بيانات تجريبية', guardianIds: ['usr-005'], primaryGuardianPhone: '0599999905', assignedGateId: 'gate-ahsa-1', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-009', name: 'مريم حمد العتيبي', grade: 'الصف الأول ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '111****105', tag: 'بيانات تجريبية', guardianIds: ['usr-005'], primaryGuardianPhone: '0599999905', assignedGateId: 'gate-ahsa-2', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },

    // usr-006 (3 kids: طلال، جود، نايف الهاجري)
    { id: 'stu-010', name: 'طلال مشعل الهاجري', grade: 'الصف الخامس ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '109****601', tag: 'بيانات تجريبية', guardianIds: ['usr-006'], primaryGuardianPhone: '0599999906', assignedGateId: 'gate-ahsa-1', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-011', name: 'جود مشعل الهاجري', grade: 'الصف الثالث ابتدائي', section: 'ب', schoolId: schoolAhsa.id, nationalIdMasked: '110****602', tag: 'بيانات تجريبية', guardianIds: ['usr-006'], primaryGuardianPhone: '0599999906', assignedGateId: 'gate-ahsa-2', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-012', name: 'نايف مشعل الهاجري', grade: 'الصف الأول ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '111****603', tag: 'بيانات تجريبية', guardianIds: ['usr-006'], primaryGuardianPhone: '0599999906', assignedGateId: 'gate-ahsa-1', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },

    // usr-007 (4 kids: أحمد، بتول، عمر، وسن العمري)
    { id: 'stu-013', name: 'أحمد خالد العمري', grade: 'الصف السادس ابتدائي', section: 'ب', schoolId: schoolAhsa.id, nationalIdMasked: '107****701', tag: 'بيانات تجريبية', guardianIds: ['usr-007'], primaryGuardianPhone: '0599999907', assignedGateId: 'gate-ahsa-1', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-014', name: 'بتول خالد العمري', grade: 'الصف الرابع ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '108****702', tag: 'بيانات تجريبية', guardianIds: ['usr-007'], primaryGuardianPhone: '0599999907', assignedGateId: 'gate-ahsa-2', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-015', name: 'عمر خالد العمري', grade: 'الصف الثاني ابتدائي', section: 'ج', schoolId: schoolAhsa.id, nationalIdMasked: '109****703', tag: 'بيانات تجريبية', guardianIds: ['usr-007'], primaryGuardianPhone: '0599999907', assignedGateId: 'gate-ahsa-1', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-016', name: 'وسن خالد العمري', grade: 'الصف الأول ابتدائي', section: 'ب', schoolId: schoolAhsa.id, nationalIdMasked: '111****704', tag: 'بيانات تجريبية', guardianIds: ['usr-007'], primaryGuardianPhone: '0599999907', assignedGateId: 'gate-ahsa-2', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },

    // usr-008 (3 kids: ياسر، لين، تميم الزهراني)
    { id: 'stu-017', name: 'ياسر ماجد الزهراني', grade: 'الصف الخامس ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '108****801', tag: 'بيانات تجريبية', guardianIds: ['usr-008'], primaryGuardianPhone: '0599999908', assignedGateId: 'gate-ahsa-1', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-018', name: 'لين ماجد الزهراني', grade: 'الصف الثالث ابتدائي', section: 'ج', schoolId: schoolAhsa.id, nationalIdMasked: '110****802', tag: 'بيانات تجريبية', guardianIds: ['usr-008'], primaryGuardianPhone: '0599999908', assignedGateId: 'gate-ahsa-2', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-019', name: 'تميم ماجد الزهراني', grade: 'الصف الأول ابتدائي', section: 'ب', schoolId: schoolAhsa.id, nationalIdMasked: '111****803', tag: 'بيانات تجريبية', guardianIds: ['usr-008'], primaryGuardianPhone: '0599999908', assignedGateId: 'gate-ahsa-1', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },

    // usr-009 Driver Delegation Kids (4 kids)
    { id: 'stu-020', name: 'سلطان فواز الخالدي', grade: 'الصف الرابع ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '109****101', tag: 'بيانات تجريبية', guardianIds: ['usr-009'], primaryGuardianPhone: '0599999909', assignedGateId: 'gate-ahsa-3', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-021', name: 'شهد فواز الخالدي', grade: 'الصف الثاني ابتدائي', section: 'ب', schoolId: schoolAhsa.id, nationalIdMasked: '111****202', tag: 'بيانات تجريبية', guardianIds: ['usr-009'], primaryGuardianPhone: '0599999909', assignedGateId: 'gate-ahsa-3', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-022', name: 'بندر ناصر السبيعي', grade: 'الصف الخامس ابتدائي', section: 'ج', schoolId: schoolAhsa.id, nationalIdMasked: '108****303', tag: 'بيانات تجريبية', guardianIds: ['usr-009'], primaryGuardianPhone: '0599999909', assignedGateId: 'gate-ahsa-3', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-023', name: 'غلا ناصر السبيعي', grade: 'الصف الثالث ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '110****404', tag: 'بيانات تجريبية', guardianIds: ['usr-009'], primaryGuardianPhone: '0599999909', assignedGateId: 'gate-ahsa-3', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },

    // usr-010 Fleet Transport Kids (Sample 8 kids)
    { id: 'stu-024', name: 'محمد وليد الحربي', grade: 'الصف السادس ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '107****501', tag: 'بيانات تجريبية', guardianIds: ['usr-010'], primaryGuardianPhone: '0599999910', assignedGateId: 'gate-ahsa-3', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-025', name: 'ديمة وليد الحربي', grade: 'الصف الرابع ابتدائي', section: 'ب', schoolId: schoolAhsa.id, nationalIdMasked: '109****502', tag: 'بيانات تجريبية', guardianIds: ['usr-010'], primaryGuardianPhone: '0599999910', assignedGateId: 'gate-ahsa-3', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-026', name: 'عبدالعزيز ماجد الدوسري', grade: 'الصف الأول ابتدائي', section: 'أ', schoolId: schoolAhsa.id, nationalIdMasked: '111****503', tag: 'بيانات تجريبية', guardianIds: ['usr-010'], primaryGuardianPhone: '0599999910', assignedGateId: 'gate-ahsa-3', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
    { id: 'stu-027', name: 'ريما ماجد الدوسري', grade: 'الصف الثاني ابتدائي', section: 'ج', schoolId: schoolAhsa.id, nationalIdMasked: '110****504', tag: 'بيانات تجريبية', guardianIds: ['usr-010'], primaryGuardianPhone: '0599999910', assignedGateId: 'gate-ahsa-3', status: 'active', academicTerm: 'الفصل الدراسي الأول 1447-1448' },
  ];

  // 5. Guardian-Student Links
  const links: GuardianStudentLink[] = [];
  students.forEach(st => {
    st.guardianIds.forEach(gid => {
      links.push({
        id: `link-${gid}-${st.id}`,
        guardianId: gid,
        studentId: st.id,
        relationship: gid.startsWith('usr-009') || gid.startsWith('usr-010') ? 'سائق ومستلم مفوض' : 'ولي أمر أساسي',
        status: 'approved',
        requestedAt: new Date(now.getTime() - 86400 * 1000 * 10).toISOString(),
        approvedAt: new Date(now.getTime() - 86400 * 1000 * 9).toISOString(),
      });
    });
  });

  // 6. Real Delegations Module (التفويض الحقيقي)
  const delegations: Delegation[] = [
    {
      id: 'del-001',
      schoolId: schoolAhsa.id,
      guardianId: 'usr-001',
      guardianName: 'فهد بن محمد الشمري',
      delegateName: 'أبو محمد — كومار رانجيت',
      delegatePhone: '0599999909',
      delegateNationalIdMasked: '241****809',
      relationship: 'سائق عائلي خاص',
      studentIds: ['stu-001'],
      type: 'recurring',
      status: 'active',
      validFrom: new Date(now.getTime() - 86400 * 1000 * 5).toISOString(),
      validUntil: new Date(now.getTime() + 86400 * 1000 * 90).toISOString(),
      allowedDays: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'],
      vehicle: {
        type: 'جمس يوكن',
        color: 'أسود ملوكي',
        plateLast4: '4821',
        laneNumber: 'المسار 2',
      },
      notes: 'تفويض استلام يومي مستمر معتمد للمسار رقم 2',
      createdAt: new Date(now.getTime() - 86400 * 1000 * 5).toISOString(),
      approvedAt: new Date(now.getTime() - 86400 * 1000 * 4).toISOString(),
      approvedBy: 'usr-000',
    },
    {
      id: 'del-002',
      schoolId: schoolAhsa.id,
      guardianId: 'usr-004',
      guardianName: 'عبدالله بن سعد المطيري',
      delegateName: 'سعد بن عبدالله المطيري (العم)',
      delegatePhone: '0555123456',
      delegateNationalIdMasked: '105****332',
      relationship: 'عم الطلاب',
      studentIds: ['stu-005', 'stu-006'],
      type: 'single_use',
      status: 'active',
      validFrom: new Date(now.getTime() - 3600 * 1000).toISOString(),
      validUntil: new Date(now.getTime() + 86400 * 1000).toISOString(),
      allowedDays: ['اليوم'],
      vehicle: {
        type: 'تويوتا كامري',
        color: 'أبيض لؤلؤي',
        plateLast4: '9012',
        laneNumber: 'المسار 1',
      },
      notes: 'تفويض استلام لمرة واحدة بسبب ظرف سفر ولي الأمر',
      createdAt: new Date(now.getTime() - 3600 * 1000).toISOString(),
      approvedAt: new Date(now.getTime() - 1800 * 1000).toISOString(),
      approvedBy: 'usr-000',
    }
  ];

  // 7. Seed Sample Pickup Requests demonstrating the Dismissal Lifecycle
  const pickupRequests: PickupRequest[] = [
    {
      id: 'req-001',
      code: '#1042',
      schoolId: schoolAhsa.id,
      requesterId: 'usr-004',
      requesterName: 'عبدالله بن سعد المطيري',
      requesterPhone: '0599999904',
      requesterRole: 'guardian',
      studentIds: ['stu-005', 'stu-006', 'stu-007'],
      gateId: 'gate-ahsa-1',
      gateName: 'بوابة 1 — بنين الرئيسية',
      status: 'heading_to_gate',
      studentStatuses: {
        'stu-005': { status: 'heading_to_gate' },
        'stu-006': { status: 'heading_to_gate' },
        'stu-007': { status: 'preparing' },
      },
      distanceMeters: 45,
      isSimulatedLocation: true,
      vehicle: {
        type: 'شفروليه تاهو',
        color: 'فضي',
        plateLast4: '3811',
        laneNumber: 'المسار 1',
      },
      exceptionalOtp: {
        required: false,
        attempts: 0,
        verified: false,
      },
      createdAt: new Date(now.getTime() - 12 * 60 * 1000).toISOString(),
      acceptedAt: new Date(now.getTime() - 10 * 60 * 1000).toISOString(),
      preparedAt: new Date(now.getTime() - 6 * 60 * 1000).toISOString(),
      dispatchedAt: new Date(now.getTime() - 3 * 60 * 1000).toISOString(),
      approverName: 'أ. ماجد العتيبي',
      supervisorName: 'أ. بدر الحربي',
    },
    {
      id: 'req-002',
      code: '#1043',
      schoolId: schoolAhsa.id,
      requesterId: 'usr-001',
      requesterName: 'فهد بن محمد الشمري',
      requesterPhone: '0599999901',
      requesterRole: 'guardian',
      studentIds: ['stu-001'],
      gateId: 'gate-ahsa-1',
      gateName: 'بوابة 1 — بنين الرئيسية',
      status: 'ready_at_gate',
      studentStatuses: {
        'stu-001': { status: 'ready' },
      },
      distanceMeters: 20,
      isSimulatedLocation: true,
      vehicle: {
        type: 'نيسان باترول',
        color: 'أبيض',
        plateLast4: '7722',
        laneNumber: 'المسار 2',
      },
      exceptionalOtp: {
        required: true,
        expiresAt: new Date(now.getTime() + 4 * 60 * 1000).toISOString(),
        attempts: 0,
        verified: false,
        plainCodeForRequesterOnly: '824195',
        reason: 'تحقق إضافي استثنائي مجدول لحالة أمنية تجريبية',
      },
      createdAt: new Date(now.getTime() - 8 * 60 * 1000).toISOString(),
      acceptedAt: new Date(now.getTime() - 7 * 60 * 1000).toISOString(),
      preparedAt: new Date(now.getTime() - 4 * 60 * 1000).toISOString(),
      dispatchedAt: new Date(now.getTime() - 2 * 60 * 1000).toISOString(),
      readyAt: new Date(now.getTime() - 1 * 60 * 1000).toISOString(),
      approverName: 'أ. ماجد العتيبي',
      supervisorName: 'أ. بدر الحربي',
    }
  ];

  // 8. Notifications
  const notifications: AppNotification[] = [
    {
      id: 'notif-1',
      userId: 'usr-001',
      schoolId: schoolAhsa.id,
      title: 'الطالب جاهز عند البوابة',
      body: 'ريان فهد الشمري جاهز الآن عند بوابة 1 — بنين الرئيسية، يرجى الاستلام.',
      type: 'order_status',
      isRead: false,
      createdAt: new Date(now.getTime() - 60 * 1000).toISOString(),
    },
    {
      id: 'notif-2',
      userId: 'usr-000',
      schoolId: schoolAhsa.id,
      title: 'تنبيه اشتراك تجريبي',
      body: 'الاشتراك التجريبي المجاني للمدرسة سارٍ حتى نهاية الفصل الدراسي الأول 1447-1448.',
      type: 'subscription',
      isRead: true,
      createdAt: new Date(now.getTime() - 86400 * 1000).toISOString(),
    }
  ];

  // 9. Audit Logs (سجل التدقيق الأمني غير القابل للتعديل)
  const auditLogs: AuditLog[] = [
    {
      id: 'log-001',
      schoolId: schoolAhsa.id,
      timestamp: new Date(now.getTime() - 86400 * 1000 * 3).toISOString(),
      actorId: 'usr-fares-owner',
      actorName: 'وكالة فارس الرقمية',
      actorRole: 'platform_owner',
      action: 'PLATFORM_BOOTSTRAP',
      entity: 'Platform',
      details: 'تم تدشين منصة فرسان SaaS مع تخصيص المدارس وتطبيق العزل الكامل للبيانات (Tenant Isolation)',
    },
    {
      id: 'log-002',
      schoolId: schoolAhsa.id,
      timestamp: new Date(now.getTime() - 86400 * 1000 * 2).toISOString(),
      actorId: 'usr-000',
      actorName: 'أ. سلطان القحطاني',
      actorRole: 'school_admin',
      action: 'GATES_CONFIGURED',
      entity: 'SchoolGates',
      details: 'تم اعتماد 3 بوابات رئيسية وتعيين المشرفين والحراس للبوابات',
    },
    {
      id: 'log-003',
      schoolId: schoolAhsa.id,
      timestamp: new Date(now.getTime() - 10 * 60 * 1000).toISOString(),
      actorId: 'usr-approver',
      actorName: 'أ. ماجد العتيبي',
      actorRole: 'request_approver',
      action: 'PICKUP_REQUEST_ACCEPTED',
      entity: 'PickupRequest #1042',
      details: 'تم قبول طلب النداء لـ 3 طلاب وتوجيههم إلى طابور التجهيز والنداء الصوتي',
    }
  ];

  // 10. Student Import Batches History
  const importBatches: StudentImportBatch[] = [
    {
      id: 'batch-001',
      schoolId: schoolAhsa.id,
      academicTerm: 'الفصل الدراسي الأول 1447-1448',
      fileName: 'طلاب_المرحلة_الابتدائية_الأحساء_1447.xlsx',
      totalRows: 24,
      importedCount: 24,
      skippedCount: 0,
      errors: [],
      importedAt: new Date(now.getTime() - 86400 * 1000 * 4).toISOString(),
      canRollback: true,
    }
  ];

  const demoSession: DemoSession = {
    sessionId: 'session-' + Date.now(),
    meetingName: 'منظومة فرسان — الاستلام المدرسي الآمن (مدرسة فرسان النموذجية بالأحساء)',
    simulationActive: true,
    lastResetAt: new Date().toISOString(),
    resetCount: 0,
  };

  return {
    schools,
    school: schoolAhsa,
    users: allUsers,
    students,
    gates: gatesSchoolAhsa,
    links,
    delegations,
    registrationRequests: [] as RegistrationRequest[],
    pickupRequests,
    auditLogs,
    notifications,
    importBatches,
    demoSession,
    systemMode: 'DEMO' as 'DEMO' | 'PRODUCTION',
  };
}
