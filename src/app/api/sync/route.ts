import { NextResponse } from 'next/server';
import { DEFAULT_KOT_ETA_MINUTES } from '@/lib/constants';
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

    if (
      body.entity === 'restaurant' &&
      auth.session?.role !== 'Admin' &&
      (body.patch.settings?.showPins !== undefined ||
        body.patch.settings?.kotEtaMinutes !== undefined)
    ) {
      const { data: current, error } = await sb
        .from('restaurants')
        .select('settings')
        .eq('id', 'default')
        .maybeSingle();
      if (error) throw error;
      const currentSettings = current?.settings || {};
      const requestedSettings = body.patch.settings;
      const changesPinVisibility =
        requestedSettings?.showPins !== undefined &&
        Boolean(currentSettings.showPins) !== requestedSettings.showPins;
      const currentEta = {
        ...DEFAULT_KOT_ETA_MINUTES,
        ...currentSettings.kotEtaMinutes,
      };
      const requestedEta = {
        ...currentEta,
        ...requestedSettings?.kotEtaMinutes,
      };
      const changesEta = Object.keys(DEFAULT_KOT_ETA_MINUTES).some(
        (type) =>
          currentEta[type as keyof typeof currentEta] !==
          requestedEta[type as keyof typeof requestedEta]
      );
      if (changesPinVisibility || changesEta) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Only an Admin can change PIN visibility or KOT ETA targets.',
          },
          { status: 403 }
        );
      }
    }

    switch (body.entity) {
      case 'table':
        if (body.op === 'upsert') {
          const { error } = await sb.from('restaurant_tables').upsert(body.item);
          if (error) throw error;
        } else {
          const { error } = await sb
            .from('restaurant_tables')
            .delete()
            .eq('id', body.id);
          if (error) throw error;
        }
        break;
      case 'inventory':
        if (body.op === 'upsert') {
          const { error } = await sb.from('inventory_items').upsert({
            ...body.item,
            updated_at: new Date().toISOString(),
          });
          if (error) throw error;
          if (body.log) {
            const { error: logError } = await sb.from('stock_logs').insert({
              at: body.log.at,
              inv_id: body.log.inv,
              name: body.log.name,
              change: body.log.change,
              unit: body.log.unit,
              reason: body.log.reason,
            });
            if (logError) throw logError;
          }
        } else {
          const { error } = await sb
            .from('inventory_items')
            .delete()
            .eq('id', body.id);
          if (error) throw error;
        }
        break;
      case 'customer':
        if (body.op === 'upsert') {
          const c = body.item;
          const { error } = await sb.from('customers').upsert({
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
          if (error) throw error;
        } else {
          const { error } = await sb
            .from('customers')
            .delete()
            .eq('id', body.id);
          if (error) throw error;
        }
        break;
      case 'employee':
        if (body.op === 'upsert') {
          const { error } = await sb.from('employees').upsert(body.item);
          if (error) throw error;
        } else {
          const { error } = await sb
            .from('employees')
            .delete()
            .eq('id', body.id);
          if (error) throw error;
        }
        break;
      case 'attendance':
        {
          const { error } = await sb.from('attendance').upsert(body.entries);
          if (error) throw error;
        }
        break;
      case 'task':
        if (body.op === 'upsert') {
          const { error } = await sb.from('team_tasks').upsert(body.item);
          if (error) throw error;
        } else {
          const { error } = await sb
            .from('team_tasks')
            .delete()
            .eq('id', body.id);
          if (error) throw error;
        }
        break;
      case 'user':
        if (body.op === 'upsert') {
          const { error } = await sb.from('staff_users').upsert(body.item);
          if (error) throw error;
        } else {
          const { error } = await sb
            .from('staff_users')
            .delete()
            .eq('id', body.id);
          if (error) throw error;
        }
        break;
      case 'restaurant':
        {
          const { data, error } = await sb
            .from('restaurants')
            .update({ ...body.patch, updated_at: new Date().toISOString() })
            .eq('id', 'default')
            .select('id')
            .maybeSingle();
          if (error) throw error;
          if (!data) {
            throw new Error('Restaurant settings were not saved.');
          }
        }
        break;
      case 'notifs':
        {
          const { error } = await sb
            .from('notifications')
            .update({ read: true })
            .eq('read', false);
          if (error) throw error;
        }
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
