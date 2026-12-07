'use client';

import React, { useState } from 'react';
import { PinLoginView } from '@/components/auth/PinLoginView';
import { AppShell } from '@/components/layout/AppShell';
import { GlobalReceiptModals } from '@/components/ui/ReceiptModal';
import { CustomersView } from '@/components/views/CustomersView';
import { DashboardView } from '@/components/views/DashboardView';
import { EmployeesView } from '@/components/views/EmployeesView';
import { InventoryView } from '@/components/views/InventoryView';
import { KotView } from '@/components/views/KotView';
import {
  CommandCenterView,
  PermissionsView,
  ProfileView,
  SettingsView,
} from '@/components/views/ManagementViews';
import { MenuView } from '@/components/views/MenuView';
import { OrdersView } from '@/components/views/OrdersView';
import { PosView } from '@/components/views/PosView';
import { ReportsView } from '@/components/views/ReportsView';
import { TablesView } from '@/components/views/TablesView';
import { useRestro } from '@/context/RestroContext';

export default function HomePage() {
  const { ready, user, view, can, firstAllowedView, toastMsg } = useRestro();
  const [settleOpen, setSettleOpen] = useState(false);

  const activeView = user && !can(view) ? firstAllowedView() : view;

  return (
    <>
      {!ready ? (
        <div className="min-h-screen flex items-center justify-center bg-bg text-xs text-muted">
          Loading RestroSoft…
        </div>
      ) : !user ? (
        <PinLoginView />
      ) : (
        <AppShell>
          <div key={activeView} className="animate-fade-up">
            {activeView === 'dashboard' && <DashboardView />}
            {activeView === 'pos' && (
              <PosView
                settleOpenExternal={settleOpen}
                onSettleOpenChange={setSettleOpen}
              />
            )}
            {activeView === 'orders' && <OrdersView />}
            {activeView === 'kot' && <KotView />}
            {activeView === 'tables' && <TablesView />}
            {activeView === 'menu' && <MenuView />}
            {activeView === 'inventory' && <InventoryView />}
            {activeView === 'customers' && <CustomersView />}
            {activeView === 'employees' && <EmployeesView />}
            {activeView === 'reports' && <ReportsView />}
            {activeView === 'command' && <CommandCenterView />}
            {activeView === 'profile' && <ProfileView />}
            {activeView === 'settings' && <SettingsView />}
            {activeView === 'permissions' && <PermissionsView />}
          </div>
        </AppShell>
      )}

      <GlobalReceiptModals onRequestSettle={() => setSettleOpen(true)} />

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[100] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 text-white text-xs font-bold shadow-2xl border border-emerald-500/40 animate-slide-up no-print"
        >
          {toastMsg}
        </div>
      )}
    </>
  );
}
