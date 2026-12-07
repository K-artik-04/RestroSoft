'use client';

import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { BarChart } from '@/components/ui/Common';
import { useRestro } from '@/context/RestroContext';
import {
  dayStart,
  fmtDT,
  fmtDate,
  fmtTime,
  money,
  pad,
  sumBy,
  todayKey,
} from '@/lib/billing';
import type { PaymentMode } from '@/types/restro';

type RangeKey = 'today' | 'yesterday' | '7' | '30';

export function ReportsView() {
  const { data, setReceiptBillId, toast } = useRestro();
  const [range, setRange] = useState<RangeKey>('today');
  const [now, setNow] = useState(() => Date.now());

  const [start, end] = useMemo(() => {
    if (range === 'today') return [dayStart(0), now];
    if (range === 'yesterday') return [dayStart(1), dayStart(0) - 1];
    if (range === '7') return [dayStart(6), now];
    return [dayStart(29), now];
  }, [now, range]);

  const bills = useMemo(
    () => data.bills.filter((x) => x.at >= start && x.at <= end),
    [data.bills, end, start]
  );

  const paid = useMemo(
    () => bills.filter((x) => x.mode !== 'Complimentary'),
    [bills]
  );
  const rev = sumBy(paid, (x) => x.paid);
  const tax = sumBy(paid, (x) => x.tax);
  const disc = sumBy(bills, (x) => x.disc);

  const byMode = (m: PaymentMode) =>
    sumBy(
      bills.filter((x) => x.mode === m),
      (x) => (m === 'Complimentary' ? x.total : x.paid)
    );

  const byType: Record<string, number> = {};
  paid.forEach((x) => {
    byType[x.type] = (byType[x.type] || 0) + x.paid;
  });

  const itemMap: Record<string, { q: number; amt: number }> = {};
  bills.forEach((x) =>
    x.items.forEach((i) => {
      if (!itemMap[i.name]) itemMap[i.name] = { q: 0, amt: 0 };
      itemMap[i.name].q += i.qty;
      itemMap[i.name].amt += i.qty * i.price;
    })
  );
  const items = Object.entries(itemMap).sort((a, b) => b[1].q - a[1].q);

  const chartData = useMemo(() => {
    if (range === '7' || range === '30') {
      const cnt = range === '7' ? 7 : 30;
      return Array.from({ length: cnt }, (_, idx) => {
        const k = cnt - 1 - idx;
        const s = dayStart(k);
        const dayBills = data.bills.filter(
          (x) =>
            x.at >= s && x.at <= s + 86400000 - 1 && x.mode !== 'Complimentary'
        );
        return {
          label:
            cnt === 7
              ? new Date(s).toLocaleDateString('en-IN', { weekday: 'short' })
              : k % 5 === 0
                ? String(new Date(s).getDate())
                : '',
          value: sumBy(dayBills, (x) => x.paid),
        };
      });
    }
    const hrs = Array.from({ length: 24 }, (_, h) => ({
      label: h % 3 === 0 ? pad(h) : '',
      value: 0,
    }));
    paid.forEach((x) => {
      hrs[new Date(x.at).getHours()].value += x.paid;
    });
    return hrs.slice(10, 24);
  }, [data.bills, paid, range]);

  const rateTax: Record<string, number> = {};
  paid.forEach((x) =>
    Object.entries(x.byRate || {}).forEach(([k, v]) => {
      rateTax[k] = (rateTax[k] || 0) + v;
    })
  );

  const exportCsv = () => {
    const rows: Array<Array<string | number>> = [
      [
        'Bill no',
        'Date',
        'Time',
        'Where',
        'Customer',
        'Mobile',
        'Mode',
        'Items total',
        'Discount',
        'Service',
        'CGST',
        'SGST',
        'Round off',
        'Total',
      ],
    ];
    bills.forEach((x) =>
      rows.push([
        x.no,
        fmtDate(x.at),
        fmtTime(x.at),
        x.tableName ? `Table ${x.tableName}` : x.type,
        x.customer,
        x.phone,
        x.mode,
        x.gross,
        x.disc,
        x.svc,
        x.cgst,
        x.sgst,
        x.round,
        x.total,
      ])
    );
    const csv = rows
      .map((r) =>
        r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `restrosoft-bills-${todayKey()}.csv`;
    a.click();
    toast('CSV exported');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Reports</h2>
          <p className="text-xs text-muted">
            Built from the bills saved on this device.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="inline-flex p-1.5 rounded-2xl bg-surface border border-line gap-1">
            {(
              [
                ['today', 'Today'],
                ['yesterday', 'Yesterday'],
                ['7', '7 days'],
                ['30', '30 days'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setNow(Date.now());
                  setRange(k);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  range === k
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/20'
                    : 'text-ink-2 hover:bg-surface-2'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-xs font-bold shadow-md shadow-sky-500/20 hover:brightness-110 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-line bg-surface text-xs font-bold hover:border-accent cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="bg-surface border border-line rounded-2xl p-4 shadow-sm border-l-4 border-l-emerald-500 hover:-translate-y-0.5 transition">
          <div className="text-xs font-semibold text-muted">Net sales</div>
          <div className="text-xl font-extrabold font-mono mt-1 text-emerald-400">
            {money(rev)}
          </div>
          <div className="text-[11px] text-muted mt-1">
            {paid.length} paid bills
          </div>
        </div>
        <div className="bg-surface border border-line rounded-2xl p-4 shadow-sm border-l-4 border-l-sky-500 hover:-translate-y-0.5 transition">
          <div className="text-xs font-semibold text-muted">Average bill</div>
          <div className="text-xl font-extrabold font-mono mt-1 text-sky-400">
            {money(paid.length ? Math.round(rev / paid.length) : 0)}
          </div>
          <div className="text-[11px] text-muted mt-1">
            {sumBy(paid, (x) => x.qty)} items sold
          </div>
        </div>
        <div className="bg-surface border border-line rounded-2xl p-4 shadow-sm border-l-4 border-l-violet-500 hover:-translate-y-0.5 transition">
          <div className="text-xs font-semibold text-muted">GST collected</div>
          <div className="text-xl font-extrabold font-mono mt-1 text-violet-400">
            {money(Math.round(tax))}
          </div>
          <div className="text-[11px] text-muted mt-1">
            CGST {money(Math.round(tax / 2))} · SGST {money(Math.round(tax / 2))}
          </div>
        </div>
        <div className="bg-surface border border-line rounded-2xl p-4 shadow-sm border-l-4 border-l-amber-500 hover:-translate-y-0.5 transition">
          <div className="text-xs font-semibold text-muted">
            Discounts given
          </div>
          <div className="text-xl font-extrabold font-mono mt-1 text-amber-400">
            {money(Math.round(disc))}
          </div>
          <div className="text-[11px] text-muted mt-1">
            Complimentary {money(byMode('Complimentary'))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-surface border border-line rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm">
              {range === '7' || range === '30'
                ? 'Sales by day'
                : 'Sales by hour'}
            </h3>
            <span className="text-xs text-muted">Net of discounts</span>
          </div>
          <BarChart data={chartData} height={175} />
        </div>

        <div className="bg-surface border border-line rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="font-bold text-sm">Payments &amp; order types</h3>
          {(['Cash', 'UPI', 'Card'] as PaymentMode[]).map((m) => {
            const val = byMode(m);
            const pct = rev ? Math.round((val / rev) * 100) : 0;
            return (
              <div key={m}>
                <div className="flex justify-between text-xs mb-1">
                  <b>{m}</b>
                  <span className="font-mono">
                    {money(val)}{' '}
                    <span className="text-muted">· {pct}%</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${rev ? (val / rev) * 100 : 0}%` }}
                  />
                </div>
              </div>
            );
          })}

          <div className="pt-2 border-t border-line space-y-1 text-xs">
            <div className="text-[11px] font-bold uppercase text-muted">
              By order type
            </div>
            {['Dine-in', 'Takeaway', 'Delivery'].map((k) => (
              <div key={k} className="flex justify-between">
                <span>{k}</span>
                <b className="font-mono">{money(byType[k] || 0)}</b>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-line space-y-1 text-xs">
            <div className="text-[11px] font-bold uppercase text-muted">
              GST by slab
            </div>
            {Object.keys(rateTax).length ? (
              Object.entries(rateTax).map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span>{k}% slab</span>
                  <b className="font-mono">{money(Math.round(v))}</b>
                </div>
              ))
            ) : (
              <div className="text-muted">No tax collected</div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-sm">Item-wise sales</h3>
          <span className="text-xs text-muted">{items.length} dishes</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-line text-muted text-left">
              <tr>
                <th className="py-2 font-bold">Dish</th>
                <th className="py-2 font-bold text-right">Qty</th>
                <th className="py-2 font-bold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.slice(0, 12).map(([name, v]) => (
                <tr key={name}>
                  <td className="py-2 font-bold">{name}</td>
                  <td className="py-2 text-right font-mono">{v.q}</td>
                  <td className="py-2 text-right font-mono font-bold">
                    {money(v.amt)}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-muted">
                    No sales in this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-extrabold">Bills</h3>
        <div className="bg-surface border border-line rounded-2xl overflow-x-auto shadow-sm">
          <table className="w-full text-xs min-w-[640px]">
            <thead className="bg-surface-2 border-b border-line text-muted text-left">
              <tr>
                <th className="py-3 px-4 font-bold">Bill no</th>
                <th className="py-3 px-4 font-bold">Time</th>
                <th className="py-3 px-4 font-bold">Where</th>
                <th className="py-3 px-4 font-bold">Customer</th>
                <th className="py-3 px-4 font-bold">Mode</th>
                <th className="py-3 px-4 font-bold text-right">Total</th>
                <th className="py-3 px-4 font-bold text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {bills.slice(0, 60).map((b) => (
                <tr key={b.id}>
                  <td className="py-2.5 px-4 font-mono font-bold">{b.no}</td>
                  <td className="py-2.5 px-4 text-muted">
                    {range === 'today' || range === 'yesterday'
                      ? fmtTime(b.at)
                      : fmtDT(b.at)}
                  </td>
                  <td className="py-2.5 px-4">
                    {b.tableName ? `Table ${b.tableName}` : b.type}
                  </td>
                  <td className="py-2.5 px-4">{b.customer || 'Walk-in'}</td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        b.mode === 'Cash'
                          ? 'bg-good-soft text-good'
                          : b.mode === 'Complimentary'
                            ? 'bg-warn-soft text-warn'
                            : 'bg-info-soft text-info'
                      }`}
                    >
                      {b.mode}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold">
                    {money(b.total)}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setReceiptBillId(b.id)}
                      className="px-2.5 py-1 rounded-lg border border-line bg-surface-2 font-semibold hover:border-accent cursor-pointer"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
              {bills.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted">
                    No bills in this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
