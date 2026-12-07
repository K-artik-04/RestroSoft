import { NextResponse } from 'next/server';
import { verifySessionWithDb } from '@/lib/auth';
import { getSupabaseServer } from '@/lib/supabase/server';

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json({ ok: true, mode: 'local' });
  }

  const auth = await verifySessionWithDb(sb, ['menu']);
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  const { id } = await context.params;
  const { error } = await sb.from('menu_items').delete().eq('id', id);
  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true, mode: 'supabase' });
}
