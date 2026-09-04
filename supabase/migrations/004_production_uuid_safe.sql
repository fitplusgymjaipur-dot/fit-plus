-- ==========================================================
-- FIT PLUS GYM — MIGRATION 004: PRODUCTION UUID-SAFE SCHEMA
-- Non-destructive, idempotent migration.
-- Preserves all existing tables, UUID primary keys, and foreign keys.
-- ==========================================================

-- 1. Ensure pgcrypto extension is enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Add 'partially_paid' to public.payment_state enum
DO $$ BEGIN
  ALTER TYPE public.payment_state ADD VALUE IF NOT EXISTS 'partially_paid';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. Update Profiles: Add journey_start_date (for 18-month Champion journey anchor)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS journey_start_date date;

-- 4. Update Membership Plans: Add pricing & presentation metadata
ALTER TABLE public.membership_plans
  ADD COLUMN IF NOT EXISTS original_amount numeric(10, 2),
  ADD COLUMN IF NOT EXISTS discount_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tag text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS featured boolean DEFAULT false;

-- 5. Update Memberships: Add partial payment & financial tracking
ALTER TABLE public.memberships
  ADD COLUMN IF NOT EXISTS original_amount numeric(10, 2),
  ADD COLUMN IF NOT EXISTS discount_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS final_amount numeric(10, 2),
  ADD COLUMN IF NOT EXISTS paid_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS balance_amount numeric(10, 2) DEFAULT 0;

-- 6. Update Invoices: Add secure_token, duration, and partial payment breakdown
ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS secure_token text,
  ADD COLUMN IF NOT EXISTS original_amount numeric(10, 2),
  ADD COLUMN IF NOT EXISTS discount_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS final_amount numeric(10, 2),
  ADD COLUMN IF NOT EXISTS paid_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS balance_amount numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS duration_months int,
  ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'UPI';

-- Ensure unique constraint on invoices.secure_token
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'invoices_secure_token_key'
  ) THEN
    ALTER TABLE public.invoices ADD CONSTRAINT invoices_secure_token_key UNIQUE (secure_token);
  END IF;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- 7. Update Payments: Add invoice_id FK and payment details
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reference text,
  ADD COLUMN IF NOT EXISTS notes text;

-- 8. Create Notifications Table (if missing)
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'general',
  title text NOT NULL,
  message text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- 9. Create Member Splashes Table (if missing)
CREATE TABLE IF NOT EXISTS public.member_splashes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'owner_message',
  title text NOT NULL,
  message text NOT NULL,
  dismissed boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- 10. Update Gym Settings: Add owner broadcast and pending payment settings
ALTER TABLE public.gym_settings
  ADD COLUMN IF NOT EXISTS member_announcement text,
  ADD COLUMN IF NOT EXISTS announcement_active boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS pending_payment_reminder_days int DEFAULT 5;

-- 11. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_invoices_token ON public.invoices(secure_token);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_member_splashes_user ON public.member_splashes(user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON public.attendance(user_id, check_in_date);

-- 12. Fix RLS Infinite Recursion: Create SECURITY DEFINER Admin Checker Function
-- This function runs with elevated privileges to check admin status without triggering RLS recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- 13. Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_splashes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gym_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_enquiries ENABLE ROW LEVEL SECURITY;

-- 14. Fix Profiles Policies (Replace recursive policy with safe is_admin() calls)
DROP POLICY IF EXISTS "read own profile" ON public.profiles;
DROP POLICY IF EXISTS "admin manage profiles" ON public.profiles;

CREATE POLICY "read own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "admin manage profiles" ON public.profiles
  FOR ALL USING (public.is_admin());

-- 15. Fix Memberships Policies
DROP POLICY IF EXISTS "read own memberships" ON public.memberships;
DROP POLICY IF EXISTS "admin manage memberships" ON public.memberships;

CREATE POLICY "read own memberships" ON public.memberships
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "admin manage memberships" ON public.memberships
  FOR ALL USING (public.is_admin());

-- 16. Fix Invoices Policies
DROP POLICY IF EXISTS "read own invoices" ON public.invoices;
DROP POLICY IF EXISTS "admin manage invoices" ON public.invoices;

CREATE POLICY "read own invoices" ON public.invoices
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "admin manage invoices" ON public.invoices
  FOR ALL USING (public.is_admin());

-- 17. Fix Payments Policies
DROP POLICY IF EXISTS "read own payments" ON public.payments;
DROP POLICY IF EXISTS "admin manage payments" ON public.payments;

CREATE POLICY "read own payments" ON public.payments
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "admin manage payments" ON public.payments
  FOR ALL USING (public.is_admin());

-- 18. Fix Attendance Policies
DROP POLICY IF EXISTS "read own attendance" ON public.attendance;
DROP POLICY IF EXISTS "insert own attendance" ON public.attendance;
DROP POLICY IF EXISTS "admin manage attendance" ON public.attendance;

CREATE POLICY "read own attendance" ON public.attendance
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "insert own attendance" ON public.attendance
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "admin manage attendance" ON public.attendance
  FOR ALL USING (public.is_admin());

-- 19. Notifications Policies
DROP POLICY IF EXISTS "read own notifications" ON public.notifications;
DROP POLICY IF EXISTS "admin manage notifications" ON public.notifications;

CREATE POLICY "read own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "admin manage notifications" ON public.notifications
  FOR ALL USING (public.is_admin());

-- 20. Member Splashes Policies
DROP POLICY IF EXISTS "read own splashes" ON public.member_splashes;
DROP POLICY IF EXISTS "admin manage splashes" ON public.member_splashes;

CREATE POLICY "read own splashes" ON public.member_splashes
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "admin manage splashes" ON public.member_splashes
  FOR ALL USING (public.is_admin());

-- 21. Gym Settings & Plans Public Read Policies
DROP POLICY IF EXISTS "public read active plans" ON public.membership_plans;
DROP POLICY IF EXISTS "public read plans" ON public.membership_plans;
DROP POLICY IF EXISTS "admin manage plans" ON public.membership_plans;

CREATE POLICY "public read active plans" ON public.membership_plans
  FOR SELECT USING (active = true);

CREATE POLICY "admin manage plans" ON public.membership_plans
  FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "public read gym settings" ON public.gym_settings;
DROP POLICY IF EXISTS "public read settings" ON public.gym_settings;
DROP POLICY IF EXISTS "admin manage settings" ON public.gym_settings;

CREATE POLICY "public read gym settings" ON public.gym_settings
  FOR SELECT USING (true);

CREATE POLICY "admin manage settings" ON public.gym_settings
  FOR ALL USING (public.is_admin());

-- 22. Membership Enquiries Policies
DROP POLICY IF EXISTS "public insert enquiries" ON public.membership_enquiries;
DROP POLICY IF EXISTS "admin manage enquiries" ON public.membership_enquiries;
DROP POLICY IF EXISTS "admin read enquiries" ON public.membership_enquiries;

CREATE POLICY "public insert enquiries" ON public.membership_enquiries
  FOR INSERT WITH CHECK (true);

CREATE POLICY "admin manage enquiries" ON public.membership_enquiries
  FOR ALL USING (public.is_admin());
