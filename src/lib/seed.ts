import {
  buildBillObject,
  dkey,
  sumBy,
  uid,
} from '@/lib/billing';
import { DEFAULT_KOT_ETA_MINUTES, PERMS } from '@/lib/constants';
import type {
  AttendanceCode,
  Bill,
  Customer,
  Employee,
  InventoryItem,
  KotStatus,
  KotTicket,
  MenuItem,
  Order,
  OrderItem,
  OrderSource,
  OrderType,
  PaymentMode,
  RestaurantTable,
  RestroData,
  Role,
  StaffUser,
} from '@/types/restro';

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeedData(): RestroData {
  const R = mulberry32(20261203);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(R() * arr.length)];
  const now = Date.now();

  const seq = { order: 1000, kot: 500, bill: 0 };

  const settings = {
    gstMode: 'Exclusive' as const,
    defaultTax: 5,
    serviceCharge: 0,
    invoicePrefix: 'INV',
    roundOff: true,
    theme: 'dark' as const,
    footer: 'We look forward to serving you again.',
    showPins: false,
    kotEtaMinutes: { ...DEFAULT_KOT_ETA_MINUTES },
  };

  const profile = {
    rname: 'The Spice Route',
    rtype: 'Restaurant',
    rtag: 'Restaurant • Dine-in • Takeaway • Delivery',
    rweb: 'www.thespiceroute.in',
    raddress: '12, Abu Lane, Near Clock Tower',
    rcity: 'Meerut',
    rstate: 'Uttar Pradesh',
    rpin: '250001',
    rgst: '09ABCDE1234F1Z5',
    rfssai: '12726001000123',
    ropen: '11:00',
    rclose: '23:00',
    oname: 'Rohit Verma',
    omobile: '9876543210',
    owhatsapp: '9876543210',
    oemail: 'rohit@spiceroute.in',
    odesig: 'Owner',
    bupi: 'spiceroute@okaxis',
    bholder: 'The Spice Route',
    bbank: 'Axis Bank',
    baccount: '',
    bifsc: '',
    splan: 'Professional',
    sstatus: 'Trial',
    logo: '',
    ownerPhoto: '',
  };

  const rawInv: Array<[string, string, number, string, number, number, string]> = [
    ['Paneer', 'Dairy', 12, 'Kg', 4, 380, 'Fresh Foods Dairy'],
    ['Chicken', 'Meat', 15, 'Kg', 5, 240, 'Royal Poultry'],
    ['Butter', 'Dairy', 6, 'Kg', 2, 520, 'Fresh Foods Dairy'],
    ['Cooking Oil', 'Grocery', 18, 'Litre', 6, 150, 'City Traders'],
    ['Basmati Rice', 'Grocery', 40, 'Kg', 10, 95, 'City Traders'],
    ['Wheat Flour', 'Grocery', 35, 'Kg', 10, 38, 'City Traders'],
    ['Milk', 'Dairy', 25, 'Litre', 8, 58, 'Fresh Foods Dairy'],
    ['Mixed Vegetables', 'Produce', 20, 'Kg', 6, 60, 'Mandi Fresh'],
    ['Black Lentils', 'Grocery', 10, 'Kg', 3, 140, 'City Traders'],
    ['Noodles', 'Grocery', 1.8, 'Kg', 2, 120, 'City Traders'],
    ['Potatoes', 'Produce', 22, 'Kg', 6, 25, 'Mandi Fresh'],
    ['Lemons', 'Produce', 14, 'Piece', 20, 4, 'Mandi Fresh'],
    ['Sugar', 'Grocery', 15, 'Kg', 4, 44, 'City Traders'],
    ['Soda Bottles', 'Beverages', 48, 'Piece', 24, 15, 'Cool Drinks Co.'],
  ];

  const inventory: InventoryItem[] = rawInv.map((x, i) => ({
    id: `i${i + 1}`,
    name: x[0],
    cat: x[1],
    qty: x[2],
    unit: x[3],
    reorder: x[4],
    cost: x[5],
    supplier: x[6],
  }));

  const invId = (name: string) =>
    inventory.find((x) => x.name === name)?.id ?? '';

  const rawMenu: Array<
    [string, string, number, number, string, string, Array<[string, number]>]
  > = [
    [
      'Paneer Tikka',
      'Starters',
      280,
      1,
      '🍢',
      'Smoky cottage cheese cubes from the tandoor',
      [
        ['Paneer', 0.15],
        ['Cooking Oil', 0.02],
      ],
    ],
    [
      'Veg Spring Roll',
      'Starters',
      180,
      1,
      '🥟',
      'Crisp rolls stuffed with vegetables',
      [
        ['Mixed Vegetables', 0.1],
        ['Wheat Flour', 0.05],
        ['Cooking Oil', 0.05],
      ],
    ],
    [
      'Chicken Tikka',
      'Starters',
      340,
      0,
      '🍗',
      'Boneless chicken in yoghurt marinade',
      [
        ['Chicken', 0.2],
        ['Cooking Oil', 0.02],
      ],
    ],
    [
      'Hara Bhara Kebab',
      'Starters',
      220,
      1,
      '🥙',
      'Spinach and pea patties',
      [
        ['Mixed Vegetables', 0.15],
        ['Potatoes', 0.1],
      ],
    ],
    [
      'Paneer Butter Masala',
      'Main Course',
      320,
      1,
      '🍛',
      'Paneer in rich tomato butter gravy',
      [
        ['Paneer', 0.2],
        ['Butter', 0.03],
        ['Milk', 0.05],
      ],
    ],
    [
      'Dal Makhani',
      'Main Course',
      240,
      1,
      '🥘',
      'Black lentils slow cooked overnight',
      [
        ['Black Lentils', 0.1],
        ['Butter', 0.03],
      ],
    ],
    [
      'Butter Chicken',
      'Main Course',
      380,
      0,
      '🍲',
      'Tandoori chicken in makhani gravy',
      [
        ['Chicken', 0.25],
        ['Butter', 0.04],
      ],
    ],
    [
      'Kadhai Paneer',
      'Main Course',
      300,
      1,
      '🫕',
      'Paneer tossed with peppers and spices',
      [
        ['Paneer', 0.2],
        ['Mixed Vegetables', 0.1],
      ],
    ],
    [
      'Butter Naan',
      'Breads',
      50,
      1,
      '🫓',
      'Soft tandoori naan with butter',
      [
        ['Wheat Flour', 0.08],
        ['Butter', 0.01],
      ],
    ],
    [
      'Tandoori Roti',
      'Breads',
      30,
      1,
      '🫓',
      'Whole wheat roti from the tandoor',
      [['Wheat Flour', 0.07]],
    ],
    [
      'Garlic Naan',
      'Breads',
      70,
      1,
      '🧄',
      'Naan topped with garlic and coriander',
      [
        ['Wheat Flour', 0.08],
        ['Butter', 0.01],
      ],
    ],
    [
      'Veg Biryani',
      'Rice',
      220,
      1,
      '🍚',
      'Aromatic basmati with vegetables',
      [
        ['Basmati Rice', 0.15],
        ['Mixed Vegetables', 0.1],
      ],
    ],
    [
      'Chicken Biryani',
      'Rice',
      300,
      0,
      '🍛',
      'Dum biryani with tender chicken',
      [
        ['Basmati Rice', 0.15],
        ['Chicken', 0.2],
      ],
    ],
    [
      'Jeera Rice',
      'Rice',
      160,
      1,
      '🍚',
      'Basmati tempered with cumin',
      [['Basmati Rice', 0.15]],
    ],
    [
      'Masala Dosa',
      'South Indian',
      140,
      1,
      '🥞',
      'Crisp dosa with potato masala',
      [
        ['Basmati Rice', 0.1],
        ['Potatoes', 0.1],
      ],
    ],
    [
      'Idli Sambar',
      'South Indian',
      100,
      1,
      '🍘',
      'Steamed idli with sambar and chutney',
      [
        ['Basmati Rice', 0.1],
        ['Black Lentils', 0.05],
      ],
    ],
    [
      'Hakka Noodles',
      'Chinese',
      190,
      1,
      '🍜',
      'Wok-tossed noodles with vegetables',
      [
        ['Noodles', 0.15],
        ['Mixed Vegetables', 0.1],
      ],
    ],
    [
      'Veg Manchurian',
      'Chinese',
      210,
      1,
      '🥡',
      'Vegetable balls in Manchurian sauce',
      [
        ['Mixed Vegetables', 0.15],
        ['Wheat Flour', 0.05],
      ],
    ],
    [
      'Gulab Jamun',
      'Desserts',
      90,
      1,
      '🍮',
      'Two warm syrup-soaked dumplings',
      [
        ['Milk', 0.1],
        ['Sugar', 0.05],
      ],
    ],
    [
      'Ice Cream Sundae',
      'Desserts',
      150,
      1,
      '🍨',
      'Vanilla, chocolate sauce and nuts',
      [
        ['Milk', 0.1],
        ['Sugar', 0.03],
      ],
    ],
    [
      'Fresh Lime Soda',
      'Beverages',
      80,
      1,
      '🍋',
      'Sweet or salted',
      [
        ['Lemons', 1],
        ['Soda Bottles', 1],
      ],
    ],
    [
      'Masala Chai',
      'Beverages',
      40,
      1,
      '☕',
      'Ginger and cardamom tea',
      [
        ['Milk', 0.1],
        ['Sugar', 0.01],
      ],
    ],
    [
      'Cold Coffee',
      'Beverages',
      130,
      1,
      '🧋',
      'Blended with ice cream',
      [
        ['Milk', 0.2],
        ['Sugar', 0.02],
      ],
    ],
    [
      'Mango Lassi',
      'Beverages',
      110,
      1,
      '🥭',
      'Thick yoghurt and mango',
      [
        ['Milk', 0.2],
        ['Sugar', 0.02],
      ],
    ],
  ];

  const menu: MenuItem[] = rawMenu.map((m, i) => ({
    id: `m${i + 1}`,
    name: m[0],
    cat: m[1],
    price: m[2],
    tax: 5,
    veg: Boolean(m[3]),
    emoji: m[4],
    desc: m[5],
    available: m[0] !== 'Ice Cream Sundae',
    photo: '',
    recipe: m[6].map((r) => ({ inv: invId(r[0]), qty: r[1] })),
  }));

  const secs = [
    'Indoor',
    'Indoor',
    'Indoor',
    'Indoor',
    'Family',
    'Family',
    'Family',
    'Outdoor',
    'Outdoor',
    'Outdoor',
    'AC Hall',
    'AC Hall',
  ];
  const caps = [2, 4, 4, 6, 6, 8, 4, 2, 4, 4, 4, 6];
  const tables: RestaurantTable[] = secs.map((s, i) => ({
    id: `t${i + 1}`,
    name: `T${i + 1}`,
    capacity: caps[i],
    section: s,
    status: i === 3 ? 'Reserved' : 'Available',
  }));

  const rawUsers: Array<[string, Role, string]> = [
    ['Rohit Verma', 'Admin', '1111'],
    ['Priya Nair', 'Manager', '2222'],
    ['Sunil Kumar', 'Cashier', '3333'],
    ['Rahul Singh', 'Waiter', '4444'],
    ['Chef Imran', 'Kitchen', '5555'],
  ];
  const users: StaffUser[] = rawUsers.map((u, i) => ({
    id: `u${i + 1}`,
    name: u[0],
    role: u[1],
    pin: u[2],
    active: true,
  }));

  const roles: Record<Role, RestroData['roles'][Role]> = {
    Admin: PERMS.map((p) => p[0]),
    Manager: PERMS.map((p) => p[0]).filter((k) => k !== 'permissions'),
    Cashier: [
      'dashboard',
      'pos',
      'orders',
      'kot',
      'tables',
      'customers',
      'reports',
      'settle',
    ],
    Waiter: ['pos', 'orders', 'kot', 'tables'],
    Kitchen: ['kot'],
  };

  const rawCust: Array<[string, string]> = [
    ['Aman Sharma', '9876500011'],
    ['Neha Gupta', '9876500012'],
    ['Vikram Rana', '9876500013'],
    ['Pooja Jain', '9876500014'],
    ['Arjun Mehta', '9876500015'],
    ['Sana Khan', '9876500016'],
    ['Karan Tyagi', '9876500017'],
    ['Ritu Bansal', '9876500018'],
  ];
  const customers: Customer[] = rawCust.map((c, i) => ({
    id: `c${i + 1}`,
    name: c[0],
    phone: c[1],
    email: '',
    address: 'Meerut',
    visits: 0,
    spend: 0,
    points: 0,
    last: 0,
    note: '',
  }));

  const rawEmps: Array<
    [string, string, string, 'Morning' | 'Evening' | 'Full Day', number]
  > = [
    ['Rahul Singh', 'Waiter', '9876501001', 'Morning', 14000],
    ['Anita Devi', 'Waiter', '9876501002', 'Evening', 13000],
    ['Priya Nair', 'Manager', '9876501003', 'Full Day', 32000],
    ['Sunil Kumar', 'Cashier', '9876501004', 'Full Day', 18000],
    ['Chef Imran', 'Head Chef', '9876501005', 'Full Day', 35000],
    ['Deepak Yadav', 'Cook', '9876501006', 'Morning', 17000],
    ['Vikas Pal', 'Helper', '9876501007', 'Evening', 11000],
  ];
  const employees: Employee[] = rawEmps.map((e, i) => ({
    id: `e${i + 1}`,
    name: e[0],
    role: e[1],
    phone: e[2],
    shift: e[3],
    salary: e[4],
    joined: `2025-0${1 + (i % 8)}-10`,
  }));

  const att: Record<string, Record<string, AttendanceCode>> = {};
  const st = new Date();
  st.setHours(0, 0, 0, 0);
  for (let k = 0; k <= st.getDate() - 1; k++) {
    const day = new Date(st.getTime() - k * 86400000);
    const key = dkey(day);
    att[key] = {};
    for (const e of employees) {
      const r = R();
      att[key][e.id] =
        k === 0
          ? e.id === 'e7'
            ? 'A'
            : 'P'
          : r < 0.86
            ? 'P'
            : r < 0.93
              ? 'L'
              : r < 0.97
                ? 'H'
                : 'A';
    }
    if (k === 0) delete att[key].e2;
  }

  const orders: Order[] = [];
  const kots: KotTicket[] = [];
  const bills: Bill[] = [];

  const avail = menu.filter((m) => m.available);
  const weightMap: Record<string, number> = {
    'Butter Naan': 6,
    'Tandoori Roti': 4,
    'Masala Chai': 3,
    'Paneer Butter Masala': 3,
    'Dal Makhani': 3,
    'Butter Chicken': 3,
    'Veg Biryani': 2,
    'Chicken Biryani': 3,
    'Fresh Lime Soda': 3,
  };
  const weights = avail.map((m) => weightMap[m.name] ?? 1);
  const wsum = sumBy(weights, (w) => w);
  const wpick = () => {
    let r = R() * wsum;
    for (let i = 0; i < avail.length; i++) {
      r -= weights[i];
      if (r <= 0) return avail[i];
    }
    return avail[0];
  };

  const mk: number[] = [];
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  for (let k = 13; k >= 0; k--) {
    const base = midnight.getTime() - k * 86400000;
    const dow = new Date(base).getDay();
    const n =
      k === 0
        ? Math.max(
            6,
            Math.min(14, Math.floor(((now - base) / 3600000) * 1.3))
          )
        : 16 + Math.floor(R() * 10) + (dow === 0 || dow === 6 ? 9 : 0);
    for (let j = 0; j < n; j++) {
      const at =
        k === 0
          ? Math.max(
              base + 60000,
              now - 60000 - R() * Math.min(now - base, 6 * 3600000)
            )
          : base + (11.5 + R() * 11) * 3600000;
      mk.push(at);
    }
  }
  mk.sort((a, b) => a - b);

  for (const at of mk) {
    const lines: OrderItem[] = [];
    const cnt = 1 + Math.floor(R() * 4);
    for (let j = 0; j < cnt; j++) {
      const m = wpick();
      const ex = lines.find((l) => l.mid === m.id);
      if (ex) ex.qty++;
      else
        lines.push({
          mid: m.id,
          name: m.name,
          price: m.price,
          tax: m.tax,
          veg: m.veg,
          qty:
            m.name.includes('Naan') || m.name.includes('Roti')
              ? 2 + Math.floor(R() * 3)
              : 1,
          sent: 0,
        });
    }
    lines.forEach((l) => {
      l.sent = l.qty;
    });
    const r = R();
    const mode: PaymentMode =
      r < 0.4 ? 'Cash' : r < 0.8 ? 'UPI' : r < 0.97 ? 'Card' : 'Complimentary';
    const type: OrderType =
      R() < 0.75 ? 'Dine-in' : R() < 0.6 ? 'Takeaway' : 'Delivery';
    const t = type === 'Dine-in' ? pick(tables) : null;
    const cust = R() < 0.38 ? pick(customers) : null;
    const disc = R() < 0.1 ? 10 : 0;
    const o: Order = {
      id: uid('o'),
      no: ++seq.order,
      status: 'Billed',
      source: 'POS',
      type,
      tableId: t ? t.id : '',
      customer: cust ? cust.name : '',
      phone: cust ? cust.phone : '',
      items: lines,
      discType: '%',
      discVal: disc,
      at: at - 25 * 60000,
      by: pick(['Rahul Singh', 'Anita Devi', 'Sunil Kumar']),
    };
    const b = buildBillObject({
      order: o,
      mode,
      settings,
      tables,
      billNoNumber: ++seq.bill,
      at,
      by: 'Sunil Kumar',
    });
    o.billId = b.id;
    orders.push(o);
    bills.push(b);
    if (cust) {
      cust.visits++;
      cust.spend += b.paid;
      cust.points += Math.floor(b.paid / 100);
      cust.last = at;
    }
  }

  const openSpecs: Array<
    [
      string | null,
      Array<[string, number]>,
      KotStatus,
      number,
      OrderSource,
      string,
    ]
  > = [
    [
      'T2',
      [
        ['Paneer Tikka', 1],
        ['Butter Naan', 4],
        ['Dal Makhani', 1],
      ],
      'Preparing',
      18,
      'POS',
      '',
    ],
    [
      'T5',
      [
        ['Chicken Biryani', 2],
        ['Fresh Lime Soda', 2],
      ],
      'New',
      4,
      'POS',
      '',
    ],
    [
      'T7',
      [
        ['Masala Dosa', 2],
        ['Masala Chai', 2],
      ],
      'Ready',
      25,
      'POS',
      'Vikram Rana',
    ],
    [
      'T10',
      [
        ['Hakka Noodles', 1],
        ['Veg Manchurian', 1],
      ],
      'New',
      2,
      'QR',
      '',
    ],
    [
      null,
      [
        ['Veg Biryani', 1],
        ['Gulab Jamun', 2],
      ],
      'Preparing',
      9,
      'POS',
      'Neha Gupta',
    ],
  ];

  for (const [tn, its, ks, m, src, cname] of openSpecs) {
    const t = tn ? tables.find((x) => x.name === tn) ?? null : null;
    const items: OrderItem[] = its.map(([n, q]) => {
      const x = menu.find((mi) => mi.name === n)!;
      return {
        mid: x.id,
        name: x.name,
        price: x.price,
        tax: x.tax,
        veg: x.veg,
        qty: q,
        sent: q,
        note: '',
      };
    });
    const cust = customers.find((c) => c.name === cname);
    const o: Order = {
      id: uid('o'),
      no: ++seq.order,
      status: 'Open',
      source: src,
      type: t ? 'Dine-in' : 'Takeaway',
      tableId: t ? t.id : '',
      customer: cname,
      phone: cust ? cust.phone : '',
      items,
      discType: '%',
      discVal: 0,
      at: now - m * 60000,
      by: src === 'QR' ? 'QR Menu' : 'Rahul Singh',
    };
    orders.push(o);
    const kotAt = now - m * 60000;
    kots.push({
      id: uid('k'),
      no: ++seq.kot,
      orderId: o.id,
      orderNo: o.no,
      table: t ? t.name : 'Takeaway',
      orderType: o.type,
      items: items.map((i) => ({ name: i.name, qty: i.qty, note: '' })),
      status: ks,
      at: kotAt,
      promisedAt:
        kotAt + DEFAULT_KOT_ETA_MINUTES[o.type] * 60 * 1000,
      source: src,
    });
  }

  orders.sort((a, b) => b.at - a.at);
  bills.sort((a, b) => b.at - a.at);
  kots.sort((a, b) => b.at - a.at);

  return {
    v: 3,
    seq,
    sample: true,
    settings,
    profile,
    inventory,
    menu,
    tables,
    users,
    roles,
    customers,
    employees,
    att,
    orders,
    kots,
    bills,
    stockLog: [],
    notifs: [
      {
        id: uid('n'),
        type: 'qr',
        text: 'New QR order from table T10',
        at: now - 2 * 60000,
        read: false,
      },
    ],
    tasks: [
      {
        id: 'k1',
        text: 'Check gas cylinder stock before dinner rush',
        done: false,
        by: 'Priya Nair',
      },
      {
        id: 'k2',
        text: 'Call Mandi Fresh for lemons and vegetables',
        done: false,
        by: 'Rohit Verma',
      },
      {
        id: 'k3',
        text: 'Deep clean the tandoor',
        done: true,
        by: 'Chef Imran',
      },
    ],
  };
}
