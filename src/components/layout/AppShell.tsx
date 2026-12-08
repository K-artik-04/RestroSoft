'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ClipboardList,
  LogOut,
  Menu,
  Moon,
  MoreHorizontal,
  QrCode,
  Receipt,
  Store,
  Sun,
  UserRound,
} from 'lucide-react';
import { BrandMark, NavIcon } from '@/components/ui/Common';
import { useRestro } from '@/context/RestroContext';
import { ago, initials } from '@/lib/billing';
import { NAV_ITEMS } from '@/lib/constants';
import type { NavKey } from '@/types/restro';

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    data,
    user,
    view,
    setView,
    canGoBack,
    goBack,
    can,
    signOut,
    online,
    backendMode,
    isNative,
    readAllNotifs,
    setTheme,
  } = useRestro();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dropdown, setDropdown] = useState<'notif' | 'user' | null>(null);
  const dropRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setDropdown(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdown(null);
        setDrawerOpen(false);
      }
    };
    const onBack = (e: Event) => {
      if (drawerOpen || dropdown) {
        setDropdown(null);
        setDrawerOpen(false);
        e.preventDefault();
      }
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('restrosoft:back', onBack);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('restrosoft:back', onBack);
    };
  }, [drawerOpen, dropdown]);

  if (!user) return null;

  const groups: Array<'Main menu' | 'Management tools'> = [
    'Main menu',
    'Management tools',
  ];
  const pendKot = data.kots.filter((k) => k.status === 'New').length;
  const openOrders = data.orders.filter((o) => o.status === 'Open').length;
  const counts: Partial<Record<NavKey, number>> = {
    kot: pendKot,
    orders: openOrders,
  };
  const unreadCount = data.notifs.filter((n) => !n.read).length;
  const currentNav = NAV_ITEMS.find((n) => n.k === view);
  const bottomKeys: NavKey[] = (
    ['dashboard', 'pos', 'tables', 'kot'] as NavKey[]
  ).filter((k) => can(k));

  const goTo = (k: NavKey) => {
    setView(k);
    setDrawerOpen(false);
    setDropdown(null);
    window.scrollTo(0, 0);
  };

  return (
    <div className="min-h-screen flex bg-bg bg-mesh text-ink">
      {/* Sidebar Drawer Scrim (Mobile) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs lg:hidden no-print"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Modern Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-side/95 backdrop-blur-xl border-r border-white/10 text-side-ink flex flex-col transition-transform duration-200 lg:translate-x-0 no-print ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10">
          <BrandMark logo={data.profile.logo} />
          <div className="min-w-0">
            <div className="font-extrabold tracking-tight text-sm bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
              RESTROSOFT
            </div>
            <div className="text-[11px] text-side-ink/70 truncate">
              by Aivensys Software
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {groups.map((g) => {
            const items = NAV_ITEMS.filter((n) => n.g === g && can(n.k));
            if (!items.length) return null;
            return (
              <div key={g}>
                <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-side-ink/50">
                  {g}
                </div>
                <div className="space-y-1">
                  {items.map((item) => {
                    const active = view === item.k;
                    const badge = counts[item.k];
                    return (
                      <button
                        key={item.k}
                        type="button"
                        onClick={() => goTo(item.k)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all duration-150 cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25 translate-x-0.5'
                            : 'text-side-ink hover:bg-white/10 hover:text-white hover:translate-x-0.5'
                        }`}
                      >
                        <NavIcon name={item.k} />
                        <span className="flex-1 text-left truncate">
                          {item.t}
                        </span>
                        {badge ? (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                              active
                                ? 'bg-black/25 text-white'
                                : 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs'
                            }`}
                          >
                            {badge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 m-2.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-white truncate">
              {user.name}
            </div>
            <div className="text-[11px] text-side-ink/70">{user.role}</div>
          </div>
          <button
            type="button"
            onClick={signOut}
            title="Sign out"
            className="w-8 h-8 rounded-xl bg-white/10 border border-white/10 text-side-ink hover:text-white hover:bg-rose-500/20 hover:border-rose-400/40 flex items-center justify-center transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-16 lg:pb-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 bg-surface/80 backdrop-blur-xl border-b border-line px-4 lg:px-6 h-16 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            {canGoBack && (
              <button
                type="button"
                onClick={goBack}
                aria-label="Go back"
                title="Go back"
                className="w-9 h-9 shrink-0 rounded-xl border border-line bg-surface-2 flex items-center justify-center hover:border-accent transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="lg:hidden w-9 h-9 rounded-xl border border-line bg-surface-2 flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold truncate leading-tight">
                {currentNav?.t ?? 'RestroSoft'}
              </h1>
              <div className="hidden sm:block text-xs text-muted truncate">
                {data.profile.rname} ·{' '}
                {new Date().toLocaleDateString('en-IN', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5" ref={dropRef}>
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                backendMode === 'supabase'
                  ? 'bg-sky-500/10 text-sky-400 border-sky-500/25'
                  : 'bg-surface-2 text-muted border-line'
              }`}
            >
              {backendMode === 'supabase' ? 'Supabase Live' : 'Local Sync'}
              {isNative ? ' · App' : ''}
            </span>
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                online
                  ? 'bg-good-soft text-good border-good/25'
                  : 'bg-warn-soft text-warn border-warn/25'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  online ? 'bg-good animate-pulse' : 'bg-warn'
                }`}
              />
              {online ? 'Online' : 'Offline · device storage'}
            </span>

            <button
              type="button"
              onClick={() =>
                setTheme(data.settings.theme === 'dark' ? 'light' : 'dark')
              }
              aria-label="Toggle theme"
              title={
                data.settings.theme === 'dark'
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
              className="w-9 h-9 rounded-xl border border-line bg-surface-2 flex items-center justify-center hover:border-accent hover:scale-105 transition cursor-pointer"
            >
              {data.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-500" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setDropdown((d) => (d === 'notif' ? null : 'notif'))
                }
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-xl border border-line bg-surface-2 flex items-center justify-center hover:border-accent hover:scale-105 transition cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 text-white text-[10px] font-bold flex items-center justify-center animate-pop">
                    {unreadCount}
                  </span>
                )}
              </button>

              {dropdown === 'notif' && (
                <div className="absolute right-0 mt-2 w-80 bg-surface/95 backdrop-blur-xl border border-line rounded-2xl shadow-2xl overflow-hidden z-50 animate-scale-in">
                  <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-line bg-surface-2/60">
                    <b className="text-xs">Notifications</b>
                    {data.notifs.length > 0 && (
                      <button
                        type="button"
                        onClick={readAllNotifs}
                        className="text-xs font-semibold text-accent-ink hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-line">
                    {data.notifs.length ? (
                      data.notifs.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          className={`flex items-start gap-2.5 p-3 text-xs ${
                            n.read ? 'opacity-55' : ''
                          }`}
                        >
                          <span className="mt-0.5 text-accent-ink">
                            {n.type === 'qr' ? (
                              <QrCode className="w-4 h-4 text-sky-400" />
                            ) : n.type === 'bill' ? (
                              <Receipt className="w-4 h-4 text-emerald-400" />
                            ) : n.type === 'order' ? (
                              <ClipboardList className="w-4 h-4 text-amber-400" />
                            ) : (
                              <Bell className="w-4 h-4 text-amber-400" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold">{n.text}</div>
                            <div className="text-[11px] text-muted">
                              {ago(n.at)} ago
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-6 text-center text-xs text-muted">
                        No notifications yet.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setDropdown((d) => (d === 'user' ? null : 'user'))
                }
                className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-line bg-surface-2 hover:border-accent transition cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-white font-bold text-xs flex items-center justify-center">
                  {initials(user.name)}
                </span>
                <span className="text-xs font-bold">
                  {user.name.split(' ')[0]}
                </span>
              </button>

              {dropdown === 'user' && (
                <div className="absolute right-0 mt-2 w-52 bg-surface/95 backdrop-blur-xl border border-line rounded-2xl shadow-2xl overflow-hidden z-50 animate-scale-in">
                  <div className="px-3.5 py-2.5 border-b border-line bg-surface-2/60">
                    <div className="font-bold text-xs">{user.name}</div>
                    <div className="text-[11px] text-muted">{user.role}</div>
                  </div>
                  {can('profile') && (
                    <button
                      type="button"
                      onClick={() => goTo('profile')}
                      className="w-full flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold hover:bg-surface-2 cursor-pointer"
                    >
                      <Store className="w-4 h-4 text-sky-400" />
                      Restaurant profile
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={signOut}
                    className="w-full flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold hover:bg-surface-2 cursor-pointer"
                  >
                    <UserRound className="w-4 h-4 text-indigo-400" />
                    Switch user
                  </button>
                  <button
                    type="button"
                    onClick={signOut}
                    className="w-full flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-bad hover:bg-bad-soft/50 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-surface/90 backdrop-blur-xl border-t border-line flex items-center justify-around h-16 px-1 no-print">
        {bottomKeys.map((k) => {
          const item = NAV_ITEMS.find((x) => x.k === k)!;
          const active = view === k;
          const badge = counts[k];
          return (
            <button
              key={k}
              type="button"
              onClick={() => goTo(k)}
              className={`relative flex flex-col items-center justify-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                active
                  ? 'text-accent-ink bg-accent-soft/70'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <NavIcon name={k} className="w-5 h-5" />
              <span>{item.t.split(/[ /]/)[0]}</span>
              {badge ? (
                <span className="absolute -top-0.5 right-1 min-w-[16px] h-4 px-1 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {badge}
                </span>
              ) : null}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center justify-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-muted cursor-pointer"
        >
          <MoreHorizontal className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
