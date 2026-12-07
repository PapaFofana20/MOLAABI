-- Revoked tokens table for persistent JWT blacklist
-- Stores JWT IDs (jti) with their expiration time for efficient cleanup

create table if not exists public.revoked_tokens (
  jti text primary key,
  expires_at timestamptz not null,
  revoked_at timestamptz not null default now()
);

-- Index for efficient cleanup of expired tokens
create index if not exists revoked_tokens_expires_at_idx on public.revoked_tokens (expires_at);

-- RLS: Only service role can manage revoked tokens (no direct client access)
alter table public.revoked_tokens enable row level security;

create policy "Service role full access" on public.revoked_tokens
  for all using (auth.role() = 'service_role');

-- Function to revoke a token (upsert)
create or replace function public.revoke_token(p_jti text, p_expires_at timestamptz)
returns void
language plpgsql
security definer
as $$
begin
  insert into public.revoked_tokens (jti, expires_at)
  values (p_jti, p_expires_at)
  on conflict (jti) do update set expires_at = excluded.expires_at;
end;
$$;

-- Function to check if a token is revoked
create or replace function public.is_token_revoked(p_jti text)
returns boolean
language plpgsql
security definer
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
    -- Token expired, clean up
    delete from public.revoked_tokens where jti = p_jti;
    return false;
  end if;

  return true;
end;
$$;

-- Function to clean up expired tokens (can be called via pg_cron or manually)
create or replace function public.cleanup_expired_revoked_tokens()
returns integer
language plpgsql
security definer
as $$
declare
  v_count integer;
begin
  delete from public.revoked_tokens
  where expires_at <= now();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Grant execute to service role
grant execute on function public.revoke_token(text, timestamptz) to service_role;
grant execute on function public.is_token_revoked(text) to service_role;
grant execute on function public.cleanup_expired_revoked_tokens() to service_role;