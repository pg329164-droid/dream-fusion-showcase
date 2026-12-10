alter table public.orders
  add column if not exists customer_name text not null default '',
  add column if not exists phone text not null default '',
  add column if not exists address jsonb not null default '{}'::jsonb,
  add column if not exists payment_method text not null default 'COD',
  add column if not exists upi_id text;

alter table public.orders enable row level security;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'orders'
  loop
    execute format('drop policy %I on public.orders', existing_policy.policyname);
  end loop;
end;
$$;

update public.orders
set status = case lower(status)
  when 'pending' then 'Processing'
  when 'processing' then 'Processing'
  when 'confirmed' then 'Confirmed'
  when 'shipped' then 'Shipped'
  when 'delivered' then 'Delivered'
  when 'cancelled' then 'Cancelled'
  when 'canceled' then 'Cancelled'
  else status
end
where lower(status) in ('pending', 'processing', 'confirmed', 'shipped', 'delivered', 'cancelled', 'canceled');

drop policy if exists "Customers and admins can read orders" on public.orders;
create policy "Customers and admins can read orders"
  on public.orders for select to authenticated
  using (user_id = auth.uid() or public.has_role('admin', auth.uid()));

drop policy if exists "Admins can update orders" on public.orders;
create policy "Admins can update orders"
  on public.orders for update to authenticated
  using (public.has_role('admin', auth.uid()))
  with check (public.has_role('admin', auth.uid()));

create or replace function public.place_order(
  p_customer_name text,
  p_phone text,
  p_address jsonb,
  p_payment_method text,
  p_upi_id text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_total numeric;
  v_items jsonb;
  v_order_id uuid;
begin
  if v_user_id is null then
    raise exception 'Sign in to place an order';
  end if;
  if coalesce(length(trim(p_customer_name)), 0) < 2
    or coalesce(p_phone, '') !~ '^[0-9]{10}$'
    or p_address is null
    or coalesce(trim(p_address->>'house'), '') = ''
    or coalesce(trim(p_address->>'street'), '') = ''
    or coalesce(trim(p_address->>'city'), '') = ''
    or coalesce(trim(p_address->>'state'), '') = ''
    or coalesce(p_address->>'pincode', '') !~ '^[0-9]{6}$'
    or coalesce(p_payment_method, '') not in ('UPI', 'COD')
    or (p_payment_method = 'UPI' and coalesce(trim(p_upi_id), '') !~ '^[^@[:space:]]+@[^@[:space:]]+$') then
    raise exception 'Invalid checkout details';
  end if;

  select sum(p.price * ci.quantity),
    jsonb_agg(jsonb_build_object(
      'product_id', p.id,
      'name', p.name,
      'image_url', p.image_url,
      'price', p.price,
      'size', ci.size,
      'quantity', ci.quantity
    ))
  into v_total, v_items
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.user_id = v_user_id;

  if v_total is null or v_items is null then
    raise exception 'Your cart is empty or contains unavailable items';
  end if;

  insert into public.orders (
    user_id, customer_name, phone, address, payment_method, upi_id,
    items, total, status
  ) values (
    v_user_id, trim(p_customer_name), p_phone, p_address, p_payment_method,
    nullif(trim(p_upi_id), ''), v_items, v_total, 'Processing'
  ) returning id into v_order_id;

  delete from public.cart_items where user_id = v_user_id;
  return v_order_id;
end;
$$;

revoke all on function public.place_order(text, text, jsonb, text, text) from public, anon;
grant execute on function public.place_order(text, text, jsonb, text, text) to authenticated;

create or replace function public.cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to cancel an order';
  end if;

  update public.orders
  set status = 'Cancelled'
  where id = p_order_id
    and user_id = auth.uid()
    and status in ('Processing', 'Confirmed');

  if not found then
    raise exception 'This order can no longer be cancelled';
  end if;
end;
$$;

revoke all on function public.cancel_order(uuid) from public, anon;
grant execute on function public.cancel_order(uuid) to authenticated;
