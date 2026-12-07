'use client';

import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Common';
import { useRestro } from '@/context/RestroContext';
import { fmtDate, initials, money } from '@/lib/billing';

export function CustomersView() {
  const { data, toast, saveCustomer, deleteCustomer } = useRestro();
  const [query, setQuery] = useState('');
  const [form, setForm] = useState<{
    id?: string;
    name: string;
    phone: string;
    email: string;
    address: string;
    note: string;
  } | null>(null);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.customers
      .filter(
        (c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q)
      )
      .sort((a, b) => b.spend - a.spend);
  }, [data.customers, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Customers</h2>
          <p className="text-xs text-muted">
            Visits, spend and loyalty points build up from every bill with a
            mobile number.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setForm({ name: '', phone: '', email: '', address: '', note: '' })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/20 hover:brightness-110 active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add customer
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name or mobile"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-surface text-xs"
          />
        </div>
        <span className="text-xs text-muted">1 point for every ₹100 spent</span>
      </div>

      <div className="bg-surface border border-line rounded-3xl overflow-x-auto shadow-lg">
        <table className="w-full text-xs min-w-[680px]">
          <thead className="bg-surface-2 border-b border-line text-muted text-left">
            <tr>
              <th className="py-3 px-4 font-bold">Customer</th>
              <th className="py-3 px-4 font-bold">Mobile</th>
              <th className="py-3 px-4 font-bold text-right">Visits</th>
              <th className="py-3 px-4 font-bold text-right">Total spend</th>
              <th className="py-3 px-4 font-bold text-right">Points</th>
              <th className="py-3 px-4 font-bold">Last visit</th>
              <th className="py-3 px-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((c) => (
              <tr key={c.id} className="hover:bg-surface-2/50">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                      {initials(c.name)}
                    </span>
                    <b>{c.name}</b>
                  </div>
                </td>
                <td className="py-3 px-4 font-mono">{c.phone}</td>
                <td className="py-3 px-4 text-right font-mono">{c.visits}</td>
                <td className="py-3 px-4 text-right font-mono font-bold">
                  {money(c.spend)}
                </td>
                <td className="py-3 px-4 text-right">
                  <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-400 border border-amber-500/30 font-bold">
                    {c.points} pts
                  </span>
                </td>
                <td className="py-3 px-4 text-muted">
                  {c.last ? fmtDate(c.last) : '—'}
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          id: c.id,
                          name: c.name,
                          phone: c.phone,
                          email: c.email,
                          address: c.address,
                          note: c.note,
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
                        if (window.confirm(`Delete customer "${c.name}"?`)) {
                          deleteCustomer(c.id);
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
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-muted">
                  No customers found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? 'Edit customer' : 'Add customer'}
        footer={
          <button
            type="button"
            onClick={() => {
              if (!form) return;
              if (!form.name.trim()) {
                toast('Customer name is required');
                return;
              }
              if (!/^\d{10}$/.test(form.phone.trim())) {
                toast('Enter a 10-digit mobile number');
                return;
              }
              saveCustomer(
                {
                  name: form.name.trim(),
                  phone: form.phone.trim(),
                  email: form.email.trim(),
                  address: form.address.trim(),
                  note: form.note.trim(),
                },
                form.id
              );
              setForm(null);
            }}
            className="px-4 py-2 rounded-xl bg-accent text-on-accent text-xs font-bold cursor-pointer"
          >
            Save
          </button>
        }
      >
        {form && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Customer name *
              </span>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Mobile number *
              </span>
              <input
                type="tel"
                maxLength={10}
                value={form.phone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    phone: e.target.value.replace(/\D/g, ''),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm font-mono"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Email
              </span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Address
              </span>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="block text-xs font-semibold text-muted mb-1">
                Note
              </span>
              <input
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              />
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
