import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Lock,
  Plus,
  X,
} from 'lucide-react';
import { ApiError, apiRequest, formatDate, formatDateTime, formatNaira } from '../api';
import { downloadAdminReportPdf, triggerCsvDownload } from '../adminExports';
import type {
  AdminAccountingData,
  AdminDepartment,
  AdminMaterialAccountingDetail,
  AdminUser,
  AdminWithdrawalRecord,
  AuditLogRecord,
} from '../adminTypes';
import type { Department, StudentLevel, WithdrawalStatus } from '../types';
import {
  Button,
  ConfirmModal,
  EmptyState,
  ErrorBanner,
  InputField,
  StatusBadge,
} from '../components/ui';

// ===== SCREEN 10: WITHDRAWALS =====
export function AdminWithdrawalsPage({
  onRefreshMeta,
  onSuccessToast,
}: {
  onRefreshMeta: () => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | WithdrawalStatus>('all');
  const [items, setItems] = useState<AdminWithdrawalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Detail modal
  const [selected, setSelected] = useState<AdminWithdrawalRecord | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [decision, setDecision] = useState<'paid' | 'rejected' | 'failed'>('paid');
  const [paymentRef, setPaymentRef] = useState('');
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ withdrawals: AdminWithdrawalRecord[] }>(
        `/admin/withdrawals?status=${filter}`
      );
      setItems(res.withdrawals);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load withdrawals.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  async function openDetail(id: number) {
    setDetailLoading(true);
    setFieldErrors({});
    setPaymentRef('');
    setNote('');
    setDecision('paid');
    try {
      const res = await apiRequest<{ withdrawal: AdminWithdrawalRecord }>(
        `/admin/withdrawals/${id}`
      );
      setSelected(res.withdrawal);
      onRefreshMeta();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open withdrawal details.');
    } finally {
      setDetailLoading(false);
    }
  }

  function handleRequestConfirm(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (decision === 'paid' && !paymentRef.trim()) {
      errs.payment_reference = 'Enter the bank transfer payment reference.';
    }
    if ((decision === 'rejected' || decision === 'failed') && note.trim().length < 3) {
      errs.note = 'Provide a reason for rejecting or marking failed.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setConfirmOpen(true);
  }

  async function handleSubmitDecision() {
    if (!selected) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest<{
        withdrawal: AdminWithdrawalRecord;
        message: string;
      }>(`/admin/withdrawals/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: decision,
          payment_reference: decision === 'paid' ? paymentRef.trim() : undefined,
          note: note.trim(),
        }),
      });
      setSelected(res.withdrawal);
      setConfirmOpen(false);
      onSuccessToast(res.message);
      load();
      onRefreshMeta();
    } catch (err) {
      setConfirmOpen(false);
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Could not update withdrawal status.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">Withdrawals</h1>
        <p className="mt-1 text-[15px] text-[#5B6660]">
          Review pending payout requests. Full bank account numbers appear only inside the detail
          panel.
        </p>
      </div>

      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['all', 'pending', 'paid', 'rejected', 'failed'] as const).map((status) => {
          const active = filter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`min-h-[44px] shrink-0 rounded-[8px] border px-4 text-[14px] font-medium capitalize whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-[#0F5132] bg-[#0F5132] text-white'
                  : 'border-[#DCE3DE] bg-white text-[#17211C] hover:bg-[#F0F5F2]'
              }`}
            >
              {status}
            </button>
          );
        })}
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading ? (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-6 text-[14px] text-[#5B6660]">
          Loading withdrawal requests...
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          message={
            filter === 'all'
              ? 'No withdrawal requests yet.'
              : `No ${filter} withdrawal requests.`
          }
          actionLabel="Show all"
          onAction={() => setFilter('all')}
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-[12px] border border-[#DCE3DE] bg-white lg:block">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-[#DCE3DE] bg-[#F6F8F6] text-[12px] font-semibold uppercase tracking-wide text-[#5B6660]">
                <tr>
                  <th className="px-4 py-3">Lecturer</th>
                  <th className="px-4 py-3">Bank (masked)</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Requested</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3DE]">
                {items.map((w) => (
                  <tr key={w.id} className="hover:bg-[#F6F8F6]/60">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#17211C]">{w.lecturer_name}</p>
                      <p className="text-[12px] text-[#5B6660] tabular-nums">{w.reference}</p>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums">
                      {w.bank_name} •••• {w.account_number_last4}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-[#17211C] tabular-nums">
                      {formatNaira(w.amount)}
                    </td>
                    <td className="px-4 py-3.5 text-[#5B6660]">
                      {formatDateTime(w.requested_at)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={w.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button variant="secondary" onClick={() => openDetail(w.id)}>
                        {w.status === 'pending' ? 'Review & pay' : 'View details'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {items.map((w) => (
              <article
                key={w.id}
                className="flex flex-col gap-3 rounded-[12px] border border-[#DCE3DE] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[15px] font-semibold text-[#17211C]">{w.lecturer_name}</p>
                    <p className="text-[12px] text-[#5B6660] tabular-nums">{w.reference}</p>
                  </div>
                  <StatusBadge status={w.status} />
                </div>
                <p className="text-[18px] font-bold text-[#17211C] tabular-nums">
                  {formatNaira(w.amount)}
                </p>
                <p className="text-[13px] text-[#5B6660] tabular-nums">
                  {w.bank_name} •••• {w.account_number_last4} · {formatDate(w.requested_at)}
                </p>
                <Button variant="secondary" fullWidth onClick={() => openDetail(w.id)}>
                  {w.status === 'pending' ? 'Review full bank & process' : 'View details'}
                </Button>
              </article>
            ))}
          </div>
        </>
      )}

      {/* Withdrawal Detail Modal (Shows FULL bank account number) */}
      {(selected || detailLoading) && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#17211C]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-bold text-[#17211C]">Withdrawal request details</h2>
                {selected && (
                  <p className="mt-0.5 text-[13px] text-[#5B6660] tabular-nums">
                    {selected.reference}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                className="flex h-[40px] w-[40px] items-center justify-center rounded-[8px] text-[#5B6660] hover:bg-[#F0F5F2] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {detailLoading || !selected ? (
              <p className="py-8 text-center text-[14px] text-[#5B6660]">Loading bank details...</p>
            ) : (
              <div className="mt-4 space-y-5">
                <div className="flex items-center justify-between rounded-[8px] border border-[#DCE3DE] bg-[#F6F8F6] p-4">
                  <div>
                    <p className="text-[12px] text-[#5B6660]">Payout amount</p>
                    <p className="text-[24px] font-bold text-[#17211C] tabular-nums">
                      {formatNaira(selected.amount)}
                    </p>
                  </div>
                  <StatusBadge status={selected.status} />
                </div>

                <dl className="divide-y divide-[#DCE3DE] rounded-[8px] border border-[#0F5132]/30 px-4 text-[14px]">
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-[#5B6660]">Lecturer</dt>
                    <dd className="text-right font-semibold text-[#17211C]">
                      {selected.lecturer_name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-[#5B6660]">Bank</dt>
                    <dd className="text-right font-semibold text-[#17211C]">{selected.bank_name}</dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-[#5B6660]">Account number</dt>
                    <dd className="text-right font-bold tracking-wider text-[#0F5132] tabular-nums">
                      {selected.account_number_full}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-[#5B6660]">Account name</dt>
                    <dd className="text-right font-semibold text-[#17211C]">
                      {selected.account_name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-[#5B6660]">Requested</dt>
                    <dd className="text-right text-[#5B6660]">
                      {formatDateTime(selected.requested_at)}
                    </dd>
                  </div>
                  {selected.payment_reference && (
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#5B6660]">Payment ref</dt>
                      <dd className="text-right font-semibold text-[#17211C] tabular-nums">
                        {selected.payment_reference}
                      </dd>
                    </div>
                  )}
                  {selected.note && (
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#5B6660]">Note</dt>
                      <dd className="text-right text-[#17211C]">{selected.note}</dd>
                    </div>
                  )}
                </dl>

                {selected.status === 'pending' ? (
                  <form onSubmit={handleRequestConfirm} className="space-y-4 border-t border-[#DCE3DE] pt-4">
                    <div>
                      <p className="mb-2 text-[13px] font-semibold text-[#17211C]">
                        Update status (only Pending requests can be changed)
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {(['paid', 'rejected', 'failed'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              setDecision(st);
                              setFieldErrors({});
                            }}
                            className={`min-h-[44px] rounded-[8px] border text-[14px] font-semibold capitalize cursor-pointer ${
                              decision === st
                                ? st === 'paid'
                                  ? 'border-[#1B7F4B] bg-[#1B7F4B] text-white'
                                  : 'border-[#B42318] bg-[#B42318] text-white'
                                : 'border-[#DCE3DE] bg-white text-[#17211C]'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    {decision === 'paid' ? (
                      <>
                        <InputField
                          label="Bank transfer payment reference"
                          value={paymentRef}
                          onChange={(e) => setPaymentRef(e.target.value)}
                          placeholder="e.g. NIP-20261223-98234"
                          error={fieldErrors.payment_reference}
                          required
                        />
                        <InputField
                          label="Optional note"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder="Optional transfer remark"
                        />
                      </>
                    ) : (
                      <InputField
                        label="Reason (required)"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder={
                          decision === 'rejected'
                            ? 'e.g. Account name mismatch'
                            : 'e.g. Bank transfer bounced'
                        }
                        hint="The amount will be returned to the lecturer's available balance."
                        error={fieldErrors.note}
                        required
                      />
                    )}

                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" onClick={() => setSelected(null)}>
                        Cancel
                      </Button>
                      <Button type="submit" variant={decision === 'paid' ? 'primary' : 'danger'}>
                        Mark as {decision}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center gap-2 rounded-[8px] bg-[#F6F8F6] px-4 py-3 text-[13px] text-[#5B6660]">
                    <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    This request is finalized ({selected.status}) by{' '}
                    {selected.processed_by || 'Admin'} and cannot be altered.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmOpen}
        title={`Confirm mark as ${decision}?`}
        message={
          selected
            ? decision === 'paid'
              ? `Mark ${formatNaira(selected.amount)} to ${selected.lecturer_name} as Paid (Ref: ${paymentRef})? This cannot be undone.`
              : `Mark ${formatNaira(selected.amount)} as ${decision}? The full amount will be returned to ${selected.lecturer_name}'s available balance.`
            : ''
        }
        confirmLabel={`Confirm ${decision}`}
        loading={submitting}
        onConfirm={handleSubmitDecision}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

// ===== SCREEN 11: ACCOUNTING =====
export function AdminAccountingPage({
  onSuccessToast,
}: {
  onSuccessToast: (msg: string) => void;
}) {
  const [tab, setTab] = useState<'store' | 'lecturers' | 'materials' | 'transactions'>('store');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [deptId, setDeptId] = useState('');
  const [level, setLevel] = useState('');
  const [data, setData] = useState<AdminAccountingData | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [buyerDetail, setBuyerDetail] = useState<AdminMaterialAccountingDetail | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      if (deptId) params.set('department_id', deptId);
      if (level) params.set('level', level);
      const res = await apiRequest<{
        accounting: AdminAccountingData;
        departments: Department[];
      }>(`/admin/accounting?${params.toString()}`);
      setData(res.accounting);
      setDepartments(res.departments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load accounting.');
    } finally {
      setLoading(false);
    }
  }, [from, to, deptId, level]);

  useEffect(() => {
    load();
  }, [load]);

  async function openMaterialBuyers(id: number) {
    try {
      const res = await apiRequest<AdminMaterialAccountingDetail>(
        `/admin/accounting/materials/${id}`
      );
      setBuyerDetail(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load material buyers.');
    }
  }

  function handleExportCsv() {
    if (!data) return;
    if (tab === 'lecturers') {
      triggerCsvDownload(
        'mapoly_admin_lecturers_accounting.csv',
        ['Lecturer', 'Department', 'Sales', 'Charge', 'Earned', 'Paid', 'Pending', 'Balance'],
        data.lecturers.map((l) => [
          l.full_name,
          l.department_name,
          l.total_sales,
          l.platform_charge,
          l.total_earned,
          l.total_withdrawn,
          l.pending_withdrawal,
          l.available_balance,
        ])
      );
    } else if (tab === 'materials') {
      triggerCsvDownload(
        'mapoly_admin_materials_accounting.csv',
        ['Code', 'Title', 'Type', 'Department', 'Level', 'Lecturer', 'Copies', 'Sales', 'Charge', 'Earned'],
        data.materials.map((m) => [
          m.course_code,
          m.title,
          m.type,
          m.department_name,
          m.level,
          m.lecturer_name,
          m.copies_sold,
          m.total_sales,
          m.platform_charge,
          m.lecturer_earnings,
        ])
      );
    } else {
      triggerCsvDownload(
        'mapoly_admin_transactions.csv',
        ['Date', 'Type', 'Description', 'Party', 'Department', 'Amount', 'Reference', 'Status'],
        data.transactions.map((t) => [
          formatDateTime(t.date),
          t.kind,
          t.description,
          t.party,
          t.department_name,
          t.amount,
          t.reference,
          t.status,
        ])
      );
    }
    onSuccessToast('CSV report downloaded.');
  }

  async function handleExportPdf() {
    if (!data) return;
    const subtitle = `Filters: ${from || 'All time'} to ${to || 'Present'}`;
    if (tab === 'lecturers') {
      await downloadAdminReportPdf({
        title: 'Lecturer Accounting Summary',
        subtitle,
        headers: ['Lecturer', 'Department', 'Sales', 'Earned', 'Paid', 'Balance'],
        rows: data.lecturers.map((l) => [
          l.full_name,
          l.department_name,
          l.total_sales,
          l.total_earned,
          l.total_withdrawn,
          l.available_balance,
        ]),
        filename: 'mapoly_admin_lecturers_report.pdf',
      });
    } else if (tab === 'materials') {
      await downloadAdminReportPdf({
        title: 'Material Accounting Summary',
        subtitle,
        headers: ['Code', 'Title', 'Lecturer', 'Copies', 'Sales', 'Earned'],
        rows: data.materials.map((m) => [
          m.course_code,
          m.title,
          m.lecturer_name,
          String(m.copies_sold),
          m.total_sales,
          m.lecturer_earnings,
        ]),
        filename: 'mapoly_admin_materials_report.pdf',
      });
    } else {
      await downloadAdminReportPdf({
        title: tab === 'store' ? 'Whole Store Financial Summary' : 'Transactions Report',
        subtitle,
        summaryLines: [
          `Total sales: NGN ${data.store.total_sales.toLocaleString('en-NG')} | Platform charge: NGN ${data.store.platform_charge.toLocaleString('en-NG')} | Lecturers earned: NGN ${data.store.lecturers_earnings.toLocaleString('en-NG')}`,
          `Paid out: NGN ${data.store.total_paid.toLocaleString('en-NG')} | Pending: NGN ${data.store.total_pending.toLocaleString('en-NG')} | Unpaid balance: NGN ${data.store.unpaid_balance.toLocaleString('en-NG')}`,
        ],
        headers: ['Date', 'Type', 'Description', 'Party', 'Amount', 'Status'],
        rows: data.transactions.slice(0, 60).map((t) => [
          formatDate(t.date),
          t.kind,
          t.description,
          t.party,
          t.amount,
          t.status,
        ]),
        filename: 'mapoly_admin_accounting_report.pdf',
      });
    }
    onSuccessToast('PDF report downloaded.');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#17211C]">Accounting</h1>
          <p className="mt-1 text-[15px] text-[#5B6660]">
            Reconcile whole-store revenue, lecturers, materials, and payout transactions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleExportCsv} disabled={!data}>
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            CSV
          </Button>
          <Button variant="primary" onClick={handleExportPdf} disabled={!data}>
            <Download className="h-4 w-4" aria-hidden="true" />
            PDF report
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <InputField
          label="From date"
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <InputField label="To date" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        <div className="flex flex-col gap-1.5">
          <label className="text-[13px] font-medium text-[#17211C]">Department</label>
          <select
            value={deptId}
            onChange={(e) => setDeptId(e.target.value)}
            className="min-h-[44px] rounded-[8px] border border-[#DCE3DE] bg-white px-3 text-[15px]"
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[13px] font-medium text-[#17211C]">Level</label>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="min-h-[44px] rounded-[8px] border border-[#DCE3DE] bg-white px-3 text-[15px]"
          >
            <option value="">All levels</option>
            {(['ND1', 'ND2', 'HND1', 'HND2'] as StudentLevel[]).map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 Tabs */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'store', label: 'Whole store' },
            { id: 'lecturers', label: 'Each lecturer' },
            { id: 'materials', label: 'Each material' },
            { id: 'transactions', label: 'Transactions' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-[44px] shrink-0 rounded-[8px] border px-4 text-[14px] font-medium whitespace-nowrap cursor-pointer ${
              tab === item.id
                ? 'border-[#0F5132] bg-[#0F5132] text-white'
                : 'border-[#DCE3DE] bg-white text-[#17211C] hover:bg-[#F0F5F2]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading || !data ? (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-6 text-[14px] text-[#5B6660]">
          Loading accounting report...
        </div>
      ) : (
        <>
          {tab === 'store' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[
                { label: 'Total sales', value: data.store.total_sales },
                { label: 'Platform charge', value: data.store.platform_charge },
                { label: 'Lecturers’ earnings', value: data.store.lecturers_earnings },
                { label: 'Total paid out', value: data.store.total_paid },
                { label: 'Pending withdrawals', value: data.store.total_pending },
                { label: 'Unpaid balance', value: data.store.unpaid_balance },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-[12px] border border-[#DCE3DE] bg-white p-5">
                  <p className="text-[13px] text-[#5B6660]">{kpi.label}</p>
                  <p className="mt-1 text-[26px] font-bold text-[#17211C] tabular-nums">
                    {formatNaira(kpi.value)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'lecturers' && (
            <div className="overflow-x-auto rounded-[12px] border border-[#DCE3DE] bg-white">
              <table className="w-full text-left text-[14px]">
                <thead className="border-b border-[#DCE3DE] bg-[#F6F8F6] text-[12px] font-semibold uppercase text-[#5B6660]">
                  <tr>
                    <th className="px-4 py-3">Lecturer</th>
                    <th className="px-4 py-3">Sales</th>
                    <th className="px-4 py-3">Charge</th>
                    <th className="px-4 py-3">Earned</th>
                    <th className="px-4 py-3">Paid</th>
                    <th className="px-4 py-3">Pending</th>
                    <th className="px-4 py-3">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3DE]">
                  {data.lecturers.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#17211C]">{l.full_name}</p>
                        <p className="text-[12px] text-[#5B6660]">{l.department_name}</p>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">{formatNaira(l.total_sales)}</td>
                      <td className="px-4 py-3.5 tabular-nums">{formatNaira(l.platform_charge)}</td>
                      <td className="px-4 py-3.5 font-semibold tabular-nums">
                        {formatNaira(l.total_earned)}
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">{formatNaira(l.total_withdrawn)}</td>
                      <td className="px-4 py-3.5 tabular-nums">
                        {formatNaira(l.pending_withdrawal)}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#0F5132] tabular-nums">
                        {formatNaira(l.available_balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'materials' && (
            <div className="overflow-x-auto rounded-[12px] border border-[#DCE3DE] bg-white">
              <table className="w-full text-left text-[14px]">
                <thead className="border-b border-[#DCE3DE] bg-[#F6F8F6] text-[12px] font-semibold uppercase text-[#5B6660]">
                  <tr>
                    <th className="px-4 py-3">Material</th>
                    <th className="px-4 py-3">Lecturer</th>
                    <th className="px-4 py-3">Copies</th>
                    <th className="px-4 py-3">Sales</th>
                    <th className="px-4 py-3">Charge</th>
                    <th className="px-4 py-3">Net earned</th>
                    <th className="px-4 py-3 text-right">Buyers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3DE]">
                  {data.materials.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#17211C]">
                          {m.course_code} · {m.title}
                        </p>
                        <p className="text-[12px] text-[#5B6660]">
                          {m.department_name} · {m.level}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">{m.lecturer_name}</td>
                      <td className="px-4 py-3.5 tabular-nums">{m.copies_sold}</td>
                      <td className="px-4 py-3.5 tabular-nums">{formatNaira(m.total_sales)}</td>
                      <td className="px-4 py-3.5 tabular-nums">{formatNaira(m.platform_charge)}</td>
                      <td className="px-4 py-3.5 font-semibold text-[#0F5132] tabular-nums">
                        {formatNaira(m.lecturer_earnings)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Button variant="secondary" onClick={() => openMaterialBuyers(m.id)}>
                          View list
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'transactions' && (
            <div className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white">
              {data.transactions.length === 0 ? (
                <p className="p-5 text-[14px] text-[#5B6660]">No transactions in this range.</p>
              ) : (
                <ul className="divide-y divide-[#DCE3DE]">
                  {data.transactions.map((tx) => (
                    <li
                      key={tx.id}
                      className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[#17211C]">
                          {tx.description}
                        </p>
                        <p className="text-[12px] text-[#5B6660] tabular-nums break-all">
                          {tx.party} · {tx.reference} · {formatDateTime(tx.date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <StatusBadge status={tx.status} />
                        <span
                          className={`text-[14px] font-bold tabular-nums ${
                            tx.amount < 0 ? 'text-[#B42318]' : 'text-[#17211C]'
                          }`}
                        >
                          {tx.amount < 0 ? `-${formatNaira(Math.abs(tx.amount))}` : formatNaira(tx.amount)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}

      {/* Per-material buyers modal */}
      {buyerDetail && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#17211C]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-bold text-[#17211C]">
                  {buyerDetail.material.course_code} · Buyers ({buyerDetail.buyers.length})
                </h2>
                <p className="text-[13px] text-[#5B6660]">{buyerDetail.material.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setBuyerDetail(null)}
                aria-label="Close modal"
                className="flex h-[40px] w-[40px] items-center justify-center rounded-[8px] text-[#5B6660] hover:bg-[#F0F5F2] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {buyerDetail.buyers.length === 0 ? (
              <p className="py-8 text-center text-[14px] text-[#5B6660]">No buyers yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#DCE3DE] rounded-[8px] border border-[#DCE3DE]">
                {buyerDetail.buyers.map((b) => (
                  <li
                    key={b.id}
                    className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-[14px] font-semibold text-[#17211C]">
                        {b.student_name} ({b.matric_no})
                      </p>
                      <p className="text-[12px] text-[#5B6660] tabular-nums">
                        {b.reference} · {formatDateTime(b.date)}
                      </p>
                    </div>
                    <span className="text-[14px] font-bold text-[#0F5132] tabular-nums">
                      {formatNaira(b.gross)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ===== SCREEN 12: SETTINGS (Platform Charge, Departments, Audit Log) =====
export function AdminSettingsPage({
  onSuccessToast,
}: {
  onSuccessToast: (msg: string) => void;
}) {
  const [charge, setCharge] = useState('0');
  const [platformFee, setPlatformFee] = useState('500');
  const [departments, setDepartments] = useState<AdminDepartment[]>([]);
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptCode, setNewDeptCode] = useState('');
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [toggleDept, setToggleDept] = useState<AdminDepartment | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingCharge, setSavingCharge] = useState(false);
  const [addingDept, setAddingDept] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [settingsRes, deptRes] = await Promise.all([
        apiRequest<{
          platform_charge_percent: number;
          platform_fee_naira?: number;
          audit_logs: AuditLogRecord[];
        }>('/admin/settings'),
        apiRequest<{ departments: AdminDepartment[] }>('/admin/departments'),
      ]);
      setCharge(String(settingsRes.platform_charge_percent));
      setPlatformFee(String(settingsRes.platform_fee_naira ?? 500));
      setLogs(settingsRes.audit_logs);
      setDepartments(deptRes.departments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSaveCharge(e: React.FormEvent) {
    e.preventDefault();
    setSavingCharge(true);
    setError('');
    try {
      const res = await apiRequest<{ message: string }>('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          platform_fee_naira: Number(platformFee),
          platform_charge_percent: Number(charge),
        }),
      });
      onSuccessToast(res.message);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update platform charge.');
    } finally {
      setSavingCharge(false);
    }
  }

  async function handleAddDept(e: React.FormEvent) {
    e.preventDefault();
    setAddingDept(true);
    setError('');
    try {
      const res = await apiRequest<{ message: string }>('/admin/departments', {
        method: 'POST',
        body: JSON.stringify({ name: newDeptName, code: newDeptCode }),
      });
      setNewDeptName('');
      setNewDeptCode('');
      onSuccessToast(res.message);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add department.');
    } finally {
      setAddingDept(false);
    }
  }

  async function handleRenameDept(id: number) {
    setError('');
    try {
      const res = await apiRequest<{ message: string }>(`/admin/departments/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: renameValue }),
      });
      setRenamingId(null);
      setRenameValue('');
      onSuccessToast(res.message);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not rename department.');
    }
  }

  async function handleConfirmToggleDept() {
    if (!toggleDept) return;
    try {
      const res = await apiRequest<{ message: string }>(`/admin/departments/${toggleDept.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'toggle_active' }),
      });
      setToggleDept(null);
      onSuccessToast(res.message);
      load();
    } catch (err) {
      setToggleDept(null);
      setError(err instanceof Error ? err.message : 'Could not change department status.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">Settings</h1>
        <p className="mt-1 text-[15px] text-[#5B6660]">
          Configure platform fees, manage departments, and inspect the administrator audit log.
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {/* Checkout Platform Fee & Lecturer Charge */}
      <form
        onSubmit={handleSaveCharge}
        className="grid grid-cols-1 gap-4 rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:grid-cols-3 sm:items-end"
      >
        <InputField
          label="Checkout platform fee (₦)"
          type="number"
          min="0"
          max="10000"
          step="50"
          value={platformFee}
          onChange={(e) => setPlatformFee(e.target.value)}
          hint="Added at student checkout with Paystack fee."
        />
        <InputField
          label="Lecturer deduction (%)"
          type="number"
          min="0"
          max="50"
          step="0.5"
          value={charge}
          onChange={(e) => setCharge(e.target.value)}
          hint="Optional % taken from material price."
        />
        <Button type="submit" variant="primary" loading={savingCharge}>
          Save fee settings
        </Button>
      </form>

      {/* Departments */}
      <section className="space-y-4 rounded-[12px] border border-[#DCE3DE] bg-white p-5">
        <h2 className="text-[16px] font-semibold text-[#17211C]">Departments</h2>
        <form onSubmit={handleAddDept} className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-6">
            <InputField
              label="Department name"
              value={newDeptName}
              onChange={(e) => setNewDeptName(e.target.value)}
              placeholder="Science Laboratory Technology"
              required
            />
          </div>
          <div className="sm:col-span-3">
            <InputField
              label="Code"
              value={newDeptCode}
              onChange={(e) => setNewDeptCode(e.target.value.toUpperCase().slice(0, 6))}
              placeholder="SLT"
              required
            />
          </div>
          <div className="sm:col-span-3">
            <Button type="submit" variant="primary" fullWidth loading={addingDept}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add
            </Button>
          </div>
        </form>

        {loading ? (
          <p className="text-[14px] text-[#5B6660]">Loading departments...</p>
        ) : (
          <ul className="divide-y divide-[#DCE3DE] rounded-[8px] border border-[#DCE3DE]">
            {departments.map((d) => (
              <li
                key={d.id}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  {renamingId === d.id ? (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        className="min-h-[40px] flex-1 rounded-[8px] border border-[#0F5132] px-3 text-[14px]"
                      />
                      <div className="flex gap-2">
                        <Button variant="primary" onClick={() => handleRenameDept(d.id)}>
                          Save
                        </Button>
                        <Button variant="secondary" onClick={() => setRenamingId(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-[14px] font-semibold text-[#17211C]">
                        {d.name} <span className="text-[#5B6660]">({d.code})</span>
                      </p>
                      <p className="text-[12px] text-[#5B6660]">
                        {d.students_count} students · {d.materials_count} materials
                      </p>
                    </>
                  )}
                </div>
                {renamingId !== d.id && (
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={d.active ? 'active' : 'inactive'} />
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setRenamingId(d.id);
                        setRenameValue(d.name);
                      }}
                    >
                      Rename
                    </Button>
                    <Button variant="ghost" onClick={() => setToggleDept(d)}>
                      {d.active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Audit Log */}
      <section className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white">
        <div className="border-b border-[#DCE3DE] px-5 py-4">
          <h2 className="text-[16px] font-semibold text-[#17211C]">
            Audit log ({logs.length})
          </h2>
          <p className="text-[13px] text-[#5B6660]">
            Every administrator change is recorded automatically.
          </p>
        </div>

        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#DCE3DE] bg-[#F6F8F6] text-[12px] font-semibold uppercase text-[#5B6660]">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Record</th>
                <th className="px-4 py-3">Old → New</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3DE]">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 text-[#5B6660] whitespace-nowrap">
                    {formatDateTime(log.time)}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#17211C]">{log.admin_name}</td>
                  <td className="px-4 py-3 font-mono text-[12px] text-[#0F5132]">{log.action}</td>
                  <td className="px-4 py-3 text-[#5B6660]">{log.record}</td>
                  <td className="px-4 py-3 text-[#17211C]">
                    <span className="text-[#5B6660]">{log.old_value}</span> →{' '}
                    <span className="font-medium">{log.new_value}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="divide-y divide-[#DCE3DE] lg:hidden">
          {logs.map((log) => (
            <li key={log.id} className="space-y-1 px-4 py-3 text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] font-semibold text-[#0F5132]">
                  {log.action}
                </span>
                <span className="text-[11px] text-[#5B6660]">{formatDateTime(log.time)}</span>
              </div>
              <p className="text-[#17211C]">
                {log.admin_name} · <span className="text-[#5B6660]">{log.record}</span>
              </p>
              <p className="text-[#5B6660]">
                {log.old_value} → <span className="text-[#17211C]">{log.new_value}</span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <ConfirmModal
        open={Boolean(toggleDept)}
        title={toggleDept?.active ? 'Deactivate department?' : 'Reactivate department?'}
        message={
          toggleDept?.active
            ? `${toggleDept.name} will be hidden from new student registrations until reactivated.`
            : `${toggleDept?.name} will become selectable again.`
        }
        confirmLabel={toggleDept?.active ? 'Deactivate' : 'Activate'}
        onConfirm={handleConfirmToggleDept}
        onCancel={() => setToggleDept(null)}
      />
    </div>
  );
}

// ===== SCREEN 13: ADMIN PROFILE =====
export function AdminProfilePage({
  admin,
  onUpdated,
  onLogout,
  onSuccessToast,
}: {
  admin: AdminUser;
  onUpdated: (updated: AdminUser) => void;
  onLogout: () => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [fullName, setFullName] = useState(admin.full_name);
  const [email, setEmail] = useState(admin.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSaveInfo(e: React.FormEvent) {
    e.preventDefault();
    setSavingInfo(true);
    setError('');
    setFieldErrors({});
    try {
      const res = await apiRequest<{ admin: AdminUser; message: string }>('/admin/profile', {
        method: 'PUT',
        body: JSON.stringify({ full_name: fullName, email }),
      });
      onUpdated(res.admin);
      onSuccessToast(res.message);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Could not update profile.');
      }
    } finally {
      setSavingInfo(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPw(true);
    setError('');
    setFieldErrors({});
    try {
      const res = await apiRequest<{ admin: AdminUser; message: string }>('/admin/profile', {
        method: 'PUT',
        body: JSON.stringify({
          action: 'password',
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onUpdated(res.admin);
      onSuccessToast(res.message);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Could not update password.');
      }
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">Admin profile</h1>
        <p className="mt-1 text-[15px] text-[#5B6660]">
          Update your administrator name, email, or password. Sessions expire automatically after 15
          minutes of inactivity.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      <form
        onSubmit={handleSaveInfo}
        className="space-y-4 rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6"
      >
        <h2 className="text-[16px] font-semibold text-[#17211C]">Account details</h2>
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
        <Button type="submit" variant="primary" loading={savingInfo}>
          Save profile
        </Button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="space-y-4 rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6"
      >
        <h2 className="text-[16px] font-semibold text-[#17211C]">Change password</h2>
        <InputField
          label="Current password"
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          error={fieldErrors.current_password}
          required
        />
        <InputField
          label="New password"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          hint="At least 8 characters"
          error={fieldErrors.new_password}
          required
        />
        <InputField
          label="Confirm new password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={fieldErrors.confirm_password}
          required
        />
        <Button type="submit" variant="secondary" loading={savingPw}>
          Update password
        </Button>
      </form>

      <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-5">
        <Button variant="danger" onClick={onLogout}>
          Log out of admin portal
        </Button>
      </div>
    </div>
  );
}
