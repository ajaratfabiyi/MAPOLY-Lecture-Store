import type {
  Department,
  HomeData,
  MaterialItem,
  MaterialType,
  OwnedMaterial,
  ReceiptRecord,
  Student,
  StudentLevel,
  TransactionRecord,
  TransactionStatus,
} from './types';
import { generateReceiptBlob, generateWatermarkedMaterialBlob } from './mockPdf';
import { calculateCheckoutFees } from './fees';

const STORAGE_KEY = 'mapoly_dummy_store_v2';

interface MockStudent extends Student {
  password: string;
  failed_login_attempts: number;
  locked_until: string | null;
}

interface MockEmailToken {
  id: number;
  student_id: number;
  purpose: 'verify' | 'reset';
  token: string;
  expires_at: string;
  used_at: string | null;
  attempts: number;
  created_at: string;
}

interface MockMaterial extends Omit<MaterialItem, 'owned' | 'downloads_left'> {
  department_id: number;
}

function materialMatchesStudent(
  mat: MockMaterial,
  departmentId: number,
  level: StudentLevel
): boolean {
  if (Array.isArray(mat.assignments) && mat.assignments.length > 0) {
    return mat.assignments.some(
      (a) => a.department_id === departmentId && a.levels.includes(level)
    );
  }
  return mat.department_id === departmentId && mat.level === level;
}

function formatMaterialCohorts(mat: MockMaterial): string {
  if (Array.isArray(mat.assignments) && mat.assignments.length > 0) {
    return mat.assignments
      .map((a) => `${a.department_name} (${a.levels.join(', ')})`)
      .join('; ');
  }
  return `${mat.department_name} (${mat.level})`;
}

interface MockTransaction {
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
}

interface MockPurchase {
  id: number;
  student_id: number;
  material_id: number;
  transaction_id: number;
  downloads_used: number;
  max_downloads: number;
  created_at: string;
}

interface MockState {
  departments: Department[];
  students: MockStudent[];
  email_tokens: MockEmailToken[];
  materials: MockMaterial[];
  transactions: MockTransaction[];
  purchases: MockPurchase[];
  activeStudentId: number | null;
  nextStudentId: number;
  nextEmailTokenId: number;
  nextTxId: number;
  nextPurchaseId: number;
}

const DEFAULT_DEPARTMENTS: Department[] = [
  { id: 3, name: 'Accountancy', code: 'ACC' },
  { id: 5, name: 'Business Administration', code: 'BAM' },
  { id: 1, name: 'Computer Science', code: 'COM' },
  { id: 4, name: 'Electrical/Electronic Engineering', code: 'EEE' },
  { id: 2, name: 'Mass Communication', code: 'MAC' },
];

const DEFAULT_MATERIALS: MockMaterial[] = [
  {
    id: 1,
    title: 'Web Technology & Frontend Development',
    course_code: 'COM 225',
    type: 'Textbook',
    department_id: 1,
    department_name: 'Computer Science',
    level: 'ND2',
    lecturer_name: 'Dr. Tunde Bakare',
    price: 3500,
    page_count: 142,
    description:
      'Comprehensive guide covering HTML5 semantics, responsive CSS Grid/Flexbox, JavaScript ES6 fundamentals, accessibility, and practical client-side architecture for ND2 examinations.',
  },
  {
    id: 2,
    title: 'Database Design & SQL Practice',
    course_code: 'COM 212',
    type: 'Workbook',
    department_id: 1,
    department_name: 'Computer Science',
    level: 'ND2',
    lecturer_name: 'Mrs. Folake Adeyemi',
    price: 2500,
    page_count: 96,
    description:
      'Structured problem sets on entity-relationship modeling, normalization (1NF through BCNF), relational algebra, and hands-on SQL query exercises with marking guides.',
  },
  {
    id: 3,
    title: 'Data Structures & Algorithms Lecture Notes',
    course_code: 'COM 211',
    type: 'Note',
    department_id: 1,
    department_name: 'Computer Science',
    level: 'ND2',
    lecturer_name: 'Mr. Seyi Olawale',
    price: 1800,
    page_count: 64,
    description:
      'Concise semester lecture notes explaining arrays, linked lists, stacks, queues, binary search trees, sorting complexity, and worked pseudocode examples.',
  },
  {
    id: 4,
    title: 'Operating Systems Practical Lab Manual',
    course_code: 'COM 214',
    type: 'Manual',
    department_id: 1,
    department_name: 'Computer Science',
    level: 'ND2',
    lecturer_name: 'Engr. Musa Ibrahim',
    price: 2200,
    page_count: 78,
    description:
      'Step-by-step laboratory manual covering Linux shell administration, process scheduling experiments, file permissions, memory paging, and bash automation tasks.',
  },
  {
    id: 5,
    title: 'Unified Modeling & System Analysis',
    course_code: 'COM 221',
    type: 'Note',
    department_id: 1,
    department_name: 'Computer Science',
    level: 'ND2',
    lecturer_name: 'Dr. Ngozi Eze',
    price: 2000,
    page_count: 58,
    description:
      'Focused study notes covering SDLC phases, feasibility studies, requirements elicitation, use-case modeling, DFDs, and system documentation standards.',
  },
  {
    id: 6,
    title: 'Computer Networking & Cabling Guide',
    course_code: 'COM 226',
    type: 'Manual',
    department_id: 1,
    department_name: 'Computer Science',
    level: 'ND2',
    lecturer_name: 'Engr. Damilola Akin',
    price: 2800,
    page_count: 84,
    description:
      'Hands-on workshop guide covering OSI/TCP-IP layers, IPv4 subnetting worksheets, RJ45 crimping standards, switch configuration, and diagnostic troubleshooting.',
  },
  {
    id: 7,
    title: 'Introduction to Computing Foundations',
    course_code: 'COM 111',
    type: 'Textbook',
    department_id: 1,
    department_name: 'Computer Science',
    level: 'ND1',
    lecturer_name: 'Mr. Seyi Olawale',
    price: 3000,
    page_count: 118,
    description:
      'Core introductory textbook covering computer history, hardware architecture, number systems, Boolean logic, and office productivity fundamentals for ND1.',
  },
  {
    id: 8,
    title: 'Digital Logic & Gate Circuits',
    course_code: 'COM 112',
    type: 'Workbook',
    department_id: 1,
    department_name: 'Computer Science',
    level: 'ND1',
    lecturer_name: 'Mrs. Folake Adeyemi',
    price: 1900,
    page_count: 68,
    description:
      'Practice workbook covering truth tables, Karnaugh maps, combinational logic gates, flip-flops, and binary adders.',
  },
  {
    id: 9,
    title: 'Advanced Software Engineering Principles',
    course_code: 'COM 311',
    type: 'Textbook',
    department_id: 1,
    department_name: 'Computer Science',
    level: 'HND1',
    lecturer_name: 'Dr. Tunde Bakare',
    price: 4200,
    page_count: 164,
    description:
      'HND1 textbook covering agile delivery, architectural design patterns, automated testing strategies, software metrics, and DevOps quality gates.',
  },
  {
    id: 10,
    title: 'News Writing & Reporting Essentials',
    course_code: 'MAC 211',
    type: 'Textbook',
    department_id: 2,
    department_name: 'Mass Communication',
    level: 'ND2',
    lecturer_name: 'Dr. Bisi Olatunji',
    price: 3200,
    page_count: 132,
    description:
      'Essential textbook on inverted pyramid writing, newsroom ethics, investigative interviewing, beat reporting, and editorial accuracy.',
  },
  {
    id: 11,
    title: 'Broadcast Studio Operations Manual',
    course_code: 'MAC 214',
    type: 'Manual',
    department_id: 2,
    department_name: 'Mass Communication',
    level: 'ND2',
    lecturer_name: 'Mr. Kehinde Alabi',
    price: 2600,
    page_count: 72,
    description:
      'Practical radio and television studio manual covering microphone placement, sound console routing, camera framing, and cue sheet discipline.',
  },
  {
    id: 12,
    title: 'Photojournalism Field Workbook',
    course_code: 'MAC 223',
    type: 'Workbook',
    department_id: 2,
    department_name: 'Mass Communication',
    level: 'ND2',
    lecturer_name: 'Mrs. Amina Yusuf',
    price: 2100,
    page_count: 60,
    description:
      'Hands-on composition assignments, caption writing exercises, exposure triangles, and visual storytelling checklists.',
  },
  {
    id: 13,
    title: 'Mass Media Law & Ethics Summary',
    course_code: 'MAC 225',
    type: 'Note',
    department_id: 2,
    department_name: 'Mass Communication',
    level: 'ND2',
    lecturer_name: 'Dr. Bisi Olatunji',
    price: 1700,
    page_count: 48,
    description:
      'Exam-focused lecture notes covering Nigerian press regulations, copyright, libel defenses, privacy, and broadcasting codes.',
  },
  {
    id: 14,
    title: 'Cost Accounting Principles & Exercises',
    course_code: 'ACC 212',
    type: 'Workbook',
    department_id: 3,
    department_name: 'Accountancy',
    level: 'ND2',
    lecturer_name: 'Mr. Oluwafemi Ajayi',
    price: 2700,
    page_count: 102,
    description:
      'Worked accounting workbook covering material costing, labour overhead absorption, job costing, process costing, and variance analysis.',
  },
  {
    id: 15,
    title: 'Electrical Circuit Theory & Lab Guide',
    course_code: 'EEE 211',
    type: 'Manual',
    department_id: 4,
    department_name: 'Electrical/Electronic Engineering',
    level: 'ND2',
    lecturer_name: 'Engr. Chukwuma Nwosu',
    price: 2900,
    page_count: 92,
    description:
      'Comprehensive circuit laboratory manual covering Thevenin/Norton theorems, AC impedance, resonance measurements, and oscilloscope safety.',
  },
  {
    id: 16,
    title: 'Principles of Management Lecture Notes',
    course_code: 'BAM 211',
    type: 'Note',
    department_id: 5,
    department_name: 'Business Administration',
    level: 'ND2',
    lecturer_name: 'Mrs. Yetunde Balogun',
    price: 1600,
    page_count: 52,
    description:
      'Concise semester notes covering planning, organizing, leadership theories, motivation frameworks, and organizational control.',
  },
];

function createSeedState(): MockState {
  const twoDaysAgo = new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString();
  const twelveHoursAgo = new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString();
  return {
    departments: DEFAULT_DEPARTMENTS,
    students: [
      {
        id: 1,
        full_name: 'Adewale Ogunleye',
        phone: '08034567891',
        email: 'adewale.ogunleye@mapoly.edu.ng',
        email_verified_at: null,
        matric_no: '23/69/0142',
        department_id: 1,
        department_name: 'Computer Science',
        department_code: 'COM',
        level: 'ND2',
        created_at: twoDaysAgo,
        password: 'Password123',
        failed_login_attempts: 0,
        locked_until: null,
      },
      {
        id: 2,
        full_name: 'Chidinma Okafor',
        phone: '08091234567',
        email: 'chidinma.okafor@mapoly.edu.ng',
        email_verified_at: twoDaysAgo,
        matric_no: '23/45/0289',
        department_id: 2,
        department_name: 'Mass Communication',
        department_code: 'MAC',
        level: 'ND2',
        created_at: twoDaysAgo,
        password: 'Password123',
        failed_login_attempts: 0,
        locked_until: null,
      },
    ],
    email_tokens: [],
    materials: DEFAULT_MATERIALS,
    transactions: [
      {
        id: 1,
        student_id: 1,
        material_id: 3,
        amount: 1800,
        reference: 'MAP-20261221-DEMO01',
        receipt_no: 'RCT-2026-00001',
        status: 'successful',
        gateway_channel: 'Paystack Transfer',
        created_at: twoDaysAgo,
        paid_at: twoDaysAgo,
      },
      {
        id: 2,
        student_id: 1,
        material_id: 1,
        amount: 3500,
        reference: 'MAP-20261222-DEMO02',
        receipt_no: null,
        status: 'failed',
        gateway_channel: 'Paystack Card',
        created_at: twelveHoursAgo,
        paid_at: null,
      },
    ],
    purchases: [
      {
        id: 1,
        student_id: 1,
        material_id: 3,
        transaction_id: 1,
        downloads_used: 1,
        max_downloads: 3,
        created_at: twoDaysAgo,
      },
    ],
    activeStudentId: null,
    nextStudentId: 3,
    nextEmailTokenId: 1,
    nextTxId: 3,
    nextPurchaseId: 2,
  };
}

function loadState(): MockState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as MockState;
  } catch {
    return createSeedState();
  }
}

function saveState(state: MockState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function toPublicStudent(s: MockStudent): Student {
  const { password: _p, failed_login_attempts: _a, locked_until: _l, ...rest } = s;
  return rest;
}

function makeError(message: string, status: number, fieldErrors?: Record<string, string>) {
  return { message, status, fieldErrors };
}

function delay(ms = 140): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeReference(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = Math.random().toString(16).slice(2, 10).toUpperCase();
  return `MAP-${datePart}-${randPart}`;
}

function makeReceiptNo(id: number): string {
  return `RCT-${new Date().getFullYear()}-${String(id).padStart(5, '0')}`;
}

function requireMockStudent(state: MockState): MockStudent {
  const student = state.students.find((s) => s.id === state.activeStudentId);
  if (!student) throw makeError('Please log in to continue.', 401);
  if (student.active === false) {
    state.activeStudentId = null;
    saveState(state);
    throw makeError('This account has been deactivated. Contact the administrator.', 403);
  }
  return student;
}

function settleMockTx(
  state: MockState,
  tx: MockTransaction,
  outcome: 'successful' | 'failed',
  channel?: string
) {
  if (outcome === 'successful') {
    const paidAt = new Date().toISOString();
    if (!tx.receipt_no) tx.receipt_no = makeReceiptNo(tx.id);
    tx.status = 'successful';
    tx.paid_at = paidAt;
    if (channel) tx.gateway_channel = channel;

    const exists = state.purchases.some(
      (p) => p.student_id === tx.student_id && p.material_id === tx.material_id
    );
    if (!exists) {
      state.purchases.push({
        id: state.nextPurchaseId++,
        student_id: tx.student_id,
        material_id: tx.material_id,
        transaction_id: tx.id,
        downloads_used: 0,
        max_downloads: 3,
        created_at: paidAt,
      });
    }
  } else if (tx.status === 'pending') {
    tx.status = 'failed';
    if (channel) tx.gateway_channel = channel;
  }
  saveState(state);
}

export async function mockRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  await delay();
  const method = (options.method || 'GET').toUpperCase();
  const body =
    typeof options.body === 'string' && options.body ? JSON.parse(options.body) : {};
  const url = new URL(path, 'http://local.mock');
  const pathname = url.pathname;
  const state = loadState();

  // Departments (only active departments for registration)
  if (pathname === '/departments' && method === 'GET') {
    return { departments: state.departments.filter((d) => d.active !== false) } as T;
  }

  // Register (8 fields including required unique email)
  if (pathname === '/auth/register' && method === 'POST') {
    const fullName = String(body.full_name || '').trim();
    const phone = String(body.phone || '').replace(/\s+/g, '');
    const email = String(body.email || '').trim().toLowerCase();
    const matricNo = String(body.matric_no || '').trim().toUpperCase();
    const level = String(body.level || '').trim().toUpperCase() as StudentLevel;
    const departmentId = Number(body.department_id);
    const password = String(body.password || '');
    const confirmPassword = String(body.confirm_password || '');

    const fieldErrors: Record<string, string> = {};
    if (fullName.length < 3) fieldErrors.full_name = 'Enter your full name (at least 3 characters).';
    if (!/^\d{11}$/.test(phone)) fieldErrors.phone = 'Enter a valid 11-digit phone number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fieldErrors.email = 'Enter a valid email address.';
    }
    if (matricNo.length < 5) fieldErrors.matric_no = 'Enter your valid matric number.';
    if (!['ND1', 'ND2', 'HND1', 'HND2'].includes(level)) fieldErrors.level = 'Select a valid level.';
    const dept = state.departments.find((d) => d.id === departmentId);
    if (!dept) fieldErrors.department_id = 'Select your department.';
    if (password.length < 8) fieldErrors.password = 'Password must be at least 8 characters.';
    if (confirmPassword !== password) fieldErrors.confirm_password = 'Passwords do not match.';
    if (Object.keys(fieldErrors).length > 0) {
      throw makeError('Please correct the highlighted fields.', 400, fieldErrors);
    }
    if (state.students.some((s) => s.phone === phone)) {
      throw makeError('An account with this phone number already exists.', 409, {
        phone: 'This phone number is already registered.',
      });
    }
    if (state.students.some((s) => s.email.toLowerCase() === email)) {
      throw makeError('An account with this email address already exists.', 409, {
        email: 'This email address is already registered.',
      });
    }
    if (state.students.some((s) => s.matric_no === matricNo)) {
      throw makeError('An account with this matric number already exists.', 409, {
        matric_no: 'This matric number is already registered.',
      });
    }

    const now = new Date().toISOString();
    const newStudent: MockStudent = {
      id: state.nextStudentId++,
      full_name: fullName,
      phone,
      email,
      email_verified_at: null,
      matric_no: matricNo,
      department_id: dept!.id,
      department_name: dept!.name,
      department_code: dept!.code,
      level,
      created_at: now,
      password,
      failed_login_attempts: 0,
      locked_until: null,
    };
    state.students.push(newStudent);
    state.activeStudentId = newStudent.id;

    // Issue 24-hour single-use email verification token
    const verifyToken = `vrf_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    state.email_tokens.push({
      id: state.nextEmailTokenId++,
      student_id: newStudent.id,
      purpose: 'verify',
      token: verifyToken,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      used_at: null,
      attempts: 0,
      created_at: now,
    });
    saveState(state);

    return {
      student: toPublicStudent(newStudent),
      demo_verification_link: `/verify-email?token=${encodeURIComponent(verifyToken)}`,
    } as T;
  }

  // Login
  if (pathname === '/auth/login' && method === 'POST') {
    const matricNo = String(body.matric_no || '').trim().toUpperCase();
    const password = String(body.password || '');
    const student = state.students.find((s) => s.matric_no === matricNo);
    if (!student) throw makeError('Incorrect matric number or password.', 401);
    if (student.active === false) {
      throw makeError('This account has been deactivated. Contact the administrator.', 403);
    }

    if (student.locked_until && new Date(student.locked_until).getTime() > Date.now()) {
      throw makeError('Too many failed attempts. Login is temporarily locked for 5 minutes.', 429);
    }

    if (student.password !== password) {
      student.failed_login_attempts += 1;
      if (student.failed_login_attempts >= 5) {
        student.locked_until = new Date(Date.now() + 5 * 60 * 1000).toISOString();
        saveState(state);
        throw makeError('Too many failed attempts. Login has been locked for 5 minutes.', 429);
      }
      saveState(state);
      const remaining = 5 - student.failed_login_attempts;
      throw makeError(
        `Incorrect matric number or password. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        401
      );
    }

    student.failed_login_attempts = 0;
    student.locked_until = null;
    state.activeStudentId = student.id;
    saveState(state);
    return { student: toPublicStudent(student) } as T;
  }

  // Logout
  if (pathname === '/auth/logout' && method === 'POST') {
    state.activeStudentId = null;
    saveState(state);
    return { ok: true } as T;
  }

  // Me
  if (pathname === '/auth/me' && method === 'GET') {
    return { student: toPublicStudent(requireMockStudent(state)) } as T;
  }

  // Send new email verification link (24h expiry, single-use, light rate limit)
  if (pathname === '/me/email/send-verification' && method === 'POST') {
    const student = requireMockStudent(state);
    if (student.email_verified_at) {
      return { ok: true, message: 'Your email address is already verified.' } as T;
    }

    const recent = [...state.email_tokens]
      .reverse()
      .find((t) => t.student_id === student.id && t.purpose === 'verify');
    if (recent && Date.now() - new Date(recent.created_at).getTime() < 20 * 1000) {
      throw makeError('Please wait a few seconds before requesting another verification link.', 429);
    }

    const now = new Date().toISOString();
    // Mark prior unused verification tokens as used
    for (const tok of state.email_tokens) {
      if (tok.student_id === student.id && tok.purpose === 'verify' && !tok.used_at) {
        tok.used_at = now;
      }
    }

    const verifyToken = `vrf_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    state.email_tokens.push({
      id: state.nextEmailTokenId++,
      student_id: student.id,
      purpose: 'verify',
      token: verifyToken,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      used_at: null,
      attempts: 0,
      created_at: now,
    });
    saveState(state);

    return {
      ok: true,
      message: `Verification link sent to ${student.email}.`,
      expires_in_hours: 24,
      demo_verification_link: `/verify-email?token=${encodeURIComponent(verifyToken)}`,
    } as T;
  }

  // Confirm email verification token (24h expiry, single-use)
  if (pathname === '/auth/verify-email' && method === 'POST') {
    const token = String(body.token || '').trim();
    if (!token) throw makeError('Verification link is invalid.', 400);

    const record = state.email_tokens.find((t) => t.purpose === 'verify' && t.token === token);
    if (!record) throw makeError('This verification link is invalid.', 400);
    if (record.used_at) {
      throw makeError('This verification link has already been used.', 400);
    }
    if (new Date(record.expires_at).getTime() <= Date.now()) {
      throw makeError('This verification link has expired. Request a new one from Profile.', 400);
    }

    const student = state.students.find((s) => s.id === record.student_id);
    if (!student) throw makeError('Account not found.', 404);

    const now = new Date().toISOString();
    record.used_at = now;
    student.email_verified_at = now;
    saveState(state);

    return {
      ok: true,
      message: 'Your email address has been verified.',
      student: state.activeStudentId === student.id ? toPublicStudent(student) : undefined,
    } as T;
  }

  // Forgot password: ALWAYS return same message whether or not matric number exists
  if (pathname === '/auth/forgot-password' && method === 'POST') {
    const matricNo = String(body.matric_no || '').trim().toUpperCase();
    const genericMessage =
      'If that matric number is registered, a 6-digit reset code has been sent to the email address on file.';

    if (!matricNo) {
      throw makeError('Enter your matric number.', 400);
    }

    const student = state.students.find((s) => s.matric_no === matricNo);
    if (!student) {
      return { ok: true, message: genericMessage, expires_in_minutes: 10 } as T;
    }

    const recent = [...state.email_tokens]
      .reverse()
      .find((t) => t.student_id === student.id && t.purpose === 'reset');
    if (recent && Date.now() - new Date(recent.created_at).getTime() < 20 * 1000) {
      return { ok: true, message: genericMessage, expires_in_minutes: 10 } as T;
    }

    const now = new Date().toISOString();
    for (const tok of state.email_tokens) {
      if (tok.student_id === student.id && tok.purpose === 'reset' && !tok.used_at) {
        tok.used_at = now;
      }
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    state.email_tokens.push({
      id: state.nextEmailTokenId++,
      student_id: student.id,
      purpose: 'reset',
      token: code,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      used_at: null,
      attempts: 0,
      created_at: now,
    });
    saveState(state);

    const [localPart, domainPart] = student.email.split('@');
    const maskedEmail = `${localPart.slice(0, 2)}***@${domainPart || ''}`;

    return {
      ok: true,
      message: genericMessage,
      expires_in_minutes: 10,
      demo_email_preview: {
        to: maskedEmail,
        code,
      },
    } as T;
  }

  // Reset password: 10m expiry, single-use, max 5 attempts, auto-verifies email!
  if (pathname === '/auth/reset-password' && method === 'POST') {
    const matricNo = String(body.matric_no || '').trim().toUpperCase();
    const code = String(body.code || '').trim();
    const newPassword = String(body.new_password || '');
    const confirmPassword = String(body.confirm_password || '');

    const fieldErrors: Record<string, string> = {};
    if (!matricNo) fieldErrors.matric_no = 'Enter your matric number.';
    if (!/^\d{6}$/.test(code)) fieldErrors.code = 'Enter the 6-digit one-time code.';
    if (newPassword.length < 8) {
      fieldErrors.new_password = 'New password must be at least 8 characters.';
    }
    if (confirmPassword !== newPassword) {
      fieldErrors.confirm_password = 'Passwords do not match.';
    }
    if (Object.keys(fieldErrors).length > 0) {
      throw makeError('Please check your reset details.', 400, fieldErrors);
    }

    const student = state.students.find((s) => s.matric_no === matricNo);
    if (!student) {
      throw makeError('Invalid or expired reset code. Please request a new code.', 400);
    }

    const record = [...state.email_tokens]
      .reverse()
      .find((t) => t.student_id === student.id && t.purpose === 'reset' && !t.used_at);

    if (!record || new Date(record.expires_at).getTime() <= Date.now()) {
      throw makeError('This reset code has expired or was already used. Please request a new code.', 400);
    }

    if (record.attempts >= 5) {
      record.used_at = new Date().toISOString();
      saveState(state);
      throw makeError('Too many wrong attempts. This code is no longer valid. Request a new code.', 429);
    }

    if (record.token !== code) {
      record.attempts += 1;
      const left = 5 - record.attempts;
      if (left <= 0) {
        record.used_at = new Date().toISOString();
      }
      saveState(state);
      throw makeError(
        left > 0
          ? `Incorrect one-time code. ${left} attempt${left === 1 ? '' : 's'} remaining.`
          : 'Too many wrong attempts. Please request a new reset code.',
        400,
        { code: 'The code entered does not match.' }
      );
    }

    const now = new Date().toISOString();
    record.used_at = now;
    student.password = newPassword;
    student.failed_login_attempts = 0;
    student.locked_until = null;
    // Successful reset also marks the student's email as verified
    if (!student.email_verified_at) {
      student.email_verified_at = now;
    }
    saveState(state);
    return { ok: true, message: 'Password reset successfully. Your email is now verified.' } as T;
  }

  // Change password
  if (pathname === '/me/password' && method === 'PUT') {
    const student = requireMockStudent(state);
    const current = String(body.current_password || '');
    const next = String(body.new_password || '');
    const confirm = String(body.confirm_password || '');
    if (current !== student.password) {
      throw makeError('Current password is incorrect.', 400, {
        current_password: 'Current password is incorrect.',
      });
    }
    if (next.length < 8) {
      throw makeError('New password must be at least 8 characters.', 400, {
        new_password: 'New password must be at least 8 characters.',
      });
    }
    if (confirm !== next) {
      throw makeError('Passwords do not match.', 400, {
        confirm_password: 'Passwords do not match.',
      });
    }
    student.password = next;
    saveState(state);
    return { ok: true } as T;
  }

  // Home summary
  if (pathname === '/me/home' && method === 'GET') {
    const student = requireMockStudent(state);
    const myPurchases = state.purchases.filter((p) => p.student_id === student.id);
    const deptLevelMats = state.materials.filter(
      (m) => m.active !== false && materialMatchesStudent(m, student.department_id, student.level)
    );

    const newest: MaterialItem[] = [...deptLevelMats]
      .sort((a, b) => b.id - a.id)
      .slice(0, 3)
      .map((m) => {
        const p = myPurchases.find((item) => item.material_id === m.id);
        return {
          ...m,
          owned: Boolean(p),
          downloads_left: p ? p.max_downloads - p.downloads_used : null,
        };
      });

    const recentTx: TransactionRecord[] = state.transactions
      .filter((t) => t.student_id === student.id)
      .sort((a, b) => b.id - a.id)
      .slice(0, 3)
      .map((t) => {
        const mat = state.materials.find((m) => m.id === t.material_id)!;
        return {
          ...t,
          material_title: mat.title,
          course_code: mat.course_code,
          material_type: mat.type,
        };
      });

    const home: HomeData = {
      student: toPublicStudent(student),
      summary: {
        owned_count: myPurchases.length,
        downloads_left: myPurchases.reduce((sum, p) => sum + (p.max_downloads - p.downloads_used), 0),
        available_count: deptLevelMats.length,
      },
      newest_materials: newest,
      recent_transactions: recentTx,
    };
    return home as T;
  }

  // Materials list
  if (pathname === '/materials' && method === 'GET') {
    const student = requireMockStudent(state);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const type = (url.searchParams.get('type') || 'All') as 'All' | MaterialType;

    const list = state.materials
      .filter(
        (m) => m.active !== false && materialMatchesStudent(m, student.department_id, student.level)
      )
      .filter((m) => (type === 'All' ? true : m.type === type))
      .filter((m) =>
        !search
          ? true
          : m.title.toLowerCase().includes(search) ||
            m.course_code.toLowerCase().includes(search) ||
            m.lecturer_name.toLowerCase().includes(search)
      )
      .sort((a, b) => a.course_code.localeCompare(b.course_code))
      .map((m) => {
        const p = state.purchases.find(
          (item) => item.student_id === student.id && item.material_id === m.id
        );
        return {
          ...m,
          owned: Boolean(p),
          downloads_left: p ? p.max_downloads - p.downloads_used : null,
        };
      });

    return { materials: list } as T;
  }

  // Material detail
  const matDetailMatch = pathname.match(/^\/materials\/(\d+)$/);
  if (matDetailMatch && method === 'GET') {
    const student = requireMockStudent(state);
    const matId = Number(matDetailMatch[1]);
    const mat = state.materials.find((m) => m.id === matId);
    if (!mat) throw makeError('Material not found.', 404);
    const p = state.purchases.find(
      (item) => item.student_id === student.id && item.material_id === mat.id
    );
    const allowed = p || materialMatchesStudent(mat, student.department_id, student.level);
    if (!allowed) {
      throw makeError(
        `Access denied. This material is only available to ${formatMaterialCohorts(mat)} students.`,
        403
      );
    }
    return {
      material: {
        ...mat,
        owned: Boolean(p),
        downloads_used: p ? p.downloads_used : 0,
        max_downloads: p ? p.max_downloads : 3,
        downloads_left: p ? p.max_downloads - p.downloads_used : null,
      },
    } as T;
  }

  // Initiate payment
  if (pathname === '/payments/initiate' && method === 'POST') {
    const student = requireMockStudent(state);
    const matId = Number(body.material_id);
    const channel = String(body.gateway_channel || 'Paystack Transfer');
    const mat = state.materials.find((m) => m.id === matId);
    if (!mat) throw makeError('Material not found.', 404);
    if (mat.active === false) {
      throw makeError('This material is no longer available for purchase.', 403);
    }
    if (!materialMatchesStudent(mat, student.department_id, student.level)) {
      throw makeError(
        `You can only purchase materials assigned to ${student.department_name} (${student.level}).`,
        403
      );
    }
    if (state.purchases.some((p) => p.student_id === student.id && p.material_id === mat.id)) {
      throw makeError('You already own this material.', 409);
    }
    const fees = calculateCheckoutFees(mat.price);
    const tx: MockTransaction = {
      id: state.nextTxId++,
      student_id: student.id,
      material_id: mat.id,
      amount: fees.total_amount,
      material_amount: fees.material_amount,
      platform_fee: fees.platform_fee,
      transaction_fee: fees.transaction_fee,
      reference: makeReference(),
      receipt_no: null,
      status: 'pending',
      gateway_channel: channel,
      created_at: new Date().toISOString(),
      paid_at: null,
    };
    state.transactions.push(tx);
    saveState(state);
    return {
      transaction: {
        ...tx,
        material_title: mat.title,
        course_code: mat.course_code,
        department_name: mat.department_name,
        level: mat.level,
      },
    } as T;
  }

  // Simulated gateway completion
  if (pathname === '/payments/gateway/complete' && method === 'POST') {
    const student = requireMockStudent(state);
    const ref = String(body.reference || '').trim();
    const outcome = String(body.outcome || '');
    const channel = String(body.channel || 'Paystack Test');
    const tx = state.transactions.find((t) => t.reference === ref && t.student_id === student.id);
    if (!tx) throw makeError('Transaction not found.', 404);

    if (outcome === 'pending') {
      tx.gateway_channel = channel;
      saveState(state);
      // Auto-confirm after 3.5 seconds just like a delayed webhook
      setTimeout(() => {
        const latest = loadState();
        const latestTx = latest.transactions.find((t) => t.reference === ref);
        if (latestTx && latestTx.status === 'pending') {
          settleMockTx(latest, latestTx, 'successful', channel);
        }
      }, 3500);
      return {
        transaction: {
          id: tx.id,
          reference: tx.reference,
          amount: tx.amount,
          material_amount: tx.material_amount,
          platform_fee: tx.platform_fee,
          transaction_fee: tx.transaction_fee,
          status: 'pending',
          receipt_no: null,
          gateway_channel: channel,
        },
      } as T;
    }

    settleMockTx(state, tx, outcome === 'successful' ? 'successful' : 'failed', channel);
    return {
      transaction: {
        id: tx.id,
        reference: tx.reference,
        amount: tx.amount,
        material_amount: tx.material_amount,
        platform_fee: tx.platform_fee,
        transaction_fee: tx.transaction_fee,
        status: tx.status,
        receipt_no: tx.receipt_no,
        gateway_channel: tx.gateway_channel,
      },
    } as T;
  }

  // Poll transaction status by reference
  const txRefMatch = pathname.match(/^\/payments\/transactions\/([^/]+)$/);
  if (txRefMatch && method === 'GET') {
    const student = requireMockStudent(state);
    const ref = decodeURIComponent(txRefMatch[1]);
    const tx = state.transactions.find((t) => t.reference === ref && t.student_id === student.id);
    if (!tx) throw makeError('Transaction not found.', 404);
    const mat = state.materials.find((m) => m.id === tx.material_id)!;
    return {
      transaction: {
        ...tx,
        material_title: mat.title,
        course_code: mat.course_code,
        material_type: mat.type,
      },
    } as T;
  }

  // My Materials
  if (pathname === '/me/materials' && method === 'GET') {
    const student = requireMockStudent(state);
    const items: OwnedMaterial[] = state.purchases
      .filter((p) => p.student_id === student.id)
      .sort((a, b) => b.id - a.id)
      .map((p) => {
        const mat = state.materials.find((m) => m.id === p.material_id)!;
        const tx = state.transactions.find((t) => t.id === p.transaction_id)!;
        return {
          purchase_id: p.id,
          material_id: mat.id,
          downloads_used: p.downloads_used,
          max_downloads: p.max_downloads,
          downloads_left: Math.max(0, p.max_downloads - p.downloads_used),
          purchased_at: p.created_at,
          transaction_id: tx.id,
          receipt_no: tx.receipt_no,
          reference: tx.reference,
          title: mat.title,
          course_code: mat.course_code,
          type: mat.type,
          level: mat.level,
          page_count: mat.page_count,
          department_name: mat.department_name,
          lecturer_name: mat.lecturer_name,
        };
      });
    return { materials: items } as T;
  }

  // Transactions
  if (pathname === '/me/transactions' && method === 'GET') {
    const student = requireMockStudent(state);
    const list: TransactionRecord[] = state.transactions
      .filter((t) => t.student_id === student.id)
      .sort((a, b) => b.id - a.id)
      .map((t) => {
        const mat = state.materials.find((m) => m.id === t.material_id)!;
        return {
          ...t,
          material_title: mat.title,
          course_code: mat.course_code,
          material_type: mat.type,
        };
      });
    return { transactions: list } as T;
  }

  // Receipt JSON
  const receiptMatch = pathname.match(/^\/me\/receipts\/(\d+)$/);
  if (receiptMatch && method === 'GET') {
    const student = requireMockStudent(state);
    const txId = Number(receiptMatch[1]);
    const tx = state.transactions.find(
      (t) => t.id === txId && t.student_id === student.id && t.status === 'successful'
    );
    if (!tx) throw makeError('Receipt not found for a successful payment.', 404);
    const mat = state.materials.find((m) => m.id === tx.material_id)!;
    const receipt: ReceiptRecord = {
      id: tx.id,
      receipt_no: tx.receipt_no || makeReceiptNo(tx.id),
      reference: tx.reference,
      amount: tx.amount,
      material_amount: tx.material_amount,
      platform_fee: tx.platform_fee,
      transaction_fee: tx.transaction_fee,
      status: tx.status,
      gateway_channel: tx.gateway_channel,
      created_at: tx.created_at,
      paid_at: tx.paid_at,
      student_name: student.full_name,
      matric_no: student.matric_no,
      department_name: student.department_name,
      level: student.level,
      material_id: mat.id,
      material_title: mat.title,
      course_code: mat.course_code,
      material_type: mat.type,
    };
    return { receipt } as T;
  }

  throw makeError('Endpoint not found.', 404);
}

export async function mockDownloadFile(
  path: string,
  fallbackFilename: string
): Promise<{ blob: Blob; filename: string; downloadsRemaining?: number }> {
  await delay(220);
  const state = loadState();
  const student = requireMockStudent(state);

  const matDownloadMatch = path.match(/^\/me\/materials\/(\d+)\/download$/);
  if (matDownloadMatch) {
    const matId = Number(matDownloadMatch[1]);
    const purchase = state.purchases.find(
      (p) => p.student_id === student.id && p.material_id === matId
    );
    if (!purchase) throw makeError('You have not purchased this material.', 403);
    if (purchase.downloads_used >= purchase.max_downloads) {
      throw makeError('Download limit reached. You have used all 3 downloads for this material.', 403);
    }

    const mat = state.materials.find((m) => m.id === matId)!;
    const nextNumber = purchase.downloads_used + 1;
    const blob = await generateWatermarkedMaterialBlob({
      title: mat.title,
      courseCode: mat.course_code,
      type: mat.type,
      departmentName: mat.department_name,
      level: mat.level,
      lecturerName: mat.lecturer_name,
      pageCount: mat.page_count,
      description: mat.description || '',
      studentName: student.full_name,
      matricNo: student.matric_no,
      downloadNumber: nextNumber,
      maxDownloads: purchase.max_downloads,
    });

    purchase.downloads_used = nextNumber;
    saveState(state);

    const filename = `${mat.course_code}_${mat.title}`
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 60) + '.pdf';

    return {
      blob,
      filename,
      downloadsRemaining: purchase.max_downloads - nextNumber,
    };
  }

  const receiptPdfMatch = path.match(/^\/me\/receipts\/(\d+)\/pdf$/);
  if (receiptPdfMatch) {
    const txId = Number(receiptPdfMatch[1]);
    const tx = state.transactions.find(
      (t) => t.id === txId && t.student_id === student.id && t.status === 'successful'
    );
    if (!tx) throw makeError('Receipt not found.', 404);
    const mat = state.materials.find((m) => m.id === tx.material_id)!;
    const receiptNo = tx.receipt_no || makeReceiptNo(tx.id);
    const blob = await generateReceiptBlob({
      receiptNo,
      reference: tx.reference,
      status: tx.status,
      studentName: student.full_name,
      matricNo: student.matric_no,
      departmentName: student.department_name,
      level: student.level,
      materialTitle: mat.title,
      courseCode: mat.course_code,
      materialType: mat.type,
      amount: tx.amount,
      paidAt: tx.paid_at || tx.created_at,
      gatewayChannel: tx.gateway_channel,
    });
    return { blob, filename: `${receiptNo}.pdf` };
  }

  throw makeError('File not found.', 404);
}
