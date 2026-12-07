import { NextResponse } from 'next/server';
import { verifySessionWithDb } from '@/lib/auth';
import { getSupabaseServer } from '@/lib/supabase/server';

export async function GET() {
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json({
      ok: true,
      mode: 'local',
      authenticated: false,
      user: null,
    });
  }

  const auth = await verifySessionWithDb(sb);
  if (!auth.ok || !auth.session) {
    return NextResponse.json({
      ok: true,
      mode: 'supabase',
      authenticated: false,
      user: null,
    });
  }

  return NextResponse.json({
    ok: true,
    mode: 'supabase',
    authenticated: true,
    user: {
      id: auth.session.userId,
      name: auth.session.name,
      role: auth.session.role,
    },
  });
}
