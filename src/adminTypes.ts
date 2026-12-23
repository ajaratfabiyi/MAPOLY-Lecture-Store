import type { MonthlyMetricPoint, PieSlicePoint } from './lecturerTypes';
import type { Department, MaterialAssignment, MaterialType, Student, StudentLevel, TransactionStatus, WithdrawalStatus } from './types';

export interface AdminUser {
  id: number;
  full_name: string;
  email: string;
  created_at: string;
}

export interface AdminNotification {
  id: number;
  admin_id: number;
  withdrawal_id: number;
  title: string;
  message: string;
  read_at: string | null;
  created_at: string;
}

export interface AuditLogRecord {
  id: number;
  admin_id: number;
  admin_name: string;
  action: string;
  record: string;
  old_value: string;
  new_value: string;
  time: string;
  ip_address: string;
}

export interface AdminStudentSummary extends Student {
  active: boolean;
  purchases_count: number;
  total_spent: number;
}

export interface AdminStudentDetail extends Student {
  active: boolean;
  purchases: Array<{
    id: number;
    material_id: number;
    course_code: string;
    material_title: string;
    type: MaterialType;
    downloads_used: number;
    max_downloads: number;
    purchased_at: string;
  }>;
  transactions: Array<{
    id: number;
    material_title: string;
    course_code: string;
    amount: number;
    reference: string;
    receipt_no: string | null;
    status: TransactionStatus;
    created_at: string;
    paid_at: string | null;
  }>;
}

export interface AdminLecturerSummary {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  department_id: number;
  department_name: string;
  active: boolean;
  must_change_password: boolean;
  has_bank_account: boolean;
  bank_name: string | null;
  account_number_last4: string | null;
  materials_count: number;
  total_sales: number;
  total_earned: number;
  total_withdrawn: number;
  pending_withdrawal: number;
  available_balance: number;
  created_at: string;
}

export interface AdminLecturerDetail extends AdminLecturerSummary {
  email_verified_at: string | null;
  bank_account: {
    bank_code: string;
    bank_name: string;
    account_number: string; // Full account number shown ONLY on lecturer details & withdrawal details
    account_name: string;
    updated_at: string;
  } | null;
  materials: Array<{
    id: number;
    title: string;
    course_code: string;
    type: MaterialType;
    department_name: string;
    level: StudentLevel;
    price: number;
    copies_sold: number;
    total_sales: number;
    platform_charge: number;
    total_earned: number;
    active: boolean;
  }>;
  withdrawals: AdminWithdrawalRecord[];
  sales_history: Array<{
    id: number;
    material_title: string;
    course_code: string;
    student_name: string;
    student_matric: string;
    gross: number;
    charge: number;
    net: number;
    reference: string;
    date: string;
  }>;
}

export interface AdminMaterialItem {
  id: number;
  title: string;
  course_code: string;
  type: MaterialType;
  lecturer_id: number;
  lecturer_name: string;
  department_id: number;
  department_name: string;
  level: StudentLevel;
  assignments: MaterialAssignment[];
  cohort_summary: string;
  price: number;
  page_count: number;
  description: string;
  file_name: string;
  active: boolean;
  copies_sold: number;
  total_sales: number;
  platform_charge: number;
  lecturer_earnings: number;
  created_at: string;
  updated_at: string;
}

export interface AdminWithdrawalRecord {
  id: number;
  lecturer_id: number;
  lecturer_name: string;
  lecturer_email: string;
  bank_name: string;
  account_name: string;
  account_number_last4: string;
  account_number_full?: string; // Returned only on detail endpoint
  amount: number;
  reference: string;
  payment_reference: string | null;
  status: WithdrawalStatus;
  requested_at: string;
  paid_at: string | null;
  processed_by: string | null;
  processed_at: string | null;
  note: string | null;
}

export interface AdminDashboardData {
  totals: {
    total_sales: number;
    platform_charge: number;
    platform_fees_collected?: number;
    lecturers_earnings: number;
    total_paid_out: number;
    pending_withdrawals_amount: number;
    pending_withdrawals_count: number;
    unpaid_balance: number;
    students_count: number;
    lecturers_count: number;
    materials_count: number;
    copies_sold: number;
  };
  platform_charge_percent: number;
  platform_fee_naira?: number;
  sales_last_12_months: MonthlyMetricPoint[];
  sales_by_department: PieSlicePoint[];
  sales_by_type: PieSlicePoint[];
  top_materials: Array<{
    id: number;
    name: string;
    course_code: string;
    sales: number;
    copies: number;
  }>;
  recent_sales: Array<{
    id: string;
    student_name: string;
    matric_no: string;
    material_title: string;
    course_code: string;
    department_name: string;
    amount: number;
    date: string;
  }>;
  pending_withdrawals: AdminWithdrawalRecord[];
}

export interface AdminAccountingData {
  store: {
    total_sales: number;
    platform_charge: number;
    lecturers_earnings: number;
    total_paid: number;
    total_pending: number;
    unpaid_balance: number;
    copies_sold: number;
  };
  lecturers: Array<{
    id: number;
    full_name: string;
    department_name: string;
    materials_count: number;
    total_sales: number;
    platform_charge: number;
    total_earned: number;
    total_withdrawn: number;
    pending_withdrawal: number;
    available_balance: number;
  }>;
  materials: Array<{
    id: number;
    title: string;
    course_code: string;
    type: MaterialType;
    department_name: string;
    level: StudentLevel;
    lecturer_name: string;
    copies_sold: number;
    total_sales: number;
    platform_charge: number;
    lecturer_earnings: number;
  }>;
  transactions: Array<{
    id: string;
    date: string;
    kind: 'sale' | 'withdrawal';
    description: string;
    department_name: string;
    level: string;
    party: string;
    amount: number;
    reference: string;
    status: TransactionStatus | WithdrawalStatus;
  }>;
}

export interface AdminMaterialAccountingDetail {
  material: AdminMaterialItem;
  buyers: Array<{
    id: number;
    student_name: string;
    matric_no: string;
    gross: number;
    charge: number;
    net: number;
    reference: string;
    date: string;
  }>;
}

export interface AdminDepartment extends Department {
  active: boolean;
  students_count: number;
  materials_count: number;
}
