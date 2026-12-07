import { NextResponse } from 'next/server';
import {
  getSupabaseServer,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';

export async function GET() {
  const configured = isSupabaseServerConfigured();
  if (!configured) {
    return NextResponse.json({
      ok: true,
      mode: 'local',
      supabaseConnected: false,
      message:
        'Supabase env vars not set yet. Running in offline-first local mode.',
    });
  }

  try {
    const sb = getSupabaseServer()!;
    const { error } = await sb.from('restaurants').select('id').limit(1);
    if (error) {
      return NextResponse.json(
        {
          ok: false,
          mode: 'supabase',
          supabaseConnected: false,
          error: error.message,
        },
        { status: 500 }
      );
    }
    return NextResponse.json({
      ok: true,
      mode: 'supabase',
      supabaseConnected: true,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mode: 'supabase',
        supabaseConnected: false,
        error: err instanceof Error ? err.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
