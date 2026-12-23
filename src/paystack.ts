// Paystack Inline browser helper using the public key only (pk_test_... / pk_live_...).
// Payment verification must always happen on the backend (FastAPI on Render) using the secret key.

declare global {
  interface Window {
    PaystackPop?: {
      setup: (options: {
        key: string;
        email: string;
        amount: number; // kobo
        currency?: string;
        ref: string;
        channels?: string[];
        metadata?: Record<string, unknown>;
        callback: (response: { reference: string; status?: string; trans?: string }) => void;
        onClose: () => void;
      }) => {
        openIframe: () => void;
      };
    };
  }
}

export const PAYSTACK_PUBLIC_KEY = (
  import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || 'pk_test_3c4685b007235a94a225a5e01b1279c14cecec16'
).trim();

export const IS_PAYSTACK_TEST_MODE = PAYSTACK_PUBLIC_KEY.startsWith('pk_test_');

let scriptPromise: Promise<void> | null = null;

export function loadPaystackScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Paystack is only available in the browser.'));
  }
  if (window.PaystackPop) {
    return Promise.resolve();
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://js.paystack.co/v1/inline.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Could not load Paystack checkout.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://js.paystack.co/v1/inline.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Could not load Paystack checkout script. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export function mapChannelToPaystackChannels(channel: string): string[] | undefined {
  if (channel === 'Paystack Transfer') return ['bank_transfer', 'bank', 'card'];
  if (channel === 'Paystack USSD') return ['ussd', 'bank_transfer', 'card'];
  if (channel === 'Paystack Card') return ['card', 'bank_transfer', 'ussd'];
  return undefined;
}

export async function openPaystackPopup({
  email,
  amountNaira,
  reference,
  channel,
  metadata,
  onSuccess,
  onClose,
}: {
  email: string;
  amountNaira: number;
  reference: string;
  channel: string;
  metadata?: Record<string, unknown>;
  onSuccess: (response: { reference: string }) => void;
  onClose: () => void;
}): Promise<void> {
  if (!PAYSTACK_PUBLIC_KEY) {
    throw new Error('Paystack public key is not configured.');
  }

  await loadPaystackScript();

  if (!window.PaystackPop) {
    throw new Error('Paystack checkout failed to initialize.');
  }

  const handler = window.PaystackPop.setup({
    key: PAYSTACK_PUBLIC_KEY,
    email,
    amount: Math.round(amountNaira * 100), // convert Naira to kobo
    currency: 'NGN',
    ref: reference,
    channels: mapChannelToPaystackChannels(channel),
    metadata,
    callback: (response) => onSuccess(response),
    onClose,
  });

  handler.openIframe();
}
