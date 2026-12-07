'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeft, Delete, Sparkles } from 'lucide-react';
import { BrandMark } from '@/components/ui/Common';
import { useRestro } from '@/context/RestroContext';
import { initials } from '@/lib/billing';
import type { Role } from '@/types/restro';

const ROLE_GRADIENT: Record<Role, string> = {
  Admin: 'from-amber-500 to-rose-500',
  Manager: 'from-indigo-500 to-violet-500',
  Cashier: 'from-emerald-500 to-teal-500',
  Waiter: 'from-sky-500 to-blue-600',
  Kitchen: 'from-orange-500 to-red-500',
};

export function PinLoginView() {
  const { data, signIn, toast } = useRestro();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [shaking, setShaking] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const activeUsers = data.users.filter((u) => u.active !== false);
  const selectedUser = activeUsers.find((u) => u.id === selectedId) ?? null;

  const handleDigit = async (digit: string) => {
    if (!selectedUser || verifying) return;
    if (digit === 'back') {
      setPin((p) => p.slice(0, -1));
      return;
    }
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    if (next.length === 4) {
      setVerifying(true);
      const res = await signIn(selectedUser.id, next);
      setVerifying(false);
      if (res.ok) {
        setPin('');
        setSelectedId(null);
      } else {
        setShaking(true);
        toast(res.error || 'Wrong PIN. Try again.');
        setTimeout(() => {
          setShaking(false);
          setPin('');
        }, 380);
      }
    }
  };

  useEffect(() => {
    if (!selectedUser) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) void handleDigit(e.key);
      else if (e.key === 'Backspace') void handleDigit('back');
      else if (e.key === 'Escape') {
        setSelectedId(null);
        setPin('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-bg bg-mesh relative overflow-hidden">
      {/* Ambient decorative orbs */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-blue-500/15 blur-3xl" />

      <div className="relative w-full max-w-[420px] bg-surface/90 backdrop-blur-xl border border-line rounded-3xl p-6 shadow-2xl animate-scale-in">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-line">
          <div className="flex items-center gap-3">
            <BrandMark logo={data.profile.logo} size="lg" />
            <div>
              <div className="font-extrabold text-base tracking-tight bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                RESTROSOFT
              </div>
              <div className="text-xs text-muted">
                {data.profile.rname || 'Restaurant'}
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent-soft text-accent-ink text-[10px] font-bold">
            <Sparkles className="w-3 h-3" />
            POS Suite
          </span>
        </div>

        {!selectedUser ? (
          <div className="animate-fade-up">
            <h2 className="text-lg font-extrabold mb-3">Who is signing in?</h2>
            <div className="space-y-2.5">
              {activeUsers.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(u.id);
                    setPin('');
                  }}
                  className="group w-full flex items-center gap-3 p-3 rounded-2xl border border-line bg-surface-2/70 hover:border-accent hover:bg-surface-2 hover:-translate-y-0.5 hover:shadow-md transition-all duration-150 text-left cursor-pointer"
                >
                  <span
                    className={`w-10 h-10 rounded-full bg-gradient-to-br ${
                      ROLE_GRADIENT[u.role]
                    } text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition`}
                  >
                    {initials(u.name)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm truncate">{u.name}</div>
                    <div className="text-xs text-muted">{u.role}</div>
                  </div>
                  {data.settings.showPins && (
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-xl bg-surface border border-line text-accent-ink">
                      PIN {u.pin}
                    </span>
                  )}
                </button>
              ))}
            </div>
            {data.settings.showPins && (
              <p className="text-xs text-muted mt-4 bg-surface-2/80 p-3 rounded-xl border border-line">
                Demo mode shows each PIN. Turn this off in Settings before going
                live.
              </p>
            )}
          </div>
        ) : (
          <div className="animate-fade-up">
            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                setPin('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-surface-2 border border-line text-ink-2 hover:text-ink hover:border-accent transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Change user
            </button>

            <div className="text-center mt-4">
              <div
                className={`w-16 h-16 rounded-full bg-gradient-to-br ${
                  ROLE_GRADIENT[selectedUser.role]
                } text-white font-extrabold text-xl flex items-center justify-center mx-auto shadow-lg animate-pop`}
              >
                {initials(selectedUser.name)}
              </div>
              <h2 className="text-lg font-extrabold mt-3">
                {selectedUser.name}
              </h2>
              <p className="text-xs text-muted">
                {selectedUser.role} · Enter your 4-digit PIN
              </p>
            </div>

            <div
              className={`flex justify-center gap-3.5 my-5 ${
                shaking ? 'animate-shake' : ''
              }`}
            >
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                    pin.length > i
                      ? 'bg-gradient-to-br from-emerald-400 to-teal-500 border-emerald-400 scale-115 shadow-sm shadow-emerald-500/40'
                      : 'border-line bg-surface-2'
                  }`}
                />
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'].map(
                (k, idx) =>
                  k === '' ? (
                    <span key={idx} />
                  ) : (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void handleDigit(k)}
                      aria-label={k === 'back' ? 'Delete' : k}
                      className="h-12 rounded-2xl border border-line bg-surface-2/80 hover:border-accent hover:bg-accent-soft/50 active:scale-90 font-extrabold text-lg flex items-center justify-center transition-all cursor-pointer"
                    >
                      {k === 'back' ? <Delete className="w-5 h-5" /> : k}
                    </button>
                  )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
