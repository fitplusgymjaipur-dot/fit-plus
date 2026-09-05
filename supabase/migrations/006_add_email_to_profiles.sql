-- ==========================================================
-- FIT PLUS GYM — MIGRATION 006: ADD EMAIL TO PROFILES
-- Idempotent schema enhancement to support member auth & email.
-- ==========================================================

ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS email text;

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
