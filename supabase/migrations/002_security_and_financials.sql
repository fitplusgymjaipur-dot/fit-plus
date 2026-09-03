-- ==========================================================
-- FIT PLUS GYM — MIGRATION 002: PAYMENT RLS & SECURITY AUDIT
-- ==========================================================

-- 1. Ensure financial columns exist on invoices
alter table if exists public.invoices
  add column if not exists original_amount numeric(10, 2),
  add column if not exists discount_amount numeric(10, 2) default 0,
  add column if not exists final_amount numeric(10, 2),
  add column if not exists paid_amount numeric(10, 2),
  add column if not exists balance_amount numeric(10, 2) default 0,
  add column if not exists secure_token text;

-- 2. Ensure financial columns exist on memberships
alter table if exists public.memberships
  add column if not exists original_amount numeric(10, 2),
  add column if not exists discount_amount numeric(10, 2) default 0,
  add column if not exists final_amount numeric(10, 2),
  add column if not exists paid_amount numeric(10, 2),
  add column if not exists balance_amount numeric(10, 2) default 0;

-- 3. Row Level Security for Payments
alter table if exists public.payments enable row level security;

do $$ begin
  drop policy if exists "read own payments" on public.payments;
  create policy "read own payments" on public.payments for select using (
    auth.uid() = user_id or (select role from public.profiles where id = auth.uid()) = 'admin'
  );
exception when others then null;
end $$;

-- 4. Invoices Secure Token / Owner Access
do $$ begin
  drop policy if exists "read own invoices" on public.invoices;
  create policy "read own invoices" on public.invoices for select using (
    auth.uid() = user_id or (select role from public.profiles where id = auth.uid()) = 'admin'
  );
exception when others then null;
end $$;

-- 5. Membership Enquiries: Members cannot read inquiries, only Admin
do $$ begin
  drop policy if exists "admin read enquiries" on public.membership_enquiries;
  create policy "admin read enquiries" on public.membership_enquiries for select using (
    (select role from public.profiles where id = auth.uid()) = 'admin'
  );
exception when others then null;
end $$;
