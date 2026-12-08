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

create index if not exists idx_kots_status_promised_at
  on public.kot_tickets (status, promised_at);
