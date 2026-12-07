'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useRestro } from '@/context/RestroContext';
import {
  ago,
  calcBill,
  dayStart,
  fmtTime,
  getOrderLabel,
  money,
  sumBy,
} from '@/lib/billing';
import type { OrderStatus } from '@/types/restro';

type FilterTab = OrderStatus | 'All';

export function OrdersView() {
  const {
    data,
    can,
    setView,
    openOrderInPos,
    cancelOrder,
    setReceiptBillId,
  } = useRestro();
  const [tab, setTab] = useState<FilterTab>('Open');
  const [query, setQuery] = useState('');

  const countByStatus = (s: OrderStatus) =>
    data.orders.filter(
      (o) => o.status === s && (s === 'Open' || o.at >= dayStart(0))
    ).length;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.orders.filter((o) => {
      if (tab !== 'All' && o.status !== tab) return false;
      if (tab !== 'Open' && o.at < dayStart(tab === 'All' ? 6 : 0)) return false;
      if (!q) return true;
      return (
        String(o.no).includes(q) ||
        (o.customer || '').toLowerCase().includes(q) ||
        getOrderLabel(o, data.tables).toLowerCase().includes(q)
      );
    });
  }, [data.orders, data.tables, query, tab]);

  const tabs: Array<[FilterTab, string, string]> = [
    [
      'Open',
      `Running (${countByStatus('Open')})`,
      'from-amber-500 to-orange-500 shadow-amber-500/20',
    ],
    [
      'Billed',
      `Billed today (${countByStatus('Billed')})`,
      'from-emerald-500 to-teal-500 shadow-emerald-500/20',
    ],
    [
      'Cancelled',
      'Cancelled today',
      'from-rose-500 to-pink-500 shadow-rose-500/20',
    ],
    [
      'All',
      'Last 7 days',
      'from-sky-500 to-indigo-500 shadow-sky-500/20',
    ],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Orders</h2>
          <p className="text-xs text-muted">
            Every dine-in, takeaway, delivery and QR order, with its kitchen and
            bill status.
          </p>
        </div>
        {can('pos') && (
          <button
            type="button"
            onClick={() => setView('pos')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/25 hover:brightness-110 active:scale-95 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New order
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1.5 rounded-2xl bg-surface border border-line gap-1.5 shadow-xs">
          {tabs.map(([k, label, grad]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                tab === k
                  ? `bg-gradient-to-r ${grad} text-white shadow-md`
                  : 'text-ink-2 hover:bg-surface-2'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Order no, table or customer"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-surface text-xs focus:border-accent outline-none transition"
          />
        </div>
      </div>

      <div className="bg-surface border border-line rounded-3xl overflow-x-auto shadow-lg">
        <table className="w-full text-xs min-w-[740px]">
          <thead className="bg-surface-2/80 border-b border-line text-muted text-left">
            <tr>
              <th className="py-3.5 px-4 font-bold">Order</th>
              <th className="py-3.5 px-4 font-bold">Where</th>
              <th className="py-3.5 px-4 font-bold">Customer</th>
              <th className="py-3.5 px-4 font-bold">Items</th>
              <th className="py-3.5 px-4 font-bold">Time</th>
              <th className="py-3.5 px-4 font-bold">Kitchen</th>
              <th className="py-3.5 px-4 font-bold text-right">Amount</th>
              <th className="py-3.5 px-4 font-bold">Status</th>
              <th className="py-3.5 px-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.slice(0, 150).map((o) => {
              const ks = data.kots.filter((k) => k.orderId === o.id);
              const kst = ks.length
                ? ks.every((k) => k.status === 'Served')
                  ? 'Served'
                  : ks.some((k) => k.status === 'New')
                    ? 'New'
                    : ks.some((k) => k.status === 'Preparing')
                      ? 'Preparing'
                      : 'Ready'
                : '—';
              const tot = calcBill(o.items, o, data.settings).total;
              return (
                <tr
                  key={o.id}
                  className="hover:bg-surface-2/60 transition-colors"
                >
                  <td className="py-3 px-4 font-mono font-extrabold text-accent-ink">
                    #{o.no}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold">
                      {getOrderLabel(o, data.tables)}
                    </span>{' '}
                    {o.source === 'QR' && (
                      <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-[10px] font-bold">
                        QR
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">{o.customer || 'Walk-in'}</td>
                  <td className="py-3 px-4 font-mono">
                    {sumBy(o.items, (x) => x.qty)}
                  </td>
                  <td className="py-3 px-4 text-muted">
                    {o.status === 'Open' ? ago(o.at) : fmtTime(o.at)}
                  </td>
                  <td className="py-3 px-4">
                    {o.status === 'Open' ? (
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          kst === 'Ready'
                            ? 'bg-good-soft text-good'
                            : kst === 'New'
                              ? 'bg-info-soft text-info'
                              : 'bg-warn-soft text-warn'
                        }`}
                      >
                        {kst}
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-extrabold">
                    {money(tot)}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        o.status === 'Open'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : o.status === 'Billed'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {o.status === 'Open' ? 'Running' : o.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {o.status === 'Open' ? (
                        <>
                          {can('pos') && (
                            <button
                              type="button"
                              onClick={() => openOrderInPos(o.id)}
                              className="px-3 py-1 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-bold hover:brightness-110 transition cursor-pointer"
                            >
                              Open
                            </button>
                          )}
                          {can('cancel') && (
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Cancel order #${o.no}? Its kitchen tickets will be removed.`
                                  )
                                ) {
                                  cancelOrder(o.id);
                                }
                              }}
                              title="Cancel order"
                              className="w-7 h-7 rounded-lg border border-rose-500/30 bg-rose-500/15 text-rose-400 hover:bg-rose-500 hover:text-white flex items-center justify-center transition cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      ) : (
                        o.billId && (
                          <button
                            type="button"
                            onClick={() => setReceiptBillId(o.billId!)}
                            className="px-3 py-1 rounded-lg border border-line bg-surface-2 font-semibold hover:border-emerald-400 hover:text-emerald-400 transition cursor-pointer"
                          >
                            Bill
                          </button>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {list.length === 0 && (
              <tr>
                <td colSpan={9} className="py-12 text-center text-muted">
                  <b>No orders here</b>
                  <div className="mt-1">
                    {tab === 'Open'
                      ? 'All tables are settled.'
                      : 'Try another filter.'}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
