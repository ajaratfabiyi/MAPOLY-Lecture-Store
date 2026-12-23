// Shared checkout fee calculation (₦500 platform fee default + Paystack Nigeria transaction fee).
// The backend (FastAPI on Render) must always recalculate and verify these amounts before initializing Paystack.

export const DEFAULT_PLATFORM_FEE_NAIRA = 500;
const ADMIN_STORAGE_KEY = 'mapoly_admin_store_v1';

export interface FeeBreakdown {
  material_amount: number;
  platform_fee: number;
  transaction_fee: number;
  total_amount: number;
}

export function getConfiguredPlatformFee(): number {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return DEFAULT_PLATFORM_FEE_NAIRA;
    const parsed = JSON.parse(raw) as { platform_fee_naira?: unknown };
    const val = Number(parsed?.platform_fee_naira);
    if (Number.isFinite(val) && val >= 0) {
      return Math.round(val);
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PLATFORM_FEE_NAIRA;
}

/**
 * Paystack Nigeria standard local fee estimate:
 * 1.5% of subtotal + ₦100 when subtotal >= ₦2,500, capped at ₦2,000.
 */
export function calculatePaystackTransactionFee(subtotalNaira: number): number {
  if (subtotalNaira <= 0) return 0;
  const variableFee = Math.round(subtotalNaira * 0.015);
  const flatFee = subtotalNaira >= 2500 ? 100 : 0;
  return Math.min(2000, variableFee + flatFee);
}

export function calculateCheckoutFees(
  materialPriceNaira: number,
  platformFeeOverride?: number
): FeeBreakdown {
  const material_amount = Math.max(0, Math.round(materialPriceNaira));
  const platform_fee = Math.max(
    0,
    Math.round(platformFeeOverride ?? getConfiguredPlatformFee())
  );
  const subtotal = material_amount + platform_fee;
  const transaction_fee = calculatePaystackTransactionFee(subtotal);
  return {
    material_amount,
    platform_fee,
    transaction_fee,
    total_amount: subtotal + transaction_fee,
  };
}
