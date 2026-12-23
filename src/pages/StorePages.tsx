import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ApiError, apiRequest, formatDate, formatNaira } from '../api';
import { calculateCheckoutFees } from '../fees';
import { IS_PAYSTACK_TEST_MODE, openPaystackPopup } from '../paystack';
import type {
  HomeData,
  MaterialItem,
  MaterialType,
  Student,
  TransactionStatus,
} from '../types';
import {
  Button,
  EmptyState,
  ErrorBanner,
  LoadingCardGrid,
  MaterialCard,
  MaterialTypeVisual,
  StatusBadge,
} from '../components/ui';

const TYPE_FILTERS: Array<'All' | MaterialType> = ['All', 'Note', 'Textbook', 'Workbook', 'Manual'];

export function HomePage({
  student,
  onBrowseMaterials,
  onOpenMaterial,
  onGoMyMaterials,
  onGoTransactions,
  onOpenReceipt,
}: {
  student: Student;
  onBrowseMaterials: () => void;
  onOpenMaterial: (id: number) => void;
  onGoMyMaterials: () => void;
  onGoTransactions: () => void;
  onOpenReceipt: (txId: number) => void;
}) {
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<HomeData>('/api/me/home');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const firstName = student.full_name.split(/\s+/)[0] || student.full_name;

  return (
    <div className="space-y-8">
      {/* Greeting Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#17211C]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-[16px] text-[#5B6660]">
            {student.department_name} · {student.level} ·{' '}
            <span className="tabular-nums">{student.matric_no}</span>
          </p>
        </div>
        <Button variant="primary" onClick={onBrowseMaterials} className="shrink-0">
          Browse materials
        </Button>
      </section>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {/* Summary Counts */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4" aria-label="Account summary">
        <button
          type="button"
          onClick={onGoMyMaterials}
          className="flex flex-col items-start gap-1 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:p-5 text-left transition-colors hover:border-[#0F5132]/40 cursor-pointer"
        >
          <span className="text-[13px] font-medium text-[#5B6660]">Owned materials</span>
          <span className="text-[24px] sm:text-[28px] font-bold text-[#17211C] tabular-nums">
            {loading ? '—' : data?.summary.owned_count ?? 0}
          </span>
        </button>

        <button
          type="button"
          onClick={onGoMyMaterials}
          className="flex flex-col items-start gap-1 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:p-5 text-left transition-colors hover:border-[#0F5132]/40 cursor-pointer"
        >
          <span className="text-[13px] font-medium text-[#5B6660]">Downloads left</span>
          <span className="text-[24px] sm:text-[28px] font-bold text-[#0F5132] tabular-nums">
            {loading ? '—' : data?.summary.downloads_left ?? 0}
          </span>
        </button>

        <button
          type="button"
          onClick={onBrowseMaterials}
          className="col-span-2 flex flex-col items-start gap-1 rounded-[12px] border border-[#DCE3DE] bg-white p-4 sm:col-span-1 sm:p-5 text-left transition-colors hover:border-[#0F5132]/40 cursor-pointer"
        >
          <span className="text-[13px] font-medium text-[#5B6660]">Available for {student.level}</span>
          <span className="text-[24px] sm:text-[28px] font-bold text-[#17211C] tabular-nums">
            {loading ? '—' : data?.summary.available_count ?? 0}
          </span>
        </button>
      </section>

      {/* Newest Materials */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[18px] font-semibold text-[#17211C]">Newest materials</h2>
          <button
            type="button"
            onClick={onBrowseMaterials}
            className="min-h-[44px] text-[14px] font-semibold text-[#0F5132] hover:underline whitespace-nowrap cursor-pointer"
          >
            View all
          </button>
        </div>

        {loading ? (
          <LoadingCardGrid count={3} />
        ) : data && data.newest_materials.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.newest_materials.map((mat) => (
              <MaterialCard
                key={mat.id}
                material={mat}
                onOpen={onOpenMaterial}
                onBuy={(item) => onOpenMaterial(item.id)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            message="No materials have been assigned to your department and level yet."
            actionLabel="Refresh"
            onAction={load}
          />
        )}
      </section>

      {/* Recent Transactions */}
      {!loading && data && data.recent_transactions.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[18px] font-semibold text-[#17211C]">Recent transactions</h2>
            <button
              type="button"
              onClick={onGoTransactions}
              className="min-h-[44px] text-[14px] font-semibold text-[#0F5132] hover:underline whitespace-nowrap cursor-pointer"
            >
              See history
            </button>
          </div>
          <div className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white">
            <ul className="divide-y divide-[#DCE3DE]">
              {data.recent_transactions.map((tx) => (
                <li
                  key={tx.id}
                  className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium text-[#17211C]">
                      {tx.material_title}
                    </p>
                    <p className="text-[13px] text-[#5B6660] tabular-nums break-all">
                      {formatDate(tx.paid_at || tx.created_at)} · {tx.reference}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 sm:flex-nowrap sm:justify-end">
                    <span className="text-[15px] font-semibold text-[#17211C] tabular-nums">
                      {formatNaira(tx.amount)}
                    </span>
                    <StatusBadge status={tx.status} />
                    {tx.status === 'successful' && (
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(tx.id)}
                        className="min-h-[44px] text-[13px] font-semibold text-[#0F5132] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Receipt
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}

export function MaterialsPage({
  student,
  onOpenMaterial,
  onStartCheckout,
}: {
  student: Student;
  onOpenMaterial: (id: number) => void;
  onStartCheckout: (material: MaterialItem) => void;
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | MaterialType>('All');
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchMaterials = useCallback(async (q: string, t: string) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('search', q.trim());
      if (t !== 'All') params.set('type', t);
      const data = await apiRequest<{ materials: MaterialItem[] }>(
        `/api/materials?${params.toString()}`
      );
      setMaterials(data.materials);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load lecture materials.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMaterials(search, typeFilter);
    }, 180);
    return () => clearTimeout(timer);
  }, [search, typeFilter, fetchMaterials]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">Materials</h1>
        <p className="mt-1 text-[16px] text-[#5B6660]">
          Showing items assigned to {student.department_name} ({student.level}).
        </p>
      </div>

      {/* Search & Type Filter */}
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
            placeholder="Search title, course code, or lecturer"
            aria-label="Search materials"
            className="min-h-[44px] w-full rounded-[8px] border border-[#DCE3DE] bg-white pl-11 pr-4 text-[16px] text-[#17211C] placeholder:text-[#5B6660]/70 focus:border-[#0F5132]"
          />
        </div>

        <div
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
          role="tablist"
          aria-label="Filter by material type"
        >
          {TYPE_FILTERS.map((item) => {
            const active = typeFilter === item;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTypeFilter(item)}
                className={`min-h-[44px] shrink-0 rounded-[8px] border px-4 text-[14px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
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

      {error && <ErrorBanner message={error} onRetry={() => fetchMaterials(search, typeFilter)} />}

      {loading ? (
        <LoadingCardGrid count={6} />
      ) : materials.length === 0 ? (
        <EmptyState
          message={
            search || typeFilter !== 'All'
              ? 'No materials match your search and filter.'
              : 'No lecture materials are available for your department and level yet.'
          }
          actionLabel={search || typeFilter !== 'All' ? 'Clear filters' : 'Refresh'}
          onAction={() => {
            if (search || typeFilter !== 'All') {
              setSearch('');
              setTypeFilter('All');
            } else {
              fetchMaterials('', 'All');
            }
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {materials.map((mat) => (
            <MaterialCard
              key={mat.id}
              material={mat}
              onOpen={onOpenMaterial}
              onBuy={onStartCheckout}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function MaterialDetailsPage({
  materialId,
  onBack,
  onBuy,
  onGoMyMaterials,
}: {
  materialId: number;
  onBack: () => void;
  onBuy: (material: MaterialItem) => void;
  onGoMyMaterials: () => void;
}) {
  const [material, setMaterial] = useState<MaterialItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [forbidden, setForbidden] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setForbidden(false);
    try {
      const data = await apiRequest<{ material: MaterialItem }>(`/api/materials/${materialId}`);
      setMaterial(data.material);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setForbidden(true);
      }
      setError(err instanceof Error ? err.message : 'Unable to load material details.');
    } finally {
      setLoading(false);
    }
  }, [materialId]);

  useEffect(() => {
    load();
  }, [load]);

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

      {loading && (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-6 space-y-4">
          <div className="h-14 animate-pulse rounded-[8px] bg-[#E5ECE7]" />
          <div className="h-7 w-2/3 animate-pulse rounded bg-[#E5ECE7]" />
          <div className="h-24 w-full animate-pulse rounded bg-[#EEF2EF]" />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-6 sm:p-8 space-y-4">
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
          <div className="flex flex-wrap gap-3 pt-2">
            <Button variant="primary" onClick={onBack}>
              Browse your materials
            </Button>
            {!forbidden && (
              <Button variant="secondary" onClick={load}>
                Try again
              </Button>
            )}
          </div>
        </div>
      )}

      {!loading && material && (
        <article className="overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white">
          <MaterialTypeVisual type={material.type} courseCode={material.course_code} />

          <div className="grid grid-cols-1 gap-6 p-5 sm:gap-8 sm:p-6 lg:grid-cols-12 lg:p-8">
            <div className="min-w-0 space-y-6 lg:col-span-8">
              <div>
                <h1 className="text-[22px] sm:text-[24px] font-bold leading-tight text-[#17211C] break-words">
                  {material.title}
                </h1>
                <p className="mt-2 text-[15px] text-[#5B6660]">
                  {material.assignments && material.assignments.length > 0
                    ? material.assignments
                        .map((a) => `${a.department_name} (${a.levels.join(', ')})`)
                        .join(' · ')
                    : `${material.department_name} · ${material.level}`}{' '}
                  · {material.page_count} pages
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-y border-[#DCE3DE] py-4 sm:grid-cols-3">
                <div>
                  <p className="text-[13px] text-[#5B6660]">Course code</p>
                  <p className="mt-0.5 text-[15px] font-semibold text-[#17211C] tabular-nums">
                    {material.course_code}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#5B6660]">Lecturer</p>
                  <p className="mt-0.5 text-[15px] font-semibold text-[#17211C]">
                    {material.lecturer_name}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#5B6660]">Type</p>
                  <p className="mt-0.5 text-[15px] font-semibold text-[#17211C]">
                    {material.type}
                  </p>
                </div>
              </div>

              <div>
                <h2 className="text-[18px] font-semibold text-[#17211C]">Description</h2>
                <p className="mt-2 text-[16px] leading-relaxed text-[#5B6660]">
                  {material.description}
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-6 border-t border-[#DCE3DE] pt-6 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div className="space-y-4">
                <div>
                  <p className="text-[13px] text-[#5B6660]">Price</p>
                  <p className="mt-1 text-[28px] font-bold text-[#17211C] tabular-nums">
                    {formatNaira(material.price)}
                  </p>
                </div>

                <ul className="space-y-2 text-[14px] text-[#5B6660]">
                  <li>Personal PDF watermarked with your name and matric number</li>
                  <li>3 secure downloads included</li>
                  <li>Official PDF receipt available anytime</li>
                  <li className="font-medium text-[#9A5B00]">
                    All payments are final (no refunds) — check details carefully
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                {material.owned ? (
                  <>
                    <p className="flex items-center gap-1.5 text-[14px] font-semibold text-[#1B7F4B]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      You already own this material
                    </p>
                    <Button variant="primary" fullWidth onClick={onGoMyMaterials}>
                      Go to My Materials
                    </Button>
                  </>
                ) : (
                  <Button variant="primary" fullWidth onClick={() => onBuy(material)}>
                    Buy {formatNaira(material.price)}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}

interface InitiatedTx {
  id: number;
  reference: string;
  amount: number;
  material_amount?: number;
  platform_fee?: number;
  transaction_fee?: number;
  status: TransactionStatus;
  gateway_channel: string;
  material_id: number;
  material_title: string;
  course_code: string;
  department_name: string;
  level: string;
  receipt_no?: string | null;
}

export function CheckoutPage({
  material,
  studentEmail,
  initialReference,
  onBack,
  onGoMyMaterials,
  onOpenReceipt,
  onSuccessToast,
}: {
  material?: MaterialItem | null;
  studentEmail?: string;
  initialReference?: string | null;
  onBack: () => void;
  onGoMyMaterials: () => void;
  onOpenReceipt: (txId: number) => void;
  onSuccessToast: (msg: string) => void;
}) {
  const [step, setStep] = useState<'summary' | 'gateway' | 'result'>('summary');
  const [channel, setChannel] = useState('Paystack Card');
  const [tx, setTx] = useState<InitiatedTx | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [paystackNote, setPaystackNote] = useState('');
  const [acceptedNoRefund, setAcceptedNoRefund] = useState(false);

  // If arriving from Transactions to check a Pending transaction
  useEffect(() => {
    if (!initialReference) return;
    setLoading(true);
    apiRequest<{ transaction: InitiatedTx }>(
      `/api/payments/transactions/${encodeURIComponent(initialReference)}`
    )
      .then((res) => {
        setTx(res.transaction);
        setStep('result');
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load transaction status.');
      })
      .finally(() => setLoading(false));
  }, [initialReference]);

  // Automatic polling while status is Pending
  useEffect(() => {
    if (!tx || tx.status !== 'pending' || step !== 'result') return;
    const interval = setInterval(async () => {
      try {
        const res = await apiRequest<{ transaction: InitiatedTx }>(
          `/api/payments/transactions/${encodeURIComponent(tx.reference)}`
        );
        setTx(res.transaction);
        if (res.transaction.status === 'successful') {
          onSuccessToast('Payment confirmed. Material unlocked in My Materials.');
        }
      } catch {
        // Keep polling gracefully on transient error
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [tx, step, onSuccessToast]);

  const launchPaystack = useCallback(
    async (initiated: InitiatedTx, selectedChannel: string) => {
      setPaystackNote('');
      try {
        await openPaystackPopup({
          email: studentEmail || 'student@mapoly.edu.ng',
          amountNaira: initiated.amount,
          reference: initiated.reference,
          channel: selectedChannel,
          metadata: {
            material_id: initiated.material_id,
            course_code: initiated.course_code,
            material_title: initiated.material_title,
          },
          onSuccess: (response) => {
            void handleGatewayOutcome('successful', response.reference || initiated.reference);
          },
          onClose: () => {
            setPaystackNote(
              'Paystack checkout was closed before completing payment. You can reopen Paystack or use a test outcome below.'
            );
            setStep('gateway');
            setLoading(false);
          },
        });
      } catch (err) {
        setPaystackNote(
          err instanceof Error
            ? `${err.message} You can simulate the outcome below instead.`
            : 'Paystack popup could not open in this preview. You can simulate the outcome below instead.'
        );
        setStep('gateway');
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [studentEmail]
  );

  async function handleInitiate() {
    if (!material) return;
    setError('');
    setPaystackNote('');
    setLoading(true);
    try {
      const res = await apiRequest<{ transaction: InitiatedTx }>('/api/payments/initiate', {
        method: 'POST',
        body: JSON.stringify({
          material_id: material.id,
          gateway_channel: channel,
        }),
      });
      setTx(res.transaction);
      setStep('gateway');
      await launchPaystack(res.transaction, channel);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start checkout.');
      setLoading(false);
    }
  }

  async function handleGatewayOutcome(
    outcome: 'successful' | 'pending' | 'failed',
    referenceOverride?: string
  ) {
    const activeRef = referenceOverride || tx?.reference;
    if (!activeRef) return;
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{
        transaction: {
          id: number;
          reference: string;
          amount: number;
          status: TransactionStatus;
          receipt_no: string | null;
          gateway_channel: string;
        };
      }>('/api/payments/gateway/complete', {
        method: 'POST',
        body: JSON.stringify({
          reference: activeRef,
          outcome,
          channel,
        }),
      });

      setTx((prev) => (prev ? { ...prev, ...res.transaction } : null));
      setStep('result');
      if (res.transaction.status === 'successful') {
        onSuccessToast('Payment successful. Material added to My Materials.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not confirm payment.');
    } finally {
      setLoading(false);
    }
  }

  if (!material && !tx && !loading) {
    return (
      <EmptyState
        message="Choose a lecture material first to start checkout."
        actionLabel="Browse materials"
        onAction={onBack}
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-[#0F5132] hover:underline cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {step === 'result' ? 'Back to Materials' : 'Cancel checkout'}
      </button>

      <div>
        <h1 className="text-[24px] font-bold text-[#17211C]">
          {step === 'summary'
            ? 'Checkout summary'
            : step === 'gateway'
            ? 'Payment gateway'
            : 'Payment status'}
        </h1>
      </div>

      {error && <ErrorBanner message={error} />}

      {step === 'summary' && material && (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6 space-y-6">
          <div className="space-y-2 border-b border-[#DCE3DE] pb-5">
            <p className="text-[13px] font-semibold text-[#0F5132] tabular-nums">
              {material.course_code} · {material.type}
            </p>
            <h2 className="text-[18px] font-semibold text-[#17211C]">{material.title}</h2>
            <p className="text-[14px] text-[#5B6660]">
              {material.department_name} · {material.level} · {material.lecturer_name}
            </p>
          </div>

          <div className="space-y-3">
            <label className="block text-[13px] font-medium text-[#17211C]">
              Select payment method
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {['Paystack Card', 'Paystack Transfer', 'Paystack USSD'].map((option) => {
                const selected = channel === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setChannel(option)}
                    className={`min-h-[44px] rounded-[8px] border px-3 text-[14px] font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#0F5132] bg-[#F0F5F2] text-[#0F5132]'
                        : 'border-[#DCE3DE] bg-white text-[#17211C] hover:bg-[#F6F8F6]'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {(() => {
            const fees = calculateCheckoutFees(material.price);
            return (
              <>
                <div className="divide-y divide-[#DCE3DE] rounded-[8px] border border-[#DCE3DE] bg-[#F6F8F6] px-4 text-[14px]">
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-[#5B6660]">Material price</span>
                    <span className="font-medium text-[#17211C] tabular-nums">
                      {formatNaira(fees.material_amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-[#5B6660]">Platform fee</span>
                    <span className="font-medium text-[#17211C] tabular-nums">
                      {formatNaira(fees.platform_fee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-[#5B6660]">Transaction fee (Paystack)</span>
                    <span className="font-medium text-[#17211C] tabular-nums">
                      {formatNaira(fees.transaction_fee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3.5">
                    <span className="text-[16px] font-semibold text-[#17211C]">Total due</span>
                    <span className="text-[22px] font-bold text-[#0F5132] tabular-nums">
                      {formatNaira(fees.total_amount)}
                    </span>
                  </div>
                </div>

                <div className="rounded-[8px] border border-[#F2A900]/50 bg-[#FFFBEB] p-3.5 text-[13px] text-[#17211C] space-y-2">
                  <p className="font-semibold text-[#9A5B00]">
                    No refunds — please check carefully before paying
                  </p>
                  <label className="flex cursor-pointer items-start gap-2.5 text-[#5B6660]">
                    <input
                      type="checkbox"
                      checked={acceptedNoRefund}
                      onChange={(e) => setAcceptedNoRefund(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#DCE3DE] accent-[#0F5132]"
                    />
                    <span>
                      I have checked the course code ({material.course_code}), title, and total
                      amount ({formatNaira(fees.total_amount)}). I understand all payments are final
                      and non-refundable.
                    </span>
                  </label>
                </div>

                <p className="flex items-center gap-2 text-[13px] text-[#5B6660]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F5132]" aria-hidden="true" />
                  Secured by Paystack{IS_PAYSTACK_TEST_MODE ? ' (Test Mode)' : ''}. Amounts are
                  verified on the server and no card details are stored on this portal.
                </p>

                <Button
                  variant="primary"
                  fullWidth
                  loading={loading}
                  disabled={!acceptedNoRefund}
                  onClick={handleInitiate}
                >
                  Pay with Paystack · {formatNaira(fees.total_amount)}
                </Button>
              </>
            );
          })()}
        </div>
      )}

      {step === 'gateway' && tx && (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-5 sm:p-6 space-y-6">
          <div className="space-y-1 border-b border-[#DCE3DE] pb-4">
            <p className="text-[13px] font-medium text-[#5B6660]">
              Paystack{IS_PAYSTACK_TEST_MODE ? ' Test Checkout' : ' Checkout'} ({channel})
            </p>
            <h2 className="text-[18px] font-semibold text-[#17211C] break-words">{tx.material_title}</h2>
            <p className="text-[14px] text-[#5B6660] tabular-nums break-all">
              Reference: {tx.reference} · Amount: {formatNaira(tx.amount)}
            </p>
          </div>

          {paystackNote && (
            <div className="rounded-[8px] border border-[#F2A900]/50 bg-[#FFFBEB] px-4 py-3 text-[13px] text-[#9A5B00]">
              {paystackNote}
            </div>
          )}

          <Button
            variant="primary"
            fullWidth
            loading={loading}
            onClick={() => {
              setLoading(true);
              void launchPaystack(tx, channel);
            }}
          >
            Open Paystack checkout · {formatNaira(tx.amount)}
          </Button>

          <div className="space-y-3 border-t border-[#DCE3DE] pt-4">
            <p className="text-[13px] text-[#5B6660]">
              Testing fallback (simulates webhook confirmation without opening the popup):
            </p>
            <Button
              variant="secondary"
              fullWidth
              loading={loading}
              onClick={() => handleGatewayOutcome('successful')}
            >
              Simulate successful payment
            </Button>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Button
                variant="secondary"
                disabled={loading}
                onClick={() => handleGatewayOutcome('pending')}
              >
                Simulate pending (auto-confirms)
              </Button>
              <Button
                variant="ghost"
                disabled={loading}
                className="border border-[#B42318]/40 text-[#B42318] hover:bg-[#FEF3F2]"
                onClick={() => handleGatewayOutcome('failed')}
              >
                Simulate failed / cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {step === 'result' && tx && (
        <div className="rounded-[12px] border border-[#DCE3DE] bg-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-col items-center gap-3 text-center">
            {tx.status === 'successful' && (
              <CheckCircle2 className="h-12 w-12 text-[#1B7F4B]" aria-hidden="true" />
            )}
            {tx.status === 'pending' && (
              <Clock className="h-12 w-12 text-[#9A5B00]" aria-hidden="true" />
            )}
            {tx.status === 'failed' && (
              <XCircle className="h-12 w-12 text-[#B42318]" aria-hidden="true" />
            )}

            <StatusBadge status={tx.status} />

            <h2 className="text-[20px] font-bold text-[#17211C]">
              {tx.status === 'successful'
                ? 'Payment confirmed'
                : tx.status === 'pending'
                ? 'Waiting for confirmation'
                : 'Payment was not completed'}
            </h2>
            <p className="max-w-md text-[15px] text-[#5B6660]">
              {tx.status === 'successful'
                ? 'Your material is unlocked in My Materials with 3 personal watermarked downloads and a receipt.'
                : tx.status === 'pending'
                ? 'Confirmation from the gateway is delayed. This screen updates automatically as soon as it clears.'
                : 'Nothing was unlocked or charged. You can try the payment again at any time.'}
            </p>
          </div>

          <div className="divide-y divide-[#DCE3DE] rounded-[8px] border border-[#DCE3DE] bg-[#F6F8F6] px-4 text-[14px]">
            <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
              <span className="shrink-0 text-[#5B6660]">Item</span>
              <span className="font-semibold text-[#17211C] sm:text-right break-words">{tx.material_title}</span>
            </div>
            {typeof tx.material_amount === 'number' && (
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-[#5B6660]">Material price</span>
                <span className="font-medium text-[#17211C] tabular-nums">
                  {formatNaira(tx.material_amount)}
                </span>
              </div>
            )}
            {typeof tx.platform_fee === 'number' && tx.platform_fee > 0 && (
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-[#5B6660]">Platform fee</span>
                <span className="font-medium text-[#17211C] tabular-nums">
                  {formatNaira(tx.platform_fee)}
                </span>
              </div>
            )}
            {typeof tx.transaction_fee === 'number' && tx.transaction_fee > 0 && (
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-[#5B6660]">Transaction fee</span>
                <span className="font-medium text-[#17211C] tabular-nums">
                  {formatNaira(tx.transaction_fee)}
                </span>
              </div>
            )}
            <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
              <span className="shrink-0 font-semibold text-[#17211C]">Total amount</span>
              <span className="font-bold text-[#0F5132] tabular-nums">
                {formatNaira(tx.amount)}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
              <span className="shrink-0 text-[#5B6660]">Reference</span>
              <span className="font-medium text-[#17211C] tabular-nums break-all sm:text-right">{tx.reference}</span>
            </div>
            {tx.receipt_no && (
              <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
                <span className="shrink-0 text-[#5B6660]">Receipt no.</span>
                <span className="font-medium text-[#17211C] tabular-nums break-all sm:text-right">{tx.receipt_no}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            {tx.status === 'successful' && (
              <>
                <Button variant="primary" onClick={onGoMyMaterials}>
                  Download from My Materials
                </Button>
                <Button variant="secondary" onClick={() => onOpenReceipt(tx.id)}>
                  View receipt
                </Button>
              </>
            )}
            {tx.status === 'pending' && (
              <Button variant="secondary" onClick={onBack}>
                Back to Materials
              </Button>
            )}
            {tx.status === 'failed' && (
              <Button
                variant="primary"
                onClick={() => {
                  setTx(null);
                  setStep('summary');
                }}
              >
                Try again
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
