import type {
  BankAccount,
  Lecturer,
  LecturerBuyerRecord,
  LecturerDashboardData,
  LecturerMaterialDetail,
  LecturerMaterialSummary,
  LecturerTransactionRecord,
  MonthlyMetricPoint,
  NigerianBank,
  PieSlicePoint,
  WithdrawalRecord,
} from './lecturerTypes';
import type { MaterialType, StudentLevel } from './types';

import type { MaterialAssignment } from './types';
import { getPlatformChargePercent, notifyAdminOfWithdrawal } from './adminMockApi';

const LECT_STORAGE_KEY = 'mapoly_lecturer_store_v1';
const STUDENT_STORAGE_KEY = 'mapoly_dummy_store_v2';
const PLATFORM_CHARGE_PERCENT = 0; // Seed baseline; new sales read live admin setting

const PIE_COLORS = ['#0F5132', '#F2A900', '#2E7D9A', '#8A4F7D', '#C4622D', '#5B6660'];

export const NIGERIAN_BANKS: NigerianBank[] = [
  { code: '058', name: 'Guaranty Trust Bank (GTBank)' },
  { code: '044', name: 'Access Bank' },
  { code: '011', name: 'First Bank of Nigeria' },
  { code: '033', name: 'United Bank for Africa (UBA)' },
  { code: '057', name: 'Zenith Bank' },
  { code: '214', name: 'First City Monument Bank (FCMB)' },
  { code: '232', name: 'Sterling Bank' },
  { code: '035', name: 'Wema Bank' },
  { code: '50211', name: 'Kuda Microfinance Bank' },
  { code: '999992', name: 'OPay' },
];

interface MockLecturer extends Lecturer {
  password: string;
  failed_login_attempts: number;
  locked_until: string | null;
}

interface MockBankAccount {
  id: number;
  lecturer_id: number;
  bank_code: string;
  bank_name: string;
  account_number: string; // Stored server-side only; UI receives last 4 digits only
  account_name: string;
  active: boolean;
  updated_at: string;
}

interface MockEarning {
  id: number;
  lecturer_id: number;
  material_id: number;
  transaction_id: string; // Unique key so duplicate confirmations never double-count
  reference: string;
  student_name: string;
  student_matric: string;
  gross: number;
  charge: number;
  net: number;
  created_at: string;
}

interface MockWithdrawal {
  id: number;
  lecturer_id: number;
  bank_account_id: number;
  bank_name: string;
  account_number_last4: string;
  amount: number;
  reference: string;
  status: 'pending' | 'paid' | 'rejected' | 'failed';
  requested_at: string;
  paid_at: string | null;
  note: string | null;
}

interface MockLecturerMaterialMeta {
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

interface MockLectEmailToken {
  id: number;
  lecturer_id: number;
  purpose: 'set-password' | 'reset' | 'bank-otp' | 'verify-email';
  token: string;
  pending_email?: string;
  expires_at: string;
  used_at: string | null;
  attempts: number;
  created_at: string;
}

interface AuditLogEntry {
  id: number;
  lecturer_id: number;
  action: string;
  detail: string;
  timestamp: string;
  ip_address: string;
}

interface LecturerStoreState {
  lecturers: MockLecturer[];
  materials: MockLecturerMaterialMeta[];
  bank_accounts: MockBankAccount[];
  earnings: MockEarning[];
  withdrawals: MockWithdrawal[];
  email_tokens: MockLectEmailToken[];
  audit_logs: AuditLogEntry[];
  activeLecturerId: number | null;
  nextEarningId: number;
  nextWithdrawalId: number;
  nextBankId: number;
  nextTokenId: number;
  nextLogId: number;
}

function monthsAgoIso(monthsAgo: number, day = 12): string {
  const d = new Date();
  d.setDate(Math.min(day, 25));
  d.setMonth(d.getMonth() - monthsAgo);
  return d.toISOString();
}

function createSeedLecturerState(): LecturerStoreState {
  const now = new Date();
  const earnings: MockEarning[] = [];
  let eId = 1;

  const seedBuyers: Array<[string, string]> = [
    ['Adewale Ogunleye', '23/69/0142'],
    ['Oluwaseun Babatunde', '23/69/0118'],
    ['Ibrahim Lawal', '23/69/0164'],
    ['Zainab Bello', '23/69/0193'],
    ['Emeka Nwankwo', '23/69/0205'],
    ['Funmilayo Adeoti', '23/69/0219'],
    ['Kolawole Ajibade', '23/69/0176'],
    ['Blessing Ojo', '23/69/0231'],
    ['Sadiq Mohammed', '23/69/0149'],
    ['Temitope Sanni', '23/69/0182'],
    ['David Adebayo', '23/69/0244'],
    ['Halima Usman', '23/69/0257'],
  ];

  const pushSale = (
    lecturerId: number,
    materialId: number,
    price: number,
    monthsAgo: number,
    day: number,
    buyerIdx: number
  ) => {
    const [name, matric] = seedBuyers[buyerIdx % seedBuyers.length];
    const charge = Math.round((price * PLATFORM_CHARGE_PERCENT) / 100);
    earnings.push({
      id: eId,
      lecturer_id: lecturerId,
      material_id: materialId,
      transaction_id: `seed-tx-${eId}`,
      reference: `MAP-SEED-${String(eId).padStart(4, '0')}`,
      student_name: name,
      student_matric: matric,
      gross: price,
      charge,
      net: price - charge,
      created_at: monthsAgoIso(monthsAgo, day),
    });
    eId++;
  };

  // Dr. Tunde Bakare (id: 1) owns materials 1 (COM 225, ₦3,500), 9 (COM 311, ₦4,200), 17 (COM 215, Inactive, ₦1,800), 18 (COM 229, Note, ₦1,500)
  // Spread across last 12 months so column & pie charts look rich and exact
  const com225Schedule: Array<[number, number, number]> = [
    [11, 8, 0], [10, 14, 1], [9, 6, 2], [8, 19, 3], [7, 11, 4],
    [6, 15, 5], [5, 7, 6], [4, 21, 7], [3, 9, 8], [2, 12, 9],
    [2, 20, 10], [1, 6, 11], [1, 18, 0], [0, 4, 2], [0, 9, 4],
  ];
  com225Schedule.forEach(([m, d, idx]) => pushSale(1, 1, 3500, m, d, idx));

  const com311Schedule: Array<[number, number, number]> = [
    [10, 9, 3], [8, 12, 4], [6, 18, 5], [5, 11, 6], [4, 8, 7],
    [3, 14, 8], [2, 5, 9], [1, 11, 10], [1, 22, 1], [0, 3, 5],
  ];
  com311Schedule.forEach(([m, d, idx]) => pushSale(1, 9, 4200, m, d, idx));

  const com215Schedule: Array<[number, number, number]> = [
    [9, 10, 6], [7, 16, 7], [5, 19, 8], [3, 12, 9], [1, 14, 10],
  ];
  com215Schedule.forEach(([m, d, idx]) => pushSale(1, 17, 1800, m, d, idx));

  const com229Schedule: Array<[number, number, number]> = [
    [6, 4, 2], [4, 15, 3], [2, 8, 4], [1, 9, 5], [0, 2, 6],
  ];
  com229Schedule.forEach(([m, d, idx]) => pushSale(1, 18, 1500, m, d, idx));

  // Mrs. Folake Adeyemi (id: 2) owns materials 2 (COM 212) and 8 (COM 112)
  pushSale(2, 2, 2500, 3, 10, 1);
  pushSale(2, 2, 2500, 2, 14, 2);
  pushSale(2, 2, 2500, 0, 5, 3);
  pushSale(2, 8, 1900, 1, 12, 4);

  return {
    lecturers: [
      {
        id: 1,
        full_name: 'Dr. Tunde Bakare',
        email: 'tunde.bakare@mapoly.edu.ng',
        email_verified_at: monthsAgoIso(12, 1),
        pending_email: null,
        phone: '08033334444',
        department_id: 1,
        department_name: 'Computer Science',
        active: true,
        created_at: monthsAgoIso(12, 1),
        password: 'Password123',
        failed_login_attempts: 0,
        locked_until: null,
      },
      {
        id: 2,
        full_name: 'Mrs. Folake Adeyemi',
        email: 'folake.adeyemi@mapoly.edu.ng',
        email_verified_at: null,
        pending_email: null,
        phone: '08055556666',
        department_id: 1,
        department_name: 'Computer Science',
        active: true,
        created_at: monthsAgoIso(10, 1),
        password: 'Password123',
        failed_login_attempts: 0,
        locked_until: null,
      },
    ],
    materials: [
      {
        id: 1,
        lecturer_id: 1,
        title: 'Web Technology & Frontend Development',
        course_code: 'COM 225',
        type: 'Textbook',
        department_name: 'Computer Science',
        level: 'ND2',
        price: 3500,
        active: true,
      },
      {
        id: 9,
        lecturer_id: 1,
        title: 'Advanced Software Engineering Principles',
        course_code: 'COM 311',
        type: 'Textbook',
        department_name: 'Computer Science',
        level: 'HND1',
        price: 4200,
        active: true,
      },
      {
        id: 17,
        lecturer_id: 1,
        title: 'Human-Computer Interaction Workbook',
        course_code: 'COM 215',
        type: 'Workbook',
        department_name: 'Computer Science',
        level: 'ND2',
        price: 1800,
        active: false,
      },
      {
        id: 18,
        lecturer_id: 1,
        title: 'Software Testing Quick Reference Notes',
        course_code: 'COM 229',
        type: 'Note',
        department_name: 'Computer Science',
        level: 'ND2',
        price: 1500,
        active: true,
      },
      {
        id: 2,
        lecturer_id: 2,
        title: 'Database Design & SQL Practice',
        course_code: 'COM 212',
        type: 'Workbook',
        department_name: 'Computer Science',
        level: 'ND2',
        price: 2500,
        active: true,
      },
      {
        id: 8,
        lecturer_id: 2,
        title: 'Digital Logic & Gate Circuits',
        course_code: 'COM 112',
        type: 'Workbook',
        department_name: 'Computer Science',
        level: 'ND1',
        price: 1900,
        active: true,
      },
    ],
    bank_accounts: [
      {
        id: 1,
        lecturer_id: 1,
        bank_code: '058',
        bank_name: 'Guaranty Trust Bank (GTBank)',
        account_number: '0123454821',
        account_name: 'TUNDE BAKARE',
        active: true,
        updated_at: monthsAgoIso(4, 3),
      },
    ],
    earnings,
    withdrawals: [
      {
        id: 1,
        lecturer_id: 1,
        bank_account_id: 1,
        bank_name: 'Guaranty Trust Bank (GTBank)',
        account_number_last4: '4821',
        amount: 35000,
        reference: 'WDR-20261015-AA01',
        status: 'paid',
        requested_at: monthsAgoIso(2, 15),
        paid_at: monthsAgoIso(2, 16),
        note: 'Settled by bursary',
      },
      {
        id: 2,
        lecturer_id: 1,
        bank_account_id: 1,
        bank_name: 'Guaranty Trust Bank (GTBank)',
        account_number_last4: '4821',
        amount: 12000,
        reference: 'WDR-20261110-BB02',
        status: 'rejected',
        requested_at: monthsAgoIso(1, 10),
        paid_at: null,
        note: 'Returned to balance: bank verification window closed',
      },
    ],
    email_tokens: [
      {
        id: 1,
        lecturer_id: 2,
        purpose: 'set-password',
        token: 'demo_setup_2026',
        expires_at: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        used_at: null,
        attempts: 0,
        created_at: now.toISOString(),
      },
    ],
    audit_logs: [],
    activeLecturerId: null,
    nextEarningId: eId,
    nextWithdrawalId: 3,
    nextBankId: 2,
    nextTokenId: 2,
    nextLogId: 1,
  };
}

function loadState(): LecturerStoreState {
  try {
    const raw = localStorage.getItem(LECT_STORAGE_KEY);
    if (!raw) {
      const fresh = createSeedLecturerState();
      localStorage.setItem(LECT_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as LecturerStoreState;
  } catch {
    return createSeedLecturerState();
  }
}

function saveState(state: LecturerStoreState): void {
  try {
    localStorage.setItem(LECT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

// Sync successful student purchases from the shared dummy student store (idempotent by transaction_id!)
function syncStudentPurchases(state: LecturerStoreState): void {
  try {
    const rawStudent = localStorage.getItem(STUDENT_STORAGE_KEY);
    if (!rawStudent) return;
    const studentStore = JSON.parse(rawStudent) as {
      students?: Array<{ id: number; full_name: string; matric_no: string }>;
      transactions?: Array<{
        id: number;
        student_id: number;
        material_id: number;
        amount: number;
        material_amount?: number;
        reference: string;
        status: string;
        paid_at: string | null;
        created_at: string;
      }>;
    };
    const txs = studentStore.transactions || [];
    const students = studentStore.students || [];
    let changed = false;

    for (const tx of txs) {
      if (tx.status !== 'successful') continue;
      const mat = state.materials.find((m) => m.id === tx.material_id);
      if (!mat) continue;
      const uniqueTxKey = `student-tx-${tx.id}`;
      if (state.earnings.some((e) => e.transaction_id === uniqueTxKey)) continue;

      const buyer = students.find((s) => s.id === tx.student_id);
      const grossMaterialAmount =
        typeof tx.material_amount === 'number' && tx.material_amount > 0
          ? tx.material_amount
          : tx.amount;
      const liveChargePct = getPlatformChargePercent();
      const charge = Math.round((grossMaterialAmount * liveChargePct) / 100);
      state.earnings.push({
        id: state.nextEarningId++,
        lecturer_id: mat.lecturer_id,
        material_id: mat.id,
        transaction_id: uniqueTxKey,
        reference: tx.reference,
        student_name: buyer?.full_name || 'Student Buyer',
        student_matric: buyer?.matric_no || '—',
        gross: grossMaterialAmount,
        charge,
        net: grossMaterialAmount - charge,
        created_at: tx.paid_at || tx.created_at,
      });
      changed = true;
    }

    if (changed) saveState(state);
  } catch {
    // ignore parse errors
  }
}

function toPublicLecturer(l: MockLecturer): Lecturer {
  const { password: _p, failed_login_attempts: _a, locked_until: _l, ...rest } = l;
  return rest;
}

function toPublicBank(b: MockBankAccount): BankAccount {
  return {
    id: b.id,
    bank_code: b.bank_code,
    bank_name: b.bank_name,
    account_number_last4: b.account_number.slice(-4),
    account_name: b.account_name,
    active: b.active,
    updated_at: b.updated_at,
  };
}

function makeError(message: string, status: number, fieldErrors?: Record<string, string>) {
  return { message, status, fieldErrors };
}

function delay(ms = 120): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function requireLecturer(state: LecturerStoreState): MockLecturer {
  const lect = state.lecturers.find((l) => l.id === state.activeLecturerId);
  if (!lect) throw makeError('Please log in to the lecturer portal to continue.', 401);
  if (!lect.active) {
    state.activeLecturerId = null;
    saveState(state);
    throw makeError('This lecturer account has been deactivated. Contact the administrator.', 403);
  }
  return lect;
}

function computeTotals(state: LecturerStoreState, lecturerId: number) {
  const myEarnings = state.earnings.filter((e) => e.lecturer_id === lecturerId);
  const myWithdrawals = state.withdrawals.filter((w) => w.lecturer_id === lecturerId);

  const total_sales = myEarnings.reduce((sum, e) => sum + e.gross, 0);
  const total_earned = myEarnings.reduce((sum, e) => sum + e.net, 0);
  const total_withdrawn = myWithdrawals
    .filter((w) => w.status === 'paid')
    .reduce((sum, w) => sum + w.amount, 0);
  const pending_withdrawal = myWithdrawals
    .filter((w) => w.status === 'pending')
    .reduce((sum, w) => sum + w.amount, 0);
  const available_balance = Math.max(0, total_earned - total_withdrawn - pending_withdrawal);

  return {
    total_sales,
    total_earned,
    total_withdrawn,
    pending_withdrawal,
    available_balance,
    copies_sold: myEarnings.length,
  };
}

function buildLast12MonthsPoints(
  records: Array<{ created_at: string; value: number }>
): MonthlyMetricPoint[] {
  const now = new Date();
  const buckets: Array<{ key: string; month: string; label: string; value: number }> = [];

  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const month = d.toLocaleString('en-NG', { month: 'short' });
    const label = d.toLocaleString('en-NG', { month: 'short', year: 'numeric' });
    buckets.push({ key, month, label, value: 0 });
  }

  for (const rec of records) {
    const d = new Date(rec.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const bucket = buckets.find((b) => b.key === key);
    if (bucket) bucket.value += rec.value;
  }

  return buckets.map(({ month, label, value }) => ({ month, label, value }));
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

function buildLedger(state: LecturerStoreState, lecturerId: number): LecturerTransactionRecord[] {
  const myEarnings = state.earnings.filter((e) => e.lecturer_id === lecturerId);
  const myWithdrawals = state.withdrawals.filter((w) => w.lecturer_id === lecturerId);

  const rawEvents: Array<{
    sortTime: number;
    id: string;
    date: string;
    type: 'sale' | 'withdrawal';
    description: string;
    student_name: string | null;
    student_matric: string | null;
    amount: number;
    reference: string;
    status: LecturerTransactionRecord['status'];
    affectsBalance: boolean;
  }> = [];

  for (const e of myEarnings) {
    const mat = state.materials.find((m) => m.id === e.material_id);
    rawEvents.push({
      sortTime: new Date(e.created_at).getTime(),
      id: `sale-${e.id}`,
      date: e.created_at,
      type: 'sale',
      description: mat ? `${mat.course_code} · ${mat.title}` : 'Lecture material sale',
      student_name: e.student_name,
      student_matric: e.student_matric,
      amount: e.net,
      reference: e.reference,
      status: 'successful',
      affectsBalance: true,
    });
  }

  for (const w of myWithdrawals) {
    rawEvents.push({
      sortTime: new Date(w.requested_at).getTime(),
      id: `wdr-${w.id}`,
      date: w.requested_at,
      type: 'withdrawal',
      description: `${w.bank_name} •••• ${w.account_number_last4}`,
      student_name: null,
      student_matric: null,
      amount: -w.amount,
      reference: w.reference,
      status: w.status,
      // Rejected or failed withdrawals return money to the balance
      affectsBalance: w.status === 'paid' || w.status === 'pending',
    });
  }

  // Chronological pass to compute accurate running balance after each event
  rawEvents.sort((a, b) => a.sortTime - b.sortTime);
  let running = 0;
  const computed: LecturerTransactionRecord[] = rawEvents.map((ev) => {
    if (ev.affectsBalance) running += ev.amount;
    return {
      id: ev.id,
      date: ev.date,
      type: ev.type,
      description: ev.description,
      student_name: ev.student_name,
      student_matric: ev.student_matric,
      amount: ev.amount,
      reference: ev.reference,
      status: ev.status,
      balance_after: running,
    };
  });

  // Newest first for UI display
  return computed.reverse();
}

export async function lecturerMockRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  await delay();
  const method = (options.method || 'GET').toUpperCase();
  const body = typeof options.body === 'string' && options.body ? JSON.parse(options.body) : {};
  const url = new URL(path, 'http://local.mock');
  const pathname = url.pathname;
  const state = loadState();
  syncStudentPurchases(state);

  // Login (email + password)
  if (pathname === '/lecturer/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const lect = state.lecturers.find((l) => l.email.toLowerCase() === email);
    if (!lect) throw makeError('Incorrect email address or password.', 401);
    if (!lect.active) {
      throw makeError('This lecturer account has been deactivated. Contact the administrator.', 403);
    }

    if (lect.locked_until && new Date(lect.locked_until).getTime() > Date.now()) {
      throw makeError('Too many failed attempts. Login is locked for 5 minutes.', 429);
    }

    if (lect.password !== password) {
      lect.failed_login_attempts += 1;
      if (lect.failed_login_attempts >= 5) {
        lect.locked_until = new Date(Date.now() + 5 * 60 * 1000).toISOString();
        saveState(state);
        throw makeError('Too many failed attempts. Login has been locked for 5 minutes.', 429);
      }
      saveState(state);
      throw makeError(
        `Incorrect email address or password. ${5 - lect.failed_login_attempts} attempts remaining.`,
        401
      );
    }

    lect.failed_login_attempts = 0;
    lect.locked_until = null;
    state.activeLecturerId = lect.id;
    saveState(state);
    return { lecturer: toPublicLecturer(lect) } as T;
  }

  // Logout
  if (pathname === '/lecturer/auth/logout' && method === 'POST') {
    state.activeLecturerId = null;
    saveState(state);
    return { ok: true } as T;
  }

  // Set password (from emailed 24h single-use link, also verifies email!)
  if (pathname === '/lecturer/auth/set-password' && method === 'POST') {
    const token = String(body.token || '').trim();
    const password = String(body.password || '');
    const confirmPassword = String(body.confirm_password || '');
    const fieldErrors: Record<string, string> = {};
    if (password.length < 8) fieldErrors.password = 'Password must be at least 8 characters.';
    if (confirmPassword !== password) fieldErrors.confirm_password = 'Passwords do not match.';
    if (Object.keys(fieldErrors).length > 0) {
      throw makeError('Please fix the highlighted fields.', 400, fieldErrors);
    }

    const record = state.email_tokens.find((t) => t.purpose === 'set-password' && t.token === token);
    if (!record) throw makeError('This set-password link is invalid.', 400);
    if (record.used_at) throw makeError('This link has already been used.', 400);
    if (new Date(record.expires_at).getTime() <= Date.now()) {
      throw makeError('This link has expired. Ask the admin to resend it.', 400);
    }
    const lect = state.lecturers.find((l) => l.id === record.lecturer_id);
    if (!lect) throw makeError('Lecturer account not found.', 404);
    const now = new Date().toISOString();
    record.used_at = now;
    lect.password = password;
    lect.email_verified_at = now;
    lect.failed_login_attempts = 0;
    lect.locked_until = null;
    saveState(state);
    return { ok: true, message: 'Password saved and email verified. You can now log in.' } as T;
  }

  // Forgot password (email OTP, non-enumerating message)
  if (pathname === '/lecturer/auth/forgot-password' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const generic =
      'If that email address belongs to an active lecturer account, a 6-digit reset code has been sent.';
    if (!email) throw makeError('Enter your email address.', 400);
    const lect = state.lecturers.find((l) => l.email.toLowerCase() === email);
    if (!lect) return { ok: true, message: generic } as T;

    const now = new Date().toISOString();
    for (const t of state.email_tokens) {
      if (t.lecturer_id === lect.id && t.purpose === 'reset' && !t.used_at) t.used_at = now;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    state.email_tokens.push({
      id: state.nextTokenId++,
      lecturer_id: lect.id,
      purpose: 'reset',
      token: code,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      used_at: null,
      attempts: 0,
      created_at: now,
    });
    saveState(state);
    return {
      ok: true,
      message: generic,
      demo_email_preview: { to: lect.email, code },
    } as T;
  }

  // Reset password
  if (pathname === '/lecturer/auth/reset-password' && method === 'POST') {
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

    const lect = state.lecturers.find((l) => l.email.toLowerCase() === email);
    if (!lect) throw makeError('Invalid or expired reset code.', 400);
    const record = [...state.email_tokens]
      .reverse()
      .find((t) => t.lecturer_id === lect.id && t.purpose === 'reset' && !t.used_at);
    if (!record || new Date(record.expires_at).getTime() <= Date.now()) {
      throw makeError('This reset code has expired or was already used.', 400);
    }
    if (record.token !== code) {
      record.attempts += 1;
      if (record.attempts >= 5) record.used_at = new Date().toISOString();
      saveState(state);
      throw makeError('Incorrect one-time code.', 400, { code: 'The code entered does not match.' });
    }
    const now = new Date().toISOString();
    record.used_at = now;
    lect.password = newPassword;
    lect.email_verified_at = lect.email_verified_at || now;
    lect.failed_login_attempts = 0;
    lect.locked_until = null;
    saveState(state);
    return { ok: true, message: 'Password reset successfully. Your email is verified.' } as T;
  }

  // Confirm email verification token (for new email change or initial verify)
  if (pathname === '/lecturer/auth/verify-email' && method === 'POST') {
    const token = String(body.token || '').trim();
    const record = state.email_tokens.find((t) => t.purpose === 'verify-email' && t.token === token);
    if (!record || record.used_at || new Date(record.expires_at).getTime() <= Date.now()) {
      throw makeError('This verification link is invalid, expired, or already used.', 400);
    }
    const lect = state.lecturers.find((l) => l.id === record.lecturer_id);
    if (!lect) throw makeError('Account not found.', 404);
    const now = new Date().toISOString();
    if (record.pending_email) {
      lect.email = record.pending_email;
      lect.pending_email = null;
    }
    lect.email_verified_at = now;
    record.used_at = now;
    saveState(state);
    return {
      ok: true,
      message: 'Email address verified successfully.',
      lecturer: state.activeLecturerId === lect.id ? toPublicLecturer(lect) : undefined,
    } as T;
  }

  // Profile GET
  if (pathname === '/lecturer/profile' && method === 'GET') {
    return { lecturer: toPublicLecturer(requireLecturer(state)) } as T;
  }

  // Dashboard (period filter: 30d | 12m | all)
  if (pathname === '/lecturer/dashboard' && method === 'GET') {
    const lect = requireLecturer(state);
    const period = url.searchParams.get('period') || '12m';
    const totals = computeTotals(state, lect.id);
    const allMyEarnings = state.earnings.filter((e) => e.lecturer_id === lect.id);

    const cutoff =
      period === '30d'
        ? Date.now() - 30 * 24 * 60 * 60 * 1000
        : period === '12m'
        ? Date.now() - 365 * 24 * 60 * 60 * 1000
        : 0;
    const filteredEarnings = allMyEarnings.filter(
      (e) => new Date(e.created_at).getTime() >= cutoff
    );

    const monthly_earnings = buildLast12MonthsPoints(
      allMyEarnings.map((e) => ({ created_at: e.created_at, value: e.net }))
    );

    // Earnings by material: top 5 + Others
    const matMap = new Map<number, number>();
    for (const e of filteredEarnings) {
      matMap.set(e.material_id, (matMap.get(e.material_id) || 0) + e.net);
    }
    const sortedMats = [...matMap.entries()].sort((a, b) => b[1] - a[1]);
    const top5 = sortedMats.slice(0, 5).map(([id, value]) => {
      const m = state.materials.find((item) => item.id === id);
      return { name: m ? `${m.course_code} ${m.title}` : `Material ${id}`, value };
    });
    const othersSum = sortedMats.slice(5).reduce((sum, [, val]) => sum + val, 0);
    if (othersSum > 0) top5.push({ name: 'Others', value: othersSum });
    const earnings_by_material = buildPieSlices(top5);

    // Sales by type (copies sold)
    const typeCounts = new Map<MaterialType, number>();
    for (const e of filteredEarnings) {
      const m = state.materials.find((item) => item.id === e.material_id);
      if (m) typeCounts.set(m.type, (typeCounts.get(m.type) || 0) + 1);
    }
    const sales_by_type = buildPieSlices(
      (['Note', 'Textbook', 'Workbook', 'Manual'] as MaterialType[])
        .map((t) => ({ name: t, value: typeCounts.get(t) || 0 }))
        .filter((item) => item.value > 0)
    );

    const recent_sales = [...allMyEarnings]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5)
      .map((e) => {
        const m = state.materials.find((item) => item.id === e.material_id);
        return {
          id: e.id,
          student_name: e.student_name,
          matric_no: e.student_matric,
          material_title: m?.title || 'Material',
          course_code: m?.course_code || '—',
          amount: e.gross,
          net_earned: e.net,
          date: e.created_at,
        };
      });

    const data: LecturerDashboardData = {
      lecturer: toPublicLecturer(lect),
      platform_charge_percent: getPlatformChargePercent(),
      totals,
      monthly_earnings,
      earnings_by_material,
      sales_by_type,
      recent_sales,
    };
    return data as T;
  }

  // Materials list (own materials only!)
  if (pathname === '/lecturer/materials' && method === 'GET') {
    const lect = requireLecturer(state);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const typeFilter = url.searchParams.get('type') || 'All';

    const list: LecturerMaterialSummary[] = state.materials
      .filter((m) => m.lecturer_id === lect.id)
      .filter((m) => (typeFilter === 'All' ? true : m.type === typeFilter))
      .filter((m) =>
        !search
          ? true
          : m.title.toLowerCase().includes(search) || m.course_code.toLowerCase().includes(search)
      )
      .map((m) => {
        const sales = state.earnings.filter((e) => e.material_id === m.id);
        return {
          id: m.id,
          title: m.title,
          course_code: m.course_code,
          type: m.type,
          department_name: m.department_name,
          level: m.level,
          assignments: m.assignments,
          price: m.price,
          copies_sold: sales.length,
          total_sales: sales.reduce((sum, e) => sum + e.gross, 0),
          platform_charge: sales.reduce((sum, e) => sum + e.charge, 0),
          total_earned: sales.reduce((sum, e) => sum + e.net, 0),
          active: m.active,
        };
      });

    return { materials: list } as T;
  }

  // Single material accounting (strict ownership check!)
  const matDetailMatch = pathname.match(/^\/lecturer\/materials\/(\d+)$/);
  if (matDetailMatch && method === 'GET') {
    const lect = requireLecturer(state);
    const matId = Number(matDetailMatch[1]);
    const mat = state.materials.find((m) => m.id === matId);
    if (!mat) throw makeError('Material not found.', 404);
    if (mat.lecturer_id !== lect.id) {
      throw makeError('Access denied. You can only view accounting for your own materials.', 403);
    }

    const sales = state.earnings.filter((e) => e.material_id === mat.id);
    const buyers: LecturerBuyerRecord[] = [...sales]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((e) => ({
        id: e.id,
        student_name: e.student_name,
        matric_no: e.student_matric,
        purchased_at: e.created_at,
        amount_paid: e.gross,
        reference: e.reference,
      }));

    const detail: LecturerMaterialDetail = {
      id: mat.id,
      title: mat.title,
      course_code: mat.course_code,
      type: mat.type,
      department_name: mat.department_name,
      level: mat.level,
      assignments: mat.assignments,
      price: mat.price,
      active: mat.active,
      copies_sold: sales.length,
      total_sales: sales.reduce((sum, e) => sum + e.gross, 0),
      platform_charge: sales.reduce((sum, e) => sum + e.charge, 0),
      total_earned: sales.reduce((sum, e) => sum + e.net, 0),
      monthly_sales: buildLast12MonthsPoints(
        sales.map((e) => ({ created_at: e.created_at, value: 1 }))
      ),
      buyers,
    };
    return { material: detail } as T;
  }

  // Transactions ledger (running balance after)
  if (pathname === '/lecturer/transactions' && method === 'GET') {
    const lect = requireLecturer(state);
    const typeFilter = url.searchParams.get('type') || 'all';
    const fromDate = url.searchParams.get('from');
    const toDate = url.searchParams.get('to');

    let ledger = buildLedger(state, lect.id);
    if (typeFilter === 'sale' || typeFilter === 'withdrawal') {
      ledger = ledger.filter((row) => row.type === typeFilter);
    }
    if (fromDate) {
      const fromMs = new Date(`${fromDate}T00:00:00`).getTime();
      ledger = ledger.filter((row) => new Date(row.date).getTime() >= fromMs);
    }
    if (toDate) {
      const toMs = new Date(`${toDate}T23:59:59`).getTime();
      ledger = ledger.filter((row) => new Date(row.date).getTime() <= toMs);
    }
    return { transactions: ledger } as T;
  }

  // Banks list
  if (pathname === '/lecturer/banks' && method === 'GET') {
    requireLecturer(state);
    return { banks: NIGERIAN_BANKS } as T;
  }

  // Simulated Paystack/Flutterwave bank account name resolution
  if (pathname === '/lecturer/bank-account/resolve' && method === 'POST') {
    const lect = requireLecturer(state);
    const bankCode = String(body.bank_code || '');
    const accountNumber = String(body.account_number || '').replace(/\D/g, '');
    if (!NIGERIAN_BANKS.some((b) => b.code === bankCode)) {
      throw makeError('Select a bank from the list.', 400);
    }
    if (!/^\d{10}$/.test(accountNumber)) {
      throw makeError('Enter a valid 10-digit account number.', 400);
    }
    const cleanName = lect.full_name.replace(/^(Dr\.|Mr\.|Mrs\.|Engr\.|Prof\.)\s*/i, '').toUpperCase();
    return { account_name: cleanName } as T;
  }

  // Send OTP code required to save bank account changes
  if (pathname === '/lecturer/bank-account/send-otp' && method === 'POST') {
    const lect = requireLecturer(state);
    const now = new Date().toISOString();
    for (const t of state.email_tokens) {
      if (t.lecturer_id === lect.id && t.purpose === 'bank-otp' && !t.used_at) t.used_at = now;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    state.email_tokens.push({
      id: state.nextTokenId++,
      lecturer_id: lect.id,
      purpose: 'bank-otp',
      token: code,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      used_at: null,
      attempts: 0,
      created_at: now,
    });
    saveState(state);
    return {
      ok: true,
      message: `Verification code sent to ${lect.email}.`,
      demo_email_preview: { to: lect.email, code },
    } as T;
  }

  // Bank Account GET
  if (pathname === '/lecturer/bank-account' && method === 'GET') {
    const lect = requireLecturer(state);
    const acct = state.bank_accounts.find((b) => b.lecturer_id === lect.id && b.active);
    return { bank_account: acct ? toPublicBank(acct) : null } as T;
  }

  // Bank Account PUT (requires password + emailed OTP code + looked-up account name)
  if (pathname === '/lecturer/bank-account' && method === 'PUT') {
    const lect = requireLecturer(state);
    const bankCode = String(body.bank_code || '');
    const accountNumber = String(body.account_number || '').replace(/\D/g, '');
    const accountName = String(body.account_name || '').trim();
    const password = String(body.password || '');
    const otp = String(body.otp_code || '').trim();

    const bank = NIGERIAN_BANKS.find((b) => b.code === bankCode);
    const fieldErrors: Record<string, string> = {};
    if (!bank) fieldErrors.bank_code = 'Select a valid bank.';
    if (!/^\d{10}$/.test(accountNumber)) fieldErrors.account_number = 'Enter a 10-digit account number.';
    if (!accountName) fieldErrors.account_name = 'Look up your account name first.';
    if (password !== lect.password) fieldErrors.password = 'Incorrect password.';
    if (!/^\d{6}$/.test(otp)) fieldErrors.otp_code = 'Enter the 6-digit code sent to your email.';
    if (Object.keys(fieldErrors).length > 0) {
      throw makeError('Please fix the highlighted fields.', 400, fieldErrors);
    }

    const record = [...state.email_tokens]
      .reverse()
      .find((t) => t.lecturer_id === lect.id && t.purpose === 'bank-otp' && !t.used_at);
    if (!record || new Date(record.expires_at).getTime() <= Date.now() || record.token !== otp) {
      throw makeError('Invalid or expired email verification code.', 400, {
        otp_code: 'Enter a valid, unexpired 6-digit code.',
      });
    }

    const now = new Date().toISOString();
    record.used_at = now;
    // Only one active bank account at a time
    for (const b of state.bank_accounts) {
      if (b.lecturer_id === lect.id) b.active = false;
    }
    const next: MockBankAccount = {
      id: state.nextBankId++,
      lecturer_id: lect.id,
      bank_code: bank!.code,
      bank_name: bank!.name,
      account_number: accountNumber,
      account_name: accountName,
      active: true,
      updated_at: now,
    };
    state.bank_accounts.push(next);
    state.audit_logs.push({
      id: state.nextLogId++,
      lecturer_id: lect.id,
      action: 'bank_account_updated',
      detail: `${bank!.name} •••• ${accountNumber.slice(-4)}`,
      timestamp: now,
      ip_address: 'client-dummy',
    });
    saveState(state);
    return {
      bank_account: toPublicBank(next),
      message: 'Bank account saved. An alert email has been sent to your address.',
    } as T;
  }

  // Withdrawals GET
  if (pathname === '/lecturer/withdrawals' && method === 'GET') {
    const lect = requireLecturer(state);
    const totals = computeTotals(state, lect.id);
    const acct = state.bank_accounts.find((b) => b.lecturer_id === lect.id && b.active);
    const list: WithdrawalRecord[] = state.withdrawals
      .filter((w) => w.lecturer_id === lect.id)
      .sort((a, b) => new Date(b.requested_at).getTime() - new Date(a.requested_at).getTime())
      .map(({ lecturer_id: _l, bank_account_id: _b, ...rest }) => rest);

    return {
      totals,
      bank_account: acct ? toPublicBank(acct) : null,
      email_verified: Boolean(lect.email_verified_at),
      withdrawals: list,
    } as T;
  }

  // Request Withdrawal POST (requires verified email, bank account, <= balance, max 1 pending, password)
  if (pathname === '/lecturer/withdrawals' && method === 'POST') {
    const lect = requireLecturer(state);
    const amount = Number(body.amount);
    const password = String(body.password || '');

    if (!lect.email_verified_at) {
      throw makeError('Verify your email address before requesting a withdrawal.', 403);
    }
    const acct = state.bank_accounts.find((b) => b.lecturer_id === lect.id && b.active);
    if (!acct) {
      throw makeError('Add a bank account before requesting a withdrawal.', 400);
    }
    if (state.withdrawals.some((w) => w.lecturer_id === lect.id && w.status === 'pending')) {
      throw makeError('You already have a pending withdrawal request. Wait for it to be settled.', 409);
    }
    const totals = computeTotals(state, lect.id);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw makeError('Enter a valid withdrawal amount.', 400, {
        amount: 'Enter an amount greater than ₦0.',
      });
    }
    if (amount > totals.available_balance) {
      throw makeError('Amount exceeds your available balance.', 400, {
        amount: `Maximum available is ₦${totals.available_balance.toLocaleString('en-NG')}.`,
      });
    }
    if (password !== lect.password) {
      throw makeError('Incorrect password.', 401, { password: 'Incorrect password.' });
    }

    const now = new Date().toISOString();
    const ref = `WDR-${now.slice(0, 10).replace(/-/g, '')}-${Math.random().toString(16).slice(2, 6).toUpperCase()}`;
    const withdrawal: MockWithdrawal = {
      id: state.nextWithdrawalId++,
      lecturer_id: lect.id,
      bank_account_id: acct.id,
      bank_name: acct.bank_name,
      account_number_last4: acct.account_number.slice(-4),
      amount: Math.round(amount),
      reference: ref,
      status: 'pending',
      requested_at: now,
      paid_at: null,
      note: 'Awaiting admin approval and payout',
    };
    state.withdrawals.push(withdrawal);
    state.audit_logs.push({
      id: state.nextLogId++,
      lecturer_id: lect.id,
      action: 'withdrawal_requested',
      detail: `${ref} for ₦${withdrawal.amount.toLocaleString('en-NG')}`,
      timestamp: now,
      ip_address: 'client-dummy',
    });
    saveState(state);
    notifyAdminOfWithdrawal(withdrawal.id, lect.full_name, withdrawal.amount);
    return {
      withdrawal,
      totals: computeTotals(state, lect.id),
      message: 'Withdrawal request submitted and amount placed on hold.',
    } as T;
  }

  // Profile PUT (phone directly; email change requires current password + sends verification link)
  if (pathname === '/lecturer/profile' && method === 'PUT') {
    const lect = requireLecturer(state);
    const phone = typeof body.phone === 'string' ? body.phone.replace(/\s+/g, '') : lect.phone;
    const newEmail =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : lect.email.toLowerCase();
    const currentPassword = String(body.current_password || '');

    const fieldErrors: Record<string, string> = {};
    if (!/^\d{11}$/.test(phone)) fieldErrors.phone = 'Enter a valid 11-digit phone number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) fieldErrors.email = 'Enter a valid email address.';

    const emailChanged = newEmail !== lect.email.toLowerCase();
    if (emailChanged) {
      if (state.lecturers.some((l) => l.id !== lect.id && l.email.toLowerCase() === newEmail)) {
        fieldErrors.email = 'This email address is already in use.';
      }
      if (currentPassword !== lect.password) {
        fieldErrors.current_password = 'Enter your current password to change email.';
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      throw makeError('Please fix the highlighted fields.', 400, fieldErrors);
    }

    lect.phone = phone;
    let demoLink: string | undefined;
    if (emailChanged) {
      const now = new Date().toISOString();
      lect.pending_email = newEmail;
      const token = `lvrf_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      state.email_tokens.push({
        id: state.nextTokenId++,
        lecturer_id: lect.id,
        purpose: 'verify-email',
        token,
        pending_email: newEmail,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        used_at: null,
        attempts: 0,
        created_at: now,
      });
      demoLink = `/lect/verify-email?token=${encodeURIComponent(token)}`;
    }
    saveState(state);
    return {
      lecturer: toPublicLecturer(lect),
      demo_verification_link: demoLink,
      message: emailChanged
        ? `Phone updated. Tap the link sent to ${newEmail} to complete your email change.`
        : 'Profile changes saved.',
    } as T;
  }

  // Send verification link for current unverified lecturer email
  if (pathname === '/lecturer/email/send-verification' && method === 'POST') {
    const lect = requireLecturer(state);
    const targetEmail = lect.pending_email || lect.email;
    const now = new Date().toISOString();
    const token = `lvrf_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    state.email_tokens.push({
      id: state.nextTokenId++,
      lecturer_id: lect.id,
      purpose: 'verify-email',
      token,
      pending_email: lect.pending_email || undefined,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      used_at: null,
      attempts: 0,
      created_at: now,
    });
    saveState(state);
    return {
      ok: true,
      message: `Verification link sent to ${targetEmail}.`,
      demo_verification_link: `/lect/verify-email?token=${encodeURIComponent(token)}`,
    } as T;
  }

  // Password PUT
  if (pathname === '/lecturer/password' && method === 'PUT') {
    const lect = requireLecturer(state);
    const current = String(body.current_password || '');
    const next = String(body.new_password || '');
    const confirm = String(body.confirm_password || '');
    const fieldErrors: Record<string, string> = {};
    if (current !== lect.password) fieldErrors.current_password = 'Current password is incorrect.';
    if (next.length < 8) fieldErrors.new_password = 'New password must be at least 8 characters.';
    if (confirm !== next) fieldErrors.confirm_password = 'Passwords do not match.';
    if (Object.keys(fieldErrors).length > 0) {
      throw makeError('Please fix the highlighted fields.', 400, fieldErrors);
    }
    lect.password = next;
    lect.must_change_password = false;
    saveState(state);
    return {
      ok: true,
      message: 'Password updated. A security alert has been sent to your email.',
    } as T;
  }

  throw makeError('Lecturer endpoint not found.', 404);
}
