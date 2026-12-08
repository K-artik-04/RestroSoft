import type { NavKey, OrderType, PermKey, Role } from '@/types/restro';

export const DEFAULT_KOT_ETA_MINUTES: Record<OrderType, number> = {
  'Dine-in': 20,
  Takeaway: 20,
  Delivery: 25,
};

export interface NavItem {
  k: NavKey;
  t: string;
  g: 'Main menu' | 'Management tools';
}

export const NAV_ITEMS: NavItem[] = [
  { k: 'dashboard', t: 'Dashboard', g: 'Main menu' },
  { k: 'pos', t: 'POS Billing', g: 'Main menu' },
  { k: 'orders', t: 'Orders', g: 'Main menu' },
  { k: 'kot', t: 'Kitchen / KOT', g: 'Main menu' },
  { k: 'tables', t: 'Tables & QR', g: 'Main menu' },
  { k: 'menu', t: 'Food Menu', g: 'Main menu' },
  { k: 'inventory', t: 'Inventory', g: 'Main menu' },
  { k: 'customers', t: 'Customers', g: 'Main menu' },
  { k: 'employees', t: 'Staff & Attendance', g: 'Main menu' },
  { k: 'reports', t: 'Reports', g: 'Main menu' },
  { k: 'command', t: 'Command Center', g: 'Management tools' },
  { k: 'profile', t: 'Restaurant Profile', g: 'Management tools' },
  { k: 'settings', t: 'Settings', g: 'Management tools' },
  { k: 'permissions', t: 'Users & Permissions', g: 'Management tools' },
];

export const ROLES: Role[] = ['Admin', 'Manager', 'Cashier', 'Waiter', 'Kitchen'];

export const PERMS: Array<[PermKey, string]> = [
  ...NAV_ITEMS.map((n): [PermKey, string] => [n.k, n.t]),
  ['settle', 'Settle bills & take payment'],
  ['cancel', 'Cancel orders'],
];

export const CAT_HUE: Record<string, number> = {
  Starters: 18,
  'Main Course': 32,
  Breads: 44,
  Rice: 88,
  'South Indian': 150,
  Chinese: 0,
  Desserts: 330,
  Beverages: 192,
};

export const CAT_EMOJI: Record<string, string> = {
  Starters: '🍢',
  'Main Course': '🍛',
  Breads: '🫓',
  Rice: '🍚',
  'South Indian': '🥞',
  Chinese: '🍜',
  Desserts: '🍮',
  Beverages: '🥤',
};
