import { NextResponse } from 'next/server';
import { verifySessionWithDb } from '@/lib/auth';
import { getSupabaseServer } from '@/lib/supabase/server';
import type { MenuItem } from '@/types/restro';

export async function GET() {
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json({ ok: true, mode: 'local', menu: [] });
  }
  const { data, error } = await sb.from('menu_items').select('*');
  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true, mode: 'supabase', menu: data });
}

export async function POST(req: Request) {
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json({ ok: true, mode: 'local' });
  }
  try {
    const auth = await verifySessionWithDb(sb, ['menu']);
    if (!auth.ok) {
      return NextResponse.json(
        { ok: false, error: auth.error },
        { status: auth.status }
      );
    }

    const body = (await req.json()) as { item?: MenuItem; items?: MenuItem[] };
    const list = body.items ?? (body.item ? [body.item] : []);
    if (list.length) {
      const { error } = await sb.from('menu_items').upsert(
        list.map((m) => ({
          id: m.id,
          name: m.name,
          cat: m.cat,
          price: m.price,
          tax: m.tax,
          veg: m.veg,
          emoji: m.emoji,
          description: m.desc,
          available: m.available,
          photo: m.photo,
          recipe: m.recipe,
        }))
      );
      if (error) throw error;
    }
    return NextResponse.json({ ok: true, mode: 'supabase' });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Menu save failed',
      },
      { status: 500 }
    );
  }
}
