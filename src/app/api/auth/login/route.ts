import { NextResponse } from 'next/server';
import { createSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import { getSupabaseServer } from '@/lib/supabase/server';
import type { Role } from '@/types/restro';

export async function POST(req: Request) {
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json({ ok: true, mode: 'local' });
  }

  try {
    const body = (await req.json()) as { userId?: string; pin?: string };
    const userId = String(body.userId || '').trim();
    const pin = String(body.pin || '').trim();

    if (!userId || !/^\d{4}$/.test(pin)) {
      return NextResponse.json(
        { ok: false, error: 'Valid user and 4-digit PIN are required' },
        { status: 400 }
      );
    }

    const { data: user, error } = await sb
      .from('staff_users')
      .select('id, name, role, pin, active')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;
    if (!user || user.active === false) {
      return NextResponse.json(
        { ok: false, error: 'Account not found or disabled' },
        { status: 401 }
      );
    }

    if (String(user.pin) !== pin) {
      return NextResponse.json(
        { ok: false, error: 'Wrong PIN. Try again.' },
        { status: 401 }
      );
    }

    const token = createSessionToken({
      id: user.id,
      name: user.name,
      role: user.role as Role,
    });

    const res = NextResponse.json({
      ok: true,
      mode: 'supabase',
      user: {
        id: user.id,
        name: user.name,
        role: user.role as Role,
        active: user.active,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return res;
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Login failed',
      },
      { status: 500 }
    );
  }
}
