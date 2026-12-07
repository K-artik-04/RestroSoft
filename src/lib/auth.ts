import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { PermKey, Role } from '@/types/restro';

export const SESSION_COOKIE_NAME = 'restro_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface SessionPayload {
  userId: string;
  name: string;
  role: Role;
  exp: number;
}

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'restrosoft-local-dev-secret-change-me'
  );
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function sign(data: string): string {
  return crypto
    .createHmac('sha256', getAuthSecret())
    .update(data)
    .digest('base64url');
}

export function createSessionToken(user: {
  id: string;
  name: string;
  role: Role;
}): string {
  const payload: SessionPayload = {
    userId: user.id,
    name: user.name,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = sign(encoded);

  try {
    const a = Buffer.from(providedSig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const parsed = JSON.parse(base64UrlDecode(encoded)) as SessionPayload;
    if (!parsed.userId || !parsed.role || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function verifySessionWithDb(
  sb: SupabaseClient,
  requiredPerms?: PermKey[]
): Promise<{
  ok: boolean;
  status: number;
  error?: string;
  session?: SessionPayload;
}> {
  const session = await getServerSession();
  if (!session) {
    return { ok: false, status: 401, error: 'Authentication required' };
  }

  // Verify user is still active in DB
  const { data: userRow, error: userErr } = await sb
    .from('staff_users')
    .select('id, role, active')
    .eq('id', session.userId)
    .maybeSingle();

  if (userErr) {
    return { ok: false, status: 500, error: userErr.message };
  }
  if (!userRow || userRow.active === false) {
    return { ok: false, status: 401, error: 'User session invalid or disabled' };
  }

  const effectiveRole = userRow.role as Role;
  if (effectiveRole === 'Admin' || !requiredPerms?.length) {
    return {
      ok: true,
      status: 200,
      session: { ...session, role: effectiveRole },
    };
  }

  const { data: rest } = await sb
    .from('restaurants')
    .select('roles')
    .eq('id', 'default')
    .maybeSingle();

  const rolePerms =
    ((rest?.roles as Record<string, PermKey[]> | undefined)?.[effectiveRole]) ||
    [];

  const hasAny = requiredPerms.some((p) => rolePerms.includes(p));
  if (!hasAny) {
    return { ok: false, status: 403, error: 'Permission denied for this action' };
  }

  return {
    ok: true,
    status: 200,
    session: { ...session, role: effectiveRole },
  };
}
