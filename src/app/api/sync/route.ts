import { NextResponse } from 'next/server';
import { verifySessionWithDb } from '@/lib/auth';
import { getSupabaseServer } from '@/lib/supabase/server';
import type {
  AttendanceCode,
  Customer,
  Employee,
  InventoryItem,
  PermKey,
  RestaurantTable,
  RestroData,
  StaffUser,
  StockLogEntry,
  TeamTask,
} from '@/types/restro';

type SyncPayload =
  | { entity: 'table'; op: 'upsert'; item: RestaurantTable }
  | { entity: 'table'; op: 'delete'; id: string }
  | {
      entity: 'inventory';
      op: 'upsert';
      item: InventoryItem;
      log?: StockLogEntry;
    }
  | { entity: 'inventory'; op: 'delete'; id: string }
  | { entity: 'customer'; op: 'upsert'; item: Customer }
  | { entity: 'customer'; op: 'delete'; id: string }
  | { entity: 'employee'; op: 'upsert'; item: Employee }
  | { entity: 'employee'; op: 'delete'; id: string }
  | {
      entity: 'attendance';
      op: 'upsert';
      entries: Array<{ day: string; emp_id: string; status: AttendanceCode }>;
    }
  | { entity: 'task'; op: 'upsert'; item: TeamTask }
  | { entity: 'task'; op: 'delete'; id: string }
  | { entity: 'user'; op: 'upsert'; item: StaffUser }
  | { entity: 'user'; op: 'delete'; id: string }
  | {
      entity: 'restaurant';
      op: 'update';
      patch: Partial<
        Pick<RestroData, 'profile' | 'settings' | 'roles' | 'seq' | 'sample'>
      >;
    }
  | { entity: 'notifs'; op: 'read_all' };

const REQUIRED_PERMS: Record<SyncPayload['entity'], PermKey[]> = {
  table: ['tables', 'settings'],
  inventory: ['inventory'],
  customer: ['customers', 'pos'],
  employee: ['employees'],
  attendance: ['employees'],
  task: ['command'],
  user: ['permissions'],
  restaurant: ['profile', 'settings', 'permissions'],
  notifs: [],
};

export async function POST(req: Request) {
  const sb = getSupabaseServer();
  if (!sb) {
    return NextResponse.json({ ok: true, mode: 'local' });
  }

  try {
    const body = (await req.json()) as SyncPayload;
    const auth = await verifySessionWithDb(sb, REQUIRED_PERMS[body.entity]);
    if (!auth.ok) {
      return NextResponse.json(
        { ok: false, error: auth.error },
        { status: auth.status }
      );
    }

    switch (body.entity) {
      case 'table':
        if (body.op === 'upsert') {
          await sb.from('restaurant_tables').upsert(body.item);
        } else {
          await sb.from('restaurant_tables').delete().eq('id', body.id);
        }
        break;
      case 'inventory':
        if (body.op === 'upsert') {
          await sb.from('inventory_items').upsert({
            ...body.item,
            updated_at: new Date().toISOString(),
          });
          if (body.log) {
            await sb.from('stock_logs').insert({
              at: body.log.at,
              inv_id: body.log.inv,
              name: body.log.name,
              change: body.log.change,
              unit: body.log.unit,
              reason: body.log.reason,
            });
          }
        } else {
          await sb.from('inventory_items').delete().eq('id', body.id);
        }
        break;
      case 'customer':
        if (body.op === 'upsert') {
          const c = body.item;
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
        } else {
          await sb.from('customers').delete().eq('id', body.id);
        }
        break;
      case 'employee':
        if (body.op === 'upsert') {
          await sb.from('employees').upsert(body.item);
        } else {
          await sb.from('employees').delete().eq('id', body.id);
        }
        break;
      case 'attendance':
        await sb.from('attendance').upsert(body.entries);
        break;
      case 'task':
        if (body.op === 'upsert') {
          await sb.from('team_tasks').upsert(body.item);
        } else {
          await sb.from('team_tasks').delete().eq('id', body.id);
        }
        break;
      case 'user':
        if (body.op === 'upsert') {
          await sb.from('staff_users').upsert(body.item);
        } else {
          await sb.from('staff_users').delete().eq('id', body.id);
        }
        break;
      case 'restaurant':
        await sb
          .from('restaurants')
          .update({ ...body.patch, updated_at: new Date().toISOString() })
          .eq('id', 'default');
        break;
      case 'notifs':
        await sb.from('notifications').update({ read: true }).eq('read', false);
        break;
    }

    return NextResponse.json({ ok: true, mode: 'supabase' });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Sync failed',
      },
      { status: 500 }
    );
  }
}
