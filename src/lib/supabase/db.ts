import type { SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_KOT_ETA_MINUTES } from '@/lib/constants';
import { createSeedData } from '@/lib/seed';
import type {
  AppNotification,
  AttendanceCode,
  Bill,
  Customer,
  Employee,
  InventoryItem,
  KotTicket,
  MenuItem,
  Order,
  RestaurantTable,
  RestroData,
  StaffUser,
  StockLogEntry,
  TeamTask,
} from '@/types/restro';

async function ensureNoSupabaseError(
  query: PromiseLike<{ error: { message: string } | null }>
): Promise<void> {
  const { error } = await query;
  if (error) throw error;
}

export async function seedDatabase(
  sb: SupabaseClient,
  data?: RestroData
): Promise<RestroData> {
  const d = data ?? createSeedData();

  await ensureNoSupabaseError(sb.from('restaurants').upsert({
    id: 'default',
    seq: d.seq,
    sample: d.sample,
    profile: d.profile,
    settings: d.settings,
    roles: d.roles,
    updated_at: new Date().toISOString(),
  }));

  if (d.users.length) {
    await ensureNoSupabaseError(sb.from('staff_users').upsert(
      d.users.map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        pin: u.pin,
        active: u.active,
      }))
    ));
  }

  if (d.tables.length) {
    await ensureNoSupabaseError(sb.from('restaurant_tables').upsert(
      d.tables.map((t) => ({
        id: t.id,
        name: t.name,
        capacity: t.capacity,
        section: t.section,
        status: t.status,
      }))
    ));
  }

  if (d.inventory.length) {
    await ensureNoSupabaseError(sb.from('inventory_items').upsert(
      d.inventory.map((i) => ({
        id: i.id,
        name: i.name,
        cat: i.cat,
        qty: i.qty,
        unit: i.unit,
        reorder: i.reorder,
        cost: i.cost,
        supplier: i.supplier,
      }))
    ));
  }

  if (d.menu.length) {
    await ensureNoSupabaseError(sb.from('menu_items').upsert(
      d.menu.map((m) => ({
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
    ));
  }

  if (d.customers.length) {
    await ensureNoSupabaseError(sb.from('customers').upsert(
      d.customers.map((c) => ({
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
      }))
    ));
  }

  if (d.employees.length) {
    await ensureNoSupabaseError(sb.from('employees').upsert(
      d.employees.map((e) => ({
        id: e.id,
        name: e.name,
        role: e.role,
        phone: e.phone,
        shift: e.shift,
        salary: e.salary,
        joined: e.joined,
      }))
    ));
  }

  const attRows: Array<{ day: string; emp_id: string; status: AttendanceCode }> =
    [];
  Object.entries(d.att).forEach(([day, map]) => {
    Object.entries(map).forEach(([emp_id, status]) => {
      attRows.push({ day, emp_id, status });
    });
  });
  if (attRows.length) {
    await ensureNoSupabaseError(sb.from('attendance').upsert(attRows));
  }

  if (d.orders.length) {
    await ensureNoSupabaseError(sb.from('orders').upsert(
      d.orders.map((o) => ({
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
      }))
    ));
  }

  if (d.kots.length) {
    await ensureNoSupabaseError(sb.from('kot_tickets').upsert(
      d.kots.map((k) => ({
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
      }))
    ));
  }

  if (d.bills.length) {
    await ensureNoSupabaseError(sb.from('bills').upsert(
      d.bills.map((b) => ({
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
      }))
    ));
  }

  if (d.tasks.length) {
    await ensureNoSupabaseError(sb.from('team_tasks').upsert(
      d.tasks.map((t) => ({
        id: t.id,
        text: t.text,
        done: t.done,
        by: t.by,
      }))
    ));
  }

  if (d.notifs.length) {
    await ensureNoSupabaseError(sb.from('notifications').upsert(
      d.notifs.map((n) => ({
        id: n.id,
        type: n.type,
        text: n.text,
        at: n.at,
        read: n.read,
      }))
    ));
  }

  return d;
}

export async function fetchRestroState(
  sb: SupabaseClient
): Promise<RestroData> {
  const { data: rest, error: restErr } = await sb
    .from('restaurants')
    .select('*')
    .eq('id', 'default')
    .maybeSingle();

  if (restErr) throw restErr;

  if (!rest) {
    return seedDatabase(sb);
  }

  const [
    usersRes,
    tablesRes,
    menuRes,
    invRes,
    logRes,
    custRes,
    empRes,
    attRes,
    ordRes,
    kotRes,
    billRes,
    taskRes,
    notifRes,
  ] = await Promise.all([
    sb.from('staff_users').select('*'),
    sb.from('restaurant_tables').select('*'),
    sb.from('menu_items').select('*'),
    sb.from('inventory_items').select('*'),
    sb
      .from('stock_logs')
      .select('*')
      .order('at', { ascending: false })
      .limit(300),
    sb.from('customers').select('*'),
    sb.from('employees').select('*'),
    sb.from('attendance').select('*'),
    sb.from('orders').select('*').order('at', { ascending: false }).limit(300),
    sb
      .from('kot_tickets')
      .select('*')
      .order('at', { ascending: false })
      .limit(300),
    sb.from('bills').select('*').order('at', { ascending: false }).limit(500),
    sb.from('team_tasks').select('*'),
    sb
      .from('notifications')
      .select('*')
      .order('at', { ascending: false })
      .limit(60),
  ]);

  const att: RestroData['att'] = {};
  (attRes.data || []).forEach((row) => {
    if (!att[row.day]) att[row.day] = {};
    att[row.day][row.emp_id] = row.status as AttendanceCode;
  });

  const users: StaffUser[] = (usersRes.data || []).map((u) => ({
    id: u.id,
    name: u.name,
    role: u.role,
    pin: u.pin,
    active: u.active,
  }));

  const tables: RestaurantTable[] = (tablesRes.data || []).map((t) => ({
    id: t.id,
    name: t.name,
    capacity: Number(t.capacity),
    section: t.section,
    status: t.status,
  }));

  const menu: MenuItem[] = (menuRes.data || []).map((m) => ({
    id: m.id,
    name: m.name,
    cat: m.cat,
    price: Number(m.price),
    tax: Number(m.tax),
    veg: Boolean(m.veg),
    emoji: m.emoji || '',
    desc: m.description || '',
    available: Boolean(m.available),
    photo: m.photo || '',
    recipe: m.recipe || [],
  }));

  const inventory: InventoryItem[] = (invRes.data || []).map((i) => ({
    id: i.id,
    name: i.name,
    cat: i.cat,
    qty: Number(i.qty),
    unit: i.unit,
    reorder: Number(i.reorder),
    cost: Number(i.cost),
    supplier: i.supplier || '',
  }));

  const stockLog: StockLogEntry[] = (logRes.data || []).map((l) => ({
    at: Number(l.at),
    inv: l.inv_id,
    name: l.name,
    change: Number(l.change),
    unit: l.unit,
    reason: l.reason,
  }));

  const customers: Customer[] = (custRes.data || []).map((c) => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email || '',
    address: c.address || '',
    visits: Number(c.visits),
    spend: Number(c.spend),
    points: Number(c.points),
    last: Number(c.last_visit),
    note: c.note || '',
  }));

  const employees: Employee[] = (empRes.data || []).map((e) => ({
    id: e.id,
    name: e.name,
    role: e.role,
    phone: e.phone || '',
    shift: e.shift,
    salary: Number(e.salary),
    joined: e.joined,
  }));

  const orders: Order[] = (ordRes.data || []).map((o) => ({
    id: o.id,
    no: Number(o.no),
    status: o.status,
    source: o.source,
    type: o.type,
    tableId: o.table_id || '',
    customer: o.customer || '',
    phone: o.phone || '',
    items: o.items || [],
    discType: o.disc_type || '%',
    discVal: Number(o.disc_val) || 0,
    at: Number(o.at),
    by: o.by || '',
    billId: o.bill_id || undefined,
  }));

  const kots: KotTicket[] = (kotRes.data || []).map((k) => ({
    id: k.id,
    no: Number(k.no),
    orderId: k.order_id,
    orderNo: Number(k.order_no),
    table: k.table_label,
    orderType: k.order_type,
    items: k.items || [],
    status: k.status,
    at: Number(k.at),
    promisedAt: Number(k.promised_at),
    source: k.source,
  }));

  const bills: Bill[] = (billRes.data || []).map((b) => ({
    id: b.id,
    no: b.no,
    orderId: b.order_id,
    orderNo: Number(b.order_no),
    type: b.type,
    tableName: b.table_name || '',
    waiter: b.waiter || '',
    customer: b.customer || '',
    phone: b.phone || '',
    items: b.items || [],
    discType: b.disc_type || '%',
    discVal: Number(b.disc_val) || 0,
    mode: b.mode,
    paid: Number(b.paid),
    gross: Number(b.gross),
    disc: Number(b.disc),
    taxable: Number(b.taxable),
    svcPct: Number(b.svc_pct),
    svc: Number(b.svc),
    tax: Number(b.tax),
    cgst: Number(b.cgst),
    sgst: Number(b.sgst),
    byRate: b.by_rate || {},
    round: Number(b.round),
    total: Number(b.total),
    qty: Number(b.qty),
    tender: b.tender !== null ? Number(b.tender) : undefined,
    at: Number(b.at),
    by: b.by || '',
  }));

  const tasks: TeamTask[] = (taskRes.data || []).map((t) => ({
    id: t.id,
    text: t.text,
    done: Boolean(t.done),
    by: t.by || '',
  }));

  const notifs: AppNotification[] = (notifRes.data || []).map((n) => ({
    id: n.id,
    type: n.type,
    text: n.text,
    at: Number(n.at),
    read: Boolean(n.read),
  }));

  return {
    v: 3,
    seq: rest.seq,
    sample: Boolean(rest.sample),
    profile: rest.profile,
    settings: {
      ...rest.settings,
      kotEtaMinutes: {
        ...DEFAULT_KOT_ETA_MINUTES,
        ...rest.settings?.kotEtaMinutes,
      },
    },
    roles: rest.roles,
    users,
    tables,
    menu,
    inventory,
    stockLog,
    customers,
    employees,
    att,
    orders,
    kots,
    bills,
    tasks,
    notifs,
  };
}

export async function fetchPublicBootstrapState(
  sb: SupabaseClient
): Promise<RestroData> {
  const { data: rest, error: restErr } = await sb
    .from('restaurants')
    .select('*')
    .eq('id', 'default')
    .maybeSingle();

  if (restErr) throw restErr;
  if (!rest) {
    await seedDatabase(sb);
    return fetchPublicBootstrapState(sb);
  }

  const [usersRes, tablesRes, menuRes, openOrdRes] = await Promise.all([
    sb.from('staff_users').select('id, name, role, active, pin'),
    sb.from('restaurant_tables').select('*'),
    sb.from('menu_items').select('*'),
    sb
      .from('orders')
      .select('id, no, status, source, type, table_id, items, disc_type, disc_val, at, by')
      .eq('status', 'Open'),
  ]);

  const showPins = Boolean(rest.settings?.showPins);

  return {
    v: 3,
    seq: rest.seq,
    sample: Boolean(rest.sample),
    profile: rest.profile,
    settings: {
      ...rest.settings,
      kotEtaMinutes: {
        ...DEFAULT_KOT_ETA_MINUTES,
        ...rest.settings?.kotEtaMinutes,
      },
    },
    roles: rest.roles,
    users: (usersRes.data || []).map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      pin: showPins ? u.pin : '',
      active: u.active,
    })),
    tables: (tablesRes.data || []).map((t) => ({
      id: t.id,
      name: t.name,
      capacity: Number(t.capacity),
      section: t.section,
      status: t.status,
    })),
    menu: (menuRes.data || []).map((m) => ({
      id: m.id,
      name: m.name,
      cat: m.cat,
      price: Number(m.price),
      tax: Number(m.tax),
      veg: Boolean(m.veg),
      emoji: m.emoji || '',
      desc: m.description || '',
      available: Boolean(m.available),
      photo: m.photo || '',
      recipe: m.recipe || [],
    })),
    inventory: [],
    stockLog: [],
    customers: [],
    employees: [],
    att: {},
    orders: (openOrdRes.data || []).map((o) => ({
      id: o.id,
      no: Number(o.no),
      status: o.status,
      source: o.source,
      type: o.type,
      tableId: o.table_id || '',
      customer: '',
      phone: '',
      items: o.items || [],
      discType: o.disc_type || '%',
      discVal: Number(o.disc_val) || 0,
      at: Number(o.at),
      by: o.by || '',
    })),
    kots: [],
    bills: [],
    tasks: [],
    notifs: [],
  };
}

export async function clearSampleDatabase(sb: SupabaseClient): Promise<void> {
  const { data: rest, error } = await sb
    .from('restaurants')
    .select('seq')
    .eq('id', 'default')
    .maybeSingle();

  if (error) throw error;

  const curSeq = (rest?.seq as RestroData['seq'] | undefined) || {
    order: 1000,
    kot: 500,
    bill: 0,
  };

  await Promise.all([
    ensureNoSupabaseError(sb.from('orders').delete().neq('status', 'Open')),
    ensureNoSupabaseError(sb.from('bills').delete().neq('id', '')),
    ensureNoSupabaseError(sb.from('customers').delete().neq('id', '')),
    ensureNoSupabaseError(sb.from('stock_logs').delete().gt('id', 0)),
    ensureNoSupabaseError(sb.from('notifications').delete().neq('id', '')),
    ensureNoSupabaseError(sb
      .from('restaurants')
      .update({
        seq: { ...curSeq, bill: 0 },
        sample: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 'default')),
  ]);
}
