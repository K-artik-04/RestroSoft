'use client';

import React, { useMemo, useState } from 'react';
import { Check, ChefHat, Minus, Plus, QrCode, X } from 'lucide-react';
import {
  BillSummaryBox,
  BrandMark,
  DishThumb,
  Modal,
  VegDot,
} from '@/components/ui/Common';
import { useRestro } from '@/context/RestroContext';
import { calcBill, money, sumBy } from '@/lib/billing';
import type { MenuItem } from '@/types/restro';

export function GuestMenuView({
  tableId,
  preview,
  onExitPreview,
}: {
  tableId: string;
  preview?: boolean;
  onExitPreview?: () => void;
}) {
  const { data, placeGuestQrOrder } = useRestro();
  const [cat, setCat] = useState('All');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [reviewOpen, setReviewOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [note, setNote] = useState('');
  const [placedOrderNo, setPlacedOrderNo] = useState<number | null>(null);

  const table = data.tables.find((t) => t.id === tableId);

  const categories = useMemo(() => {
    const s: string[] = [];
    data.menu.forEach((m) => {
      if (m.available !== false && !s.includes(m.cat)) s.push(m.cat);
    });
    return ['All', ...s];
  }, [data.menu]);

  const items = useMemo(
    () =>
      data.menu.filter(
        (m) => m.available !== false && (cat === 'All' || m.cat === cat)
      ),
    [cat, data.menu]
  );

  const cartLines = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, q]) => ({
          m: data.menu.find((x) => x.id === id),
          q,
        }))
        .filter((x): x is { m: MenuItem; q: number } =>
          Boolean(x.m && x.q > 0)
        ),
    [cart, data.menu]
  );

  const totalCount = sumBy(cartLines, (x) => x.q);
  const calc = calcBill(
    cartLines.map((x) => ({ price: x.m.price, tax: x.m.tax, qty: x.q })),
    { discVal: 0 },
    data.settings
  );

  const changeQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = { ...prev };
      const val = (next[id] || 0) + delta;
      if (val <= 0) delete next[id];
      else next[id] = val;
      return next;
    });
  };

  if (!table) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-bg bg-mesh">
        <div className="bg-surface border border-line rounded-3xl p-8 text-center max-w-sm w-full shadow-2xl animate-scale-in">
          <h2 className="text-lg font-bold">Table not found</h2>
          <p className="text-xs text-muted mt-1">
            Ask the staff for a fresh QR code.
          </p>
          {preview && onExitPreview && (
            <button
              type="button"
              onClick={onExitPreview}
              className="mt-4 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-bold cursor-pointer"
            >
              Back to app
            </button>
          )}
        </div>
      </div>
    );
  }

  if (placedOrderNo !== null) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-bg bg-mesh">
        <div className="bg-surface border border-line rounded-3xl p-8 text-center max-w-sm w-full shadow-2xl animate-scale-in">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-500/30 animate-pop">
            <Check className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-extrabold">Order sent to the kitchen</h2>
          <p className="text-xs text-muted mt-2">
            Order #{placedOrderNo} for Table {table.name}. Your food will be
            brought to the table.
          </p>
          <div className="flex items-center justify-center gap-2 mt-6">
            <button
              type="button"
              onClick={() => setPlacedOrderNo(null)}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20 cursor-pointer"
            >
              Order more
            </button>
            {preview && onExitPreview && (
              <button
                type="button"
                onClick={onExitPreview}
                className="px-4 py-2.5 rounded-xl border border-line bg-surface-2 font-semibold text-xs cursor-pointer"
              >
                Back to app
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg bg-mesh pb-24">
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-emerald-950 text-white px-4 py-5 border-b border-white/10 shadow-lg">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandMark logo={data.profile.logo} />
            <div className="min-w-0">
              <h1 className="font-extrabold text-base truncate">
                {data.profile.rname}
              </h1>
              <div className="text-xs text-slate-300 truncate">
                {data.profile.rcity}
                {data.profile.ropen
                  ? ` · ${data.profile.ropen} to ${data.profile.rclose}`
                  : ''}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-extrabold shadow-md shadow-emerald-500/25">
              <QrCode className="w-3.5 h-3.5" />
              Table {table.name}
            </span>
            {preview && onExitPreview && (
              <button
                type="button"
                onClick={onExitPreview}
                className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer inline-flex items-center gap-1 transition"
              >
                <X className="w-3.5 h-3.5" />
                Exit
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-xl mx-auto p-4 space-y-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                cat === c
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-transparent shadow-md shadow-emerald-500/20'
                  : 'bg-surface border-line text-ink-2 hover:border-emerald-400/60'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {items.map((m) => {
            const q = cart[m.id] || 0;
            return (
              <div
                key={m.id}
                className={`bg-surface border rounded-2xl p-3.5 flex gap-3 items-center shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all ${
                  q
                    ? 'border-emerald-500/60 ring-1 ring-emerald-500/25'
                    : 'border-line'
                }`}
              >
                <DishThumb
                  cat={m.cat}
                  photo={m.photo}
                  emoji={m.emoji}
                  size="lg"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 font-bold text-sm">
                    <VegDot veg={m.veg} />
                    <span className="truncate">{m.name}</span>
                  </div>
                  {m.desc && (
                    <p className="text-xs text-muted line-clamp-2 mt-0.5">
                      {m.desc}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-2.5">
                    <b className="font-mono text-sm text-accent-ink">
                      {money(m.price)}
                    </b>
                    {q > 0 ? (
                      <div className="inline-flex items-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 overflow-hidden animate-pop">
                        <button
                          type="button"
                          onClick={() => changeQty(m.id, -1)}
                          className="w-8 h-8 flex items-center justify-center text-accent-ink hover:bg-emerald-500 hover:text-white transition cursor-pointer"
                          aria-label="Less"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-extrabold font-mono text-accent-ink">
                          {q}
                        </span>
                        <button
                          type="button"
                          onClick={() => changeQty(m.id, 1)}
                          className="w-8 h-8 flex items-center justify-center text-accent-ink hover:bg-emerald-500 hover:text-white transition cursor-pointer"
                          aria-label="More"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => changeQty(m.id, 1)}
                        className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-bold shadow-sm hover:brightness-110 active:scale-95 transition cursor-pointer"
                      >
                        Add
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {totalCount > 0 && (
        <div className="fixed bottom-4 inset-x-4 z-40 max-w-xl mx-auto animate-slide-up">
          <button
            type="button"
            onClick={() => setReviewOpen(true)}
            className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white shadow-2xl shadow-emerald-500/30 flex items-center justify-between font-extrabold text-sm hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
          >
            <span>
              {totalCount} item{totalCount > 1 ? 's' : ''} · Review order
            </span>
            <span className="font-mono">{money(calc.total)}</span>
          </button>
        </div>
      )}

      <Modal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Your order"
        footer={
          <>
            <button
              type="button"
              onClick={() => setReviewOpen(false)}
              className="px-3.5 py-2 rounded-xl border border-line bg-surface text-xs font-semibold cursor-pointer"
            >
              Add more
            </button>
            <button
              type="button"
              disabled={!cartLines.length}
              onClick={() => {
                const res = placeGuestQrOrder({
                  tableId: table.id,
                  cart,
                  customerName: guestName,
                  note,
                });
                if (res) {
                  setPlacedOrderNo(res.orderNo);
                  setCart({});
                  setReviewOpen(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20 disabled:opacity-50 cursor-pointer"
            >
              <ChefHat className="w-4 h-4" />
              Place order
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="divide-y divide-line">
            {cartLines.map(({ m, q }) => (
              <div
                key={m.id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold">{m.name}</div>
                  <div className="text-[11px] text-muted">
                    {money(m.price)} each
                  </div>
                </div>
                <div className="inline-flex items-center rounded-lg border border-line bg-surface-2">
                  <button
                    type="button"
                    onClick={() => changeQty(m.id, -1)}
                    className="w-7 h-7 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-7 text-center text-xs font-bold font-mono">
                    {q}
                  </span>
                  <button
                    type="button"
                    onClick={() => changeQty(m.id, 1)}
                    className="w-7 h-7 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <b className="font-mono text-xs w-16 text-right">
                  {money(m.price * q)}
                </b>
              </div>
            ))}
          </div>

          <BillSummaryBox calc={calc} settings={data.settings} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Your name (optional)
              </span>
              <input
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-xs"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Note for the kitchen
              </span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Less spicy, no onion…"
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-xs"
              />
            </label>
          </div>
        </div>
      </Modal>
    </div>
  );
}
