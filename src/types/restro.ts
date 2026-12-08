export type Role = 'Admin' | 'Manager' | 'Cashier' | 'Waiter' | 'Kitchen';

export type NavKey =
  | 'dashboard'
  | 'pos'
  | 'orders'
  | 'kot'
  | 'tables'
  | 'menu'
  | 'inventory'
  | 'customers'
  | 'employees'
  | 'reports'
  | 'command'
  | 'profile'
  | 'settings'
  | 'permissions';

export type PermKey = NavKey | 'settle' | 'cancel';

export type OrderType = 'Dine-in' | 'Takeaway' | 'Delivery';
export type OrderStatus = 'Open' | 'Billed' | 'Cancelled';
export type OrderSource = 'POS' | 'QR';
export type KotStatus = 'New' | 'Preparing' | 'Ready' | 'Served';
export type TableStatus = 'Available' | 'Occupied' | 'Reserved';
export type PaymentMode = 'Cash' | 'UPI' | 'Card' | 'Complimentary' | 'Unpaid';
export type AttendanceCode = 'P' | 'A' | 'L' | 'H';
export type ThemeMode = 'system' | 'light' | 'dark';
export type GstMode = 'Exclusive' | 'Inclusive' | 'Not Registered';

export interface RecipeIngredient {
  inv: string;
  qty: number;
}

export interface MenuItem {
  id: string;
  name: string;
  cat: string;
  price: number;
  tax: number;
  veg: boolean;
  emoji: string;
  desc: string;
  available: boolean;
  photo: string;
  recipe: RecipeIngredient[];
}

export interface InventoryItem {
  id: string;
  name: string;
  cat: string;
  qty: number;
  unit: string;
  reorder: number;
  cost: number;
  supplier: string;
}

export interface StockLogEntry {
  at: number;
  inv: string;
  name: string;
  change: number;
  unit: string;
  reason: string;
}

export interface RestaurantTable {
  id: string;
  name: string;
  capacity: number;
  section: string;
  status: 'Available' | 'Reserved';
}

export interface StaffUser {
  id: string;
  name: string;
  role: Role;
  pin: string;
  active: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  visits: number;
  spend: number;
  points: number;
  last: number;
  note: string;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  phone: string;
  shift: 'Morning' | 'Evening' | 'Full Day';
  salary: number;
  joined: string;
}

export interface OrderItem {
  mid: string;
  name: string;
  price: number;
  tax: number;
  veg: boolean;
  qty: number;
  sent: number;
  note?: string;
}

export interface Order {
  id: string;
  no: number;
  status: OrderStatus;
  source: OrderSource;
  type: OrderType;
  tableId: string;
  customer: string;
  phone: string;
  items: OrderItem[];
  discType: '%' | '₹';
  discVal: number;
  at: number;
  by: string;
  billId?: string;
}

export interface KotItem {
  name: string;
  qty: number;
  note?: string;
}

export interface KotTicket {
  id: string;
  no: number;
  orderId: string;
  orderNo: number;
  table: string;
  orderType: OrderType;
  items: KotItem[];
  status: KotStatus;
  at: number;
  promisedAt: number;
  source: OrderSource;
}

export interface BillItem {
  mid: string;
  name: string;
  price: number;
  tax: number;
  veg: boolean;
  qty: number;
}

export interface BillCalc {
  gross: number;
  disc: number;
  taxable: number;
  svcPct: number;
  svc: number;
  tax: number;
  cgst: number;
  sgst: number;
  byRate: Record<string, number>;
  round: number;
  total: number;
  qty: number;
}

export interface Bill extends BillCalc {
  id: string;
  no: string;
  orderId: string;
  orderNo: number;
  type: OrderType;
  tableName: string;
  waiter: string;
  customer: string;
  phone: string;
  items: BillItem[];
  discType: '%' | '₹';
  discVal: number;
  mode: PaymentMode;
  paid: number;
  at: number;
  by: string;
  tender?: number;
  draft?: boolean;
}

export interface AppNotification {
  id: string;
  type: 'qr' | 'bill' | 'kot' | 'order' | 'info';
  text: string;
  at: number;
  read: boolean;
}

export interface TeamTask {
  id: string;
  text: string;
  done: boolean;
  by: string;
}

export interface RestaurantProfile {
  rname: string;
  rtype: string;
  rtag: string;
  rweb: string;
  raddress: string;
  rcity: string;
  rstate: string;
  rpin: string;
  rgst: string;
  rfssai: string;
  ropen: string;
  rclose: string;
  oname: string;
  omobile: string;
  owhatsapp: string;
  oemail: string;
  odesig: string;
  bupi: string;
  bholder: string;
  bbank: string;
  baccount: string;
  bifsc: string;
  splan: string;
  sstatus: string;
  logo: string;
  ownerPhoto: string;
}

export interface AppSettings {
  gstMode: GstMode;
  defaultTax: number;
  serviceCharge: number;
  invoicePrefix: string;
  roundOff: boolean;
  theme: ThemeMode;
  footer: string;
  showPins: boolean;
  kotEtaMinutes: Record<OrderType, number>;
}

export interface RestroData {
  v: number;
  seq: { order: number; kot: number; bill: number };
  sample: boolean;
  settings: AppSettings;
  profile: RestaurantProfile;
  inventory: InventoryItem[];
  menu: MenuItem[];
  tables: RestaurantTable[];
  users: StaffUser[];
  roles: Record<Role, PermKey[]>;
  customers: Customer[];
  employees: Employee[];
  att: Record<string, Record<string, AttendanceCode>>;
  orders: Order[];
  kots: KotTicket[];
  bills: Bill[];
  stockLog: StockLogEntry[];
  notifs: AppNotification[];
  tasks: TeamTask[];
}

export interface PosDraft {
  orderId: string | null;
  type: OrderType;
  tableId: string;
  customer: string;
  phone: string;
  items: OrderItem[];
  discType: '%' | '₹';
  discVal: number;
}
