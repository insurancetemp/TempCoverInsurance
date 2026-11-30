-- Add No Claims Bonus years to quote and policy records.
-- Run this in the Supabase SQL Editor before using the new form fields.
alter table public.quotes
  add column if not exists ncb_years integer not null default 0
  check (ncb_years between 0 and 20);

alter table public.policies
  add column if not exists ncb_years integer not null default 0
  check (ncb_years between 0 and 20);
