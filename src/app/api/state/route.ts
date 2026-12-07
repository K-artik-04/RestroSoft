import { NextResponse } from 'next/server';
import { verifySessionWithDb } from '@/lib/auth';
import {
  clearSampleDatabase,
  fetchPublicBootstrapState,
  fetchRestroState,
  seedDatabase,
} from '@/lib/supabase/db';
import { getSupabaseServer } from '@/lib/supabase/server';
import type { RestroData } from '@/types/restro';

export async function GET() {
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json({ ok: true, mode: 'local', data: null });
  }
  try {
    const auth = await verifySessionWithDb(sb);
    if (!auth.ok) {
      const publicData = await fetchPublicBootstrapState(sb);
      return NextResponse.json({
        ok: true,
        mode: 'supabase',
        authenticated: false,
        data: publicData,
      });
    }

    const data = await fetchRestroState(sb);
    return NextResponse.json({
      ok: true,
      mode: 'supabase',
      authenticated: true,
      data,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mode: 'supabase',
        error: err instanceof Error ? err.message : 'Failed to fetch state',
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json({ ok: true, mode: 'local' });
  }
  try {
    const auth = await verifySessionWithDb(sb, ['settings']);
    if (!auth.ok) {
      return NextResponse.json(
        { ok: false, error: auth.error },
        { status: auth.status }
      );
    }

    const body = (await req.json()) as {
      action?: 'seed' | 'sync' | 'clear_sample';
      data?: RestroData;
    };

    if (body.action === 'clear_sample') {
      await clearSampleDatabase(sb);
      return NextResponse.json({ ok: true, mode: 'supabase' });
    }

    const data = await seedDatabase(sb, body.data);
    return NextResponse.json({ ok: true, mode: 'supabase', data });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mode: 'supabase',
        error: err instanceof Error ? err.message : 'Failed to sync state',
      },
      { status: 500 }
    );
  }
}
