'use client';

import React, { useEffect } from 'react';
import {
  BarChart3,
  ChefHat,
  ClipboardList,
  Command,
  LayoutDashboard,
  Package,
  QrCode,
  Receipt,
  Settings,
  ShieldCheck,
  Store,
  Users,
  UserCheck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { CAT_EMOJI, CAT_HUE } from '@/lib/constants';
import { money, niceMax, shortMoney } from '@/lib/billing';
import type { AppSettings, BillCalc, NavKey } from '@/types/restro';

export function NavIcon({
  name,
  className = 'w-[18px] h-[18px] shrink-0',
}: {
  name: NavKey;
  className?: string;
}) {
  const map: Record<NavKey, React.ReactNode> = {
    dashboard: <LayoutDashboard className={className} />,
    pos: <Receipt className={className} />,
    orders: <ClipboardList className={className} />,
    kot: <ChefHat className={className} />,
    tables: <QrCode className={className} />,
    menu: <UtensilsCrossed className={className} />,
    inventory: <Package className={className} />,
    customers: <Users className={className} />,
    employees: <UserCheck className={className} />,
    reports: <BarChart3 className={className} />,
    command: <Command className={className} />,
    profile: <Store className={className} />,
    settings: <Settings className={className} />,
    permissions: <ShieldCheck className={className} />,
  };
  return <>{map[name]}</>;
}

export function VegDot({ veg }: { veg: boolean }) {
  return (
    <span
      title={veg ? 'Veg' : 'Non-veg'}
      className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border-[1.5px] shrink-0 ${
        veg ? 'border-[#178452]' : 'border-[#a5361f]'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          veg ? 'bg-[#178452]' : 'bg-[#a5361f]'
        }`}
      />
    </span>
  );
}

export function DishThumb({
  cat,
  photo,
  emoji,
  size = 'md',
}: {
  cat: string;
  photo?: string;
  emoji?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const hue = CAT_HUE[cat] ?? 210;
  const dims =
    size === 'sm'
      ? 'w-10 h-10 text-lg rounded-lg'
      : size === 'lg'
        ? 'w-20 h-20 text-3xl rounded-xl'
        : 'w-12 h-12 text-2xl rounded-xl';
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden select-none ring-1 ring-black/10 shadow-xs ${dims}`}
      style={{
        background: `linear-gradient(135deg, hsl(${hue}, 82%, 90%), hsl(${
          (hue + 24) % 360
        }, 78%, 82%))`,
      }}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="w-full h-full object-cover" />
      ) : (
        emoji || CAT_EMOJI[cat] || '🍽️'
      )}
    </span>
  );
}

export function BrandMark({
  logo,
  size = 'md',
}: {
  logo?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'sm'
      ? 'w-8 h-8 text-sm rounded-lg'
      : size === 'lg'
        ? 'w-11 h-11 text-lg rounded-xl'
        : 'w-9 h-9 text-base rounded-xl';
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden bg-gradient-to-br from-emerald-500 to-teal-500 text-white font-extrabold shadow-md shadow-emerald-500/20 ${dims}`}
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="Logo" className="w-full h-full object-cover" />
      ) : (
        'R'
      )}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  width = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: 'sm' | 'md' | 'lg';
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const maxW =
    width === 'sm' ? 'max-w-md' : width === 'lg' ? 'max-w-2xl' : 'max-w-xl';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${maxW} bg-surface border border-line rounded-3xl shadow-2xl overflow-hidden my-auto animate-scale-in`}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-line">
          <h2 className="text-base font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg border border-line bg-surface-2 flex items-center justify-center text-ink-2 hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 max-h-[75vh] overflow-y-auto">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-line bg-surface-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function BarChart({
  data,
  height = 175,
}: {
  data: Array<{ label: string; value: number; dim?: boolean }>;
  height?: number;
}) {
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  return (
    <div className="grid grid-cols-[44px_1fr] gap-2 select-none">
      <div
        className="flex flex-col justify-between text-[11px] text-muted text-right pr-1 font-mono"
        style={{ height }}
      >
        <span>{shortMoney(max)}</span>
        <span>{shortMoney(max / 2)}</span>
        <span>₹0</span>
      </div>
      <div className="relative flex flex-col">
        <div
          className="relative flex items-end gap-1.5 border-b border-line"
          style={{ height }}
        >
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
            <span className="border-t border-dashed border-line/70" />
            <span className="border-t border-dashed border-line/70" />
            <span />
          </div>
          {data.map((d, idx) => {
            const pct = max ? Math.max(0, (d.value / max) * 100) : 0;
            return (
              <div
                key={idx}
                title={`${d.label || 'Period'} · ${money(d.value)}`}
                className="relative z-10 flex-1 h-full flex items-end group"
              >
                <div
                  className={`w-full rounded-t-md transition-all ${
                    d.dim
                      ? 'bg-accent/45 group-hover:bg-accent/70'
                      : 'bg-accent group-hover:brightness-110'
                  }`}
                  style={{ height: `${pct}%`, minHeight: d.value > 0 ? 3 : 0 }}
                />
              </div>
            );
          })}
        </div>
        <div className="flex gap-1.5 pt-1.5">
          {data.map((d, idx) => (
            <span
              key={idx}
              className="flex-1 text-center text-[11px] text-muted truncate"
            >
              {d.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BillSummaryBox({
  calc,
  settings,
}: {
  calc: BillCalc;
  settings: AppSettings;
}) {
  return (
    <div className="space-y-1 text-[13px]">
      <div className="flex justify-between text-ink-2">
        <span>
          Items total {settings.gstMode === 'Inclusive' ? '(excl. GST)' : ''}
        </span>
        <span className="font-mono">{money(calc.gross)}</span>
      </div>
      {calc.disc > 0 && (
        <div className="flex justify-between text-good">
          <span>Discount</span>
          <span className="font-mono">− {money(calc.disc)}</span>
        </div>
      )}
      {calc.svc > 0 && (
        <div className="flex justify-between text-ink-2">
          <span>Service charge {calc.svcPct}%</span>
          <span className="font-mono">{money(calc.svc)}</span>
        </div>
      )}
      {settings.gstMode !== 'Not Registered' && (
        <>
          <div className="flex justify-between text-ink-2">
            <span>CGST</span>
            <span className="font-mono">{money(calc.cgst)}</span>
          </div>
          <div className="flex justify-between text-ink-2">
            <span>SGST</span>
            <span className="font-mono">{money(calc.sgst)}</span>
          </div>
        </>
      )}
      {calc.round !== 0 && (
        <div className="flex justify-between text-muted text-xs">
          <span>Round off</span>
          <span className="font-mono">
            {calc.round > 0 ? '+' : '−'} {money(Math.abs(calc.round))}
          </span>
        </div>
      )}
      <div className="flex justify-between pt-2 mt-1.5 border-t border-line font-extrabold text-[15px]">
        <span>Total</span>
        <span className="font-mono">{money(calc.total)}</span>
      </div>
    </div>
  );
}
