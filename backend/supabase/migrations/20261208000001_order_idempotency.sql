-- ============================================================
-- MOLAABI — Idempotence de la création de commandes (audit 2026-12-08, #4)
--
-- Le frontend envoie déjà un en-tête Idempotency-Key mais le backend ne le
-- lisait pas : un double-clic ou un retry réseau créait deux commandes et
-- décrémentait le stock deux fois.
--
-- La clé est stockée avec la réponse mise en cache. Un rejeu strictement
-- identique renvoie la commande déjà créée.
-- Idempotent : peut être rejoué sans risque.
-- ============================================================

create table if not exists public.idempotency_keys (
  key text primary key,
  scope text not null default 'orders',
  response jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);

create index if not exists idempotency_keys_expires_at_idx
  on public.idempotency_keys (expires_at);

alter table public.idempotency_keys enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'idempotency_keys'
      and policyname = 'Service role full access'
  ) then
    create policy "Service role full access" on public.idempotency_keys
      for all using (auth.role() = 'service_role');
  end if;
end $$;

grant select, insert, update, delete on table public.idempotency_keys to service_role;

-- Nettoyage des clés expirées (appelable par cron ou manuellement).
create or replace function public.cleanup_expired_idempotency_keys()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  delete from public.idempotency_keys where expires_at <= now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.cleanup_expired_idempotency_keys() from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.cleanup_expired_idempotency_keys() from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on function public.cleanup_expired_idempotency_keys() from authenticated;
  end if;
end $$;
grant execute on function public.cleanup_expired_idempotency_keys() to service_role;
