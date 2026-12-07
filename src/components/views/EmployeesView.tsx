'use client';

import React, { useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Common';
import { useRestro } from '@/context/RestroContext';
import { fmtDate, money, todayKey } from '@/lib/billing';
import type { AttendanceCode, Employee } from '@/types/restro';

const LABELS: Record<AttendanceCode, string> = {
  P: 'Present',
  A: 'Absent',
  L: 'Leave',
  H: 'Half day',
};

export function EmployeesView() {
  const {
    data,
    toast,
    saveEmployee,
    deleteEmployee,
    markAttendance,
    markAllPresent,
  } = useRestro();

  const [tab, setTab] = useState<'att' | 'list'>('att');
  const [day, setDay] = useState(() => todayKey());
  const [form, setForm] = useState<{
    id?: string;
    name: string;
    role: string;
    phone: string;
    shift: Employee['shift'];
    salary: string;
  } | null>(null);

  const dayRecord = data.att[day] || {};
  const month = day.slice(0, 7);

  const monthSummary = (empId: string) => {
    let p = 0;
    let a = 0;
    let l = 0;
    Object.keys(data.att)
      .filter((k) => k.startsWith(month))
      .forEach((k) => {
        const v = data.att[k][empId];
        if (v === 'P') p += 1;
        else if (v === 'H') p += 0.5;
        else if (v === 'A') a += 1;
        else if (v === 'L') l += 1;
      });
    return { p, a, l };
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Staff &amp; attendance</h2>
          <p className="text-xs text-muted">
            Mark attendance for the day and keep your team list up to date.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setForm({
              name: '',
              role: 'Waiter',
              phone: '',
              shift: 'Morning',
              salary: '',
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/20 hover:brightness-110 active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add staff
        </button>
      </div>

      <div className="inline-flex p-1.5 rounded-2xl bg-surface border border-line gap-1.5">
        {(
          [
            ['att', 'Attendance'],
            ['list', 'Team'],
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

      {tab === 'att' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold">
              Date
              <input
                type="date"
                value={day}
                max={todayKey()}
                onChange={(e) => setDay(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-line bg-surface text-xs"
              />
            </label>
            <div className="flex-1" />
            <span className="px-2.5 py-1 rounded-full bg-good-soft text-good text-xs font-bold">
              {data.employees.filter((e) => dayRecord[e.id] === 'P').length}{' '}
              present
            </span>
            <span className="px-2.5 py-1 rounded-full bg-bad-soft text-bad text-xs font-bold">
              {data.employees.filter((e) => dayRecord[e.id] === 'A').length}{' '}
              absent
            </span>
            <button
              type="button"
              onClick={() => markAllPresent(day)}
              className="px-3 py-1.5 rounded-xl border border-line bg-surface text-xs font-bold hover:border-accent cursor-pointer"
            >
              Mark all present
            </button>
          </div>

          <div className="bg-surface border border-line rounded-2xl overflow-x-auto shadow-sm">
            <table className="w-full text-xs min-w-[700px]">
              <thead className="bg-surface-2 border-b border-line text-muted text-left">
                <tr>
                  <th className="py-3 px-4 font-bold">Name</th>
                  <th className="py-3 px-4 font-bold">Role</th>
                  <th className="py-3 px-4 font-bold">Shift</th>
                  <th className="py-3 px-4 font-bold">
                    Status for {fmtDate(new Date(`${day}T12:00:00`).getTime())}
                  </th>
                  <th className="py-3 px-4 font-bold text-right">
                    This month (P / A / L)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.employees.map((e) => {
                  const m = monthSummary(e.id);
                  const current = dayRecord[e.id];
                  return (
                    <tr key={e.id}>
                      <td className="py-3 px-4 font-bold">{e.name}</td>
                      <td className="py-3 px-4">{e.role}</td>
                      <td className="py-3 px-4 text-muted">{e.shift}</td>
                      <td className="py-3 px-4">
                        <div className="inline-flex p-1 rounded-xl bg-surface-2 border border-line gap-1">
                          {(['P', 'A', 'L', 'H'] as AttendanceCode[]).map(
                            (code) => {
                              const active = current === code;
                              const activeCls =
                                code === 'P'
                                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm'
                                  : code === 'A'
                                    ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm'
                                    : code === 'L'
                                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                                      : 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-sm';
                              return (
                                <button
                                  key={code}
                                  type="button"
                                  onClick={() => markAttendance(e.id, day, code)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                    active
                                      ? activeCls
                                      : 'text-muted hover:text-ink'
                                  }`}
                                >
                                  {LABELS[code]}
                                </button>
                              );
                            }
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        {m.p} / {m.a} / {m.l}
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
          <table className="w-full text-xs min-w-[640px]">
            <thead className="bg-surface-2 border-b border-line text-muted text-left">
              <tr>
                <th className="py-3 px-4 font-bold">Name</th>
                <th className="py-3 px-4 font-bold">Role</th>
                <th className="py-3 px-4 font-bold">Mobile</th>
                <th className="py-3 px-4 font-bold">Shift</th>
                <th className="py-3 px-4 font-bold text-right">
                  Monthly salary
                </th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.employees.map((e) => (
                <tr key={e.id}>
                  <td className="py-3 px-4 font-bold">{e.name}</td>
                  <td className="py-3 px-4">{e.role}</td>
                  <td className="py-3 px-4 font-mono">{e.phone}</td>
                  <td className="py-3 px-4">{e.shift}</td>
                  <td className="py-3 px-4 text-right font-mono">
                    {money(e.salary)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            id: e.id,
                            name: e.name,
                            role: e.role,
                            phone: e.phone,
                            shift: e.shift,
                            salary: String(e.salary),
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
                          if (window.confirm(`Delete "${e.name}"?`)) {
                            deleteEmployee(e.id);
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
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? 'Edit staff member' : 'Add staff member'}
        footer={
          <button
            type="button"
            onClick={() => {
              if (!form) return;
              if (!form.name.trim()) {
                toast('Full name is required');
                return;
              }
              saveEmployee(
                {
                  name: form.name.trim(),
                  role: form.role.trim() || 'Waiter',
                  phone: form.phone.trim(),
                  shift: form.shift,
                  salary: Number(form.salary) || 0,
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
                Full name *
              </span>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Role
              </span>
              <input
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Mobile number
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
                Shift
              </span>
              <select
                value={form.shift}
                onChange={(e) =>
                  setForm({
                    ...form,
                    shift: e.target.value as Employee['shift'],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              >
                <option value="Morning">Morning</option>
                <option value="Evening">Evening</option>
                <option value="Full Day">Full Day</option>
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="block text-xs font-semibold text-muted mb-1">
                Monthly salary (₹)
              </span>
              <input
                type="number"
                min={0}
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm font-mono"
              />
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
