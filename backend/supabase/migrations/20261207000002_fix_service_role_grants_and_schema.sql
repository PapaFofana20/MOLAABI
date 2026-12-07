-- ============================================================
-- MOLAABI — Correctif : droits service_role + colonnes manquantes
-- Erreur visée : 42501 "permission denied for table ..."
--
-- Contexte : les policies RLS étaient bien présentes, mais le rôle
-- service_role (utilisé par le backend) n'avait AUCUN privilège
-- GRANT sur les tables. PostgREST refuse donc la requête avant même
-- d'évaluer RLS. Les fonctions RPC fonctionnaient car SECURITY DEFINER.
--
-- Idempotent : peut être rejoué sans risque.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Colonnes attendues par le backend mais absentes en base
-- ------------------------------------------------------------

-- categories : le POST écrit tagline/image, le mapper lit les deux.
alter table public.categories
  add column if not exists tagline text,
  add column if not exists image text,
  add column if not exists updated_at timestamptz not null default now();

-- settings : le mapper lit/écrit toutes ces colonnes.
alter table public.settings
  add column if not exists logo_url text,
  add column if not exists whatsapp text,
  add column if not exists opening_hours text,
  add column if not exists instagram text,
  add column if not exists facebook text,
  add column if not exists tiktok text,
  add column if not exists delivery_info text,
  add column if not exists payment_methods jsonb not null default '{"cash_on_delivery": true}'::jsonb;

-- ------------------------------------------------------------
-- 2. Droits : le backend s'authentifie avec la clé service_role
-- ------------------------------------------------------------

grant usage on schema public to service_role;

grant select, insert, update, delete on table
  public.categories,
  public.products,
  public.orders,
  public.order_items,
  public.settings,
  public.admin_users,
  public.revoked_tokens
to service_role;

grant usage, select on all sequences in schema public to service_role;

-- Les futures tables/sequences créées dans le schéma public seront
-- accessibles à service_role sans oubli de GRANT.
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;

alter default privileges in schema public
  grant usage, select on sequences to service_role;

-- ------------------------------------------------------------
-- 3. Ligne singleton settings (sinon PUT /api/settings renvoie 404)
-- ------------------------------------------------------------

do $$
begin
  if not exists (select 1 from public.settings where id = 1) then
    insert into public.settings (id) values (1);
  end if;
exception when others then
  -- id est peut-être une identity GENERATED ALWAYS : on laisse la base choisir.
  raise notice 'Seed settings ignoré : %', sqlerrm;
end $$;

-- ------------------------------------------------------------
-- 4. Vérification : chaque ligne doit afficher t / t
-- ------------------------------------------------------------

select 'categories' as table_name,
       has_table_privilege('service_role', 'public.categories', 'SELECT') as can_select,
       has_table_privilege('service_role', 'public.categories', 'INSERT') as can_insert
union all
select 'products',
       has_table_privilege('service_role', 'public.products', 'SELECT'),
       has_table_privilege('service_role', 'public.products', 'INSERT')
union all
select 'orders',
       has_table_privilege('service_role', 'public.orders', 'SELECT'),
       has_table_privilege('service_role', 'public.orders', 'INSERT')
union all
select 'order_items',
       has_table_privilege('service_role', 'public.order_items', 'SELECT'),
       has_table_privilege('service_role', 'public.order_items', 'INSERT')
union all
select 'settings',
       has_table_privilege('service_role', 'public.settings', 'SELECT'),
       has_table_privilege('service_role', 'public.settings', 'INSERT')
union all
select 'admin_users',
       has_table_privilege('service_role', 'public.admin_users', 'SELECT'),
       has_table_privilege('service_role', 'public.admin_users', 'INSERT')
union all
select 'revoked_tokens',
       has_table_privilege('service_role', 'public.revoked_tokens', 'SELECT'),
       has_table_privilege('service_role', 'public.revoked_tokens', 'INSERT');
