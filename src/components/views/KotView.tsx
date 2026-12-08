'use client';

import React, { useEffect, useState } from 'react';
import { Clock, Flame, Printer } from 'lucide-react';
import { useRestro } from '@/context/RestroContext';
import { ago, dayStart, fmtTime } from '@/lib/billing';
import type { KotStatus, KotTicket, OrderType } from '@/types/restro';

const COLS: KotStatus[] = ['New', 'Preparing', 'Ready', 'Served'];
const SERVICE_FILTERS: Array<'All' | OrderType> = [
  'All',
  'Dine-in',
  'Takeaway',
  'Delivery',
];
const NEXT_LABEL: Record<Exclude<KotStatus, 'Served'>, string> = {
  New: 'Start cooking',
  Preparing: 'Mark ready',
  Ready: 'Mark served',
};

const COL_STYLE: Record<
  KotStatus,
  { header: string; dot: string; cardBorder: string; btn: string }
> = {
  New: {
    header: 'from-sky-500/20 to-indigo-500/5 border-sky-500/30 text-sky-400',
    dot: 'bg-sky-400 animate-pulse',
    cardBorder: 'border-t-4 border-t-sky-500',
    btn: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/20',
  },
  Preparing: {
    header:
      'from-amber-500/20 to-orange-500/5 border-amber-500/30 text-amber-400',
    dot: 'bg-amber-400 animate-pulse',
    cardBorder: 'border-t-4 border-t-amber-500',
    btn: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/20',
  },
  Ready: {
    header:
      'from-emerald-500/20 to-teal-500/5 border-emerald-500/30 text-emerald-400',
    dot: 'bg-emerald-400',
    cardBorder: 'border-t-4 border-t-emerald-500',
    btn: 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-md shadow-sky-500/20',
  },
  Served: {
    header: 'from-slate-500/15 to-transparent border-line text-muted',
    dot: 'bg-muted',
    cardBorder: 'border-t-4 border-t-slate-500 opacity-75',
    btn: '',
  },
};

export function KotView() {
  const { data, advanceKot } = useRestro();
  const [, setTick] = useState(0);
  const [printTicket, setPrintTicket] = useState<KotTicket | null>(null);
  const [serviceFilter, setServiceFilter] = useState<'All' | OrderType>('All');

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(id);
  }, []);

  const t0 = dayStart(0);

  const ticketsFor = (status: KotStatus) => {
    const filtered = data.kots
      .filter(
        (k) =>
          k.status === status &&
          (status !== 'Served' || k.at >= t0) &&
          (serviceFilter === 'All' || k.orderType === serviceFilter)
      )
      .sort((a, b) =>
        status === 'Served'
          ? b.at - a.at
          : a.promisedAt - b.promisedAt || a.at - b.at
      );
    return status === 'Served' ? filtered.slice(0, 8) : filtered;
  };

  const handlePrintKot = (k: KotTicket) => {
    setPrintTicket(k);
    setTimeout(() => {
      window.print();
      setPrintTicket(null);
    }, 60);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold flex items-center gap-2">
            Kitchen display
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[11px] font-bold">
              <Flame className="w-3.5 h-3.5" />
              Live
            </span>
          </h2>
          <p className="text-xs text-muted">
            Tickets move left to right. Times pulse red after 20 minutes.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <i className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />{' '}
            New
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />{' '}
            Cooking
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />{' '}
            Ready
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-muted">Service type:</span>
        {SERVICE_FILTERS.map((filter) => (
          <button
            key={filter}
            type="button"
            aria-pressed={serviceFilter === filter}
            onClick={() => setServiceFilter(filter)}
            className={`px-3 py-1.5 rounded-full border text-xs font-bold transition cursor-pointer ${
              serviceFilter === filter
                ? 'bg-accent text-white border-accent shadow-sm'
                : 'bg-surface border-line text-muted hover:text-ink hover:border-accent/50'
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {COLS.map((status) => {
          const list = ticketsFor(status);
          const style = COL_STYLE[status];
          return (
            <div
              key={status}
              className="bg-surface-2/60 border border-line rounded-3xl p-3 space-y-3 min-h-[240px]"
            >
              <div
                className={`flex items-center justify-between px-3 py-2 rounded-2xl border bg-gradient-to-r ${style.header}`}
              >
                <span className="inline-flex items-center gap-2 font-extrabold text-xs uppercase tracking-wider">
                  <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                  {status === 'Preparing' ? 'Cooking' : status}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface/80 border border-line text-xs font-extrabold font-mono text-ink">
                  {list.length}
                </span>
              </div>

              {list.map((k) => {
                const overdue =
                  k.status !== 'Served' && Date.now() >= k.promisedAt;
                const minsToPromise = Math.ceil(
                  (k.promisedAt - Date.now()) / 60000
                );
                const tableTitle =
                  k.table === 'Takeaway' || k.table === 'Delivery'
                    ? k.table
                    : `Table ${k.table}`;

                return (
                  <div
                    key={k.id}
                    className={`bg-surface border rounded-2xl p-3.5 shadow-md hover:-translate-y-0.5 transition-all duration-150 ${
                      style.cardBorder
                    } ${
                      overdue
                        ? 'border-rose-500/60 ring-1 ring-rose-500/30'
                        : 'border-line'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-line">
                      <div>
                        <div className="flex items-center gap-1.5 font-extrabold text-sm">
                          <span>{tableTitle}</span>
                          {k.source === 'QR' && (
                            <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-[10px] font-bold">
                              QR
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-muted font-mono">
                          KOT {k.no} · Order #{k.orderNo}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-surface-2 text-muted">
                          <Clock className="w-3 h-3" />
                          {ago(k.at)}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            overdue
                              ? 'bg-rose-500/20 text-rose-400 animate-pulse'
                              : minsToPromise <= 5 && k.status !== 'Served'
                                ? 'bg-amber-500/20 text-amber-400'
                                : 'bg-emerald-500/15 text-emerald-400'
                          }`}
                        >
                          {k.status === 'Served'
                            ? `Ready by ${fmtTime(k.promisedAt)}`
                            : overdue
                              ? `Overdue ${Math.abs(minsToPromise)}m`
                              : minsToPromise === 0
                                ? 'Due now'
                                : `Due in ${minsToPromise}m`}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 mt-2">
                      <span className="px-2 py-0.5 rounded-full bg-accent-soft text-accent-ink text-[10px] font-bold">
                        {k.orderType}
                      </span>
                      <span className="text-[10px] text-muted">
                        Ready by {fmtTime(k.promisedAt)}
                      </span>
                    </div>

                    <ul className="py-2.5 space-y-1.5 text-xs">
                      {k.items.map((it, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <b className="font-mono text-accent-ink w-6 shrink-0">
                            {it.qty}×
                          </b>
                          <div className="min-w-0">
                            <div className="font-semibold">{it.name}</div>
                            {it.note && (
                              <div className="text-[11px] text-amber-400 font-medium">
                                Note: {it.note}
                              </div>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>

                    {k.status !== 'Served' && (
                      <div className="flex items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => advanceKot(k.id)}
                          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold hover:brightness-110 active:scale-95 transition cursor-pointer ${style.btn}`}
                        >
                          {NEXT_LABEL[k.status]}
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrintKot(k)}
                          title="Print KOT"
                          className="w-9 h-9 rounded-xl border border-line bg-surface-2 flex items-center justify-center hover:border-accent transition cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {list.length === 0 && (
                <div className="py-10 text-center text-xs text-muted">
                  {status === 'New' ? 'No new tickets' : 'Nothing here'}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Print-only thermal KOT slip */}
      {printTicket && (
        <div className="hidden print:block p-4 font-mono text-xs max-w-[300px]">
          <div className="text-center font-bold text-sm border-b border-dashed pb-2 mb-2">
            KITCHEN ORDER TICKET
          </div>
          <div className="flex justify-between">
            <span>KOT {printTicket.no}</span>
            <span>{fmtTime(printTicket.at)}</span>
          </div>
          <div className="flex justify-between border-b border-dashed pb-2 mb-2">
            <span>
              {printTicket.table === 'Takeaway' ||
              printTicket.table === 'Delivery'
                ? printTicket.table
                : `Table ${printTicket.table}`}
            </span>
            <span>Order #{printTicket.orderNo}</span>
          </div>
          {printTicket.items.map((it, i) => (
            <div key={i} className="py-0.5">
              <div className="flex justify-between font-bold">
                <span>{it.name}</span>
                <span>x {it.qty}</span>
              </div>
              {it.note && <div className="pl-2">* {it.note}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
