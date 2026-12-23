import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Download, Landmark, Lock, LogOut, Mail } from 'lucide-react';
import { ApiError, apiRequest, formatDate, formatNaira } from '../api';
import { downloadLecturerStatementPdf, triggerCsvDownload } from '../lecturerExports';
import type {
  BankAccount,
  Lecturer,
  LecturerTransactionRecord,
  NigerianBank,
  WithdrawalRecord,
} from '../lecturerTypes';
import {
  Button,
  ErrorBanner,
  InputField,
  SelectField,
  StatusBadge,
} from '../components/ui';

// Screen 7: Withdraw
export function LecturerWithdrawPage({
  onManageBank,
  onGoProfile,
  onSuccessToast,
}: {
  onManageBank: () => void;
  onGoProfile: () => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [data, setData] = useState<{
    totals: { available_balance: number; pending_withdrawal: number; total_withdrawn: number };
    bank_account: BankAccount | null;
    email_verified: boolean;
    withdrawals: WithdrawalRecord[];
  } | null>(null);
  const [amount, setAmount] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<NonNullable<typeof data>>('/lecturer/withdrawals');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load withdrawal details.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const hasPending = Boolean(data?.withdrawals.some((w) => w.status === 'pending'));
  const numericAmount = Number(amount);

  function handleContinue(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    if (!data) return;
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFieldErrors({ amount: 'Enter a valid amount greater than ₦0.' });
      return;
    }
    if (numericAmount > data.totals.available_balance) {
      setFieldErrors({
        amount: `Maximum available is ${formatNaira(data.totals.available_balance)}.`,
      });
      return;
    }
    setStep('confirm');
  }

  async function handleConfirmSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    if (!password) {
      setFieldErrors({ password: 'Enter your password to confirm.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message?: string }>('/lecturer/withdrawals', {
        method: 'POST',
        body: JSON.stringify({ amount: numericAmount, password }),
      });
      setAmount('');
      setPassword('');
      setStep('form');
      await load();
      onSuccessToast(res.message || 'Withdrawal request submitted.');
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setFieldErrors(err.fieldErrors);
      setError(err instanceof Error ? err.message : 'Could not submit withdrawal request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">Withdraw</h1>
        <p className="mt-1 text-[16px] text-[#5B6660]">
          Request payouts from your available earnings balance to your saved bank account.
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Request Panel */}
        <section className="rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6 space-y-5 lg:col-span-6">
          <div className="border-b border-[#DCE3DE] pb-4">
            <p className="text-[13px] font-medium text-[#5B6660]">Available for withdrawal</p>
            <p className="mt-1 text-[28px] font-bold text-[#0F5132] tabular-nums">
              {loading || !data ? '—' : formatNaira(data.totals.available_balance)}
            </p>
            {data && data.totals.pending_withdrawal > 0 && (
              <p className="mt-1 text-[13px] text-[#9A5B00] tabular-nums">
                {formatNaira(data.totals.pending_withdrawal)} currently held in a pending request
              </p>
            )}
          </div>

          {data && (
            <div className="flex flex-col gap-3 rounded-[8px] border border-[#DCE3DE] bg-[#F6F8F6] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <Landmark className="mt-0.5 h-5 w-5 shrink-0 text-[#0F5132]" aria-hidden="true" />
                <div>
                  <p className="text-[14px] font-semibold text-[#17211C]">
                    {data.bank_account
                      ? `${data.bank_account.bank_name} · •••• ${data.bank_account.account_number_last4}`
                      : 'No bank account saved'}
                  </p>
                  {data.bank_account && (
                    <p className="text-[13px] text-[#5B6660]">{data.bank_account.account_name}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onManageBank}
                className="min-h-[44px] text-left text-[14px] font-semibold text-[#0F5132] hover:underline whitespace-nowrap cursor-pointer"
              >
                {data.bank_account ? 'Change bank' : 'Add bank account'}
              </button>
            </div>
          )}

          {data && !data.email_verified && (
            <div className="rounded-[8px] border border-[#9A5B00]/40 bg-[#FFFBEB] p-4 text-[14px] text-[#9A5B00] space-y-2">
              <p>Your email address must be verified before you can withdraw funds.</p>
              <button
                type="button"
                onClick={onGoProfile}
                className="font-semibold text-[#0F5132] underline cursor-pointer"
              >
                Verify email on Profile
              </button>
            </div>
          )}

          {data && hasPending && (
            <div className="rounded-[8px] border border-[#9A5B00]/40 bg-[#FFFBEB] p-4 text-[14px] text-[#9A5B00]">
              You already have a pending withdrawal request. Only one request can be pending at a
              time.
            </div>
          )}

          {data && data.email_verified && data.bank_account && !hasPending && (
            <>
              {step === 'form' ? (
                <form onSubmit={handleContinue} className="space-y-4" noValidate>
                  <InputField
                    label="Withdrawal amount (₦)"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    max={data.totals.available_balance}
                    placeholder="e.g. 15000"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      if (fieldErrors.amount) setFieldErrors({});
                    }}
                    error={fieldErrors.amount}
                    required
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    disabled={data.totals.available_balance <= 0}
                  >
                    Continue to confirm
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleConfirmSubmit} className="space-y-4" noValidate>
                  <div className="rounded-[8px] border border-[#DCE3DE] bg-[#F6F8F6] p-4 text-[14px] space-y-1">
                    <p className="text-[#5B6660]">Confirm withdrawal request</p>
                    <p className="text-[18px] font-bold text-[#17211C] tabular-nums">
                      {formatNaira(numericAmount)}
                    </p>
                    <p className="text-[#5B6660]">
                      To {data.bank_account.bank_name} (•••• {data.bank_account.account_number_last4})
                    </p>
                  </div>
                  <InputField
                    label="Enter your password to confirm"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={fieldErrors.password}
                    required
                  />
                  <div className="flex flex-col-reverse gap-3 sm:flex-row">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setStep('form');
                        setPassword('');
                      }}
                      disabled={submitting}
                    >
                      Back
                    </Button>
                    <Button type="submit" variant="primary" fullWidth loading={submitting}>
                      Request withdrawal
                    </Button>
                  </div>
                </form>
              )}
            </>
          )}
        </section>

        {/* Past Withdrawal Requests */}
        <section className="space-y-4 lg:col-span-6">
          <h2 className="text-[18px] font-semibold text-[#17211C]">Withdrawal requests</h2>
          {loading ? (
            <div className="h-48 animate-pulse rounded-[12px] border border-[#DCE3DE] bg-white" />
          ) : !data || data.withdrawals.length === 0 ? (
            <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-8 text-center text-[15px] text-[#5B6660]">
              No withdrawal requests yet.
            </div>
          ) : (
            <div className="space-y-3">
              {data.withdrawals.map((w) => (
                <article
                  key={w.id}
                  className="rounded-[12px] border border-[#DCE3DE] bg-white p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[16px] font-bold text-[#17211C] tabular-nums">
                        {formatNaira(w.amount)}
                      </p>
                      <p className="text-[13px] text-[#5B6660]">
                        {w.bank_name} · •••• {w.account_number_last4}
                      </p>
                    </div>
                    <StatusBadge status={w.status} />
                  </div>
                  <p className="text-[13px] text-[#5B6660] tabular-nums">
                    {w.reference} · Requested {formatDate(w.requested_at)}
                  </p>
                  {w.note && <p className="text-[13px] text-[#5B6660]">{w.note}</p>}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

// Screen 8: Bank Account (with gateway account-name lookup, password & emailed OTP code)
export function LecturerBankAccountPage({
  onBack,
  onSuccessToast,
}: {
  onBack: () => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [banks, setBanks] = useState<NigerianBank[]>([]);
  const [savedAccount, setSavedAccount] = useState<BankAccount | null>(null);
  const [bankCode, setBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtp, setDemoOtp] = useState<{ to: string; code: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [lookingUp, setLookingUp] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    Promise.all([
      apiRequest<{ banks: NigerianBank[] }>('/lecturer/banks'),
      apiRequest<{ bank_account: BankAccount | null }>('/lecturer/bank-account'),
    ])
      .then(([banksRes, acctRes]) => {
        setBanks(banksRes.banks);
        setSavedAccount(acctRes.bank_account);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load bank details.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleLookupName() {
    setError('');
    setAccountName('');
    setFieldErrors({});
    if (!bankCode) {
      setFieldErrors({ bank_code: 'Select your bank first.' });
      return;
    }
    if (!/^\d{10}$/.test(accountNumber)) {
      setFieldErrors({ account_number: 'Enter a valid 10-digit account number.' });
      return;
    }
    setLookingUp(true);
    try {
      const res = await apiRequest<{ account_name: string }>('/lecturer/bank-account/resolve', {
        method: 'POST',
        body: JSON.stringify({ bank_code: bankCode, account_number: accountNumber }),
      });
      setAccountName(res.account_name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify account name.');
    } finally {
      setLookingUp(false);
    }
  }

  async function handleSendOtp() {
    setError('');
    setSendingOtp(true);
    try {
      const res = await apiRequest<{
        message?: string;
        demo_email_preview?: { to: string; code: string };
      }>('/lecturer/bank-account/send-otp', { method: 'POST' });
      setDemoOtp(res.demo_email_preview || null);
      onSuccessToast(res.message || 'Verification code sent to your email.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send code.');
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSaving(true);
    try {
      const res = await apiRequest<{ bank_account: BankAccount; message?: string }>(
        '/lecturer/bank-account',
        {
          method: 'PUT',
          body: JSON.stringify({
            bank_code: bankCode,
            account_number: accountNumber,
            account_name: accountName,
            password,
            otp_code: otpCode,
          }),
        }
      );
      setSavedAccount(res.bank_account);
      setBankCode('');
      setAccountNumber('');
      setAccountName('');
      setPassword('');
      setOtpCode('');
      setDemoOtp(null);
      onSuccessToast(res.message || 'Bank account updated.');
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setFieldErrors(err.fieldErrors);
      setError(err instanceof Error ? err.message : 'Could not save bank account.');
    } finally {
      setSaving(false);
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
        Back to Withdraw
      </button>

      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">Bank account</h1>
        <p className="mt-1 text-[16px] text-[#5B6660]">
          Only one bank account can be active at a time. Changes require your password and a code
          sent to your email.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      {!loading && savedAccount && (
        <section className="rounded-[12px] border border-[#DCE3DE] bg-white p-5">
          <p className="text-[13px] font-medium text-[#5B6660]">Current active account</p>
          <p className="mt-1 text-[18px] font-bold text-[#17211C]">{savedAccount.bank_name}</p>
          <p className="text-[15px] text-[#17211C] tabular-nums">
            Account ending in •••• {savedAccount.account_number_last4} · {savedAccount.account_name}
          </p>
        </section>
      )}

      <section className="rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6">
        <h2 className="border-b border-[#DCE3DE] pb-4 text-[18px] font-semibold text-[#17211C]">
          {savedAccount ? 'Update bank account' : 'Add bank account'}
        </h2>

        <form onSubmit={handleSave} className="mt-5 space-y-4" noValidate>
          <SelectField
            label="Bank"
            placeholder="Select bank"
            value={bankCode}
            onChange={(e) => {
              setBankCode(e.target.value);
              setAccountName('');
            }}
            error={fieldErrors.bank_code}
            options={banks.map((b) => ({ value: b.code, label: b.name }))}
            required
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <InputField
                label="Account number (10 digits)"
                inputMode="numeric"
                maxLength={10}
                placeholder="0123456789"
                value={accountNumber}
                onChange={(e) => {
                  setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10));
                  setAccountName('');
                }}
                error={fieldErrors.account_number}
                required
              />
            </div>
            <Button
              variant="secondary"
              loading={lookingUp}
              onClick={handleLookupName}
              className="w-full sm:w-auto shrink-0"
            >
              Look up name
            </Button>
          </div>

          <InputField
            label="Account name (verified by gateway)"
            value={accountName}
            placeholder="Tap Look up name to verify"
            readOnly
            disabled
            error={fieldErrors.account_name}
          />

          <div className="border-t border-[#DCE3DE] pt-4 space-y-4">
            <InputField
              label="Current password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              required
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <InputField
                  label="Email verification code (6 digits)"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  error={fieldErrors.otp_code}
                  required
                />
              </div>
              <Button
                variant="secondary"
                loading={sendingOtp}
                onClick={handleSendOtp}
                className="w-full sm:w-auto shrink-0"
              >
                Send code
              </Button>
            </div>

            {demoOtp && (
              <div className="rounded-[8px] border border-[#F2A900]/50 bg-[#FFFBEB] p-3 text-[13px] text-[#9A5B00]">
                <p className="flex items-center gap-1.5 font-semibold">
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Dummy email preview
                </p>
                <p className="mt-0.5 tabular-nums">
                  Code emailed to {demoOtp.to}:{' '}
                  <strong className="text-[15px] text-[#17211C]">{demoOtp.code}</strong>
                </p>
              </div>
            )}
          </div>

          <Button type="submit" variant="primary" fullWidth loading={saving}>
            Save account
          </Button>
        </form>
      </section>
    </div>
  );
}

// Screen 9: Lecturer Transactions & Statement Export
export function LecturerTransactionsPage({
  lecturer,
  onSuccessToast,
}: {
  lecturer: Lecturer;
  onSuccessToast: (msg: string) => void;
}) {
  const [rows, setRows] = useState<LecturerTransactionRecord[]>([]);
  const [typeFilter, setTypeFilter] = useState<'all' | 'sale' | 'withdrawal'>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);
      const res = await apiRequest<{ transactions: LecturerTransactionRecord[] }>(
        `/lecturer/transactions?${params.toString()}`
      );
      setRows(res.transactions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load transactions.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, fromDate, toDate]);

  useEffect(() => {
    load();
  }, [load]);

  function handleExportCsv() {
    triggerCsvDownload(
      'lecturer_statement.csv',
      ['Date', 'Type', 'Material / Bank', 'Student', 'Amount (NGN)', 'Reference', 'Status', 'Balance After (NGN)'],
      rows.map((r) => [
        new Date(r.date).toISOString().slice(0, 10),
        r.type === 'sale' ? 'Sale' : 'Withdrawal',
        r.description,
        r.student_name ? `${r.student_name} (${r.student_matric})` : '',
        r.amount,
        r.reference,
        r.status,
        r.balance_after,
      ])
    );
    onSuccessToast('Statement exported as CSV.');
  }

  async function handleExportPdf() {
    await downloadLecturerStatementPdf({
      lecturerName: lecturer.full_name,
      departmentName: lecturer.department_name,
      transactions: rows,
      filename: 'lecturer_statement.pdf',
    });
    onSuccessToast('Statement exported as PDF.');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#17211C]">Transactions</h1>
          <p className="mt-1 text-[16px] text-[#5B6660]">
            Complete ledger of every sale and withdrawal with running balance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={rows.length === 0} onClick={handleExportCsv}>
            <Download className="h-4 w-4" aria-hidden="true" />
            CSV
          </Button>
          <Button variant="primary" disabled={rows.length === 0} onClick={handleExportPdf}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <select
          aria-label="Filter by transaction type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | 'sale' | 'withdrawal')}
          className="min-h-[44px] w-full min-w-0 rounded-[8px] border border-[#DCE3DE] bg-white px-3.5 text-[15px] text-[#17211C]"
        >
          <option value="all">All types</option>
          <option value="sale">Sales only</option>
          <option value="withdrawal">Withdrawals only</option>
        </select>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          aria-label="From date"
          className="min-h-[44px] w-full min-w-0 rounded-[8px] border border-[#DCE3DE] bg-white px-3.5 text-[15px] text-[#17211C]"
        />
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          aria-label="To date"
          className="min-h-[44px] w-full min-w-0 rounded-[8px] border border-[#DCE3DE] bg-white px-3.5 text-[15px] text-[#17211C]"
        />
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading ? (
        <div className="h-60 animate-pulse rounded-[12px] border border-[#DCE3DE] bg-white" />
      ) : rows.length === 0 ? (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-8 text-center text-[15px] text-[#5B6660]">
          No transactions match your filters.
        </div>
      ) : (
        <>
          {/* Phone / tablet / small-laptop stacked cards */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
            {rows.map((tx) => (
              <article
                key={tx.id}
                className="rounded-[12px] border border-[#DCE3DE] bg-white p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#5B6660]">
                      {tx.type === 'sale' ? 'Sale' : 'Withdrawal'} · {formatDate(tx.date)}
                    </p>
                    <p className="truncate font-semibold text-[#17211C]">{tx.description}</p>
                    {tx.student_name && (
                      <p className="text-[13px] text-[#5B6660] tabular-nums">
                        {tx.student_name} · {tx.student_matric}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={tx.status} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3DE] pt-2 text-[14px] tabular-nums">
                  <span className={tx.amount >= 0 ? 'font-bold text-[#1B7F4B]' : 'font-bold text-[#B42318]'}>
                    {tx.amount >= 0 ? '+' : '-'}
                    {formatNaira(Math.abs(tx.amount))}
                  </span>
                  <span className="text-[#5B6660]">
                    Balance: <strong className="text-[#17211C]">{formatNaira(tx.balance_after)}</strong>
                  </span>
                </div>
              </article>
            ))}
          </div>

          {/* Wide desktop table */}
          <div className="hidden overflow-x-auto rounded-[12px] border border-[#DCE3DE] bg-white xl:block">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#DCE3DE] bg-[#F6F8F6] text-[13px] font-semibold text-[#5B6660]">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Material / Bank</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Balance after</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3DE] text-[14px]">
                {rows.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAFBF9]">
                    <td className="px-4 py-3.5 text-[#5B6660] tabular-nums whitespace-nowrap">
                      {formatDate(tx.date)}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#17211C] whitespace-nowrap">
                      {tx.type === 'sale' ? 'Sale' : 'Withdrawal'}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#17211C]">{tx.description}</p>
                      <p className="text-[12px] text-[#5B6660] tabular-nums">{tx.reference}</p>
                    </td>
                    <td className="px-4 py-3.5 text-[#5B6660]">
                      {tx.student_name ? (
                        <>
                          <p className="text-[#17211C]">{tx.student_name}</p>
                          <p className="text-[12px] tabular-nums">{tx.student_matric}</p>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-semibold tabular-nums whitespace-nowrap ${
                        tx.amount >= 0 ? 'text-[#1B7F4B]' : 'text-[#B42318]'
                      }`}
                    >
                      {tx.amount >= 0 ? '+' : '-'}
                      {formatNaira(Math.abs(tx.amount))}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-[#17211C] tabular-nums whitespace-nowrap">
                      {formatNaira(tx.balance_after)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

// Screen 10: Lecturer Profile
export function LecturerProfilePage({
  lecturer,
  onUpdated,
  onOpenVerifyLink,
  onLogout,
  onSuccessToast,
}: {
  lecturer: Lecturer;
  onUpdated: (l: Lecturer) => void;
  onOpenVerifyLink: (link: string) => void;
  onLogout: () => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [phone, setPhone] = useState(lecturer.phone);
  const [email, setEmail] = useState(lecturer.email);
  const [emailChangePassword, setEmailChangePassword] = useState('');
  const [demoLink, setDemoLink] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState('');
  const [profileFieldErrs, setProfileFieldErrs] = useState<Record<string, string>>({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [pwFieldErrs, setPwFieldErrs] = useState<Record<string, string>>({});
  const [savingPw, setSavingPw] = useState(false);

  const emailChanged = email.trim().toLowerCase() !== lecturer.email.toLowerCase();
  const isVerified = Boolean(lecturer.email_verified_at);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileErr('');
    setProfileFieldErrs({});
    setSavingProfile(true);
    try {
      const res = await apiRequest<{
        lecturer: Lecturer;
        demo_verification_link?: string;
        message?: string;
      }>('/lecturer/profile', {
        method: 'PUT',
        body: JSON.stringify({
          phone,
          email: email.trim(),
          current_password: emailChangePassword,
        }),
      });
      onUpdated(res.lecturer);
      setEmailChangePassword('');
      if (res.demo_verification_link) setDemoLink(res.demo_verification_link);
      onSuccessToast(res.message || 'Profile saved.');
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setProfileFieldErrs(err.fieldErrors);
      setProfileErr(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSendVerify() {
    setProfileErr('');
    try {
      const res = await apiRequest<{ demo_verification_link?: string; message?: string }>(
        '/lecturer/email/send-verification',
        { method: 'POST' }
      );
      if (res.demo_verification_link) setDemoLink(res.demo_verification_link);
      onSuccessToast(res.message || 'Verification link sent.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Could not send verification link.');
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwErr('');
    setPwFieldErrs({});
    setSavingPw(true);
    try {
      const res = await apiRequest<{ message?: string }>('/lecturer/password', {
        method: 'PUT',
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onSuccessToast(res.message || 'Password updated.');
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setPwFieldErrs(err.fieldErrors);
      setPwErr(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">Profile</h1>
        <p className="mt-1 text-[16px] text-[#5B6660]">
          Update your contact details or password. Name and department are managed by the admin.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Account Details */}
        <section className="rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6 space-y-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3DE] pb-4">
            <h2 className="text-[18px] font-semibold text-[#17211C]">Account details</h2>
            <StatusBadge status={isVerified ? 'verified' : 'unverified'} />
          </div>

          <dl className="divide-y divide-[#DCE3DE] text-[14px]">
            <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <dt className="flex shrink-0 items-center gap-1.5 text-[#5B6660]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Full name
              </dt>
              <dd className="font-semibold text-[#17211C] break-words sm:text-right">{lecturer.full_name}</dd>
            </div>
            <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <dt className="flex shrink-0 items-center gap-1.5 text-[#5B6660]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Department
              </dt>
              <dd className="font-semibold text-[#17211C] break-words sm:text-right">{lecturer.department_name}</dd>
            </div>
          </dl>

          {profileErr && <ErrorBanner message={profileErr} />}

          {!isVerified && (
            <Button variant="secondary" onClick={handleSendVerify}>
              Verify email
            </Button>
          )}

          {lecturer.pending_email && (
            <p className="text-[13px] text-[#9A5B00]">
              Pending email change: <strong>{lecturer.pending_email}</strong> (takes effect after
              tapping the verification link).
            </p>
          )}

          {demoLink && (
            <div className="rounded-[8px] border border-[#F2A900]/50 bg-[#FFFBEB] p-3 text-[13px] text-[#9A5B00]">
              <p className="font-semibold">Dummy email preview (expires in 24 hours)</p>
              <button
                type="button"
                onClick={() => onOpenVerifyLink(demoLink)}
                className="mt-1 font-semibold text-[#0F5132] underline cursor-pointer text-left"
              >
                Open verification link
              </button>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4 border-t border-[#DCE3DE] pt-4" noValidate>
            <InputField
              label="Phone number"
              type="tel"
              maxLength={11}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
              error={profileFieldErrs.phone}
              required
            />
            <InputField
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={profileFieldErrs.email}
              required
            />
            {emailChanged && (
              <InputField
                label="Current password (required to change email)"
                type="password"
                value={emailChangePassword}
                onChange={(e) => setEmailChangePassword(e.target.value)}
                error={profileFieldErrs.current_password}
                required
              />
            )}
            <Button type="submit" variant="primary" fullWidth loading={savingProfile}>
              Save changes
            </Button>
          </form>

          <div className="border-t border-[#DCE3DE] pt-4">
            <Button
              variant="ghost"
              onClick={onLogout}
              className="border border-[#B42318]/40 text-[#B42318] hover:bg-[#FEF3F2]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Log out
            </Button>
          </div>
        </section>

        {/* Change Password */}
        <section className="rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6 lg:col-span-6">
          <h2 className="border-b border-[#DCE3DE] pb-4 text-[18px] font-semibold text-[#17211C]">
            Change password
          </h2>
          <form onSubmit={handleChangePassword} className="mt-5 space-y-4" noValidate>
            {pwErr && <ErrorBanner message={pwErr} />}
            <InputField
              label="Current password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              error={pwFieldErrs.current_password}
              required
            />
            <InputField
              label="New password"
              type="password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={pwFieldErrs.new_password}
              required
            />
            <InputField
              label="Confirm new password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={pwFieldErrs.confirm_password}
              required
            />
            <Button type="submit" variant="primary" fullWidth loading={savingPw}>
              Update password
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
