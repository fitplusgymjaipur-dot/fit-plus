-- ==============================================================================
-- FIT PLUS GYM — MIGRATION 005: CMS, GLOBAL SETTINGS, WEEKLY HOURS & SECTIONS
-- ==============================================================================

-- 1. Extend gym_settings with CMS, Weekly Morning/Evening Hours & Splash Configurations
ALTER TABLE public.gym_settings 
  ADD COLUMN IF NOT EXISTS owner_name text DEFAULT 'Gym Owner',
  ADD COLUMN IF NOT EXISTS currency text DEFAULT '₹',
  ADD COLUMN IF NOT EXISTS sunday_status text DEFAULT 'closed',
  ADD COLUMN IF NOT EXISTS weekly_hours jsonb DEFAULT '{
    "monday": { "morning": { "open": "06:00", "close": "10:00", "enabled": true }, "evening": { "open": "17:30", "close": "22:30", "enabled": true }, "closed": false },
    "tuesday": { "morning": { "open": "06:00", "close": "10:00", "enabled": true }, "evening": { "open": "17:30", "close": "22:30", "enabled": true }, "closed": false },
    "wednesday": { "morning": { "open": "06:00", "close": "10:00", "enabled": true }, "evening": { "open": "17:30", "close": "22:30", "enabled": true }, "closed": false },
    "thursday": { "morning": { "open": "06:00", "close": "10:00", "enabled": true }, "evening": { "open": "17:30", "close": "22:30", "enabled": true }, "closed": false },
    "friday": { "morning": { "open": "06:00", "close": "10:00", "enabled": true }, "evening": { "open": "17:30", "close": "22:30", "enabled": true }, "closed": false },
    "saturday": { "morning": { "open": "06:00", "close": "10:00", "enabled": true }, "evening": { "open": "17:30", "close": "22:30", "enabled": true }, "closed": false },
    "sunday": { "morning": { "open": "06:00", "close": "10:00", "enabled": false }, "evening": { "open": "17:30", "close": "22:30", "enabled": false }, "closed": true }
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS homepage_splash jsonb DEFAULT '{
    "enabled": false,
    "image_url": "",
    "headline": "Welcome to Fit Plus Gym",
    "subtitle": "Transform your routine with disciplined momentum.",
    "duration_seconds": 7,
    "button_text": "Explore Memberships",
    "button_url": "#memberships"
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS member_splash jsonb DEFAULT '{
    "enabled": false,
    "image_url": "",
    "headline": "Daily Focus: Push Your Limits",
    "subtitle": "Every check-in brings you closer to Champion status.",
    "duration_seconds": 7,
    "button_text": "View Journey",
    "button_url": "#journey"
  }'::jsonb;

-- 2. Extend membership_plans with display_order and updated_at
ALTER TABLE public.membership_plans
  ADD COLUMN IF NOT EXISTS display_order integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now();

-- Update initial plans display order and tags if present
UPDATE public.membership_plans SET display_order = 1 WHERE duration_months = 1 AND (display_order IS NULL OR display_order = 1);
UPDATE public.membership_plans SET display_order = 2 WHERE duration_months = 3 AND (display_order IS NULL OR display_order = 1);
UPDATE public.membership_plans SET display_order = 3 WHERE duration_months = 6 AND (display_order IS NULL OR display_order = 1);
UPDATE public.membership_plans SET display_order = 4 WHERE duration_months = 0 AND (display_order IS NULL OR display_order = 1);

-- 3. Create Custom Homepage Sections Table
CREATE TABLE IF NOT EXISTS public.homepage_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  content text NOT NULL,
  secondary_text text,
  button_text text,
  button_url text,
  image_url text,
  badge text,
  display_order integer NOT NULL DEFAULT 2,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- 4. Enable Row-Level Security (RLS) on homepage_sections
ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;

-- Allow public read access to active sections
DROP POLICY IF EXISTS "Public can view active homepage sections" ON public.homepage_sections;
CREATE POLICY "Public can view active homepage sections" 
  ON public.homepage_sections FOR SELECT 
  USING (is_active = true OR public.is_admin());

-- Allow admins full access to insert, update, and delete homepage sections
DROP POLICY IF EXISTS "Admins have full access to homepage sections" ON public.homepage_sections;
CREATE POLICY "Admins have full access to homepage sections" 
  ON public.homepage_sections FOR ALL 
  USING (public.is_admin()) 
  WITH CHECK (public.is_admin());

-- 5. Index for fast ordered queries
CREATE INDEX IF NOT EXISTS idx_homepage_sections_order ON public.homepage_sections(display_order, created_at);
CREATE INDEX IF NOT EXISTS idx_membership_plans_order ON public.membership_plans(display_order, created_at);
