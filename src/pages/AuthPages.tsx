import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Info, Mail, XCircle } from 'lucide-react';
import { ApiError, apiRequest } from '../api';
import type { Department, Student } from '../types';
import { Button, ErrorBanner, InputField, MapolyLogo, SelectField } from '../components/ui';

function AuthShell({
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
      {/* Institutional left brand panel on laptops */}
      <aside className="hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:bg-[#0F5132] lg:p-10 xl:p-14 lg:text-white">
        <div className="flex items-center gap-3">
          <MapolyLogo size={42} inverted />
          <div className="min-w-0">
            <p className="truncate text-[18px] font-bold leading-tight">MAPOLY Lecture Store</p>
            <p className="truncate text-[13px] text-white/80">Moshood Abiola Polytechnic</p>
          </div>
        </div>

        <div className="max-w-md space-y-5">
          <div className="h-1 w-12 rounded-full bg-[#F2A900]" aria-hidden="true" />
          <h2 className="text-[26px] xl:text-[28px] font-bold leading-tight tracking-tight">
            Official department lecture materials in one secure portal.
          </h2>
          <p className="text-[15px] xl:text-[16px] leading-relaxed text-white/85">
            Access approved notes, textbooks, workbooks, and lab manuals for your department and
            level. Every purchase includes three personal watermarked PDF downloads and permanent
            access to receipts.
          </p>
        </div>

        <p className="text-[13px] text-white/70">
          Ojere, Abeokuta, Ogun State · Student Portal
        </p>
      </aside>

      {/* Form panel */}
      <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-10 lg:col-span-7 lg:px-10 xl:px-16">
        <div className="w-full max-w-[480px]">
          <div className="mb-5 flex items-center gap-3 sm:mb-6 lg:hidden">
            <MapolyLogo size={40} />
            <div className="min-w-0">
              <p className="truncate text-[18px] font-bold leading-tight text-[#17211C]">
                MAPOLY Lecture Store
              </p>
              <p className="truncate text-[13px] text-[#5B6660]">Student Portal</p>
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

export function LoginPage({
  onSuccess,
  onGoRegister,
  onGoForgot,
  onGoLecturerLogin,
  onGoAdminLogin,
}: {
  onSuccess: (student: Student) => void;
  onGoRegister: () => void;
  onGoForgot: () => void;
  onGoLecturerLogin?: () => void;
  onGoAdminLogin?: () => void;
}) {
  const [matricNo, setMatricNo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!matricNo.trim() || !password) {
      setError('Enter both your matric number and password.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest<{ student: Student }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ matric_no: matricNo, password }),
      });
      onSuccess(data.student);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Log in"
      subtitle="Use your matric number and password to access your materials."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && <ErrorBanner message={error} />}

        <InputField
          label="Matric number"
          name="matric_no"
          placeholder="e.g. 23/69/0142"
          value={matricNo}
          onChange={(e) => setMatricNo(e.target.value)}
          autoComplete="username"
          required
        />

        <InputField
          label="Password"
          name="password"
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <div className="flex justify-end">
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

        <p className="pt-2 text-center text-[15px] text-[#5B6660]">
          New student?{' '}
          <button
            type="button"
            onClick={onGoRegister}
            className="font-semibold text-[#0F5132] hover:underline cursor-pointer"
          >
            Create account
          </button>
        </p>

        {(onGoLecturerLogin || onGoAdminLogin) && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[14px] text-[#5B6660]">
            {onGoLecturerLogin && (
              <button
                type="button"
                onClick={onGoLecturerLogin}
                className="font-semibold text-[#0F5132] hover:underline cursor-pointer"
              >
                Lecturer login
              </button>
            )}
            {onGoLecturerLogin && onGoAdminLogin && (
              <span className="text-[#DCE3DE]" aria-hidden="true">
                |
              </span>
            )}
            {onGoAdminLogin && (
              <button
                type="button"
                onClick={onGoAdminLogin}
                className="font-semibold text-[#0F5132] hover:underline cursor-pointer"
              >
                Admin login
              </button>
            )}
          </div>
        )}

        <div className="mt-4 rounded-[8px] border border-[#DCE3DE] bg-[#F6F8F6] p-3.5 text-[13px] text-[#5B6660]">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F5132]" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold text-[#17211C]">Test accounts</p>
              <p className="tabular-nums">
                CS ND2: <span className="font-medium text-[#17211C]">23/69/0142</span> · Mass Comm ND2:{' '}
                <span className="font-medium text-[#17211C]">23/45/0289</span>
              </p>
              <p>
                Password: <span className="font-medium text-[#17211C]">Password123</span>
              </p>
            </div>
          </div>
        </div>
      </form>
    </AuthShell>
  );
}

export function RegisterPage({
  onSuccess,
  onGoLogin,
}: {
  onSuccess: (student: Student, verificationLink?: string) => void;
  onGoLogin: () => void;
}) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    matric_no: '',
    level: '',
    department_id: '',
    password: '',
    confirm_password: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiRequest<{ departments: Department[] }>('/api/departments')
      .then((data) => setDepartments(data.departments))
      .catch(() => setGeneralError('Could not load departments list. Please refresh the page.'));
  }, []);

  function updateField(name: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setGeneralError('');
    const nextErrors: Record<string, string> = {};

    if (form.full_name.trim().length < 3) {
      nextErrors.full_name = 'Enter your full name (at least 3 characters).';
    }
    if (!/^\d{11}$/.test(form.phone.replace(/\s+/g, ''))) {
      nextErrors.phone = 'Phone number must be exactly 11 digits.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (form.matric_no.trim().length < 5) {
      nextErrors.matric_no = 'Enter your valid matric number.';
    }
    if (!form.level) {
      nextErrors.level = 'Select your level.';
    }
    if (!form.department_id) {
      nextErrors.department_id = 'Select your department.';
    }
    if (form.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }
    if (form.confirm_password !== form.password) {
      nextErrors.confirm_password = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest<{ student: Student; demo_verification_link?: string }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify({
            full_name: form.full_name.trim(),
            phone: form.phone.replace(/\s+/g, ''),
            email: form.email.trim().toLowerCase(),
            matric_no: form.matric_no.trim(),
            level: form.level,
            department_id: Number(form.department_id),
            password: form.password,
            confirm_password: form.confirm_password,
          }),
        }
      );
      onSuccess(data.student, data.demo_verification_link);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setGeneralError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create student account"
      subtitle="Register once with your official details. Your name and matric number appear on watermarks and receipts."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {generalError && <ErrorBanner message={generalError} />}

        <InputField
          label="Full name"
          placeholder="Surname Firstname Middlename"
          value={form.full_name}
          onChange={(e) => updateField('full_name', e.target.value)}
          error={fieldErrors.full_name}
          autoComplete="name"
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            label="Phone number"
            type="tel"
            inputMode="numeric"
            placeholder="08012345678"
            maxLength={11}
            value={form.phone}
            onChange={(e) => updateField('phone', e.target.value.replace(/\D/g, '').slice(0, 11))}
            error={fieldErrors.phone}
            autoComplete="tel"
            required
          />
          <InputField
            label="Matric number"
            placeholder="23/69/0142"
            value={form.matric_no}
            onChange={(e) => updateField('matric_no', e.target.value)}
            error={fieldErrors.matric_no}
            required
          />
        </div>

        <InputField
          label="Email address"
          type="email"
          placeholder="student@mapoly.edu.ng"
          value={form.email}
          onChange={(e) => updateField('email', e.target.value)}
          error={fieldErrors.email}
          hint="Used for email verification and password reset."
          autoComplete="email"
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            label="Level"
            placeholder="Select level"
            value={form.level}
            onChange={(e) => updateField('level', e.target.value)}
            error={fieldErrors.level}
            options={[
              { value: 'ND1', label: 'ND1' },
              { value: 'ND2', label: 'ND2' },
              { value: 'HND1', label: 'HND1' },
              { value: 'HND2', label: 'HND2' },
            ]}
            required
          />

          <SelectField
            label="Department"
            placeholder="Select department"
            value={form.department_id}
            onChange={(e) => updateField('department_id', e.target.value)}
            error={fieldErrors.department_id}
            options={departments.map((d) => ({ value: String(d.id), label: d.name }))}
            required
          />
        </div>

        <InputField
          label="Password"
          type="password"
          placeholder="At least 8 characters"
          value={form.password}
          onChange={(e) => updateField('password', e.target.value)}
          error={fieldErrors.password}
          autoComplete="new-password"
          required
        />

        <InputField
          label="Confirm password"
          type="password"
          placeholder="Re-enter your password"
          value={form.confirm_password}
          onChange={(e) => updateField('confirm_password', e.target.value)}
          error={fieldErrors.confirm_password}
          autoComplete="new-password"
          required
        />

        <div className="pt-2">
          <Button type="submit" variant="primary" fullWidth loading={loading}>
            Create account
          </Button>
        </div>

        <p className="pt-2 text-center text-[15px] text-[#5B6660]">
          Already registered?{' '}
          <button
            type="button"
            onClick={onGoLogin}
            className="font-semibold text-[#0F5132] hover:underline cursor-pointer"
          >
            Log in
          </button>
        </p>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage({ onGoLogin }: { onGoLogin: () => void }) {
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [matricNo, setMatricNo] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [demoEmail, setDemoEmail] = useState<{ to: string; code: string } | null>(null);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function handleRequestCode(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!matricNo.trim()) {
      setError('Enter your matric number.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest<{
        message?: string;
        demo_email_preview?: { to: string; code: string };
      }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ matric_no: matricNo.trim() }),
      });
      setInfoMessage(
        data.message ||
          'If that matric number is registered, a 6-digit reset code has been sent to the email address on file.'
      );
      setDemoEmail(data.demo_email_preview || null);
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset code.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const nextErrors: Record<string, string> = {};
    if (!/^\d{6}$/.test(code.trim())) nextErrors.code = 'Enter the 6-digit one-time code.';
    if (newPassword.length < 8) nextErrors.new_password = 'Password must be at least 8 characters.';
    if (confirmPassword !== newPassword) nextErrors.confirm_password = 'Passwords do not match.';
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setLoading(true);
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          matric_no: matricNo.trim(),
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
    <AuthShell
      title="Forgot password"
      subtitle={
        step === 'request'
          ? 'Enter your matric number and we will email a one-time code to your registered email address.'
          : step === 'reset'
          ? infoMessage
          : 'Your password has been updated and your email address is verified.'
      }
    >
      {step === 'request' && (
        <form onSubmit={handleRequestCode} className="space-y-4" noValidate>
          {error && <ErrorBanner message={error} />}
          <InputField
            label="Matric number"
            placeholder="e.g. 23/69/0142"
            value={matricNo}
            onChange={(e) => setMatricNo(e.target.value)}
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
        <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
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
            placeholder="123456"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
              if (fieldErrors.code) setFieldErrors((p) => ({ ...p, code: '' }));
            }}
            error={fieldErrors.code}
            hint="Valid for 10 minutes (up to 5 attempts)."
            required
          />

          <InputField
            label="New password"
            type="password"
            placeholder="At least 8 characters"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (fieldErrors.new_password) setFieldErrors((p) => ({ ...p, new_password: '' }));
            }}
            error={fieldErrors.new_password}
            required
          />

          <InputField
            label="Confirm new password"
            type="password"
            placeholder="Re-enter new password"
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
            Reset password
          </Button>
          <button
            type="button"
            onClick={() => {
              setStep('request');
              setError('');
              setDemoEmail(null);
            }}
            className="flex min-h-[44px] w-full items-center justify-center text-[14px] font-medium text-[#5B6660] hover:text-[#17211C] cursor-pointer"
          >
            Request a different code
          </button>
        </form>
      )}

      {step === 'done' && (
        <div className="space-y-5 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#1B7F4B]" aria-hidden="true" />
          <p className="text-[16px] text-[#17211C]">
            Your password has been reset and your email address is now verified. You can log in
            with your new password.
          </p>
          <Button variant="primary" fullWidth onClick={onGoLogin}>
            Go to log in
          </Button>
        </div>
      )}
    </AuthShell>
  );
}

export function VerifyEmailPage({
  token,
  isLoggedIn,
  onVerified,
  onContinue,
}: {
  token: string;
  isLoggedIn: boolean;
  onVerified: (student?: Student) => void;
  onContinue: () => void;
}) {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ message?: string; student?: Student }>('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then((res) => {
        if (cancelled) return;
        setStatus('success');
        setMessage(res.message || 'Your email address has been verified.');
        onVerified(res.student);
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus('error');
        setMessage(
          err instanceof Error
            ? err.message
            : 'This verification link is invalid or has expired.'
        );
      });
    return () => {
      cancelled = true;
    };
  }, [token, onVerified]);

  return (
    <AuthShell
      title="Email verification"
      subtitle="Confirming your MAPOLY student email address."
    >
      <div className="space-y-5 text-center">
        {status === 'loading' && (
          <p className="text-[16px] text-[#5B6660]">Verifying your link...</p>
        )}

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
    </AuthShell>
  );
}
