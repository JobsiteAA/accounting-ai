-- ============================================================
-- Accounts Payable
-- Run in Supabase SQL Editor after the previous 4 migrations.
-- ============================================================

-- ─────────────────────────────────────────────
-- ENUMS
-- ─────────────────────────────────────────────
create type bill_status as enum (
  'Draft',
  'Approved',
  'Scheduled',
  'Partial',
  'Paid',
  'Overdue',
  'Voided'
);

create type payment_method as enum (
  'Check',
  'ACH',
  'Wire',
  'Credit Card',
  'Cash'
);

create type vendor_category as enum (
  'Materials',
  'Labor',
  'Equipment',
  'Subcontractor',
  'Overhead',
  'Utilities',
  'Insurance',
  'Other'
);

-- ─────────────────────────────────────────────
-- VENDORS
-- ─────────────────────────────────────────────
create table public.vendors (
  id               uuid primary key default uuid_generate_v4(),
  name             text not null,
  email            text,
  phone            text,
  address          text,
  payment_terms    integer not null default 30, -- Net days (15/30/60/90)
  category         vendor_category not null default 'Other',
  tax_id           text,                        -- EIN / SSN for 1099
  notes            text,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index vendors_name_idx on public.vendors(name);
create trigger set_vendors_updated_at
  before update on public.vendors
  for each row execute procedure public.set_updated_at();

-- ─────────────────────────────────────────────
-- BILLS (vendor invoices / AP)
-- ─────────────────────────────────────────────
create table public.bills (
  id               uuid primary key default uuid_generate_v4(),
  bill_number      text not null unique,

  -- Parties
  vendor_id        uuid not null references public.vendors(id) on delete restrict,
  vendor_name      text not null,               -- denormalized for display
  job_id           uuid references public.jobs(id) on delete set null,

  -- Classification
  status           bill_status not null default 'Draft',
  category         vendor_category not null default 'Other',
  reference_number text,                        -- vendor's own invoice number

  -- Financials
  issue_date       date not null default current_date,
  due_date         date not null,
  subtotal         numeric(12,2) not null default 0,
  tax_rate         numeric(5,4) not null default 0,
  tax_amount       numeric(12,2) not null default 0,
  total            numeric(12,2) not null default 0,
  amount_paid      numeric(12,2) not null default 0,
  amount_due       numeric(12,2) generated always as (total - amount_paid) stored,

  -- Document
  pdf_url          text,
  notes            text,

  created_by       uuid references public.profiles(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index bills_vendor_idx   on public.bills(vendor_id);
create index bills_job_idx      on public.bills(job_id);
create index bills_status_idx   on public.bills(status);
create index bills_due_date_idx on public.bills(due_date);

create trigger set_bills_updated_at
  before update on public.bills
  for each row execute procedure public.set_updated_at();

-- ─────────────────────────────────────────────
-- BILL LINE ITEMS
-- ─────────────────────────────────────────────
create table public.bill_line_items (
  id          uuid primary key default uuid_generate_v4(),
  bill_id     uuid not null references public.bills(id) on delete cascade,
  description text not null,
  quantity    numeric(10,3) not null default 1,
  unit_price  numeric(12,2) not null default 0,
  total       numeric(12,2) generated always as (quantity * unit_price) stored,
  sort_order  integer not null default 0
);

-- Trigger: recalculate bill subtotal/tax/total when line items change
create or replace function public.recalculate_bill_totals()
returns trigger language plpgsql as $$
declare
  v_subtotal numeric;
  v_tax_rate numeric;
begin
  select coalesce(sum(li.total), 0), b.tax_rate
  into v_subtotal, v_tax_rate
  from public.bill_line_items li
  join public.bills b on b.id = li.bill_id
  where li.bill_id = coalesce(new.bill_id, old.bill_id)
  group by b.tax_rate;

  update public.bills set
    subtotal   = coalesce(v_subtotal, 0),
    tax_amount = round(coalesce(v_subtotal, 0) * coalesce(v_tax_rate, 0), 2),
    total      = round(coalesce(v_subtotal, 0) * (1 + coalesce(v_tax_rate, 0)), 2),
    updated_at = now()
  where id = coalesce(new.bill_id, old.bill_id);

  return new;
end;
$$;

create trigger bill_line_items_recalc
  after insert or update or delete on public.bill_line_items
  for each row execute procedure public.recalculate_bill_totals();

-- ─────────────────────────────────────────────
-- BILL PAYMENTS
-- ─────────────────────────────────────────────
create table public.bill_payments (
  id           uuid primary key default uuid_generate_v4(),
  bill_id      uuid not null references public.bills(id) on delete cascade,
  payment_date date not null default current_date,
  amount       numeric(12,2) not null,
  method       payment_method not null default 'ACH',
  reference    text,                           -- check number / ACH ref / wire ref
  notes        text,
  created_by   uuid references public.profiles(id),
  created_at   timestamptz not null default now()
);

create index bill_payments_bill_idx on public.bill_payments(bill_id);

-- Trigger: update amount_paid on bill and flip status to Partial / Paid
create or replace function public.on_bill_payment_change()
returns trigger language plpgsql as $$
declare
  v_bill_id  uuid;
  v_paid     numeric;
  v_total    numeric;
  v_status   bill_status;
begin
  v_bill_id := coalesce(new.bill_id, old.bill_id);

  select coalesce(sum(bp.amount), 0), b.total
  into v_paid, v_total
  from public.bill_payments bp
  join public.bills b on b.id = bp.bill_id
  where bp.bill_id = v_bill_id
  group by b.total;

  v_paid  := coalesce(v_paid, 0);
  v_total := coalesce(v_total, 0);

  if v_paid >= v_total and v_total > 0 then
    v_status := 'Paid';
  elsif v_paid > 0 then
    v_status := 'Partial';
  else
    v_status := 'Approved';
  end if;

  update public.bills set
    amount_paid = v_paid,
    status = v_status,
    updated_at = now()
  where id = v_bill_id;

  return new;
end;
$$;

create trigger bill_payment_insert_update
  after insert or update on public.bill_payments
  for each row execute procedure public.on_bill_payment_change();

create trigger bill_payment_delete
  after delete on public.bill_payments
  for each row execute procedure public.on_bill_payment_change();

-- ─────────────────────────────────────────────
-- BILL NUMBER SEQUENCE (BIL-YYYY-NNNN)
-- ─────────────────────────────────────────────
create sequence if not exists bill_number_seq start 1;

create or replace function public.generate_bill_number()
returns trigger language plpgsql as $$
begin
  if new.bill_number is null or new.bill_number = '' then
    new.bill_number := 'BIL-' || to_char(now(), 'YYYY') || '-' ||
                       lpad(nextval('bill_number_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

create trigger bill_number_gen
  before insert on public.bills
  for each row execute procedure public.generate_bill_number();

-- ─────────────────────────────────────────────
-- AUTO-OVERDUE
-- Call via scheduled job or on-demand
-- ─────────────────────────────────────────────
create or replace function public.mark_overdue_bills()
returns integer language plpgsql security definer as $$
declare v_count integer;
begin
  update public.bills
  set status = 'Overdue', updated_at = now()
  where status in ('Approved', 'Scheduled', 'Partial')
    and due_date < current_date;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- ─────────────────────────────────────────────
-- WORKFLOW TRIGGERS
-- ─────────────────────────────────────────────
create or replace function public.on_bill_status_change()
returns trigger language plpgsql security definer as $$
begin
  if old.status is distinct from new.status then
    insert into public.activity_feed (type, title, description, entity_id)
    values (
      'invoice',
      'Bill ' || new.status,
      new.bill_number || ' (' || new.vendor_name || ') → ' || new.status,
      new.id
    );

    if new.status = 'Paid' then
      perform public.notify_all(
        'invoice_paid',
        'Bill Paid: ' || new.bill_number,
        new.vendor_name || ' bill paid — $' || to_char(new.total, 'FM999,999,990.00'),
        new.id, 'bill'
      );
    end if;

    if new.status = 'Overdue' then
      perform public.notify_role('Admin', 'invoice_overdue',
        'Bill Overdue: ' || new.bill_number,
        new.vendor_name || ' — $' || to_char(new.amount_due, 'FM999,999,990.00') || ' overdue',
        new.id, 'bill');
      perform public.notify_role('Accountant', 'invoice_overdue',
        'Bill Overdue: ' || new.bill_number,
        new.vendor_name || ' — $' || to_char(new.amount_due, 'FM999,999,990.00') || ' overdue',
        new.id, 'bill');
    end if;
  end if;
  return new;
end;
$$;

create trigger bill_status_change_trigger
  after update on public.bills
  for each row execute procedure public.on_bill_status_change();

create or replace function public.on_bill_created()
returns trigger language plpgsql security definer as $$
begin
  insert into public.activity_feed (type, title, description, entity_id)
  values (
    'invoice',
    'Bill Created',
    new.bill_number || ' from ' || new.vendor_name ||
      ' — $' || to_char(new.total, 'FM999,999,990.00'),
    new.id
  );

  perform public.notify_role('Accountant', 'invoice_sent',
    'New Bill: ' || new.bill_number,
    new.vendor_name || ' — $' || to_char(new.total, 'FM999,999,990.00') ||
      ' due ' || to_char(new.due_date, 'Mon DD, YYYY'),
    new.id, 'bill');

  return new;
end;
$$;

create trigger bill_created_trigger
  after insert on public.bills
  for each row execute procedure public.on_bill_created();

-- ─────────────────────────────────────────────
-- RLS POLICIES
-- ─────────────────────────────────────────────
alter table public.vendors enable row level security;
alter table public.bills enable row level security;
alter table public.bill_line_items enable row level security;
alter table public.bill_payments enable row level security;

-- Vendors: all authenticated can view; Admin+Accountant can modify
create policy "vendors_select" on public.vendors for select using (auth.role() = 'authenticated');
create policy "vendors_insert" on public.vendors for insert with check (
  (select role from public.profiles where id = auth.uid()) in ('Admin', 'Accountant')
);
create policy "vendors_update" on public.vendors for update using (
  (select role from public.profiles where id = auth.uid()) in ('Admin', 'Accountant')
);
create policy "vendors_delete" on public.vendors for delete using (
  (select role from public.profiles where id = auth.uid()) = 'Admin'
);

-- Bills
create policy "bills_select" on public.bills for select using (auth.role() = 'authenticated');
create policy "bills_insert" on public.bills for insert with check (
  (select role from public.profiles where id = auth.uid()) in ('Admin', 'Accountant')
);
create policy "bills_update" on public.bills for update using (
  (select role from public.profiles where id = auth.uid()) in ('Admin', 'Accountant')
);
create policy "bills_delete" on public.bills for delete using (
  (select role from public.profiles where id = auth.uid()) = 'Admin'
);

-- Bill line items
create policy "bill_line_items_select" on public.bill_line_items for select using (auth.role() = 'authenticated');
create policy "bill_line_items_insert" on public.bill_line_items for insert with check (
  (select role from public.profiles where id = auth.uid()) in ('Admin', 'Accountant')
);
create policy "bill_line_items_update" on public.bill_line_items for update using (
  (select role from public.profiles where id = auth.uid()) in ('Admin', 'Accountant')
);
create policy "bill_line_items_delete" on public.bill_line_items for delete using (
  (select role from public.profiles where id = auth.uid()) in ('Admin', 'Accountant')
);

-- Bill payments
create policy "bill_payments_select" on public.bill_payments for select using (auth.role() = 'authenticated');
create policy "bill_payments_insert" on public.bill_payments for insert with check (
  (select role from public.profiles where id = auth.uid()) in ('Admin', 'Accountant')
);
create policy "bill_payments_delete" on public.bill_payments for delete using (
  (select role from public.profiles where id = auth.uid()) = 'Admin'
);

-- ─────────────────────────────────────────────
-- REALTIME
-- ─────────────────────────────────────────────
alter publication supabase_realtime add table public.bills;
alter publication supabase_realtime add table public.bill_payments;

-- ─────────────────────────────────────────────
-- SEED DATA
-- ─────────────────────────────────────────────

-- Vendors
insert into public.vendors (id, name, email, phone, address, payment_terms, category, tax_id) values
  ('a1000000-0000-0000-0000-000000000001', 'Acme Supply Co.',       'billing@acmesupply.com',   '(213) 555-0101', '1200 Industrial Way, Los Angeles, CA 90001',  30, 'Materials',    '82-1234567'),
  ('a1000000-0000-0000-0000-000000000002', 'Atlas Electric Supply', 'ap@atlaselectric.com',     '(602) 555-0202', '450 Commerce Park, Phoenix, AZ 85001',        30, 'Materials',    '83-2345678'),
  ('a1000000-0000-0000-0000-000000000003', 'Premier Equipment LLC', 'invoices@premierequip.com','(303) 555-0303', '8800 Machinery Blvd, Denver, CO 80201',       60, 'Equipment',    '84-3456789'),
  ('a1000000-0000-0000-0000-000000000004', 'Pacific Concrete Inc.', 'billing@pacoconcrete.com', '(206) 555-0404', '2200 Harbor Rd, Seattle, WA 98101',           15, 'Subcontractor','85-4567890'),
  ('a1000000-0000-0000-0000-000000000005', 'National Safety Gear',  'orders@natsafety.com',     '(512) 555-0505', '900 Safety Dr, Austin, TX 73301',             30, 'Materials',    '86-5678901'),
  ('a1000000-0000-0000-0000-000000000006', 'Citywide Rentals',      'billing@citywiderent.com', '(312) 555-0606', '333 Equipment Ave, Chicago, IL 60601',        30, 'Equipment',    '87-6789012'),
  ('a1000000-0000-0000-0000-000000000007', 'SteelPro Fabricators',  'ap@steelpro.com',          '(305) 555-0707', '7700 Metal Row, Miami, FL 33101',             45, 'Materials',    '88-7890123'),
  ('a1000000-0000-0000-0000-000000000008', 'Western Insurance LLC', 'billing@westernins.com',   '(503) 555-0808', '100 Policy Ln, Portland, OR 97201',           30, 'Insurance',    '89-8901234');

-- Bills (insert without bill_number so trigger auto-generates; job_id left null for seed)
insert into public.bills (
  vendor_id, vendor_name, status, category, reference_number,
  issue_date, due_date, subtotal, tax_rate, tax_amount, total, amount_paid, notes
) values
(
  'a1000000-0000-0000-0000-000000000001', 'Acme Supply Co.',
  'Paid', 'Materials', 'ACME-2025-8821',
  '2025-01-05', '2025-02-04',
  42500.00, 0, 0, 42500.00, 42500.00,
  'Conduit, wire and fittings for electrical rewire Phase 1'
),
(
  'a1000000-0000-0000-0000-000000000002', 'Atlas Electric Supply',
  'Approved', 'Materials', 'AES-105432',
  '2025-02-10', '2025-03-12',
  18750.00, 0, 0, 18750.00, 0,
  null
),
(
  'a1000000-0000-0000-0000-000000000003', 'Premier Equipment LLC',
  'Overdue', 'Equipment', 'PEQ-20250115',
  '2025-01-15', '2025-02-14',
  9600.00, 0, 0, 9600.00, 0,
  'Scissor lift rental — 3 weeks'
),
(
  'a1000000-0000-0000-0000-000000000004', 'Pacific Concrete Inc.',
  'Partial', 'Subcontractor', 'PCI-3310',
  '2025-02-20', '2025-03-07',
  87500.00, 0, 0, 87500.00, 25000.00,
  'Foundation pour — progress payment'
),
(
  'a1000000-0000-0000-0000-000000000005', 'National Safety Gear',
  'Draft', 'Materials', null,
  '2025-03-01', '2025-03-31',
  3250.00, 0.085, 276.25, 3526.25, 0,
  'PPE restock order'
),
(
  'a1000000-0000-0000-0000-000000000006', 'Citywide Rentals',
  'Scheduled', 'Equipment', 'CWR-7721',
  '2025-03-05', '2025-04-04',
  14400.00, 0, 0, 14400.00, 0,
  'Generator and compressor — 4 week rental'
),
(
  'a1000000-0000-0000-0000-000000000007', 'SteelPro Fabricators',
  'Approved', 'Materials', 'SP-2025-441',
  '2025-03-10', '2025-04-24',
  62000.00, 0, 0, 62000.00, 0,
  'Structural steel beams and connections'
),
(
  'a1000000-0000-0000-0000-000000000008', 'Western Insurance LLC',
  'Paid', 'Insurance', 'WI-2025-Q1',
  '2025-01-01', '2025-01-31',
  8500.00, 0, 0, 8500.00, 8500.00,
  'Q1 2025 general liability premium'
);
