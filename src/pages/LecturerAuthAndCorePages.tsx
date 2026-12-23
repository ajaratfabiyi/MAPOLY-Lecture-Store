import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Info,
  Lock,
  Mail,
  Search,
  XCircle,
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
import { ApiError, apiRequest, formatDate, formatNaira } from '../api';
import { downloadBuyersPdf, triggerCsvDownload } from '../lecturerExports';
import type {
  Lecturer,
  LecturerDashboardData,
  LecturerMaterialDetail,
  LecturerMaterialSummary,
  PieSlicePoint,
} from '../lecturerTypes';
import type { MaterialType } from '../types';
import {
  Button,
  EmptyState,
  ErrorBanner,
  InputField,
  LoadingCardGrid,
  MapolyLogo,
  MaterialTypeVisual,
  StatusBadge,
} from '../components/ui';

function LectAuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh overflow-x-clip bg-[#F6F8F6] lg:grid lg:grid-cols-12">
      <aside className="hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:bg-[#0F5132] lg:p-10 xl:p-14 lg:text-white">
        <div className="flex items-center gap-3">
          <MapolyLogo size={42} inverted />
          <div className="min-w-0">
            <p className="truncate text-[18px] font-bold leading-tight">MAPOLY Lecture Store</p>
            <p className="truncate text-[13px] text-white/80">Lecturer Accounting Portal</p>
          </div>
        </div>
        <div className="max-w-md space-y-5">
          <div className="h-1 w-12 rounded-full bg-[#F2A900]" aria-hidden="true" />
          <h2 className="text-[26px] xl:text-[28px] font-bold leading-tight tracking-tight">
            Track every lecture sale, buyer record, and withdrawal in one ledger.
          </h2>
          <p className="text-[15px] xl:text-[16px] leading-relaxed text-white/85">
            Monitor copies sold across your assigned courses, export verified buyer lists and
            account statements, and request payouts to your verified bank account.
          </p>
        </div>
        <p className="text-[13px] text-white/70">
          Moshood Abiola Polytechnic · Lecturer Portal
        </p>
      </aside>

      <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-10 lg:col-span-7 lg:px-10 xl:px-16">
        <div className="w-full max-w-[480px]">
          <div className="mb-5 flex items-center gap-3 sm:mb-6 lg:hidden">
            <MapolyLogo size={40} />
            <div className="min-w-0">
              <p className="truncate text-[18px] font-bold leading-tight text-[#17211C]">
                MAPOLY Lecture Store
              </p>
              <p className="truncate text-[13px] text-[#5B6660]">Lecturer Portal</p>
            </div>
          </div>

          <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-8">
            <h1 className="text-[22px] sm:text-[24px] font-bold text-[#17211C]">{title}</h1>
            <p className="mt-1.5 text-[15px] text-[#5B6660]">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Screen 1: Lecturer Login (/login/lect)
export function LecturerLoginPage({
  onSuccess,
  onGoForgot,
  onGoSetPasswordDemo,
  onGoStudentLogin,
}: {
  onSuccess: (lecturer: Lecturer) => void;
  onGoForgot: () => void;
  onGoSetPasswordDemo: () => void;
  onGoStudentLogin: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter both your email address and password.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest<{ lecturer: Lecturer }>('/lecturer/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      onSuccess(data.lecturer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <LectAuthShell
      title="Lecturer log in"
      subtitle="Use your official email address and password to view your earnings and sales."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && <ErrorBanner message={error} />}

        <InputField
          label="Email address"
          type="email"
          placeholder="lecturer@mapoly.edu.ng"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
        />

        <InputField
          label="Password"
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <button
            type="button"
            onClick={onGoSetPasswordDemo}
            className="min-h-[44px] text-[13px] font-medium text-[#5B6660] hover:text-[#0F5132] hover:underline cursor-pointer"
          >
            Set password link
          </button>
          <button
            type="button"
            onClick={onGoForgot}
            className="min-h-[44px] text-[14px] font-medium text-[#0F5132] hover:underline cursor-pointer"
          >
            Forgot password?
          </button>
        </div>

        <Button type="submit" variant="primary" fullWidth loading={loading}>
          Log in
        </Button>

        <p className="pt-2 text-center text-[14px] text-[#5B6660]">
          Are you a student?{' '}
          <button
            type="button"
            onClick={onGoStudentLogin}
            className="font-semibold text-[#0F5132] hover:underline cursor-pointer"
          >
            Go to Student Portal
          </button>
        </p>

        <div className="mt-4 rounded-[8px] border border-[#DCE3DE] bg-[#F6F8F6] p-3.5 text-[13px] text-[#5B6660]">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F5132]" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold text-[#17211C]">Test lecturer accounts</p>
              <p className="break-all">
                Dr. Bakare (verified):{' '}
                <span className="font-medium text-[#17211C]">tunde.bakare@mapoly.edu.ng</span>
              </p>
              <p className="break-all">
                Mrs. Adeyemi (unverified):{' '}
                <span className="font-medium text-[#17211C]">folake.adeyemi@mapoly.edu.ng</span>
              </p>
              <p>
                Password: <span className="font-medium text-[#17211C]">Password123</span>
              </p>
            </div>
          </div>
        </div>
      </form>
    </LectAuthShell>
  );
}

// Screen 2: Set password from admin-emailed 24h link
export function LecturerSetPasswordPage({
  token,
  onGoLogin,
}: {
  token: string;
  onGoLogin: () => void;
}) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const errs: Record<string, string> = {};
    if (password.length < 8) errs.password = 'Password must be at least 8 characters.';
    if (confirmPassword !== password) errs.confirm_password = 'Passwords do not match.';
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/lecturer/auth/set-password', {
        method: 'POST',
        body: JSON.stringify({ token, password, confirm_password: confirmPassword }),
      });
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setFieldErrors(err.fieldErrors);
      setError(err instanceof Error ? err.message : 'Unable to save password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <LectAuthShell
      title="Set your password"
      subtitle="Create a password for your lecturer account. Saving also verifies your email address."
    >
      {done ? (
        <div className="space-y-5 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#1B7F4B]" aria-hidden="true" />
          <p className="text-[16px] text-[#17211C]">
            Your password has been saved and your email is verified.
          </p>
          <Button variant="primary" fullWidth onClick={onGoLogin}>
            Log in to lecturer portal
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && <ErrorBanner message={error} />}
          <InputField
            label="New password"
            type="password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
            }}
            error={fieldErrors.password}
            required
          />
          <InputField
            label="Confirm password"
            type="password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (fieldErrors.confirm_password) {
                setFieldErrors((p) => ({ ...p, confirm_password: '' }));
              }
            }}
            error={fieldErrors.confirm_password}
            required
          />
          <Button type="submit" variant="primary" fullWidth loading={loading}>
            Save password
          </Button>
          <button
            type="button"
            onClick={onGoLogin}
            className="flex min-h-[44px] w-full items-center justify-center text-[14px] font-medium text-[#5B6660] hover:text-[#17211C] cursor-pointer"
          >
            Back to log in
          </button>
        </form>
      )}
    </LectAuthShell>
  );
}

// Screen 3: Lecturer Forgot Password
export function LecturerForgotPasswordPage({ onGoLogin }: { onGoLogin: () => void }) {
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [demoEmail, setDemoEmail] = useState<{ to: string; code: string } | null>(null);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{
        message?: string;
        demo_email_preview?: { to: string; code: string };
      }>('/lecturer/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setMessage(
        res.message ||
          'If that email address belongs to an active lecturer account, a 6-digit reset code has been sent.'
      );
      setDemoEmail(res.demo_email_preview || null);
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset code.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const errs: Record<string, string> = {};
    if (!/^\d{6}$/.test(code.trim())) errs.code = 'Enter the 6-digit code.';
    if (newPassword.length < 8) errs.new_password = 'Password must be at least 8 characters.';
    if (confirmPassword !== newPassword) errs.confirm_password = 'Passwords do not match.';
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/lecturer/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          code: code.trim(),
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      setStep('done');
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setFieldErrors(err.fieldErrors);
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <LectAuthShell
      title="Forgot password"
      subtitle={
        step === 'request'
          ? 'Enter your email address to receive a 6-digit one-time code.'
          : step === 'reset'
          ? message
          : 'Your password has been updated.'
      }
    >
      {step === 'request' && (
        <form onSubmit={handleRequest} className="space-y-4" noValidate>
          {error && <ErrorBanner message={error} />}
          <InputField
            label="Email address"
            type="email"
            placeholder="lecturer@mapoly.edu.ng"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" fullWidth loading={loading}>
            Send reset code
          </Button>
          <button
            type="button"
            onClick={onGoLogin}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 text-[14px] font-medium text-[#0F5132] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to log in
          </button>
        </form>
      )}

      {step === 'reset' && (
        <form onSubmit={handleReset} className="space-y-4" noValidate>
          {error && <ErrorBanner message={error} />}
          {demoEmail && (
            <div className="rounded-[8px] border border-[#F2A900]/50 bg-[#FFFBEB] p-3.5 text-[13px] text-[#9A5B00]">
              <p className="flex items-center gap-1.5 font-semibold">
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                Dummy email preview (expires in 10 minutes)
              </p>
              <p className="mt-1 tabular-nums">
                Code emailed to {demoEmail.to}:{' '}
                <strong className="text-[15px] text-[#17211C]">{demoEmail.code}</strong>
              </p>
            </div>
          )}
          <InputField
            label="One-time code (6 digits)"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            error={fieldErrors.code}
            required
          />
          <InputField
            label="New password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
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
            Reset password
          </Button>
        </form>
      )}

      {step === 'done' && (
        <div className="space-y-5 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#1B7F4B]" aria-hidden="true" />
          <p className="text-[16px] text-[#17211C]">
            Your password has been reset and your email is verified.
          </p>
          <Button variant="primary" fullWidth onClick={onGoLogin}>
            Go to log in
          </Button>
        </div>
      )}
    </LectAuthShell>
  );
}

// Lecturer email verification handler (/lect/verify-email?token=...)
export function LecturerVerifyEmailPage({
  token,
  isLoggedIn,
  onVerified,
  onContinue,
}: {
  token: string;
  isLoggedIn: boolean;
  onVerified: (lecturer?: Lecturer) => void;
  onContinue: () => void;
}) {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ message?: string; lecturer?: Lecturer }>('/lecturer/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then((res) => {
        if (cancelled) return;
        setStatus('success');
        setMessage(res.message || 'Email verified successfully.');
        onVerified(res.lecturer);
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus('error');
        setMessage(err instanceof Error ? err.message : 'Verification link invalid or expired.');
      });
    return () => {
      cancelled = true;
    };
  }, [token, onVerified]);

  return (
    <LectAuthShell title="Email verification" subtitle="Confirming your lecturer email address.">
      <div className="space-y-5 text-center">
        {status === 'loading' && <p className="text-[#5B6660]">Verifying your link...</p>}
        {status === 'success' && (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#1B7F4B]" aria-hidden="true" />
            <p className="text-[16px] font-medium text-[#17211C]">{message}</p>
            <Button variant="primary" fullWidth onClick={onContinue}>
              {isLoggedIn ? 'Go to Profile' : 'Go to log in'}
            </Button>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="mx-auto h-12 w-12 text-[#B42318]" aria-hidden="true" />
            <p className="text-[16px] font-medium text-[#17211C]">{message}</p>
            <Button variant="primary" fullWidth onClick={onContinue}>
              {isLoggedIn ? 'Back to Profile' : 'Go to log in'}
            </Button>
          </>
        )}
      </div>
    </LectAuthShell>
  );
}

// Reusable Pie Chart Panel with text legend + percentages + "No sales yet"
function PieChartCard({
  title,
  slices,
  unit,
}: {
  title: string;
  slices: PieSlicePoint[];
  unit: 'naira' | 'copies';
}) {
  return (
    <div className="min-w-0 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:p-5">
      <h2 className="text-[17px] sm:text-[18px] font-semibold text-[#17211C]">{title}</h2>
      {slices.length === 0 ? (
        <div className="flex h-[200px] sm:h-[220px] items-center justify-center text-[15px] text-[#5B6660]">
          No sales yet
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
          <div className="h-[200px] w-full max-w-[220px] sm:w-[200px] sm:shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                >
                  {slices.map((slice) => (
                    <Cell key={slice.name} fill={slice.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => {
                    const num = Number(value ?? 0);
                    return unit === 'naira'
                      ? formatNaira(num)
                      : `${num} ${num === 1 ? 'copy' : 'copies'}`;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="w-full min-w-0 flex-1 space-y-2.5 text-[14px]">
            {slices.map((slice) => (
              <li key={slice.name} className="flex items-start justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2 text-[#17211C]">
                  <span
                    className="h-3 w-3 shrink-0 rounded-[3px]"
                    style={{ backgroundColor: slice.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{slice.name}</span>
                </span>
                <span className="shrink-0 font-semibold text-[#17211C] tabular-nums">
                  {slice.percentage}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Screen 4: Lecturer Dashboard
export function LecturerDashboardPage({
  lecturer,
  onWithdraw,
  onViewTransactions,
}: {
  lecturer: Lecturer;
  onWithdraw: () => void;
  onViewTransactions: () => void;
}) {
  const [period, setPeriod] = useState<'30d' | '12m' | 'all'>('12m');
  const [data, setData] = useState<LecturerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (p: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<LecturerDashboardData>(`/lecturer/dashboard?period=${p}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(period);
  }, [period, load]);

  const hasMonthlySales = data ? data.monthly_earnings.some((pt) => pt.value > 0) : false;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#17211C]">
            Dashboard
          </h1>
          <p className="mt-1 text-[16px] text-[#5B6660]">
            {lecturer.full_name} · {lecturer.department_name}
          </p>
        </div>
        <Button variant="primary" onClick={onWithdraw} className="shrink-0">
          Withdraw
        </Button>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => load(period)} />}

      {/* Summary Figures */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="min-w-0 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:p-5">
          <p className="text-[12px] sm:text-[13px] font-medium text-[#5B6660]">Available balance</p>
          <p className="mt-1 text-[19px] sm:text-[22px] xl:text-[24px] font-bold text-[#0F5132] tabular-nums break-words">
            {loading || !data ? '—' : formatNaira(data.totals.available_balance)}
          </p>
          {!loading && data && data.totals.pending_withdrawal > 0 && (
            <p className="mt-1 text-[12px] text-[#9A5B00] tabular-nums">
              {formatNaira(data.totals.pending_withdrawal)} pending hold
            </p>
          )}
        </div>
        <div className="min-w-0 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:p-5">
          <p className="text-[12px] sm:text-[13px] font-medium text-[#5B6660]">Total earned</p>
          <p className="mt-1 text-[19px] sm:text-[22px] xl:text-[24px] font-bold text-[#17211C] tabular-nums break-words">
            {loading || !data ? '—' : formatNaira(data.totals.total_earned)}
          </p>
        </div>
        <div className="min-w-0 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:p-5">
          <p className="text-[12px] sm:text-[13px] font-medium text-[#5B6660]">Total withdrawn</p>
          <p className="mt-1 text-[19px] sm:text-[22px] xl:text-[24px] font-bold text-[#17211C] tabular-nums break-words">
            {loading || !data ? '—' : formatNaira(data.totals.total_withdrawn)}
          </p>
        </div>
        <div className="min-w-0 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:p-5">
          <p className="text-[12px] sm:text-[13px] font-medium text-[#5B6660]">Copies sold</p>
          <p className="mt-1 text-[19px] sm:text-[22px] xl:text-[24px] font-bold text-[#17211C] tabular-nums">
            {loading || !data ? '—' : data.totals.copies_sold}
          </p>
        </div>
      </section>

      {/* Chart 1: Monthly earnings (last 12 months) */}
      <section className="min-w-0 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-[17px] sm:text-[18px] font-semibold text-[#17211C]">
            Monthly earnings (last 12 months)
          </h2>
          <span className="text-[13px] text-[#5B6660]">
            Platform charge: {data?.platform_charge_percent ?? 0}%
          </span>
        </div>

        {loading ? (
          <div className="mt-4 h-[240px] sm:h-[260px] animate-pulse rounded-[8px] bg-[#EEF2EF]" />
        ) : !hasMonthlySales ? (
          <div className="flex h-[220px] sm:h-[240px] items-center justify-center text-[15px] text-[#5B6660]">
            No sales yet
          </div>
        ) : (
          <div className="mt-4 h-[240px] sm:h-[260px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data!.monthly_earnings} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE3DE" vertical={false} />
                <XAxis
                  dataKey="month"
                  interval="preserveStartEnd"
                  minTickGap={12}
                  tick={{ fontSize: 11, fill: '#5B6660' }}
                  axisLine={{ stroke: '#DCE3DE' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `₦${Number(v) >= 1000 ? `${Math.round(Number(v) / 1000)}k` : v}`}
                  tick={{ fontSize: 11, fill: '#5B6660' }}
                  axisLine={false}
                  tickLine={false}
                  width={52}
                />
                <Tooltip
                  formatter={(value) => [formatNaira(Number(value ?? 0)), 'Earnings']}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.label || ''}
                />
                <Bar dataKey="value" fill="#0F5132" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Period Filter for the 2 Pie Charts */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-[18px] font-semibold text-[#17211C]">Sales breakdown</h2>
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0" role="tablist" aria-label="Pie chart date filter">
          {[
            { id: '30d', label: '30 days' },
            { id: '12m', label: '12 months' },
            { id: 'all', label: 'All time' },
          ].map((opt) => {
            const active = period === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPeriod(opt.id as '30d' | '12m' | 'all')}
                className={`min-h-[44px] shrink-0 rounded-[8px] border px-3.5 text-[14px] font-medium whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#0F5132] bg-[#0F5132] text-white'
                    : 'border-[#DCE3DE] bg-white text-[#17211C] hover:bg-[#F0F5F2]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Charts 2 & 3 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <PieChartCard
          title="Earnings by material"
          slices={data?.earnings_by_material || []}
          unit="naira"
        />
        <PieChartCard
          title="Sales by type"
          slices={data?.sales_by_type || []}
          unit="copies"
        />
      </div>

      {/* Recent Sales */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[18px] font-semibold text-[#17211C]">Recent sales</h2>
          <button
            type="button"
            onClick={onViewTransactions}
            className="min-h-[44px] text-[14px] font-semibold text-[#0F5132] hover:underline cursor-pointer"
          >
            View all transactions
          </button>
        </div>

        {loading ? (
          <div className="h-40 animate-pulse rounded-[12px] border border-[#DCE3DE] bg-white" />
        ) : !data || data.recent_sales.length === 0 ? (
          <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-8 text-center text-[15px] text-[#5B6660]">
            No sales yet
          </div>
        ) : (
          <div className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white">
            <ul className="divide-y divide-[#DCE3DE]">
              {data.recent_sales.map((sale) => (
                <li
                  key={sale.id}
                  className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold text-[#17211C]">
                      {sale.student_name}{' '}
                      <span className="font-normal text-[#5B6660] tabular-nums">
                        · {sale.matric_no}
                      </span>
                    </p>
                    <p className="truncate text-[13px] text-[#5B6660]">
                      {sale.course_code} · {sale.material_title} · {formatDate(sale.date)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <span className="text-[15px] font-bold text-[#1B7F4B] tabular-nums">
                      +{formatNaira(sale.net_earned)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

// Screen 5: My Materials (Lecturer view)
export function LecturerMaterialsPage({
  onOpenMaterial,
}: {
  onOpenMaterial: (id: number) => void;
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | MaterialType>('All');
  const [materials, setMaterials] = useState<LecturerMaterialSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (q: string, t: string) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('search', q.trim());
      if (t !== 'All') params.set('type', t);
      const res = await apiRequest<{ materials: LecturerMaterialSummary[] }>(
        `/lecturer/materials?${params.toString()}`
      );
      setMaterials(res.materials);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load materials.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => load(search, typeFilter), 150);
    return () => clearTimeout(timer);
  }, [search, typeFilter, load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">My Materials</h1>
        <p className="mt-1 text-[16px] text-[#5B6660]">
          Open any material to view monthly sales and download its buyer list.
        </p>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5B6660]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or course code"
            aria-label="Search materials"
            className="min-h-[44px] w-full rounded-[8px] border border-[#DCE3DE] bg-white pl-11 pr-4 text-[16px] text-[#17211C] focus:border-[#0F5132]"
          />
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {(['All', 'Note', 'Textbook', 'Workbook', 'Manual'] as const).map((item) => {
            const active = typeFilter === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setTypeFilter(item)}
                className={`min-h-[44px] shrink-0 rounded-[8px] border px-4 text-[14px] font-medium whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#0F5132] bg-[#0F5132] text-white'
                    : 'border-[#DCE3DE] bg-white text-[#17211C] hover:bg-[#F0F5F2]'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => load(search, typeFilter)} />}

      {loading ? (
        <LoadingCardGrid count={3} />
      ) : materials.length === 0 ? (
        <EmptyState
          message="No materials match your search."
          actionLabel="Clear filters"
          onAction={() => {
            setSearch('');
            setTypeFilter('All');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {materials.map((mat) => (
            <article
              key={mat.id}
              className="flex flex-col overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white"
            >
              <MaterialTypeVisual type={mat.type} courseCode={mat.course_code} />
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[16px] font-semibold leading-snug text-[#17211C]">
                    {mat.title}
                  </h2>
                </div>
                <p className="text-[13px] text-[#5B6660]">
                  {mat.assignments && mat.assignments.length > 0
                    ? mat.assignments
                        .map((a) => `${a.department_code || a.department_name} (${a.levels.join(', ')})`)
                        .join(' · ')
                    : `${mat.department_name} · ${mat.level}`}{' '}
                  · {formatNaira(mat.price)}
                </p>

                <div className="flex items-center justify-between border-y border-[#DCE3DE] py-3 text-[13px]">
                  <div>
                    <p className="text-[#5B6660]">Copies sold</p>
                    <p className="font-bold text-[#17211C] tabular-nums">{mat.copies_sold}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#5B6660]">Total earned</p>
                    <p className="font-bold text-[#0F5132] tabular-nums">
                      {formatNaira(mat.total_earned)}
                    </p>
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 pt-1">
                  <StatusBadge status={mat.active ? 'active' : 'inactive'} />
                  <Button variant="secondary" onClick={() => onOpenMaterial(mat.id)}>
                    Open
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

// Screen 6: Material Accounting (Chart 4 + Buyer List + CSV/PDF export)
export function LecturerMaterialAccountingPage({
  lecturer,
  materialId,
  onBack,
  onSuccessToast,
}: {
  lecturer: Lecturer;
  materialId: number;
  onBack: () => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [material, setMaterial] = useState<LecturerMaterialDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [forbidden, setForbidden] = useState(false);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setForbidden(false);
    try {
      const res = await apiRequest<{ material: LecturerMaterialDetail }>(
        `/lecturer/materials/${materialId}`
      );
      setMaterial(res.material);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setForbidden(true);
      setError(err instanceof Error ? err.message : 'Unable to load material accounting.');
    } finally {
      setLoading(false);
    }
  }, [materialId]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredBuyers = useMemo(() => {
    if (!material) return [];
    const q = search.trim().toLowerCase();
    return material.buyers.filter((b) => {
      if (q && !b.student_name.toLowerCase().includes(q) && !b.matric_no.toLowerCase().includes(q)) {
        return false;
      }
      const ms = new Date(b.purchased_at).getTime();
      if (fromDate && ms < new Date(`${fromDate}T00:00:00`).getTime()) return false;
      if (toDate && ms > new Date(`${toDate}T23:59:59`).getTime()) return false;
      return true;
    });
  }, [material, search, fromDate, toDate]);

  function handleExportCsv() {
    if (!material) return;
    triggerCsvDownload(
      `${material.course_code.replace(/\s+/g, '_')}_buyers.csv`,
      ['Student Name', 'Matric Number', 'Purchase Date', 'Amount Paid (NGN)', 'Reference'],
      filteredBuyers.map((b) => [
        b.student_name,
        b.matric_no,
        new Date(b.purchased_at).toISOString().slice(0, 10),
        b.amount_paid,
        b.reference,
      ])
    );
    onSuccessToast('Buyer list exported as CSV.');
  }

  async function handleExportPdf() {
    if (!material) return;
    await downloadBuyersPdf({
      lecturerName: lecturer.full_name,
      courseCode: material.course_code,
      materialTitle: material.title,
      buyers: filteredBuyers,
      filename: `${material.course_code.replace(/\s+/g, '_')}_buyers.pdf`,
    });
    onSuccessToast('Buyer list exported as PDF.');
  }

  const hasMonthlySales = material ? material.monthly_sales.some((m) => m.value > 0) : false;

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-[#0F5132] hover:underline cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Materials
      </button>

      {loading && <div className="h-80 animate-pulse rounded-[12px] border border-[#DCE3DE] bg-white" />}

      {!loading && error && (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Lock
              className={`mt-0.5 h-6 w-6 shrink-0 ${forbidden ? 'text-[#B42318]' : 'text-[#5B6660]'}`}
              aria-hidden="true"
            />
            <div>
              <h1 className="text-[20px] font-bold text-[#17211C]">
                {forbidden ? 'Access restricted' : 'Could not open material'}
              </h1>
              <p className="mt-1 text-[16px] text-[#5B6660]">{error}</p>
            </div>
          </div>
          <Button variant="primary" onClick={onBack}>
            Back to your materials
          </Button>
        </div>
      )}

      {!loading && material && (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[13px] font-semibold text-[#0F5132] tabular-nums">
                {material.course_code} · {material.type} ·{' '}
                {material.assignments && material.assignments.length > 0
                  ? material.assignments
                      .map((a) => `${a.department_name} (${a.levels.join(', ')})`)
                      .join(' · ')
                  : `${material.department_name} (${material.level})`}
              </p>
              <h1 className="text-[24px] font-bold text-[#17211C]">{material.title}</h1>
            </div>
            <StatusBadge status={material.active ? 'active' : 'inactive'} />
          </div>

          <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <div className="min-w-0 rounded-[12px] border border-[#DCE3DE] bg-white p-4">
              <p className="text-[12px] sm:text-[13px] text-[#5B6660]">Copies sold</p>
              <p className="mt-1 text-[19px] sm:text-[22px] font-bold text-[#17211C] tabular-nums">
                {material.copies_sold}
              </p>
            </div>
            <div className="min-w-0 rounded-[12px] border border-[#DCE3DE] bg-white p-4">
              <p className="text-[12px] sm:text-[13px] text-[#5B6660]">Total sales</p>
              <p className="mt-1 text-[19px] sm:text-[22px] font-bold text-[#17211C] tabular-nums break-words">
                {formatNaira(material.total_sales)}
              </p>
            </div>
            <div className="min-w-0 rounded-[12px] border border-[#DCE3DE] bg-white p-4">
              <p className="text-[12px] sm:text-[13px] text-[#5B6660]">Platform charge</p>
              <p className="mt-1 text-[19px] sm:text-[22px] font-bold text-[#5B6660] tabular-nums break-words">
                {formatNaira(material.platform_charge)}
              </p>
            </div>
            <div className="min-w-0 rounded-[12px] border border-[#DCE3DE] bg-white p-4">
              <p className="text-[12px] sm:text-[13px] text-[#5B6660]">Your earnings</p>
              <p className="mt-1 text-[19px] sm:text-[22px] font-bold text-[#0F5132] tabular-nums break-words">
                {formatNaira(material.total_earned)}
              </p>
            </div>
          </section>

          {/* Chart 4: Material monthly copies sold */}
          <section className="min-w-0 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:p-5">
            <h2 className="text-[17px] sm:text-[18px] font-semibold text-[#17211C]">
              Copies sold per month
            </h2>
            {!hasMonthlySales ? (
              <div className="flex h-[200px] sm:h-[220px] items-center justify-center text-[15px] text-[#5B6660]">
                No sales yet
              </div>
            ) : (
              <div className="mt-4 h-[220px] sm:h-[240px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={material.monthly_sales} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE3DE" vertical={false} />
                    <XAxis
                      dataKey="month"
                      interval="preserveStartEnd"
                      minTickGap={12}
                      tick={{ fontSize: 11, fill: '#5B6660' }}
                      axisLine={{ stroke: '#DCE3DE' }}
                      tickLine={false}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5B6660' }} axisLine={false} tickLine={false} width={36} />
                    <Tooltip
                      formatter={(value) => {
                        const n = Number(value ?? 0);
                        return [`${n} ${n === 1 ? 'copy' : 'copies'}`, 'Sold'];
                      }}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.label || ''}
                    />
                    <Bar dataKey="value" fill="#0F5132" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Buyer List */}
          <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-[18px] font-semibold text-[#17211C]">
                Buyer list ({filteredBuyers.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  disabled={filteredBuyers.length === 0}
                  onClick={handleExportCsv}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download CSV
                </Button>
                <Button
                  variant="primary"
                  disabled={filteredBuyers.length === 0}
                  onClick={handleExportPdf}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download PDF
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student name or matric no."
                aria-label="Search buyers"
                className="min-h-[44px] w-full min-w-0 rounded-[8px] border border-[#DCE3DE] bg-white px-3.5 text-[15px] text-[#17211C]"
              />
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

            {filteredBuyers.length === 0 ? (
              <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-8 text-center text-[15px] text-[#5B6660]">
                No buyers found for the selected filters.
              </div>
            ) : (
              <>
                {/* Phone stacked cards */}
                <div className="space-y-3 md:hidden">
                  {filteredBuyers.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-[12px] border border-[#DCE3DE] bg-white p-4 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-[#17211C]">{b.student_name}</p>
                        <span className="font-bold text-[#17211C] tabular-nums">
                          {formatNaira(b.amount_paid)}
                        </span>
                      </div>
                      <p className="text-[13px] text-[#5B6660] tabular-nums">
                        {b.matric_no} · {formatDate(b.purchased_at)}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Desktop table */}
                <div className="hidden overflow-x-auto rounded-[12px] border border-[#DCE3DE] bg-white md:block">
                  <table className="w-full min-w-[540px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#DCE3DE] bg-[#F6F8F6] text-[13px] font-semibold text-[#5B6660]">
                        <th className="px-4 py-3">Student name</th>
                        <th className="px-4 py-3">Matric number</th>
                        <th className="px-4 py-3">Purchase date</th>
                        <th className="px-4 py-3 text-right">Amount paid</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE3DE] text-[14px]">
                      {filteredBuyers.map((b) => (
                        <tr key={b.id} className="hover:bg-[#FAFBF9]">
                          <td className="px-4 py-3.5 font-semibold text-[#17211C]">
                            {b.student_name}
                          </td>
                          <td className="px-4 py-3.5 text-[#5B6660] tabular-nums">
                            {b.matric_no}
                          </td>
                          <td className="px-4 py-3.5 text-[#5B6660] tabular-nums">
                            {formatDate(b.purchased_at)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold text-[#17211C] tabular-nums">
                            {formatNaira(b.amount_paid)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
