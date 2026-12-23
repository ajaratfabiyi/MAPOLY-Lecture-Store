import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  FileUp,
  KeyRound,
  Plus,
  Search,
  UserPlus,
} from 'lucide-react';
import { ApiError, apiRequest, formatDate, formatDateTime, formatNaira } from '../api';
import { readPdfPageCount } from '../adminExports';
import type {
  AdminLecturerDetail,
  AdminLecturerSummary,
  AdminMaterialItem,
  AdminStudentDetail,
  AdminStudentSummary,
} from '../adminTypes';
import type { Department, MaterialType, StudentLevel } from '../types';
import {
  Button,
  ConfirmModal,
  EmptyState,
  ErrorBanner,
  InputField,
  SelectField,
  StatusBadge,
} from '../components/ui';

const LEVELS: StudentLevel[] = ['ND1', 'ND2', 'HND1', 'HND2'];
const MATERIAL_TYPES: MaterialType[] = ['Note', 'Textbook', 'Workbook', 'Manual'];

// ===== SCREEN 3: STUDENTS =====
export function AdminStudentsPage({
  onOpenStudent,
  onSuccessToast,
}: {
  onOpenStudent: (id: number) => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [students, setStudents] = useState<AdminStudentSummary[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Promote modal
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [promoteDeptId, setPromoteDeptId] = useState('');
  const [promoteLevel, setPromoteLevel] = useState<'ND1' | 'ND2' | 'HND1'>('ND1');
  const [confirmPromoteOpen, setConfirmPromoteOpen] = useState(false);
  const [promoting, setPromoting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (deptFilter) params.set('department_id', deptFilter);
      if (levelFilter) params.set('level', levelFilter);
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiRequest<{
        students: AdminStudentSummary[];
        departments: Department[];
      }>(`/admin/students?${params.toString()}`);
      setStudents(res.students);
      setDepartments(res.departments);
      if (!promoteDeptId && res.departments[0]) {
        setPromoteDeptId(String(res.departments[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load students.');
    } finally {
      setLoading(false);
    }
  }, [search, deptFilter, levelFilter, statusFilter, promoteDeptId]);

  useEffect(() => {
    const t = setTimeout(load, 160);
    return () => clearTimeout(t);
  }, [load]);

  const targetLevel =
    promoteLevel === 'ND1' ? 'ND2' : promoteLevel === 'ND2' ? 'HND1' : 'HND2';
  const promoteDeptName =
    departments.find((d) => String(d.id) === promoteDeptId)?.name || 'selected department';

  async function handlePromote() {
    setPromoting(true);
    setError('');
    try {
      const res = await apiRequest<{ message: string }>('/admin/students/promote', {
        method: 'POST',
        body: JSON.stringify({
          department_id: Number(promoteDeptId),
          from_level: promoteLevel,
        }),
      });
      setConfirmPromoteOpen(false);
      setPromoteOpen(false);
      onSuccessToast(res.message);
      load();
    } catch (err) {
      setConfirmPromoteOpen(false);
      setError(err instanceof Error ? err.message : 'Promotion failed.');
    } finally {
      setPromoting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#17211C]">Students</h1>
          <p className="mt-1 text-[15px] text-[#5B6660]">
            Search, correct records, deactivate accounts, and promote cohorts by level.
          </p>
        </div>
        <Button variant="primary" onClick={() => setPromoteOpen(true)}>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          Promote department &amp; level
        </Button>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6660]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, matric, or email"
            aria-label="Search students"
            className="min-h-[44px] w-full rounded-[8px] border border-[#DCE3DE] bg-white pl-10 pr-3 text-[15px] text-[#17211C] focus:border-[#0F5132]"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          aria-label="Filter by department"
          className="min-h-[44px] rounded-[8px] border border-[#DCE3DE] bg-white px-3 text-[15px] text-[#17211C]"
        >
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d.id} value={String(d.id)}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          aria-label="Filter by level"
          className="min-h-[44px] rounded-[8px] border border-[#DCE3DE] bg-white px-3 text-[15px] text-[#17211C]"
        >
          <option value="">All levels</option>
          {LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="min-h-[44px] rounded-[8px] border border-[#DCE3DE] bg-white px-3 text-[15px] text-[#17211C]"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {loading ? (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-6 text-[14px] text-[#5B6660]">
          Loading students...
        </div>
      ) : students.length === 0 ? (
        <EmptyState
          message="No students match your current filters."
          actionLabel="Clear filters"
          onAction={() => {
            setSearch('');
            setDeptFilter('');
            setLevelFilter('');
            setStatusFilter('');
          }}
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-[12px] border border-[#DCE3DE] bg-white lg:block">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-[#DCE3DE] bg-[#F6F8F6] text-[12px] font-semibold uppercase tracking-wide text-[#5B6660]">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Matric no.</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Level</th>
                  <th className="px-4 py-3">Purchases</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3DE]">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F6F8F6]/60">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#17211C]">{s.full_name}</p>
                      <p className="text-[12px] text-[#5B6660]">{s.email}</p>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums">{s.matric_no}</td>
                    <td className="px-4 py-3.5">{s.department_name}</td>
                    <td className="px-4 py-3.5 font-medium">{s.level}</td>
                    <td className="px-4 py-3.5 tabular-nums">
                      {s.purchases_count} ({formatNaira(s.total_spent)})
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={s.active ? 'active' : 'inactive'} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button variant="secondary" onClick={() => onOpenStudent(s.id)}>
                        Manage
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile/Tablet cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {students.map((s) => (
              <article
                key={s.id}
                className="flex flex-col gap-3 rounded-[12px] border border-[#DCE3DE] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold text-[#17211C]">
                      {s.full_name}
                    </p>
                    <p className="text-[13px] text-[#5B6660] tabular-nums">{s.matric_no}</p>
                  </div>
                  <StatusBadge status={s.active ? 'active' : 'inactive'} />
                </div>
                <p className="text-[13px] text-[#5B6660]">
                  {s.department_name} · {s.level} · {s.purchases_count} purchased
                </p>
                <Button variant="secondary" fullWidth onClick={() => onOpenStudent(s.id)}>
                  View &amp; edit student
                </Button>
              </article>
            ))}
          </div>
        </>
      )}

      {/* Promote selection modal */}
      {promoteOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#17211C]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6">
            <h2 className="text-[18px] font-semibold text-[#17211C]">
              Promote whole department &amp; level
            </h2>
            <p className="mt-1 text-[14px] text-[#5B6660]">
              Every active student in the selected cohort moves up one level. Purchased materials
              remain safely in My Materials.
            </p>
            <div className="mt-4 space-y-4">
              <SelectField
                label="Department"
                value={promoteDeptId}
                onChange={(e) => setPromoteDeptId(e.target.value)}
                options={departments.map((d) => ({ value: String(d.id), label: d.name }))}
              />
              <SelectField
                label="Current level"
                value={promoteLevel}
                onChange={(e) => setPromoteLevel(e.target.value as 'ND1' | 'ND2' | 'HND1')}
                options={[
                  { value: 'ND1', label: 'ND1 → ND2' },
                  { value: 'ND2', label: 'ND2 → HND1' },
                  { value: 'HND1', label: 'HND1 → HND2' },
                ]}
              />
            </div>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => setPromoteOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setConfirmPromoteOpen(true)}>
                Promote to {targetLevel}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmPromoteOpen}
        title="Confirm cohort promotion"
        message={`Promote all active ${promoteLevel} students in ${promoteDeptName} to ${targetLevel}? This action is recorded in the audit log.`}
        confirmLabel={`Yes, promote to ${targetLevel}`}
        loading={promoting}
        onConfirm={handlePromote}
        onCancel={() => setConfirmPromoteOpen(false)}
      />
    </div>
  );
}

// ===== SCREEN 4: STUDENT DETAILS =====
export function AdminStudentDetailPage({
  studentId,
  onBack,
  onSuccessToast,
}: {
  studentId: number;
  onBack: () => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [student, setStudent] = useState<AdminStudentDetail | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    matric_no: '',
    department_id: '',
    level: 'ND1',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmToggle, setConfirmToggle] = useState(false);
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{
        student: AdminStudentDetail;
        departments: Department[];
      }>(`/admin/students/${studentId}`);
      setStudent(res.student);
      setDepartments(res.departments);
      setForm({
        full_name: res.student.full_name,
        phone: res.student.phone,
        email: res.student.email,
        matric_no: res.student.matric_no,
        department_id: String(res.student.department_id),
        level: res.student.level,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load student.');
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFieldErrors({});
    try {
      const res = await apiRequest<{ message: string }>(`/admin/students/${studentId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...form,
          department_id: Number(form.department_id),
        }),
      });
      onSuccessToast(res.message);
      load();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Could not save changes.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleResetEmail() {
    setError('');
    try {
      const res = await apiRequest<{ message: string }>(`/admin/students/${studentId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'send_reset' }),
      });
      onSuccessToast(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reset email.');
    }
  }

  async function handleToggleActive() {
    setToggling(true);
    try {
      const res = await apiRequest<{ message: string }>(`/admin/students/${studentId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'toggle_active' }),
      });
      setConfirmToggle(false);
      onSuccessToast(res.message);
      load();
    } catch (err) {
      setConfirmToggle(false);
      setError(err instanceof Error ? err.message : 'Could not update status.');
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-[#0F5132] hover:underline cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Students
      </button>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading || !student ? (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-6 text-[14px] text-[#5B6660]">
          Loading student record...
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[24px] font-bold text-[#17211C]">{student.full_name}</h1>
                <StatusBadge status={student.active ? 'active' : 'inactive'} />
                <StatusBadge status={student.email_verified_at ? 'verified' : 'unverified'} />
              </div>
              <p className="mt-1 text-[14px] text-[#5B6660] tabular-nums">
                {student.matric_no} · Joined {formatDate(student.created_at)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={handleResetEmail}>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Send reset email
              </Button>
              <Button
                variant={student.active ? 'danger' : 'primary'}
                onClick={() => setConfirmToggle(true)}
              >
                {student.active ? 'Deactivate' : 'Reactivate'}
              </Button>
            </div>
          </div>

          <form
            onSubmit={handleSave}
            className="grid grid-cols-1 gap-4 rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:grid-cols-2"
          >
            <h2 className="text-[16px] font-semibold text-[#17211C] sm:col-span-2">
              Edit student record
            </h2>
            <InputField
              label="Full name"
              value={form.full_name}
              onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
              error={fieldErrors.full_name}
              required
            />
            <InputField
              label="Matric number"
              value={form.matric_no}
              onChange={(e) => setForm((f) => ({ ...f, matric_no: e.target.value }))}
              error={fieldErrors.matric_no}
              required
            />
            <InputField
              label="Phone number"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              error={fieldErrors.phone}
              required
            />
            <InputField
              label="Email address"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              error={fieldErrors.email}
              required
            />
            <SelectField
              label="Department"
              value={form.department_id}
              onChange={(e) => setForm((f) => ({ ...f, department_id: e.target.value }))}
              options={departments.map((d) => ({ value: String(d.id), label: d.name }))}
              error={fieldErrors.department_id}
            />
            <SelectField
              label="Level"
              value={form.level}
              onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
              options={LEVELS.map((l) => ({ value: l, label: l }))}
            />
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" variant="primary" loading={saving}>
                Save changes
              </Button>
            </div>
          </form>

          {/* Purchases & downloads */}
          <section className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white">
            <div className="border-b border-[#DCE3DE] px-5 py-4">
              <h2 className="text-[16px] font-semibold text-[#17211C]">
                Purchases &amp; downloads ({student.purchases.length})
              </h2>
            </div>
            {student.purchases.length === 0 ? (
              <p className="p-5 text-[14px] text-[#5B6660]">No materials purchased yet.</p>
            ) : (
              <ul className="divide-y divide-[#DCE3DE]">
                {student.purchases.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-[14px] font-semibold text-[#17211C]">
                        {p.course_code} · {p.material_title}
                      </p>
                      <p className="text-[13px] text-[#5B6660]">
                        {p.type} · Purchased {formatDate(p.purchased_at)}
                      </p>
                    </div>
                    <span className="text-[13px] font-semibold text-[#0F5132] tabular-nums">
                      {p.downloads_used} / {p.max_downloads} downloads used
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Transactions */}
          <section className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white">
            <div className="border-b border-[#DCE3DE] px-5 py-4">
              <h2 className="text-[16px] font-semibold text-[#17211C]">
                Transactions ({student.transactions.length})
              </h2>
            </div>
            {student.transactions.length === 0 ? (
              <p className="p-5 text-[14px] text-[#5B6660]">No transactions yet.</p>
            ) : (
              <ul className="divide-y divide-[#DCE3DE]">
                {student.transactions.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-[#17211C]">
                        {tx.course_code} · {tx.material_title}
                      </p>
                      <p className="text-[12px] text-[#5B6660] tabular-nums break-all">
                        {tx.reference} · {formatDateTime(tx.paid_at || tx.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <StatusBadge status={tx.status} />
                      <span className="text-[14px] font-bold text-[#17211C] tabular-nums">
                        {formatNaira(tx.amount)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <ConfirmModal
            open={confirmToggle}
            title={student.active ? 'Deactivate student account?' : 'Reactivate student account?'}
            message={
              student.active
                ? `${student.full_name} will not be able to log in until reactivated. Existing purchases and receipts remain saved.`
                : `${student.full_name} will regain full access to their account.`
            }
            confirmLabel={student.active ? 'Deactivate account' : 'Reactivate account'}
            loading={toggling}
            onConfirm={handleToggleActive}
            onCancel={() => setConfirmToggle(false)}
          />
        </>
      )}
    </div>
  );
}

// ===== SCREEN 5: LECTURERS =====
export function AdminLecturersPage({
  onAddLecturer,
  onOpenLecturer,
}: {
  onAddLecturer: () => void;
  onOpenLecturer: (id: number) => void;
}) {
  const [lecturers, setLecturers] = useState<AdminLecturerSummary[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest<{ lecturers: AdminLecturerSummary[] }>(
        `/admin/lecturers?${params.toString()}`
      );
      setLecturers(res.lecturers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load lecturers.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(load, 160);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#17211C]">Lecturers</h1>
          <p className="mt-1 text-[15px] text-[#5B6660]">
            Add accounts, inspect earnings and balances. Bank accounts stay masked in list views.
          </p>
        </div>
        <Button variant="primary" onClick={onAddLecturer}>
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Add lecturer
        </Button>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6660]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, or department"
          aria-label="Search lecturers"
          className="min-h-[44px] w-full rounded-[8px] border border-[#DCE3DE] bg-white pl-10 pr-3 text-[15px] text-[#17211C] focus:border-[#0F5132]"
        />
      </div>

      {loading ? (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-6 text-[14px] text-[#5B6660]">
          Loading lecturers...
        </div>
      ) : lecturers.length === 0 ? (
        <EmptyState
          message="No lecturers found."
          actionLabel="Add lecturer"
          onAction={onAddLecturer}
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-[12px] border border-[#DCE3DE] bg-white lg:block">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-[#DCE3DE] bg-[#F6F8F6] text-[12px] font-semibold uppercase tracking-wide text-[#5B6660]">
                <tr>
                  <th className="px-4 py-3">Lecturer</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Bank account</th>
                  <th className="px-4 py-3">Earned</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3DE]">
                {lecturers.map((l) => (
                  <tr key={l.id} className="hover:bg-[#F6F8F6]/60">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#17211C]">{l.full_name}</p>
                      <p className="text-[12px] text-[#5B6660]">{l.email}</p>
                    </td>
                    <td className="px-4 py-3.5">{l.department_name}</td>
                    <td className="px-4 py-3.5 tabular-nums">
                      {l.has_bank_account
                        ? `${l.bank_name} •••• ${l.account_number_last4}`
                        : 'Not added'}
                    </td>
                    <td className="px-4 py-3.5 font-medium tabular-nums">
                      {formatNaira(l.total_earned)}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-[#0F5132] tabular-nums">
                      {formatNaira(l.available_balance)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={l.active ? 'active' : 'inactive'} />
                      {l.must_change_password && (
                        <p className="mt-0.5 text-[11px] font-medium text-[#9A5B00]">
                          Temp password
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button variant="secondary" onClick={() => onOpenLecturer(l.id)}>
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {lecturers.map((l) => (
              <article
                key={l.id}
                className="flex flex-col gap-3 rounded-[12px] border border-[#DCE3DE] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold text-[#17211C]">
                      {l.full_name}
                    </p>
                    <p className="truncate text-[13px] text-[#5B6660]">{l.department_name}</p>
                  </div>
                  <StatusBadge status={l.active ? 'active' : 'inactive'} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-[13px]">
                  <div>
                    <span className="text-[#5B6660]">Earned</span>
                    <p className="font-semibold text-[#17211C] tabular-nums">
                      {formatNaira(l.total_earned)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#5B6660]">Balance</span>
                    <p className="font-bold text-[#0F5132] tabular-nums">
                      {formatNaira(l.available_balance)}
                    </p>
                  </div>
                </div>
                <p className="text-[12px] text-[#5B6660] tabular-nums">
                  {l.has_bank_account
                    ? `${l.bank_name} •••• ${l.account_number_last4}`
                    : 'No bank account added yet'}
                </p>
                <Button variant="secondary" fullWidth onClick={() => onOpenLecturer(l.id)}>
                  View details &amp; bank
                </Button>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ===== SCREEN 6: ADD LECTURER =====
export function AdminAddLecturerPage({
  onBack,
  onCreated,
}: {
  onBack: () => void;
  onCreated: (id: number, message: string) => void;
}) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    apiRequest<{ departments: Department[] }>('/admin/lecturers')
      .then((res) => {
        setDepartments(res.departments);
        if (res.departments[0]) setDepartmentId(String(res.departments[0].id));
      })
      .catch(() => {
        // ignore
      });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setFieldErrors({});
    try {
      const res = await apiRequest<{ id: number; message: string }>('/admin/lecturers', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName,
          email,
          department_id: Number(departmentId),
          password,
        }),
      });
      setPassword('');
      onCreated(res.id, res.message);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Could not create lecturer account.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-[#0F5132] hover:underline cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Lecturers
      </button>

      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">Add lecturer</h1>
        <p className="mt-1 text-[15px] text-[#5B6660]">
          The temporary password is never displayed again after saving. The lecturer must change it
          on first login.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6"
      >
        {error && <ErrorBanner message={error} />}
        <InputField
          label="Full name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Dr. Adebayo Ogunleye"
          error={fieldErrors.full_name}
          required
        />
        <InputField
          label="Email address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@mapoly.edu.ng"
          error={fieldErrors.email}
          required
        />
        <SelectField
          label="Department"
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          options={departments.map((d) => ({ value: String(d.id), label: d.name }))}
        />
        <InputField
          label="Temporary password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint="At least 8 characters. Share securely with the lecturer."
          error={fieldErrors.password}
          required
        />
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onBack}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={loading}>
            Create lecturer account
          </Button>
        </div>
      </form>
    </div>
  );
}

// ===== SCREEN 7: LECTURER DETAILS (Full Bank Account Shown Here) =====
export function AdminLecturerDetailPage({
  lecturerId,
  onBack,
  onSuccessToast,
}: {
  lecturerId: number;
  onBack: () => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [lecturer, setLecturer] = useState<AdminLecturerDetail | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resettingPw, setResettingPw] = useState(false);
  const [confirmToggle, setConfirmToggle] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ lecturer: AdminLecturerDetail }>(
        `/admin/lecturers/${lecturerId}`
      );
      setLecturer(res.lecturer);
      setFullName(res.lecturer.full_name);
      setEmail(res.lecturer.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load lecturer.');
    } finally {
      setLoading(false);
    }
  }, [lecturerId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFieldErrors({});
    try {
      const res = await apiRequest<{ message: string }>(`/admin/lecturers/${lecturerId}`, {
        method: 'PATCH',
        body: JSON.stringify({ full_name: fullName, email }),
      });
      onSuccessToast(res.message);
      load();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Could not update lecturer.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSetTempPassword(e: React.FormEvent) {
    e.preventDefault();
    setResettingPw(true);
    setError('');
    setFieldErrors({});
    try {
      const res = await apiRequest<{ message: string }>(`/admin/lecturers/${lecturerId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'reset_password', temporary_password: tempPassword }),
      });
      setTempPassword('');
      onSuccessToast(res.message);
      load();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Could not save temporary password.');
      }
    } finally {
      setResettingPw(false);
    }
  }

  async function handleToggleActive() {
    setToggling(true);
    try {
      const res = await apiRequest<{ message: string }>(`/admin/lecturers/${lecturerId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'toggle_active' }),
      });
      setConfirmToggle(false);
      onSuccessToast(res.message);
      load();
    } catch (err) {
      setConfirmToggle(false);
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-[#0F5132] hover:underline cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Lecturers
      </button>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading || !lecturer ? (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-6 text-[14px] text-[#5B6660]">
          Loading lecturer record...
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[24px] font-bold text-[#17211C]">{lecturer.full_name}</h1>
                <StatusBadge status={lecturer.active ? 'active' : 'inactive'} />
                {lecturer.must_change_password && (
                  <span className="text-[12px] font-semibold text-[#9A5B00]">
                    Must change password on next login
                  </span>
                )}
              </div>
              <p className="mt-1 text-[14px] text-[#5B6660]">
                {lecturer.department_name} · {lecturer.email}
              </p>
            </div>
            <Button
              variant={lecturer.active ? 'danger' : 'primary'}
              onClick={() => setConfirmToggle(true)}
            >
              {lecturer.active ? 'Deactivate' : 'Reactivate'}
            </Button>
          </div>

          {/* Accounting Totals */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-4">
              <p className="text-[13px] text-[#5B6660]">Total sales</p>
              <p className="mt-1 text-[20px] font-bold text-[#17211C] tabular-nums">
                {formatNaira(lecturer.total_sales)}
              </p>
            </div>
            <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-4">
              <p className="text-[13px] text-[#5B6660]">Total earned</p>
              <p className="mt-1 text-[20px] font-bold text-[#17211C] tabular-nums">
                {formatNaira(lecturer.total_earned)}
              </p>
            </div>
            <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-4">
              <p className="text-[13px] text-[#5B6660]">Withdrawn</p>
              <p className="mt-1 text-[20px] font-bold text-[#1B7F4B] tabular-nums">
                {formatNaira(lecturer.total_withdrawn)}
              </p>
            </div>
            <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-4">
              <p className="text-[13px] text-[#5B6660]">Available balance</p>
              <p className="mt-1 text-[20px] font-bold text-[#0F5132] tabular-nums">
                {formatNaira(lecturer.available_balance)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Edit name/email */}
            <form
              onSubmit={handleSaveProfile}
              className="space-y-4 rounded-[12px] border border-[#DCE3DE] bg-white p-5"
            >
              <h2 className="text-[16px] font-semibold text-[#17211C]">Edit account info</h2>
              <InputField
                label="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={fieldErrors.full_name}
                required
              />
              <InputField
                label="Email address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
                required
              />
              <Button type="submit" variant="primary" loading={saving}>
                Save changes
              </Button>
            </form>

            {/* Full Bank Account Details (restricted to Lecturer Details & Withdrawal Details) */}
            <div className="space-y-4">
              <div className="rounded-[12px] border border-[#0F5132]/30 bg-white p-5">
                <h2 className="text-[16px] font-semibold text-[#17211C]">
                  Payout bank account (full details)
                </h2>
                <p className="mt-1 text-[12px] text-[#5B6660]">
                  Visible only to administrators on this detail screen and withdrawal review.
                </p>
                {lecturer.bank_account ? (
                  <dl className="mt-4 divide-y divide-[#DCE3DE] text-[14px]">
                    <div className="flex justify-between gap-2 py-2.5">
                      <dt className="text-[#5B6660]">Bank name</dt>
                      <dd className="font-semibold text-[#17211C]">{lecturer.bank_account.bank_name}</dd>
                    </div>
                    <div className="flex justify-between gap-2 py-2.5">
                      <dt className="text-[#5B6660]">Account number</dt>
                      <dd className="font-bold tracking-wider text-[#0F5132] tabular-nums">
                        {lecturer.bank_account.account_number}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 py-2.5">
                      <dt className="text-[#5B6660]">Account name</dt>
                      <dd className="font-semibold text-[#17211C]">{lecturer.bank_account.account_name}</dd>
                    </div>
                    <div className="flex justify-between gap-2 py-2.5">
                      <dt className="text-[#5B6660]">Updated</dt>
                      <dd className="text-[#5B6660]">{formatDate(lecturer.bank_account.updated_at)}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-3 text-[14px] text-[#5B6660]">
                    This lecturer has not saved a payout bank account yet.
                  </p>
                )}
              </div>

              <form
                onSubmit={handleSetTempPassword}
                className="space-y-3 rounded-[12px] border border-[#DCE3DE] bg-white p-5"
              >
                <h2 className="text-[16px] font-semibold text-[#17211C]">Set new temporary password</h2>
                <InputField
                  label="Temporary password"
                  type="password"
                  value={tempPassword}
                  onChange={(e) => setTempPassword(e.target.value)}
                  hint="Lecturer will be forced to change it at next login."
                  error={fieldErrors.temporary_password}
                  required
                />
                <Button type="submit" variant="secondary" loading={resettingPw}>
                  Save temporary password
                </Button>
              </form>
            </div>
          </div>

          {/* Assigned Materials */}
          <section className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white">
            <div className="border-b border-[#DCE3DE] px-5 py-4">
              <h2 className="text-[16px] font-semibold text-[#17211C]">
                Materials ({lecturer.materials.length})
              </h2>
            </div>
            {lecturer.materials.length === 0 ? (
              <p className="p-5 text-[14px] text-[#5B6660]">No materials assigned yet.</p>
            ) : (
              <ul className="divide-y divide-[#DCE3DE]">
                {lecturer.materials.map((m) => (
                  <li
                    key={m.id}
                    className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-[14px] font-semibold text-[#17211C]">
                        {m.course_code} · {m.title}
                      </p>
                      <p className="text-[13px] text-[#5B6660]">
                        {m.department_name} · {m.level} · {m.copies_sold} sold
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <StatusBadge status={m.active ? 'active' : 'inactive'} />
                      <span className="text-[14px] font-bold text-[#17211C] tabular-nums">
                        {formatNaira(m.total_earned)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Sales History */}
          <section className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white">
            <div className="border-b border-[#DCE3DE] px-5 py-4">
              <h2 className="text-[16px] font-semibold text-[#17211C]">
                Sales history ({lecturer.sales_history.length})
              </h2>
            </div>
            {lecturer.sales_history.length === 0 ? (
              <p className="p-5 text-[14px] text-[#5B6660]">No sales recorded yet.</p>
            ) : (
              <ul className="divide-y divide-[#DCE3DE]">
                {lecturer.sales_history.slice(0, 15).map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-[14px] font-medium text-[#17211C]">
                        {s.course_code} · {s.student_name} ({s.student_matric})
                      </p>
                      <p className="text-[12px] text-[#5B6660] tabular-nums">
                        {s.reference} · {formatDateTime(s.date)}
                      </p>
                    </div>
                    <span className="text-[14px] font-semibold text-[#0F5132] tabular-nums">
                      Net {formatNaira(s.net)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <ConfirmModal
            open={confirmToggle}
            title={lecturer.active ? 'Deactivate lecturer?' : 'Reactivate lecturer?'}
            message={
              lecturer.active
                ? `${lecturer.full_name} will not be able to log in until reactivated. Sales records remain intact.`
                : `${lecturer.full_name} will regain access to the lecturer portal.`
            }
            confirmLabel={lecturer.active ? 'Deactivate lecturer' : 'Reactivate lecturer'}
            loading={toggling}
            onConfirm={handleToggleActive}
            onCancel={() => setConfirmToggle(false)}
          />
        </>
      )}
    </div>
  );
}

// ===== SCREEN 8: MATERIALS =====
export function AdminMaterialsPage({
  onAddMaterial,
  onEditMaterial,
  onSuccessToast,
}: {
  onAddMaterial: () => void;
  onEditMaterial: (id: number) => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [materials, setMaterials] = useState<AdminMaterialItem[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggleTarget, setToggleTarget] = useState<AdminMaterialItem | null>(null);
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (deptFilter) params.set('department_id', deptFilter);
      if (levelFilter) params.set('level', levelFilter);
      if (typeFilter) params.set('type', typeFilter);
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiRequest<{
        materials: AdminMaterialItem[];
        departments: Department[];
      }>(`/admin/materials?${params.toString()}`);
      setMaterials(res.materials);
      setDepartments(res.departments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load materials.');
    } finally {
      setLoading(false);
    }
  }, [search, deptFilter, levelFilter, typeFilter, statusFilter]);

  useEffect(() => {
    const t = setTimeout(load, 160);
    return () => clearTimeout(t);
  }, [load]);

  async function handleConfirmToggle() {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      const res = await apiRequest<{ message: string }>(`/admin/materials/${toggleTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'toggle_active' }),
      });
      setToggleTarget(null);
      onSuccessToast(res.message);
      load();
    } catch (err) {
      setToggleTarget(null);
      setError(err instanceof Error ? err.message : 'Could not change material status.');
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#17211C]">Materials</h1>
          <p className="mt-1 text-[15px] text-[#5B6660]">
            Upload PDFs, assign lecturers, update prices, and control visibility for students.
          </p>
        </div>
        <Button variant="primary" onClick={onAddMaterial}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add material
        </Button>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="grid grid-cols-1 gap-3 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6660]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Title or code"
            aria-label="Search materials"
            className="min-h-[44px] w-full rounded-[8px] border border-[#DCE3DE] bg-white pl-10 pr-3 text-[15px] text-[#17211C]"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          aria-label="Filter by department"
          className="min-h-[44px] rounded-[8px] border border-[#DCE3DE] bg-white px-3 text-[15px]"
        >
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d.id} value={String(d.id)}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          aria-label="Filter by level"
          className="min-h-[44px] rounded-[8px] border border-[#DCE3DE] bg-white px-3 text-[15px]"
        >
          <option value="">All levels</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by type"
          className="min-h-[44px] rounded-[8px] border border-[#DCE3DE] bg-white px-3 text-[15px]"
        >
          <option value="">All types</option>
          {MATERIAL_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="min-h-[44px] rounded-[8px] border border-[#DCE3DE] bg-white px-3 text-[15px]"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {loading ? (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-6 text-[14px] text-[#5B6660]">
          Loading materials...
        </div>
      ) : materials.length === 0 ? (
        <EmptyState
          message="No materials match your filters."
          actionLabel="Add material"
          onAction={onAddMaterial}
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-[12px] border border-[#DCE3DE] bg-white lg:block">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-[#DCE3DE] bg-[#F6F8F6] text-[12px] font-semibold uppercase tracking-wide text-[#5B6660]">
                <tr>
                  <th className="px-4 py-3">Material</th>
                  <th className="px-4 py-3">Cohort</th>
                  <th className="px-4 py-3">Lecturer</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Sales</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3DE]">
                {materials.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F6F8F6]/60">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#17211C]">{m.title}</p>
                      <p className="text-[12px] text-[#5B6660] tabular-nums">
                        {m.course_code} · {m.type} · {m.page_count} pages
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-[#17211C] max-w-[240px]">
                      {m.cohort_summary}
                    </td>
                    <td className="px-4 py-3.5">{m.lecturer_name}</td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums">
                      {formatNaira(m.price)}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums">
                      {m.copies_sold} ({formatNaira(m.total_sales)})
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={m.active ? 'active' : 'inactive'} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => onEditMaterial(m.id)}>
                          Edit
                        </Button>
                        <Button variant="ghost" onClick={() => setToggleTarget(m)}>
                          {m.active ? 'Hide' : 'Activate'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {materials.map((m) => (
              <article
                key={m.id}
                className="flex flex-col gap-3 rounded-[12px] border border-[#DCE3DE] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-[#0F5132] tabular-nums">
                      {m.course_code} · {m.type}
                    </p>
                    <p className="text-[15px] font-semibold text-[#17211C]">{m.title}</p>
                  </div>
                  <StatusBadge status={m.active ? 'active' : 'inactive'} />
                </div>
                <p className="text-[13px] text-[#5B6660]">
                  {m.cohort_summary} · {m.lecturer_name}
                </p>
                <p className="text-[14px] font-bold text-[#17211C] tabular-nums">
                  {formatNaira(m.price)} · {m.copies_sold} sold ({formatNaira(m.total_sales)})
                </p>
                <div className="flex gap-2">
                  <Button variant="secondary" fullWidth onClick={() => onEditMaterial(m.id)}>
                    Edit
                  </Button>
                  <Button variant="ghost" onClick={() => setToggleTarget(m)}>
                    {m.active ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <ConfirmModal
        open={Boolean(toggleTarget)}
        title={toggleTarget?.active ? 'Mark material Inactive?' : 'Activate material?'}
        message={
          toggleTarget?.active
            ? `${toggleTarget.title} will be hidden from students who have not bought it. Existing buyers keep their downloads.`
            : `${toggleTarget?.title} will become visible for purchase in its department and level.`
        }
        confirmLabel={toggleTarget?.active ? 'Mark Inactive' : 'Activate'}
        loading={toggling}
        onConfirm={handleConfirmToggle}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
}

// ===== SCREEN 9: ADD / EDIT MATERIAL =====
export function AdminMaterialFormPage({
  materialId,
  onBack,
  onSaved,
}: {
  materialId?: number;
  onBack: () => void;
  onSaved: (message: string) => void;
}) {
  const isEdit = Boolean(materialId);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [lecturers, setLecturers] = useState<Array<{ id: number; full_name: string; active: boolean }>>([]);
  const [title, setTitle] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [type, setType] = useState<MaterialType>('Note');
  const [lecturerId, setLecturerId] = useState('');
  const [selectedAssignments, setSelectedAssignments] = useState<Record<number, StudentLevel[]>>({});
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [fileName, setFileName] = useState('');
  const [pageCount, setPageCount] = useState<number>(0);
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [readingPdf, setReadingPdf] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmActive, setConfirmActive] = useState(false);

  useEffect(() => {
    setLoading(true);
    const endpoint = isEdit ? `/admin/materials/${materialId}` : '/admin/materials';
    apiRequest<{
      material?: AdminMaterialItem;
      departments: Department[];
      lecturers: Array<{ id: number; full_name: string; active: boolean }>;
    }>(endpoint)
      .then((res) => {
        setDepartments(res.departments);
        setLecturers(res.lecturers);
        if (res.material) {
          setTitle(res.material.title);
          setCourseCode(res.material.course_code);
          setType(res.material.type);
          setLecturerId(String(res.material.lecturer_id));
          const map: Record<number, StudentLevel[]> = {};
          if (res.material.assignments && res.material.assignments.length > 0) {
            for (const a of res.material.assignments) {
              map[a.department_id] = [...a.levels];
            }
          } else {
            map[res.material.department_id] = [res.material.level];
          }
          setSelectedAssignments(map);
          setPrice(String(res.material.price));
          setDescription(res.material.description);
          setFileName(res.material.file_name);
          setPageCount(res.material.page_count);
          setActive(res.material.active);
        } else {
          if (res.departments[0]) {
            setSelectedAssignments({ [res.departments[0].id]: ['ND1'] });
          }
          if (res.lecturers[0]) setLecturerId(String(res.lecturers[0].id));
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load form data.'))
      .finally(() => setLoading(false));
  }, [isEdit, materialId]);

  function toggleDepartment(deptId: number) {
    setFieldErrors((prev) => ({ ...prev, assignments: '' }));
    setSelectedAssignments((prev) => {
      const next = { ...prev };
      if (next[deptId]) {
        delete next[deptId];
      } else {
        next[deptId] = ['ND1'];
      }
      return next;
    });
  }

  function toggleLevelForDept(deptId: number, lvl: StudentLevel) {
    setFieldErrors((prev) => ({ ...prev, assignments: '' }));
    setSelectedAssignments((prev) => {
      const current = prev[deptId] || [];
      const exists = current.includes(lvl);
      const updated = exists ? current.filter((x) => x !== lvl) : LEVELS.filter((x) => x === lvl || current.includes(x));
      if (updated.length === 0) {
        const next = { ...prev };
        delete next[deptId];
        return next;
      }
      return { ...prev, [deptId]: updated };
    });
  }

  function toggleAllLevelsForDept(deptId: number) {
    setFieldErrors((prev) => ({ ...prev, assignments: '' }));
    setSelectedAssignments((prev) => {
      const current = prev[deptId] || [];
      if (current.length === LEVELS.length) {
        const next = { ...prev };
        delete next[deptId];
        return next;
      }
      return { ...prev, [deptId]: [...LEVELS] };
    });
  }

  async function handlePdfChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFieldErrors((prev) => ({ ...prev, file: '' }));
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFieldErrors((prev) => ({ ...prev, file: 'Only PDF files are allowed.' }));
      return;
    }
    setReadingPdf(true);
    try {
      const count = await readPdfPageCount(file);
      setFileName(file.name);
      setPageCount(count);
    } catch {
      setFieldErrors((prev) => ({
        ...prev,
        file: 'Could not read this PDF. Make sure the file is valid and not corrupted.',
      }));
    } finally {
      setReadingPdf(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFieldErrors({});
    const assignmentsPayload = Object.entries(selectedAssignments)
      .filter(([, lvls]) => lvls.length > 0)
      .map(([deptId, lvls]) => ({
        department_id: Number(deptId),
        levels: lvls,
      }));

    if (assignmentsPayload.length === 0) {
      setSaving(false);
      setFieldErrors({ assignments: 'Select at least one department and level.' });
      setError('Please select at least one department and level for this material.');
      return;
    }

    try {
      const payload = {
        title,
        course_code: courseCode,
        type,
        lecturer_id: Number(lecturerId),
        assignments: assignmentsPayload,
        price: Number(price),
        description,
        file_name: fileName,
        page_count: pageCount || 1,
      };
      const res = await apiRequest<{ message: string }>(
        isEdit ? `/admin/materials/${materialId}` : '/admin/materials',
        {
          method: isEdit ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        }
      );
      onSaved(res.message);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Could not save material.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive() {
    if (!materialId) return;
    try {
      const res = await apiRequest<{ active: boolean; message: string }>(
        `/admin/materials/${materialId}`,
        { method: 'PATCH', body: JSON.stringify({ action: 'toggle_active' }) }
      );
      setActive(res.active);
      setConfirmActive(false);
      onSaved(res.message);
    } catch (err) {
      setConfirmActive(false);
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-[#0F5132] hover:underline cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Materials
      </button>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#17211C]">
            {isEdit ? 'Edit material' : 'Add material'}
          </h1>
          <p className="mt-1 text-[14px] text-[#5B6660]">
            Price changes apply to new sales only. Uploaded PDFs are counted automatically.
          </p>
        </div>
        {isEdit && (
          <Button
            variant={active ? 'danger' : 'primary'}
            onClick={() => setConfirmActive(true)}
          >
            {active ? 'Set Inactive' : 'Set Active'}
          </Button>
        )}
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-6 text-[14px] text-[#5B6660]">
          Loading material form...
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-4 rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:grid-cols-2 sm:p-6"
        >
          <div className="sm:col-span-2">
            <InputField
              label="Material title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Introduction to Data Structures"
              error={fieldErrors.title}
              required
            />
          </div>
          <InputField
            label="Course code"
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value.toUpperCase())}
            placeholder="COM 121"
            error={fieldErrors.course_code}
            required
          />
          <SelectField
            label="Material type"
            value={type}
            onChange={(e) => setType(e.target.value as MaterialType)}
            options={MATERIAL_TYPES.map((t) => ({ value: t, label: t }))}
          />
          <SelectField
            label="Assigned lecturer"
            value={lecturerId}
            onChange={(e) => setLecturerId(e.target.value)}
            options={lecturers.map((l) => ({
              value: String(l.id),
              label: l.active ? l.full_name : `${l.full_name} (Inactive)`,
            }))}
            error={fieldErrors.lecturer_id}
          />
          <InputField
            label="Price (₦)"
            type="number"
            min="1"
            step="1"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="2500"
            error={fieldErrors.price}
            required
          />

          {/* Multi-department & per-department level selector */}
          <div className="sm:col-span-2 space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label className="text-[13px] font-semibold text-[#17211C]">
                Target departments &amp; levels
              </label>
              <span className="text-[12px] text-[#5B6660]">
                {Object.keys(selectedAssignments).length} department
                {Object.keys(selectedAssignments).length === 1 ? '' : 's'} selected
              </span>
            </div>
            <p className="text-[13px] text-[#5B6660]">
              Choose one or more departments, then pick the exact level(s) for each selected
              department.
            </p>
            <div className="divide-y divide-[#DCE3DE] rounded-[10px] border border-[#DCE3DE] bg-[#F6F8F6]/60">
              {departments.map((dept) => {
                const chosenLevels = selectedAssignments[dept.id] || [];
                const isSelected = chosenLevels.length > 0;
                return (
                  <div
                    key={dept.id}
                    className={`flex flex-col gap-3 p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                      isSelected ? 'bg-white' : ''
                    }`}
                  >
                    <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-[14px] font-medium text-[#17211C]">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleDepartment(dept.id)}
                        className="h-4 w-4 rounded border-[#DCE3DE] accent-[#0F5132]"
                      />
                      <span>
                        {dept.name}{' '}
                        <span className="text-[12px] font-normal text-[#5B6660]">({dept.code})</span>
                      </span>
                    </label>

                    {isSelected && (
                      <div className="flex flex-wrap items-center gap-1.5 pl-6 sm:justify-end sm:pl-0">
                        {LEVELS.map((lvl) => {
                          const activeLvl = chosenLevels.includes(lvl);
                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => toggleLevelForDept(dept.id, lvl)}
                              aria-pressed={activeLvl}
                              className={`min-h-[36px] min-w-[56px] rounded-[8px] border px-2.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                                activeLvl
                                  ? 'border-[#0F5132] bg-[#0F5132] text-white'
                                  : 'border-[#DCE3DE] bg-white text-[#5B6660] hover:border-[#0F5132]/50'
                              }`}
                            >
                              {lvl}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => toggleAllLevelsForDept(dept.id)}
                          className="min-h-[36px] rounded-[8px] px-2 text-[12px] font-semibold text-[#0F5132] hover:bg-[#F0F5F2] cursor-pointer"
                        >
                          {chosenLevels.length === LEVELS.length ? 'Clear' : 'All'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {fieldErrors.assignments && (
              <p className="text-[13px] font-medium text-[#B42318]">{fieldErrors.assignments}</p>
            )}
          </div>
          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label htmlFor="mat-desc" className="text-[13px] font-medium text-[#17211C]">
              Description (optional)
            </label>
            <textarea
              id="mat-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of topics covered..."
              className="w-full rounded-[8px] border border-[#DCE3DE] bg-white px-3.5 py-2.5 text-[15px] text-[#17211C] focus:border-[#0F5132]"
            />
          </div>

          <div className="sm:col-span-2 space-y-2">
            <label className="block text-[13px] font-medium text-[#17211C]">
              {isEdit ? 'Replace PDF file (optional)' : 'Upload PDF file'}
            </label>
            <label className="flex min-h-[76px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[10px] border-2 border-dashed border-[#DCE3DE] bg-[#F6F8F6] px-4 py-4 text-center transition-colors hover:border-[#0F5132]">
              <FileUp className="h-5 w-5 text-[#0F5132]" aria-hidden="true" />
              <span className="text-[14px] font-medium text-[#17211C]">
                {readingPdf
                  ? 'Reading PDF page count...'
                  : fileName
                  ? `${fileName} (${pageCount} page${pageCount === 1 ? '' : 's'})`
                  : 'Choose a PDF file from your device'}
              </span>
              <span className="text-[12px] text-[#5B6660]">PDF only · Page count read automatically</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handlePdfChange}
                className="sr-only"
              />
            </label>
            {fieldErrors.file && (
              <p className="text-[13px] font-medium text-[#B42318]">{fieldErrors.file}</p>
            )}
          </div>

          <div className="sm:col-span-2 flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onBack}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving || readingPdf}>
              {isEdit ? 'Save changes' : 'Publish material'}
            </Button>
          </div>
        </form>
      )}

      <ConfirmModal
        open={confirmActive}
        title={active ? 'Mark material Inactive?' : 'Activate material?'}
        message={
          active
            ? 'Students who have not purchased this item will no longer see it. Existing buyers keep their downloads.'
            : 'Students in the assigned department and level will be able to purchase this item again.'
        }
        confirmLabel={active ? 'Set Inactive' : 'Set Active'}
        onConfirm={handleToggleActive}
        onCancel={() => setConfirmActive(false)}
      />
    </div>
  );
}
