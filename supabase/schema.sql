-- RestroSoft PostgreSQL Schema for Supabase
-- Run this inside Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)

create table if not exists public.restaurants (
  id text primary key default 'default',
  seq jsonb not null default '{"order": 1000, "kot": 500, "bill": 0}'::jsonb,
  sample boolean not null default false,
  profile jsonb not null default '{}'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  roles jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.staff_users (
  id text primary key,
  name text not null,
  role text not null check (role in ('Admin', 'Manager', 'Cashier', 'Waiter', 'Kitchen')),
  pin text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_tables (
  id text primary key,
  name text not null unique,
  capacity integer not null default 4,
  section text not null default 'Indoor',
  status text not null default 'Available' check (status in ('Available', 'Reserved')),
  created_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id text primary key,
  name text not null,
  cat text not null,
  price numeric(10, 2) not null default 0,
  tax numeric(5, 2) not null default 5,
  veg boolean not null default true,
  emoji text not null default '',
  description text not null default '',
  available boolean not null default true,
  photo text not null default '',
  recipe jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_items (
  id text primary key,
  name text not null,
  cat text not null default 'Grocery',
  qty numeric(12, 3) not null default 0,
  unit text not null default 'Kg',
  reorder numeric(12, 3) not null default 0,
  cost numeric(10, 2) not null default 0,
  supplier text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.stock_logs (
  id bigserial primary key,
  at bigint not null,
  inv_id text not null,
  name text not null,
  change numeric(12, 3) not null,
  unit text not null,
  reason text not null
);

create table if not exists public.customers (
  id text primary key,
  name text not null,
  phone text not null,
  email text not null default '',
  address text not null default '',
  visits integer not null default 0,
  spend numeric(12, 2) not null default 0,
  points integer not null default 0,
  last_visit bigint not null default 0,
  note text not null default ''
);

create table if not exists public.employees (
  id text primary key,
  name text not null,
  role text not null,
  phone text not null default '',
  shift text not null default 'Morning',
  salary numeric(10, 2) not null default 0,
  joined text not null
);

create table if not exists public.attendance (
  day text not null,
  emp_id text not null,
  status text not null check (status in ('P', 'A', 'L', 'H')),
  primary key (day, emp_id)
);

create table if not exists public.orders (
  id text primary key,
  no integer not null,
  status text not null check (status in ('Open', 'Billed', 'Cancelled')),
  source text not null check (source in ('POS', 'QR')),
  type text not null check (type in ('Dine-in', 'Takeaway', 'Delivery')),
  table_id text not null default '',
  customer text not null default '',
  phone text not null default '',
  items jsonb not null default '[]'::jsonb,
  disc_type text not null default '%',
  disc_val numeric(10, 2) not null default 0,
  at bigint not null,
  by text not null default '',
  bill_id text
);

create index if not exists idx_orders_status_at on public.orders (status, at desc);

create table if not exists public.kot_tickets (
  id text primary key,
  no integer not null,
  order_id text not null,
  order_no integer not null,
  table_label text not null,
  order_type text not null default 'Dine-in',
  items jsonb not null default '[]'::jsonb,
  status text not null check (status in ('New', 'Preparing', 'Ready', 'Served')),
  at bigint not null,
  promised_at bigint not null default ((extract(epoch from now()) * 1000)::bigint + 1200000),
  source text not null check (source in ('POS', 'QR'))
);

alter table public.kot_tickets add column if not exists order_type text;
alter table public.kot_tickets add column if not exists promised_at bigint;

update public.kot_tickets k
set
  order_type = coalesce(
    k.order_type,
    (select o.type from public.orders o where o.id = k.order_id),
    case
      when lower(k.table_label) = 'takeaway' then 'Takeaway'
      when lower(k.table_label) = 'delivery' then 'Delivery'
      else 'Dine-in'
    end
  ),
  promised_at = coalesce(
    k.promised_at,
    k.at + (
      case coalesce(
        k.order_type,
        (select o.type from public.orders o where o.id = k.order_id),
        case
          when lower(k.table_label) = 'takeaway' then 'Takeaway'
          when lower(k.table_label) = 'delivery' then 'Delivery'
          else 'Dine-in'
        end
      )
        when 'Delivery' then 25
        else 20
      end * 60000
    )
  )
where k.order_type is null or k.promised_at is null;

alter table public.kot_tickets alter column order_type set default 'Dine-in';
alter table public.kot_tickets alter column order_type set not null;
alter table public.kot_tickets
  alter column promised_at set default ((extract(epoch from now()) * 1000)::bigint + 1200000);
alter table public.kot_tickets alter column promised_at set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'kot_tickets_order_type_check'
      and conrelid = 'public.kot_tickets'::regclass
  ) then
    alter table public.kot_tickets
      add constraint kot_tickets_order_type_check
      check (order_type in ('Dine-in', 'Takeaway', 'Delivery'));
  end if;
end $$;

create index if not exists idx_kots_status_at on public.kot_tickets (status, at desc);
create index if not exists idx_kots_status_promised_at on public.kot_tickets (status, promised_at);

create table if not exists public.bills (
  id text primary key,
  no text not null,
  order_id text not null,
  order_no integer not null,
  type text not null,
  table_name text not null default '',
  waiter text not null default '',
  customer text not null default '',
  phone text not null default '',
  items jsonb not null default '[]'::jsonb,
  disc_type text not null default '%',
  disc_val numeric(10, 2) not null default 0,
  mode text not null,
  paid numeric(10, 2) not null default 0,
  gross numeric(10, 2) not null default 0,
  disc numeric(10, 2) not null default 0,
  taxable numeric(10, 2) not null default 0,
  svc_pct numeric(5, 2) not null default 0,
  svc numeric(10, 2) not null default 0,
  tax numeric(10, 2) not null default 0,
  cgst numeric(10, 2) not null default 0,
  sgst numeric(10, 2) not null default 0,
  by_rate jsonb not null default '{}'::jsonb,
  round numeric(10, 2) not null default 0,
  total numeric(10, 2) not null default 0,
  qty integer not null default 0,
  tender numeric(10, 2),
  at bigint not null,
  by text not null default ''
);

create index if not exists idx_bills_at on public.bills (at desc);

create table if not exists public.team_tasks (
  id text primary key,
  text text not null,
  done boolean not null default false,
  by text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key,
  type text not null,
  text text not null,
  at bigint not null,
  read boolean not null default false
);

grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
alter default privileges in schema public
  grant all privileges on tables to service_role;
alter default privileges in schema public
  grant all privileges on sequences to service_role;

-- Enable Row Level Security (API routes use Service Role Key; anon read/realtime enabled for live sync)
alter table public.restaurants enable row level security;
alter table public.staff_users enable row level security;
alter table public.restaurant_tables enable row level security;
alter table public.menu_items enable row level security;
alter table public.inventory_items enable row level security;
alter table public.stock_logs enable row level security;
alter table public.customers enable row level security;
alter table public.employees enable row level security;
alter table public.attendance enable row level security;
alter table public.orders enable row level security;
alter table public.kot_tickets enable row level security;
alter table public.bills enable row level security;
alter table public.team_tasks enable row level security;
alter table public.notifications enable row level security;

-- Public read policy for live guest QR menu & realtime broadcasts (adjust for strict multi-tenant auth later)
do $$
declare
  tbl text;
begin
  for tbl in select unnest(array[
    'restaurants', 'restaurant_tables', 'menu_items', 'orders', 'kot_tickets', 'bills', 'notifications'
  ]) loop
    execute format('drop policy if exists "Allow anon read %1$s" on public.%1$s', tbl);
    execute format('create policy "Allow anon read %1$s" on public.%1$s for select to anon using (true)', tbl);
  end loop;
end $$;

-- Enable Supabase Realtime on live kitchen/POS/table tables
do $$
begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.kot_tickets;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.restaurant_tables;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.bills;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null;
end $$;
