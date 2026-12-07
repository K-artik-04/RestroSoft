import type { RestroData, StaffUser } from '@/types/restro';

export interface StateApiResponse {
  ok: boolean;
  mode: 'local' | 'supabase';
  authenticated?: boolean;
  data?: RestroData | null;
  error?: string;
}

export async function fetchBackendState(): Promise<StateApiResponse | null> {
  try {
    const res = await fetch('/api/state', { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as StateApiResponse;
  } catch {
    return null;
  }
}

export async function loginWithPinApi(
  userId: string,
  pin: string
): Promise<{
  ok: boolean;
  mode?: 'local' | 'supabase';
  user?: Omit<StaffUser, 'pin'>;
  error?: string;
}> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, pin }),
    });
    return (await res.json()) as {
      ok: boolean;
      mode?: 'local' | 'supabase';
      user?: Omit<StaffUser, 'pin'>;
      error?: string;
    };
  } catch {
    return { ok: false, error: 'Network error during sign in' };
  }
}

export function logoutApi(): void {
  if (typeof window === 'undefined') return;
  void fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
}

export function fireAndForgetApi(
  url: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body?: unknown
): void {
  if (typeof window === 'undefined') return;
  void fetch(url, {
    method,
    headers:
      body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
    .then(async (res) => {
      if (res.ok) return;
      const result = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;
      window.dispatchEvent(
        new CustomEvent('restrosoft:sync-error', {
          detail: result?.error || `Could not sync changes (${res.status}).`,
        })
      );
    })
    .catch(() => {
      window.dispatchEvent(
        new CustomEvent('restrosoft:sync-error', {
          detail: 'Changes are saved on this device only; server sync failed.',
        })
      );
    });
}
