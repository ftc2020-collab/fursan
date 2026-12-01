import { ServerStateResponse, User } from '../types';

export const API_BASE = '/api';
const AUTH_TOKEN_STORAGE_KEY = 'fursan_auth_token';
let memoryAuthToken: string | null = null;

function getAuthToken(): string | null {
  if (memoryAuthToken) return memoryAuthToken;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
      if (stored && stored.trim()) {
        memoryAuthToken = stored.trim();
        return memoryAuthToken;
      }
    }
  } catch {
    // localStorage unavailable; rely on memoryAuthToken
  }
  return null;
}

function setAuthToken(token: string | null): void {
  const clean = token && token.trim() ? token.trim() : null;
  memoryAuthToken = clean;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (clean) {
        window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, clean);
      } else {
        window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      }
    }
  } catch {
    // localStorage unavailable; keep in-memory state only
  }
}

async function requestJson<T = any>(
  path: string,
  options: RequestInit = {},
  fallbackError: string = 'تعذر إتمام الطلب، يرجى المحاولة مجدداً'
): Promise<T> {
  const token = getAuthToken();
  const extraHeaders = (options.headers || {}) as Record<string, string>;
  const hasAuthHeader = Object.keys(extraHeaders).some(k => k.toLowerCase() === 'authorization');

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token && !hasAuthHeader ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
    });
  } catch {
    throw new Error('تعذر الاتصال بالخادم، يرجى التحقق من الشبكة والمحاولة مجدداً');
  }

  let data: any = null;
  try {
    const text = await res.text();
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }

  const isAuthMe = path === '/auth/me' || path.startsWith('/auth/me?');
  const isStatePath = path === '/state' || path.startsWith('/state?');
  if (
    (isAuthMe && (res.status === 401 || data?.authenticated === false)) ||
    (isStatePath && (res.status === 401 || (res.ok && data && 'currentUser' in data && !data.currentUser))) ||
    (res.status === 401 && token && !path.startsWith('/auth/login'))
  ) {
    setAuthToken(null);
  }

  if (!res.ok) {
    throw new Error(data?.error || fallbackError);
  }
  return data as T;
}

export async function fetchState(userId?: string): Promise<ServerStateResponse> {
  const path = userId ? `/state?userId=${encodeURIComponent(userId)}` : '/state';
  return requestJson<ServerStateResponse>(path, { method: 'GET' }, 'فشل جلب بيانات النظام');
}

export async function fetchKioskFeed(kioskCode: string): Promise<{
  schoolName: string;
  city: string;
  queue: any[];
  currentTime: string;
}> {
  return requestJson(`/kiosk/feed?kioskCode=${encodeURIComponent(kioskCode)}`, { method: 'GET' }, 'تعذر جلب شاشة البهو');
}

export async function loginWithPhone(phone: string, password: string): Promise<User> {
  const data = await requestJson<{ user: User; token?: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone, password }),
  }, 'فشل تسجيل الدخول');
  if (typeof data?.token === 'string' && data.token.trim()) {
    setAuthToken(data.token);
  }
  return data.user;
}

export async function logoutSession(): Promise<void> {
  try {
    await requestJson('/auth/logout', { method: 'POST' }, 'فشل تسجيل الخروج');
  } finally {
    setAuthToken(null);
  }
}

export async function quickSwitchUser(userId: string): Promise<User> {
  const data = await requestJson<{ user: User; token?: string }>('/auth/switch-demo', {
    method: 'POST',
    body: JSON.stringify({ userId }),
  }, 'فشل تبديل الحساب التجريبي');
  if (typeof data?.token === 'string' && data.token.trim()) {
    setAuthToken(data.token);
  }
  return data.user;
}

export async function submitRegistration(userId: string, studentIds?: string[]) {
  return requestJson('/registration/submit', {
    method: 'POST',
    body: JSON.stringify({ userId, studentIds }),
  }, 'فشل إرسال طلب الاعتماد');
}

export async function reviewRegistration(
  requestId: string,
  action: 'approve' | 'reject',
  managerId?: string,
  rejectionReason?: string
) {
  return requestJson('/registration/review', {
    method: 'POST',
    body: JSON.stringify({ requestId, action, managerId, rejectionReason }),
  }, 'فشل معالجة طلب الاعتماد');
}

export async function confirmGuardianStudent(
  studentId: string,
  decision: 'confirm' | 'not_mine'
): Promise<{ success: boolean; decision: 'confirm' | 'not_mine'; studentId: string }> {
  return requestJson('/guardian/students/confirm', {
    method: 'POST',
    body: JSON.stringify({ studentId, decision }),
  }, 'تعذر تسجيل قرارك للطالب، يرجى المحاولة مجدداً');
}

export async function createPickupRequest(
  userId: string,
  studentIds: string[],
  clientLat?: number,
  clientLon?: number,
  options?: { vehicle?: any; gateId?: string; triggerExceptionalOtp?: boolean }
) {
  return requestJson('/pickup/request', {
    method: 'POST',
    body: JSON.stringify({
      userId,
      studentIds,
      userLatitude: clientLat,
      userLongitude: clientLon,
      ...(options || {}),
    }),
  }, 'فشل إرسال طلب النداء');
}

export async function updatePickupStage(
  requestId: string,
  stage: string,
  supervisorId?: string,
  rejectionReason?: string
) {
  return requestJson('/pickup/update-stage', {
    method: 'POST',
    body: JSON.stringify({ requestId, stage, supervisorId, rejectionReason }),
  }, 'فشل تحديث مرحلة الطلب');
}

export async function verifyOtp(requestId: string, otpEntered: string, supervisorId?: string) {
  return requestJson('/pickup/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ requestId, otpCode: otpEntered, supervisorId }),
  }, 'فشل التحقق من رمز OTP');
}

export async function toggleMeetingMode(managerId?: string) {
  return requestJson('/school/simulation-mode', {
    method: 'POST',
    body: JSON.stringify({ managerId }),
  }, 'فشل تغيير وضع اللقاء');
}

export async function updateGeofence(managerIdOrRadius: string | number, radiusMeters?: number) {
  const resolvedRadius = typeof managerIdOrRadius === 'number' ? managerIdOrRadius : radiusMeters;
  return requestJson('/school/update-geofence', {
    method: 'POST',
    body: JSON.stringify({ radiusMeters: resolvedRadius }),
  }, 'فشل تحديث النطاق الجغرافي');
}

export async function updateAccountStatus(
  managerId: string,
  targetUserId: string,
  action: 'toggle_suspend' | 'reset_password' | 'extend_expiry' | 'unlock',
  newPassword?: string,
  extendDays?: number
) {
  return requestJson('/admin/accounts/update', {
    method: 'POST',
    body: JSON.stringify({ managerId, targetUserId, action, newPassword, extendDays }),
  }, 'فشل تحديث بيانات الحساب');
}

export async function resetDemoMeeting(managerId?: string) {
  return requestJson('/meeting/reset', {
    method: 'POST',
    body: JSON.stringify({ managerId }),
  }, 'فشل إعادة ضبط التجربة');
}

export function subscribeToEvents(onMessage: (data: any) => void, onError?: (err: any) => void) {
  let closed = false;
  let attempt = 0;
  let abortController: AbortController | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  const scheduleReconnect = (err: any) => {
    if (closed) return;
    if (onError) onError(err);
    const delayMs = Math.min(30000, 1000 * Math.pow(2, attempt));
    attempt += 1;
    reconnectTimer = setTimeout(() => {
      connect();
    }, delayMs);
  };

  const connect = async () => {
    if (closed) return;
    abortController = new AbortController();
    const token = getAuthToken();

    try {
      const res = await fetch(`${API_BASE}/events`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: {
          Accept: 'text/event-stream',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: abortController.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error(`SSE HTTP ${res.status}`);
      }

      attempt = 0;
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (!closed) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n').replace(/\r/g, '\n');

        let boundaryIdx = buffer.indexOf('\n\n');
        while (boundaryIdx !== -1) {
          const rawEvent = buffer.slice(0, boundaryIdx);
          buffer = buffer.slice(boundaryIdx + 2);
          boundaryIdx = buffer.indexOf('\n\n');

          const dataLines = rawEvent
            .split('\n')
            .filter(line => line.startsWith('data:'))
            .map(line => line.slice(5).trimStart());

          if (dataLines.length === 0) continue;
          const payload = dataLines.join('\n').trim();
          if (!payload) continue;

          try {
            const parsed = JSON.parse(payload);
            onMessage(parsed);
          } catch (e) {
            console.error('SSE JSON error', e);
          }
        }
      }

      if (!closed) {
        scheduleReconnect(new Error('SSE stream ended'));
      }
    } catch (err: any) {
      if (closed || err?.name === 'AbortError') return;
      scheduleReconnect(err);
    }
  };

  connect();

  return {
    close() {
      closed = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (abortController) {
        abortController.abort();
        abortController = null;
      }
    },
  };
}

// Full Dismissal Lifecycle APIs
export async function reviewPickup(
  requestId: string,
  action: 'accept' | 'reject',
  requireExceptionalOtp: boolean = false,
  reason?: string,
  gateId?: string
) {
  return requestJson('/pickup/review', {
    method: 'POST',
    body: JSON.stringify({ requestId, action, requireExceptionalOtp, reason, gateId }),
  }, 'فشل مراجعة الطلب');
}

export async function preparePickup(
  requestId: string,
  studentStatuses?: Record<string, any>,
  step: 'preparing_student' | 'heading_to_gate' = 'heading_to_gate'
) {
  return requestJson('/pickup/prepare', {
    method: 'POST',
    body: JSON.stringify({ requestId, studentStatuses, step }),
  }, 'فشل تحديث تجهيز الطلاب');
}

export async function deliverPickup(
  requestId: string,
  step: 'ready_at_gate' | 'delivered' = 'delivered',
  studentStatuses?: Record<string, any>
) {
  return requestJson('/pickup/deliver', {
    method: 'POST',
    body: JSON.stringify({ requestId, step, studentStatuses }),
  }, 'فشل تأكيد التسليم');
}

// Student Import & Archival
export async function importStudents(rows: any[], fileName: string, academicTerm: string) {
  return requestJson('/students/import', {
    method: 'POST',
    body: JSON.stringify({ rows, fileName, academicTerm }),
  }, 'فشل استيراد الطلاب');
}

export async function rollbackImport(batchId: string) {
  return requestJson('/students/rollback', {
    method: 'POST',
    body: JSON.stringify({ batchId }),
  }, 'فشل التراجع عن الاستيراد');
}

export async function archiveTerm(currentTerm: string, newTerm: string) {
  return requestJson('/students/archive-term', {
    method: 'POST',
    body: JSON.stringify({ currentTerm, newTerm }),
  }, 'فشل أرشفة الفصل الدراسي');
}

// Delegations
export interface DelegationAssistResult {
  delegateName: string | null;
  relation: string | null;
  phone: string | null;
  studentIds: string[];
  fromDate: string | null;
  untilDate: string | null;
  missing: string[];
}

export async function assistDelegation(text: string): Promise<DelegationAssistResult> {
  const unavailableError = 'المساعد غير متاح الآن، أكمل النموذج يدوياً';
  const data = await requestJson<any>('/delegations/assist', {
    method: 'POST',
    body: JSON.stringify({ text }),
  }, unavailableError);

  const isPlainObject = data !== null && typeof data === 'object' && !Array.isArray(data);
  const hasNullableString = (v: unknown) => v === null || typeof v === 'string';
  const hasStudentNames =
    data?.studentNames === undefined ||
    (Array.isArray(data.studentNames) && data.studentNames.every((x: unknown) => typeof x === 'string'));
  const hasStudentIds =
    data?.studentIds === undefined ||
    (Array.isArray(data.studentIds) && data.studentIds.every((x: unknown) => typeof x === 'string'));
  const hasAtLeastOneStudentArray = Array.isArray(data?.studentIds) || Array.isArray(data?.studentNames);
  const hasMissing = Array.isArray(data?.missing) && data.missing.every((x: unknown) => typeof x === 'string');

  if (
    !isPlainObject ||
    !hasStudentNames ||
    !hasStudentIds ||
    !hasAtLeastOneStudentArray ||
    !hasMissing ||
    !hasNullableString(data.delegateName) ||
    !hasNullableString(data.relation) ||
    !hasNullableString(data.phone) ||
    !hasNullableString(data.fromDate) ||
    !hasNullableString(data.untilDate)
  ) {
    throw new Error(unavailableError);
  }

  return {
    delegateName: data.delegateName,
    relation: data.relation,
    phone: data.phone,
    studentIds: Array.isArray(data.studentIds) ? data.studentIds : [],
    fromDate: data.fromDate,
    untilDate: data.untilDate,
    missing: data.missing,
  };
}

export async function createDelegation(data: any) {
  return requestJson('/delegations', {
    method: 'POST',
    body: JSON.stringify(data),
  }, 'فشل إنشاء التفويض');
}

export async function reviewDelegation(delegationId: string, action: 'approve' | 'reject', reason?: string) {
  return requestJson('/delegations/review', {
    method: 'POST',
    body: JSON.stringify({ delegationId, action, reason }),
  }, 'فشل مراجعة التفويض');
}

export async function revokeDelegation(delegationId: string) {
  return requestJson('/delegations/revoke', {
    method: 'POST',
    body: JSON.stringify({ delegationId }),
  }, 'فشل إلغاء التفويض');
}

// Platform Owner
export async function setPlatformSystemMode(systemMode: 'DEMO' | 'PRODUCTION') {
  return requestJson('/system/mode', {
    method: 'POST',
    body: JSON.stringify({ mode: systemMode }),
  }, 'فشل تعديل وضع المنصة');
}

export async function savePlatformSchool(schoolData: any) {
  return requestJson('/platform/schools', {
    method: 'POST',
    body: JSON.stringify(schoolData),
  }, 'فشل حفظ بيانات المدرسة');
}

export async function extendPlatformSubscription(schoolId: string, daysToAdd: number, tier?: any) {
  return requestJson('/platform/subscriptions/extend', {
    method: 'POST',
    body: JSON.stringify({ schoolId, daysToAdd, tier }),
  }, 'فشل تمديد الاشتراك');
}

export async function switchActiveSchool(schoolId: string) {
  return requestJson('/auth/switch-school', {
    method: 'POST',
    body: JSON.stringify({ schoolId }),
  }, 'فشل تغيير المدرسة الحالية');
}

export const api = {
  getState: fetchState,
  getKioskFeed: fetchKioskFeed,
  login: async (phone: string, pwd: string) => {
    const user = await loginWithPhone(phone, pwd);
    return { user };
  },
  logout: logoutSession,
  quickSwitch: async (userId: string) => {
    const user = await quickSwitchUser(userId);
    return { user };
  },
  submitRegistration,
  reviewRegistration: (requestId: string, action: 'approve' | 'reject', reason?: string) =>
    reviewRegistration(requestId, action, undefined, reason),
  confirmGuardianStudent,
  createPickup: createPickupRequest,
  reviewPickup,
  preparePickup,
  deliverPickup,
  updatePickupStage: (requestId: string, stage: string, actor?: string, reason?: string) =>
    updatePickupStage(requestId, stage, actor, reason),
  verifyOtp: (requestId: string, otp: string, actor?: string) =>
    verifyOtp(requestId, otp, actor),
  toggleMeetingMode: () => toggleMeetingMode(),
  updateGeofence: (radius: number) => updateGeofence(radius),
  updateAccount: (targetUserId: string, action: any, newPwd?: string, days?: number) =>
    updateAccountStatus('', targetUserId, action, newPwd, days),
  resetDemo: () => resetDemoMeeting(),
  importStudents,
  rollbackImport,
  archiveTerm,
  assistDelegation,
  createDelegation,
  reviewDelegation,
  revokeDelegation,
  setPlatformSystemMode,
  savePlatformSchool,
  extendPlatformSubscription,
  switchActiveSchool,
  connectEvents: subscribeToEvents,
};
