import type {
  BadgeStatus,
  Department,
  MaterialAssignment,
  MaterialType,
  StudentLevel,
  TransactionStatus,
  WithdrawalStatus,
} from './types';

export type {
  BadgeStatus,
  Department,
  MaterialType,
  StudentLevel,
  TransactionStatus,
  WithdrawalStatus,
};

export interface Lecturer {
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
}

export interface NigerianBank {
  code: string;
  name: string;
}

export interface BankAccount {
  id: number;
  bank_code: string;
  bank_name: string;
  account_number_last4: string;
  account_name: string;
  active: boolean;
  updated_at: string;
}

export interface WithdrawalRecord {
  id: number;
  amount: number;
  reference: string;
  status: WithdrawalStatus;
  bank_name: string;
  account_number_last4: string;
  requested_at: string;
  paid_at: string | null;
  note: string | null;
}

export interface LecturerMaterialSummary {
  id: number;
  title: string;
  course_code: string;
  type: MaterialType;
  department_name: string;
  level: StudentLevel;
  assignments?: MaterialAssignment[];
  price: number;
  copies_sold: number;
  total_sales: number;
  platform_charge: number;
  total_earned: number;
  active: boolean;
}

export interface LecturerBuyerRecord {
  id: number;
  student_name: string;
  matric_no: string;
  purchased_at: string;
  amount_paid: number;
  reference: string;
}

export interface MonthlyMetricPoint {
  month: string; // e.g. "Jan", "Feb"
  label: string; // e.g. "Jan 2026"
  value: number;
}

export interface PieSlicePoint {
  name: string;
  value: number;
  percentage: number;
  color: string;
}

export interface LecturerMaterialDetail extends LecturerMaterialSummary {
  monthly_sales: MonthlyMetricPoint[];
  buyers: LecturerBuyerRecord[];
}

export interface LecturerTransactionRecord {
  id: string;
  date: string;
  type: 'sale' | 'withdrawal';
  description: string; // material title or masked bank account
  student_name: string | null;
  student_matric: string | null;
  amount: number; // positive for sale, negative for withdrawal hold/paid
  reference: string;
  status: TransactionStatus | WithdrawalStatus;
  balance_after: number;
}

export interface LecturerDashboardData {
  lecturer: Lecturer;
  platform_charge_percent: number;
  totals: {
    total_sales: number;
    total_earned: number;
    total_withdrawn: number;
    pending_withdrawal: number;
    available_balance: number;
    copies_sold: number;
  };
  monthly_earnings: MonthlyMetricPoint[]; // Last 12 months
  earnings_by_material: PieSlicePoint[]; // Top 5 + Others (filtered by period)
  sales_by_type: PieSlicePoint[]; // Note, Textbook, Workbook, Manual (filtered by period)
  recent_sales: Array<{
    id: number;
    student_name: string;
    matric_no: string;
    material_title: string;
    course_code: string;
    amount: number;
    net_earned: number;
    date: string;
  }>;
}
