-- ============================================================
-- Row Level Security (RLS) Policies
-- Run AFTER 001_initial_schema.sql
-- ============================================================

-- Enable RLS on all tables
alter table public.profiles          enable row level security;
alter table public.jobs              enable row level security;
alter table public.job_contractors   enable row level security;
alter table public.contractors       enable row level security;
alter table public.contractor_skills enable row level security;
alter table public.invoices          enable row level security;
alter table public.invoice_line_items enable row level security;
alter table public.payroll_entries   enable row level security;
alter table public.activity_feed     enable row level security;
alter table public.notifications     enable row level security;

-- Helper: get the role of the current authenticated user
create or replace function public.current_user_role()
returns user_role language sql stable security definer as $$
  select role from public.profiles where id = auth.uid()
$$;

-- ─────────────────────────────────────────────
-- PROFILES
-- ─────────────────────────────────────────────
-- Anyone can read profiles (needed for activity feed, assignments)
create policy "profiles_select" on public.profiles
  for select using (auth.role() = 'authenticated');

-- Users can update only their own profile
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid());

-- Admins can update any profile
create policy "profiles_admin_update" on public.profiles
  for update using (public.current_user_role() = 'Admin');

-- ─────────────────────────────────────────────
-- JOBS
-- ─────────────────────────────────────────────
-- All authenticated users can view jobs
create policy "jobs_select" on public.jobs
  for select using (auth.role() = 'authenticated');

-- Admin and Manager can create/update/delete jobs
create policy "jobs_insert" on public.jobs
  for insert with check (public.current_user_role() in ('Admin', 'Manager'));

create policy "jobs_update" on public.jobs
  for update using (public.current_user_role() in ('Admin', 'Manager'));

create policy "jobs_delete" on public.jobs
  for delete using (public.current_user_role() = 'Admin');

-- ─────────────────────────────────────────────
-- JOB_CONTRACTORS
-- ─────────────────────────────────────────────
create policy "job_contractors_select" on public.job_contractors
  for select using (auth.role() = 'authenticated');

create policy "job_contractors_insert" on public.job_contractors
  for insert with check (public.current_user_role() in ('Admin', 'Manager'));

create policy "job_contractors_delete" on public.job_contractors
  for delete using (public.current_user_role() in ('Admin', 'Manager'));

-- ─────────────────────────────────────────────
-- CONTRACTORS
-- ─────────────────────────────────────────────
create policy "contractors_select" on public.contractors
  for select using (auth.role() = 'authenticated');

create policy "contractors_insert" on public.contractors
  for insert with check (public.current_user_role() in ('Admin', 'Manager'));

create policy "contractors_update" on public.contractors
  for update using (public.current_user_role() in ('Admin', 'Manager'));

create policy "contractors_delete" on public.contractors
  for delete using (public.current_user_role() = 'Admin');

create policy "contractor_skills_select" on public.contractor_skills
  for select using (auth.role() = 'authenticated');

create policy "contractor_skills_write" on public.contractor_skills
  for all using (public.current_user_role() in ('Admin', 'Manager'));

-- ─────────────────────────────────────────────
-- INVOICES
-- ─────────────────────────────────────────────
create policy "invoices_select" on public.invoices
  for select using (auth.role() = 'authenticated');

create policy "invoices_insert" on public.invoices
  for insert with check (public.current_user_role() in ('Admin', 'Accountant'));

create policy "invoices_update" on public.invoices
  for update using (public.current_user_role() in ('Admin', 'Accountant'));

create policy "invoices_delete" on public.invoices
  for delete using (public.current_user_role() = 'Admin');

create policy "line_items_select" on public.invoice_line_items
  for select using (auth.role() = 'authenticated');

create policy "line_items_write" on public.invoice_line_items
  for all using (public.current_user_role() in ('Admin', 'Accountant'));

-- ─────────────────────────────────────────────
-- PAYROLL
-- ─────────────────────────────────────────────
create policy "payroll_select" on public.payroll_entries
  for select using (auth.role() = 'authenticated');

create policy "payroll_insert" on public.payroll_entries
  for insert with check (public.current_user_role() in ('Admin', 'Accountant'));

create policy "payroll_update" on public.payroll_entries
  for update using (public.current_user_role() in ('Admin', 'Accountant'));

create policy "payroll_delete" on public.payroll_entries
  for delete using (public.current_user_role() = 'Admin');

-- ─────────────────────────────────────────────
-- ACTIVITY FEED
-- ─────────────────────────────────────────────
create policy "activity_select" on public.activity_feed
  for select using (auth.role() = 'authenticated');

-- Only server-side triggers insert into activity_feed (security definer)

-- ─────────────────────────────────────────────
-- NOTIFICATIONS
-- ─────────────────────────────────────────────
-- Users see only their own notifications
create policy "notifications_select" on public.notifications
  for select using (user_id = auth.uid());

create policy "notifications_update_own" on public.notifications
  for update using (user_id = auth.uid());

create policy "notifications_delete_own" on public.notifications
  for delete using (user_id = auth.uid());
