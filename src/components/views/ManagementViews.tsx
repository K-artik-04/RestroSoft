'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  ChefHat,
  ClipboardList,
  Download,
  Edit3,
  Package,
  Plus,
  QrCode,
  Receipt,
  Trash2,
  Upload,
  UserCheck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { BrandMark, Modal } from '@/components/ui/Common';
import { useRestro } from '@/context/RestroContext';
import { initials, minsAgo, todayKey } from '@/lib/billing';
import { PERMS, ROLES } from '@/lib/constants';
import type {
  AppSettings,
  GstMode,
  NavKey,
  OrderType,
  RestaurantProfile,
  Role,
  ThemeMode,
} from '@/types/restro';

export function CommandCenterView() {
  const { data, can, setView, addTask, toggleTask, deleteTask } = useRestro();
  const [taskInput, setTaskInput] = useState('');

  const lowStock = data.inventory.filter((i) => i.qty <= i.reorder);
  const lateKots = data.kots.filter(
    (k) => k.status !== 'Served' && k.status !== 'Ready' && minsAgo(k.at) >= 20
  ).length;
  const oldOrders = data.orders.filter(
    (o) => o.status === 'Open' && minsAgo(o.at) >= 90
  ).length;
  const unmarked = data.employees.filter(
    (e) => !(data.att[todayKey()] || {})[e.id]
  ).length;

  const alerts: Array<{
    tone: string;
    icon: React.ReactNode;
    text: string;
    target: NavKey;
  }> = [];

  if (lateKots) {
    alerts.push({
      tone: 'bg-warn-soft text-warn',
      icon: <ChefHat className="w-4 h-4" />,
      text: `${lateKots} kitchen ticket${lateKots > 1 ? 's' : ''} waiting over 20 minutes`,
      target: 'kot',
    });
  }
  if (lowStock.length) {
    alerts.push({
      tone: 'bg-bad-soft text-bad',
      icon: <AlertTriangle className="w-4 h-4" />,
      text: `${lowStock.length} item${lowStock.length > 1 ? 's' : ''} below reorder level: ${lowStock
        .slice(0, 3)
        .map((i) => i.name)
        .join(', ')}`,
      target: 'inventory',
    });
  }
  if (oldOrders) {
    alerts.push({
      tone: 'bg-warn-soft text-warn',
      icon: <ClipboardList className="w-4 h-4" />,
      text: `${oldOrders} order${oldOrders > 1 ? 's' : ''} open for over 90 minutes`,
      target: 'orders',
    });
  }
  if (unmarked) {
    alerts.push({
      tone: 'bg-info-soft text-info',
      icon: <UserCheck className="w-4 h-4" />,
      text: `${unmarked} staff without attendance today`,
      target: 'employees',
    });
  }

  const openTasks = data.tasks.filter((t) => !t.done);
  const doneTasks = data.tasks.filter((t) => t.done);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold">Command center</h2>
        <p className="text-xs text-muted">
          What needs attention right now, plus a shared task list for the team.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-surface border border-line rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm">Needs attention</h3>
            <span className="text-xs font-bold text-muted">
              {alerts.length}
            </span>
          </div>
          {alerts.length ? (
            <div className="divide-y divide-line">
              {alerts.map((a, idx) => (
                <div
                  key={idx}
                  className="py-2.5 flex items-center gap-3 text-xs"
                >
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${a.tone}`}
                  >
                    {a.icon}
                  </span>
                  <span className="flex-1 font-semibold">{a.text}</span>
                  <button
                    type="button"
                    onClick={() => setView(a.target)}
                    className="px-3 py-1 rounded-lg border border-line bg-surface-2 font-semibold hover:border-accent cursor-pointer"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-muted">
              <b>All clear</b>
              <div className="mt-1">
                No kitchen delays, low stock or stale orders.
              </div>
            </div>
          )}
        </div>

        <div className="bg-surface border border-line rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">Team tasks</h3>
            <span className="text-xs text-muted">{openTasks.length} open</span>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addTask(taskInput);
              setTaskInput('');
            }}
            className="flex gap-2"
          >
            <input
              value={taskInput}
              onChange={(e) => setTaskInput(e.target.value)}
              placeholder="Add a task for the team"
              className="flex-1 px-3 py-2 rounded-xl border border-line bg-surface text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20 hover:brightness-110 transition cursor-pointer"
            >
              Add
            </button>
          </form>

          <div className="divide-y divide-line">
            {[...openTasks, ...doneTasks].map((t) => (
              <div key={t.id} className="py-2.5 flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={t.done}
                  onChange={() => toggleTask(t.id)}
                  className="w-4 h-4 accent-accent cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <div
                    className={`text-xs font-medium ${
                      t.done ? 'line-through text-muted' : ''
                    }`}
                  >
                    {t.text}
                  </div>
                  <div className="text-[11px] text-muted">{t.by}</div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteTask(t.id)}
                  aria-label="Delete"
                  className="w-7 h-7 rounded-lg border border-line bg-surface-2 text-bad flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {data.tasks.length === 0 && (
              <div className="py-8 text-center text-xs text-muted">
                No tasks.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-2xl p-4 shadow-sm">
        <h3 className="font-bold text-sm mb-3">Shortcuts</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {(
            [
              [
                'pos',
                <Receipt key="p" className="w-4 h-4 text-emerald-400" />,
                'Quick billing',
              ],
              [
                'kot',
                <ChefHat key="k" className="w-4 h-4 text-amber-400" />,
                'Kitchen screen',
              ],
              [
                'tables',
                <QrCode key="t" className="w-4 h-4 text-sky-400" />,
                'Floor plan',
              ],
              [
                'menu',
                <UtensilsCrossed key="m" className="w-4 h-4 text-rose-400" />,
                'Edit menu',
              ],
              [
                'reports',
                <BarChart3 key="r" className="w-4 h-4 text-violet-400" />,
                'Reports',
              ],
              [
                'inventory',
                <Package key="i" className="w-4 h-4 text-teal-400" />,
                'Stock',
              ],
            ] as Array<[NavKey, React.ReactNode, string]>
          )
            .filter(([k]) => can(k))
            .map(([k, icon, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setView(k)}
                className="flex items-center gap-2.5 p-3.5 rounded-2xl border border-line bg-surface-2 hover:border-emerald-500/50 hover:-translate-y-0.5 hover:shadow-lg text-xs font-bold transition-all cursor-pointer"
              >
                {icon}
                {label}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}

export function ProfileView() {
  const { data, saveProfile, toast } = useRestro();
  const [form, setForm] = useState<RestaurantProfile>(() => ({
    ...data.profile,
  }));

  const handleSave = () => {
    if (!form.rname.trim() || !form.oname.trim()) {
      toast('Restaurant name and owner name are required');
      return;
    }
    if (form.omobile && !/^\d{10}$/.test(form.omobile.trim())) {
      toast('Enter a 10-digit mobile number');
      return;
    }
    const gst = form.rgst.trim().toUpperCase();
    if (gst && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(gst)) {
      toast('GSTIN looks wrong. Format example: 09ABCDE1234F1Z5');
      return;
    }
    saveProfile({ ...form, rgst: gst });
  };

  const field = (
    key: keyof RestaurantProfile,
    label: string,
    opts?: { type?: string; full?: boolean; placeholder?: string }
  ) => (
    <label className={`block ${opts?.full ? 'sm:col-span-2' : ''}`}>
      <span className="block text-xs font-semibold text-muted mb-1">
        {label}
      </span>
      <input
        type={opts?.type || 'text'}
        value={form[key]}
        placeholder={opts?.placeholder}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-xs"
      />
    </label>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Restaurant profile</h2>
          <p className="text-xs text-muted">
            These details print on every bill and appear on the guest menu.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/20 hover:brightness-110 active:scale-95 transition cursor-pointer"
        >
          <Check className="w-4 h-4" />
          Save profile
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-surface border border-line rounded-2xl p-4 space-y-3">
          <h3 className="font-bold text-sm">Restaurant</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {field('rname', 'Restaurant name *', { full: true })}
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Type
              </span>
              <select
                value={form.rtype}
                onChange={(e) => setForm({ ...form, rtype: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-xs"
              >
                {[
                  'Restaurant',
                  'Cafe',
                  'Cloud Kitchen',
                  'Hotel',
                  'Food Court',
                ].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <div className="flex items-center gap-3">
              <BrandMark logo={form.logo} size="lg" />
              <span className="text-xs text-muted">Brand mark</span>
            </div>
            {field('rtag', 'Tagline on bill', { full: true })}
            {field('rweb', 'Website', { full: true })}
            {field('raddress', 'Address', { full: true })}
            {field('rcity', 'City')}
            {field('rstate', 'State')}
            {field('rpin', 'PIN code')}
            {field('rgst', 'GSTIN', { placeholder: '15 characters' })}
            {field('rfssai', 'FSSAI licence no')}
            {field('ropen', 'Opens', { type: 'time' })}
            {field('rclose', 'Closes', { type: 'time' })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-surface border border-line rounded-2xl p-4 space-y-3">
            <h3 className="font-bold text-sm">Owner</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {field('oname', 'Owner name *', { full: true })}
              {field('omobile', 'Mobile', { type: 'tel' })}
              {field('owhatsapp', 'WhatsApp', { type: 'tel' })}
              {field('oemail', 'Email', { type: 'email', full: true })}
              {field('odesig', 'Designation')}
            </div>
          </div>

          <div className="bg-surface border border-line rounded-2xl p-4 space-y-3">
            <h3 className="font-bold text-sm">Payment details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {field('bupi', 'UPI ID', { full: true, placeholder: 'name@bank' })}
              {field('bholder', 'Account holder')}
              {field('bbank', 'Bank name')}
              {field('baccount', 'Account number')}
              {field('bifsc', 'IFSC')}
            </div>
            <p className="text-[11px] text-muted">
              The UPI ID makes a scannable payment QR on the settle screen.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsView() {
  const {
    data,
    user,
    saveSettings,
    setTheme,
    setShowPins,
    clearSampleData,
    resetDemoData,
    restoreBackup,
    toast,
  } = useRestro();

  const [form, setForm] = useState<AppSettings>(() => ({ ...data.settings }));
  const serviceTypes: OrderType[] = ['Dine-in', 'Takeaway', 'Delivery'];

  const downloadBackup = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: 'application/json' })
    );
    a.download = `restrosoft-backup-${todayKey()}.json`;
    a.click();
    toast('Backup downloaded');
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold">Settings</h2>
        <p className="text-xs text-muted">
          Tax, billing, appearance and demo data.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-surface border border-line rounded-2xl p-4 space-y-3">
          <h3 className="font-bold text-sm">Billing &amp; GST</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                GST mode
              </span>
              <select
                value={form.gstMode}
                onChange={(e) =>
                  setForm({ ...form, gstMode: e.target.value as GstMode })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-xs"
              >
                <option value="Exclusive">Exclusive</option>
                <option value="Inclusive">Inclusive</option>
                <option value="Not Registered">Not Registered</option>
              </select>
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Service charge %
              </span>
              <input
                type="number"
                step="0.5"
                min={0}
                value={form.serviceCharge}
                onChange={(e) =>
                  setForm({
                    ...form,
                    serviceCharge: Number(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Invoice prefix
              </span>
              <input
                value={form.invoicePrefix}
                onChange={(e) =>
                  setForm({ ...form, invoicePrefix: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Default GST for new dishes
              </span>
              <select
                value={String(form.defaultTax)}
                onChange={(e) =>
                  setForm({ ...form, defaultTax: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-xs"
              >
                <option value="0">0%</option>
                <option value="5">5%</option>
                <option value="12">12%</option>
                <option value="18">18%</option>
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="block text-xs font-semibold text-muted mb-1">
                Bill footer message
              </span>
              <input
                value={form.footer}
                onChange={(e) => setForm({ ...form, footer: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-xs"
              />
            </label>
            <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={form.roundOff}
                onChange={(e) =>
                  setForm({ ...form, roundOff: e.target.checked })
                }
                className="accent-accent w-4 h-4"
              />
              Round bill total to the nearest rupee
            </label>
          </div>
          {user?.role === 'Admin' && (
            <div className="border-t border-line pt-3 space-y-3">
              <div>
                <h3 className="font-bold text-sm">Kitchen ready-time targets</h3>
                <p className="text-[11px] text-muted">
                  New KOTs get a promised ready time based on service type.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {serviceTypes.map((type) => (
                  <label key={type} className="block">
                    <span className="block text-xs font-semibold text-muted mb-1">
                      {type} · min
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={240}
                      step={1}
                      value={form.kotEtaMinutes[type]}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          kotEtaMinutes: {
                            ...form.kotEtaMinutes,
                            [type]: Math.max(
                              1,
                              Math.min(240, Number(e.target.value) || 1)
                            ),
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-xs font-mono"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() =>
              saveSettings({
                ...form,
                showPins: data.settings.showPins,
                invoicePrefix:
                  (form.invoicePrefix.trim() || 'RST').toUpperCase(),
              })
            }
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20 hover:brightness-110 transition cursor-pointer"
          >
            Save settings
          </button>
        </div>

        <div className="space-y-4">
          <div className="bg-surface border border-line rounded-2xl p-4 space-y-3">
            <h3 className="font-bold text-sm">Appearance &amp; login</h3>
            <div className="inline-flex p-1.5 rounded-2xl bg-surface-2 border border-line gap-1.5">
              {(['system', 'light', 'dark'] as ThemeMode[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                    data.settings.theme === t
                      ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-sm'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            {user?.role === 'Admin' && (
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.settings.showPins}
                  onChange={(e) => setShowPins(e.target.checked)}
                  className="accent-accent w-4 h-4"
                />
                Show PINs on the login screen (demo only)
              </label>
            )}
          </div>

          <div className="bg-surface border border-line rounded-2xl p-4 space-y-3">
            <h3 className="font-bold text-sm">Data on this device</h3>
            <p className="text-xs text-muted">
              {data.sample
                ? 'Sample data is loaded.'
                : 'Your own data is loaded.'}{' '}
              Everything saves in this browser and works without internet.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadBackup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-xs font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Backup
              </button>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-xs font-bold cursor-pointer">
                <Upload className="w-4 h-4" />
                Restore
                <input
                  type="file"
                  accept=".json,application/json"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const rd = new FileReader();
                    rd.onload = () => restoreBackup(String(rd.result || ''));
                    rd.readAsText(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          <div className="bg-surface border border-line rounded-2xl p-4 space-y-3">
            <h3 className="font-bold text-sm">Start fresh or reset</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      'Remove all sample bills, past orders and customers? Menu, tables, staff and settings stay.'
                    )
                  ) {
                    clearSampleData();
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-warn-soft text-warn text-xs font-bold cursor-pointer"
              >
                Clear sample bills
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      'Reset everything back to the original demo data?'
                    )
                  ) {
                    resetDemoData();
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-bad-soft text-bad text-xs font-bold cursor-pointer"
              >
                Reset demo data
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PermissionsView() {
  const {
    data,
    toast,
    saveUser,
    deleteUser,
    toggleUserActive,
    toggleRolePerm,
  } = useRestro();
  const [form, setForm] = useState<{
    id?: string;
    name: string;
    role: Role;
    pin: string;
  } | null>(null);

  const editableRoles = ROLES.filter((r) => r !== 'Admin');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Users &amp; permissions</h2>
          <p className="text-xs text-muted">
            Decide who signs in with which PIN, and what each role can open.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setForm({ name: '', role: 'Waiter', pin: '' })}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/20 hover:brightness-110 active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add user
        </button>
      </div>

      <div className="bg-surface border border-line rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-xs">
          <thead className="bg-surface-2 border-b border-line text-muted text-left">
            <tr>
              <th className="py-3 px-4 font-bold">User</th>
              <th className="py-3 px-4 font-bold">Role</th>
              <th className="py-3 px-4 font-bold">PIN</th>
              <th className="py-3 px-4 font-bold">Active</th>
              <th className="py-3 px-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white font-bold text-[11px] flex items-center justify-center">
                      {initials(u.name)}
                    </span>
                    <b>{u.name}</b>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded-full bg-accent-soft text-accent-ink font-bold">
                    {u.role}
                  </span>
                </td>
                <td className="py-3 px-4 font-mono">••••</td>
                <td className="py-3 px-4">
                  <input
                    type="checkbox"
                    checked={u.active !== false}
                    onChange={(e) => toggleUserActive(u.id, e.target.checked)}
                    className="accent-accent w-4 h-4 cursor-pointer"
                  />
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          id: u.id,
                          name: u.name,
                          role: u.role,
                          pin: u.pin,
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
                        if (window.confirm(`Delete user "${u.name}"?`)) {
                          const err = deleteUser(u.id);
                          if (err) toast(err);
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

      <div className="bg-surface border border-line rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-sm">Role access</h3>
          <span className="text-xs text-muted">
            Admin always has full access
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[540px]">
            <thead className="border-b border-line text-muted text-left">
              <tr>
                <th className="py-2.5 font-bold">Screen or action</th>
                {editableRoles.map((r) => (
                  <th key={r} className="py-2.5 font-bold text-center">
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PERMS.map(([k, label]) => (
                <tr key={k}>
                  <td className="py-2.5 font-semibold">{label}</td>
                  {editableRoles.map((r) => (
                    <td key={r} className="py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={(data.roles[r] || []).includes(k)}
                        onChange={(e) =>
                          toggleRolePerm(r, k, e.target.checked)
                        }
                        className="accent-accent w-4 h-4 cursor-pointer"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? 'Edit user' : 'Add user'}
        width="sm"
        footer={
          <button
            type="button"
            onClick={() => {
              if (!form) return;
              if (!form.name.trim()) {
                toast('Name is required');
                return;
              }
              const err = saveUser(
                {
                  name: form.name.trim(),
                  role: form.role,
                  pin: form.pin.trim(),
                },
                form.id
              );
              if (err) toast(err);
              else setForm(null);
            }}
            className="px-4 py-2 rounded-xl bg-accent text-on-accent text-xs font-bold cursor-pointer"
          >
            Save
          </button>
        }
      >
        {form && (
          <div className="space-y-3">
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                Name *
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
              <select
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value as Role })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-muted mb-1">
                4-digit PIN *
              </span>
              <input
                type="tel"
                maxLength={4}
                value={form.pin}
                onChange={(e) =>
                  setForm({ ...form, pin: e.target.value.replace(/\D/g, '') })
                }
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm font-mono"
              />
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
