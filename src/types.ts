export type StudentLevel = 'ND1' | 'ND2' | 'HND1' | 'HND2';
export type MaterialType = 'Note' | 'Textbook' | 'Workbook' | 'Manual';
export type TransactionStatus = 'successful' | 'pending' | 'failed';
export type WithdrawalStatus = 'pending' | 'paid' | 'rejected' | 'failed';
export type BadgeStatus =
  | TransactionStatus
  | WithdrawalStatus
  | 'verified'
  | 'unverified'
  | 'active'
  | 'inactive';

export interface Department {
  id: number;
  name: string;
  code: string;
  active?: boolean;
}

export interface Student {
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
}

export interface MaterialAssignment {
  department_id: number;
  department_name: string;
  department_code?: string;
  levels: StudentLevel[];
}

export interface MaterialItem {
  id: number;
  title: string;
  course_code: string;
  type: MaterialType;
  department_name: string;
  level: StudentLevel;
  assignments?: MaterialAssignment[];
  lecturer_name: string;
  price: number;
  page_count: number;
  description?: string;
  owned: boolean;
  downloads_used?: number;
  max_downloads?: number;
  downloads_left: number | null;
  active?: boolean;
}

export interface OwnedMaterial {
  purchase_id: number;
  material_id: number;
  downloads_used: number;
  max_downloads: number;
  downloads_left: number;
  purchased_at: string;
  transaction_id: number;
  receipt_no: string | null;
  reference: string;
  title: string;
  course_code: string;
  type: MaterialType;
  level: StudentLevel;
  page_count: number;
  department_name: string;
  lecturer_name: string;
}

export interface TransactionRecord {
  id: number;
  reference: string;
  receipt_no: string | null;
  amount: number;
  material_amount?: number;
  platform_fee?: number;
  transaction_fee?: number;
  status: TransactionStatus;
  gateway_channel: string;
  created_at: string;
  paid_at: string | null;
  material_id: number;
  material_title: string;
  course_code: string;
  material_type?: MaterialType;
}

export interface ReceiptRecord {
  id: number;
  receipt_no: string;
  reference: string;
  amount: number;
  material_amount?: number;
  platform_fee?: number;
  transaction_fee?: number;
  status: TransactionStatus;
  gateway_channel: string;
  created_at: string;
  paid_at: string | null;
  student_name: string;
  matric_no: string;
  department_name: string;
  level: StudentLevel;
  material_id: number;
  material_title: string;
  course_code: string;
  material_type: MaterialType;
}

export interface HomeData {
  student: Student;
  summary: {
    owned_count: number;
    downloads_left: number;
    available_count: number;
  };
  newest_materials: MaterialItem[];
  recent_transactions: TransactionRecord[];
}
