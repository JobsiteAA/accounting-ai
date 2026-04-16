-- ============================================================
-- Seed Data — Run AFTER all migrations
-- Creates 3 test users + sample data
-- ============================================================

-- NOTE: Auth users must be created via Supabase Dashboard or API.
-- After creating them, run this to seed business data.
-- Replace the UUIDs below with the actual auth.users IDs.

-- ─────────────────────────────────────────────
-- SAMPLE CONTRACTORS
-- ─────────────────────────────────────────────
insert into public.contractors (id, name, email, phone, status, hourly_rate, location, joined_date, total_jobs, rating) values
  ('11111111-0001-0001-0001-000000000001', 'James Smith',      'james.smith@contractor.com',      '(213) 555-0101', 'On Site',     95.00, 'Los Angeles, CA', '2021-03-15', 23, 4.8),
  ('11111111-0001-0001-0001-000000000002', 'Maria Garcia',     'maria.garcia@contractor.com',     '(602) 555-0202', 'Available',   78.50, 'Phoenix, AZ',     '2022-01-10', 15, 4.6),
  ('11111111-0001-0001-0001-000000000003', 'Robert Johnson',   'robert.johnson@contractor.com',   '(303) 555-0303', 'Available',  112.00, 'Denver, CO',      '2020-07-22', 38, 4.9),
  ('11111111-0001-0001-0001-000000000004', 'Patricia Williams','patricia.w@contractor.com',       '(206) 555-0404', 'Unavailable',  65.00, 'Seattle, WA',   '2023-02-01',  8, 4.4),
  ('11111111-0001-0001-0001-000000000005', 'David Brown',      'david.brown@contractor.com',      '(512) 555-0505', 'On Site',      88.00, 'Austin, TX',     '2021-11-15', 19, 4.7),
  ('11111111-0001-0001-0001-000000000006', 'Jennifer Davis',   'jennifer.davis@contractor.com',   '(312) 555-0606', 'Available',    72.00, 'Chicago, IL',    '2022-06-30', 12, 4.5),
  ('11111111-0001-0001-0001-000000000007', 'Michael Wilson',   'michael.wilson@contractor.com',   '(305) 555-0707', 'On Site',     105.00, 'Miami, FL',      '2020-04-12', 44, 5.0),
  ('11111111-0001-0001-0001-000000000008', 'Linda Martinez',   'linda.martinez@contractor.com',   '(503) 555-0808', 'Available',    85.00, 'Portland, OR',   '2021-08-20', 21, 4.6);

insert into public.contractor_skills (contractor_id, skill, is_certification) values
  ('11111111-0001-0001-0001-000000000001', 'Electrical', false),
  ('11111111-0001-0001-0001-000000000001', 'Panel Installation', false),
  ('11111111-0001-0001-0001-000000000001', 'OSHA 30', true),
  ('11111111-0001-0001-0001-000000000002', 'Plumbing', false),
  ('11111111-0001-0001-0001-000000000002', 'Pipe Fitting', false),
  ('11111111-0001-0001-0001-000000000002', 'Backflow Prevention', true),
  ('11111111-0001-0001-0001-000000000003', 'HVAC', false),
  ('11111111-0001-0001-0001-000000000003', 'Ductwork', false),
  ('11111111-0001-0001-0001-000000000003', 'Refrigerant Handling', true),
  ('11111111-0001-0001-0001-000000000004', 'Structural Steel', false),
  ('11111111-0001-0001-0001-000000000004', 'Welding', false),
  ('11111111-0001-0001-0001-000000000004', 'AWS Certified Welder', true),
  ('11111111-0001-0001-0001-000000000005', 'Concrete', false),
  ('11111111-0001-0001-0001-000000000005', 'Formwork', false),
  ('11111111-0001-0001-0001-000000000005', 'Quality Control', true),
  ('11111111-0001-0001-0001-000000000006', 'Roofing', false),
  ('11111111-0001-0001-0001-000000000006', 'TPO Systems', false),
  ('11111111-0001-0001-0001-000000000006', 'NRCA Member', true),
  ('11111111-0001-0001-0001-000000000007', 'General Construction', false),
  ('11111111-0001-0001-0001-000000000007', 'Project Management', false),
  ('11111111-0001-0001-0001-000000000007', 'PMP Certified', true),
  ('11111111-0001-0001-0001-000000000008', 'Drywall', false),
  ('11111111-0001-0001-0001-000000000008', 'Framing', false),
  ('11111111-0001-0001-0001-000000000008', 'Level 5 Finish', false);

-- ─────────────────────────────────────────────
-- SAMPLE JOBS
-- ─────────────────────────────────────────────
insert into public.jobs (id, title, client, location, status, start_date, end_date, budget, spent, description) values
  ('22222222-0001-0001-0001-000000000001', 'Commercial Electrical Rewire', 'Hartwell Construction', 'Los Angeles, CA', 'Active', '2025-01-15', '2025-04-30', 185000, 98400, 'Full rewire of 3-story commercial building.'),
  ('22222222-0001-0001-0001-000000000002', 'HVAC System Installation', 'Metro Infrastructure', 'Phoenix, AZ', 'Completed', '2024-11-01', '2025-02-28', 92000, 89500, 'Install rooftop HVAC units and ductwork.'),
  ('22222222-0001-0001-0001-000000000003', 'Foundation Repair', 'Skyline Builders', 'Denver, CO', 'Active', '2025-02-10', '2025-05-15', 340000, 127000, 'Structural foundation repair and waterproofing.'),
  ('22222222-0001-0001-0001-000000000004', 'Office Renovation', 'Pacific Contractors', 'Seattle, WA', 'Invoiced', '2024-10-01', '2025-01-31', 215000, 218000, 'Full gut renovation of 8,000 sq ft office.'),
  ('22222222-0001-0001-0001-000000000005', 'Solar Panel Array', 'Atlas Development', 'Austin, TX', 'Draft', '2025-05-01', '2025-08-31', 450000, 0, '500kW commercial solar installation.'),
  ('22222222-0001-0001-0001-000000000006', 'Roof Replacement', 'Summit Projects', 'Chicago, IL', 'Active', '2025-03-01', '2025-05-30', 78000, 31200, 'TPO membrane roof replacement.'),
  ('22222222-0001-0001-0001-000000000007', 'Fire Suppression Install', 'Frontier Group', 'Miami, FL', 'Completed', '2024-12-01', '2025-03-15', 155000, 151000, 'Full fire suppression system installation.'),
  ('22222222-0001-0001-0001-000000000008', 'Data Center Fit-Out', 'Apex Solutions', 'Portland, OR', 'Active', '2025-01-20', '2025-06-30', 520000, 208000, 'Complete data center build-out including raised floor.'),
  ('22222222-0001-0001-0001-000000000009', 'Parking Structure Repair', 'Crestview Corp', 'Nashville, TN', 'Invoiced', '2024-09-01', '2025-01-15', 290000, 287000, 'Concrete restoration and waterproofing.'),
  ('22222222-0001-0001-0001-000000000010', 'Warehouse Expansion', 'Ridgeline Partners', 'Atlanta, GA', 'Draft', '2025-06-01', '2025-11-30', 680000, 0, '40,000 sq ft warehouse addition.');

insert into public.job_contractors (job_id, contractor_id) values
  ('22222222-0001-0001-0001-000000000001', '11111111-0001-0001-0001-000000000001'),
  ('22222222-0001-0001-0001-000000000002', '11111111-0001-0001-0001-000000000003'),
  ('22222222-0001-0001-0001-000000000003', '11111111-0001-0001-0001-000000000004'),
  ('22222222-0001-0001-0001-000000000006', '11111111-0001-0001-0001-000000000006'),
  ('22222222-0001-0001-0001-000000000007', '11111111-0001-0001-0001-000000000007'),
  ('22222222-0001-0001-0001-000000000008', '11111111-0001-0001-0001-000000000005');

-- ─────────────────────────────────────────────
-- SAMPLE INVOICES
-- ─────────────────────────────────────────────
insert into public.invoices (id, invoice_number, job_id, client, status, issue_date, due_date, tax_rate, notes) values
  ('33333333-0001-0001-0001-000000000001', 'INV-2025-1001', '22222222-0001-0001-0001-000000000001', 'Hartwell Construction', 'Sent', '2025-03-01', '2025-03-31', 0.085, 'Net 30 payment terms.'),
  ('33333333-0001-0001-0001-000000000002', 'INV-2025-1002', '22222222-0001-0001-0001-000000000002', 'Metro Infrastructure',  'Paid', '2025-02-15', '2025-03-17', 0.085, null),
  ('33333333-0001-0001-0001-000000000003', 'INV-2025-1003', '22222222-0001-0001-0001-000000000004', 'Pacific Contractors',   'Overdue', '2025-01-20', '2025-02-19', 0.085, 'Second notice.'),
  ('33333333-0001-0001-0001-000000000004', 'INV-2025-1004', '22222222-0001-0001-0001-000000000007', 'Frontier Group',       'Paid', '2025-03-20', '2025-04-19', 0.085, null),
  ('33333333-0001-0001-0001-000000000005', 'INV-2025-1005', '22222222-0001-0001-0001-000000000009', 'Crestview Corp',       'Draft', '2025-04-01', '2025-05-01', 0.085, null);

insert into public.invoice_line_items (invoice_id, description, quantity, unit_price, sort_order) values
  ('33333333-0001-0001-0001-000000000001', 'Labor – Journeyman Electrician (320 hrs)', 320, 95.00, 1),
  ('33333333-0001-0001-0001-000000000001', 'Materials – Wire & Cable', 1, 18500.00, 2),
  ('33333333-0001-0001-0001-000000000001', 'Equipment Rental – Scissor Lift', 1, 3200.00, 3),
  ('33333333-0001-0001-0001-000000000001', 'Permit Fees', 1, 1850.00, 4),
  ('33333333-0001-0001-0001-000000000002', 'Labor – HVAC Technician (280 hrs)', 280, 105.00, 1),
  ('33333333-0001-0001-0001-000000000002', 'Materials – Ductwork & Fittings', 1, 12400.00, 2),
  ('33333333-0001-0001-0001-000000000002', 'Equipment – Crane Rental', 1, 4800.00, 3),
  ('33333333-0001-0001-0001-000000000003', 'Labor – General Construction (400 hrs)', 400, 88.00, 1),
  ('33333333-0001-0001-0001-000000000003', 'Materials – Finishes & Fixtures', 1, 42000.00, 2),
  ('33333333-0001-0001-0001-000000000003', 'Project Management Fee', 1, 12500.00, 3),
  ('33333333-0001-0001-0001-000000000004', 'Labor – Fire Systems Technician (360 hrs)', 360, 92.00, 1),
  ('33333333-0001-0001-0001-000000000004', 'Materials – Pipes, Heads, Valves', 1, 28500.00, 2),
  ('33333333-0001-0001-0001-000000000004', 'Inspection & Certification', 1, 2800.00, 3),
  ('33333333-0001-0001-0001-000000000005', 'Labor – Concrete Restoration (240 hrs)', 240, 85.00, 1),
  ('33333333-0001-0001-0001-000000000005', 'Materials – Sealants & Coatings', 1, 15600.00, 2),
  ('33333333-0001-0001-0001-000000000005', 'Equipment Rental', 1, 5400.00, 3);

-- ─────────────────────────────────────────────
-- SAMPLE PAYROLL
-- ─────────────────────────────────────────────
insert into public.payroll_entries (contractor_id, job_id, period, hours_worked, hourly_rate, tax_rate, status, processed_date) values
  ('11111111-0001-0001-0001-000000000001', '22222222-0001-0001-0001-000000000001', '2025-W10', 40.0, 95.00, 0.25, 'Paid', '2025-03-10'),
  ('11111111-0001-0001-0001-000000000001', '22222222-0001-0001-0001-000000000001', '2025-W11', 38.5, 95.00, 0.25, 'Paid', '2025-03-17'),
  ('11111111-0001-0001-0001-000000000003', '22222222-0001-0001-0001-000000000002', '2025-W10', 42.0, 112.00, 0.25, 'Paid', '2025-03-10'),
  ('11111111-0001-0001-0001-000000000005', '22222222-0001-0001-0001-000000000008', '2025-W11', 35.0, 88.00, 0.25, 'Processed', '2025-03-17'),
  ('11111111-0001-0001-0001-000000000007', '22222222-0001-0001-0001-000000000007', '2025-W11', 44.5, 105.00, 0.25, 'Paid', '2025-03-17'),
  ('11111111-0001-0001-0001-000000000006', '22222222-0001-0001-0001-000000000006', '2025-W12', 32.0, 72.00, 0.25, 'Pending', null),
  ('11111111-0001-0001-0001-000000000002', '22222222-0001-0001-0001-000000000003', '2025-W12', 38.0, 78.50, 0.25, 'Pending', null),
  ('11111111-0001-0001-0001-000000000001', '22222222-0001-0001-0001-000000000001', '2025-W12', 40.0, 95.00, 0.25, 'Pending', null);

-- ─────────────────────────────────────────────
-- SAMPLE ACTIVITY FEED
-- ─────────────────────────────────────────────
insert into public.activity_feed (type, title, description, entity_id, created_at) values
  ('job',      'New job created',       'Commercial Electrical Rewire added', '22222222-0001-0001-0001-000000000001', now() - interval '5 days'),
  ('invoice',  'Invoice sent',          'INV-2025-1001 sent to Hartwell Construction', '33333333-0001-0001-0001-000000000001', now() - interval '4 days'),
  ('payroll',  'Payroll processed',     'Week 11 payroll run completed', null, now() - interval '3 days'),
  ('job',      'Job status updated',    'HVAC System Installation marked Completed', '22222222-0001-0001-0001-000000000002', now() - interval '2 days'),
  ('invoice',  'Invoice paid',          'Metro Infrastructure paid INV-2025-1002', '33333333-0001-0001-0001-000000000002', now() - interval '1 day'),
  ('contractor', 'Contractor assigned', 'James Smith assigned to Electrical Rewire', '11111111-0001-0001-0001-000000000001', now() - interval '12 hours');
