-- ============================================================
-- MOLAABI — Correctifs d'intégrité et de sécurité (audit 2026-12-08)
-- Idempotent : peut être rejoué sans risque.
-- ============================================================

-- 1. Colonnes nécessaires aux correctifs applicatifs
-- ------------------------------------------------------------
alter table public.orders
  add column if not exists history jsonb not null default '[]'::jsonb;

alter table public.order_items
  add column if not exists category_id text;

-- 2. Fonctions SECURITY DEFINER : search_path explicite (anti-hijacking)
-- ------------------------------------------------------------
create or replace function public.revoke_token(p_jti text, p_expires_at timestamptz)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.revoked_tokens (jti, expires_at)
  values (p_jti, p_expires_at)
  on conflict (jti) do update set expires_at = excluded.expires_at;
end;
$$;

create or replace function public.is_token_revoked(p_jti text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_expires_at timestamptz;
begin
  select expires_at into v_expires_at
  from public.revoked_tokens
  where jti = p_jti;

  if v_expires_at is null then
    return false;
  end if;
  if v_expires_at <= now() then
    delete from public.revoked_tokens where jti = p_jti;
    return false;
  end if;
  return true;
end;
$$;

create or replace function public.cleanup_expired_revoked_tokens()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  delete from public.revoked_tokens where expires_at <= now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function public.decrement_product_stock(
  p_product_id uuid,
  p_quantity integer,
  p_updated_at timestamptz default now()
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_current_stock integer;
begin
  select stock into v_current_stock
  from public.products
  where id = p_product_id
  for update;

  if v_current_stock is null then
    raise exception 'Product not found: %', p_product_id;
  end if;
  if v_current_stock < p_quantity then
    return false;
  end if;

  update public.products
  set stock = v_current_stock - p_quantity,
      updated_at = p_updated_at
  where id = p_product_id;
  return true;
end;
$$;

-- 3. Batch atomique : une rupture annule TOUS les décréments (E-01)
-- ------------------------------------------------------------
create or replace function public.decrement_multiple_product_stock(
  p_items jsonb,
  p_updated_at timestamptz default now()
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_success boolean;
begin
  -- Tout est exécuté dans la transaction de l'appel RPC : une exception
  -- annule les décréments déjà effectués dans cette même fonction.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;

    if v_quantity is null or v_quantity <= 0 then
      raise exception 'Invalid quantity for product %', v_product_id;
    end if;

    v_success := public.decrement_product_stock(v_product_id, v_quantity, p_updated_at);
    if not v_success then
      raise exception 'Insufficient stock for product %', v_product_id;
    end if;
  end loop;

  return '[]'::jsonb;
end;
$$;

create or replace function public.restore_product_stock(
  p_product_id uuid,
  p_quantity integer,
  p_updated_at timestamptz default now()
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.products
  set stock = stock + p_quantity,
      updated_at = p_updated_at
  where id = p_product_id;
  if not found then
    raise exception 'Product not found for stock restoration: %', p_product_id;
  end if;
end;
$$;

create or replace function public.set_product_stock(
  p_product_id uuid,
  p_quantity integer,
  p_updated_at timestamptz default now()
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.products
  set stock = p_quantity,
      updated_at = p_updated_at
  where id = p_product_id;
  if not found then
    raise exception 'Product not found for stock set: %', p_product_id;
  end if;
end;
$$;

-- 4. Droits d'exécution : service_role uniquement (M-05)
-- ------------------------------------------------------------
do $$
declare
  fn text;
  r text;
begin
  for fn in
    select unnest(array[
      'public.revoke_token(text, timestamptz)',
      'public.is_token_revoked(text)',
      'public.cleanup_expired_revoked_tokens()',
      'public.decrement_product_stock(uuid, integer, timestamptz)',
      'public.decrement_multiple_product_stock(jsonb, timestamptz)',
      'public.restore_product_stock(uuid, integer, timestamptz)',
      'public.set_product_stock(uuid, integer, timestamptz)'
    ])
  loop
    execute format('revoke all on function %s from public', fn);
    foreach r in array array['anon', 'authenticated'] loop
      if exists (select 1 from pg_roles where rolname = r) then
        execute format('revoke all on function %s from %I', fn, r);
      end if;
    end loop;
    execute format('grant execute on function %s to service_role', fn);
  end loop;
end $$;
