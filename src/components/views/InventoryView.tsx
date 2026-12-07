'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Edit3,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Modal } from '@/components/ui/Common';
import { useRestro } from '@/context/RestroContext';
import { fmtDT, money, sumBy } from '@/lib/billing';
import type { InventoryItem } from '@/types/restro';

export function InventoryView() {
  const {
    data,
    toast,
    saveInventoryItem,
    deleteInventoryItem,
    restockInventory,
  } = useRestro();

  const [tab, setTab] = useState<'stock' | 'log'>('stock');
  const [query, setQuery] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [restockItem, setRestockItem] = useState<InventoryItem | null>(null);
  const [restockQty, setRestockQty] = useState('');
  const [editItem, setEditItem] = useState<{
    id?: string;
    name: string;
    cat: string;
    qty: string;
    unit: string;
    reorder: string;
    cost: string;
    supplier: string;
  } | null>(null);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.inventory.filter(
      (i) =>
        (!lowOnly || i.qty <= i.reorder) &&
        (!q ||
          i.name.toLowerCase().includes(q) ||
          i.cat.toLowerCase().includes(q))
    );
  }, [data.inventory, lowOnly, query]);

  const totalValue = sumBy(data.inventory, (i) => i.qty * i.cost);
  const lowCount = data.inventory.filter((i) => i.qty <= i.reorder).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Inventory</h2>
          <p className="text-xs text-muted">
            Stock drops automatically when a bill is settled, using each
            dish&apos;s recipe.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditItem({
              name: '',
              cat: 'Grocery',
              qty: '0',
              unit: 'Kg',
              reorder: '5',
              cost: '0',
              supplier: '',
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/20 hover:brightness-110 active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add item
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-surface border border-line rounded-2xl p-4 flex items-center justify-between shadow-sm hover:-translate-y-0.5 transition">
          <div>
            <div className="text-xs font-semibold text-muted">
              Items tracked
            </div>
            <div className="text-xl font-extrabold font-mono mt-1">
              {data.inventory.length}
            </div>
          </div>
          <span className="w-11 h-11 rounded-full bg-[#ede9fe] text-[#7c3aed] flex items-center justify-center">
            <Package className="w-5 h-5" />
          </span>
        </div>
        <div className="bg-surface border border-line rounded-2xl p-4 flex items-center justify-between shadow-sm hover:-translate-y-0.5 transition">
          <div>
            <div className="text-xs font-semibold text-muted">Stock value</div>
            <div className="text-xl font-extrabold font-mono mt-1">
              {money(Math.round(totalValue))}
            </div>
          </div>
          <span className="w-11 h-11 rounded-full bg-[#d1fae5] text-[#059669] flex items-center justify-center">
            <Banknote className="w-5 h-5" />
          </span>
        </div>
        <div className="bg-surface border border-line rounded-2xl p-4 flex items-center justify-between shadow-sm hover:-translate-y-0.5 transition">
          <div>
            <div className="text-xs font-semibold text-muted">
              Below reorder level
            </div>
            <div
              className={`text-xl font-extrabold font-mono mt-1 ${
                lowCount ? 'text-rose-400' : ''
              }`}
            >
              {lowCount}
            </div>
          </div>
          <span
            className={`w-11 h-11 rounded-full flex items-center justify-center ${
              lowCount
                ? 'bg-[#ffe4e6] text-[#e11d48]'
                : 'bg-[#d1fae5] text-[#059669]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </span>
        </div>
      </div>

      <div className="inline-flex p-1.5 rounded-2xl bg-surface border border-line gap-1.5">
        {(
          [
            ['stock', 'Stock'],
            ['log', 'Usage log'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              tab === k
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/20'
                : 'text-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'stock' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search stock"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-surface text-xs"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={lowOnly}
                onChange={(e) => setLowOnly(e.target.checked)}
                className="accent-accent w-4 h-4"
              />
              Low stock only
            </label>
          </div>

          <div className="bg-surface border border-line rounded-2xl overflow-x-auto shadow-sm">
            <table className="w-full text-xs min-w-[740px]">
              <thead className="bg-surface-2 border-b border-line text-muted text-left">
                <tr>
                  <th className="py-3 px-4 font-bold">Item</th>
                  <th className="py-3 px-4 font-bold">Category</th>
                  <th className="py-3 px-4 font-bold text-right">In stock</th>
                  <th className="py-3 px-4 font-bold text-right">Reorder at</th>
                  <th className="py-3 px-4 font-bold">Level</th>
                  <th className="py-3 px-4 font-bold">Supplier</th>
                  <th className="py-3 px-4 font-bold text-right">
                    Cost / unit
                  </th>
                  <th className="py-3 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((i) => {
                  const pct = Math.min(
                    100,
                    (i.qty / Math.max(i.reorder * 3, 1)) * 100
                  );
                  const isLow = i.qty <= i.reorder;
                  return (
                    <tr key={i.id} className="hover:bg-surface-2/50">
                      <td className="py-3 px-4 font-bold">{i.name}</td>
                      <td className="py-3 px-4">{i.cat}</td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-bold ${
                          isLow ? 'text-bad' : ''
                        }`}
                      >
                        {i.qty} {i.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-muted">
                        {i.reorder} {i.unit}
                      </td>
                      <td className="py-3 px-4 min-w-[110px]">
                        <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isLow
                                ? 'bg-bad'
                                : pct < 45
                                  ? 'bg-warn'
                                  : 'bg-accent'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted">
                        {i.supplier || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        {money(i.cost)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setRestockItem(i);
                              setRestockQty('');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-bold hover:brightness-110 transition cursor-pointer"
                          >
                            Restock
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditItem({
                                id: i.id,
                                name: i.name,
                                cat: i.cat,
                                qty: String(i.qty),
                                unit: i.unit,
                                reorder: String(i.reorder),
                                cost: String(i.cost),
                                supplier: i.supplier,
                              })
                            }
                            aria-label="Edit"
                            className="w-7 h-7 rounded-lg border border-line bg-surface-2 flex items-center justify-center cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete stock item "${i.name}"?`
                                )
                              ) {
                                deleteInventoryItem(i.id);
                              }
                            }}
                            aria-label="Delete"
                            className="w-7 h-7 rounded-lg border border-line bg-surface-2 text-bad flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-2xl overflow-x-auto shadow-sm">
          <table className="w-full text-xs">
            <thead className="bg-surface-2 border-b border-line text-muted text-left">
              <tr>
                <th className="py-3 px-4 font-bold">When</th>
                <th className="py-3 px-4 font-bold">Item</th>
                <th className="py-3 px-4 font-bold text-right">Change</th>
                <th className="py-3 px-4 font-bold">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.stockLog.slice(0, 80).map((l, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 px-4 text-muted">{fmtDT(l.at)}</td>
                  <td className="py-2.5 px-4 font-bold">{l.name}</td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono font-bold ${
                      l.change < 0 ? 'text-bad' : 'text-good'
                    }`}
                  >
                    {l.change > 0 ? '+' : ''}
                    {l.change} {l.unit}
                  </td>
                  <td className="py-2.5 px-4">{l.reason}</td>
                </tr>
              ))}
              {data.stockLog.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-muted">
                    No movement yet. Settle a bill or restock an item to see
                    entries.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Restock Modal */}
      <Modal
        open={Boolean(restockItem)}
        onClose={() => setRestockItem(null)}
        title={restockItem ? `Restock ${restockItem.name}` : ''}
        width="sm"
        footer={
          <button
            type="button"
            onClick={() => {
              const val = Number(restockQty);
              if (!(val > 0)) {
                toast('Enter a quantity above zero');
                return;
              }
              if (restockItem) restockInventory(restockItem.id, val);
              setRestockItem(null);
            }}
            className="px-4 py-2 rounded-xl bg-accent text-on-accent text-xs font-bold cursor-pointer"
          >
            Add to stock
          </button>
        }
      >
        {restockItem && (
          <div className="space-y-3">
            <p className="text-xs text-muted">
              Currently {restockItem.qty} {restockItem.unit}.
            </p>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Quantity received ({restockItem.unit}) *
              </span>
              <input
                type="number"
                step="0.01"
                min={0}
                value={restockQty}
                onChange={(e) => setRestockQty(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm font-mono"
                autoFocus
              />
            </label>
          </div>
        )}
      </Modal>

      {/* Add/Edit Stock Item Modal */}
      <Modal
        open={Boolean(editItem)}
        onClose={() => setEditItem(null)}
        title={editItem?.id ? 'Edit stock item' : 'Add stock item'}
        footer={
          <button
            type="button"
            onClick={() => {
              if (!editItem) return;
              if (!editItem.name.trim()) {
                toast('Item name is required');
                return;
              }
              saveInventoryItem(
                {
                  name: editItem.name.trim(),
                  cat: editItem.cat.trim() || 'Grocery',
                  qty: Number(editItem.qty) || 0,
                  unit: editItem.unit,
                  reorder: Number(editItem.reorder) || 0,
                  cost: Number(editItem.cost) || 0,
                  supplier: editItem.supplier.trim(),
                },
                editItem.id
              );
              setEditItem(null);
            }}
            className="px-4 py-2 rounded-xl bg-accent text-on-accent text-xs font-bold cursor-pointer"
          >
            Save
          </button>
        }
      >
        {editItem && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Item name *
              </span>
              <input
                value={editItem.name}
                onChange={(e) =>
                  setEditItem({ ...editItem, name: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Category
              </span>
              <input
                value={editItem.cat}
                onChange={(e) =>
                  setEditItem({ ...editItem, cat: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Quantity in stock
              </span>
              <input
                type="number"
                step="0.01"
                value={editItem.qty}
                onChange={(e) =>
                  setEditItem({ ...editItem, qty: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm font-mono"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Unit
              </span>
              <select
                value={editItem.unit}
                onChange={(e) =>
                  setEditItem({ ...editItem, unit: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              >
                {['Kg', 'Gram', 'Litre', 'Piece', 'Packet'].map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Reorder level
              </span>
              <input
                type="number"
                step="0.01"
                value={editItem.reorder}
                onChange={(e) =>
                  setEditItem({ ...editItem, reorder: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm font-mono"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Cost per unit (₹)
              </span>
              <input
                type="number"
                step="0.01"
                value={editItem.cost}
                onChange={(e) =>
                  setEditItem({ ...editItem, cost: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm font-mono"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="block text-xs font-semibold text-muted mb-1">
                Supplier
              </span>
              <input
                value={editItem.supplier}
                onChange={(e) =>
                  setEditItem({ ...editItem, supplier: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              />
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
