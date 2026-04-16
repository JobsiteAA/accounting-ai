-- ============================================================
-- JobSite Admin & Accounting Platform — Initial Schema
-- Paste this entire file into Supabase SQL Editor and run it.
-- ============================================================

-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";   -- for fast text search

-- ─────────────────────────────────────────────
-- ENUMS
-- ─────────────────────────────────────────────
create type job_status as enum ('Draft', 'Active', 'Completed', 'Invoiced');
create type contractor_status as enum ('Available', 'On Site', 'Unavailable');
create type invoice_status as enum ('Draft', 'Sent', 'Paid', 'Overdue');
create type payroll_status as enum ('Pending', 'Processed', 'Paid');
create type user_role as enum ('Admin', 'Accountant', 'Manager');
create type notification_type as enum (
  'job_created', 'job_status_changed', 'invoice_sent', 'invoice_paid',
  'invoice_overdue', 'payroll_processed', 'contractor_assigned', 'system'
);
create type activity_type as enum ('job', 'invoice', 'payroll', 'contractor');

-- ─────────────────────────────────────────────
-- PROFILES (extends auth.users)
-- ─────────────────────────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null,
  email       text not null,
  role        user_role not null default 'Manager',
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'Manager')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─────────────────────────────────────────────
-- JOBS
-- ─────────────────────────────────────────────
create table public.jobs (
  id              uuid primary key default uuid_generate_v4(),
  title           text not null,
  client          text not null,
  location        text not null,
  status          job_status not null default 'Draft',
  start_date      date,
  end_date        date,
  budget          numeric(12,2) not null default 0,
  spent           numeric(12,2) not null default 0,
  description     text,
  created_by      uuid references public.profiles(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- full-text search index on jobs
create index jobs_search_idx on public.jobs using gin(
  to_tsvector('english', coalesce(title,'') || ' ' || coalesce(client,'') || ' ' || coalesce(location,''))
);

-- ─────────────────────────────────────────────
-- JOB <-> CONTRACTOR pivot
-- ─────────────────────────────────────────────
create table public.job_contractors (
  job_id          uuid not null references public.jobs(id) on delete cascade,
  contractor_id   uuid not null,
  assigned_at     timestamptz not null default now(),
  primary key (job_id, contractor_id)
);

-- ─────────────────────────────────────────────
-- CONTRACTORS
-- ─────────────────────────────────────────────
create table public.contractors (
  id              uuid primary key default uuid_generate_v4(),
  name            text not null,
  email           text,
  phone           text,
  status          contractor_status not null default 'Available',
  hourly_rate     numeric(8,2) not null default 0,
  location        text,
  joined_date     date,
  total_jobs      integer not null default 0,
  rating          numeric(3,1) not null default 5.0,
  avatar_url      text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- contractor skills (normalized)
create table public.contractor_skills (
  id              uuid primary key default uuid_generate_v4(),
  contractor_id   uuid not null references public.contractors(id) on delete cascade,
  skill           text not null,
  is_certification boolean not null default false
);

create index contractor_skills_contractor_idx on public.contractor_skills(contractor_id);

-- ─────────────────────────────────────────────
-- INVOICES
-- ─────────────────────────────────────────────
create table public.invoices (
  id              uuid primary key default uuid_generate_v4(),
  invoice_number  text not null unique,
  job_id          uuid references public.jobs(id) on delete set null,
  client          text not null,
  status          invoice_status not null default 'Draft',
  issue_date      date not null default current_date,
  due_date        date not null,
  subtotal        numeric(12,2) not null default 0,
  tax_rate        numeric(5,4) not null default 0.085,
  tax_amount      numeric(12,2) not null default 0,
  total           numeric(12,2) not null default 0,
  notes           text,
  pdf_url         text,   -- Supabase Storage URL
  created_by      uuid references public.profiles(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.invoice_line_items (
  id              uuid primary key default uuid_generate_v4(),
  invoice_id      uuid not null references public.invoices(id) on delete cascade,
  description     text not null,
  quantity        numeric(10,3) not null default 1,
  unit_price      numeric(12,2) not null default 0,
  total           numeric(12,2) generated always as (quantity * unit_price) stored,
  sort_order      integer not null default 0
);

-- auto-recalculate invoice totals when line items change
create or replace function public.recalculate_invoice_totals()
returns trigger language plpgsql as $$
declare
  v_subtotal numeric;
  v_tax_rate numeric;
begin
  select coalesce(sum(li.total), 0), inv.tax_rate
  into v_subtotal, v_tax_rate
  from public.invoice_line_items li
  join public.invoices inv on inv.id = li.invoice_id
  where li.invoice_id = coalesce(new.invoice_id, old.invoice_id)
  group by inv.tax_rate;

  update public.invoices set
    subtotal   = coalesce(v_subtotal, 0),
    tax_amount = round(coalesce(v_subtotal, 0) * coalesce(v_tax_rate, 0.085), 2),
    total      = round(coalesce(v_subtotal, 0) * (1 + coalesce(v_tax_rate, 0.085)), 2),
    updated_at = now()
  where id = coalesce(new.invoice_id, old.invoice_id);

  return new;
end;
$$;

create trigger invoice_line_items_recalc
  after insert or update or delete on public.invoice_line_items
  for each row execute procedure public.recalculate_invoice_totals();

-- ─────────────────────────────────────────────
-- PAYROLL
-- ─────────────────────────────────────────────
create table public.payroll_entries (
  id              uuid primary key default uuid_generate_v4(),
  contractor_id   uuid not null references public.contractors(id) on delete cascade,
  job_id          uuid references public.jobs(id) on delete set null,
  period          text not null,          -- e.g. "2025-W14"
  hours_worked    numeric(8,2) not null,
  hourly_rate     numeric(8,2) not null,
  gross_pay       numeric(12,2) generated always as (hours_worked * hourly_rate) stored,
  tax_rate        numeric(5,4) not null default 0.25,
  tax_withheld    numeric(12,2) generated always as (round(hours_worked * hourly_rate * tax_rate, 2)) stored,
  net_pay         numeric(12,2) generated always as (round(hours_worked * hourly_rate * (1 - tax_rate), 2)) stored,
  status          payroll_status not null default 'Pending',
  processed_date  date,
  notes           text,
  created_by      uuid references public.profiles(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ─────────────────────────────────────────────
-- ACTIVITY FEED
-- ─────────────────────────────────────────────
create table public.activity_feed (
  id              uuid primary key default uuid_generate_v4(),
  type            activity_type not null,
  title           text not null,
  description     text,
  user_id         uuid references public.profiles(id),
  user_name       text,
  entity_id       uuid,
  created_at      timestamptz not null default now()
);

create index activity_feed_created_idx on public.activity_feed(created_at desc);

-- ─────────────────────────────────────────────
-- NOTIFICATIONS
-- ─────────────────────────────────────────────
create table public.notifications (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  type            notification_type not null,
  title           text not null,
  body            text,
  entity_id       uuid,
  entity_type     text,
  is_read         boolean not null default false,
  created_at      timestamptz not null default now()
);

create index notifications_user_unread_idx on public.notifications(user_id, is_read, created_at desc);

-- Helper: broadcast notification to all users with a given role
create or replace function public.notify_role(
  p_role        user_role,
  p_type        notification_type,
  p_title       text,
  p_body        text default null,
  p_entity_id   uuid default null,
  p_entity_type text default null
) returns void language plpgsql security definer as $$
begin
  insert into public.notifications (user_id, type, title, body, entity_id, entity_type)
  select id, p_type, p_title, p_body, p_entity_id, p_entity_type
  from public.profiles
  where role = p_role or p_role is null;
end;
$$;

-- Helper: broadcast to ALL users
create or replace function public.notify_all(
  p_type        notification_type,
  p_title       text,
  p_body        text default null,
  p_entity_id   uuid default null,
  p_entity_type text default null
) returns void language plpgsql security definer as $$
begin
  insert into public.notifications (user_id, type, title, body, entity_id, entity_type)
  select id, p_type, p_title, p_body, p_entity_id, p_entity_type
  from public.profiles;
end;
$$;

-- ─────────────────────────────────────────────
-- WORKFLOW TRIGGERS
-- auto-notify on important business events
-- ─────────────────────────────────────────────

-- 1. Job status change notification
create or replace function public.on_job_status_change()
returns trigger language plpgsql security definer as $$
begin
  if old.status is distinct from new.status then
    -- Activity feed
    insert into public.activity_feed (type, title, description, entity_id)
    values ('job', 'Job status updated',
      new.title || ' moved from ' || old.status || ' to ' || new.status,
      new.id);

    -- Notify admins and managers
    perform public.notify_role('Admin', 'job_status_changed',
      'Job Status: ' || new.title,
      new.title || ' is now ' || new.status,
      new.id, 'job');
    perform public.notify_role('Manager', 'job_status_changed',
      'Job Status: ' || new.title,
      new.title || ' is now ' || new.status,
      new.id, 'job');
  end if;
  return new;
end;
$$;

create trigger job_status_change_trigger
  after update on public.jobs
  for each row execute procedure public.on_job_status_change();

-- 2. Invoice status change notification
create or replace function public.on_invoice_status_change()
returns trigger language plpgsql security definer as $$
begin
  if old.status is distinct from new.status then
    insert into public.activity_feed (type, title, description, entity_id)
    values ('invoice', 'Invoice ' || new.status,
      new.invoice_number || ' for ' || new.client || ' is now ' || new.status,
      new.id);

    if new.status = 'Paid' then
      perform public.notify_all('invoice_paid',
        'Invoice Paid: ' || new.invoice_number,
        new.client || ' paid ' || new.invoice_number,
        new.id, 'invoice');
    elsif new.status = 'Overdue' then
      perform public.notify_role('Accountant', 'invoice_overdue',
        'Overdue Invoice: ' || new.invoice_number,
        new.invoice_number || ' from ' || new.client || ' is overdue',
        new.id, 'invoice');
    elsif new.status = 'Sent' then
      perform public.notify_role('Accountant', 'invoice_sent',
        'Invoice Sent: ' || new.invoice_number,
        new.invoice_number || ' sent to ' || new.client,
        new.id, 'invoice');
    end if;
  end if;
  return new;
end;
$$;

create trigger invoice_status_change_trigger
  after update on public.invoices
  for each row execute procedure public.on_invoice_status_change();

-- 3. Payroll processed notification
create or replace function public.on_payroll_status_change()
returns trigger language plpgsql security definer as $$
begin
  if old.status is distinct from new.status and new.status = 'Processed' then
    insert into public.activity_feed (type, title, description, entity_id)
    values ('payroll', 'Payroll processed', 'Period ' || new.period || ' processed', new.id);

    perform public.notify_role('Admin', 'payroll_processed',
      'Payroll Processed',
      'Period ' || new.period || ' has been processed',
      new.id, 'payroll');
  end if;
  return new;
end;
$$;

create trigger payroll_status_change_trigger
  after update on public.payroll_entries
  for each row execute procedure public.on_payroll_status_change();

-- ─────────────────────────────────────────────
-- updated_at auto-update helper
-- ─────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_jobs_updated_at        before update on public.jobs            for each row execute procedure public.set_updated_at();
create trigger set_contractors_updated_at before update on public.contractors     for each row execute procedure public.set_updated_at();
create trigger set_invoices_updated_at    before update on public.invoices        for each row execute procedure public.set_updated_at();
create trigger set_payroll_updated_at     before update on public.payroll_entries for each row execute procedure public.set_updated_at();
create trigger set_profiles_updated_at   before update on public.profiles        for each row execute procedure public.set_updated_at();
