-- ============================================================
-- MOLAABI — File d'attente des notifications de commande
--
-- Objectif : garantir qu'une commande finit par être notifiée au gérant
-- même si WhatsApp (CallMeBot) échoue momentanément, et survivre aux
-- redémarrages du backend (Render redémarre après inactivité).
--
-- Chaque ligne représente une notification à envoyer. Le worker la prend,
-- tente l'envoi, puis la marque `sent`, la replanifie (`pending` avec un
-- `next_attempt_at` plus lointain) ou l'abandonne après épuisement.
--
-- Idempotent : peut être rejoué sans risque.
-- ============================================================

create table if not exists public.order_notifications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  channel text not null default 'whatsapp',
  status text not null default 'pending',
  attempts integer not null default 0,
  max_attempts integer not null default 6,
  last_error text,
  next_attempt_at timestamptz not null default now(),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Une seule notification par commande et par canal : un rejeu de commande
  -- idempotent ne doit pas produire un second message au gérant.
  constraint order_notifications_order_channel_key unique (order_id, channel),
  constraint order_notifications_status_check check (status in ('pending', 'sent', 'failed'))
);

-- Le worker interroge les notifications dues : index dédié.
create index if not exists order_notifications_due_idx
  on public.order_notifications (next_attempt_at)
  where status = 'pending';

-- Purge des notifications traitées anciennes (garde l'historique récent).
create index if not exists order_notifications_created_at_idx
  on public.order_notifications (created_at);

alter table public.order_notifications enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'order_notifications'
      and policyname = 'Service role full access'
  ) then
    create policy "Service role full access" on public.order_notifications
      for all using (auth.role() = 'service_role');
  end if;
end $$;

grant select, insert, update, delete on table public.order_notifications to service_role;

-- Nettoyage des notifications traitées de plus de 30 jours.
create or replace function public.cleanup_order_notifications()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  delete from public.order_notifications
  where status in ('sent', 'failed')
    and created_at < now() - interval '30 days';
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.cleanup_order_notifications() from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.cleanup_order_notifications() from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on function public.cleanup_order_notifications() from authenticated;
  end if;
end $$;
grant execute on function public.cleanup_order_notifications() to service_role;
