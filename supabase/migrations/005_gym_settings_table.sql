-- ==============================================================================
-- FIT PLUS GYM — MIGRATION 005: COMPLETE GYM_SETTINGS TABLE (UUID PRIMARY KEY)
-- ==============================================================================

-- 1. Create the gym_settings table with UUID primary key
CREATE TABLE IF NOT EXISTS public.gym_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_name text NOT NULL DEFAULT 'FIT PLUS',
  gym_tagline text DEFAULT 'DO IT ACCORDING TO YOU',
  gym_phone text DEFAULT '+91 8078 624 048',
  gym_whatsapp text DEFAULT '918078624048',
  gym_email text DEFAULT 'contact@fitplus.in',
  gym_address text DEFAULT 'MANGLAM CITY KALWAR ROAD JAIPUR',
  owner_name text DEFAULT 'Gym Owner',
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
  -- Application parity columns for frontend & API routes
  phone text DEFAULT '+91 8078 624 048',
  whatsapp text DEFAULT '918078624048',
  email text DEFAULT 'contact@fitplus.in',
  address text DEFAULT 'MANGLAM CITY KALWAR ROAD JAIPUR',
  tagline text DEFAULT 'DO IT ACCORDING TO YOU',
  hero_badge_image text DEFAULT '',
  opening_hours text DEFAULT 'Morning: 5:00 AM – 10:00 AM · Evening: 4:30 PM – 10:30 PM',
  reminder_days_threshold integer DEFAULT 7,
  pending_payment_reminder_days integer DEFAULT 5,
  member_announcement text DEFAULT 'Welcome to FIT PLUS!',
  announcement_active boolean DEFAULT true,
  social_links jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Ensure all columns exist even if the table was created earlier with a partial schema
ALTER TABLE public.gym_settings
  ADD COLUMN IF NOT EXISTS gym_name text DEFAULT 'FIT PLUS',
  ADD COLUMN IF NOT EXISTS gym_tagline text DEFAULT 'DO IT ACCORDING TO YOU',
  ADD COLUMN IF NOT EXISTS gym_phone text DEFAULT '+91 8078 624 048',
  ADD COLUMN IF NOT EXISTS gym_whatsapp text DEFAULT '918078624048',
  ADD COLUMN IF NOT EXISTS gym_email text DEFAULT 'contact@fitplus.in',
  ADD COLUMN IF NOT EXISTS gym_address text DEFAULT 'MANGLAM CITY KALWAR ROAD JAIPUR',
  ADD COLUMN IF NOT EXISTS owner_name text DEFAULT 'Gym Owner',
  ADD COLUMN IF NOT EXISTS currency text DEFAULT '₹',
  ADD COLUMN IF NOT EXISTS sunday_status text DEFAULT 'closed',
  ADD COLUMN IF NOT EXISTS weekly_hours jsonb DEFAULT '{
    "monday": { "morning": { "open": "05:00", "close": "10:00", "enabled": true }, "evening": { "open": "16:30", "close": "22:30", "enabled": true }, "closed": false },
    "tuesday": { "morning": { "open": "05:00", "close": "10:00", "enabled": true }, "evening": { "open": "16:30", "close": "22:30", "enabled": true }, "closed": false },
    "wednesday": { "morning": { "open": "05:00", "close": "10:00", "enabled": true }, "evening": { "open": "16:30", "close": "22:30", "enabled": true }, "closed": false },
    "thursday": { "morning": { "open": "05:00", "close": "10:00", "enabled": true }, "evening": { "open": "16:30", "close": "22:30", "enabled": true }, "closed": false },
    "friday": { "morning": { "open": "05:00", "close": "10:00", "enabled": true }, "evening": { "open": "16:30", "close": "22:30", "enabled": true }, "closed": false },
    "saturday": { "morning": { "open": "05:00", "close": "10:00", "enabled": true }, "evening": { "open": "16:30", "close": "22:30", "enabled": true }, "closed": false },
    "sunday": { "morning": { "open": "05:00", "close": "10:00", "enabled": false }, "evening": { "open": "16:30", "close": "22:30", "enabled": false }, "closed": true }
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS homepage_splash jsonb DEFAULT '{
    "enabled": false,
    "active": false,
    "image_url": "",
    "headline": "Welcome to FIT PLUS",
    "subtitle": "Transform your routine with disciplined momentum.",
    "duration_seconds": 7,
    "button_text": "Explore Memberships",
    "button_url": "#memberships"
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS member_splash jsonb DEFAULT '{
    "enabled": false,
    "active": false,
    "image_url": "",
    "headline": "Daily Focus: Push Your Limits",
    "subtitle": "Every check-in brings you closer to Champion status.",
    "duration_seconds": 7,
    "button_text": "View Journey",
    "button_url": "#journey"
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS primary_color text DEFAULT '#3B7BFF',
  ADD COLUMN IF NOT EXISTS accent_color text DEFAULT '#3B7BFF',
  ADD COLUMN IF NOT EXISTS phone text DEFAULT '+91 8078 624 048',
  ADD COLUMN IF NOT EXISTS whatsapp text DEFAULT '918078624048',
  ADD COLUMN IF NOT EXISTS email text DEFAULT 'contact@fitplus.in',
  ADD COLUMN IF NOT EXISTS address text DEFAULT 'MANGLAM CITY KALWAR ROAD JAIPUR',
  ADD COLUMN IF NOT EXISTS tagline text DEFAULT 'DO IT ACCORDING TO YOU',
  ADD COLUMN IF NOT EXISTS hero_badge_image text DEFAULT '',
  ADD COLUMN IF NOT EXISTS opening_hours text DEFAULT 'Morning: 5:00 AM – 10:00 AM · Evening: 4:30 PM – 10:30 PM',
  ADD COLUMN IF NOT EXISTS reminder_days_threshold integer DEFAULT 7,
  ADD COLUMN IF NOT EXISTS pending_payment_reminder_days integer DEFAULT 5,
  ADD COLUMN IF NOT EXISTS member_announcement text DEFAULT 'Welcome to FIT PLUS!',
  ADD COLUMN IF NOT EXISTS announcement_active boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS social_links jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now();

-- 2. Enable Row-Level Security
ALTER TABLE public.gym_settings ENABLE ROW LEVEL SECURITY;

-- 3. Public SELECT Policy
DROP POLICY IF EXISTS "Public can view gym settings" ON public.gym_settings;
DROP POLICY IF EXISTS "public read settings" ON public.gym_settings;
DROP POLICY IF EXISTS "public read gym settings" ON public.gym_settings;

CREATE POLICY "Public can view gym settings"
  ON public.gym_settings FOR SELECT
  USING (true);

-- 4. Authenticated User UPDATE/INSERT Policy
DROP POLICY IF EXISTS "Authenticated users can update gym settings" ON public.gym_settings;
CREATE POLICY "Authenticated users can update gym settings"
  ON public.gym_settings FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can insert gym settings" ON public.gym_settings;
CREATE POLICY "Authenticated users can insert gym settings"
  ON public.gym_settings FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- 5. Insert one default baseline row if table is empty
INSERT INTO public.gym_settings (
  id,
  gym_name,
  gym_tagline,
  gym_phone,
  gym_whatsapp,
  gym_email,
  gym_address,
  owner_name,
  currency,
  sunday_status,
  primary_color,
  accent_color,
  phone,
  whatsapp,
  email,
  address,
  tagline
)
SELECT
  gen_random_uuid(),
  'FIT PLUS',
  'DO IT ACCORDING TO YOU',
  '+91 8078 624 048',
  '918078624048',
  'contact@fitplus.in',
  'MANGLAM CITY KALWAR ROAD JAIPUR',
  'Gym Owner',
  '₹',
  'closed',
  '#3B7BFF',
  '#3B7BFF',
  '+91 8078 624 048',
  '918078624048',
  'contact@fitplus.in',
  'MANGLAM CITY KALWAR ROAD JAIPUR',
  'DO IT ACCORDING TO YOU'
WHERE NOT EXISTS (SELECT 1 FROM public.gym_settings);
