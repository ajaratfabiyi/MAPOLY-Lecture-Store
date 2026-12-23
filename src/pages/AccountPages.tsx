import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Download, Lock, LogOut } from 'lucide-react';
import {
  ApiError,
  apiRequest,
  downloadProtectedFile,
  formatDate,
  formatDateTime,
  formatNaira,
} from '../api';
import type { OwnedMaterial, ReceiptRecord, Student, TransactionRecord } from '../types';
import {
  Button,
  ConfirmModal,
  DownloadCounter,
  EmptyState,
  ErrorBanner,
  InputField,
  MapolyLogo,
  MaterialTypeVisual,
  StatusBadge,
} from '../components/ui';

export function MyMaterialsPage({
  onBrowseMaterials,
  onSuccessToast,
}: {
  onBrowseMaterials: () => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [items, setItems] = useState<OwnedMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmItem, setConfirmItem] = useState<OwnedMaterial | null>(null);
  const [downloading, setDownloading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{ materials: OwnedMaterial[] }>('/api/me/materials');
      setItems(data.materials);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your purchased materials.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleConfirmDownload() {
    if (!confirmItem) return;
    setDownloading(true);
    setError('');
    try {
      const fallback = `${confirmItem.course_code.replace(/\s+/g, '_')}.pdf`;
      await downloadProtectedFile(
        `/api/me/materials/${confirmItem.material_id}/download`,
        fallback
      );
      setConfirmItem(null);
      await load();
      onSuccessToast('Watermarked PDF downloaded successfully.');
    } catch (err) {
      setConfirmItem(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Download failed. Your download count was not reduced.'
      );
      await load();
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">My Materials</h1>
        <p className="mt-1 text-[16px] text-[#5B6660]">
          Every copy is watermarked with your full name and matric number. Purchased items stay
          here even after level promotion.
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-60 animate-pulse rounded-[12px] border border-[#DCE3DE] bg-white" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          message="You have not purchased any lecture materials yet."
          actionLabel="Browse materials"
          onAction={onBrowseMaterials}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const depleted = item.downloads_left <= 0;
            return (
              <article
                key={item.purchase_id}
                className="flex flex-col overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white"
              >
                <MaterialTypeVisual type={item.type} courseCode={item.course_code} />
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <h2 className="text-[16px] font-semibold leading-snug text-[#17211C]">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-[13px] text-[#5B6660]">
                      {item.lecturer_name} · {item.level}
                    </p>
                    <p className="mt-1 text-[13px] text-[#5B6660] tabular-nums">
                      Purchased {formatDate(item.purchased_at)}
                    </p>
                  </div>

                  <div className="mt-auto space-y-3 border-t border-[#DCE3DE] pt-3">
                    <DownloadCounter left={item.downloads_left} max={item.max_downloads} />
                    <Button
                      variant="primary"
                      fullWidth
                      disabled={depleted}
                      onClick={() => setConfirmItem(item)}
                    >
                      {!depleted && <Download className="h-4 w-4" aria-hidden="true" />}
                      {depleted ? 'Download limit reached' : 'Download'}
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmItem)}
        title="Confirm download"
        message={
          confirmItem
            ? `This will use 1 of your ${confirmItem.downloads_left} remaining download${
                confirmItem.downloads_left === 1 ? '' : 's'
              }. Every page will be watermarked with your full name and matric number.`
            : ''
        }
        confirmLabel="Download PDF"
        loading={downloading}
        onConfirm={handleConfirmDownload}
        onCancel={() => setConfirmItem(null)}
      />
    </div>
  );
}

export function TransactionsPage({
  onBrowseMaterials,
  onOpenReceipt,
  onCheckPending,
}: {
  onBrowseMaterials: () => void;
  onOpenReceipt: (txId: number) => void;
  onCheckPending: (reference: string) => void;
}) {
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{ transactions: TransactionRecord[] }>('/api/me/transactions');
      setTransactions(data.transactions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load transaction history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">Transactions</h1>
        <p className="mt-1 text-[16px] text-[#5B6660]">
          Review every payment attempt and download PDF receipts anytime.
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 animate-pulse rounded-[12px] border border-[#DCE3DE] bg-white" />
          ))}
        </div>
      ) : transactions.length === 0 ? (
        <EmptyState
          message="You have not made any payments yet."
          actionLabel="Browse materials"
          onAction={onBrowseMaterials}
        />
      ) : (
        <>
          {/* Mobile stacked cards */}
          <div className="space-y-3 md:hidden">
            {transactions.map((tx) => (
              <article
                key={tx.id}
                className="rounded-[12px] border border-[#DCE3DE] bg-white p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-semibold text-[#17211C]">
                      {tx.material_title}
                    </h2>
                    <p className="text-[13px] text-[#5B6660] tabular-nums">
                      {formatDate(tx.paid_at || tx.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={tx.status} />
                </div>

                <div className="flex items-center justify-between border-t border-[#DCE3DE] pt-3 text-[14px]">
                  <span className="text-[#5B6660] tabular-nums truncate pr-2">{tx.reference}</span>
                  <span className="font-bold text-[#17211C] tabular-nums whitespace-nowrap">
                    {formatNaira(tx.amount)}
                  </span>
                </div>

                {tx.status === 'successful' && (
                  <Button variant="secondary" fullWidth onClick={() => onOpenReceipt(tx.id)}>
                    View receipt
                  </Button>
                )}
                {tx.status === 'pending' && (
                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={() => onCheckPending(tx.reference)}
                  >
                    Check status
                  </Button>
                )}
              </article>
            ))}
          </div>

          {/* Laptop/tablet clean table */}
          <div className="hidden overflow-x-auto rounded-[12px] border border-[#DCE3DE] bg-white md:block">
            <table className="w-full min-w-[660px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE3DE] bg-[#F6F8F6] text-[13px] font-semibold text-[#5B6660]">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3DE] text-[14px]">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAFBF9]">
                    <td className="px-4 py-3.5 text-[#5B6660] tabular-nums whitespace-nowrap">
                      {formatDate(tx.paid_at || tx.created_at)}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#17211C]">{tx.material_title}</p>
                      <p className="text-[13px] text-[#5B6660] tabular-nums">{tx.course_code}</p>
                    </td>
                    <td className="px-4 py-3.5 text-[#5B6660] tabular-nums whitespace-nowrap">
                      {tx.reference}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-[#17211C] tabular-nums whitespace-nowrap">
                      {formatNaira(tx.amount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {tx.status === 'successful' ? (
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(tx.id)}
                          className="min-h-[44px] font-semibold text-[#0F5132] hover:underline cursor-pointer"
                        >
                          View receipt
                        </button>
                      ) : tx.status === 'pending' ? (
                        <button
                          type="button"
                          onClick={() => onCheckPending(tx.reference)}
                          className="min-h-[44px] font-semibold text-[#9A5B00] hover:underline cursor-pointer"
                        >
                          Check status
                        </button>
                      ) : (
                        <span className="text-[#5B6660]">—</span>
                      )}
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

export function ReceiptPage({
  transactionId,
  onBack,
  onSuccessToast,
}: {
  transactionId: number;
  onBack: () => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [receipt, setReceipt] = useState<ReceiptRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{ receipt: ReceiptRecord }>(
        `/api/me/receipts/${transactionId}`
      );
      setReceipt(data.receipt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load receipt.');
    } finally {
      setLoading(false);
    }
  }, [transactionId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDownloadPdf() {
    if (!receipt) return;
    setDownloading(true);
    setError('');
    try {
      await downloadProtectedFile(
        `/api/me/receipts/${receipt.id}/pdf`,
        `${receipt.receipt_no}.pdf`
      );
      onSuccessToast('Receipt PDF downloaded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not download receipt PDF.');
    } finally {
      setDownloading(false);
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
        Back to Transactions
      </button>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading && (
        <div className="h-96 animate-pulse rounded-[12px] border border-[#DCE3DE] bg-white" />
      )}

      {!loading && receipt && (
        <article className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white">
          {/* Official MAPOLY Header */}
          <div className="bg-[#0F5132] px-5 py-5 text-white sm:px-6 sm:py-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <MapolyLogo size={42} inverted />
                <div className="min-w-0">
                  <p className="text-[17px] sm:text-[18px] font-bold leading-tight">
                    Moshood Abiola Polytechnic
                  </p>
                  <p className="text-[13px] text-white/85">
                    Lecture Material Store · Official Receipt
                  </p>
                </div>
              </div>
              <div className="rounded-[8px] bg-white px-3 py-1.5 self-start sm:self-center shrink-0">
                <StatusBadge status={receipt.status} />
              </div>
            </div>
            <div className="mt-5 h-[3px] w-full rounded-full bg-[#F2A900]" aria-hidden="true" />
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            <div className="flex flex-col gap-1 border-b border-[#DCE3DE] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[13px] text-[#5B6660]">Receipt number</p>
                <p className="text-[17px] sm:text-[18px] font-bold text-[#17211C] tabular-nums break-all">
                  {receipt.receipt_no}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-[13px] text-[#5B6660]">Date paid</p>
                <p className="text-[15px] font-medium text-[#17211C] tabular-nums">
                  {formatDateTime(receipt.paid_at || receipt.created_at)}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-[13px] text-[#5B6660]">Student name</dt>
                <dd className="mt-0.5 text-[15px] font-semibold text-[#17211C]">
                  {receipt.student_name}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-[#5B6660]">Matric number</dt>
                <dd className="mt-0.5 text-[15px] font-semibold text-[#17211C] tabular-nums">
                  {receipt.matric_no}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-[#5B6660]">Department</dt>
                <dd className="mt-0.5 text-[15px] font-semibold text-[#17211C]">
                  {receipt.department_name}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-[#5B6660]">Level</dt>
                <dd className="mt-0.5 text-[15px] font-semibold text-[#17211C]">
                  {receipt.level}
                </dd>
              </div>
            </dl>

            <div className="divide-y divide-[#DCE3DE] rounded-[8px] border border-[#DCE3DE] bg-[#F6F8F6] px-4">
              <div className="flex flex-col gap-0.5 py-3 text-[15px] sm:flex-row sm:justify-between sm:gap-4">
                <span className="shrink-0 text-[#5B6660]">Material</span>
                <span className="font-semibold text-[#17211C] sm:text-right break-words">
                  {receipt.material_title} ({receipt.course_code})
                </span>
              </div>
              <div className="flex flex-col gap-0.5 py-3 text-[15px] sm:flex-row sm:justify-between sm:gap-4">
                <span className="shrink-0 text-[#5B6660]">Reference</span>
                <span className="font-medium text-[#17211C] tabular-nums break-all sm:text-right">{receipt.reference}</span>
              </div>
              <div className="flex flex-col gap-0.5 py-3 text-[15px] sm:flex-row sm:justify-between sm:gap-4">
                <span className="shrink-0 text-[#5B6660]">Payment channel</span>
                <span className="font-medium text-[#17211C] sm:text-right">{receipt.gateway_channel}</span>
              </div>
              {typeof receipt.material_amount === 'number' && (
                <div className="flex items-center justify-between gap-4 py-2.5 text-[14px]">
                  <span className="text-[#5B6660]">Material price</span>
                  <span className="font-medium text-[#17211C] tabular-nums">
                    {formatNaira(receipt.material_amount)}
                  </span>
                </div>
              )}
              {typeof receipt.platform_fee === 'number' && receipt.platform_fee > 0 && (
                <div className="flex items-center justify-between gap-4 py-2.5 text-[14px]">
                  <span className="text-[#5B6660]">Platform fee</span>
                  <span className="font-medium text-[#17211C] tabular-nums">
                    {formatNaira(receipt.platform_fee)}
                  </span>
                </div>
              )}
              {typeof receipt.transaction_fee === 'number' && receipt.transaction_fee > 0 && (
                <div className="flex items-center justify-between gap-4 py-2.5 text-[14px]">
                  <span className="text-[#5B6660]">Transaction fee</span>
                  <span className="font-medium text-[#17211C] tabular-nums">
                    {formatNaira(receipt.transaction_fee)}
                  </span>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 py-4">
                <span className="text-[16px] font-semibold text-[#17211C]">Amount paid</span>
                <span className="text-[20px] sm:text-[22px] font-bold text-[#0F5132] tabular-nums">
                  {formatNaira(receipt.amount)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] text-[#5B6660]">
                Receipt PDF downloads are unlimited. All payments are final and non-refundable.
              </p>
              <Button variant="primary" loading={downloading} onClick={handleDownloadPdf}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Download PDF
              </Button>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}

export function ProfilePage({
  student,
  pendingVerifyLink,
  onOpenVerifyLink,
  onLogout,
  onSuccessToast,
}: {
  student: Student;
  pendingVerifyLink?: string | null;
  onOpenVerifyLink: (link: string) => void;
  onLogout: () => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [sendingVerify, setSendingVerify] = useState(false);
  const [demoLink, setDemoLink] = useState<string | null>(pendingVerifyLink || null);
  const [loading, setLoading] = useState(false);

  const isVerified = Boolean(student.email_verified_at);

  async function handleSendVerification() {
    setVerifyError('');
    setSendingVerify(true);
    try {
      const res = await apiRequest<{ message?: string; demo_verification_link?: string }>(
        '/api/me/email/send-verification',
        { method: 'POST' }
      );
      if (res.demo_verification_link) {
        setDemoLink(res.demo_verification_link);
      }
      onSuccessToast(res.message || `Verification link sent to ${student.email}.`);
    } catch (err) {
      setVerifyError(
        err instanceof Error ? err.message : 'Unable to send verification email.'
      );
    } finally {
      setSendingVerify(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const nextErrors: Record<string, string> = {};
    if (!currentPassword) nextErrors.current_password = 'Enter your current password.';
    if (newPassword.length < 8) nextErrors.new_password = 'New password must be at least 8 characters.';
    if (confirmPassword !== newPassword) nextErrors.confirm_password = 'Passwords do not match.';

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setLoading(true);
    try {
      await apiRequest('/api/me/password', {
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
      setFieldErrors({});
      onSuccessToast('Password updated successfully.');
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setFieldErrors(err.fieldErrors);
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">Profile</h1>
        <p className="mt-1 text-[16px] text-[#5B6660]">
          Review your student details, verify your email, or update your password.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Read-only Student Details */}
        <section className="rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-2 border-b border-[#DCE3DE] pb-4">
            <h2 className="text-[18px] font-semibold text-[#17211C]">Student details</h2>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-[#5B6660]">
              <Lock className="h-4 w-4" aria-hidden="true" />
              Read-only
            </span>
          </div>

          <dl className="mt-4 divide-y divide-[#DCE3DE]">
            {[
              ['Full name', student.full_name],
              ['Matric number', student.matric_no],
              ['Phone number', student.phone],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="shrink-0 text-[14px] text-[#5B6660]">{label}</dt>
                <dd className="text-[15px] font-semibold text-[#17211C] tabular-nums break-words sm:text-right">{value}</dd>
              </div>
            ))}

            <div className="py-3.5 space-y-2.5">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-[14px] text-[#5B6660]">Email address</dt>
                <dd className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <span className="text-[15px] font-semibold text-[#17211C] break-all">
                    {student.email}
                  </span>
                  <StatusBadge status={isVerified ? 'verified' : 'unverified'} />
                </dd>
              </div>

              {!isVerified && (
                <div className="space-y-2.5 pt-1">
                  {verifyError && <ErrorBanner message={verifyError} />}
                  <Button
                    variant="secondary"
                    loading={sendingVerify}
                    onClick={handleSendVerification}
                  >
                    Verify email
                  </Button>
                  {demoLink && (
                    <div className="rounded-[8px] border border-[#F2A900]/50 bg-[#FFFBEB] p-3 text-[13px] text-[#9A5B00]">
                      <p className="font-semibold">Dummy email preview (expires in 24 hours)</p>
                      <button
                        type="button"
                        onClick={() => onOpenVerifyLink(demoLink)}
                        className="mt-1 font-semibold text-[#0F5132] underline cursor-pointer text-left"
                      >
                        Open verification link to mark email Verified
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {[
              ['Department', student.department_name],
              ['Level', student.level],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="shrink-0 text-[14px] text-[#5B6660]">{label}</dt>
                <dd className="text-[15px] font-semibold text-[#17211C] tabular-nums break-words sm:text-right">{value}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-[13px] text-[#5B6660]">
            Name, phone, email, matric number, department, and level cannot be edited here.
            Corrections and level promotion are handled by the administrator.
          </p>

          <div className="mt-6 pt-4 border-t border-[#DCE3DE]">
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

        {/* Change Password Form */}
        <section className="rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6 lg:col-span-6">
          <h2 className="border-b border-[#DCE3DE] pb-4 text-[18px] font-semibold text-[#17211C]">
            Change password
          </h2>

          <form onSubmit={handleUpdatePassword} className="mt-5 space-y-4" noValidate>
            {error && <ErrorBanner message={error} />}

            <InputField
              label="Current password"
              type="password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                if (fieldErrors.current_password) {
                  setFieldErrors((p) => ({ ...p, current_password: '' }));
                }
              }}
              error={fieldErrors.current_password}
              autoComplete="current-password"
              required
            />

            <InputField
              label="New password"
              type="password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (fieldErrors.new_password) {
                  setFieldErrors((p) => ({ ...p, new_password: '' }));
                }
              }}
              error={fieldErrors.new_password}
              autoComplete="new-password"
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
              autoComplete="new-password"
              required
            />

            <div className="pt-2">
              <Button type="submit" variant="primary" fullWidth loading={loading}>
                Update password
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
