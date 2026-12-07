'use client';

import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Edit3, Eye, Plus, Printer, QrCode, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Common';
import { GuestMenuView } from '@/components/views/GuestMenuView';
import { useRestro } from '@/context/RestroContext';
import {
  ago,
  calcBill,
  getTableOrder,
  getTableState,
  money,
} from '@/lib/billing';
import type { RestaurantTable } from '@/types/restro';

export function TablesView() {
  const {
    data,
    user,
    can,
    toast,
    openOrderInPos,
    startOrderOnTable,
    toggleTableReserve,
    saveTable,
    deleteTable,
  } = useRestro();

  const [tab, setTab] = useState<'floor' | 'qr'>('floor');
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [editModal, setEditModal] = useState<{
    id?: string;
    name: string;
    capacity: number;
    section: string;
  } | null>(null);
  const [previewTableId, setPreviewTableId] = useState<string | null>(null);

  const sections = useMemo(() => {
    const list: string[] = [];
    data.tables.forEach((t) => {
      if (!list.includes(t.section)) list.push(t.section);
    });
    return list;
  }, [data.tables]);

  const countState = (s: 'Available' | 'Occupied' | 'Reserved') =>
    data.tables.filter((t) => getTableState(t, data.orders) === s).length;

  const selectedTable = selectedTableId
    ? data.tables.find((t) => t.id === selectedTableId) ?? null
    : null;
  const selectedOrder = selectedTable
    ? getTableOrder(selectedTable, data.orders)
    : undefined;
  const selectedState = selectedTable
    ? getTableState(selectedTable, data.orders)
    : 'Available';

  const getTableUrl = (t: RestaurantTable) => {
    if (typeof window === 'undefined') return `/table/${t.id}`;
    return `${window.location.origin}/table/${t.id}`;
  };

  if (previewTableId) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-bg animate-fade-up">
        <GuestMenuView
          tableId={previewTableId}
          preview
          onExitPreview={() => setPreviewTableId(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Tables &amp; QR</h2>
          <p className="text-xs text-muted">
            Tap a table to take an order, settle it or show its QR code.
          </p>
        </div>
        {(can('settings') ||
          user?.role === 'Admin' ||
          user?.role === 'Manager') && (
          <button
            type="button"
            onClick={() =>
              setEditModal({ name: '', capacity: 4, section: 'Indoor' })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-bold text-xs shadow-lg shadow-indigo-500/20 hover:brightness-110 active:scale-95 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add table
          </button>
        )}
      </div>

      <div className="inline-flex p-1.5 rounded-2xl bg-surface border border-line gap-1.5">
        {(
          [
            ['floor', 'Floor plan'],
            ['qr', 'QR codes'],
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

      {tab === 'floor' ? (
        <div className="space-y-5 animate-fade-up">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
              <i className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />{' '}
              Available {countState('Available')}
            </span>
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-400">
              <i className="w-2 h-2 rounded-full bg-amber-400 animate-pulse inline-block" />{' '}
              Occupied {countState('Occupied')}
            </span>
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-sky-500/10 border border-sky-500/25 text-sky-400">
              <i className="w-2 h-2 rounded-full bg-sky-400 inline-block" />{' '}
              Reserved {countState('Reserved')}
            </span>
          </div>

          {sections.map((sec) => (
            <div key={sec} className="space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted flex items-center gap-2">
                <span className="w-1.5 h-4 rounded-full bg-gradient-to-b from-emerald-400 to-teal-500" />
                {sec}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
                {data.tables
                  .filter((t) => t.section === sec)
                  .map((t) => {
                    const st = getTableState(t, data.orders);
                    const ord = getTableOrder(t, data.orders);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTableId(t.id)}
                        className={`group relative p-4 rounded-2xl border text-left flex flex-col gap-1.5 transition-all duration-150 hover:-translate-y-1 hover:shadow-xl cursor-pointer ${
                          st === 'Occupied'
                            ? 'bg-gradient-to-br from-amber-500/15 via-orange-500/5 to-surface border-amber-500/45 shadow-md shadow-amber-500/10'
                            : st === 'Reserved'
                              ? 'bg-gradient-to-br from-sky-500/15 via-indigo-500/5 to-surface border-sky-500/45 shadow-md shadow-sky-500/10'
                              : 'bg-surface border-line hover:border-emerald-500/60'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-extrabold text-base">
                            {t.name}
                          </span>
                          {st === 'Occupied' && (
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                          )}
                        </div>
                        <div className="text-[11px] text-muted">
                          {t.capacity} seats
                        </div>
                        <span
                          className={`self-start px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            st === 'Occupied'
                              ? 'bg-amber-500/20 text-amber-400'
                              : st === 'Reserved'
                                ? 'bg-sky-500/20 text-sky-400'
                                : 'bg-emerald-500/15 text-emerald-400'
                          }`}
                        >
                          {st}
                        </span>
                        {ord && (
                          <div className="pt-1 font-mono font-extrabold text-xs text-amber-300">
                            {money(calcBill(ord.items, ord, data.settings).total)}{' '}
                            <span className="text-[10px] text-muted font-sans font-medium">
                              · {ago(ord.at)}
                            </span>
                          </div>
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-line rounded-2xl p-4">
            <p className="text-xs text-muted flex-1 min-w-[240px]">
              Print these and stick one on each table. Guests scan, see your
              live menu and order straight to the kitchen.
            </p>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20 hover:brightness-110 transition cursor-pointer no-print"
            >
              <Printer className="w-4 h-4" />
              Print all QR codes
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {data.tables.map((t) => {
              const url = getTableUrl(t);
              return (
                <div
                  key={t.id}
                  className="bg-surface border border-line rounded-3xl overflow-hidden flex flex-col items-center text-center shadow-md hover:-translate-y-0.5 hover:shadow-xl transition-all break-inside-avoid"
                >
                  <div className="w-full py-2.5 px-4 bg-gradient-to-r from-indigo-500/20 via-emerald-500/15 to-teal-500/20 border-b border-line">
                    <b className="text-base">Table {t.name}</b>
                    <div className="text-[11px] text-muted">
                      {data.profile.rname}
                    </div>
                  </div>
                  <div className="p-4 flex flex-col items-center gap-2.5 w-full">
                    <div className="p-3 bg-white rounded-2xl border border-[#e1e7ef] shadow-sm">
                      <QRCodeSVG value={url} size={150} />
                    </div>
                    <span className="text-xs font-bold">
                      Scan to see the menu and order
                    </span>
                    <span className="text-[10px] font-mono text-muted break-all">
                      {url}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewTableId(t.id)}
                      className="no-print w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-surface-2 border border-line text-xs font-bold hover:border-emerald-400 hover:text-emerald-400 transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview guest menu
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Table Action Modal */}
      <Modal
        open={Boolean(selectedTable)}
        onClose={() => setSelectedTableId(null)}
        title={selectedTable ? `Table ${selectedTable.name}` : ''}
        width="sm"
        footer={
          selectedTable && (
            <>
              <button
                type="button"
                onClick={() => {
                  const id = selectedTable.id;
                  setSelectedTableId(null);
                  setPreviewTableId(id);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-line bg-surface text-xs font-semibold hover:border-sky-400 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-sky-400" />
                Guest menu
              </button>
              <button
                type="button"
                onClick={() => {
                  const t = selectedTable;
                  setSelectedTableId(null);
                  setEditModal({
                    id: t.id,
                    name: t.name,
                    capacity: t.capacity,
                    section: t.section,
                  });
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-line bg-surface text-xs font-semibold cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </button>
              {selectedOrder ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTableId(null);
                    openOrderInPos(selectedOrder.id);
                  }}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-bold cursor-pointer"
                >
                  Open order
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      toggleTableReserve(selectedTable.id);
                      setSelectedTableId(null);
                    }}
                    className="px-3 py-2 rounded-xl border border-line bg-surface text-xs font-semibold cursor-pointer"
                  >
                    {selectedState === 'Reserved'
                      ? 'Clear reservation'
                      : 'Reserve'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = selectedTable.id;
                      setSelectedTableId(null);
                      startOrderOnTable(id);
                    }}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Take order
                  </button>
                </>
              )}
            </>
          )
        }
      >
        {selectedTable &&
          (selectedOrder ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold">
                  Occupied · {ago(selectedOrder.at)}
                </span>
                <b className="font-mono text-sm">
                  {money(
                    calcBill(selectedOrder.items, selectedOrder, data.settings)
                      .total
                  )}
                </b>
              </div>
              <div className="divide-y divide-line text-xs">
                {selectedOrder.items.map((it, idx) => (
                  <div
                    key={idx}
                    className="py-1.5 flex items-center justify-between"
                  >
                    <span>
                      {it.qty} × {it.name}
                    </span>
                    <span className="font-mono">
                      {money(it.price * it.qty)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted">
              {selectedTable.capacity} seats · {selectedTable.section}.{' '}
              {selectedState === 'Reserved'
                ? 'Marked as reserved.'
                : 'Free right now.'}
            </p>
          ))}
      </Modal>

      {/* Add/Edit Table Modal */}
      <Modal
        open={Boolean(editModal)}
        onClose={() => setEditModal(null)}
        title={editModal?.id ? 'Edit table' : 'Add table'}
        width="sm"
        footer={
          editModal && (
            <>
              {editModal.id && (
                <button
                  type="button"
                  onClick={() => {
                    const err = deleteTable(editModal.id!);
                    if (err) toast(err);
                    else setEditModal(null);
                  }}
                  className="mr-auto inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-bad-soft text-bad text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="px-3.5 py-2 rounded-xl border border-line bg-surface text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editModal.name.trim()) {
                    toast('Table name is required');
                    return;
                  }
                  const err = saveTable(
                    {
                      name: editModal.name.trim(),
                      capacity: Number(editModal.capacity) || 4,
                      section: editModal.section.trim() || 'Indoor',
                    },
                    editModal.id
                  );
                  if (err) toast(err);
                  else setEditModal(null);
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-bold cursor-pointer"
              >
                Save
              </button>
            </>
          )
        }
      >
        {editModal && (
          <div className="space-y-3">
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Table name *
              </span>
              <input
                value={editModal.name}
                onChange={(e) =>
                  setEditModal({ ...editModal, name: e.target.value })
                }
                placeholder="T13"
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-semibold text-muted mb-1">
                  Seats
                </span>
                <input
                  type="number"
                  min={1}
                  value={editModal.capacity}
                  onChange={(e) =>
                    setEditModal({
                      ...editModal,
                      capacity: Number(e.target.value) || 1,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-semibold text-muted mb-1">
                  Section
                </span>
                <input
                  value={editModal.section}
                  onChange={(e) =>
                    setEditModal({ ...editModal, section: e.target.value })
                  }
                  placeholder="Indoor"
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
                />
              </label>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
