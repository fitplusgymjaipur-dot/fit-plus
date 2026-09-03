-- ==========================================================
-- FIT PLUS GYM — COMPREHENSIVE PRODUCTION DATABASE MIGRATION
-- ==========================================================

create extension if not exists pgcrypto;

-- Enums
do $$ begin
  create type public.user_role as enum ('member', 'admin');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.payment_state as enum ('paid', 'pending', 'cancelled', 'refunded');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.enquiry_status as enum ('new', 'contacted', 'converted', 'rejected');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.badge_type as enum ('bronze', 'silver', 'gold', 'champion');
exception when duplicate_object then null;
end $$;

-- 1. Profiles Table
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  mobile text not null unique,
  username text not null unique,
  password_hash text not null,
  role public.user_role not null default 'member',
  is_active boolean not null default true,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Membership Plans Table
create table if not exists public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  amount numeric(10, 2) not null,
  duration_months int not null,
  features text[] default array['Full gym access', 'Attendance & streak tracking', 'Personal fitness journey'],
  active boolean default true,
  created_at timestamptz default now()
);

-- 3. Memberships Table (Historical Transactions)
create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid references public.membership_plans(id),
  plan_name_snapshot text not null,
  amount_snapshot numeric(10, 2) not null,
  duration_months int not null,
  start_date date not null,
  end_date date not null,
  status text not null default 'active', -- 'active', 'expiring_soon', 'expired'
  payment_status public.payment_state not null default 'pending',
  created_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz default now(),
  check(end_date >= start_date)
);

-- 4. Attendance Table (Enforcing 1 Check-In Per User Per Day)
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  check_in_date date not null default current_date,
  check_in_time timestamptz not null default now(),
  day_number int,
  created_at timestamptz default now(),
  unique(user_id, check_in_date)
);

-- 5. Badges Table
create table if not exists public.badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge public.badge_type not null,
  awarded_at timestamptz default now(),
  created_at timestamptz default now(),
  unique(user_id, badge)
);

-- 6. Sequence for Invoice Numbers (FP-YYYY-XXXXXX)
create sequence if not exists public.invoice_seq start 1;

-- 7. Invoices Table (Immutable Snapshots)
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  membership_id uuid not null references public.memberships(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_name_snapshot text not null,
  amount numeric(10, 2) not null,
  start_date_snapshot date not null,
  end_date_snapshot date not null,
  payment_status public.payment_state not null,
  generated_at timestamptz default now(),
  notes text
);

-- 8. Payments Table
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(10, 2) not null,
  status public.payment_state not null default 'pending',
  payment_method text default 'Cash',
  paid_at timestamptz,
  created_at timestamptz default now()
);

-- 9. Membership Enquiries Table (Public Enquiries)
create table if not exists public.membership_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mobile text not null,
  plan_name text not null,
  status public.enquiry_status not null default 'new',
  notes text,
  created_at timestamptz default now()
);

-- 10. Gym Settings Table
create table if not exists public.gym_settings (
  id int primary key default 1,
  gym_name text not null default 'Fit Plus Gym',
  phone text not null default '+91 99999 99999',
  whatsapp text not null default '919999999999',
  email text not null default 'contact@fitplusgym.com',
  address text not null default 'Fit Plus Gym, Elite Avenue, Sports District',
  opening_hours text not null default '5:30 AM – 10:30 PM',
  reminder_days_threshold int not null default 7,
  social_links jsonb default '{"instagram": "https://instagram.com", "facebook": "https://facebook.com"}'::jsonb,
  updated_at timestamptz default now()
);

-- 11. Audit Log Table
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  entity text not null,
  entity_id text,
  actor_id text,
  details jsonb,
  created_at timestamptz default now()
);

-- Indexes for Speed
create index if not exists idx_memberships_user_id on public.memberships(user_id);
create index if not exists idx_attendance_user_id on public.attendance(user_id);
create index if not exists idx_attendance_date on public.attendance(check_in_date);
create index if not exists idx_invoices_user_id on public.invoices(user_id);
create index if not exists idx_payments_status on public.payments(status);
create index if not exists idx_enquiries_status on public.membership_enquiries(status);

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.membership_plans enable row level security;
alter table public.memberships enable row level security;
alter table public.attendance enable row level security;
alter table public.badges enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.membership_enquiries enable row level security;
alter table public.gym_settings enable row level security;
alter table public.audit_log enable row level security;

-- Policies: Public Read Plans & Settings
create policy "public read active plans" on public.membership_plans for select using (active = true);
create policy "public read gym settings" on public.gym_settings for select using (true);
create policy "public insert enquiries" on public.membership_enquiries for insert with check (true);

-- Policies: Member Read Own Data
create policy "read own profile" on public.profiles for select using (
  auth.uid() = id or (select role from public.profiles where id = auth.uid()) = 'admin'
);
create policy "read own memberships" on public.memberships for select using (
  auth.uid() = user_id or (select role from public.profiles where id = auth.uid()) = 'admin'
);
create policy "read own attendance" on public.attendance for select using (
  auth.uid() = user_id or (select role from public.profiles where id = auth.uid()) = 'admin'
);
create policy "insert own attendance" on public.attendance for insert with check (
  auth.uid() = user_id
);
create policy "read own invoices" on public.invoices for select using (
  auth.uid() = user_id or (select role from public.profiles where id = auth.uid()) = 'admin'
);
create policy "read own badges" on public.badges for select using (
  auth.uid() = user_id or (select role from public.profiles where id = auth.uid()) = 'admin'
);

-- Policies: Admin Full Access
create policy "admin manage profiles" on public.profiles for all using (
  (select role from public.profiles where id = auth.uid()) = 'admin'
);
create policy "admin manage memberships" on public.memberships for all using (
  (select role from public.profiles where id = auth.uid()) = 'admin'
);
create policy "admin manage attendance" on public.attendance for all using (
  (select role from public.profiles where id = auth.uid()) = 'admin'
);
create policy "admin manage invoices" on public.invoices for all using (
  (select role from public.profiles where id = auth.uid()) = 'admin'
);
create policy "admin manage payments" on public.payments for all using (
  (select role from public.profiles where id = auth.uid()) = 'admin'
);
create policy "admin manage enquiries" on public.membership_enquiries for all using (
  (select role from public.profiles where id = auth.uid()) = 'admin'
);
create policy "admin manage plans" on public.membership_plans for all using (
  (select role from public.profiles where id = auth.uid()) = 'admin'
);
create policy "admin manage settings" on public.gym_settings for all using (
  (select role from public.profiles where id = auth.uid()) = 'admin'
);
