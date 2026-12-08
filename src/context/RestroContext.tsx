'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  buildBillObject,
  calcBill,
  getTableOrder,
  r2,
  sumBy,
  todayKey,
  uid,
} from '@/lib/billing';
import {
  fetchBackendState,
  fireAndForgetApi,
  loginWithPinApi,
  logoutApi,
} from '@/lib/apiClient';
import { hapticTap, initCapacitorShell, isNativeApp } from '@/lib/capacitor';
import {
  CAT_EMOJI,
  DEFAULT_KOT_ETA_MINUTES,
  NAV_ITEMS,
} from '@/lib/constants';
import { createSeedData } from '@/lib/seed';
import { getSupabaseBrowser } from '@/lib/supabase/client';
import type {
  AppSettings,
  AttendanceCode,
  Bill,
  Customer,
  Employee,
  InventoryItem,
  MenuItem,
  NavKey,
  Order,
  OrderType,
  PaymentMode,
  PermKey,
  PosDraft,
  RestaurantProfile,
  RestaurantTable,
  RestroData,
  Role,
  StaffUser,
  StockLogEntry,
  ThemeMode,
} from '@/types/restro';

const DATA_KEY = 'restrosoft.v3';
const SESSION_KEY = 'restrosoft.session';

const EMPTY_RESTRO_DATA: RestroData = {
  v: 3,
  seq: { order: 1000, kot: 500, bill: 0 },
  sample: false,
  settings: {
    gstMode: 'Exclusive',
    defaultTax: 5,
    serviceCharge: 0,
    invoicePrefix: 'INV',
    roundOff: true,
    theme: 'dark',
    footer: '',
    showPins: false,
    kotEtaMinutes: { ...DEFAULT_KOT_ETA_MINUTES },
  },
  profile: {
    rname: 'RestroSoft',
    rtype: 'Restaurant',
    rtag: '',
    rweb: '',
    raddress: '',
    rcity: '',
    rstate: '',
    rpin: '',
    rgst: '',
    rfssai: '',
    ropen: '11:00',
    rclose: '23:00',
    oname: '',
    omobile: '',
    owhatsapp: '',
    oemail: '',
    odesig: 'Owner',
    bupi: '',
    bholder: '',
    bbank: '',
    baccount: '',
    bifsc: '',
    splan: 'Professional',
    sstatus: 'Trial',
    logo: '',
    ownerPhoto: '',
  },
  inventory: [],
  menu: [],
  tables: [],
  users: [],
  roles: {
    Admin: [],
    Manager: [],
    Cashier: [],
    Waiter: [],
    Kitchen: [],
  },
  customers: [],
  employees: [],
  att: {},
  orders: [],
  kots: [],
  bills: [],
  stockLog: [],
  notifs: [],
  tasks: [],
};

export function createEmptyPosDraft(): PosDraft {
  return {
    orderId: null,
    type: 'Dine-in',
    tableId: '',
    customer: '',
    phone: '',
    items: [],
    discType: '%',
    discVal: 0,
  };
}

interface RestroContextValue {
  ready: boolean;
  data: RestroData;
  user: StaffUser | null;
  view: NavKey;
  canGoBack: boolean;
  pos: PosDraft;
  online: boolean;
  backendMode: 'local' | 'supabase';
  isNative: boolean;
  toastMsg: string | null;
  receiptBillId: string | null;
  draftBill: Bill | null;
  setView: (v: NavKey) => void;
  goBack: () => void;
  setPos: React.Dispatch<React.SetStateAction<PosDraft>>;
  setReceiptBillId: (id: string | null) => void;
  setDraftBill: (bill: Bill | null) => void;
  toast: (msg: string) => void;
  can: (perm: PermKey) => boolean;
  firstAllowedView: (u?: StaffUser | null) => NavKey;
  signIn: (userId: string, pin: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => void;
  readAllNotifs: () => void;

  // POS & Orders
  openOrderInPos: (orderId: string) => void;
  startOrderOnTable: (tableId: string) => void;
  addDishToPos: (dishId: string) => void;
  changePosQty: (index: number, delta: number) => void;
  updatePosItemNote: (index: number, note: string) => void;
  setPosOrderType: (type: OrderType) => void;
  selectPosTable: (tableId: string) => void;
  clearPos: () => void;
  sendKotFromPos: () => number | null;
  generateDraftBill: () => Bill | null;
  settlePosBill: (mode: PaymentMode, cashTender?: number) => Bill | null;
  cancelOrder: (orderId: string) => void;

  // Kitchen
  advanceKot: (kotId: string) => void;

  // Tables & Guest QR
  toggleTableReserve: (tableId: string) => void;
  saveTable: (
    payload: Omit<RestaurantTable, 'id' | 'status'>,
    id?: string
  ) => string | null;
  deleteTable: (id: string) => string | null;
  placeGuestQrOrder: (params: {
    tableId: string;
    cart: Record<string, number>;
    customerName?: string;
    note?: string;
  }) => { orderNo: number } | null;

  // Menu
  toggleDishAvailable: (dishId: string, available: boolean) => void;
  saveDish: (
    payload: Omit<MenuItem, 'id' | 'available'>,
    id?: string
  ) => void;
  deleteDish: (id: string) => void;
  importMenuCsv: (text: string) => { imported: number; skipped: number; error?: string };

  // Inventory
  saveInventoryItem: (
    payload: Omit<InventoryItem, 'id'>,
    id?: string
  ) => void;
  deleteInventoryItem: (id: string) => void;
  restockInventory: (id: string, addedQty: number) => void;

  // Customers
  saveCustomer: (
    payload: Pick<Customer, 'name' | 'phone' | 'email' | 'address' | 'note'>,
    id?: string
  ) => void;
  deleteCustomer: (id: string) => void;

  // Employees & Attendance
  saveEmployee: (
    payload: Omit<Employee, 'id' | 'joined'>,
    id?: string
  ) => void;
  deleteEmployee: (id: string) => void;
  markAttendance: (empId: string, day: string, code: AttendanceCode) => void;
  markAllPresent: (day: string) => void;

  // Command Center tasks
  addTask: (text: string) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;

  // Profile & Settings
  saveProfile: (profile: RestaurantProfile) => void;
  saveSettings: (settings: AppSettings) => void;
  setTheme: (theme: ThemeMode) => void;
  setShowPins: (show: boolean) => void;

  // Users & Permissions
  saveUser: (
    payload: { name: string; role: Role; pin: string },
    id?: string
  ) => string | null;
  deleteUser: (id: string) => string | null;
  toggleUserActive: (id: string, active: boolean) => void;
  toggleRolePerm: (role: Role, perm: PermKey, enabled: boolean) => void;

  // Data Management
  clearSampleData: () => void;
  resetDemoData: () => void;
  restoreBackup: (jsonText: string) => boolean;
}

const RestroContext = createContext<RestroContextValue | null>(null);

function loadStoredData(): RestroData {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RestroData;
      if (parsed && parsed.v === 3 && Array.isArray(parsed.menu)) {
        const orders = Array.isArray(parsed.orders) ? parsed.orders : [];
        return {
          ...parsed,
          settings: {
            ...EMPTY_RESTRO_DATA.settings,
            ...parsed.settings,
            kotEtaMinutes: {
              ...DEFAULT_KOT_ETA_MINUTES,
              ...parsed.settings?.kotEtaMinutes,
            },
          },
          kots: (parsed.kots || []).map((kot) => {
            const orderType =
              kot.orderType ||
              orders.find((order) => order.id === kot.orderId)?.type ||
              (kot.table === 'Takeaway' || kot.table === 'Delivery'
                ? kot.table
                : 'Dine-in');
            return {
              ...kot,
              orderType,
              promisedAt:
                kot.promisedAt ||
                kot.at +
                  DEFAULT_KOT_ETA_MINUTES[orderType] * 60 * 1000,
            };
          }),
        };
      }
    }
  } catch {
    // fallback to seed
  }
  const seeded = createSeedData();
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(seeded));
  } catch {
    // ignore storage quota errors
  }
  return seeded;
}

export function RestroProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<RestroData>(EMPTY_RESTRO_DATA);
  const [userId, setUserId] = useState<string | null>(null);
  const [view, setViewState] = useState<NavKey>('dashboard');
  const [canGoBack, setCanGoBack] = useState(false);
  const [pos, setPos] = useState<PosDraft>(() => createEmptyPosDraft());
  const [online, setOnline] = useState(true);
  const [backendMode, setBackendMode] = useState<'local' | 'supabase'>('local');
  const [isNative, setIsNative] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [receiptBillId, setReceiptBillId] = useState<string | null>(null);
  const [draftBill, setDraftBill] = useState<Bill | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentViewRef = useRef<NavKey>('dashboard');
  const viewHistoryRef = useRef<NavKey[]>(['dashboard']);
  const viewHistoryIndexRef = useRef(0);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const setView = useCallback((nextView: NavKey) => {
    const currentView = currentViewRef.current;
    if (nextView === currentView) return;

    const nextIndex = viewHistoryIndexRef.current + 1;
    viewHistoryRef.current = viewHistoryRef.current.slice(0, nextIndex);
    viewHistoryRef.current.push(nextView);
    viewHistoryIndexRef.current = nextIndex;
    currentViewRef.current = nextView;
    setCanGoBack(nextIndex > 0);
    setViewState(nextView);
    if (typeof window !== 'undefined') {
      window.history.pushState(
        { restrosoftView: nextView, restrosoftViewIndex: nextIndex },
        '',
        window.location.href
      );
    }
  }, []);

  const resetNavigation = useCallback((nextView: NavKey) => {
    viewHistoryRef.current = [nextView];
    viewHistoryIndexRef.current = 0;
    currentViewRef.current = nextView;
    setCanGoBack(false);
    setViewState(nextView);
    if (typeof window !== 'undefined') {
      const currentState =
        window.history.state && typeof window.history.state === 'object'
          ? window.history.state
          : {};
      window.history.replaceState(
        {
          ...currentState,
          restrosoftView: nextView,
          restrosoftViewIndex: 0,
        },
        '',
        window.location.href
      );
    }
  }, []);

  const goBack = useCallback(() => {
    if (typeof window === 'undefined') return;

    if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      );
      return;
    }

    const backEvent = new Event('restrosoft:back', { cancelable: true });
    window.dispatchEvent(backEvent);
    if (backEvent.defaultPrevented) return;

    if (viewHistoryIndexRef.current > 0) {
      window.history.back();
      return;
    }

    if (window.location.pathname.startsWith('/table/')) {
      window.location.replace('/');
    }
  }, []);

  const persist = useCallback(
    (updater: (prev: RestroData) => RestroData) => {
      setData((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(DATA_KEY, JSON.stringify(next));
        } catch {
          toast('Could not save on this device. Storage may be full.');
        }
        return next;
      });
    },
    [toast]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      const initial = loadStoredData();
      setData(initial);
      let initialView: NavKey = 'dashboard';
      try {
        const sid = localStorage.getItem(SESSION_KEY);
        if (sid) {
          const found = initial.users.find(
            (u) => u.id === sid && u.active !== false
          );
          if (found) {
            setUserId(found.id);
            const allowed =
              found.role === 'Admin'
                ? NAV_ITEMS[0].k
                : NAV_ITEMS.find((n) =>
                    (initial.roles[found.role] || []).includes(n.k)
                  )?.k ?? 'dashboard';
            initialView = allowed;
          }
        }
      } catch {
        // ignore
      }
      resetNavigation(initialView);
      setOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
      setIsNative(isNativeApp());
      setReady(true);

      void fetchBackendState().then((res) => {
        if (res && res.mode === 'supabase') {
          setBackendMode('supabase');
          if (res.authenticated === false) {
            setUserId(null);
            resetNavigation('dashboard');
            try {
              localStorage.removeItem(SESSION_KEY);
            } catch {
              // ignore
            }
          }
          if (res.data) {
            setData(res.data);
            try {
              localStorage.setItem(DATA_KEY, JSON.stringify(res.data));
            } catch {
              // ignore
            }
          }
        }
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [resetNavigation]);

  useEffect(() => {
    const restoreCurrentHistoryEntry = () => {
      window.history.pushState(
        {
          ...window.history.state,
          restrosoftView: currentViewRef.current,
          restrosoftViewIndex: viewHistoryIndexRef.current,
        },
        '',
        window.location.href
      );
    };

    const onPopState = (event: PopStateEvent) => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        restoreCurrentHistoryEntry();
        window.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
        );
        return;
      }

      const backEvent = new Event('restrosoft:back', { cancelable: true });
      window.dispatchEvent(backEvent);
      if (backEvent.defaultPrevented) {
        restoreCurrentHistoryEntry();
        return;
      }

      const targetIndex = event.state?.restrosoftViewIndex;
      if (
        !Number.isInteger(targetIndex) ||
        targetIndex < 0 ||
        targetIndex >= viewHistoryRef.current.length
      ) {
        return;
      }

      const targetView = viewHistoryRef.current[targetIndex];
      viewHistoryIndexRef.current = targetIndex;
      currentViewRef.current = targetView;
      setViewState(targetView);
      setCanGoBack(targetIndex > 0);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onSyncError = (event: Event) => {
      const message = (event as CustomEvent<string>).detail;
      toast(message || 'Could not sync changes to the server.');
    };
    window.addEventListener('restrosoft:sync-error', onSyncError);
    return () =>
      window.removeEventListener('restrosoft:sync-error', onSyncError);
  }, [toast]);

  // Capacitor native shell (StatusBar, Network, Android Back button)
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    void initCapacitorShell({
      onNetworkChange: (connected) => setOnline(connected),
      onBackButton: goBack,
    }).then((fn) => {
      cleanup = fn;
    });
    return () => {
      cleanup?.();
    };
  }, [goBack]);

  // Supabase Realtime multi-device live sync (POS <-> Kitchen KOT <-> Table QR)
  useEffect(() => {
    const sb = getSupabaseBrowser();
    if (!sb) return;

    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        void fetchBackendState().then((res) => {
          if (res?.mode === 'supabase' && res.data) {
            setData(res.data);
            try {
              localStorage.setItem(DATA_KEY, JSON.stringify(res.data));
            } catch {
              // ignore
            }
          }
        });
      }, 250);
    };

    const channel = sb
      .channel('restrosoft-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'kot_tickets' },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bills' },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'restaurant_tables' },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void sb.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (backendMode !== 'supabase' || !userId) return;

    let cancelled = false;
    let refreshing = false;
    const refreshState = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        const res = await fetchBackendState();
        if (
          cancelled ||
          res?.mode !== 'supabase' ||
          res.authenticated !== true ||
          !res.data
        ) {
          return;
        }

        const nextData = res.data;
        const serialized = JSON.stringify(nextData);
        setData((current) => {
          if (JSON.stringify(current) === serialized) return current;
          try {
            localStorage.setItem(DATA_KEY, serialized);
          } catch {
            toast('Could not save server changes to this device.');
          }
          return nextData;
        });
      } finally {
        refreshing = false;
      }
    };

    // Private tables are not exposed to anonymous Realtime subscribers.
    const interval = window.setInterval(() => {
      void refreshState();
    }, 15_000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [backendMode, toast, userId]);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    const onStorage = (e: StorageEvent) => {
      if (e.key === DATA_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as RestroData;
          if (parsed && parsed.v === 3) setData(parsed);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Apply theme attribute to <html>
  useEffect(() => {
    const root = document.documentElement;
    const t = data.settings.theme;
    if (t === 'dark' || t === 'light') {
      root.setAttribute('data-theme', t);
    } else {
      root.removeAttribute('data-theme');
    }
  }, [data.settings.theme]);

  const user = useMemo(
    () =>
      userId
        ? data.users.find((u) => u.id === userId && u.active !== false) ?? null
        : null,
    [data.users, userId]
  );

  const can = useCallback(
    (perm: PermKey, targetUser: StaffUser | null = user): boolean => {
      if (!targetUser) return false;
      if (targetUser.role === 'Admin') return true;
      return (data.roles[targetUser.role] || []).includes(perm);
    },
    [data.roles, user]
  );

  const firstAllowedView = useCallback(
    (targetUser: StaffUser | null = user): NavKey => {
      if (!targetUser) return 'dashboard';
      const match = NAV_ITEMS.find((n) => can(n.k, targetUser));
      return match ? match.k : 'dashboard';
    },
    [can, user]
  );

  const signIn = useCallback(
    async (
      id: string,
      pin: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const found = data.users.find((u) => u.id === id && u.active !== false);
      if (!found) return { ok: false, error: 'User not found' };

      if (backendMode === 'supabase') {
        const res = await loginWithPinApi(id, pin);
        if (!res.ok) {
          return { ok: false, error: res.error || 'Wrong PIN. Try again.' };
        }
        const stateRes = await fetchBackendState();
        if (stateRes?.data) {
          setData(stateRes.data);
          try {
            localStorage.setItem(DATA_KEY, JSON.stringify(stateRes.data));
          } catch {
            // ignore
          }
        }
      } else if (found.pin !== pin) {
        return { ok: false, error: 'Wrong PIN. Try again.' };
      }

      setUserId(found.id);
      try {
        localStorage.setItem(SESSION_KEY, found.id);
      } catch {
        // ignore
      }
      resetNavigation(firstAllowedView(found));
      void hapticTap('medium');
      return { ok: true };
    },
    [backendMode, data.users, firstAllowedView, resetNavigation]
  );

  const signOut = useCallback(() => {
    setUserId(null);
    resetNavigation('dashboard');
    setPos(createEmptyPosDraft());
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    logoutApi();
  }, [resetNavigation]);

  const readAllNotifs = useCallback(() => {
    persist((d) => ({
      ...d,
      notifs: d.notifs.map((n) => ({ ...n, read: true })),
    }));
    fireAndForgetApi('/api/sync', 'POST', { entity: 'notifs', op: 'read_all' });
  }, [persist]);

  const loadOrderIntoPos = useCallback((o: Order) => {
    setPos({
      orderId: o.id,
      type: o.type,
      tableId: o.tableId,
      customer: o.customer || '',
      phone: o.phone || '',
      items: o.items.map((x) => ({ ...x })),
      discType: o.discType || '%',
      discVal: o.discVal || 0,
    });
  }, []);

  const openOrderInPos = useCallback(
    (orderId: string) => {
      const o = data.orders.find((x) => x.id === orderId);
      if (!o) return;
      loadOrderIntoPos(o);
      setView('pos');
    },
    [data.orders, loadOrderIntoPos, setView]
  );

  const startOrderOnTable = useCallback((tableId: string) => {
    setPos({ ...createEmptyPosDraft(), tableId });
    setView('pos');
  }, [setView]);

  const addDishToPos = useCallback(
    (dishId: string) => {
      const m = data.menu.find((x) => x.id === dishId);
      if (!m) return;
      void hapticTap('light');
      setPos((p) => {
        const idx = p.items.findIndex((x) => x.mid === dishId && !x.note);
        if (idx >= 0) {
          const items = p.items.map((x, i) =>
            i === idx ? { ...x, qty: x.qty + 1 } : x
          );
          return { ...p, items };
        }
        return {
          ...p,
          items: [
            ...p.items,
            {
              mid: m.id,
              name: m.name,
              price: m.price,
              tax: m.tax,
              veg: m.veg,
              qty: 1,
              sent: 0,
              note: '',
            },
          ],
        };
      });
    },
    [data.menu]
  );

  const changePosQty = useCallback(
    (index: number, delta: number) => {
      setPos((p) => {
        const it = p.items[index];
        if (!it) return p;
        const nq = it.qty + delta;
        if (nq < (it.sent || 0) && p.orderId) {
          toast('Already sent to the kitchen. Cancel the order to remove it.');
          return p;
        }
        if (nq <= 0) {
          return { ...p, items: p.items.filter((_, i) => i !== index) };
        }
        return {
          ...p,
          items: p.items.map((x, i) => (i === index ? { ...x, qty: nq } : x)),
        };
      });
    },
    [toast]
  );

  const updatePosItemNote = useCallback((index: number, note: string) => {
    setPos((p) => ({
      ...p,
      items: p.items.map((x, i) =>
        i === index ? { ...x, note: note.trim() } : x
      ),
    }));
  }, []);

  const setPosOrderType = useCallback((type: OrderType) => {
    setPos((p) => ({
      ...p,
      type,
      tableId: type === 'Dine-in' ? p.tableId : '',
    }));
  }, []);

  const selectPosTable = useCallback(
    (tableId: string) => {
      const t = data.tables.find((x) => x.id === tableId);
      const existing = t ? getTableOrder(t, data.orders) : undefined;
      if (existing && existing.id !== pos.orderId) {
        loadOrderIntoPos(existing);
        return;
      }
      if (!existing && pos.orderId) {
        setPos((p) => ({
          ...createEmptyPosDraft(),
          type: p.type,
          tableId,
          items: p.items.filter((x) => !x.sent),
          customer: p.customer,
          phone: p.phone,
        }));
        return;
      }
      setPos((p) => ({ ...p, tableId }));
    },
    [data.orders, data.tables, loadOrderIntoPos, pos.orderId]
  );

  const clearPos = useCallback(() => {
    setPos(createEmptyPosDraft());
  }, []);

  const sendKotFromPos = useCallback((): number | null => {
    if (pos.type === 'Dine-in' && !pos.tableId) {
      toast('Choose a table for dine-in');
      return null;
    }
    const unsent = pos.items.filter((x) => x.qty > (x.sent || 0));
    if (!unsent.length) return null;

    let kotNo = 0;
    let nextOrderId = pos.orderId;
    let syncedOrder: Order | null = null;
    let syncedKot: RestroData['kots'][number] | null = null;
    let syncedSeq: RestroData['seq'] | null = null;
    let orderNotif: RestroData['notifs'][number] | null = null;

    persist((d) => {
      const seq = { ...d.seq };
      let orders = [...d.orders];
      let order = nextOrderId
        ? orders.find((o) => o.id === nextOrderId)
        : undefined;

      const updatedItems = pos.items.map((x) => ({ ...x, sent: x.qty }));

      if (!order) {
        nextOrderId = uid('o');
        order = {
          id: nextOrderId,
          no: ++seq.order,
          status: 'Open',
          source: 'POS',
          type: pos.type,
          tableId: pos.tableId,
          customer: pos.customer.trim(),
          phone: pos.phone,
          items: updatedItems,
          discType: pos.discType,
          discVal: Number(pos.discVal) || 0,
          at: Date.now(),
          by: user?.name || 'Staff',
        };
        orders = [order, ...orders];
      } else {
        order = {
          ...order,
          type: pos.type,
          tableId: pos.tableId,
          customer: pos.customer.trim(),
          phone: pos.phone,
          items: updatedItems,
          discType: pos.discType,
          discVal: Number(pos.discVal) || 0,
        };
        orders = orders.map((o) => (o.id === order!.id ? order! : o));
      }

      const tbl = d.tables.find((t) => t.id === order!.tableId);
      kotNo = ++seq.kot;
      const kotAt = Date.now();
      const newKot = {
        id: uid('k'),
        no: kotNo,
        orderId: order.id,
        orderNo: order.no,
        table: tbl ? tbl.name : order.type,
        orderType: order.type,
        items: unsent.map((x) => ({
          name: x.name,
          qty: x.qty - (x.sent || 0),
          note: x.note || '',
        })),
        status: 'New' as const,
        at: kotAt,
        promisedAt:
          kotAt + d.settings.kotEtaMinutes[order.type] * 60 * 1000,
        source: 'POS' as const,
      };

      if (order.type !== 'Dine-in') {
        orderNotif = {
          id: uid('n'),
          type: 'order',
          text: `New ${order.type} order #${order.no} · KOT ${newKot.no} · ${newKot.items.reduce(
            (total, item) => total + item.qty,
            0
          )} items`,
          at: kotAt,
          read: false,
        };
      }

      syncedOrder = order;
      syncedKot = newKot;
      syncedSeq = seq;

      return {
        ...d,
        seq,
        orders,
        kots: [newKot, ...d.kots],
        notifs: orderNotif ? [orderNotif, ...d.notifs].slice(0, 60) : d.notifs,
      };
    });

    setPos((p) => ({
      ...p,
      orderId: nextOrderId,
      items: p.items.map((x) => ({ ...x, sent: x.qty })),
    }));
    void hapticTap('medium');
    setTimeout(() => {
      if (syncedOrder) {
        fireAndForgetApi('/api/orders', 'POST', {
          order: syncedOrder,
          kot: syncedKot,
          seq: syncedSeq,
          notif: orderNotif,
        });
      }
    }, 0);
    toast(`KOT ${kotNo} sent to kitchen`);
    return kotNo;
  }, [persist, pos, toast, user?.name]);

  const generateDraftBill = useCallback((): Bill | null => {
    if (pos.type === 'Dine-in' && !pos.tableId) {
      toast('Choose a table for dine-in');
      return null;
    }
    if (!pos.items.length) return null;

    let createdOrderId = pos.orderId;
    let draft: Bill | null = null;

    persist((d) => {
      const seq = { ...d.seq };
      let orders = [...d.orders];
      let order = createdOrderId
        ? orders.find((o) => o.id === createdOrderId)
        : undefined;

      if (!order) {
        createdOrderId = uid('o');
        order = {
          id: createdOrderId,
          no: ++seq.order,
          status: 'Open',
          source: 'POS',
          type: pos.type,
          tableId: pos.tableId,
          customer: pos.customer.trim(),
          phone: pos.phone,
          items: pos.items.map((x) => ({ ...x })),
          discType: pos.discType,
          discVal: Number(pos.discVal) || 0,
          at: Date.now(),
          by: user?.name || 'Staff',
        };
        orders = [order, ...orders];
      } else {
        order = {
          ...order,
          type: pos.type,
          tableId: pos.tableId,
          customer: pos.customer.trim(),
          phone: pos.phone,
          items: pos.items.map((x) => ({ ...x })),
          discType: pos.discType,
          discVal: Number(pos.discVal) || 0,
        };
        orders = orders.map((o) => (o.id === order!.id ? order! : o));
      }

      draft = buildBillObject({
        order,
        mode: 'Unpaid',
        settings: d.settings,
        tables: d.tables,
        billNoNumber: (seq.bill || 0) + 1,
        at: Date.now(),
        by: user?.name || 'Staff',
        extra: { draft: true },
      });

      return { ...d, seq, orders };
    });

    if (createdOrderId && createdOrderId !== pos.orderId) {
      setPos((p) => ({ ...p, orderId: createdOrderId }));
    }
    if (draft) setDraftBill(draft);
    return draft;
  }, [persist, pos, toast, user?.name]);

  const settlePosBill = useCallback(
    (mode: PaymentMode, cashTender?: number): Bill | null => {
      if (pos.type === 'Dine-in' && !pos.tableId) {
        toast('Choose a table for dine-in');
        return null;
      }
      if (!pos.items.length) return null;

      const calc = calcBill(pos.items, pos, data.settings);
      if (mode === 'Cash' && cashTender !== undefined && cashTender < calc.total) {
        toast('Cash received is less than the bill');
        return null;
      }

      let finalBill: Bill | null = null;
      let syncPayload: Record<string, unknown> | null = null;
      let orderNotif: RestroData['notifs'][number] | null = null;

      persist((d) => {
        const seq = { ...d.seq };
        let orders = [...d.orders];
        let kots = [...d.kots];

        let order = pos.orderId
          ? orders.find((o) => o.id === pos.orderId)
          : undefined;

        const unsent = pos.items.filter((x) => x.qty > (x.sent || 0));
        const sentItems = pos.items.map((x) => ({ ...x, sent: x.qty }));

        if (!order) {
          order = {
            id: uid('o'),
            no: ++seq.order,
            status: 'Open',
            source: 'POS',
            type: pos.type,
            tableId: pos.tableId,
            customer: pos.customer.trim(),
            phone: pos.phone,
            items: sentItems,
            discType: pos.discType,
            discVal: Number(pos.discVal) || 0,
            at: Date.now(),
            by: user?.name || 'Staff',
          };
          orders = [order, ...orders];
        } else {
          order = {
            ...order,
            type: pos.type,
            tableId: pos.tableId,
            customer: pos.customer.trim(),
            phone: pos.phone,
            items: sentItems,
            discType: pos.discType,
            discVal: Number(pos.discVal) || 0,
          };
          orders = orders.map((o) => (o.id === order!.id ? order! : o));
        }

        let createdKot: RestroData['kots'][number] | null = null;
        if (unsent.length) {
          const tbl = d.tables.find((t) => t.id === order!.tableId);
          const kotAt = Date.now();
          createdKot = {
            id: uid('k'),
            no: ++seq.kot,
            orderId: order.id,
            orderNo: order.no,
            table: tbl ? tbl.name : order.type,
            orderType: order.type,
            items: unsent.map((x) => ({
              name: x.name,
              qty: x.qty - (x.sent || 0),
              note: x.note || '',
            })),
            status: 'New',
            at: kotAt,
            promisedAt:
              kotAt + d.settings.kotEtaMinutes[order.type] * 60 * 1000,
            source: 'POS',
          };
          kots = [createdKot, ...kots];
          if (order.type !== 'Dine-in') {
            orderNotif = {
              id: uid('n'),
              type: 'order',
              text: `New ${order.type} order #${order.no} · KOT ${createdKot.no} · ${createdKot.items.reduce(
                (total, item) => total + item.qty,
                0
              )} items`,
              at: kotAt,
              read: false,
            };
          }
        }

        const extra: Partial<Bill> =
          mode === 'Cash' && cashTender && cashTender > calc.total
            ? { tender: cashTender }
            : {};

        const bill = buildBillObject({
          order,
          mode,
          settings: d.settings,
          tables: d.tables,
          billNoNumber: ++seq.bill,
          at: Date.now(),
          by: user?.name || 'Staff',
          extra,
        });
        finalBill = bill;

        const billedOrder: Order = { ...order, status: 'Billed', billId: bill.id };
        orders = orders.map((o) => (o.id === order!.id ? billedOrder : o));

        // Deduct inventory stock per dish recipe
        const inventory = d.inventory.map((x) => ({ ...x }));
        const stockLog = [...d.stockLog];
        const newLogs: RestroData['stockLog'] = [];
        const touchedInvIds = new Set<string>();
        for (const it of bill.items) {
          const dish = d.menu.find((m) => m.id === it.mid);
          if (!dish || !dish.recipe) continue;
          for (const rec of dish.recipe) {
            const iv = inventory.find((x) => x.id === rec.inv);
            if (!iv) continue;
            const ch = r2(rec.qty * it.qty);
            iv.qty = Math.max(0, r2(iv.qty - ch));
            touchedInvIds.add(iv.id);
            const entry = {
              at: bill.at,
              inv: iv.id,
              name: iv.name,
              change: -ch,
              unit: iv.unit,
              reason: `Sale ${bill.no}`,
            };
            stockLog.unshift(entry);
            newLogs.push(entry);
          }
        }

        // Upsert customer loyalty
        const customers = [...d.customers];
        let touchedCustomer: Customer | null = null;
        if (bill.phone || bill.customer) {
          const idx = bill.phone
            ? customers.findIndex((c) => c.phone === bill.phone)
            : customers.findIndex(
                (c) => c.name.toLowerCase() === bill.customer.toLowerCase()
              );
          if (idx >= 0) {
            const cur = customers[idx];
            touchedCustomer = {
              ...cur,
              name: bill.customer && cur.name === 'Guest' ? bill.customer : cur.name,
              visits: cur.visits + 1,
              spend: r2(cur.spend + bill.paid),
              points: cur.points + Math.floor(bill.paid / 100),
              last: bill.at,
            };
            customers[idx] = touchedCustomer;
          } else if (bill.phone) {
            touchedCustomer = {
              id: uid('c'),
              name: bill.customer || 'Guest',
              phone: bill.phone,
              email: '',
              address: '',
              visits: 1,
              spend: r2(bill.paid),
              points: Math.floor(bill.paid / 100),
              last: bill.at,
              note: '',
            };
            customers.push(touchedCustomer);
          }
        }

        const notifText = `Bill ${bill.no} · ₹${bill.total}${
          bill.tableName ? ` · Table ${bill.tableName}` : ''
        }`;
        const notif = {
          id: uid('n'),
          type: 'bill' as const,
          text: notifText,
          at: Date.now(),
          read: false,
        };
        const notifs = [
          ...(orderNotif ? [orderNotif] : []),
          notif,
          ...d.notifs,
        ].slice(0, 60);

        syncPayload = {
          bill,
          order: billedOrder,
          kot: createdKot,
          seq,
          inventoryUpdates: inventory.filter((x) => touchedInvIds.has(x.id)),
          stockLogs: newLogs,
          customer: touchedCustomer,
          notif,
          orderNotif,
        };

        return {
          ...d,
          seq,
          orders,
          kots,
          bills: [bill, ...d.bills],
          inventory,
          stockLog: stockLog.slice(0, 300),
          customers,
          notifs,
        };
      });

      setPos(createEmptyPosDraft());
      void hapticTap('heavy');
      setTimeout(() => {
        if (syncPayload) fireAndForgetApi('/api/bills', 'POST', syncPayload);
      }, 0);
      if (finalBill) {
        setReceiptBillId((finalBill as Bill).id);
      }
      return finalBill;
    },
    [data.settings, persist, pos, toast, user?.name]
  );

  const cancelOrder = useCallback(
    (orderId: string) => {
      persist((d) => ({
        ...d,
        orders: d.orders.map((o) =>
          o.id === orderId ? { ...o, status: 'Cancelled' } : o
        ),
        kots: d.kots.filter(
          (k) => k.orderId !== orderId || k.status === 'Served'
        ),
      }));
      fireAndForgetApi(`/api/orders/${orderId}`, 'PATCH', {
        status: 'Cancelled',
      });
      if (pos.orderId === orderId) {
        setPos(createEmptyPosDraft());
      }
      toast('Order cancelled');
    },
    [persist, pos.orderId, toast]
  );

  const advanceKot = useCallback(
    (kotId: string) => {
      let updatedStatus = '';
      let readyNotif: RestroData['notifs'][number] | null = null;
      persist((d) => {
        const nextMap = {
          New: 'Preparing',
          Preparing: 'Ready',
          Ready: 'Served',
          Served: 'Served',
        } as const;
        readyNotif = null;
        const kots = d.kots.map((k) => {
          if (k.id !== kotId) return k;
          const nextStatus = nextMap[k.status];
          updatedStatus = nextStatus;
          if (nextStatus === 'Ready') {
            const label =
              k.table === 'Takeaway' || k.table === 'Delivery'
                ? k.table
                : `Table ${k.table}`;
            readyNotif = {
              id: uid('n'),
              type: 'kot',
              text: `Ready: ${label} · KOT ${k.no}`,
              at: Date.now(),
              read: false,
            };
          }
          return { ...k, status: nextStatus };
        });
        return {
          ...d,
          kots,
          notifs: readyNotif ? [readyNotif, ...d.notifs].slice(0, 60) : d.notifs,
        };
      });
      void hapticTap('medium');
      setTimeout(() => {
        if (updatedStatus) {
          fireAndForgetApi(`/api/kots/${kotId}`, 'PATCH', {
            status: updatedStatus,
            notif: readyNotif,
          });
        }
      }, 0);
    },
    [persist]
  );

  const toggleTableReserve = useCallback(
    (tableId: string) => {
      let updated: RestaurantTable | null = null;
      persist((d) => ({
        ...d,
        tables: d.tables.map((t) => {
          if (t.id !== tableId) return t;
          updated = {
            ...t,
            status: t.status === 'Reserved' ? 'Available' : 'Reserved',
          };
          return updated;
        }),
      }));
      setTimeout(() => {
        if (updated) {
          fireAndForgetApi('/api/sync', 'POST', {
            entity: 'table',
            op: 'upsert',
            item: updated,
          });
        }
      }, 0);
    },
    [persist]
  );

  const saveTable = useCallback(
    (
      payload: Omit<RestaurantTable, 'id' | 'status'>,
      id?: string
    ): string | null => {
      const dup = data.tables.some(
        (t) =>
          t.name.toLowerCase() === payload.name.trim().toLowerCase() &&
          t.id !== id
      );
      if (dup) return 'A table with this name exists';
      let saved: RestaurantTable | null = null;
      persist((d) => ({
        ...d,
        tables: id
          ? d.tables.map((t) => {
              if (t.id !== id) return t;
              saved = { ...t, ...payload };
              return saved;
            })
          : (() => {
              saved = { id: uid('t'), status: 'Available', ...payload };
              return [...d.tables, saved];
            })(),
      }));
      setTimeout(() => {
        if (saved) {
          fireAndForgetApi('/api/sync', 'POST', {
            entity: 'table',
            op: 'upsert',
            item: saved,
          });
        }
      }, 0);
      toast('Table saved');
      return null;
    },
    [data.tables, persist, toast]
  );

  const deleteTable = useCallback(
    (id: string): string | null => {
      const t = data.tables.find((x) => x.id === id);
      if (t && getTableOrder(t, data.orders)) {
        return 'This table has a running order. Settle it first.';
      }
      persist((d) => ({
        ...d,
        tables: d.tables.filter((x) => x.id !== id),
      }));
      fireAndForgetApi('/api/sync', 'POST', {
        entity: 'table',
        op: 'delete',
        id,
      });
      toast('Table deleted');
      return null;
    },
    [data.orders, data.tables, persist, toast]
  );

  const placeGuestQrOrder = useCallback(
    (params: {
      tableId: string;
      cart: Record<string, number>;
      customerName?: string;
      note?: string;
    }): { orderNo: number } | null => {
      const t = data.tables.find((x) => x.id === params.tableId);
      if (!t) return null;
      const lines = Object.entries(params.cart)
        .map(([id, qty]) => ({
          m: data.menu.find((x) => x.id === id),
          qty,
        }))
        .filter((x): x is { m: MenuItem; qty: number } => Boolean(x.m && x.qty > 0));
      if (!lines.length) return null;

      let orderNo = 0;
      let qrOrder: Order | null = null;
      let qrKot: RestroData['kots'][number] | null = null;
      let qrSeq: RestroData['seq'] | null = null;
      let qrNotif: RestroData['notifs'][number] | null = null;

      persist((d) => {
        const seq = { ...d.seq };
        let orders = [...d.orders];
        const tbl = d.tables.find((x) => x.id === params.tableId)!;
        let order = getTableOrder(tbl, orders);

        const newItems = lines.map((x) => ({
          mid: x.m.id,
          name: x.m.name,
          price: x.m.price,
          tax: x.m.tax,
          veg: x.m.veg,
          qty: x.qty,
          sent: x.qty,
          note: '',
        }));

        if (!order) {
          orderNo = ++seq.order;
          order = {
            id: uid('o'),
            no: orderNo,
            status: 'Open',
            source: 'QR',
            type: 'Dine-in',
            tableId: tbl.id,
            customer: (params.customerName || '').trim(),
            phone: '',
            items: newItems,
            discType: '%',
            discVal: 0,
            at: Date.now(),
            by: 'QR Menu',
          };
          orders = [order, ...orders];
        } else {
          orderNo = order.no;
          const merged = order.items.map((x) => ({ ...x }));
          for (const it of newItems) {
            const ex = merged.find((x) => x.mid === it.mid && !x.note);
            if (ex) {
              ex.qty += it.qty;
              ex.sent = ex.qty;
            } else {
              merged.push(it);
            }
          }
          order = { ...order, items: merged };
          orders = orders.map((o) => (o.id === order!.id ? order! : o));
        }

        const kotNo = ++seq.kot;
        const noteTrim = (params.note || '').trim();
        const kotAt = Date.now();
        qrKot = {
          id: uid('k'),
          no: kotNo,
          orderId: order.id,
          orderNo: order.no,
          table: tbl.name,
          orderType: order.type,
          items: lines.map((x) => ({
            name: x.m.name,
            qty: x.qty,
            note: noteTrim,
          })),
          status: 'New' as const,
          at: kotAt,
          promisedAt:
            kotAt + d.settings.kotEtaMinutes[order.type] * 60 * 1000,
          source: 'QR' as const,
        };
        const kots = [qrKot, ...d.kots];

        const totalQty = sumBy(lines, (x) => x.qty);
        qrNotif = {
          id: uid('n'),
          type: 'qr' as const,
          text: `New QR order from table ${tbl.name} · ${totalQty} items`,
          at: Date.now(),
          read: false,
        };
        const notifs = [qrNotif, ...d.notifs].slice(0, 60);

        qrOrder = order;
        qrSeq = seq;

        return { ...d, seq, orders, kots, notifs };
      });

      setTimeout(() => {
        if (qrOrder) {
          fireAndForgetApi('/api/orders', 'POST', {
            order: qrOrder,
            kot: qrKot,
            seq: qrSeq,
            notif: qrNotif,
          });
        }
      }, 0);

      return { orderNo };
    },
    [data.menu, data.tables, persist]
  );

  const toggleDishAvailable = useCallback(
    (dishId: string, available: boolean) => {
      let updated: MenuItem | null = null;
      persist((d) => ({
        ...d,
        menu: d.menu.map((m) => {
          if (m.id !== dishId) return m;
          updated = { ...m, available };
          return updated;
        }),
      }));
      setTimeout(() => {
        if (updated) fireAndForgetApi('/api/menu', 'POST', { item: updated });
      }, 0);
    },
    [persist]
  );

  const saveDish = useCallback(
    (payload: Omit<MenuItem, 'id' | 'available'>, id?: string) => {
      let saved: MenuItem | null = null;
      persist((d) => ({
        ...d,
        menu: id
          ? d.menu.map((m) => {
              if (m.id !== id) return m;
              saved = { ...m, ...payload };
              return saved;
            })
          : (() => {
              saved = { id: uid('m'), available: true, ...payload };
              return [saved, ...d.menu];
            })(),
      }));
      setTimeout(() => {
        if (saved) fireAndForgetApi('/api/menu', 'POST', { item: saved });
      }, 0);
      toast('Dish saved');
    },
    [persist, toast]
  );

  const deleteDish = useCallback(
    (id: string) => {
      persist((d) => ({
        ...d,
        menu: d.menu.filter((m) => m.id !== id),
      }));
      fireAndForgetApi(`/api/menu/${id}`, 'DELETE');
      toast('Dish deleted');
    },
    [persist, toast]
  );

  const importMenuCsv = useCallback(
    (text: string): { imported: number; skipped: number; error?: string } => {
      const rows: string[][] = [];
      let cur = '';
      let row: string[] = [];
      let q = false;
      const s = text.replace(/^\ufeff/, '');
      for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (q) {
          if (c === '"' && s[i + 1] === '"') {
            cur += '"';
            i++;
          } else if (c === '"') {
            q = false;
          } else {
            cur += c;
          }
        } else if (c === '"') {
          q = true;
        } else if (c === ',') {
          row.push(cur);
          cur = '';
        } else if (c === '\n' || c === '\r') {
          if (c === '\r' && s[i + 1] === '\n') i++;
          row.push(cur);
          cur = '';
          if (row.some((x) => x.trim())) rows.push(row);
          row = [];
        } else {
          cur += c;
        }
      }
      row.push(cur);
      if (row.some((x) => x.trim())) rows.push(row);
      if (rows.length < 2) {
        return { imported: 0, skipped: 0, error: 'The CSV has no rows' };
      }

      const header = rows
        .shift()!
        .map((x) => x.trim().toLowerCase().replace(/[^a-z]/g, ''));
      const ix = (names: string[]) => header.findIndex((x) => names.includes(x));
      const iN = ix(['name', 'itemname', 'dish']);
      const iC = ix(['category', 'cat']);
      const iP = ix(['price', 'pricerupee', 'rate']);
      const iT = ix(['gst', 'tax', 'taxpercent']);
      const iV = ix(['veg', 'type']);
      const iD = ix(['description', 'desc']);
      if (iN < 0 || iP < 0) {
        return {
          imported: 0,
          skipped: 0,
          error: 'CSV needs at least Name and Price columns',
        };
      }

      let imported = 0;
      let skipped = 0;
      const syncedItems: MenuItem[] = [];

      persist((d) => {
        const menu = [...d.menu];
        for (const r of rows) {
          const name = (r[iN] || '').trim();
          const price = Number(String(r[iP] || '').replace(/[^\d.]/g, ''));
          if (!name || !price) {
            skipped++;
            continue;
          }
          const cat = ((iC >= 0 && r[iC]) || 'Main Course').trim() || 'Main Course';
          const veg =
            iV >= 0
              ? !/^(n|no|non|nonveg|non-veg|0)$/i.test((r[iV] || 'y').trim())
              : true;
          const tax =
            iT >= 0 && r[iT] !== ''
              ? Number(r[iT]) || 0
              : d.settings.defaultTax;
          const desc = iD >= 0 ? (r[iD] || '').trim() : '';
          const exIdx = menu.findIndex(
            (m) => m.name.toLowerCase() === name.toLowerCase()
          );
          if (exIdx >= 0) {
            const updatedItem = { ...menu[exIdx], name, cat, price, tax, veg, desc };
            menu[exIdx] = updatedItem;
            syncedItems.push(updatedItem);
          } else {
            const newItem: MenuItem = {
              id: uid('m'),
              name,
              cat,
              price,
              tax,
              veg,
              desc,
              available: true,
              emoji: CAT_EMOJI[cat] || '🍽️',
              photo: '',
              recipe: [],
            };
            menu.push(newItem);
            syncedItems.push(newItem);
          }
          imported++;
        }
        return { ...d, menu };
      });

      setTimeout(() => {
        if (syncedItems.length) {
          fireAndForgetApi('/api/menu', 'POST', { items: syncedItems });
        }
      }, 0);

      toast(
        `${imported} dishes imported${skipped ? ` · ${skipped} rows skipped` : ''}`
      );
      return { imported, skipped };
    },
    [persist, toast]
  );

  const saveInventoryItem = useCallback(
    (payload: Omit<InventoryItem, 'id'>, id?: string) => {
      let saved: InventoryItem | null = null;
      persist((d) => ({
        ...d,
        inventory: id
          ? d.inventory.map((i) => {
              if (i.id !== id) return i;
              saved = { ...i, ...payload };
              return saved;
            })
          : (() => {
              saved = { id: uid('i'), ...payload };
              return [...d.inventory, saved];
            })(),
      }));
      setTimeout(() => {
        if (saved) {
          fireAndForgetApi('/api/sync', 'POST', {
            entity: 'inventory',
            op: 'upsert',
            item: saved,
          });
        }
      }, 0);
      toast('Stock item saved');
    },
    [persist, toast]
  );

  const deleteInventoryItem = useCallback(
    (id: string) => {
      persist((d) => ({
        ...d,
        inventory: d.inventory.filter((i) => i.id !== id),
      }));
      fireAndForgetApi('/api/sync', 'POST', {
        entity: 'inventory',
        op: 'delete',
        id,
      });
      toast('Stock item deleted');
    },
    [persist, toast]
  );

  const restockInventory = useCallback(
    (id: string, addedQty: number) => {
      if (!(addedQty > 0)) return;
      let savedItem: InventoryItem | null = null;
      let savedLog: StockLogEntry | null = null;
      persist((d) => {
        let updatedName = '';
        let updatedQty = 0;
        let updatedUnit = '';
        const inventory = d.inventory.map((i) => {
          if (i.id !== id) return i;
          updatedName = i.name;
          updatedQty = r2(i.qty + addedQty);
          updatedUnit = i.unit;
          savedItem = { ...i, qty: updatedQty };
          return savedItem;
        });
        savedLog = {
          at: Date.now(),
          inv: id,
          name: updatedName,
          change: addedQty,
          unit: updatedUnit,
          reason: `Restock by ${user?.name || 'Staff'}`,
        };
        const stockLog = [savedLog, ...d.stockLog].slice(0, 300);
        toast(`${updatedName} now ${updatedQty} ${updatedUnit}`);
        return { ...d, inventory, stockLog };
      });
      setTimeout(() => {
        if (savedItem) {
          fireAndForgetApi('/api/sync', 'POST', {
            entity: 'inventory',
            op: 'upsert',
            item: savedItem,
            log: savedLog ?? undefined,
          });
        }
      }, 0);
    },
    [persist, toast, user?.name]
  );

  const saveCustomer = useCallback(
    (
      payload: Pick<Customer, 'name' | 'phone' | 'email' | 'address' | 'note'>,
      id?: string
    ) => {
      let saved: Customer | null = null;
      persist((d) => ({
        ...d,
        customers: id
          ? d.customers.map((c) => {
              if (c.id !== id) return c;
              saved = { ...c, ...payload };
              return saved;
            })
          : (() => {
              saved = {
                id: uid('c'),
                visits: 0,
                spend: 0,
                points: 0,
                last: 0,
                ...payload,
              };
              return [...d.customers, saved];
            })(),
      }));
      setTimeout(() => {
        if (saved) {
          fireAndForgetApi('/api/sync', 'POST', {
            entity: 'customer',
            op: 'upsert',
            item: saved,
          });
        }
      }, 0);
      toast('Customer saved');
    },
    [persist, toast]
  );

  const deleteCustomer = useCallback(
    (id: string) => {
      persist((d) => ({
        ...d,
        customers: d.customers.filter((c) => c.id !== id),
      }));
      fireAndForgetApi('/api/sync', 'POST', {
        entity: 'customer',
        op: 'delete',
        id,
      });
      toast('Customer deleted');
    },
    [persist, toast]
  );

  const saveEmployee = useCallback(
    (payload: Omit<Employee, 'id' | 'joined'>, id?: string) => {
      let saved: Employee | null = null;
      persist((d) => ({
        ...d,
        employees: id
          ? d.employees.map((e) => {
              if (e.id !== id) return e;
              saved = { ...e, ...payload };
              return saved;
            })
          : (() => {
              saved = { id: uid('e'), joined: todayKey(), ...payload };
              return [...d.employees, saved];
            })(),
      }));
      setTimeout(() => {
        if (saved) {
          fireAndForgetApi('/api/sync', 'POST', {
            entity: 'employee',
            op: 'upsert',
            item: saved,
          });
        }
      }, 0);
      toast('Staff saved');
    },
    [persist, toast]
  );

  const deleteEmployee = useCallback(
    (id: string) => {
      persist((d) => ({
        ...d,
        employees: d.employees.filter((e) => e.id !== id),
      }));
      fireAndForgetApi('/api/sync', 'POST', {
        entity: 'employee',
        op: 'delete',
        id,
      });
      toast('Staff deleted');
    },
    [persist, toast]
  );

  const markAttendance = useCallback(
    (empId: string, day: string, code: AttendanceCode) => {
      persist((d) => ({
        ...d,
        att: {
          ...d.att,
          [day]: { ...(d.att[day] || {}), [empId]: code },
        },
      }));
      fireAndForgetApi('/api/sync', 'POST', {
        entity: 'attendance',
        op: 'upsert',
        entries: [{ day, emp_id: empId, status: code }],
      });
    },
    [persist]
  );

  const markAllPresent = useCallback(
    (day: string) => {
      let entries: Array<{ day: string; emp_id: string; status: AttendanceCode }> =
        [];
      persist((d) => {
        const dayMap: Record<string, AttendanceCode> = { ...(d.att[day] || {}) };
        entries = d.employees.map((e) => {
          dayMap[e.id] = 'P';
          return { day, emp_id: e.id, status: 'P' as AttendanceCode };
        });
        return { ...d, att: { ...d.att, [day]: dayMap } };
      });
      setTimeout(() => {
        if (entries.length) {
          fireAndForgetApi('/api/sync', 'POST', {
            entity: 'attendance',
            op: 'upsert',
            entries,
          });
        }
      }, 0);
    },
    [persist]
  );

  const addTask = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const newTask = {
        id: uid('k'),
        text: clean,
        done: false,
        by: user?.name || 'Staff',
      };
      persist((d) => ({
        ...d,
        tasks: [newTask, ...d.tasks],
      }));
      fireAndForgetApi('/api/sync', 'POST', {
        entity: 'task',
        op: 'upsert',
        item: newTask,
      });
    },
    [persist, user?.name]
  );

  const toggleTask = useCallback(
    (id: string) => {
      let updated: RestroData['tasks'][number] | null = null;
      persist((d) => ({
        ...d,
        tasks: d.tasks.map((t) => {
          if (t.id !== id) return t;
          updated = { ...t, done: !t.done };
          return updated;
        }),
      }));
      setTimeout(() => {
        if (updated) {
          fireAndForgetApi('/api/sync', 'POST', {
            entity: 'task',
            op: 'upsert',
            item: updated,
          });
        }
      }, 0);
    },
    [persist]
  );

  const deleteTask = useCallback(
    (id: string) => {
      persist((d) => ({
        ...d,
        tasks: d.tasks.filter((t) => t.id !== id),
      }));
      fireAndForgetApi('/api/sync', 'POST', {
        entity: 'task',
        op: 'delete',
        id,
      });
    },
    [persist]
  );

  const saveProfile = useCallback(
    (profile: RestaurantProfile) => {
      persist((d) => ({ ...d, profile }));
      fireAndForgetApi('/api/sync', 'POST', {
        entity: 'restaurant',
        op: 'update',
        patch: { profile },
      });
      toast('Profile saved');
    },
    [persist, toast]
  );

  const saveSettings = useCallback(
    (settings: AppSettings) => {
      persist((d) => ({ ...d, settings }));
      fireAndForgetApi('/api/sync', 'POST', {
        entity: 'restaurant',
        op: 'update',
        patch: { settings },
      });
      toast('Settings saved');
    },
    [persist, toast]
  );

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      let nextSettings: AppSettings | null = null;
      persist((d) => {
        nextSettings = { ...d.settings, theme };
        return { ...d, settings: nextSettings };
      });
      setTimeout(() => {
        if (nextSettings) {
          fireAndForgetApi('/api/sync', 'POST', {
            entity: 'restaurant',
            op: 'update',
            patch: { settings: nextSettings },
          });
        }
      }, 0);
    },
    [persist]
  );

  const setShowPins = useCallback(
    (showPins: boolean) => {
      let nextSettings: AppSettings | null = null;
      persist((d) => {
        nextSettings = { ...d.settings, showPins };
        return { ...d, settings: nextSettings };
      });
      setTimeout(() => {
        if (nextSettings) {
          void fetch('/api/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              entity: 'restaurant',
              op: 'update',
              patch: { settings: nextSettings },
            }),
          })
            .then(async (res) => {
              if (!res.ok) {
                const result = (await res.json()) as { error?: string };
                toast(result.error || 'Could not save PIN visibility settings.');
              }
            })
            .catch(() => {
              toast('PIN visibility was saved on this device only; server sync failed.');
            });
        }
      }, 0);
    },
    [persist, toast]
  );

  const saveUser = useCallback(
    (
      payload: { name: string; role: Role; pin: string },
      id?: string
    ): string | null => {
      if (!/^\d{4}$/.test(payload.pin)) {
        return 'PIN must be exactly 4 digits';
      }
      if (data.users.some((u) => u.pin === payload.pin && u.id !== id)) {
        return 'Another user already has this PIN';
      }
      let saved: StaffUser | null = null;
      persist((d) => ({
        ...d,
        users: id
          ? d.users.map((u) => {
              if (u.id !== id) return u;
              saved = { ...u, ...payload };
              return saved;
            })
          : (() => {
              saved = { id: uid('u'), active: true, ...payload };
              return [...d.users, saved];
            })(),
      }));
      setTimeout(() => {
        if (saved) {
          fireAndForgetApi('/api/sync', 'POST', {
            entity: 'user',
            op: 'upsert',
            item: saved,
          });
        }
      }, 0);
      toast('User saved');
      return null;
    },
    [data.users, persist, toast]
  );

  const deleteUser = useCallback(
    (id: string): string | null => {
      const target = data.users.find((u) => u.id === id);
      if (!target) return null;
      if (
        target.id === user?.id ||
        (data.users.filter((u) => u.role === 'Admin').length < 2 &&
          target.role === 'Admin')
      ) {
        return 'You cannot delete this user';
      }
      persist((d) => ({
        ...d,
        users: d.users.filter((u) => u.id !== id),
      }));
      fireAndForgetApi('/api/sync', 'POST', {
        entity: 'user',
        op: 'delete',
        id,
      });
      toast('User deleted');
      return null;
    },
    [data.users, persist, toast, user?.id]
  );

  const toggleUserActive = useCallback(
    (id: string, active: boolean) => {
      if (id === user?.id && !active) {
        toast('You cannot disable your own account');
        return;
      }
      let updated: StaffUser | null = null;
      persist((d) => ({
        ...d,
        users: d.users.map((u) => {
          if (u.id !== id) return u;
          updated = { ...u, active };
          return updated;
        }),
      }));
      setTimeout(() => {
        if (updated) {
          fireAndForgetApi('/api/sync', 'POST', {
            entity: 'user',
            op: 'upsert',
            item: updated,
          });
        }
      }, 0);
    },
    [persist, toast, user?.id]
  );

  const toggleRolePerm = useCallback(
    (role: Role, perm: PermKey, enabled: boolean) => {
      let nextRoles: RestroData['roles'] | null = null;
      persist((d) => {
        const cur = d.roles[role] || [];
        const next = enabled
          ? cur.includes(perm)
            ? cur
            : [...cur, perm]
          : cur.filter((x) => x !== perm);
        nextRoles = { ...d.roles, [role]: next };
        return { ...d, roles: nextRoles };
      });
      setTimeout(() => {
        if (nextRoles) {
          fireAndForgetApi('/api/sync', 'POST', {
            entity: 'restaurant',
            op: 'update',
            patch: { roles: nextRoles },
          });
        }
      }, 0);
    },
    [persist]
  );

  const clearSampleData = useCallback(() => {
    persist((d) => {
      const openOrders = d.orders.filter((o) => o.status === 'Open');
      return {
        ...d,
        orders: openOrders,
        bills: [],
        kots: d.kots.filter((k) => openOrders.some((o) => o.id === k.orderId)),
        customers: [],
        stockLog: [],
        notifs: [],
        seq: { ...d.seq, bill: 0 },
        sample: false,
      };
    });
    fireAndForgetApi('/api/state', 'POST', { action: 'clear_sample' });
    toast('Sample data cleared');
  }, [persist, toast]);

  const resetDemoData = useCallback(() => {
    const seeded = createSeedData();
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(seeded));
    } catch {
      // ignore
    }
    setData(seeded);
    setPos(createEmptyPosDraft());
    fireAndForgetApi('/api/state', 'POST', { action: 'seed', data: seeded });
    toast('Demo data restored');
  }, [toast]);

  const restoreBackup = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText) as RestroData;
        if (parsed.v !== 3 || !Array.isArray(parsed.menu)) return false;
        localStorage.setItem(DATA_KEY, JSON.stringify(parsed));
        setData(parsed);
        setUserId(null);
        localStorage.removeItem(SESSION_KEY);
        fireAndForgetApi('/api/state', 'POST', { action: 'sync', data: parsed });
        toast('Backup restored. Sign in again.');
        return true;
      } catch {
        toast('That file is not a RestroSoft backup');
        return false;
      }
    },
    [toast]
  );

  const value: RestroContextValue = {
    ready,
    data,
    user,
    view,
    pos,
    online,
    backendMode,
    isNative,
    toastMsg,
    receiptBillId,
    draftBill,
    setView,
    setPos,
    setReceiptBillId,
    setDraftBill,
    toast,
    canGoBack,
    goBack,
    can,
    firstAllowedView,
    signIn,
    signOut,
    readAllNotifs,
    openOrderInPos,
    startOrderOnTable,
    addDishToPos,
    changePosQty,
    updatePosItemNote,
    setPosOrderType,
    selectPosTable,
    clearPos,
    sendKotFromPos,
    generateDraftBill,
    settlePosBill,
    cancelOrder,
    advanceKot,
    toggleTableReserve,
    saveTable,
    deleteTable,
    placeGuestQrOrder,
    toggleDishAvailable,
    saveDish,
    deleteDish,
    importMenuCsv,
    saveInventoryItem,
    deleteInventoryItem,
    restockInventory,
    saveCustomer,
    deleteCustomer,
    saveEmployee,
    deleteEmployee,
    markAttendance,
    markAllPresent,
    addTask,
    toggleTask,
    deleteTask,
    saveProfile,
    saveSettings,
    setTheme,
    setShowPins,
    saveUser,
    deleteUser,
    toggleUserActive,
    toggleRolePerm,
    clearSampleData,
    resetDemoData,
    restoreBackup,
  };

  return (
    <RestroContext.Provider value={value}>{children}</RestroContext.Provider>
  );
}

export function useRestro(): RestroContextValue {
  const ctx = useContext(RestroContext);
  if (!ctx) throw new Error('useRestro must be used inside RestroProvider');
  return ctx;
}
