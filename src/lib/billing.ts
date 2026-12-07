import type {
  AppSettings,
  Bill,
  BillCalc,
  Order,
  OrderType,
  PaymentMode,
  RestaurantTable,
  TableStatus,
} from '@/types/restro';

export const r2 = (n: number): number => Math.round((Number(n) || 0) * 100) / 100;

export const money = (n: number): string =>
  '₹' + (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

export const fix = (n: number): string => (Number(n) || 0).toFixed(2);

export const uid = (prefix = 'x'): string =>
  prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const pad = (n: number | string, len = 2): string =>
  String(n).padStart(len, '0');

export const dkey = (t: number | Date): string => {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const todayKey = (): string => dkey(Date.now());

export const dayStart = (daysAgo: number): number => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime() - daysAgo * 86400000;
};

export const fmtTime = (t: number): string =>
  new Date(t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

export const fmtDate = (t: number): string =>
  new Date(t).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export const fmtDT = (t: number): string => `${fmtDate(t)}, ${fmtTime(t)}`;

export const minsAgo = (t: number): number =>
  Math.max(0, Math.floor((Date.now() - t) / 60000));

export const ago = (t: number): string => {
  const m = minsAgo(t);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

export const initials = (name: string): string =>
  String(name || '?')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export const shortMoney = (n: number): string =>
  n >= 100000
    ? `₹${(n / 100000).toFixed(n % 100000 ? 1 : 0)}L`
    : n >= 1000
      ? `₹${(n / 1000).toFixed(n % 1000 ? 1 : 0)}k`
      : `₹${Math.round(n)}`;

export const niceMax = (m: number): number => {
  if (m <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(m)));
  const n = m / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
};

export const sumBy = <T>(arr: T[], fn: (item: T) => number): number =>
  arr.reduce((acc, item) => acc + (Number(fn(item)) || 0), 0);

export interface CalcLineInput {
  price: number;
  tax: number;
  qty: number;
}

export function calcBill(
  items: CalcLineInput[],
  discount: { discType?: '%' | '₹'; discVal?: number } | undefined,
  settings: AppSettings
): BillCalc {
  const incl = settings.gstMode === 'Inclusive';
  const none = settings.gstMode === 'Not Registered';

  let gross = 0;
  const lines = items.map((it) => {
    const amt = it.price * it.qty;
    const r = none ? 0 : Number(it.tax) || 0;
    const base = incl ? amt / (1 + r / 100) : amt;
    gross += base;
    return { base, r };
  });

  const dv = Math.max(0, Number(discount?.discVal) || 0);
  const disc =
    discount?.discType === '₹'
      ? Math.min(dv, gross)
      : (gross * Math.min(dv, 100)) / 100;

  const factor = gross ? (gross - disc) / gross : 0;
  const taxable = gross - disc;
  const byRate: Record<string, number> = {};
  let tax = 0;

  for (const line of lines) {
    const t = (line.base * factor * line.r) / 100;
    tax += t;
    if (line.r) {
      const key = String(line.r);
      byRate[key] = (byRate[key] || 0) + t;
    }
  }

  const svcPct = Number(settings.serviceCharge) || 0;
  const svc = (taxable * svcPct) / 100;
  const svcTax = none ? 0 : svc * 0.05;
  if (svcTax) {
    tax += svcTax;
    byRate['5'] = (byRate['5'] || 0) + svcTax;
  }

  const raw = taxable + svc + tax;
  const total = settings.roundOff ? Math.round(raw) : r2(raw);

  return {
    gross: r2(gross),
    disc: r2(disc),
    taxable: r2(taxable),
    svcPct,
    svc: r2(svc),
    tax: r2(tax),
    cgst: r2(tax / 2),
    sgst: r2(tax / 2),
    byRate,
    round: r2(total - raw),
    total,
    qty: sumBy(items, (x) => x.qty),
  };
}

export function buildBillObject(params: {
  order: Order;
  mode: PaymentMode;
  settings: AppSettings;
  tables: RestaurantTable[];
  billNoNumber: number;
  at?: number;
  by?: string;
  extra?: Partial<Bill>;
}): Bill {
  const { order, mode, settings, tables, billNoNumber, at, by, extra } = params;
  const c = calcBill(order.items, order, settings);
  const t = tables.find((x) => x.id === order.tableId);

  return {
    ...c,
    id: uid('b'),
    no: `${settings.invoicePrefix}-${pad(billNoNumber, 6)}`,
    orderId: order.id,
    orderNo: order.no,
    type: order.type,
    tableName: t ? t.name : '',
    waiter: order.by || '',
    customer: order.customer || '',
    phone: order.phone || '',
    items: order.items.map((i) => ({
      mid: i.mid,
      name: i.name,
      price: i.price,
      tax: i.tax,
      veg: i.veg,
      qty: i.qty,
    })),
    discType: order.discType,
    discVal: order.discVal,
    mode,
    paid: mode === 'Complimentary' || mode === 'Unpaid' ? 0 : c.total,
    at: at || Date.now(),
    by: by || '',
    ...extra,
  };
}

export function getTableOrder(
  table: RestaurantTable,
  orders: Order[]
): Order | undefined {
  return orders.find((o) => o.status === 'Open' && o.tableId === table.id);
}

export function getTableState(
  table: RestaurantTable,
  orders: Order[]
): TableStatus {
  if (getTableOrder(table, orders)) return 'Occupied';
  return table.status === 'Reserved' ? 'Reserved' : 'Available';
}

export function getOrderLabel(
  order: { type: OrderType; tableId: string },
  tables: RestaurantTable[]
): string {
  const t = tables.find((x) => x.id === order.tableId);
  return t ? `Table ${t.name}` : order.type;
}
