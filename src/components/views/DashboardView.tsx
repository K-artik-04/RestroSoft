'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Package,
  Percent,
  Plus,
  ShoppingCart,
  Utensils,
  Wallet,
} from 'lucide-react';
import {
  DonutChart,
  RevenueAreaChart,
  type DonutSlice,
  type SplinePoint,
} from '@/components/ui/ModernCharts';
import { useRestro } from '@/context/RestroContext';
import {
  calcBill,
  dayStart,
  dkey,
  getOrderLabel,
  money,
  pad,
  sumBy,
} from '@/lib/billing';

const DONUT_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6'];
const PAGE_SIZE = 5;

export function DashboardView() {
  const { data, can, setView, openOrderInPos, setReceiptBillId } = useRestro();
  const [now] = useState(() => Date.now());
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [tablePage, setTablePage] = useState(1);

  const t0 = dayStart(0);
  const y0 = dayStart(1);

  // Today & yesterday orders / bills
  const todayOrders = useMemo(
    () => data.orders.filter((o) => o.at >= t0 && o.at <= now),
    [data.orders, now, t0]
  );
  const yesterdayOrders = useMemo(
    () =>
      data.orders.filter(
        (o) => o.at >= y0 && o.at < t0 && o.at <= now - 86400000
      ),
    [data.orders, now, t0, y0]
  );

  const todayBills = useMemo(
    () => data.bills.filter((b) => b.at >= t0 && b.at <= now),
    [data.bills, now, t0]
  );
  const paidBills = useMemo(
    () => todayBills.filter((b) => b.mode !== 'Complimentary'),
    [todayBills]
  );
  const yesterdayBills = useMemo(
    () =>
      data.bills.filter(
        (b) =>
          b.at >= y0 &&
          b.at < t0 &&
          b.at <= now - 86400000 &&
          b.mode !== 'Complimentary'
      ),
    [data.bills, now, t0, y0]
  );

  const totalRevenue = sumBy(paidBills, (b) => b.paid);
  const yesterdayRevenue = sumBy(yesterdayBills, (b) => b.paid);

  const digitalAndSales = sumBy(
    paidBills.filter((b) => b.mode !== 'Cash'),
    (b) => b.paid
  );
  const cashInDrawer = sumBy(
    paidBills.filter((b) => b.mode === 'Cash'),
    (b) => b.paid
  );

  const itemsSoldToday = sumBy(paidBills, (b) => b.qty);
  const itemsSoldYesterday = sumBy(yesterdayBills, (b) => b.qty);

  // Completion / conversion rate across last 7 days or today
  const recent7Orders = useMemo(
    () => data.orders.filter((o) => o.at >= dayStart(6)),
    [data.orders]
  );
  const completedCount = recent7Orders.filter(
    (o) => o.status === 'Billed'
  ).length;
  const cancelledCount = recent7Orders.filter(
    (o) => o.status === 'Cancelled'
  ).length;
  const settledTotal = completedCount + cancelledCount;
  const completedPct = settledTotal
    ? Math.round((completedCount / settledTotal) * 100)
    : 100;
  const cancelledPct = settledTotal ? 100 - completedPct : 0;

  const conversionRate = recent7Orders.length
    ? ((completedCount / recent7Orders.length) * 100).toFixed(2)
    : '100.00';

  const calcDelta = (cur: number, prev: number) => {
    if (!prev) return { pct: cur > 0 ? '100.00%' : '0.00%', up: cur >= 0 };
    const diff = ((cur - prev) / prev) * 100;
    return {
      pct: `${Math.abs(diff).toFixed(2)}%`,
      up: diff >= 0,
    };
  };

  const ordDelta = calcDelta(todayOrders.length, yesterdayOrders.length);
  const revDelta = calcDelta(totalRevenue, yesterdayRevenue);
  const qtyDelta = calcDelta(itemsSoldToday, itemsSoldYesterday);

  // Hourly revenue spline for today (11:00 to 23:00 or active hours)
  const hourlySpline: SplinePoint[] = useMemo(() => {
    const startHr = 11;
    const endHr = Math.max(18, new Date(now).getHours());
    const buckets: Record<number, number> = {};
    for (let h = startHr; h <= endHr; h++) buckets[h] = 0;
    paidBills.forEach((b) => {
      const h = new Date(b.at).getHours();
      if (h >= startHr && h <= endHr) buckets[h] += b.paid;
    });
    return Object.entries(buckets).map(([h, value]) => ({
      label: `${pad(h)}:00`,
      value: Math.round(value),
    }));
  }, [now, paidBills]);

  // Best selling products (last 7 days by revenue)
  const { topSlices, totalProductRev } = useMemo(() => {
    const map: Record<string, number> = {};
    let grand = 0;
    data.bills
      .filter((b) => b.at >= dayStart(6) && b.mode !== 'Complimentary')
      .forEach((b) =>
        b.items.forEach((i) => {
          const amt = i.price * i.qty;
          map[i.name] = (map[i.name] || 0) + amt;
          grand += amt;
        })
      );

    const sorted = Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const slices: DonutSlice[] = sorted.map(([name, value], idx) => ({
      name,
      value,
      pct: grand ? (value / grand) * 100 : 0,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));

    return { topSlices: slices, totalProductRev: grand };
  }, [data.bills]);

  // Latest movements (top 8 recent orders)
  const latestMovements = useMemo(() => data.orders.slice(0, 8), [data.orders]);
  const safeCarouselIdx =
    latestMovements.length > 0 ? carouselIdx % latestMovements.length : 0;
  const activeMovement = latestMovements[safeCarouselIdx] ?? null;

  // Paginated recent orders table
  const totalPages = Math.max(1, Math.ceil(data.orders.length / PAGE_SIZE));
  const safePage = Math.min(tablePage, totalPages);
  const pagedOrders = useMemo(
    () =>
      data.orders.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [data.orders, safePage]
  );

  const statusBadge = (status: string) => {
    if (status === 'Billed') {
      return (
        <span className="inline-block px-2.5 py-0.5 rounded bg-good text-on-accent text-[10px] font-extrabold uppercase tracking-wide">
          Completed
        </span>
      );
    }
    if (status === 'Open') {
      return (
        <span className="inline-block px-2.5 py-0.5 rounded bg-warn text-[#111827] text-[10px] font-extrabold uppercase tracking-wide">
          Running
        </span>
      );
    }
    return (
      <span className="inline-block px-2.5 py-0.5 rounded bg-bad text-white text-[10px] font-extrabold uppercase tracking-wide">
        Cancelled
      </span>
    );
  };

  const kpis = [
    {
      label: 'Total Orders',
      value: String(todayOrders.length),
      delta: ordDelta,
      icon: <ShoppingCart className="w-5 h-5" />,
      badgeCls: 'bg-[#fef3c7] text-[#d97706]',
    },
    {
      label: 'Total Revenue',
      value: money(totalRevenue),
      delta: revDelta,
      icon: <Wallet className="w-5 h-5" />,
      badgeCls: 'bg-[#d1fae5] text-[#059669]',
    },
    {
      label: 'Completion Rate',
      value: `${conversionRate}%`,
      delta: { pct: `${cancelledPct.toFixed(2)}%`, up: completedPct >= 90 },
      icon: <Percent className="w-5 h-5" />,
      badgeCls: 'bg-[#dbeafe] text-[#2563eb]',
    },
    {
      label: 'Items Sold',
      value: String(itemsSoldToday),
      delta: qtyDelta,
      icon: <Package className="w-5 h-5" />,
      badgeCls: 'bg-[#ede9fe] text-[#7c3aed]',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Subtle Top Action Strip when sample mode or quick order */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {data.sample ? (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-warn-soft border border-warn/20 text-[11px] text-ink">
            <AlertTriangle className="w-3.5 h-3.5 text-warn shrink-0" />
            <span>
              Sample data loaded · Clear anytime from <b>Settings</b>
            </span>
          </div>
        ) : (
          <div />
        )}
        {can('pos') && (
          <button
            type="button"
            onClick={() => setView('pos')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent text-on-accent font-bold text-xs shadow-sm hover:brightness-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Order
          </button>
        )}
      </div>

      {/* Row 1: 4 Modern KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="bg-surface border border-line rounded-2xl px-4 py-4 shadow-sm flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${k.badgeCls}`}
              >
                {k.icon}
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-muted truncate">
                  {k.label}
                </div>
                <div className="text-xl font-extrabold font-mono tracking-tight mt-0.5 truncate">
                  {k.value}
                </div>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-0.5 text-[11px] font-semibold font-mono shrink-0 ${
                k.delta.up ? 'text-good' : 'text-bad'
              }`}
            >
              {k.delta.pct}
              {k.delta.up ? (
                <ArrowUp className="w-3 h-3" />
              ) : (
                <ArrowDown className="w-3 h-3" />
              )}
            </span>
          </div>
        ))}
      </div>

      {/* Row 2: Revenue Area Chart + Best Selling Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Revenue Card */}
        <div className="lg:col-span-6 xl:col-span-7 bg-surface border border-line rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Revenue</h3>
              <span className="text-[11px] text-muted">Today · Hourly</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-line bg-surface-2/70 p-3.5">
                <div className="flex items-center gap-2 text-[11px] font-medium text-muted">
                  <span className="w-2 h-2 rounded-full bg-[#10b981]" />
                  Digital &amp; Card Sales
                </div>
                <div className="text-2xl font-extrabold font-mono mt-1.5">
                  {money(digitalAndSales)}
                </div>
              </div>

              <div className="rounded-xl border border-line bg-surface-2/70 p-3.5">
                <div className="flex items-center gap-2 text-[11px] font-medium text-muted">
                  <span className="w-2 h-2 rounded-full bg-[#3b82f6]" />
                  Cash Collected
                </div>
                <div className="text-2xl font-extrabold font-mono mt-1.5">
                  {money(cashInDrawer)}
                </div>
              </div>
            </div>
          </div>

          <RevenueAreaChart data={hourlySpline} height={175} />
        </div>

        {/* Best Selling Products Card */}
        <div className="lg:col-span-6 xl:col-span-5 bg-surface border border-line rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Best Selling Items</h3>
            <span className="text-[11px] text-muted">
              Last 7 days · {money(totalProductRev)}
            </span>
          </div>

          {topSlices.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-[210px_1fr] items-center gap-4 my-auto">
              <DonutChart slices={topSlices} />

              <div className="space-y-3">
                {topSlices.map((s) => (
                  <div
                    key={s.name}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="font-semibold truncate">{s.name}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono shrink-0">
                      <b className="text-ink">{money(s.value)}</b>
                      <span className="text-[11px] text-muted w-11 text-right">
                        {s.pct.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-16 text-center text-xs text-muted">
              No sales data yet.
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Workload Bar + Latest Movements Carousel + Recent Orders Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Workload Card */}
        <div className="lg:col-span-3 bg-surface border border-line rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold">Order Workload</h3>
            <span className="text-[11px] text-muted">7 days</span>
          </div>

          <div className="grid grid-cols-[36px_1fr] gap-2 items-end h-[180px] select-none">
            <div className="h-full flex flex-col justify-between text-[10px] font-mono text-muted text-right pr-1 pb-6">
              <span>100%</span>
              <span>75%</span>
              <span>50%</span>
              <span>25%</span>
              <span>0%</span>
            </div>

            <div className="relative h-full flex flex-col">
              <div className="relative flex-1 flex items-end justify-around px-4 border-b border-line">
                {/* Horizontal gridlines */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <span key={i} className="border-t border-line/60 w-full" />
                  ))}
                </div>

                {/* Cancelled Bar */}
                <div className="relative z-10 flex flex-col items-center h-full justify-end w-12">
                  <span className="text-[11px] font-mono font-bold mb-1">
                    {cancelledPct}%
                  </span>
                  <div
                    className="w-11 rounded-t-md bg-[#e11d48] transition-all duration-300"
                    style={{
                      height: `${Math.max(cancelledPct, cancelledPct > 0 ? 4 : 0)}%`,
                    }}
                  />
                </div>

                {/* Completed Bar */}
                <div className="relative z-10 flex flex-col items-center h-full justify-end w-12">
                  <span className="text-[11px] font-mono font-bold mb-1">
                    {completedPct}%
                  </span>
                  <div
                    className="w-11 rounded-t-md bg-[#2563eb] transition-all duration-300"
                    style={{
                      height: `${Math.max(completedPct, completedPct > 0 ? 4 : 0)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex justify-around pt-2 text-[11px] text-muted font-medium">
                <span>Cancelled</span>
                <span>Completed</span>
              </div>
            </div>
          </div>
        </div>

        {/* Latest Movements Carousel */}
        <div className="lg:col-span-4 bg-surface border border-line rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <h3 className="text-sm font-bold">Latest Movements</h3>

          {activeMovement ? (
            <>
              <div className="flex items-center justify-between gap-2 my-4">
                <button
                  type="button"
                  onClick={() =>
                    setCarouselIdx((i) =>
                      i === 0 ? latestMovements.length - 1 : i - 1
                    )
                  }
                  aria-label="Previous movement"
                  className="w-8 h-8 rounded-full hover:bg-surface-2 flex items-center justify-center text-muted hover:text-ink cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (activeMovement.status === 'Open' && can('pos')) {
                      openOrderInPos(activeMovement.id);
                    } else if (activeMovement.billId) {
                      setReceiptBillId(activeMovement.billId);
                    }
                  }}
                  className="flex flex-col items-center text-center gap-1.5 group cursor-pointer"
                >
                  <span className="w-12 h-12 rounded-full bg-white text-[#4f46e5] shadow-md flex items-center justify-center mb-1 group-hover:scale-105 transition">
                    <Utensils className="w-5 h-5" />
                  </span>
                  <div className="text-base font-extrabold leading-tight">
                    {getOrderLabel(activeMovement, data.tables)}
                  </div>
                  <div className="text-xs text-muted">
                    Order #{activeMovement.no}
                  </div>
                  <div className="my-0.5">
                    {statusBadge(activeMovement.status)}
                  </div>
                  <div className="text-lg font-extrabold font-mono mt-0.5">
                    {money(
                      calcBill(
                        activeMovement.items,
                        activeMovement,
                        data.settings
                      ).total
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setCarouselIdx((i) => (i + 1) % latestMovements.length)
                  }
                  aria-label="Next movement"
                  className="w-8 h-8 rounded-full hover:bg-surface-2 flex items-center justify-center text-muted hover:text-ink cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-center gap-1.5">
                {latestMovements.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-label={`Movement ${idx + 1}`}
                    onClick={() => setCarouselIdx(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === safeCarouselIdx
                        ? 'w-4 bg-[#2563eb]'
                        : 'w-2 bg-line hover:bg-muted'
                    }`}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-muted">
              No recent activity yet.
            </div>
          )}
        </div>

        {/* Recent Orders Table */}
        <div className="lg:col-span-5 bg-surface border border-line rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Recent Orders</h3>
            {can('orders') && (
              <button
                type="button"
                onClick={() => setView('orders')}
                className="text-xs font-semibold text-info hover:underline cursor-pointer"
              >
                View all
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-line text-[10px] font-bold uppercase tracking-wider text-muted text-left">
                  <th className="pb-2">Order #</th>
                  <th className="pb-2">Amount</th>
                  <th className="pb-2">Date</th>
                  <th className="pb-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pagedOrders.map((o) => {
                  const tot = calcBill(o.items, o, data.settings).total;
                  return (
                    <tr
                      key={o.id}
                      onClick={() => {
                        if (o.status === 'Open' && can('pos')) {
                          openOrderInPos(o.id);
                        } else if (o.billId) {
                          setReceiptBillId(o.billId);
                        }
                      }}
                      className="hover:bg-surface-2/60 cursor-pointer transition"
                    >
                      <td className="py-2.5 font-mono font-bold">#{o.no}</td>
                      <td className="py-2.5 font-mono">{money(tot)}</td>
                      <td className="py-2.5 font-mono text-muted">
                        {dkey(o.at)}
                      </td>
                      <td className="py-2.5 text-right">
                        {statusBadge(o.status)}
                      </td>
                    </tr>
                  );
                })}
                {pagedOrders.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-muted">
                      No orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setTablePage((p) => Math.max(1, p - 1))}
              className="w-7 h-7 rounded-lg border border-line bg-surface-2 flex items-center justify-center disabled:opacity-40 hover:border-accent cursor-pointer disabled:cursor-not-allowed"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-medium text-muted">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setTablePage((p) => Math.min(totalPages, p + 1))}
              className="w-7 h-7 rounded-lg bg-[#2563eb] text-white flex items-center justify-center disabled:opacity-40 hover:brightness-110 cursor-pointer disabled:cursor-not-allowed"
              aria-label="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
