import { mockDownloadFile, mockRequest } from './mockApi';
import { lecturerMockRequest } from './lecturerMockApi';
import { adminMockRequest } from './adminMockApi';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
export const USING_DUMMY_DATA = API_BASE_URL.length === 0;

// In-memory Bearer token when connected to a FastAPI backend that returns access_token
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function normalizeEndpoint(path: string): string {
  // Align frontend calls with FastAPI spec paths (e.g. /auth/login, /lecturer/dashboard)
  return path.startsWith('/api/') ? path.slice(4) : path;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const endpoint = normalizeEndpoint(path);

  if (USING_DUMMY_DATA) {
    try {
      if (endpoint.startsWith('/admin/')) {
        return await adminMockRequest<T>(endpoint, options);
      }
      if (endpoint.startsWith('/lecturer/')) {
        return await lecturerMockRequest<T>(endpoint, options);
      }
      return await mockRequest<T>(endpoint, options);
    } catch (err) {
      const e = err as { message?: string; status?: number; fieldErrors?: Record<string, string> };
      throw new ApiError(
        e?.message || 'Something went wrong. Please try again.',
        e?.status || 500,
        e?.fieldErrors
      );
    }
  }

  const headers = new Headers(options.headers);
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    throw new ApiError(
      data?.error || data?.detail || 'Something went wrong. Please try again.',
      res.status,
      data?.fieldErrors
    );
  }

  if (data && typeof data === 'object' && 'access_token' in data && typeof data.access_token === 'string') {
    setAuthToken(data.access_token);
  }
  if (
    endpoint === '/auth/logout' ||
    endpoint === '/lecturer/auth/logout' ||
    endpoint === '/admin/auth/logout'
  ) {
    setAuthToken(null);
  }

  return data as T;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadProtectedFile(
  path: string,
  fallbackFilename: string
): Promise<{ filename: string; downloadsRemaining?: number }> {
  const endpoint = normalizeEndpoint(path);

  if (USING_DUMMY_DATA) {
    try {
      const { blob, filename, downloadsRemaining } = await mockDownloadFile(
        endpoint,
        fallbackFilename
      );
      triggerBlobDownload(blob, filename);
      return { filename, downloadsRemaining };
    } catch (err) {
      const e = err as { message?: string; status?: number };
      throw new ApiError(
        e?.message || 'Download could not be completed. Please try again.',
        e?.status || 500
      );
    }
  }

  const headers = new Headers();
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'GET',
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = 'Download could not be completed. Please try again.';
    try {
      const errData = await res.json();
      if (errData?.error || errData?.detail) message = errData.error || errData.detail;
    } catch {
      // ignore non-JSON errors
    }
    throw new ApiError(message, res.status);
  }

  const blob = await res.blob();
  const disposition = res.headers.get('content-disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match?.[1] || fallbackFilename;
  const remHeader = res.headers.get('x-downloads-remaining');
  const downloadsRemaining = remHeader !== null ? Number(remHeader) : undefined;

  triggerBlobDownload(blob, filename);
  return { filename, downloadsRemaining };
}

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
