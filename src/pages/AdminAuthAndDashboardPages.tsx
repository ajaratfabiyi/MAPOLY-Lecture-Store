import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  BookOpen,
  Clock,
  GraduationCap,
  KeyRound,
  MailCheck,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApiError, apiRequest, formatDateTime, formatNaira } from '../api';
import type { AdminDashboardData, AdminUser } from '../adminTypes';
import type { PieSlicePoint } from '../lecturerTypes';
import {
  Button,
  ErrorBanner,
  InputField,
  MapolyLogo,
  StatusBadge,
} from '../components/ui';

function AdminAuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh w-full flex-col justify-center overflow-x-clip bg-[#F6F8F6] px-4 py-8 pt-safe pb-safe sm:px-6">
      <div className="mx-auto w-full max-w-[440px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <MapolyLogo size={48} />
          <p className="mt-3 text-[13px] font-semibold uppercase tracking-wide text-[#0F5132]">
            MAPOLY Admin Portal
          </p>
          <h1 className="mt-1 text-[24px] font-bold text-[#17211C]">{title}</h1>
          <p className="mt-1 text-[15px] text-[#5B6660]">{subtitle}</p>
        </div>
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

export function AdminLoginPage({
  onSuccess,
  onGoForgot,
  onGoStudentLogin,
  onGoLecturerLogin,
}: {
  onSuccess: (admin: AdminUser) => void;
  onGoForgot: () => void;
  onGoStudentLogin: () => void;
  onGoLecturerLogin: () => void;
}) {
  const [step, setStep] = useState<'credentials' | 'otp'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleCredentials(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setLoading(true);
    try {
      const res = await apiRequest<{
        otp_required: boolean;
        email: string;
        message: string;
        demo_email_preview?: { to: string; code: string };
      }>('/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setDemoCode(res.demo_email_preview?.code || '');
      setOtp('');
      setStep('otp');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Unable to sign in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setLoading(true);
    try {
      const res = await apiRequest<{ admin: AdminUser }>('/admin/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, code: otp }),
      });
      onSuccess(res.admin);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Unable to verify code. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  if (step === 'otp') {
    return (
      <AdminAuthShell
        title="Enter login code"
        subtitle={`We sent a 6-digit one-time code to ${email}`}
      >
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          {error && <ErrorBanner message={error} />}

          {demoCode && (
            <div className="flex items-start gap-2.5 rounded-[8px] border border-[#F2A900]/40 bg-[#FFFBEB] p-3.5 text-[13px] text-[#17211C]">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#9A5B00]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#9A5B00]">Dummy email preview</p>
                <p className="mt-0.5 text-[#5B6660]">
                  Your 6-digit admin sign-in code is{' '}
                  <strong className="font-bold tracking-widest text-[#17211C] tabular-nums">
                    {demoCode}
                  </strong>
                </p>
              </div>
            </div>
          )}

          <InputField
            label="6-digit one-time code"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            error={fieldErrors.code}
            required
          />

          <Button type="submit" variant="primary" fullWidth loading={loading}>
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Verify and sign in
          </Button>

          <button
            type="button"
            onClick={() => {
              setStep('credentials');
              setError('');
              setDemoCode('');
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 text-[14px] font-medium text-[#0F5132] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to email &amp; password
          </button>
        </form>
      </AdminAuthShell>
    );
  }

  return (
    <AdminAuthShell
      title="Admin sign in"
      subtitle="Authorized administrators only. A 6-digit email code is required at every login."
    >
      <form onSubmit={handleCredentials} className="space-y-4">
        {error && <ErrorBanner message={error} />}

        <InputField
          label="Admin email address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@mapoly.edu.ng"
          autoComplete="email"
          error={fieldErrors.email}
          required
        />

        <InputField
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          autoComplete="current-password"
          error={fieldErrors.password}
          required
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onGoForgot}
            className="text-[13px] font-semibold text-[#0F5132] hover:underline cursor-pointer"
          >
            Forgot password?
          </button>
        </div>

        <Button type="submit" variant="primary" fullWidth loading={loading}>
          Continue to email verification
        </Button>

        <div className="rounded-[8px] border border-[#DCE3DE] bg-[#F6F8F6] p-3 text-[13px] text-[#5B6660]">
          <p className="font-semibold text-[#17211C]">Test admin account</p>
          <p className="mt-1 tabular-nums">Email: admin@mapoly.edu.ng</p>
          <p className="tabular-nums">Password: Password123</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-[#DCE3DE] pt-4 text-[13px]">
          <button
            type="button"
            onClick={onGoStudentLogin}
            className="font-medium text-[#5B6660] hover:text-[#0F5132] hover:underline cursor-pointer"
          >
            Student portal
          </button>
          <span className="text-[#DCE3DE]" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            onClick={onGoLecturerLogin}
            className="font-medium text-[#5B6660] hover:text-[#0F5132] hover:underline cursor-pointer"
          >
            Lecturer portal
          </button>
        </div>
      </form>
    </AdminAuthShell>
  );
}

export function AdminForgotPasswordPage({ onGoLogin }: { onGoLogin: () => void }) {
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{
        message: string;
        demo_email_preview?: { to: string; code: string };
      }>('/admin/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(res.message);
      setDemoCode(res.demo_email_preview?.code || '');
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setLoading(true);
    try {
      await apiRequest('/admin/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email,
          code,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      setStep('done');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Unable to reset password.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AdminAuthShell
      title="Reset admin password"
      subtitle={
        step === 'request'
          ? 'Enter your admin email address to receive a 6-digit reset code.'
          : step === 'reset'
          ? 'Enter the code sent to your email and choose a new password.'
          : 'Your password has been updated.'
      }
    >
      {step === 'request' && (
        <form onSubmit={handleRequest} className="space-y-4">
          {error && <ErrorBanner message={error} />}
          <InputField
            label="Admin email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@mapoly.edu.ng"
            required
          />
          <Button type="submit" variant="primary" fullWidth loading={loading}>
            Send reset code
          </Button>
          <button
            type="button"
            onClick={onGoLogin}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 text-[14px] font-medium text-[#0F5132] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to login
          </button>
        </form>
      )}

      {step === 'reset' && (
        <form onSubmit={handleReset} className="space-y-4">
          {error && <ErrorBanner message={error} />}
          {message && (
            <p className="rounded-[8px] border border-[#DCE3DE] bg-[#F6F8F6] p-3 text-[13px] text-[#5B6660]">
              {message}
            </p>
          )}
          {demoCode && (
            <div className="rounded-[8px] border border-[#F2A900]/40 bg-[#FFFBEB] p-3 text-[13px] text-[#9A5B00]">
              Dummy email preview code:{' '}
              <strong className="tracking-widest text-[#17211C] tabular-nums">{demoCode}</strong>
            </div>
          )}
          <InputField
            label="6-digit reset code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            error={fieldErrors.code}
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
          <Button type="submit" variant="primary" fullWidth loading={loading}>
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            Update password
          </Button>
        </form>
      )}

      {step === 'done' && (
        <div className="space-y-4 text-center">
          <p className="text-[15px] text-[#5B6660]">
            You can now sign in with your new admin password and email OTP.
          </p>
          <Button variant="primary" fullWidth onClick={onGoLogin}>
            Go to admin login
          </Button>
        </div>
      )}
    </AdminAuthShell>
  );
}

function PieCard({ title, subtitle, data }: { title: string; subtitle: string; data: PieSlicePoint[] }) {
  return (
    <div className="flex flex-col rounded-[12px] border border-[#DCE3DE] bg-white p-5">
      <h2 className="text-[16px] font-semibold text-[#17211C]">{title}</h2>
      <p className="text-[13px] text-[#5B6660]">{subtitle}</p>
      {data.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center text-[14px] text-[#5B6660]">
          No sales data yet.
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="h-[200px] w-full shrink-0 sm:w-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={82}
                  paddingAngle={2}
                >
                  {data.map((entry, idx) => (
                    <Cell key={`${entry.name}-${idx}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatNaira(Number(value) || 0)}
                  contentStyle={{
                    borderRadius: 8,
                    borderColor: '#DCE3DE',
                    fontSize: 13,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="min-w-0 flex-1 space-y-2.5 text-[13px]">
            {data.map((slice) => (
              <li key={slice.name} className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-sm"
                    style={{ backgroundColor: slice.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-[#17211C]">{slice.name}</span>
                </span>
                <span className="shrink-0 font-semibold text-[#17211C] tabular-nums">
                  {slice.percentage}% · {formatNaira(slice.value)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function AdminDashboardPage({
  onOpenWithdrawals,
  onOpenAccounting,
  onOpenStudents,
  onOpenLecturers,
  onOpenMaterials,
  onRefreshMeta,
}: {
  onOpenWithdrawals: () => void;
  onOpenAccounting: () => void;
  onOpenStudents: () => void;
  onOpenLecturers: () => void;
  onOpenMaterials: () => void;
  onRefreshMeta: () => void;
}) {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<AdminDashboardData>('/admin/dashboard');
      setData(res);
      onRefreshMeta();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [onRefreshMeta]);

  useEffect(() => {
    load();
  }, [load]);

  const totals = data?.totals;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#17211C]">Admin Dashboard</h1>
          <p className="mt-1 text-[15px] text-[#5B6660]">
            Store-wide sales, lecturer payouts, and activity summary
            {data ? ` · Platform charge: ${data.platform_charge_percent}%` : ''}
          </p>
        </div>
        <Button variant="secondary" onClick={onOpenAccounting}>
          Open accounting
        </Button>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {/* Pending withdrawals callout */}
      {!loading && totals && totals.pending_withdrawals_count > 0 && (
        <div className="flex flex-col gap-3 rounded-[12px] border border-[#F2A900]/50 bg-[#FFFBEB] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#9A5B00]" aria-hidden="true" />
            <div>
              <p className="text-[15px] font-semibold text-[#17211C]">
                {totals.pending_withdrawals_count} pending withdrawal request
                {totals.pending_withdrawals_count === 1 ? '' : 's'} totaling{' '}
                <span className="tabular-nums">
                  {formatNaira(totals.pending_withdrawals_amount)}
                </span>
              </p>
              <p className="text-[13px] text-[#5B6660]">
                Review full bank details and mark as Paid, Rejected, or Failed.
              </p>
            </div>
          </div>
          <Button variant="primary" onClick={onOpenWithdrawals} className="shrink-0">
            Review now
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}

      {/* Primary KPI totals */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 sm:gap-4">
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-5">
          <div className="flex items-center justify-between text-[#5B6660]">
            <span className="text-[13px] font-medium">Total sales</span>
            <Banknote className="h-4 w-4 text-[#0F5132]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-[26px] font-bold text-[#17211C] tabular-nums">
            {loading ? '—' : formatNaira(totals?.total_sales ?? 0)}
          </p>
          <p className="mt-1 text-[13px] text-[#5B6660] tabular-nums">
            {loading ? '—' : `${totals?.copies_sold ?? 0} copies sold`}
          </p>
        </div>

        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-5">
          <div className="flex items-center justify-between text-[#5B6660]">
            <span className="text-[13px] font-medium">Platform fees &amp; charge</span>
            <ShieldCheck className="h-4 w-4 text-[#0F5132]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-[26px] font-bold text-[#0F5132] tabular-nums">
            {loading
              ? '—'
              : formatNaira(
                  (totals?.platform_fees_collected ?? 0) + (totals?.platform_charge ?? 0)
                )}
          </p>
          <p className="mt-1 text-[13px] text-[#5B6660]">
            {loading
              ? '—'
              : `Checkout fee: ${formatNaira(data?.platform_fee_naira ?? 500)} · Deduction: ${
                  data?.platform_charge_percent ?? 0
                }%`}
          </p>
        </div>

        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-5">
          <div className="flex items-center justify-between text-[#5B6660]">
            <span className="text-[13px] font-medium">Lecturers&apos; earnings</span>
            <Users className="h-4 w-4 text-[#0F5132]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-[26px] font-bold text-[#17211C] tabular-nums">
            {loading ? '—' : formatNaira(totals?.lecturers_earnings ?? 0)}
          </p>
          <p className="mt-1 text-[13px] text-[#5B6660]">Net earned after charges</p>
        </div>

        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-5">
          <div className="flex items-center justify-between text-[#5B6660]">
            <span className="text-[13px] font-medium">Paid out</span>
            <Wallet className="h-4 w-4 text-[#1B7F4B]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-[26px] font-bold text-[#1B7F4B] tabular-nums">
            {loading ? '—' : formatNaira(totals?.total_paid_out ?? 0)}
          </p>
          <p className="mt-1 text-[13px] text-[#5B6660]">Completed withdrawals</p>
        </div>

        <button
          type="button"
          onClick={onOpenWithdrawals}
          className="rounded-[12px] border border-[#DCE3DE] bg-white p-5 text-left transition-colors hover:border-[#9A5B00]/50 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#5B6660]">
            <span className="text-[13px] font-medium">Pending withdrawals</span>
            <Clock className="h-4 w-4 text-[#9A5B00]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-[26px] font-bold text-[#9A5B00] tabular-nums">
            {loading ? '—' : formatNaira(totals?.pending_withdrawals_amount ?? 0)}
          </p>
          <p className="mt-1 text-[13px] text-[#5B6660] tabular-nums">
            {loading ? '—' : `${totals?.pending_withdrawals_count ?? 0} awaiting action`}
          </p>
        </button>

        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-5">
          <div className="flex items-center justify-between text-[#5B6660]">
            <span className="text-[13px] font-medium">Unpaid lecturer balance</span>
            <Wallet className="h-4 w-4 text-[#5B6660]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-[26px] font-bold text-[#17211C] tabular-nums">
            {loading ? '—' : formatNaira(totals?.unpaid_balance ?? 0)}
          </p>
          <p className="mt-1 text-[13px] text-[#5B6660]">Still available to withdraw</p>
        </div>
      </section>

      {/* Quick counts */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <button
          type="button"
          onClick={onOpenStudents}
          className="flex items-center justify-between rounded-[12px] border border-[#DCE3DE] bg-white px-5 py-4 text-left hover:border-[#0F5132]/40 cursor-pointer"
        >
          <div>
            <p className="text-[13px] text-[#5B6660]">Students</p>
            <p className="text-[22px] font-bold text-[#17211C] tabular-nums">
              {loading ? '—' : totals?.students_count ?? 0}
            </p>
          </div>
          <GraduationCap className="h-6 w-6 text-[#0F5132]" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onOpenLecturers}
          className="flex items-center justify-between rounded-[12px] border border-[#DCE3DE] bg-white px-5 py-4 text-left hover:border-[#0F5132]/40 cursor-pointer"
        >
          <div>
            <p className="text-[13px] text-[#5B6660]">Lecturers</p>
            <p className="text-[22px] font-bold text-[#17211C] tabular-nums">
              {loading ? '—' : totals?.lecturers_count ?? 0}
            </p>
          </div>
          <Users className="h-6 w-6 text-[#0F5132]" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onOpenMaterials}
          className="flex items-center justify-between rounded-[12px] border border-[#DCE3DE] bg-white px-5 py-4 text-left hover:border-[#0F5132]/40 cursor-pointer"
        >
          <div>
            <p className="text-[13px] text-[#5B6660]">Materials</p>
            <p className="text-[22px] font-bold text-[#17211C] tabular-nums">
              {loading ? '—' : totals?.materials_count ?? 0}
            </p>
          </div>
          <BookOpen className="h-6 w-6 text-[#0F5132]" aria-hidden="true" />
        </button>
      </section>

      {/* 4 Recharts Visualizations */}
      {!loading && data && (
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {/* Chart 1: Sales last 12 months */}
          <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-5">
            <h2 className="text-[16px] font-semibold text-[#17211C]">Sales last 12 months</h2>
            <p className="text-[13px] text-[#5B6660]">Gross revenue per month in naira</p>
            <div className="mt-4 h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.sales_last_12_months} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE7" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#5B6660' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => (v >= 1000 ? `₦${Math.round(v / 1000)}k` : `₦${v}`)}
                    tick={{ fontSize: 12, fill: '#5B6660' }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip
                    formatter={(val) => [formatNaira(Number(val) || 0), 'Sales']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.label || ''}
                    contentStyle={{ borderRadius: 8, borderColor: '#DCE3DE', fontSize: 13 }}
                  />
                  <Bar dataKey="value" fill="#0F5132" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Top 10 materials by sales */}
          <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-5">
            <h2 className="text-[16px] font-semibold text-[#17211C]">Top 10 materials by sales</h2>
            <p className="text-[13px] text-[#5B6660]">Highest earning course materials</p>
            {data.top_materials.length === 0 ? (
              <div className="flex h-[260px] items-center justify-center text-[14px] text-[#5B6660]">
                No material sales yet.
              </div>
            ) : (
              <div className="mt-4 h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.top_materials}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE7" horizontal={false} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => (v >= 1000 ? `₦${Math.round(v / 1000)}k` : `₦${v}`)}
                      tick={{ fontSize: 11, fill: '#5B6660' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="course_code"
                      tick={{ fontSize: 11, fill: '#17211C' }}
                      axisLine={false}
                      tickLine={false}
                      width={68}
                    />
                    <Tooltip
                      formatter={(val) => [formatNaira(Number(val) || 0), 'Sales']}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.name || ''}
                      contentStyle={{ borderRadius: 8, borderColor: '#DCE3DE', fontSize: 13 }}
                    />
                    <Bar dataKey="sales" fill="#F2A900" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Chart 3: Sales by department */}
          <PieCard
            title="Sales by department"
            subtitle="Revenue share across departments"
            data={data.sales_by_department}
          />

          {/* Chart 4: Sales by material type */}
          <PieCard
            title="Sales by material type"
            subtitle="Note, Textbook, Workbook, and Manual split"
            data={data.sales_by_type}
          />
        </section>
      )}

      {/* Recent sales */}
      <section className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white">
        <div className="flex items-center justify-between border-b border-[#DCE3DE] px-5 py-4">
          <h2 className="text-[16px] font-semibold text-[#17211C]">Recent sales</h2>
          <button
            type="button"
            onClick={onOpenAccounting}
            className="text-[13px] font-semibold text-[#0F5132] hover:underline cursor-pointer"
          >
            View all
          </button>
        </div>

        {loading ? (
          <div className="p-5 text-[14px] text-[#5B6660]">Loading recent sales...</div>
        ) : !data || data.recent_sales.length === 0 ? (
          <div className="p-5 text-[14px] text-[#5B6660]">No sales recorded yet.</div>
        ) : (
          <ul className="divide-y divide-[#DCE3DE]">
            {data.recent_sales.map((sale) => (
              <li
                key={sale.id}
                className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-[#17211C]">
                    {sale.course_code} · {sale.material_title}
                  </p>
                  <p className="text-[13px] text-[#5B6660]">
                    {sale.student_name} ({sale.matric_no}) · {sale.department_name}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="text-[12px] text-[#5B6660]">{formatDateTime(sale.date)}</span>
                  <span className="text-[14px] font-bold text-[#17211C] tabular-nums">
                    {formatNaira(sale.amount)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Pending withdrawal snapshot */}
      {!loading && data && data.pending_withdrawals.length > 0 && (
        <section className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white">
          <div className="flex items-center justify-between border-b border-[#DCE3DE] px-5 py-4">
            <h2 className="text-[16px] font-semibold text-[#17211C]">Pending withdrawal queue</h2>
            <button
              type="button"
              onClick={onOpenWithdrawals}
              className="text-[13px] font-semibold text-[#0F5132] hover:underline cursor-pointer"
            >
              Manage payouts
            </button>
          </div>
          <ul className="divide-y divide-[#DCE3DE]">
            {data.pending_withdrawals.slice(0, 5).map((w) => (
              <li
                key={w.id}
                className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#17211C]">{w.lecturer_name}</p>
                  <p className="text-[13px] text-[#5B6660] tabular-nums">
                    {w.bank_name} •••• {w.account_number_last4} · {formatDateTime(w.requested_at)}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <StatusBadge status={w.status} />
                  <span className="text-[14px] font-bold text-[#17211C] tabular-nums">
                    {formatNaira(w.amount)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
