-- ============================================================
-- Lien Waiver Tracking
-- Run in Supabase SQL Editor after the previous 3 migrations.
-- ============================================================

-- ─────────────────────────────────────────────
-- ENUMS
-- ─────────────────────────────────────────────
create type waiver_type as enum (
  'Conditional Progress',
  'Unconditional Progress',
  'Conditional Final',
  'Unconditional Final'
);

create type waiver_status as enum (
  'Requested',
  'Sent',
  'Signed',
  'Expired',
  'Voided'
);

-- ─────────────────────────────────────────────
-- WAIVERS TABLE
-- ─────────────────────────────────────────────
create table public.waivers (
  id                  uuid primary key default uuid_generate_v4(),
  waiver_number       text not null unique,

  -- Type & status
  type                waiver_type not null,
  status              waiver_status not null default 'Requested',

  -- Relationships
  job_id              uuid references public.jobs(id) on delete set null,
  invoice_id          uuid references public.invoices(id) on delete set null,
  contractor_id       uuid references public.contractors(id) on delete set null,

  -- Parties
  claimant_name       text not null,          -- contractor / claimant
  owner_name          text not null,          -- property owner / client
  property_address    text,                   -- job site address

  -- Financials (tied to AR)
  through_date        date not null,          -- work performed through this date
  payment_amount      numeric(12,2) not null, -- amount being paid / waived
  exceptions          text,                  -- any claims NOT being waived

  -- Lifecycle dates
  requested_date      date not null default current_date,
  sent_date           date,
  signed_date         date,
  expiry_date         date,                  -- null = no expiry

  -- Document
  document_url        text,                  -- Supabase Storage URL of signed PDF

  notes               text,
  created_by          uuid references public.profiles(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- Indexes
create index waivers_job_idx        on public.waivers(job_id);
create index waivers_invoice_idx    on public.waivers(invoice_id);
create index waivers_contractor_idx on public.waivers(contractor_id);
create index waivers_status_idx     on public.waivers(status);
create index waivers_expiry_idx     on public.waivers(expiry_date) where expiry_date is not null;

-- Auto-update timestamp
create trigger set_waivers_updated_at
  before update on public.waivers
  for each row execute procedure public.set_updated_at();

-- ─────────────────────────────────────────────
-- WAIVER NUMBER SEQUENCE
-- Auto-generate waiver numbers like WVR-2025-0001
-- ─────────────────────────────────────────────
create sequence if not exists waiver_number_seq start 1;

create or replace function public.generate_waiver_number()
returns trigger language plpgsql as $$
begin
  if new.waiver_number is null or new.waiver_number = '' then
    new.waiver_number := 'WVR-' || to_char(now(), 'YYYY') || '-' ||
                         lpad(nextval('waiver_number_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

create trigger waiver_number_gen
  before insert on public.waivers
  for each row execute procedure public.generate_waiver_number();

-- ─────────────────────────────────────────────
-- AUTO-EXPIRE WAIVERS PAST THEIR EXPIRY DATE
-- Call this via a scheduled job or on-demand
-- ─────────────────────────────────────────────
create or replace function public.expire_overdue_waivers()
returns integer language plpgsql security definer as $$
declare
  v_count integer;
begin
  update public.waivers
  set status = 'Expired', updated_at = now()
  where status in ('Requested', 'Sent')
    and expiry_date is not null
    and expiry_date < current_date;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- ─────────────────────────────────────────────
-- WORKFLOW TRIGGERS — auto-notifications
-- ─────────────────────────────────────────────
create or replace function public.on_waiver_status_change()
returns trigger language plpgsql security definer as $$
begin
  -- Activity feed entry on any status change
  if old.status is distinct from new.status then
    insert into public.activity_feed (type, title, description, entity_id)
    values (
      'job',
      'Waiver ' || new.status,
      new.waiver_number || ' (' || new.type || ') — ' || new.claimant_name || ' → ' || new.status,
      new.id
    );
  end if;

  -- Notify when waiver is signed
  if new.status = 'Signed' and old.status != 'Signed' then
    perform public.notify_all(
      'invoice_paid',   -- reusing closest type
      'Waiver Signed: ' || new.waiver_number,
      new.claimant_name || ' signed ' || new.type || ' waiver for $' ||
        to_char(new.payment_amount, 'FM999,999,990.00'),
      new.id,
      'waiver'
    );
  end if;

  -- Notify Admin + Accountant when waiver expires
  if new.status = 'Expired' and old.status != 'Expired' then
    perform public.notify_role(
      'Admin', 'invoice_overdue',
      'Waiver Expired: ' || new.waiver_number,
      new.type || ' waiver for ' || new.claimant_name || ' has expired',
      new.id, 'waiver'
    );
    perform public.notify_role(
      'Accountant', 'invoice_overdue',
      'Waiver Expired: ' || new.waiver_number,
      new.type || ' waiver for ' || new.claimant_name || ' has expired',
      new.id, 'waiver'
    );
  end if;

  return new;
end;
$$;

create trigger waiver_status_change_trigger
  after update on public.waivers
  for each row execute procedure public.on_waiver_status_change();

-- Also fire activity when a new waiver is requested
create or replace function public.on_waiver_created()
returns trigger language plpgsql security definer as $$
begin
  insert into public.activity_feed (type, title, description, entity_id)
  values (
    'job',
    'Waiver Requested',
    new.waiver_number || ' — ' || new.type || ' for ' || new.claimant_name ||
      ' ($' || to_char(new.payment_amount, 'FM999,999,990.00') || ')',
    new.id
  );

  perform public.notify_role(
    'Accountant', 'job_created',
    'New Waiver Requested',
    new.waiver_number || ' from ' || new.claimant_name ||
      ' for $' || to_char(new.payment_amount, 'FM999,999,990.00'),
    new.id, 'waiver'
  );

  return new;
end;
$$;

create trigger waiver_created_trigger
  after insert on public.waivers
  for each row execute procedure public.on_waiver_created();

-- ─────────────────────────────────────────────
-- RLS POLICIES
-- ─────────────────────────────────────────────
alter table public.waivers enable row level security;

-- All authenticated users can view waivers
create policy "waivers_select" on public.waivers
  for select using (auth.role() = 'authenticated');

-- Admin and Accountant can create waivers
create policy "waivers_insert" on public.waivers
  for insert with check (
    (select role from public.profiles where id = auth.uid()) in ('Admin', 'Accountant')
  );

-- Admin and Accountant can update waivers
create policy "waivers_update" on public.waivers
  for update using (
    (select role from public.profiles where id = auth.uid()) in ('Admin', 'Accountant')
  );

-- Only Admin can delete
create policy "waivers_delete" on public.waivers
  for delete using (
    (select role from public.profiles where id = auth.uid()) = 'Admin'
  );

-- ─────────────────────────────────────────────
-- REALTIME
-- ─────────────────────────────────────────────
alter publication supabase_realtime add table public.waivers;

-- ─────────────────────────────────────────────
-- SAMPLE SEED DATA
-- Run after creating jobs, contractors, invoices
-- ─────────────────────────────────────────────
-- Note: job_id, invoice_id, contractor_id left null — link to real records via the app
insert into public.waivers (
  waiver_number, type, status,
  claimant_name, owner_name, property_address,
  through_date, payment_amount, requested_date, sent_date, signed_date, expiry_date, notes
) values
(
  'WVR-2025-0001', 'Conditional Progress', 'Signed',
  'James Smith', 'Hartwell Construction', '4200 Commerce Blvd, Los Angeles, CA',
  '2025-03-15', 30400.00,
  '2025-03-01', '2025-03-03', '2025-03-10', '2025-09-10',
  'Progress payment for electrical rewire Phase 1'
),
(
  'WVR-2025-0002', 'Unconditional Progress', 'Sent',
  'Robert Johnson', 'Metro Infrastructure', '8100 Industrial Pkwy, Phoenix, AZ',
  '2025-02-28', 46200.00,
  '2025-02-15', '2025-02-18', null, '2025-08-18',
  null
),
(
  'WVR-2025-0003', 'Conditional Final', 'Requested',
  'Michael Wilson', 'Pacific Contractors', '555 Business Center Dr, Seattle, WA',
  '2025-01-31', 215000.00,
  '2025-03-20', null, null, '2025-09-20',
  'Final payment waiver — awaiting client signature'
),
(
  'WVR-2025-0004', 'Unconditional Final', 'Expired',
  'Michael Wilson', 'Frontier Group', '1200 Bay Vista Rd, Miami, FL',
  '2025-03-15', 151000.00,
  '2025-01-10', '2025-01-12', null, '2025-03-01',
  'Expired — needs to be re-issued'
),
(
  'WVR-2025-0005', 'Conditional Progress', 'Signed',
  'David Brown', 'Apex Solutions', '3300 Tech Campus Blvd, Portland, OR',
  '2025-03-31', 88000.00,
  '2025-03-25', '2025-03-26', '2025-04-02', '2025-10-02',
  null
);
