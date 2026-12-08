import { NextResponse } from 'next/server';
import { verifySessionWithDb } from '@/lib/auth';
import { getSupabaseServer } from '@/lib/supabase/server';
import type {
  AppNotification,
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
      notif?: AppNotification;
      orderNotif?: AppNotification | null;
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
      bill_id: o.billId ?? b.id,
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
        order_type: k.orderType,
        items: k.items,
        status: k.status,
        at: k.at,
        promised_at: k.promisedAt,
        source: k.source,
      });
      if (kErr) throw kErr;
    }

    if (body.inventoryUpdates?.length) {
      const { error: inventoryError } = await sb.from('inventory_items').upsert(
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
      if (inventoryError) throw inventoryError;
    }

    if (body.stockLogs?.length) {
      const { error: stockLogError } = await sb.from('stock_logs').insert(
        body.stockLogs.map((l) => ({
          at: l.at,
          inv_id: l.inv,
          name: l.name,
          change: l.change,
          unit: l.unit,
          reason: l.reason,
        }))
      );
      if (stockLogError) throw stockLogError;
    }

    if (body.customer) {
      const c = body.customer;
      const { error: customerError } = await sb.from('customers').upsert({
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
      if (customerError) throw customerError;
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

    if (body.orderNotif) {
      const { error: orderNotificationError } = await sb
        .from('notifications')
        .upsert(body.orderNotif);
      if (orderNotificationError) throw orderNotificationError;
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
