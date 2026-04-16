-- ============================================================
-- Storage Buckets + Realtime
-- Run AFTER 002_rls_policies.sql
-- ============================================================

-- ─────────────────────────────────────────────
-- STORAGE BUCKETS
-- ─────────────────────────────────────────────

-- Invoice PDFs
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invoices',
  'invoices',
  false,
  10485760,  -- 10 MB
  array['application/pdf']
) on conflict (id) do nothing;

-- Contract documents (PDF, Word, images)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'contracts',
  'contracts',
  false,
  20971520,  -- 20 MB
  array['application/pdf', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg', 'image/png']
) on conflict (id) do nothing;

-- General documents / attachments
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents',
  'documents',
  false,
  52428800,  -- 50 MB
  array['application/pdf', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'image/jpeg', 'image/png', 'image/webp', 'text/csv']
) on conflict (id) do nothing;

-- Contractor avatars (public)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,   -- 2 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
) on conflict (id) do nothing;

-- ─────────────────────────────────────────────
-- STORAGE POLICIES
-- ─────────────────────────────────────────────

-- Invoices bucket: authenticated users read, Accountant/Admin write
create policy "invoices_storage_select" on storage.objects
  for select using (bucket_id = 'invoices' and auth.role() = 'authenticated');

create policy "invoices_storage_insert" on storage.objects
  for insert with check (
    bucket_id = 'invoices' and
    auth.role() = 'authenticated' and
    (select role from public.profiles where id = auth.uid()) in ('Admin', 'Accountant')
  );

create policy "invoices_storage_delete" on storage.objects
  for delete using (
    bucket_id = 'invoices' and
    (select role from public.profiles where id = auth.uid()) = 'Admin'
  );

-- Contracts bucket
create policy "contracts_storage_select" on storage.objects
  for select using (bucket_id = 'contracts' and auth.role() = 'authenticated');

create policy "contracts_storage_insert" on storage.objects
  for insert with check (
    bucket_id = 'contracts' and
    auth.role() = 'authenticated'
  );

-- Documents bucket
create policy "documents_storage_select" on storage.objects
  for select using (bucket_id = 'documents' and auth.role() = 'authenticated');

create policy "documents_storage_insert" on storage.objects
  for insert with check (
    bucket_id = 'documents' and
    auth.role() = 'authenticated'
  );

-- Avatars bucket: public read, own write
create policy "avatars_storage_select" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "avatars_storage_insert" on storage.objects
  for insert with check (
    bucket_id = 'avatars' and
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- ─────────────────────────────────────────────
-- REALTIME PUBLICATIONS
-- Enable realtime for tables that need live updates
-- ─────────────────────────────────────────────

-- Add tables to the realtime publication
alter publication supabase_realtime add table public.jobs;
alter publication supabase_realtime add table public.invoices;
alter publication supabase_realtime add table public.payroll_entries;
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.activity_feed;
alter publication supabase_realtime add table public.contractors;
