-- Atomic stock decrement function for race-condition-free order processing
-- Uses SELECT ... FOR UPDATE to lock rows and prevent overselling

create or replace function public.decrement_product_stock(
  p_product_id uuid,
  p_quantity integer,
  p_updated_at timestamptz default now()
)
returns boolean
language plpgsql
security definer
as $$
declare
  v_current_stock integer;
begin
  -- Lock the product row for update to prevent concurrent modifications
  select stock into v_current_stock
  from public.products
  where id = p_product_id
  for update;

  if v_current_stock is null then
    raise exception 'Product not found: %', p_product_id;
  end if;

  if v_current_stock < p_quantity then
    return false; -- Insufficient stock
  end if;

  update public.products
  set stock = v_current_stock - p_quantity,
      updated_at = p_updated_at
  where id = p_product_id;

  return true;
end;
$$;

-- Batch version for multiple products in a single transaction
create or replace function public.decrement_multiple_product_stock(
  p_items jsonb, -- array of {product_id: uuid, quantity: integer}
  p_updated_at timestamptz default now()
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_success boolean;
  v_failed_items jsonb := '[]'::jsonb;
begin
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;

    v_success := public.decrement_product_stock(v_product_id, v_quantity, p_updated_at);

    if not v_success then
      v_failed_items := v_failed_items || jsonb_build_object(
        'product_id', v_product_id,
        'quantity', v_quantity
      );
    end if;
  end loop;

  return v_failed_items;
end;
$$;

-- Function to restore stock (for order cancellation)
create or replace function public.restore_product_stock(
  p_product_id uuid,
  p_quantity integer,
  p_updated_at timestamptz default now()
)
returns void
language plpgsql
security definer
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

-- Function to set stock to specific quantity (for order reactivation from cancelled)
create or replace function public.set_product_stock(
  p_product_id uuid,
  p_quantity integer,
  p_updated_at timestamptz default now()
)
returns void
language plpgsql
security definer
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

grant execute on function public.decrement_product_stock(uuid, integer, timestamptz) to service_role;
grant execute on function public.decrement_multiple_product_stock(jsonb, timestamptz) to service_role;
grant execute on function public.restore_product_stock(uuid, integer, timestamptz) to service_role;
grant execute on function public.set_product_stock(uuid, integer, timestamptz) to service_role;