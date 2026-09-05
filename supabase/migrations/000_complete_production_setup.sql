-- ==============================================================================
-- FIT PLUS GYM — MASTER UNIFIED PRODUCTION DATABASE MIGRATION (000)
-- Fully Idempotent: Safe to run on fresh or existing databases without data loss.
-- Run this in Supabase Dashboard -> SQL Editor -> Click 'Run'.
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. ENUMS & CUSTOM TYPES
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('member', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_state AS ENUM ('paid', 'pending', 'cancelled', 'refunded', 'partially_paid');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TYPE public.payment_state ADD VALUE IF NOT EXISTS 'partially_paid';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.enquiry_status AS ENUM ('new', 'contacted', 'converted', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.badge_type AS ENUM ('bronze', 'silver', 'gold', 'champion');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text,
  mobile text NOT NULL UNIQUE,
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'member',
  is_active boolean NOT NULL DEFAULT true,
  avatar_url text,
  journey_start_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS journey_start_date date,
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS role text DEFAULT 'member',
  ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;

-- 4. MEMBERSHIP PLANS TABLE
CREATE TABLE IF NOT EXISTS public.membership_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  amount numeric(10, 2) NOT NULL,
  original_amount numeric(10, 2),
  discount_amount numeric(10, 2) DEFAULT 0,
  duration_months int NOT NULL,
  tag text,
  description text,
  features text[] DEFAULT ARRAY['Full gym access', 'Attendance & streak tracking', 'Personal fitness journey'],
  active boolean DEFAULT true,
  featured boolean DEFAULT false,
  display_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.membership_plans
  ADD COLUMN IF NOT EXISTS original_amount numeric(10, 2),
  ADD COLUMN IF NOT EXISTS discount_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tag text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS featured boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS display_order int DEFAULT 0;

-- 5. MEMBERSHIPS TABLE
CREATE TABLE IF NOT EXISTS public.memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.membership_plans(id) ON DELETE SET NULL,
  plan_name_snapshot text NOT NULL,
  amount_snapshot numeric(10, 2) NOT NULL DEFAULT 0,
  original_amount numeric(10, 2) DEFAULT 0,
  discount_amount numeric(10, 2) DEFAULT 0,
  final_amount numeric(10, 2) DEFAULT 0,
  paid_amount numeric(10, 2) DEFAULT 0,
  balance_amount numeric(10, 2) DEFAULT 0,
  duration_months int NOT NULL DEFAULT 1,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'active',
  payment_status text NOT NULL DEFAULT 'paid',
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.memberships
  ADD COLUMN IF NOT EXISTS original_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS final_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paid_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS balance_amount numeric(10, 2) DEFAULT 0;

-- 6. INVOICES TABLE & SEQUENCE
CREATE SEQUENCE IF NOT EXISTS public.invoice_seq START 1;

CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  secure_token text UNIQUE,
  invoice_number text NOT NULL UNIQUE,
  membership_id uuid REFERENCES public.memberships(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_name_snapshot text NOT NULL,
  original_amount numeric(10, 2) DEFAULT 0,
  discount_amount numeric(10, 2) DEFAULT 0,
  final_amount numeric(10, 2) DEFAULT 0,
  amount numeric(10, 2) NOT NULL DEFAULT 0,
  paid_amount numeric(10, 2) DEFAULT 0,
  balance_amount numeric(10, 2) DEFAULT 0,
  duration_months int DEFAULT 1,
  start_date_snapshot text,
  end_date_snapshot text,
  payment_status text NOT NULL DEFAULT 'paid',
  payment_method text DEFAULT 'UPI',
  notes text,
  generated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS secure_token text,
  ADD COLUMN IF NOT EXISTS original_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS final_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paid_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS balance_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS duration_months int DEFAULT 1,
  ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'UPI';

-- 7. PAYMENTS TABLE
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  membership_id uuid REFERENCES public.memberships(id) ON DELETE SET NULL,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount numeric(10, 2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'paid',
  payment_method text DEFAULT 'UPI',
  reference text,
  notes text,
  paid_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- 8. ATTENDANCE TABLE (1 check-in per user per day)
CREATE TABLE IF NOT EXISTS public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  check_in_date date NOT NULL DEFAULT CURRENT_DATE,
  check_in_time timestamptz NOT NULL DEFAULT now(),
  day_number int,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, check_in_date)
);

-- 9. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'general',
  title text NOT NULL,
  message text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- 10. MEMBER SPLASHES TABLE
CREATE TABLE IF NOT EXISTS public.member_splashes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'owner_message',
  title text NOT NULL,
  message text NOT NULL,
  dismissed boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- 11. MEMBERSHIP ENQUIRIES TABLE
CREATE TABLE IF NOT EXISTS public.membership_enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  mobile text NOT NULL,
  plan_name text,
  preferred_slot text,
  notes text,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz DEFAULT now()
);

-- 12. HOMEPAGE SECTIONS TABLE
CREATE TABLE IF NOT EXISTS public.homepage_sections (
  id text PRIMARY KEY,
  title text NOT NULL,
  subtitle text,
  description text,
  image_url text,
  display_order int DEFAULT 0,
  is_active boolean DEFAULT true,
  custom_data jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 13. GYM SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.gym_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_name text NOT NULL DEFAULT 'FIT PLUS',
  gym_tagline text DEFAULT 'DO IT ACCORDING TO YOU',
  gym_phone text DEFAULT '+91 8078 624 048',
  gym_whatsapp text DEFAULT '918078624048',
  gym_email text DEFAULT 'contact@fitplus.in',
  gym_address text DEFAULT 'MANGLAM CITY KALWAR ROAD JAIPUR',
  owner_name text DEFAULT '',
  currency text DEFAULT '₹',
  sunday_status text DEFAULT 'closed',
  weekly_hours jsonb DEFAULT '{
    "monday": { "morning": { "open": "05:00", "close": "10:00", "enabled": true }, "evening": { "open": "16:30", "close": "22:30", "enabled": true }, "closed": false },
    "tuesday": { "morning": { "open": "05:00", "close": "10:00", "enabled": true }, "evening": { "open": "16:30", "close": "22:30", "enabled": true }, "closed": false },
    "wednesday": { "morning": { "open": "05:00", "close": "10:00", "enabled": true }, "evening": { "open": "16:30", "close": "22:30", "enabled": true }, "closed": false },
    "thursday": { "morning": { "open": "05:00", "close": "10:00", "enabled": true }, "evening": { "open": "16:30", "close": "22:30", "enabled": true }, "closed": false },
    "friday": { "morning": { "open": "05:00", "close": "10:00", "enabled": true }, "evening": { "open": "16:30", "close": "22:30", "enabled": true }, "closed": false },
    "saturday": { "morning": { "open": "05:00", "close": "10:00", "enabled": true }, "evening": { "open": "16:30", "close": "22:30", "enabled": true }, "closed": false },
    "sunday": { "morning": { "open": "05:00", "close": "10:00", "enabled": false }, "evening": { "open": "16:30", "close": "22:30", "enabled": false }, "closed": true }
  }'::jsonb,
  homepage_splash jsonb DEFAULT '{
    "enabled": false,
    "active": false,
    "image_url": "",
    "headline": "Welcome to FIT PLUS",
    "subtitle": "Transform your routine with disciplined momentum.",
    "duration_seconds": 7,
    "button_text": "Explore Memberships",
    "button_url": "#memberships"
  }'::jsonb,
  member_splash jsonb DEFAULT '{
    "enabled": false,
    "active": false,
    "image_url": "",
    "headline": "Daily Focus: Push Your Limits",
    "subtitle": "Every check-in brings you closer to Champion status.",
    "duration_seconds": 7,
    "button_text": "View Journey",
    "button_url": "#journey"
  }'::jsonb,
  primary_color text DEFAULT '#3B7BFF',
  accent_color text DEFAULT '#3B7BFF',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 14. SEED INITIAL MEMBERSHIP PLANS (If empty)
INSERT INTO public.membership_plans (name, original_amount, amount, discount_amount, duration_months, tag, description, features, active, featured, display_order)
SELECT '1 MONTH', 1200, 1000, 200, 1, 'Best for everyday athletes', 'Ideal for establishing routine with complete gym privileges for 30 days.', ARRAY['Full Gym Access', 'Strength & Cardio Equipment', 'Flexible Training Access', 'Fitness Support'], true, false, 1
WHERE NOT EXISTS (SELECT 1 FROM public.membership_plans LIMIT 1);

INSERT INTO public.membership_plans (name, original_amount, amount, discount_amount, duration_months, tag, description, features, active, featured, display_order)
SELECT '3 MONTHS', 3000, 2500, 500, 3, 'MOST POPULAR', 'Our most popular quarterly commitment for real conditioning and lasting momentum.', ARRAY['Full Gym Access', 'Strength & Cardio Equipment', 'Flexible Training Access', 'Fitness Support'], true, true, 2
WHERE NOT EXISTS (SELECT 1 FROM public.membership_plans WHERE name = '3 MONTHS');

INSERT INTO public.membership_plans (name, original_amount, amount, discount_amount, duration_months, tag, description, features, active, featured, display_order)
SELECT '6 MONTHS', 5500, 4500, 1000, 6, 'BEST VALUE', 'Half-year dedicated transformation with comprehensive training access.', ARRAY['Full Gym Access', 'Strength & Cardio Equipment', 'Flexible Training Access', 'Fitness Support'], true, false, 3
WHERE NOT EXISTS (SELECT 1 FROM public.membership_plans WHERE name = '6 MONTHS');

INSERT INTO public.membership_plans (name, original_amount, amount, discount_amount, duration_months, tag, description, features, active, featured, display_order)
SELECT 'CUSTOM PLAN', 0, 0, 0, 1, 'TAILORED', 'Tailored specifically around your timeline, conditioning targets, and schedule.', ARRAY['Full Gym Access', 'Strength & Cardio Equipment', 'Flexible Training Access', 'Fitness Support'], true, false, 4
WHERE NOT EXISTS (SELECT 1 FROM public.membership_plans WHERE name = 'CUSTOM PLAN');

-- 15. SEED INITIAL GYM SETTINGS (If empty)
INSERT INTO public.gym_settings (gym_name, gym_tagline, gym_phone, gym_whatsapp, gym_email, gym_address, owner_name, currency, sunday_status, primary_color, accent_color)
SELECT 'FIT PLUS', 'DO IT ACCORDING TO YOU', '+91 8078 624 048', '918078624048', 'contact@fitplus.in', 'MANGLAM CITY KALWAR ROAD JAIPUR', '', '₹', 'closed', '#3B7BFF', '#3B7BFF'
WHERE NOT EXISTS (SELECT 1 FROM public.gym_settings LIMIT 1);

-- 16. INDEXES FOR HIGH-THROUGHPUT LOOKUPS
CREATE INDEX IF NOT EXISTS idx_profiles_mobile ON public.profiles(mobile);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_memberships_user ON public.memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_user ON public.invoices(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_token ON public.invoices(secure_token);
CREATE INDEX IF NOT EXISTS idx_payments_user ON public.payments(user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON public.attendance(user_id, check_in_date);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);

-- 17. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_splashes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gym_settings ENABLE ROW LEVEL SECURITY;

-- Public read access for client applications
DO $$ BEGIN
  CREATE POLICY "Public read membership_plans" ON public.membership_plans FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Public read homepage_sections" ON public.homepage_sections FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Public read gym_settings" ON public.gym_settings FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Public insert membership_enquiries" ON public.membership_enquiries FOR INSERT WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Service role full access on all tables
DO $$ BEGIN
  CREATE POLICY "Service role full access profiles" ON public.profiles FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role full access membership_plans" ON public.membership_plans FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role full access memberships" ON public.memberships FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role full access invoices" ON public.invoices FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role full access payments" ON public.payments FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role full access attendance" ON public.attendance FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role full access notifications" ON public.notifications FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role full access member_splashes" ON public.member_splashes FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role full access membership_enquiries" ON public.membership_enquiries FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role full access homepage_sections" ON public.homepage_sections FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role full access gym_settings" ON public.gym_settings FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
