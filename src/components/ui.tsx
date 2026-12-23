import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  PenTool,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { formatNaira } from '../api';
import type { BadgeStatus, MaterialItem, MaterialType } from '../types';

export function MapolyLogo({ size = 36, inverted = false }: { size?: number; inverted?: boolean }) {
  const bg = inverted ? '#FFFFFF' : '#0F5132';
  const mark = inverted ? '#0F5132' : '#FFFFFF';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="8" fill={bg} />
      <rect x="6" y="30" width="28" height="3" rx="1.5" fill="#F2A900" />
      <path
        d="M11 13.5C11 12.1193 12.1193 11 13.5 11H18.5C19.3284 11 20 11.6716 20 12.5V26.5C19.2 25.9 18.1 25.5 17 25.5H12.5C11.6716 25.5 11 24.8284 11 24V13.5Z"
        stroke={mark}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M29 13.5C29 12.1193 27.8807 11 26.5 11H21.5C20.6716 11 20 11.6716 20 12.5V26.5C20.8 25.9 21.9 25.5 23 25.5H27.5C28.3284 25.5 29 24.8284 29 24V13.5Z"
        stroke={mark}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  fullWidth?: boolean;
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  fullWidth = false,
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const base =
    'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 sm:px-5 py-2.5 rounded-[8px] text-[15px] font-semibold text-center leading-snug whitespace-normal sm:whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132] cursor-pointer';

  const styles: Record<string, string> = {
    primary: isDisabled
      ? 'bg-[#DCE3DE] text-[#5B6660] cursor-not-allowed'
      : 'bg-[#0F5132] text-white hover:bg-[#0A3B24] active:bg-[#0A3B24]',
    secondary: isDisabled
      ? 'bg-transparent border border-[#DCE3DE] text-[#5B6660] cursor-not-allowed'
      : 'bg-white border border-[#0F5132] text-[#0F5132] hover:bg-[#F0F5F2]',
    danger: isDisabled
      ? 'bg-[#DCE3DE] text-[#5B6660] cursor-not-allowed'
      : 'bg-[#B42318] text-white hover:bg-[#911B12]',
    ghost: isDisabled
      ? 'bg-transparent text-[#5B6660] cursor-not-allowed'
      : 'bg-transparent text-[#17211C] hover:bg-[#EBF0EC]',
  };

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`${base} ${styles[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && (
        <span
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function InputField({
  label,
  error,
  hint,
  id,
  type = 'text',
  className = '',
  ...rest
}: InputFieldProps) {
  const [showPassword, setShowPassword] = useState(false);
  const inputId = id || `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const isPassword = type === 'password';
  const effectiveType = isPassword && showPassword ? 'text' : type;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-[13px] font-medium text-[#17211C]">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          type={effectiveType}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          className={`w-full min-h-[44px] rounded-[8px] border bg-white px-3.5 py-2.5 text-[16px] text-[#17211C] placeholder:text-[#5B6660]/70 transition-colors ${
            isPassword ? 'pr-12' : ''
          } ${
            error
              ? 'border-[#B42318] focus:border-[#B42318] focus-visible:outline-[#B42318]'
              : 'border-[#DCE3DE] focus:border-[#0F5132]'
          } disabled:bg-[#F6F8F6] disabled:text-[#5B6660] ${className}`}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-0 top-0 flex h-[44px] w-[44px] items-center justify-center text-[#5B6660] hover:text-[#17211C] cursor-pointer"
          >
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        )}
      </div>
      {hint && !error && (
        <p id={`${inputId}-hint`} className="text-[13px] text-[#5B6660]">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} role="alert" className="text-[13px] font-medium text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
}

interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
}

export function SelectField({
  label,
  error,
  id,
  options,
  placeholder,
  className = '',
  ...rest
}: SelectFieldProps) {
  const selectId = id || `select-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="text-[13px] font-medium text-[#17211C]">
        {label}
      </label>
      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${selectId}-error` : undefined}
        className={`w-full min-h-[44px] rounded-[8px] border bg-white px-3.5 py-2.5 text-[16px] text-[#17211C] transition-colors ${
          error ? 'border-[#B42318]' : 'border-[#DCE3DE] focus:border-[#0F5132]'
        } ${className}`}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${selectId}-error`} role="alert" className="text-[13px] font-medium text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status: BadgeStatus }) {
  if (status === 'successful') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1B7F4B] whitespace-nowrap">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        Successful
      </span>
    );
  }
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1B7F4B] whitespace-nowrap">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        Verified
      </span>
    );
  }
  if (status === 'unverified') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#9A5B00] whitespace-nowrap">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        Not verified
      </span>
    );
  }
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1B7F4B] whitespace-nowrap">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        Paid
      </span>
    );
  }
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1B7F4B] whitespace-nowrap">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        Active
      </span>
    );
  }
  if (status === 'inactive') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5B6660] whitespace-nowrap">
        <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        Inactive
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#B42318] whitespace-nowrap">
        <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        Rejected
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#9A5B00] whitespace-nowrap">
        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
        Pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#B42318] whitespace-nowrap">
      <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      Failed
    </span>
  );
}

export function DownloadCounter({
  left,
  max = 3,
}: {
  left: number;
  max?: number;
}) {
  const safeLeft = Math.max(0, Math.min(max, left));
  const toneClass =
    safeLeft === 0
      ? 'text-[#B42318]'
      : safeLeft === 1
      ? 'text-[#9A5B00]'
      : 'text-[#1B7F4B]';
  const activeDot =
    safeLeft === 0
      ? 'bg-[#B42318]'
      : safeLeft === 1
      ? 'bg-[#9A5B00]'
      : 'bg-[#0F5132]';

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <span className="inline-flex shrink-0 items-center gap-1" aria-hidden="true">
        {Array.from({ length: max }).map((_, idx) => (
          <span
            key={idx}
            className={`h-2.5 w-2.5 rounded-full ${
              idx < safeLeft ? activeDot : 'bg-[#DCE3DE]'
            }`}
          />
        ))}
      </span>
      <span className={`text-[13px] font-semibold tabular-nums ${toneClass}`}>
        {safeLeft} of {max} download{safeLeft === 1 ? '' : 's'} left
      </span>
    </div>
  );
}

export function getMaterialTypeIcon(type: MaterialType) {
  switch (type) {
    case 'Textbook':
      return BookOpen;
    case 'Workbook':
      return PenTool;
    case 'Manual':
      return Wrench;
    case 'Note':
    default:
      return FileText;
  }
}

export function MaterialTypeVisual({
  type,
  courseCode,
}: {
  type: MaterialType;
  courseCode: string;
}) {
  const Icon = getMaterialTypeIcon(type);
  const surfaceStyles: Record<MaterialType, string> = {
    Textbook: 'bg-[#0F5132] text-white',
    Workbook: 'bg-[#E9F0EC] text-[#0F5132]',
    Manual: 'bg-[#17211C] text-white',
    Note: 'bg-[#F2F5F3] text-[#17211C]',
  };
  const labelColor: Record<MaterialType, string> = {
    Textbook: 'text-[#F2A900]',
    Workbook: 'text-[#5B6660]',
    Manual: 'text-[#F2A900]',
    Note: 'text-[#0F5132]',
  };

  return (
    <div
      className={`flex items-center justify-between gap-2 px-4 py-3.5 ${surfaceStyles[type]}`}
      aria-hidden="true"
    >
      <div className="flex min-w-0 items-center gap-2">
        <Icon className="h-4 w-4 shrink-0" />
        <span className={`truncate text-[13px] font-semibold tracking-wide tabular-nums ${labelColor[type]}`}>
          {courseCode}
        </span>
      </div>
      <span className="shrink-0 text-[13px] font-medium opacity-90">{type}</span>
    </div>
  );
}

export function MaterialCard({
  material,
  onOpen,
  onBuy,
}: {
  material: MaterialItem;
  onOpen: (id: number) => void;
  onBuy?: (material: MaterialItem) => void;
}) {
  return (
    <article className="flex flex-col overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white transition-transform duration-150 hover:-translate-y-0.5">
      <button
        type="button"
        onClick={() => onOpen(material.id)}
        className="w-full text-left cursor-pointer"
      >
        <MaterialTypeVisual type={material.type} courseCode={material.course_code} />
        <div className="flex flex-col gap-2 p-4 pb-3">
          <h3 className="text-[16px] font-semibold leading-snug text-[#17211C] line-clamp-2 min-h-[44px]">
            {material.title}
          </h3>
          <p className="text-[13px] text-[#5B6660] truncate">{material.lecturer_name}</p>
        </div>
      </button>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#DCE3DE] px-4 py-3">
        <span className="text-[16px] font-bold text-[#17211C] tabular-nums">
          {formatNaira(material.price)}
        </span>
        {material.owned ? (
          <button
            type="button"
            onClick={() => onOpen(material.id)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-semibold text-[#1B7F4B] hover:bg-[#F0F7F3] cursor-pointer whitespace-nowrap"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Owned
          </button>
        ) : (
          <Button
            variant="primary"
            onClick={() => (onBuy ? onBuy(material) : onOpen(material.id))}
            className="px-4 text-[14px]"
          >
            Buy
          </Button>
        )}
      </div>
    </article>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-[12px] border border-[#B42318]/30 bg-[#FEF3F2] p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5 text-[#B42318]">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="text-[15px] font-medium">{message}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} className="shrink-0">
          Try again
        </Button>
      )}
    </div>
  );
}

export function SuccessToast({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 4500);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-[12px] border border-[#1B7F4B]/30 bg-[#0F5132] px-4 py-3 text-white shadow-lg lg:bottom-6 lg:left-auto lg:right-6"
    >
      <div className="flex items-center gap-2.5">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#F2A900]" aria-hidden="true" />
        <span className="text-[14px] font-medium">{message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function EmptyState({
  message,
  actionLabel,
  onAction,
}: {
  message: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-[12px] border border-[#DCE3DE] bg-white px-6 py-12 text-center">
      <p className="max-w-md text-[16px] text-[#5B6660]">{message}</p>
      <Button variant="primary" onClick={onAction}>
        {actionLabel}
      </Button>
    </div>
  );
}

export function LoadingCardGrid({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white"
        >
          <div className="h-12 animate-pulse bg-[#E5ECE7]" />
          <div className="flex flex-col gap-3 p-4">
            <div className="h-5 w-4/5 animate-pulse rounded bg-[#E5ECE7]" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-[#EEF2EF]" />
            <div className="mt-4 flex items-center justify-between border-t border-[#DCE3DE] pt-3">
              <div className="h-5 w-20 animate-pulse rounded bg-[#E5ECE7]" />
              <div className="h-10 w-20 animate-pulse rounded-[8px] bg-[#E5ECE7]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211C]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6">
        <h2 id="confirm-modal-title" className="text-[18px] font-semibold text-[#17211C]">
          {title}
        </h2>
        <p className="mt-2 text-[16px] text-[#5B6660]">{message}</p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant="primary" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
