import { NextResponse } from 'next/server';
import { verifySessionWithDb } from '@/lib/auth';
import { getSupabaseServer } from '@/lib/supabase/server';
import type {
  Bill,
  Customer,
  InventoryItem,
  KotTicket,
  Order,
  StockLogEntry,
} from '@/types/restro';

export async function POST(req: Request) {
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json({ ok: true, mode: 'local' });
  }
  try {
    const auth = await verifySessionWithDb(sb, ['settle']);
    if (!auth.ok) {
      return NextResponse.json(
        { ok: false, error: auth.error },
        { status: auth.status }
      );
    }

    const body = (await req.json()) as {
      bill: Bill;
      order: Order;
      kot?: KotTicket | null;
      seq?: { order: number; kot: number; bill: number };
      inventoryUpdates?: InventoryItem[];
      stockLogs?: StockLogEntry[];
      customer?: Customer | null;
      notif?: {
        id: string;
        type: string;
        text: string;
        at: number;
        read: boolean;
      };
    };

    const b = body.bill;
    const { error: bErr } = await sb.from('bills').upsert({
      id: b.id,
      no: b.no,
      order_id: b.orderId,
      order_no: b.orderNo,
      type: b.type,
      table_name: b.tableName,
      waiter: b.waiter,
      customer: b.customer,
      phone: b.phone,
      items: b.items,
      disc_type: b.discType,
      disc_val: b.discVal,
      mode: b.mode,
      paid: b.paid,
      gross: b.gross,
      disc: b.disc,
      taxable: b.taxable,
      svc_pct: b.svcPct,
      svc: b.svc,
      tax: b.tax,
      cgst: b.cgst,
      sgst: b.sgst,
      by_rate: b.byRate,
      round: b.round,
      total: b.total,
      qty: b.qty,
      tender: b.tender ?? null,
      at: b.at,
      by: b.by,
    });
    if (bErr) throw bErr;

    const o = body.order;
    await sb.from('orders').upsert({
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
      bill_id: o.billId ?? b.id,
    });

    if (body.kot) {
      const k = body.kot;
      await sb.from('kot_tickets').upsert({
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
    }

    if (body.inventoryUpdates?.length) {
      await sb.from('inventory_items').upsert(
        body.inventoryUpdates.map((i) => ({
          id: i.id,
          name: i.name,
          cat: i.cat,
          qty: i.qty,
          unit: i.unit,
          reorder: i.reorder,
          cost: i.cost,
          supplier: i.supplier,
          updated_at: new Date().toISOString(),
        }))
      );
    }

    if (body.stockLogs?.length) {
      await sb.from('stock_logs').insert(
        body.stockLogs.map((l) => ({
          at: l.at,
          inv_id: l.inv,
          name: l.name,
          change: l.change,
          unit: l.unit,
          reason: l.reason,
        }))
      );
    }

    if (body.customer) {
      const c = body.customer;
      await sb.from('customers').upsert({
        id: c.id,
        name: c.name,
        phone: c.phone,
        email: c.email,
        address: c.address,
        visits: c.visits,
        spend: c.spend,
        points: c.points,
        last_visit: c.last,
        note: c.note,
      });
    }

    if (body.seq) {
      await sb
        .from('restaurants')
        .update({ seq: body.seq, updated_at: new Date().toISOString() })
        .eq('id', 'default');
    }

    if (body.notif) {
      await sb.from('notifications').upsert(body.notif);
    }

    return NextResponse.json({ ok: true, mode: 'supabase' });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Bill settle failed',
      },
      { status: 500 }
    );
  }
}
