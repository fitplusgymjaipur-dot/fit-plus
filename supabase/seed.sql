-- ==========================================================
-- FIT PLUS GYM — SEED DATA
-- ==========================================================

-- 1. Initial Gym Settings
insert into public.gym_settings (id, gym_name, phone, whatsapp, email, address, opening_hours, reminder_days_threshold)
values (
  1,
  'Fit Plus Gym',
  '+91 99999 99999',
  '919999999999',
  'contact@fitplusgym.com',
  'Fit Plus Gym, Elite Avenue, Sports District',
  '5:30 AM – 10:30 PM',
  7
) on conflict (id) do nothing;

-- 2. Default Membership Plans
insert into public.membership_plans (name, amount, duration_months, features, active)
values
  ('1 MONTH', 1000.00, 1, array['Full gym access', 'Locker access', 'Trainer floor support', 'Streak & attendance tracking'], true),
  ('3 MONTHS', 2500.00, 3, array['Full gym access', 'Personal fitness journey', 'Locker access', 'Streak & attendance tracking', 'Fitness consultation'], true),
  ('CUSTOM PLAN', 0.00, 0, array['Personalized duration', 'Tailored workout coaching', 'Priority facility access', 'Flexible timing'], true);
