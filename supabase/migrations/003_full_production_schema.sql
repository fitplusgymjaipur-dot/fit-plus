-- ==========================================================
-- FIT PLUS GYM — MIGRATION 003: PRODUCTION PERSISTENCE SCHEMA
-- Safe, idempotent migration to ensure all required tables,
-- columns, indexes, and constraints exist in Supabase.
-- ==========================================================

create extension if not exists pgcrypto;

-- 1. Profiles Table
create table if not exists public.profiles (
  id text primary key,
  full_name text not null,
  mobile text not null unique,
  username text not null unique,
  password_hash text not null,
  role text not null default 'member',
  is_active boolean not null default true,
  journey_start_date date,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ensure all columns exist on profiles
alter table public.profiles add column if not exists journey_start_date date;
alter table public.profiles add column if not exists password_hash text;
alter table public.profiles add column if not exists role text default 'member';
alter table public.profiles add column if not exists is_active boolean default true;

-- 2. Membership Plans Table
create table if not exists public.membership_plans (
  id text primary key,
  name text not null,
  original_amount numeric(10, 2),
  amount numeric(10, 2) not null,
  discount_amount numeric(10, 2) default 0,
  duration_months int not null,
  tag text,
  description text,
  features text[] default array['Full Gym Access', 'Strength & Cardio Equipment', 'Flexible Training Access', 'Fitness Support'],
  active boolean default true,
  featured boolean default false,
  created_at timestamptz default now()
);

alter table public.membership_plans add column if not exists original_amount numeric(10, 2);
alter table public.membership_plans add column if not exists discount_amount numeric(10, 2) default 0;
alter table public.membership_plans add column if not exists tag text;
alter table public.membership_plans add column if not exists description text;
alter table public.membership_plans add column if not exists featured boolean default false;

-- 3. Memberships Table
create table if not exists public.memberships (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  plan_id text,
  plan_name_snapshot text not null,
  original_amount numeric(10, 2),
  discount_amount numeric(10, 2) default 0,
  final_amount numeric(10, 2),
  amount_snapshot numeric(10, 2),
  paid_amount numeric(10, 2) default 0,
  balance_amount numeric(10, 2) default 0,
  duration_months int not null,
  start_date date not null,
  end_date date not null,
  status text not null default 'active',
  payment_status text not null default 'pending',
  created_by text,
  notes text,
  created_at timestamptz default now()
);

alter table public.memberships add column if not exists original_amount numeric(10, 2);
alter table public.memberships add column if not exists discount_amount numeric(10, 2) default 0;
alter table public.memberships add column if not exists final_amount numeric(10, 2);
alter table public.memberships add column if not exists amount_snapshot numeric(10, 2);
alter table public.memberships add column if not exists paid_amount numeric(10, 2) default 0;
alter table public.memberships add column if not exists balance_amount numeric(10, 2) default 0;

-- 4. Invoices Table
create table if not exists public.invoices (
  id text primary key,
  secure_token text not null unique,
  invoice_number text not null unique,
  membership_id text not null references public.memberships(id) on delete cascade,
  user_id text not null references public.profiles(id) on delete cascade,
  plan_name_snapshot text not null,
  original_amount numeric(10, 2),
  discount_amount numeric(10, 2) default 0,
  final_amount numeric(10, 2),
  amount numeric(10, 2),
  paid_amount numeric(10, 2) default 0,
  balance_amount numeric(10, 2) default 0,
  duration_months int,
  start_date_snapshot date,
  end_date_snapshot date,
  payment_status text not null default 'pending',
  payment_method text default 'UPI',
  notes text,
  generated_at timestamptz default now()
);

alter table public.invoices add column if not exists secure_token text;
alter table public.invoices add column if not exists original_amount numeric(10, 2);
alter table public.invoices add column if not exists discount_amount numeric(10, 2) default 0;
alter table public.invoices add column if not exists final_amount numeric(10, 2);
alter table public.invoices add column if not exists paid_amount numeric(10, 2) default 0;
alter table public.invoices add column if not exists balance_amount numeric(10, 2) default 0;

-- 5. Payments Table
create table if not exists public.payments (
  id text primary key,
  membership_id text not null references public.memberships(id) on delete cascade,
  invoice_id text references public.invoices(id) on delete set null,
  user_id text not null references public.profiles(id) on delete cascade,
  amount numeric(10, 2) not null,
  status text not null default 'paid',
  payment_method text default 'UPI',
  reference text,
  notes text,
  paid_at timestamptz default now(),
  created_at timestamptz default now()
);

-- 6. Attendance Table
create table if not exists public.attendance (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  check_in_date date not null default current_date,
  check_in_time timestamptz not null default now(),
  day_number int,
  created_at timestamptz default now(),
  unique(user_id, check_in_date)
);

-- 7. Notifications Table
create table if not exists public.notifications (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  type text not null default 'general',
  title text not null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz default now()
);

-- 8. Member Splashes Table (Admin Announcements to Members)
create table if not exists public.member_splashes (
  id text primary key,
  user_id text not null references public.profiles(id) on delete cascade,
  type text not null default 'owner_message',
  title text not null,
  message text not null,
  dismissed boolean not null default false,
  created_at timestamptz default now()
);

-- 9. Gym Settings Table
create table if not exists public.gym_settings (
  id int primary key default 1,
  gym_name text not null default 'Fit Plus Gym',
  phone text not null default '+91 99999 99999',
  whatsapp text not null default '919999999999',
  email text not null default 'contact@fitplusgym.com',
  address text not null default 'Fit Plus Gym, Elite Avenue, Sports District',
  opening_hours text not null default '5:30 AM – 10:30 PM',
  reminder_days_threshold int not null default 7,
  member_announcement text,
  social_links jsonb default '{"instagram": "https://instagram.com", "facebook": "https://facebook.com"}'::jsonb,
  updated_at timestamptz default now()
);

-- Seed initial gym settings if missing
insert into public.gym_settings (id, gym_name, phone, whatsapp, email, address, opening_hours, reminder_days_threshold)
values (1, 'Fit Plus Gym', '+91 99999 99999', '919999999999', 'contact@fitplusgym.com', 'Fit Plus Gym, Elite Avenue, Sports District', '5:30 AM – 10:30 PM', 7)
on conflict (id) do nothing;

-- 10. Membership Enquiries Table
create table if not exists public.membership_enquiries (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  mobile text not null,
  plan_name text not null,
  status text not null default 'new',
  notes text,
  created_at timestamptz default now()
);

-- Seed Default Plans if table is empty
insert into public.membership_plans (id, name, original_amount, amount, discount_amount, duration_months, tag, description, features, active, featured)
values
  ('plan-1', '1 MONTH', 1200.00, 1000.00, 200.00, 1, 'STANDARD', 'Ideal for establishing routine with complete gym privileges for 30 days.', array['Full Gym Access', 'Strength & Cardio Equipment', 'Flexible Training Access', 'Fitness Support'], true, false),
  ('plan-2', '3 MONTHS', 3000.00, 2500.00, 500.00, 3, 'MOST POPULAR', 'Our most popular quarterly commitment for real conditioning and lasting momentum.', array['Full Gym Access', 'Strength & Cardio Equipment', 'Flexible Training Access', 'Fitness Support'], true, true),
  ('plan-3', '6 MONTHS', 5500.00, 4500.00, 1000.00, 6, 'BEST VALUE', 'Half-year dedicated transformation with comprehensive training access.', array['Full Gym Access', 'Strength & Cardio Equipment', 'Flexible Training Access', 'Fitness Support'], true, false),
  ('plan-4', 'CUSTOM PLAN', 0.00, 0.00, 0.00, 0, 'TAILORED', 'Tailored specifically around your timeline, conditioning targets, and schedule.', array['Full Gym Access', 'Strength & Cardio Equipment', 'Flexible Training Access', 'Fitness Support'], true, false)
on conflict (id) do nothing;

-- Indexes for Speed
create index if not exists idx_profiles_mobile on public.profiles(mobile);
create index if not exists idx_profiles_username on public.profiles(username);
create index if not exists idx_memberships_user on public.memberships(user_id);
create index if not exists idx_invoices_token on public.invoices(secure_token);
create index if not exists idx_invoices_user on public.invoices(user_id);
create index if not exists idx_payments_user on public.payments(user_id);
create index if not exists idx_attendance_user on public.attendance(user_id);
create index if not exists idx_attendance_date on public.attendance(check_in_date);
create index if not exists idx_notifications_user on public.notifications(user_id);
create index if not exists idx_member_splashes_user on public.member_splashes(user_id);

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.membership_plans enable row level security;
alter table public.memberships enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.attendance enable row level security;
alter table public.notifications enable row level security;
alter table public.member_splashes enable row level security;
alter table public.gym_settings enable row level security;
alter table public.membership_enquiries enable row level security;

-- Public Select Policies for Plans and Settings
create policy "public read plans" on public.membership_plans for select using (active = true);
create policy "public read settings" on public.gym_settings for select using (true);
create policy "public insert enquiries" on public.membership_enquiries for insert with check (true);
