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
    const body = (await req.json()) as { status?: string };
    const auth = await verifySessionWithDb(
      sb,
      body.status === 'Cancelled' ? ['cancel'] : ['pos', 'orders']
    );
    if (!auth.ok) {
      return NextResponse.json(
        { ok: false, error: auth.error },
        { status: auth.status }
      );
    }

    const { id } = await context.params;
    const { error } = await sb
      .from('orders')
      .update({ status: body.status })
      .eq('id', id);
    if (error) throw error;

    if (body.status === 'Cancelled') {
      const { error: kotError } = await sb
        .from('kot_tickets')
        .delete()
        .eq('order_id', id)
        .neq('status', 'Served');
      if (kotError) throw kotError;
    }

    return NextResponse.json({ ok: true, mode: 'supabase' });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Order update failed',
      },
      { status: 500 }
    );
  }
}
