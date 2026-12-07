import { NextResponse } from 'next/server';
import { verifySessionWithDb } from '@/lib/auth';
import { getSupabaseServer } from '@/lib/supabase/server';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json({ ok: true, mode: 'local' });
  }
  try {
    const auth = await verifySessionWithDb(sb, ['kot']);
    if (!auth.ok) {
      return NextResponse.json(
        { ok: false, error: auth.error },
        { status: auth.status }
      );
    }

    const { id } = await context.params;
    const body = (await req.json()) as {
      status: string;
      notif?: {
        id: string;
        type: string;
        text: string;
        at: number;
        read: boolean;
      };
    };
    const { error } = await sb
      .from('kot_tickets')
      .update({ status: body.status })
      .eq('id', id);
    if (error) throw error;

    if (body.notif) {
      const { error: notificationError } = await sb
        .from('notifications')
        .upsert(body.notif);
      if (notificationError) throw notificationError;
    }
    return NextResponse.json({ ok: true, mode: 'supabase' });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'KOT update failed',
      },
      { status: 500 }
    );
  }
}
