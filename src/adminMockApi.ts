import type {
  AdminAccountingData,
  AdminDashboardData,
  AdminDepartment,
  AdminLecturerDetail,
  AdminLecturerSummary,
  AdminMaterialAccountingDetail,
  AdminMaterialItem,
  AdminNotification,
  AdminStudentDetail,
  AdminStudentSummary,
  AdminUser,
  AdminWithdrawalRecord,
  AuditLogRecord,
} from './adminTypes';
import type { PieSlicePoint } from './lecturerTypes';
import type { Department, MaterialAssignment, MaterialType, StudentLevel, TransactionStatus, WithdrawalStatus } from './types';

const ADMIN_STORAGE_KEY = 'mapoly_admin_store_v1';
const STUDENT_STORAGE_KEY = 'mapoly_dummy_store_v2';
const LECT_STORAGE_KEY = 'mapoly_lecturer_store_v1';
const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15-minute idle session timeout
const PIE_COLORS = ['#0F5132', '#F2A900', '#2E7D9A', '#8A4F7D', '#C4622D', '#5B6660'];

interface MockAdmin extends AdminUser {
  password: string;
}

interface MockAdminOtp {
  admin_id: number;
  purpose: 'login' | 'reset';
  code: string;
  expires_at: string;
  used_at: string | null;
  attempts: number;
  created_at: string;
}

interface AdminStoreState {
  admins: MockAdmin[];
  activeAdminId: number | null;
  lastActivityAt: number | null;
  otps: MockAdminOtp[];
  platform_charge_percent: number;
  platform_fee_naira?: number;
  notifications: AdminNotification[];
  audit_logs: AuditLogRecord[];
  material_files: Record<number, { file_name: string; updated_at: string }>;
  nextNotificationId: number;
  nextLogId: number;
}

// Shared shapes read from student/lecturer localStorage stores
interface RawStudent {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  email_verified_at: string | null;
  matric_no: string;
  department_id: number;
  department_name: string;
  department_code: string;
  level: StudentLevel;
  active?: boolean;
  created_at: string;
  password: string;
  failed_login_attempts: number;
  locked_until: string | null;
}

interface RawStudentMaterial {
  id: number;
  title: string;
  course_code: string;
  type: MaterialType;
  department_id: number;
  department_name: string;
  level: StudentLevel;
  assignments?: MaterialAssignment[];
  lecturer_name: string;
  price: number;
  page_count: number;
  description?: string;
  active?: boolean;
  created_at?: string;
  updated_at?: string;
}

interface RawStudentStore {
  departments: Department[];
  students: RawStudent[];
  email_tokens: Array<{
    id: number;
    student_id: number;
    purpose: 'verify' | 'reset';
    token: string;
    expires_at: string;
    used_at: string | null;
    attempts: number;
    created_at: string;
  }>;
  materials: RawStudentMaterial[];
  transactions: Array<{
    id: number;
    student_id: number;
    material_id: number;
    amount: number;
    material_amount?: number;
    platform_fee?: number;
    transaction_fee?: number;
    reference: string;
    receipt_no: string | null;
    status: TransactionStatus;
    gateway_channel: string;
    created_at: string;
    paid_at: string | null;
  }>;
  purchases: Array<{
    id: number;
    student_id: number;
    material_id: number;
    transaction_id: number;
    downloads_used: number;
    max_downloads: number;
    created_at: string;
  }>;
  activeStudentId: number | null;
  nextStudentId: number;
  nextEmailTokenId: number;
  nextTxId: number;
  nextPurchaseId: number;
}

interface RawLecturer {
  id: number;
  full_name: string;
  email: string;
  email_verified_at: string | null;
  pending_email?: string | null;
  phone: string;
  department_id: number;
  department_name: string;
  active: boolean;
  must_change_password?: boolean;
  created_at: string;
  password: string;
  failed_login_attempts: number;
  locked_until: string | null;
}

interface RawLecturerMaterial {
  id: number;
  lecturer_id: number;
  title: string;
  course_code: string;
  type: MaterialType;
  department_name: string;
  level: StudentLevel;
  assignments?: MaterialAssignment[];
  price: number;
  active: boolean;
}

interface RawLecturerStore {
  lecturers: RawLecturer[];
  materials: RawLecturerMaterial[];
  bank_accounts: Array<{
    id: number;
    lecturer_id: number;
    bank_code: string;
    bank_name: string;
    account_number: string;
    account_name: string;
    active: boolean;
    updated_at: string;
  }>;
  earnings: Array<{
    id: number;
    lecturer_id: number;
    material_id: number;
    transaction_id: string;
    reference: string;
    student_name: string;
    student_matric: string;
    gross: number;
    charge: number;
    net: number;
    created_at: string;
  }>;
  withdrawals: Array<{
    id: number;
    lecturer_id: number;
    bank_account_id: number;
    bank_name: string;
    account_number_last4: string;
    amount: number;
    reference: string;
    status: WithdrawalStatus;
    requested_at: string;
    paid_at: string | null;
    note: string | null;
    processed_by?: string | null;
    processed_at?: string | null;
    payment_reference?: string | null;
  }>;
  email_tokens: unknown[];
  audit_logs: unknown[];
  activeLecturerId: number | null;
  nextEarningId: number;
  nextWithdrawalId: number;
  nextBankId: number;
  nextTokenId: number;
  nextLogId: number;
}

function createSeedAdminState(): AdminStoreState {
  const now = new Date();
  return {
    admins: [
      {
        id: 1,
        full_name: 'Engr. Adebisi Oladipupo',
        email: 'admin@mapoly.edu.ng',
        password: 'Password123',
        created_at: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 180).toISOString(),
      },
    ],
    activeAdminId: null,
    lastActivityAt: null,
    otps: [],
    platform_charge_percent: 0,
    platform_fee_naira: 500,
    notifications: [],
    audit_logs: [
      {
        id: 1,
        admin_id: 1,
        admin_name: 'Engr. Adebisi Oladipupo',
        action: 'system_initialized',
        record: 'settings',
        old_value: '—',
        new_value: 'platform_charge_percent=0%',
        time: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 30).toISOString(),
        ip_address: '127.0.0.1',
      },
    ],
    material_files: {},
    nextNotificationId: 1,
    nextLogId: 2,
  };
}

function loadAdminState(): AdminStoreState {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) {
      const fresh = createSeedAdminState();
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as AdminStoreState;
  } catch {
    return createSeedAdminState();
  }
}

function saveAdminState(state: AdminStoreState): void {
  try {
    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function loadStudentStore(): RawStudentStore {
  const raw = localStorage.getItem(STUDENT_STORAGE_KEY);
  if (raw) return JSON.parse(raw) as RawStudentStore;
  return {
    departments: [
      { id: 3, name: 'Accountancy', code: 'ACC', active: true },
      { id: 5, name: 'Business Administration', code: 'BAM', active: true },
      { id: 1, name: 'Computer Science', code: 'COM', active: true },
      { id: 4, name: 'Electrical/Electronic Engineering', code: 'EEE', active: true },
      { id: 2, name: 'Mass Communication', code: 'MAC', active: true },
    ],
    students: [],
    email_tokens: [],
    materials: [],
    transactions: [],
    purchases: [],
    activeStudentId: null,
    nextStudentId: 1,
    nextEmailTokenId: 1,
    nextTxId: 1,
    nextPurchaseId: 1,
  };
}

function saveStudentStore(store: RawStudentStore): void {
  try {
    localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
}

function loadLecturerStore(): RawLecturerStore {
  const raw = localStorage.getItem(LECT_STORAGE_KEY);
  if (raw) return JSON.parse(raw) as RawLecturerStore;
  return {
    lecturers: [],
    materials: [],
    bank_accounts: [],
    earnings: [],
    withdrawals: [],
    email_tokens: [],
    audit_logs: [],
    activeLecturerId: null,
    nextEarningId: 1,
    nextWithdrawalId: 1,
    nextBankId: 1,
    nextTokenId: 1,
    nextLogId: 1,
  };
}

function saveLecturerStore(store: RawLecturerStore): void {
  try {
    localStorage.setItem(LECT_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
}

export function getPlatformChargePercent(): number {
  const state = loadAdminState();
  return Number.isFinite(state.platform_charge_percent) ? state.platform_charge_percent : 0;
}

export function notifyAdminOfWithdrawal(withdrawalId: number, lecturerName: string, amount: number): void {
  const state = loadAdminState();
  if (state.notifications.some((n) => n.withdrawal_id === withdrawalId)) return;
  const now = new Date().toISOString();
  for (const admin of state.admins) {
    state.notifications.push({
      id: state.nextNotificationId++,
      admin_id: admin.id,
      withdrawal_id: withdrawalId,
      title: 'New withdrawal request',
      message: `${lecturerName} requested ₦${amount.toLocaleString('en-NG')}.`,
      read_at: null,
      created_at: now,
    });
  }
  saveAdminState(state);
}

function makeError(message: string, status: number, fieldErrors?: Record<string, string>) {
  return { message, status, fieldErrors };
}

function delay(ms = 110): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function toPublicAdmin(a: MockAdmin): AdminUser {
  const { password: _p, ...rest } = a;
  return rest;
}

function addAuditLog(
  state: AdminStoreState,
  admin: MockAdmin,
  action: string,
  record: string,
  oldValue: string,
  newValue: string
): void {
  state.audit_logs.unshift({
    id: state.nextLogId++,
    admin_id: admin.id,
    admin_name: admin.full_name,
    action,
    record,
    old_value: oldValue,
    new_value: newValue,
    time: new Date().toISOString(),
    ip_address: 'client-dummy',
  });
  if (state.audit_logs.length > 200) state.audit_logs.length = 200;
}

function requireAdmin(state: AdminStoreState): MockAdmin {
  const admin = state.admins.find((a) => a.id === state.activeAdminId);
  if (!admin) throw makeError('Please log in to the admin portal to continue.', 401);

  if (state.lastActivityAt && Date.now() - state.lastActivityAt > IDLE_TIMEOUT_MS) {
    state.activeAdminId = null;
    state.lastActivityAt = null;
    saveAdminState(state);
    throw makeError('Your session expired after 15 minutes of inactivity. Please log in again.', 401);
  }
  state.lastActivityAt = Date.now();
  saveAdminState(state);
  return admin;
}

function syncNotificationsFromWithdrawals(state: AdminStoreState, lectStore: RawLecturerStore): void {
  let changed = false;
  for (const w of lectStore.withdrawals) {
    if (w.status !== 'pending') continue;
    if (state.notifications.some((n) => n.withdrawal_id === w.id)) continue;
    const lect = lectStore.lecturers.find((l) => l.id === w.lecturer_id);
    for (const admin of state.admins) {
      state.notifications.push({
        id: state.nextNotificationId++,
        admin_id: admin.id,
        withdrawal_id: w.id,
        title: 'Pending withdrawal request',
        message: `${lect?.full_name || 'Lecturer'} requested ₦${w.amount.toLocaleString('en-NG')}.`,
        read_at: null,
        created_at: w.requested_at,
      });
    }
    changed = true;
  }
  if (changed) saveAdminState(state);
}

function buildPieSlices(entries: Array<{ name: string; value: number }>): PieSlicePoint[] {
  const total = entries.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0) return [];
  return entries.map((item, idx) => ({
    name: item.name,
    value: item.value,
    percentage: Math.round((item.value / total) * 1000) / 10,
    color: PIE_COLORS[idx % PIE_COLORS.length],
  }));
}

function buildLast12Months(records: Array<{ date: string; value: number }>) {
  const now = new Date();
  const buckets: Array<{ key: string; month: string; label: string; value: number }> = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    buckets.push({
      key,
      month: d.toLocaleString('en-NG', { month: 'short' }),
      label: d.toLocaleString('en-NG', { month: 'short', year: 'numeric' }),
      value: 0,
    });
  }
  for (const r of records) {
    const d = new Date(r.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const b = buckets.find((x) => x.key === key);
    if (b) b.value += r.value;
  }
  return buckets.map(({ month, label, value }) => ({ month, label, value }));
}

function resolveMaterialMeta(
  matId: number,
  studentStore: RawStudentStore,
  lectStore: RawLecturerStore,
  adminState: AdminStoreState
): AdminMaterialItem | null {
  const sm = studentStore.materials.find((m) => m.id === matId);
  const lm = lectStore.materials.find((m) => m.id === matId);
  if (!sm && !lm) return null;

  const sales = lectStore.earnings.filter((e) => e.material_id === matId);
  const matchedLect =
    (lm && lectStore.lecturers.find((l) => l.id === lm.lecturer_id)) ||
    (sm && lectStore.lecturers.find((l) => l.full_name === sm.lecturer_name)) ||
    lectStore.lecturers[0];

  const matchedDept =
    (sm && studentStore.departments.find((d) => d.id === sm.department_id)) ||
    (lm && studentStore.departments.find((d) => d.name === lm.department_name)) ||
    studentStore.departments[0];

  const fileMeta = adminState.material_files[matId];
  const active = sm?.active !== undefined ? sm.active : lm?.active !== undefined ? lm.active : true;
  const fallbackDate = new Date().toISOString();

  const rawAssignments =
    (sm?.assignments && sm.assignments.length > 0 && sm.assignments) ||
    (lm?.assignments && lm.assignments.length > 0 && lm.assignments) ||
    null;

  const assignments: MaterialAssignment[] = rawAssignments
    ? rawAssignments.map((a) => {
        const d = studentStore.departments.find((dept) => dept.id === a.department_id);
        return {
          department_id: a.department_id,
          department_name: d?.name || a.department_name,
          department_code: d?.code || a.department_code,
          levels: a.levels,
        };
      })
    : [
        {
          department_id: sm?.department_id || matchedDept?.id || 0,
          department_name: sm?.department_name || lm?.department_name || matchedDept?.name || '—',
          department_code: matchedDept?.code,
          levels: [sm?.level || lm?.level || 'ND1'],
        },
      ];

  const cohortSummary = assignments
    .map((a) => `${a.department_code || a.department_name} (${a.levels.join(', ')})`)
    .join(' · ');

  return {
    id: matId,
    title: sm?.title || lm?.title || 'Untitled Material',
    course_code: sm?.course_code || lm?.course_code || '—',
    type: sm?.type || lm?.type || 'Note',
    lecturer_id: lm?.lecturer_id || matchedLect?.id || 0,
    lecturer_name: sm?.lecturer_name || matchedLect?.full_name || 'Unassigned',
    department_id: assignments[0]?.department_id || sm?.department_id || matchedDept?.id || 0,
    department_name: assignments[0]?.department_name || sm?.department_name || lm?.department_name || matchedDept?.name || '—',
    level: assignments[0]?.levels[0] || sm?.level || lm?.level || 'ND1',
    assignments,
    cohort_summary: cohortSummary,
    price: sm?.price ?? lm?.price ?? 0,
    page_count: sm?.page_count ?? 0,
    description: sm?.description || '',
    file_name: fileMeta?.file_name || `${(sm?.course_code || lm?.course_code || 'material').replace(/\s+/g, '_')}.pdf`,
    active,
    copies_sold: sales.length,
    total_sales: sales.reduce((s, e) => s + e.gross, 0),
    platform_charge: sales.reduce((s, e) => s + e.charge, 0),
    lecturer_earnings: sales.reduce((s, e) => s + e.net, 0),
    created_at: sm?.created_at || fallbackDate,
    updated_at: fileMeta?.updated_at || sm?.updated_at || fallbackDate,
  };
}

function normalizeIncomingAssignments(
  rawAssignments: unknown,
  fallbackDeptId: unknown,
  fallbackLevel: unknown,
  departments: Department[]
): MaterialAssignment[] {
  const validLevels: StudentLevel[] = ['ND1', 'ND2', 'HND1', 'HND2'];
  if (Array.isArray(rawAssignments) && rawAssignments.length > 0) {
    const out: MaterialAssignment[] = [];
    for (const item of rawAssignments) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as { department_id?: unknown; levels?: unknown };
      const dept = departments.find((d) => d.id === Number(rec.department_id));
      if (!dept) continue;
      const lvls = Array.isArray(rec.levels)
        ? validLevels.filter((lvl) =>
            rec.levels instanceof Array &&
            rec.levels.map((x) => String(x).toUpperCase()).includes(lvl)
          )
        : [];
      if (lvls.length === 0) continue;
      if (!out.some((x) => x.department_id === dept.id)) {
        out.push({
          department_id: dept.id,
          department_name: dept.name,
          department_code: dept.code,
          levels: lvls,
        });
      }
    }
    return out;
  }

  const dept = departments.find((d) => d.id === Number(fallbackDeptId));
  const lvl = String(fallbackLevel || '').toUpperCase() as StudentLevel;
  if (dept && validLevels.includes(lvl)) {
    return [
      {
        department_id: dept.id,
        department_name: dept.name,
        department_code: dept.code,
        levels: [lvl],
      },
    ];
  }
  return [];
}

function getAllMaterialIds(studentStore: RawStudentStore, lectStore: RawLecturerStore): number[] {
  const set = new Set<number>();
  studentStore.materials.forEach((m) => set.add(m.id));
  lectStore.materials.forEach((m) => set.add(m.id));
  return [...set].sort((a, b) => a - b);
}

function mapWithdrawalRecord(
  w: RawLecturerStore['withdrawals'][number],
  lectStore: RawLecturerStore,
  includeFullAccount: boolean
): AdminWithdrawalRecord {
  const lect = lectStore.lecturers.find((l) => l.id === w.lecturer_id);
  const bank = lectStore.bank_accounts.find((b) => b.id === w.bank_account_id) ||
    lectStore.bank_accounts.find((b) => b.lecturer_id === w.lecturer_id && b.active);
  return {
    id: w.id,
    lecturer_id: w.lecturer_id,
    lecturer_name: lect?.full_name || 'Lecturer',
    lecturer_email: lect?.email || '—',
    bank_name: w.bank_name,
    account_name: bank?.account_name || lect?.full_name?.toUpperCase() || '—',
    account_number_last4: w.account_number_last4,
    account_number_full: includeFullAccount ? bank?.account_number || `••••••${w.account_number_last4}` : undefined,
    amount: w.amount,
    reference: w.reference,
    payment_reference: w.payment_reference || null,
    status: w.status,
    requested_at: w.requested_at,
    paid_at: w.paid_at,
    processed_by: w.processed_by || null,
    processed_at: w.processed_at || null,
    note: w.note,
  };
}

function nextLevelFor(level: StudentLevel): StudentLevel | null {
  if (level === 'ND1') return 'ND2';
  if (level === 'ND2') return 'HND1';
  if (level === 'HND1') return 'HND2';
  return null;
}

export async function adminMockRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  await delay();
  const method = (options.method || 'GET').toUpperCase();
  const body = typeof options.body === 'string' && options.body ? JSON.parse(options.body) : {};
  const url = new URL(path, 'http://local.mock');
  const pathname = url.pathname;

  const state = loadAdminState();
  const studentStore = loadStudentStore();
  const lectStore = loadLecturerStore();
  syncNotificationsFromWithdrawals(state, lectStore);

  // ===== AUTH =====
  // Step 1: Verify email + password, send mandatory 6-digit login OTP
  if (pathname === '/admin/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const admin = state.admins.find((a) => a.email.toLowerCase() === email);
    if (!admin || admin.password !== password) {
      throw makeError('Incorrect admin email or password.', 401);
    }

    const now = new Date().toISOString();
    for (const o of state.otps) {
      if (o.admin_id === admin.id && o.purpose === 'login' && !o.used_at) o.used_at = now;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    state.otps.push({
      admin_id: admin.id,
      purpose: 'login',
      code,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      used_at: null,
      attempts: 0,
      created_at: now,
    });
    saveAdminState(state);

    return {
      otp_required: true,
      email: admin.email,
      message: 'A 6-digit one-time code has been sent to your admin email.',
      demo_email_preview: { to: admin.email, code },
    } as T;
  }

  // Step 2: Verify login OTP
  if (pathname === '/admin/auth/verify-otp' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const code = String(body.code || '').trim();
    const admin = state.admins.find((a) => a.email.toLowerCase() === email);
    if (!admin) throw makeError('Invalid verification attempt.', 401);
    const otp = [...state.otps]
      .reverse()
      .find((o) => o.admin_id === admin.id && o.purpose === 'login' && !o.used_at);
    if (!otp || new Date(otp.expires_at).getTime() <= Date.now()) {
      throw makeError('This login code has expired. Please sign in again.', 400);
    }
    if (otp.code !== code) {
      otp.attempts += 1;
      if (otp.attempts >= 5) otp.used_at = new Date().toISOString();
      saveAdminState(state);
      throw makeError('Incorrect one-time code.', 400, { code: 'The 6-digit code does not match.' });
    }
    otp.used_at = new Date().toISOString();
    state.activeAdminId = admin.id;
    state.lastActivityAt = Date.now();
    addAuditLog(state, admin, 'admin_login', `admin:${admin.id}`, '—', admin.email);
    saveAdminState(state);
    return { admin: toPublicAdmin(admin) } as T;
  }

  if (pathname === '/admin/auth/logout' && method === 'POST') {
    state.activeAdminId = null;
    state.lastActivityAt = null;
    saveAdminState(state);
    return { ok: true } as T;
  }

  if (pathname === '/admin/auth/forgot-password' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const generic = 'If that admin email exists, a 6-digit reset code has been sent.';
    if (!email) throw makeError('Enter your admin email address.', 400);
    const admin = state.admins.find((a) => a.email.toLowerCase() === email);
    if (!admin) return { ok: true, message: generic } as T;

    const now = new Date().toISOString();
    for (const o of state.otps) {
      if (o.admin_id === admin.id && o.purpose === 'reset' && !o.used_at) o.used_at = now;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    state.otps.push({
      admin_id: admin.id,
      purpose: 'reset',
      code,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      used_at: null,
      attempts: 0,
      created_at: now,
    });
    saveAdminState(state);
    return { ok: true, message: generic, demo_email_preview: { to: admin.email, code } } as T;
  }

  if (pathname === '/admin/auth/reset-password' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const code = String(body.code || '').trim();
    const newPassword = String(body.new_password || '');
    const confirmPassword = String(body.confirm_password || '');
    const fieldErrors: Record<string, string> = {};
    if (!/^\d{6}$/.test(code)) fieldErrors.code = 'Enter the 6-digit code.';
    if (newPassword.length < 8) fieldErrors.new_password = 'Password must be at least 8 characters.';
    if (confirmPassword !== newPassword) fieldErrors.confirm_password = 'Passwords do not match.';
    if (Object.keys(fieldErrors).length > 0) {
      throw makeError('Please fix the highlighted fields.', 400, fieldErrors);
    }
    const admin = state.admins.find((a) => a.email.toLowerCase() === email);
    if (!admin) throw makeError('Invalid or expired reset code.', 400);
    const otp = [...state.otps]
      .reverse()
      .find((o) => o.admin_id === admin.id && o.purpose === 'reset' && !o.used_at);
    if (!otp || new Date(otp.expires_at).getTime() <= Date.now() || otp.code !== code) {
      throw makeError('Invalid or expired reset code.', 400, { code: 'Enter a valid 6-digit code.' });
    }
    otp.used_at = new Date().toISOString();
    admin.password = newPassword;
    addAuditLog(state, admin, 'admin_password_reset', `admin:${admin.id}`, '••••••', 'updated');
    saveAdminState(state);
    return { ok: true, message: 'Password updated successfully.' } as T;
  }

  // ===== PROTECTED ROUTES =====
  const admin = requireAdmin(state);

  // Heartbeat / notifications
  if (pathname === '/admin/notifications' && method === 'GET') {
    const items = state.notifications
      .filter((n) => n.admin_id === admin.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return {
      notifications: items,
      unread_count: items.filter((n) => !n.read_at).length,
    } as T;
  }

  if (pathname === '/admin/notifications/read-all' && method === 'POST') {
    const now = new Date().toISOString();
    for (const n of state.notifications) {
      if (n.admin_id === admin.id && !n.read_at) n.read_at = now;
    }
    saveAdminState(state);
    return { ok: true } as T;
  }

  // Profile
  if (pathname === '/admin/profile' && method === 'GET') {
    const unread = state.notifications.filter((n) => n.admin_id === admin.id && !n.read_at).length;
    return { admin: toPublicAdmin(admin), unread_count: unread } as T;
  }

  if (pathname === '/admin/profile' && method === 'PUT') {
    if (body.action === 'password') {
      const current = String(body.current_password || '');
      const next = String(body.new_password || '');
      const confirm = String(body.confirm_password || '');
      const errs: Record<string, string> = {};
      if (current !== admin.password) errs.current_password = 'Current password is incorrect.';
      if (next.length < 8) errs.new_password = 'Password must be at least 8 characters.';
      if (confirm !== next) errs.confirm_password = 'Passwords do not match.';
      if (Object.keys(errs).length > 0) throw makeError('Fix highlighted fields.', 400, errs);
      admin.password = next;
      addAuditLog(state, admin, 'admin_password_changed', `admin:${admin.id}`, '••••••', 'updated');
      saveAdminState(state);
      return { admin: toPublicAdmin(admin), message: 'Password updated successfully.' } as T;
    }

    const fullName = String(body.full_name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const errs: Record<string, string> = {};
    if (fullName.length < 3) errs.full_name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'Enter a valid email address.';
    if (Object.keys(errs).length > 0) throw makeError('Fix highlighted fields.', 400, errs);
    const oldVal = `${admin.full_name} <${admin.email}>`;
    admin.full_name = fullName;
    admin.email = email;
    addAuditLog(state, admin, 'admin_profile_updated', `admin:${admin.id}`, oldVal, `${fullName} <${email}>`);
    saveAdminState(state);
    return { admin: toPublicAdmin(admin), message: 'Profile updated successfully.' } as T;
  }

  // ===== DASHBOARD =====
  if (pathname === '/admin/dashboard' && method === 'GET') {
    const allMats = getAllMaterialIds(studentStore, lectStore)
      .map((id) => resolveMaterialMeta(id, studentStore, lectStore, state))
      .filter((m): m is AdminMaterialItem => Boolean(m));

    const total_sales = lectStore.earnings.reduce((s, e) => s + e.gross, 0);
    const platform_charge = lectStore.earnings.reduce((s, e) => s + e.charge, 0);
    const platform_fees_collected = studentStore.transactions
      .filter((t) => t.status === 'successful')
      .reduce((s, t) => s + (t.platform_fee || 0), 0);
    const lecturers_earnings = lectStore.earnings.reduce((s, e) => s + e.net, 0);
    const total_paid_out = lectStore.withdrawals
      .filter((w) => w.status === 'paid')
      .reduce((s, w) => s + w.amount, 0);
    const pendingList = lectStore.withdrawals.filter((w) => w.status === 'pending');
    const pending_withdrawals_amount = pendingList.reduce((s, w) => s + w.amount, 0);
    const unpaid_balance = Math.max(0, lecturers_earnings - total_paid_out - pending_withdrawals_amount);

    const sales_last_12_months = buildLast12Months(
      lectStore.earnings.map((e) => ({ date: e.created_at, value: e.gross }))
    );

    const deptMap = new Map<string, number>();
    const typeMap = new Map<MaterialType, number>();
    const matMap = new Map<number, { sales: number; copies: number }>();

    for (const e of lectStore.earnings) {
      const m = allMats.find((item) => item.id === e.material_id);
      const dept = m?.department_name || 'Other';
      deptMap.set(dept, (deptMap.get(dept) || 0) + e.gross);
      if (m) typeMap.set(m.type, (typeMap.get(m.type) || 0) + e.gross);
      const prev = matMap.get(e.material_id) || { sales: 0, copies: 0 };
      matMap.set(e.material_id, { sales: prev.sales + e.gross, copies: prev.copies + 1 });
    }

    const sales_by_department = buildPieSlices(
      [...deptMap.entries()].sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value }))
    );
    const sales_by_type = buildPieSlices(
      (['Note', 'Textbook', 'Workbook', 'Manual'] as MaterialType[])
        .map((t) => ({ name: t, value: typeMap.get(t) || 0 }))
        .filter((x) => x.value > 0)
    );
    const top_materials = [...matMap.entries()]
      .sort((a, b) => b[1].sales - a[1].sales)
      .slice(0, 10)
      .map(([id, info]) => {
        const m = allMats.find((item) => item.id === id);
        return {
          id,
          name: m ? `${m.course_code} ${m.title}` : `Material ${id}`,
          course_code: m?.course_code || '—',
          sales: info.sales,
          copies: info.copies,
        };
      });

    const recent_sales = [...lectStore.earnings]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 6)
      .map((e) => {
        const m = allMats.find((item) => item.id === e.material_id);
        return {
          id: `e-${e.id}`,
          student_name: e.student_name,
          matric_no: e.student_matric,
          material_title: m?.title || 'Material',
          course_code: m?.course_code || '—',
          department_name: m?.department_name || '—',
          amount: e.gross,
          date: e.created_at,
        };
      });

    const data: AdminDashboardData = {
      totals: {
        total_sales,
        platform_charge,
        platform_fees_collected,
        lecturers_earnings,
        total_paid_out,
        pending_withdrawals_amount,
        pending_withdrawals_count: pendingList.length,
        unpaid_balance,
        students_count: studentStore.students.length,
        lecturers_count: lectStore.lecturers.length,
        materials_count: allMats.length,
        copies_sold: lectStore.earnings.length,
      },
      platform_charge_percent: state.platform_charge_percent,
      platform_fee_naira: state.platform_fee_naira ?? 500,
      sales_last_12_months,
      sales_by_department,
      sales_by_type,
      top_materials,
      recent_sales,
      pending_withdrawals: pendingList.map((w) => mapWithdrawalRecord(w, lectStore, false)),
    };
    return data as T;
  }

  // ===== STUDENTS =====
  if (pathname === '/admin/students' && method === 'GET') {
    const q = (url.searchParams.get('search') || '').trim().toLowerCase();
    const deptFilter = url.searchParams.get('department_id') || '';
    const levelFilter = url.searchParams.get('level') || '';
    const statusFilter = url.searchParams.get('status') || '';

    const students: AdminStudentSummary[] = studentStore.students
      .map((s) => {
        const purchases = studentStore.purchases.filter((p) => p.student_id === s.id);
        const spent = studentStore.transactions
          .filter((t) => t.student_id === s.id && t.status === 'successful')
          .reduce((sum, t) => sum + t.amount, 0);
        const { password: _p, failed_login_attempts: _a, locked_until: _l, ...pub } = s;
        return {
          ...pub,
          active: s.active !== false,
          purchases_count: purchases.length,
          total_spent: spent,
        };
      })
      .filter((s) => {
        if (deptFilter && String(s.department_id) !== deptFilter) return false;
        if (levelFilter && s.level !== levelFilter) return false;
        if (statusFilter === 'active' && !s.active) return false;
        if (statusFilter === 'inactive' && s.active) return false;
        if (q) {
          return (
            s.full_name.toLowerCase().includes(q) ||
            s.matric_no.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q) ||
            s.department_name.toLowerCase().includes(q)
          );
        }
        return true;
      });
    return { students, departments: studentStore.departments } as T;
  }

  if (pathname === '/admin/students/promote' && method === 'POST') {
    const deptId = Number(body.department_id);
    const fromLevel = String(body.from_level || '').toUpperCase() as StudentLevel;
    const targetLevel = nextLevelFor(fromLevel);
    const dept = studentStore.departments.find((d) => d.id === deptId);
    if (!dept) throw makeError('Select a valid department.', 400);
    if (!targetLevel) throw makeError('HND2 students cannot be promoted further.', 400);

    let count = 0;
    for (const s of studentStore.students) {
      if (s.department_id === deptId && s.level === fromLevel && s.active !== false) {
        s.level = targetLevel;
        count++;
      }
    }
    saveStudentStore(studentStore);
    addAuditLog(
      state,
      admin,
      'students_promoted',
      `${dept.code}:${fromLevel}`,
      `${count} students at ${fromLevel}`,
      `${count} students at ${targetLevel}`
    );
    saveAdminState(state);
    return { ok: true, count, from_level: fromLevel, to_level: targetLevel, message: `Promoted ${count} student(s) from ${fromLevel} to ${targetLevel}.` } as T;
  }

  const studMatch = pathname.match(/^\/admin\/students\/(\d+)$/);
  if (studMatch && method === 'GET') {
    const id = Number(studMatch[1]);
    const s = studentStore.students.find((x) => x.id === id);
    if (!s) throw makeError('Student not found.', 404);
    const { password: _p, failed_login_attempts: _a, locked_until: _l, ...pub } = s;
    const detail: AdminStudentDetail = {
      ...pub,
      active: s.active !== false,
      purchases: studentStore.purchases
        .filter((p) => p.student_id === id)
        .map((p) => {
          const mat = studentStore.materials.find((m) => m.id === p.material_id);
          return {
            id: p.id,
            material_id: p.material_id,
            course_code: mat?.course_code || '—',
            material_title: mat?.title || 'Material',
            type: mat?.type || 'Note',
            downloads_used: p.downloads_used,
            max_downloads: p.max_downloads,
            purchased_at: p.created_at,
          };
        }),
      transactions: studentStore.transactions
        .filter((t) => t.student_id === id)
        .sort((a, b) => b.id - a.id)
        .map((t) => {
          const mat = studentStore.materials.find((m) => m.id === t.material_id);
          return {
            id: t.id,
            material_title: mat?.title || 'Material',
            course_code: mat?.course_code || '—',
            amount: t.amount,
            reference: t.reference,
            receipt_no: t.receipt_no,
            status: t.status,
            created_at: t.created_at,
            paid_at: t.paid_at,
          };
        }),
    };
    return { student: detail, departments: studentStore.departments } as T;
  }

  if (studMatch && method === 'PATCH') {
    const id = Number(studMatch[1]);
    const s = studentStore.students.find((x) => x.id === id);
    if (!s) throw makeError('Student not found.', 404);

    if (body.action === 'send_reset') {
      const now = new Date().toISOString();
      const code = String(Math.floor(100000 + Math.random() * 900000));
      studentStore.email_tokens.push({
        id: studentStore.nextEmailTokenId++,
        student_id: s.id,
        purpose: 'reset',
        token: code,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        used_at: null,
        attempts: 0,
        created_at: now,
      });
      saveStudentStore(studentStore);
      addAuditLog(state, admin, 'student_password_reset_sent', `student:${s.id}`, s.matric_no, s.email);
      saveAdminState(state);
      return { ok: true, message: `Password reset email sent to ${s.email}.` } as T;
    }

    if (body.action === 'toggle_active') {
      const oldStatus = s.active !== false ? 'active' : 'inactive';
      const nextActive = !(s.active !== false);
      s.active = nextActive;
      saveStudentStore(studentStore);
      addAuditLog(state, admin, 'student_status_changed', `student:${s.id}`, oldStatus, nextActive ? 'active' : 'inactive');
      saveAdminState(state);
      return { ok: true, active: nextActive, message: `Account ${nextActive ? 'reactivated' : 'deactivated'}.` } as T;
    }

    const fullName = String(body.full_name || s.full_name).trim();
    const phone = String(body.phone || s.phone).replace(/\s+/g, '');
    const email = String(body.email || s.email).trim().toLowerCase();
    const matricNo = String(body.matric_no || s.matric_no).trim().toUpperCase();
    const deptId = Number(body.department_id || s.department_id);
    const level = String(body.level || s.level).toUpperCase() as StudentLevel;
    const dept = studentStore.departments.find((d) => d.id === deptId);
    const errs: Record<string, string> = {};
    if (fullName.length < 3) errs.full_name = 'Enter a valid full name.';
    if (!/^\d{11}$/.test(phone)) errs.phone = 'Phone must be 11 digits.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'Enter a valid email address.';
    if (matricNo.length < 5) errs.matric_no = 'Enter a valid matric number.';
    if (!dept) errs.department_id = 'Select a valid department.';
    if (studentStore.students.some((x) => x.id !== id && x.matric_no === matricNo)) {
      errs.matric_no = 'Another student already uses this matric number.';
    }
    if (studentStore.students.some((x) => x.id !== id && x.email.toLowerCase() === email)) {
      errs.email = 'Another student already uses this email.';
    }
    if (Object.keys(errs).length > 0) throw makeError('Please fix highlighted fields.', 400, errs);

    const oldSnap = `${s.full_name}, ${s.matric_no}, ${s.department_code} ${s.level}`;
    s.full_name = fullName;
    s.phone = phone;
    s.email = email;
    s.matric_no = matricNo;
    s.department_id = dept!.id;
    s.department_name = dept!.name;
    s.department_code = dept!.code;
    s.level = level;
    saveStudentStore(studentStore);
    addAuditLog(state, admin, 'student_updated', `student:${s.id}`, oldSnap, `${fullName}, ${matricNo}, ${dept!.code} ${level}`);
    saveAdminState(state);
    return { ok: true, message: 'Student details updated.' } as T;
  }

  // ===== LECTURERS =====
  if (pathname === '/admin/lecturers' && method === 'GET') {
    const q = (url.searchParams.get('search') || '').trim().toLowerCase();
    const list: AdminLecturerSummary[] = lectStore.lecturers
      .map((l) => {
        const earnings = lectStore.earnings.filter((e) => e.lecturer_id === l.id);
        const wdrs = lectStore.withdrawals.filter((w) => w.lecturer_id === l.id);
        const bank = lectStore.bank_accounts.find((b) => b.lecturer_id === l.id && b.active);
        const total_sales = earnings.reduce((s, e) => s + e.gross, 0);
        const total_earned = earnings.reduce((s, e) => s + e.net, 0);
        const total_withdrawn = wdrs.filter((w) => w.status === 'paid').reduce((s, w) => s + w.amount, 0);
        const pending_withdrawal = wdrs.filter((w) => w.status === 'pending').reduce((s, w) => s + w.amount, 0);
        return {
          id: l.id,
          full_name: l.full_name,
          email: l.email,
          phone: l.phone,
          department_id: l.department_id,
          department_name: l.department_name,
          active: l.active,
          must_change_password: Boolean(l.must_change_password),
          has_bank_account: Boolean(bank),
          bank_name: bank?.bank_name || null,
          account_number_last4: bank ? bank.account_number.slice(-4) : null,
          materials_count: lectStore.materials.filter((m) => m.lecturer_id === l.id).length,
          total_sales,
          total_earned,
          total_withdrawn,
          pending_withdrawal,
          available_balance: Math.max(0, total_earned - total_withdrawn - pending_withdrawal),
          created_at: l.created_at,
        };
      })
      .filter((l) =>
        !q
          ? true
          : l.full_name.toLowerCase().includes(q) ||
            l.email.toLowerCase().includes(q) ||
            l.department_name.toLowerCase().includes(q)
      );
    return { lecturers: list, departments: studentStore.departments } as T;
  }

  if (pathname === '/admin/lecturers' && method === 'POST') {
    const fullName = String(body.full_name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const deptId = Number(body.department_id || studentStore.departments[0]?.id || 1);
    const dept = studentStore.departments.find((d) => d.id === deptId) || studentStore.departments[0];

    const errs: Record<string, string> = {};
    if (fullName.length < 3) errs.full_name = 'Enter the lecturer full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'Enter a valid email address.';
    if (password.length < 8) errs.password = 'Temporary password must be at least 8 characters.';
    if (lectStore.lecturers.some((l) => l.email.toLowerCase() === email)) {
      errs.email = 'A lecturer with this email already exists.';
    }
    if (Object.keys(errs).length > 0) throw makeError('Please fix highlighted fields.', 400, errs);

    const nextId = lectStore.lecturers.reduce((max, l) => Math.max(max, l.id), 0) + 1;
    const now = new Date().toISOString();
    lectStore.lecturers.push({
      id: nextId,
      full_name: fullName,
      email,
      email_verified_at: null,
      pending_email: null,
      phone: '',
      department_id: dept?.id || 1,
      department_name: dept?.name || 'Computer Science',
      active: true,
      must_change_password: true,
      created_at: now,
      password,
      failed_login_attempts: 0,
      locked_until: null,
    });
    saveLecturerStore(lectStore);
    addAuditLog(state, admin, 'lecturer_created', `lecturer:${nextId}`, '—', `${fullName} <${email}>`);
    saveAdminState(state);
    return { ok: true, id: nextId, message: 'Lecturer account created. Temporary password must be changed on first login.' } as T;
  }

  const lectMatch = pathname.match(/^\/admin\/lecturers\/(\d+)$/);
  if (lectMatch && method === 'GET') {
    const id = Number(lectMatch[1]);
    const l = lectStore.lecturers.find((x) => x.id === id);
    if (!l) throw makeError('Lecturer not found.', 404);
    const earnings = lectStore.earnings.filter((e) => e.lecturer_id === id);
    const wdrs = lectStore.withdrawals.filter((w) => w.lecturer_id === id);
    const bank = lectStore.bank_accounts.find((b) => b.lecturer_id === id && b.active);
    const total_sales = earnings.reduce((s, e) => s + e.gross, 0);
    const total_earned = earnings.reduce((s, e) => s + e.net, 0);
    const total_withdrawn = wdrs.filter((w) => w.status === 'paid').reduce((s, w) => s + w.amount, 0);
    const pending_withdrawal = wdrs.filter((w) => w.status === 'pending').reduce((s, w) => s + w.amount, 0);

    const detail: AdminLecturerDetail = {
      id: l.id,
      full_name: l.full_name,
      email: l.email,
      email_verified_at: l.email_verified_at,
      phone: l.phone,
      department_id: l.department_id,
      department_name: l.department_name,
      active: l.active,
      must_change_password: Boolean(l.must_change_password),
      has_bank_account: Boolean(bank),
      bank_name: bank?.bank_name || null,
      account_number_last4: bank ? bank.account_number.slice(-4) : null,
      bank_account: bank
        ? {
            bank_code: bank.bank_code,
            bank_name: bank.bank_name,
            account_number: bank.account_number, // Full number shown on Lecturer details only
            account_name: bank.account_name,
            updated_at: bank.updated_at,
          }
        : null,
      materials_count: lectStore.materials.filter((m) => m.lecturer_id === id).length,
      total_sales,
      total_earned,
      total_withdrawn,
      pending_withdrawal,
      available_balance: Math.max(0, total_earned - total_withdrawn - pending_withdrawal),
      created_at: l.created_at,
      materials: lectStore.materials
        .filter((m) => m.lecturer_id === id)
        .map((m) => {
          const mSales = earnings.filter((e) => e.material_id === m.id);
          return {
            id: m.id,
            title: m.title,
            course_code: m.course_code,
            type: m.type,
            department_name: m.department_name,
            level: m.level,
            price: m.price,
            copies_sold: mSales.length,
            total_sales: mSales.reduce((s, e) => s + e.gross, 0),
            platform_charge: mSales.reduce((s, e) => s + e.charge, 0),
            total_earned: mSales.reduce((s, e) => s + e.net, 0),
            active: m.active,
          };
        }),
      withdrawals: wdrs.map((w) => mapWithdrawalRecord(w, lectStore, true)),
      sales_history: [...earnings]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .map((e) => {
          const m = lectStore.materials.find((item) => item.id === e.material_id);
          return {
            id: e.id,
            material_title: m?.title || 'Material',
            course_code: m?.course_code || '—',
            student_name: e.student_name,
            student_matric: e.student_matric,
            gross: e.gross,
            charge: e.charge,
            net: e.net,
            reference: e.reference,
            date: e.created_at,
          };
        }),
    };
    return { lecturer: detail } as T;
  }

  if (lectMatch && method === 'PATCH') {
    const id = Number(lectMatch[1]);
    const l = lectStore.lecturers.find((x) => x.id === id);
    if (!l) throw makeError('Lecturer not found.', 404);

    if (body.action === 'toggle_active') {
      const oldStatus = l.active ? 'active' : 'inactive';
      l.active = !l.active;
      saveLecturerStore(lectStore);
      addAuditLog(state, admin, 'lecturer_status_changed', `lecturer:${l.id}`, oldStatus, l.active ? 'active' : 'inactive');
      saveAdminState(state);
      return { ok: true, active: l.active, message: `Lecturer ${l.active ? 'reactivated' : 'deactivated'}.` } as T;
    }

    if (body.action === 'reset_password') {
      const tempPw = String(body.temporary_password || '');
      if (tempPw.length < 8) {
        throw makeError('Temporary password must be at least 8 characters.', 400, {
          temporary_password: 'Minimum 8 characters required.',
        });
      }
      l.password = tempPw;
      l.must_change_password = true;
      l.failed_login_attempts = 0;
      l.locked_until = null;
      saveLecturerStore(lectStore);
      addAuditLog(state, admin, 'lecturer_temp_password_set', `lecturer:${l.id}`, '••••••', 'must_change_password=true');
      saveAdminState(state);
      return { ok: true, message: 'New temporary password saved. Lecturer must change it at next login.' } as T;
    }

    const fullName = String(body.full_name || l.full_name).trim();
    const email = String(body.email || l.email).trim().toLowerCase();
    const errs: Record<string, string> = {};
    if (fullName.length < 3) errs.full_name = 'Enter a valid name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'Enter a valid email.';
    if (lectStore.lecturers.some((x) => x.id !== id && x.email.toLowerCase() === email)) {
      errs.email = 'Another lecturer already uses this email.';
    }
    if (Object.keys(errs).length > 0) throw makeError('Please fix highlighted fields.', 400, errs);

    const oldSnap = `${l.full_name} <${l.email}>`;
    l.full_name = fullName;
    l.email = email;
    // Keep material display name synced
    for (const sm of studentStore.materials) {
      if (lectStore.materials.some((lm) => lm.id === sm.id && lm.lecturer_id === l.id)) {
        sm.lecturer_name = fullName;
      }
    }
    saveLecturerStore(lectStore);
    saveStudentStore(studentStore);
    addAuditLog(state, admin, 'lecturer_updated', `lecturer:${l.id}`, oldSnap, `${fullName} <${email}>`);
    saveAdminState(state);
    return { ok: true, message: 'Lecturer details updated.' } as T;
  }

  // ===== MATERIALS =====
  if (pathname === '/admin/materials' && method === 'GET') {
    const q = (url.searchParams.get('search') || '').trim().toLowerCase();
    const deptFilter = url.searchParams.get('department_id') || '';
    const levelFilter = url.searchParams.get('level') || '';
    const typeFilter = url.searchParams.get('type') || '';
    const statusFilter = url.searchParams.get('status') || '';

    const items = getAllMaterialIds(studentStore, lectStore)
      .map((id) => resolveMaterialMeta(id, studentStore, lectStore, state))
      .filter((m): m is AdminMaterialItem => Boolean(m))
      .filter((m) => {
        if (
          deptFilter &&
          !m.assignments.some((a) => String(a.department_id) === deptFilter)
        ) {
          return false;
        }
        if (levelFilter) {
          const matchesPair = deptFilter
            ? m.assignments.some(
                (a) =>
                  String(a.department_id) === deptFilter &&
                  a.levels.includes(levelFilter as StudentLevel)
              )
            : m.assignments.some((a) => a.levels.includes(levelFilter as StudentLevel));
          if (!matchesPair) return false;
        }
        if (typeFilter && m.type !== typeFilter) return false;
        if (statusFilter === 'active' && !m.active) return false;
        if (statusFilter === 'inactive' && m.active) return false;
        if (q) {
          return (
            m.title.toLowerCase().includes(q) ||
            m.course_code.toLowerCase().includes(q) ||
            m.lecturer_name.toLowerCase().includes(q) ||
            m.cohort_summary.toLowerCase().includes(q)
          );
        }
        return true;
      });
    return {
      materials: items,
      departments: studentStore.departments,
      lecturers: lectStore.lecturers.map((l) => ({ id: l.id, full_name: l.full_name, active: l.active })),
    } as T;
  }

  if (pathname === '/admin/materials' && method === 'POST') {
    const title = String(body.title || '').trim();
    const courseCode = String(body.course_code || '').trim().toUpperCase();
    const type = String(body.type || '') as MaterialType;
    const lecturerId = Number(body.lecturer_id);
    const price = Number(body.price);
    const description = String(body.description || '').trim();
    const fileName = String(body.file_name || '').trim();
    const pageCount = Math.max(1, Number(body.page_count) || 1);

    const assignments = normalizeIncomingAssignments(
      body.assignments,
      body.department_id,
      body.level,
      studentStore.departments
    );
    const primary = assignments[0];
    const lect = lectStore.lecturers.find((l) => l.id === lecturerId);
    const errs: Record<string, string> = {};
    if (!title) errs.title = 'Title is required.';
    if (!courseCode) errs.course_code = 'Course code is required.';
    if (!['Note', 'Textbook', 'Workbook', 'Manual'].includes(type)) errs.type = 'Select a material type.';
    if (!lect) errs.lecturer_id = 'Select a lecturer.';
    if (assignments.length === 0) {
      errs.assignments = 'Select at least one department and at least one level for it.';
    }
    if (!Number.isFinite(price) || price <= 0) errs.price = 'Price must be greater than ₦0.';
    if (!fileName || !fileName.toLowerCase().endsWith('.pdf')) errs.file = 'Upload a valid PDF file.';
    if (Object.keys(errs).length > 0) throw makeError('Please fix highlighted fields.', 400, errs);

    const maxId = getAllMaterialIds(studentStore, lectStore).reduce((m, id) => Math.max(m, id), 0);
    const nextId = maxId + 1;
    const now = new Date().toISOString();

    studentStore.materials.push({
      id: nextId,
      title,
      course_code: courseCode,
      type,
      department_id: primary.department_id,
      department_name: primary.department_name,
      level: primary.levels[0],
      assignments,
      lecturer_name: lect!.full_name,
      price: Math.round(price),
      page_count: pageCount,
      description,
      active: true,
      created_at: now,
      updated_at: now,
    });
    lectStore.materials.push({
      id: nextId,
      lecturer_id: lect!.id,
      title,
      course_code: courseCode,
      type,
      department_name: primary.department_name,
      level: primary.levels[0],
      assignments,
      price: Math.round(price),
      active: true,
    });
    state.material_files[nextId] = { file_name: fileName, updated_at: now };

    const cohortLog = assignments
      .map((a) => `${a.department_code || a.department_name}(${a.levels.join(',')})`)
      .join('+');

    saveStudentStore(studentStore);
    saveLecturerStore(lectStore);
    addAuditLog(
      state,
      admin,
      'material_created',
      `material:${nextId}`,
      '—',
      `${courseCode} ${title} (₦${Math.round(price)}) [${cohortLog}]`
    );
    saveAdminState(state);
    return { ok: true, id: nextId, message: 'Material added and published to all selected departments and levels.' } as T;
  }

  const matMatch = pathname.match(/^\/admin\/materials\/(\d+)$/);
  if (matMatch && method === 'GET') {
    const id = Number(matMatch[1]);
    const mat = resolveMaterialMeta(id, studentStore, lectStore, state);
    if (!mat) throw makeError('Material not found.', 404);
    return {
      material: mat,
      departments: studentStore.departments,
      lecturers: lectStore.lecturers.map((l) => ({ id: l.id, full_name: l.full_name, active: l.active })),
    } as T;
  }

  if (matMatch && method === 'PATCH') {
    const id = Number(matMatch[1]);
    const current = resolveMaterialMeta(id, studentStore, lectStore, state);
    if (!current) throw makeError('Material not found.', 404);

    if (body.action === 'toggle_active') {
      const nextActive = !current.active;
      const sm = studentStore.materials.find((m) => m.id === id);
      const lm = lectStore.materials.find((m) => m.id === id);
      if (sm) sm.active = nextActive;
      if (lm) lm.active = nextActive;
      saveStudentStore(studentStore);
      saveLecturerStore(lectStore);
      addAuditLog(state, admin, 'material_status_changed', `material:${id}`, current.active ? 'active' : 'inactive', nextActive ? 'active' : 'inactive');
      saveAdminState(state);
      return { ok: true, active: nextActive, message: `Material marked ${nextActive ? 'Active' : 'Inactive'}.` } as T;
    }

    const title = String(body.title ?? current.title).trim();
    const courseCode = String(body.course_code ?? current.course_code).trim().toUpperCase();
    const type = String(body.type ?? current.type) as MaterialType;
    const lecturerId = Number(body.lecturer_id ?? current.lecturer_id);
    const price = Number(body.price ?? current.price);
    const description = String(body.description ?? current.description).trim();
    const fileName = body.file_name ? String(body.file_name).trim() : current.file_name;
    const pageCount = body.page_count ? Math.max(1, Number(body.page_count)) : current.page_count;

    const assignments = body.assignments
      ? normalizeIncomingAssignments(body.assignments, body.department_id, body.level, studentStore.departments)
      : current.assignments;
    const primary = assignments[0];

    const lect = lectStore.lecturers.find((l) => l.id === lecturerId);
    const errs: Record<string, string> = {};
    if (!title) errs.title = 'Title is required.';
    if (!courseCode) errs.course_code = 'Course code is required.';
    if (!lect) errs.lecturer_id = 'Select a lecturer.';
    if (assignments.length === 0) {
      errs.assignments = 'Select at least one department and at least one level for it.';
    }
    if (!Number.isFinite(price) || price <= 0) errs.price = 'Price must be greater than ₦0.';
    if (body.file_name && !fileName.toLowerCase().endsWith('.pdf')) errs.file = 'File must be a PDF.';
    if (Object.keys(errs).length > 0) throw makeError('Please fix highlighted fields.', 400, errs);

    const now = new Date().toISOString();
    let sm = studentStore.materials.find((m) => m.id === id);
    if (sm) {
      Object.assign(sm, {
        title,
        course_code: courseCode,
        type,
        department_id: primary.department_id,
        department_name: primary.department_name,
        level: primary.levels[0],
        assignments,
        lecturer_name: lect!.full_name,
        price: Math.round(price),
        page_count: pageCount,
        description,
        updated_at: now,
      });
    } else {
      studentStore.materials.push({
        id,
        title,
        course_code: courseCode,
        type,
        department_id: primary.department_id,
        department_name: primary.department_name,
        level: primary.levels[0],
        assignments,
        lecturer_name: lect!.full_name,
        price: Math.round(price),
        page_count: pageCount,
        description,
        active: current.active,
        created_at: now,
        updated_at: now,
      });
    }

    let lm = lectStore.materials.find((m) => m.id === id);
    if (lm) {
      Object.assign(lm, {
        lecturer_id: lect!.id,
        title,
        course_code: courseCode,
        type,
        department_name: primary.department_name,
        level: primary.levels[0],
        assignments,
        price: Math.round(price),
      });
    } else {
      lectStore.materials.push({
        id,
        lecturer_id: lect!.id,
        title,
        course_code: courseCode,
        type,
        department_name: primary.department_name,
        level: primary.levels[0],
        assignments,
        price: Math.round(price),
        active: current.active,
      });
    }

    state.material_files[id] = { file_name: fileName, updated_at: now };
    saveStudentStore(studentStore);
    saveLecturerStore(lectStore);
    const cohortLog = assignments
      .map((a) => `${a.department_code || a.department_name}(${a.levels.join(',')})`)
      .join('+');
    addAuditLog(
      state,
      admin,
      current.price !== Math.round(price) ? 'material_price_changed' : 'material_updated',
      `material:${id}`,
      `${current.course_code} ₦${current.price} [${current.cohort_summary}]`,
      `${courseCode} ₦${Math.round(price)} [${cohortLog}]`
    );
    saveAdminState(state);
    return { ok: true, message: 'Material changes saved.' } as T;
  }

  // ===== WITHDRAWALS =====
  if (pathname === '/admin/withdrawals' && method === 'GET') {
    const statusFilter = url.searchParams.get('status') || 'all';
    const list = [...lectStore.withdrawals]
      .sort((a, b) => new Date(b.requested_at).getTime() - new Date(a.requested_at).getTime())
      .filter((w) => (statusFilter === 'all' ? true : w.status === statusFilter))
      .map((w) => mapWithdrawalRecord(w, lectStore, false));
    return { withdrawals: list } as T;
  }

  const wdrMatch = pathname.match(/^\/admin\/withdrawals\/(\d+)$/);
  if (wdrMatch && method === 'GET') {
    const id = Number(wdrMatch[1]);
    const w = lectStore.withdrawals.find((x) => x.id === id);
    if (!w) throw makeError('Withdrawal request not found.', 404);
    // Mark related notifications as read when inspected
    const now = new Date().toISOString();
    for (const n of state.notifications) {
      if (n.admin_id === admin.id && n.withdrawal_id === id && !n.read_at) n.read_at = now;
    }
    saveAdminState(state);
    return { withdrawal: mapWithdrawalRecord(w, lectStore, true) } as T;
  }

  if (wdrMatch && method === 'PATCH') {
    const id = Number(wdrMatch[1]);
    const w = lectStore.withdrawals.find((x) => x.id === id);
    if (!w) throw makeError('Withdrawal request not found.', 404);
    if (w.status !== 'pending') {
      throw makeError(`This withdrawal is already ${w.status} and cannot be changed.`, 409);
    }

    const nextStatus = String(body.status || '') as WithdrawalStatus;
    const paymentRef = String(body.payment_reference || '').trim();
    const note = String(body.note || '').trim();
    const errs: Record<string, string> = {};

    if (!['paid', 'rejected', 'failed'].includes(nextStatus)) {
      throw makeError('Choose Paid, Rejected, or Failed.', 400);
    }
    if (nextStatus === 'paid' && !paymentRef) {
      errs.payment_reference = 'Enter the bank transfer payment reference.';
    }
    if ((nextStatus === 'rejected' || nextStatus === 'failed') && note.length < 3) {
      errs.note = 'Provide a reason for rejecting or marking failed.';
    }
    if (Object.keys(errs).length > 0) throw makeError('Please fix highlighted fields.', 400, errs);

    const now = new Date().toISOString();
    w.status = nextStatus;
    w.processed_by = admin.full_name;
    w.processed_at = now;
    if (nextStatus === 'paid') {
      w.paid_at = now;
      w.payment_reference = paymentRef;
      w.note = note || `Paid via transfer (Ref: ${paymentRef})`;
    } else {
      w.note = `Returned to balance: ${note}`;
    }
    saveLecturerStore(lectStore);
    addAuditLog(
      state,
      admin,
      `withdrawal_${nextStatus}`,
      `withdrawal:${w.reference}`,
      'pending',
      nextStatus === 'paid' ? `paid (Ref: ${paymentRef})` : `${nextStatus} (${note})`
    );
    saveAdminState(state);
    return {
      ok: true,
      withdrawal: mapWithdrawalRecord(w, lectStore, true),
      message:
        nextStatus === 'paid'
          ? 'Withdrawal marked Paid. Lecturer has been notified by email.'
          : `Withdrawal marked ${nextStatus}. Amount returned to the lecturer's available balance.`,
    } as T;
  }

  // ===== ACCOUNTING =====
  if (pathname === '/admin/accounting' && method === 'GET') {
    const fromDate = url.searchParams.get('from');
    const toDate = url.searchParams.get('to');
    const deptFilter = url.searchParams.get('department_id') || '';
    const levelFilter = url.searchParams.get('level') || '';

    const allMats = getAllMaterialIds(studentStore, lectStore)
      .map((id) => resolveMaterialMeta(id, studentStore, lectStore, state))
      .filter((m): m is AdminMaterialItem => Boolean(m));

    const inDateRange = (iso: string) => {
      const ms = new Date(iso).getTime();
      if (fromDate && ms < new Date(`${fromDate}T00:00:00`).getTime()) return false;
      if (toDate && ms > new Date(`${toDate}T23:59:59`).getTime()) return false;
      return true;
    };

    const filteredEarnings = lectStore.earnings.filter((e) => {
      if (!inDateRange(e.created_at)) return false;
      const m = allMats.find((item) => item.id === e.material_id);
      if (deptFilter && (!m || !m.assignments.some((a) => String(a.department_id) === deptFilter))) {
        return false;
      }
      if (levelFilter && (!m || !m.assignments.some((a) => a.levels.includes(levelFilter as StudentLevel)))) {
        return false;
      }
      return true;
    });

    const filteredWdrs = lectStore.withdrawals.filter((w) => {
      if (!inDateRange(w.requested_at)) return false;
      const l = lectStore.lecturers.find((x) => x.id === w.lecturer_id);
      if (deptFilter && String(l?.department_id) !== deptFilter) return false;
      return true;
    });

    const total_sales = filteredEarnings.reduce((s, e) => s + e.gross, 0);
    const platform_charge = filteredEarnings.reduce((s, e) => s + e.charge, 0);
    const lecturers_earnings = filteredEarnings.reduce((s, e) => s + e.net, 0);
    const total_paid = filteredWdrs.filter((w) => w.status === 'paid').reduce((s, w) => s + w.amount, 0);
    const total_pending = filteredWdrs.filter((w) => w.status === 'pending').reduce((s, w) => s + w.amount, 0);

    const lecturers = lectStore.lecturers
      .filter((l) => (deptFilter ? String(l.department_id) === deptFilter : true))
      .map((l) => {
        const le = filteredEarnings.filter((e) => e.lecturer_id === l.id);
        const lw = filteredWdrs.filter((w) => w.lecturer_id === l.id);
        const sales = le.reduce((s, e) => s + e.gross, 0);
        const charge = le.reduce((s, e) => s + e.charge, 0);
        const earned = le.reduce((s, e) => s + e.net, 0);
        const paid = lw.filter((w) => w.status === 'paid').reduce((s, w) => s + w.amount, 0);
        const pending = lw.filter((w) => w.status === 'pending').reduce((s, w) => s + w.amount, 0);
        return {
          id: l.id,
          full_name: l.full_name,
          department_name: l.department_name,
          materials_count: allMats.filter((m) => m.lecturer_id === l.id).length,
          total_sales: sales,
          platform_charge: charge,
          total_earned: earned,
          total_withdrawn: paid,
          pending_withdrawal: pending,
          available_balance: Math.max(0, earned - paid - pending),
        };
      });

    const materials = allMats
      .filter((m) => {
        if (deptFilter && !m.assignments.some((a) => String(a.department_id) === deptFilter)) {
          return false;
        }
        if (levelFilter && !m.assignments.some((a) => a.levels.includes(levelFilter as StudentLevel))) {
          return false;
        }
        return true;
      })
      .map((m) => {
        const me = filteredEarnings.filter((e) => e.material_id === m.id);
        return {
          id: m.id,
          title: m.title,
          course_code: m.course_code,
          type: m.type,
          department_name: m.cohort_summary,
          level: m.level,
          lecturer_name: m.lecturer_name,
          copies_sold: me.length,
          total_sales: me.reduce((s, e) => s + e.gross, 0),
          platform_charge: me.reduce((s, e) => s + e.charge, 0),
          lecturer_earnings: me.reduce((s, e) => s + e.net, 0),
        };
      });

    const txRows: AdminAccountingData['transactions'] = [
      ...filteredEarnings.map((e) => {
        const m = allMats.find((item) => item.id === e.material_id);
        return {
          id: `sale-${e.id}`,
          date: e.created_at,
          kind: 'sale' as const,
          description: m ? `${m.course_code} · ${m.title}` : 'Material sale',
          department_name: m?.department_name || '—',
          level: m?.level || '—',
          party: `${e.student_name} (${e.student_matric})`,
          amount: e.gross,
          reference: e.reference,
          status: 'successful' as const,
        };
      }),
      ...filteredWdrs.map((w) => {
        const l = lectStore.lecturers.find((x) => x.id === w.lecturer_id);
        return {
          id: `wdr-${w.id}`,
          date: w.requested_at,
          kind: 'withdrawal' as const,
          description: `Payout · ${w.bank_name} •••• ${w.account_number_last4}`,
          department_name: l?.department_name || '—',
          level: '—',
          party: l?.full_name || 'Lecturer',
          amount: -w.amount,
          reference: w.reference,
          status: w.status,
        };
      }),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const data: AdminAccountingData = {
      store: {
        total_sales,
        platform_charge,
        lecturers_earnings,
        total_paid,
        total_pending,
        unpaid_balance: Math.max(0, lecturers_earnings - total_paid - total_pending),
        copies_sold: filteredEarnings.length,
      },
      lecturers,
      materials,
      transactions: txRows,
    };
    return { accounting: data, departments: studentStore.departments } as T;
  }

  const accMatMatch = pathname.match(/^\/admin\/accounting\/materials\/(\d+)$/);
  if (accMatMatch && method === 'GET') {
    const id = Number(accMatMatch[1]);
    const mat = resolveMaterialMeta(id, studentStore, lectStore, state);
    if (!mat) throw makeError('Material not found.', 404);
    const buyers = lectStore.earnings
      .filter((e) => e.material_id === id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((e) => ({
        id: e.id,
        student_name: e.student_name,
        matric_no: e.student_matric,
        gross: e.gross,
        charge: e.charge,
        net: e.net,
        reference: e.reference,
        date: e.created_at,
      }));
    const result: AdminMaterialAccountingDetail = { material: mat, buyers };
    return result as T;
  }

  // ===== DEPARTMENTS =====
  if (pathname === '/admin/departments' && method === 'GET') {
    const depts: AdminDepartment[] = studentStore.departments.map((d) => ({
      ...d,
      active: d.active !== false,
      students_count: studentStore.students.filter((s) => s.department_id === d.id).length,
      materials_count: studentStore.materials.filter((m) => m.department_id === d.id).length,
    }));
    return { departments: depts } as T;
  }

  if (pathname === '/admin/departments' && method === 'POST') {
    const name = String(body.name || '').trim();
    const code = String(body.code || '').trim().toUpperCase();
    const errs: Record<string, string> = {};
    if (name.length < 2) errs.name = 'Enter a department name.';
    if (code.length < 2 || code.length > 6) errs.code = 'Code must be 2–6 letters.';
    if (studentStore.departments.some((d) => d.name.toLowerCase() === name.toLowerCase())) {
      errs.name = 'Department name already exists.';
    }
    if (Object.keys(errs).length > 0) throw makeError('Fix highlighted fields.', 400, errs);
    const nextId = studentStore.departments.reduce((max, d) => Math.max(max, d.id), 0) + 1;
    studentStore.departments.push({ id: nextId, name, code, active: true });
    saveStudentStore(studentStore);
    addAuditLog(state, admin, 'department_added', `department:${nextId}`, '—', `${name} (${code})`);
    saveAdminState(state);
    return { ok: true, message: 'Department added.' } as T;
  }

  const deptMatch = pathname.match(/^\/admin\/departments\/(\d+)$/);
  if (deptMatch && method === 'PATCH') {
    const id = Number(deptMatch[1]);
    const dept = studentStore.departments.find((d) => d.id === id);
    if (!dept) throw makeError('Department not found.', 404);
    if (body.action === 'toggle_active') {
      const oldStatus = dept.active !== false ? 'active' : 'inactive';
      dept.active = !(dept.active !== false);
      saveStudentStore(studentStore);
      addAuditLog(state, admin, 'department_status_changed', `department:${id}`, oldStatus, dept.active ? 'active' : 'inactive');
      saveAdminState(state);
      return { ok: true, message: `Department ${dept.active ? 'reactivated' : 'deactivated'}.` } as T;
    }
    const newName = String(body.name || dept.name).trim();
    const oldName = dept.name;
    if (newName.length < 2) throw makeError('Enter a valid department name.', 400);
    dept.name = newName;
    for (const s of studentStore.students) {
      if (s.department_id === id) s.department_name = newName;
    }
    for (const m of studentStore.materials) {
      if (m.department_id === id) m.department_name = newName;
    }
    for (const l of lectStore.lecturers) {
      if (l.department_id === id) l.department_name = newName;
    }
    saveStudentStore(studentStore);
    saveLecturerStore(lectStore);
    addAuditLog(state, admin, 'department_renamed', `department:${id}`, oldName, newName);
    saveAdminState(state);
    return { ok: true, message: 'Department renamed.' } as T;
  }

  // ===== SETTINGS & AUDIT LOG =====
  if (pathname === '/admin/settings' && method === 'GET') {
    return {
      platform_charge_percent: state.platform_charge_percent,
      platform_fee_naira: state.platform_fee_naira ?? 500,
      audit_logs: state.audit_logs.slice(0, 60),
    } as T;
  }

  if (pathname === '/admin/settings' && method === 'PUT') {
    const pct =
      body.platform_charge_percent !== undefined
        ? Number(body.platform_charge_percent)
        : state.platform_charge_percent;
    const fee =
      body.platform_fee_naira !== undefined
        ? Number(body.platform_fee_naira)
        : state.platform_fee_naira ?? 500;

    const errs: Record<string, string> = {};
    if (!Number.isFinite(pct) || pct < 0 || pct > 50) {
      errs.platform_charge_percent = 'Enter a number between 0 and 50.';
    }
    if (!Number.isFinite(fee) || fee < 0 || fee > 10000) {
      errs.platform_fee_naira = 'Enter a fee between ₦0 and ₦10,000.';
    }
    if (Object.keys(errs).length > 0) {
      throw makeError('Please fix highlighted fields.', 400, errs);
    }

    const oldPct = state.platform_charge_percent;
    const oldFee = state.platform_fee_naira ?? 500;
    state.platform_charge_percent = Math.round(pct * 100) / 100;
    state.platform_fee_naira = Math.round(fee);
    addAuditLog(
      state,
      admin,
      'settings_fees_updated',
      'settings',
      `fee=₦${oldFee}, charge=${oldPct}%`,
      `fee=₦${state.platform_fee_naira}, charge=${state.platform_charge_percent}%`
    );
    saveAdminState(state);
    return {
      ok: true,
      platform_charge_percent: state.platform_charge_percent,
      platform_fee_naira: state.platform_fee_naira,
      message: 'Fee settings updated. Applies to new purchases only.',
    } as T;
  }

  throw makeError('Admin endpoint not found.', 404);
}
