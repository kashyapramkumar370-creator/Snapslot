-- Clerk-compatible cloud persistence table for SnapSlot
-- Stores per-user account state (Clerk user_id / demo id) and shared marketplace state
-- Accessed strictly via backend API using SUPABASE_SECRET_KEY (service_role).

create table if not exists public.snapslot_app_state (
  state_key text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.snapslot_app_state enable row level security;

-- Lock down direct anon/client table access; backend API uses service_role key
revoke all on table public.snapslot_app_state from anon, authenticated;
grant select, insert, update, delete on table public.snapslot_app_state to service_role;
