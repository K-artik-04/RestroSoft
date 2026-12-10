'use client';

import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Banknote,
  Check,
  ChefHat,
  CreditCard,
  Edit3,
  Gift,
  Minus,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  BillSummaryBox,
  DishThumb,
  Modal,
  VegDot,
} from '@/components/ui/Common';
import { useRestro } from '@/context/RestroContext';
import {
  calcBill,
  getTableState,
  money,
  r2,
  sumBy,
} from '@/lib/billing';
import type { OrderType, PaymentMode } from '@/types/restro';

export function PosView({
  settleOpenExternal,
  onSettleOpenChange,
}: {
  settleOpenExternal?: boolean;
  onSettleOpenChange?: (open: boolean) => void;
}) {
  const {
    data,
    pos,
    setPos,
    can,
    toast,
    addDishToPos,
    changePosQty,
    updatePosItemNote,
    setPosOrderType,
    selectPosTable,
    clearPos,
    sendKotFromPos,
    generateDraftBill,
    settlePosBill,
  } = useRestro();

  const [cat, setCat] = useState('All');
  const [query, setQuery] = useState('');
  const [foodType, setFoodType] = useState<'All' | 'Veg' | 'Non-veg'>('All');
  const [cartDrawer, setCartDrawer] = useState(false);
  const [noteIdx, setNoteIdx] = useState<number | null>(null);
  const [noteText, setNoteText] = useState('');
  const [payOpenInternal, setPayOpenInternal] = useState(false);
  const [payMode, setPayMode] = useState<PaymentMode>('Cash');
  const [tenderStr, setTenderStr] = useState('');

  const payOpen = settleOpenExternal ?? payOpenInternal;
  const setPayOpen = (v: boolean) => {
    setPayOpenInternal(v);
    onSettleOpenChange?.(v);
  };

  const categories = useMemo(() => {
    const list: string[] = [];
    data.menu.forEach((m) => {
      if (!list.includes(m.cat)) list.push(m.cat);
    });
    return ['All', ...list];
  }, [data.menu]);

  const filteredMenu = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.menu.filter(
      (m) =>
        m.available !== false &&
        (cat === 'All' || m.cat === cat) &&
        (foodType === 'All' ||
          (foodType === 'Veg' ? m.veg !== false : m.veg === false)) &&
        (!q || m.name.toLowerCase().includes(q))
    );
  }, [cat, data.menu, foodType, query]);

  const calc = useMemo(
    () => calcBill(pos.items, pos, data.settings),
    [data.settings, pos]
  );

  const qtyOf = (mid: string) =>
    sumBy(
      pos.items.filter((x) => x.mid === mid),
      (x) => x.qty
    );

  const decrementDish = (mid: string) => {
    let idx = pos.items.findIndex((x) => x.mid === mid && !x.note);
    if (idx < 0) {
      for (let i = pos.items.length - 1; i >= 0; i--) {
        if (pos.items[i].mid === mid) {
          idx = i;
          break;
        }
      }
    }
    if (idx >= 0) changePosQty(idx, -1);
  };

  const activeOrder = pos.orderId
    ? data.orders.find((o) => o.id === pos.orderId)
    : undefined;
  const selectedTable = data.tables.find((t) => t.id === pos.tableId);
  const hasUnsent = pos.items.some((x) => x.qty > (x.sent || 0));

  const openPayModal = () => {
    if (pos.type === 'Dine-in' && !pos.tableId) {
      toast('Choose a table for dine-in');
      return;
    }
    if (!can('settle')) {
      toast('Your role cannot settle bills. Send the KOT and ask the cashier.');
      return;
    }
    setPayMode('Cash');
    setTenderStr('');
    setPayOpen(true);
  };

  const handlePhoneBlur = () => {
    const match = data.customers.find((c) => c.phone === pos.phone);
    if (match && !pos.customer) {
      setPos((p) => ({ ...p, customer: match.name }));
      toast(`Returning guest: ${match.name} · ${match.points} points`);
    }
  };

  const upiUrl = data.profile.bupi
    ? `upi://pay?pa=${encodeURIComponent(
        data.profile.bupi
      )}&pn=${encodeURIComponent(data.profile.rname)}&am=${
        calc.total
      }&cu=INR&tn=${encodeURIComponent('Bill')}`
    : '';

  const tenderNum = tenderStr === '' ? calc.total : Number(tenderStr) || 0;
  const quickCashOptions = [
    calc.total,
    Math.ceil(calc.total / 100) * 100,
    Math.ceil(calc.total / 500) * 500,
    2000,
  ].filter((v, i, a) => v >= calc.total && a.indexOf(v) === i);

  const cartPanel = (
    <div className="bg-surface/95 backdrop-blur-md border border-line rounded-3xl shadow-xl flex flex-col h-full max-h-[calc(100vh-7rem)] overflow-hidden">
      <div className="px-4 py-3.5 border-b border-line bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-extrabold text-sm">
              {activeOrder ? `Order #${activeOrder.no}` : 'New order'}
            </span>
          </div>
          <div className="text-xs text-muted truncate mt-0.5">
            {pos.type}
            {selectedTable ? ` · Table ${selectedTable.name}` : ''}
            {pos.customer ? ` · ${pos.customer}` : ''}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {(pos.items.length > 0 || activeOrder) && (
            <button
              type="button"
              onClick={() => {
                clearPos();
                setCartDrawer(false);
              }}
              className="px-2.5 py-1 rounded-lg border border-line bg-surface-2 text-xs font-semibold hover:border-bad hover:text-bad cursor-pointer"
            >
              {activeOrder ? 'Close' : 'Clear'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setCartDrawer(false)}
            className="lg:hidden w-8 h-8 rounded-lg border border-line bg-surface-2 flex items-center justify-center cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-2 divide-y divide-line">
        {pos.items.length ? (
          pos.items.map((x, i) => (
            <div
              key={`${x.mid}-${i}`}
              className="py-2.5 flex items-center gap-2"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <VegDot veg={x.veg} />
                  <span className="truncate">{x.name}</span>
                </div>
                <div className="text-[11px] text-muted flex flex-wrap items-center gap-1.5 mt-0.5">
                  <span className="font-mono">{money(x.price)}</span>
                  {x.note && <span>· {x.note}</span>}
                  {x.sent > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-surface-2 border border-line text-[10px] font-semibold">
                      {x.sent >= x.qty ? 'sent' : `${x.sent} sent`}
                    </span>
                  )}
                </div>
              </div>

              <div className="inline-flex items-center rounded-lg border border-line bg-surface-2 overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={() => changePosQty(i, -1)}
                  className="w-7 h-7 flex items-center justify-center hover:bg-surface cursor-pointer"
                  aria-label="Less"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-7 text-center text-xs font-bold font-mono">
                  {x.qty}
                </span>
                <button
                  type="button"
                  onClick={() => changePosQty(i, 1)}
                  className="w-7 h-7 flex items-center justify-center hover:bg-surface cursor-pointer"
                  aria-label="More"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <div className="w-14 text-right font-mono font-bold text-xs shrink-0">
                {money(x.price * x.qty)}
              </div>

              <button
                type="button"
                onClick={() => {
                  setNoteIdx(i);
                  setNoteText(x.note || '');
                }}
                title="Cooking note"
                className="w-7 h-7 rounded-lg border border-line bg-surface-2 flex items-center justify-center text-muted hover:text-ink shrink-0 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        ) : (
          <div className="py-12 text-center text-xs text-muted">
            <b>Cart is empty</b>
            <div className="mt-1">Tap a dish to add it.</div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-line bg-surface-2/60 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold flex-1">Discount</span>
          <select
            value={pos.discType}
            onChange={(e) =>
              setPos((p) => ({
                ...p,
                discType: e.target.value as '%' | '₹',
              }))
            }
            className="px-2 py-1.5 rounded-lg border border-line bg-surface text-xs font-semibold"
          >
            <option value="%">%</option>
            <option value="₹">₹</option>
          </select>
          <input
            type="number"
            min={0}
            value={pos.discVal || ''}
            placeholder="0"
            onChange={(e) =>
              setPos((p) => ({ ...p, discVal: Number(e.target.value) || 0 }))
            }
            className="w-20 px-2.5 py-1.5 rounded-lg border border-line bg-surface text-xs font-mono text-right"
          />
        </div>

        <BillSummaryBox calc={calc} settings={data.settings} />

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={!hasUnsent}
            onClick={() => {
              const k = sendKotFromPos();
              if (k) setCartDrawer(false);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 text-white text-xs font-bold shadow-md shadow-indigo-500/20 disabled:opacity-40 disabled:shadow-none hover:brightness-110 active:scale-95 transition cursor-pointer disabled:cursor-not-allowed"
          >
            <ChefHat className="w-4 h-4" />
            Send KOT
          </button>
          <button
            type="button"
            disabled={!pos.items.length}
            onClick={openPayModal}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-500/25 disabled:opacity-40 disabled:shadow-none hover:brightness-110 active:scale-95 transition cursor-pointer disabled:cursor-not-allowed"
          >
            Settle {money(calc.total)}
          </button>
          <button
            type="button"
            disabled={!pos.items.length}
            onClick={generateDraftBill}
            className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-line bg-surface text-xs font-semibold text-ink-2 disabled:opacity-45 hover:border-sky-400 hover:text-sky-400 transition cursor-pointer disabled:cursor-not-allowed"
          >
            <Printer className="w-4 h-4" />
            Print bill (before payment)
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_370px] gap-4 items-start">
      {/* Left: Context + Menu Grid */}
      <section className="space-y-3.5 min-w-0">
        <div className="bg-surface border border-line rounded-2xl p-3 shadow-sm grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          <div className="inline-flex p-1 rounded-xl bg-surface-2 border border-line gap-1">
            {(['Dine-in', 'Takeaway', 'Delivery'] as OrderType[]).map((t) => {
              const activeGrad =
                t === 'Dine-in'
                  ? 'from-emerald-500 to-teal-500 shadow-emerald-500/20'
                  : t === 'Takeaway'
                    ? 'from-amber-500 to-orange-500 shadow-amber-500/20'
                    : 'from-sky-500 to-indigo-500 shadow-sky-500/20';
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPosOrderType(t)}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    pos.type === t
                      ? `bg-gradient-to-r ${activeGrad} text-white shadow-sm`
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>

          {pos.type === 'Dine-in' && (
            <select
              value={pos.tableId}
              onChange={(e) => selectPosTable(e.target.value)}
              aria-label="Table"
              className="px-3 py-2 rounded-xl border border-line bg-surface text-xs font-semibold"
            >
              <option value="">Choose table</option>
              {data.tables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {getTableState(t, data.orders)}
                </option>
              ))}
            </select>
          )}

          <input
            placeholder="Customer name"
            value={pos.customer}
            onChange={(e) =>
              setPos((p) => ({ ...p, customer: e.target.value }))
            }
            className="px-3 py-2 rounded-xl border border-line bg-surface text-xs"
          />

          <input
            placeholder="Mobile number"
            inputMode="numeric"
            maxLength={10}
            value={pos.phone}
            onChange={(e) =>
              setPos((p) => ({
                ...p,
                phone: e.target.value.replace(/\D/g, ''),
              }))
            }
            onBlur={handlePhoneBlur}
            className="px-3 py-2 rounded-xl border border-line bg-surface text-xs font-mono"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              placeholder="Search dishes"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-surface text-xs"
            />
          </div>
          <span className="text-xs text-muted font-medium">
            {filteredMenu.length} dishes
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(['All', 'Veg', 'Non-veg'] as const).map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={foodType === type}
                onClick={() => setFoodType(type)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  foodType === type
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-transparent shadow-md shadow-emerald-500/20'
                    : 'bg-surface border-line text-ink-2 hover:border-emerald-400/60 hover:-translate-y-0.5'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={cat === c}
                onClick={() => setCat(c)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  cat === c
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-transparent shadow-md shadow-emerald-500/20'
                    : 'bg-surface border-line text-ink-2 hover:border-emerald-400/60 hover:-translate-y-0.5'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredMenu.map((m) => {
            const count = qtyOf(m.id);
            return (
              <div
                key={m.id}
                role="button"
                tabIndex={0}
                onClick={() => addDishToPos(m.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    addDishToPos(m.id);
                  }
                }}
                className={`group relative bg-surface border rounded-2xl p-3 text-left flex flex-col gap-2 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-150 cursor-pointer select-none ${
                  count
                    ? 'border-emerald-500/70 ring-1 ring-emerald-500/30 bg-gradient-to-b from-emerald-500/[0.06] to-transparent'
                    : 'border-line hover:border-emerald-500/50'
                }`}
              >
                <div className="transition-transform duration-150 group-hover:scale-105 self-start">
                  <DishThumb cat={m.cat} photo={m.photo} emoji={m.emoji} />
                </div>
                <div className="flex items-start gap-1.5 text-xs font-bold leading-snug">
                  <VegDot veg={m.veg} />
                  <span className="line-clamp-2">{m.name}</span>
                </div>
                <div className="mt-auto pt-1 flex items-center justify-between gap-2">
                  <span className="font-mono font-extrabold text-xs text-accent-ink">
                    {money(m.price)}
                  </span>

                  {count > 0 ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 overflow-hidden shrink-0 animate-pop"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          decrementDish(m.id);
                        }}
                        className="w-7 h-7 flex items-center justify-center text-accent-ink hover:bg-emerald-500 hover:text-white transition cursor-pointer"
                        aria-label={`Remove one ${m.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-extrabold font-mono text-accent-ink">
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          addDishToPos(m.id);
                        }}
                        className="w-7 h-7 flex items-center justify-center text-accent-ink hover:bg-emerald-500 hover:text-white transition cursor-pointer"
                        aria-label={`Add one ${m.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addDishToPos(m.id);
                      }}
                      className="px-2.5 py-1 rounded-lg border border-line bg-surface-2 hover:bg-emerald-500 hover:text-white hover:border-emerald-500 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Add
                    </button>
                  )}
                </div>
                {count > 0 && (
                  <span className="absolute top-2.5 right-2.5 min-w-[22px] h-[22px] px-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[11px] font-extrabold flex items-center justify-center shadow-md shadow-emerald-500/30 animate-pop">
                    {count}
                  </span>
                )}
              </div>
            );
          })}
          {filteredMenu.length === 0 && (
            <div className="col-span-full bg-surface border border-line rounded-2xl p-8 text-center text-xs text-muted">
              No dishes match. Try another food type, category, or search.
            </div>
          )}
        </div>
      </section>

      {/* Desktop Sticky Cart */}
      <aside className="hidden lg:block sticky top-20">{cartPanel}</aside>

      {/* Mobile Floating Cart Bar + Drawer */}
      {pos.items.length > 0 && (
        <button
          type="button"
          onClick={() => setCartDrawer(true)}
          className="lg:hidden fixed bottom-20 inset-x-4 z-30 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-2xl px-4 py-3 shadow-xl shadow-emerald-500/30 flex items-center justify-between font-bold text-sm animate-slide-up cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <ShoppingBag className="w-4 h-4" />
            {calc.qty} items · View cart
          </span>
          <span className="font-mono">{money(calc.total)}</span>
        </button>
      )}

      {cartDrawer && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50 flex items-end p-2">
          <div className="w-full h-[85vh]">{cartPanel}</div>
        </div>
      )}

      {/* Cooking Note Modal */}
      <Modal
        open={noteIdx !== null}
        onClose={() => setNoteIdx(null)}
        title="Cooking note"
        width="sm"
        footer={
          <button
            type="button"
            onClick={() => {
              if (noteIdx !== null) updatePosItemNote(noteIdx, noteText);
              setNoteIdx(null);
            }}
            className="px-4 py-2 rounded-xl bg-accent text-on-accent font-bold text-xs cursor-pointer"
          >
            Save note
          </button>
        }
      >
        {noteIdx !== null && pos.items[noteIdx] && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted">
              {pos.items[noteIdx].name}
            </p>
            <input
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Less spicy, no onion…"
              className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              autoFocus
            />
          </div>
        )}
      </Modal>

      {/* Settle Payment Modal */}
      <Modal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title={`Settle bill${selectedTable ? ` · Table ${selectedTable.name}` : ''}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setPayOpen(false)}
              className="px-3.5 py-2 rounded-xl border border-line bg-surface text-xs font-semibold cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                const cashVal =
                  payMode === 'Cash'
                    ? tenderStr === ''
                      ? calc.total
                      : Number(tenderStr)
                    : undefined;
                const bill = settlePosBill(payMode, cashVal);
                if (bill) setPayOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-on-accent font-bold text-xs cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Confirm payment
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-accent-soft text-accent-ink">
            <span className="text-xs font-bold">Amount to collect</span>
            <b className="text-xl font-extrabold font-mono">
              {money(calc.total)}
            </b>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {(
              [
                [
                  'Cash',
                  <Banknote key="c" className="w-4 h-4" />,
                  'Cash',
                  'from-emerald-500 to-teal-500',
                ],
                [
                  'UPI',
                  <QrCode key="u" className="w-4 h-4" />,
                  'UPI',
                  'from-sky-500 to-indigo-500',
                ],
                [
                  'Card',
                  <CreditCard key="d" className="w-4 h-4" />,
                  'Card',
                  'from-violet-500 to-purple-600',
                ],
                [
                  'Complimentary',
                  <Gift key="g" className="w-4 h-4" />,
                  'Free',
                  'from-amber-500 to-rose-500',
                ],
              ] as Array<[PaymentMode, React.ReactNode, string, string]>
            ).map(([mode, icon, label, grad]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPayMode(mode)}
                className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                  payMode === mode
                    ? `border-transparent bg-gradient-to-br ${grad} text-white shadow-lg scale-[1.03]`
                    : 'border-line bg-surface-2 text-ink-2 hover:border-accent/50'
                }`}
              >
                {icon}
                {label}
              </button>
            ))}
          </div>

          {payMode === 'Cash' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-semibold text-muted mb-1">
                    Cash received (₹)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={tenderStr}
                    placeholder={String(calc.total)}
                    onChange={(e) => setTenderStr(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm font-mono"
                  />
                </label>
                <div>
                  <span className="block text-xs font-semibold text-muted mb-1">
                    Change to return
                  </span>
                  <div
                    className={`text-lg font-extrabold font-mono pt-1.5 ${
                      tenderStr !== '' && tenderNum < calc.total
                        ? 'text-bad'
                        : 'text-good'
                    }`}
                  >
                    {tenderNum >= calc.total
                      ? money(r2(tenderNum - calc.total))
                      : `Short by ${money(r2(calc.total - tenderNum))}`}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {quickCashOptions.slice(0, 4).map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTenderStr(String(amt))}
                    className="px-3 py-1.5 rounded-lg border border-line bg-surface-2 text-xs font-bold font-mono hover:border-accent cursor-pointer"
                  >
                    {money(amt)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {payMode === 'UPI' && (
            <div className="flex items-center gap-4 p-3.5 rounded-xl bg-surface-2 border border-line">
              {upiUrl && (
                <div className="p-2 bg-white rounded-xl shrink-0">
                  <QRCodeSVG value={upiUrl} size={120} />
                </div>
              )}
              <div className="text-xs space-y-1">
                <div className="font-bold">
                  {upiUrl
                    ? 'Ask the guest to scan and pay'
                    : 'Add your UPI ID in Restaurant Profile'}
                </div>
                {data.profile.bupi && (
                  <div className="font-mono text-accent-ink">
                    {data.profile.bupi}
                  </div>
                )}
                <p className="text-muted">
                  Confirm only after the payment shows in your bank app.
                </p>
              </div>
            </div>
          )}

          {payMode === 'Card' && (
            <p className="text-xs text-muted bg-surface-2 p-3 rounded-xl border border-line">
              Swipe or tap on your card machine for <b>{money(calc.total)}</b>,
              then confirm here.
            </p>
          )}

          {payMode === 'Complimentary' && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-warn-soft border border-warn/20 text-xs">
              <Gift className="w-4 h-4 text-warn shrink-0 mt-0.5" />
              <span>
                This bill is given free. It is recorded with its value but no
                money is added to sales.
              </span>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
