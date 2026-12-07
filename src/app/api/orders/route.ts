import { NextResponse } from 'next/server';
import { verifySessionWithDb } from '@/lib/auth';
import { getSupabaseServer } from '@/lib/supabase/server';
import type { KotTicket, Order } from '@/types/restro';

export async function GET() {
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json({ ok: true, mode: 'local', orders: [] });
  }

  const auth = await verifySessionWithDb(sb, ['orders', 'pos', 'kot']);
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  const { data, error } = await sb
    .from('orders')
    .select('*')
    .order('at', { ascending: false })
    .limit(200);
  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true, mode: 'supabase', orders: data });
}

export async function POST(req: Request) {
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json({ ok: true, mode: 'local' });
  }
  try {
    const body = (await req.json()) as {
      order: Order;
      kot?: KotTicket | null;
      seq?: { order: number; kot: number; bill: number };
      notif?: {
        id: string;
        type: string;
        text: string;
        at: number;
        read: boolean;
      };
    };

    const o = body.order;

    if (o.source === 'QR') {
      // Public guest QR ordering: validate table exists and enforce server menu prices
      const { data: tableRow } = await sb
        .from('restaurant_tables')
        .select('id')
        .eq('id', o.tableId)
        .maybeSingle();
      if (!tableRow) {
        return NextResponse.json(
          { ok: false, error: 'Invalid table for QR order' },
          { status: 400 }
        );
      }

      const menuIds = o.items.map((i) => i.mid);
      const { data: menuRows } = await sb
        .from('menu_items')
        .select('id, name, price, tax, veg, available')
        .in('id', menuIds);

      const menuMap = new Map((menuRows || []).map((m) => [m.id, m]));
      o.items = o.items
        .filter((it) => menuMap.has(it.mid) && it.qty > 0)
        .map((it) => {
          const m = menuMap.get(it.mid)!;
          return {
            ...it,
            name: m.name,
            price: Number(m.price),
            tax: Number(m.tax),
            veg: Boolean(m.veg),
          };
        });

      if (!o.items.length) {
        return NextResponse.json(
          { ok: false, error: 'No valid dishes in QR order' },
          { status: 400 }
        );
      }
      o.discType = '%';
      o.discVal = 0;
    } else {
      const auth = await verifySessionWithDb(sb, ['pos', 'orders']);
      if (!auth.ok) {
        return NextResponse.json(
          { ok: false, error: auth.error },
          { status: auth.status }
        );
      }
    }

    const { error: oErr } = await sb.from('orders').upsert({
      id: o.id,
      no: o.no,
      status: o.status,
      source: o.source,
      type: o.type,
      table_id: o.tableId,
      customer: o.customer,
      phone: o.phone,
      items: o.items,
      disc_type: o.discType,
      disc_val: o.discVal,
      at: o.at,
      by: o.by,
      bill_id: o.billId ?? null,
    });
    if (oErr) throw oErr;

    if (body.kot) {
      const k = body.kot;
      const { error: kErr } = await sb.from('kot_tickets').upsert({
        id: k.id,
        no: k.no,
        order_id: k.orderId,
        order_no: k.orderNo,
        table_label: k.table,
        items: k.items,
        status: k.status,
        at: k.at,
        source: k.source,
      });
      if (kErr) throw kErr;
    }

    if (body.seq) {
      const { error: seqError } = await sb
        .from('restaurants')
        .update({ seq: body.seq, updated_at: new Date().toISOString() })
        .eq('id', 'default');
      if (seqError) throw seqError;
    }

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
        error: err instanceof Error ? err.message : 'Order save failed',
      },
      { status: 500 }
    );
  }
}
