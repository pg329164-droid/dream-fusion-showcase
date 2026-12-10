do $$
begin
  create type public.app_role as enum ('admin', 'user');
exception
  when duplicate_object then null;
end;
$$;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  price numeric(12, 2) not null check (price >= 0),
  mrp numeric(12, 2) not null default 0,
  image_url text not null default '',
  color text not null default '',
  sizes text[] not null default array['M', 'L']::text[],
  tag text not null default '',
  description text not null default '',
  category text not null default 'Oversized Tees',
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  quantity integer not null default 1 check (quantity > 0),
  size text not null,
  created_at timestamptz not null default now(),
  unique (user_id, product_id, size)
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null default 'user',
  unique (user_id, role)
);

create table if not exists public.site_settings (
  key text primary key,
  value text not null default ''
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  items jsonb not null default '[]'::jsonb,
  total numeric(12, 2) not null default 0 check (total >= 0),
  status text not null default 'Processing',
  created_at timestamptz not null default now()
);

create or replace function public.has_role(_role public.app_role, _user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and role = _role
      and _user_id = auth.uid()
  );
$$;

alter table public.products enable row level security;
alter table public.cart_items enable row level security;
alter table public.user_roles enable row level security;
alter table public.site_settings enable row level security;
alter table public.orders enable row level security;

drop policy if exists "Anyone can read products" on public.products;
create policy "Anyone can read products"
  on public.products for select to anon, authenticated using (true);

drop policy if exists "Admins can manage products" on public.products;
create policy "Admins can manage products"
  on public.products for all to authenticated
  using (public.has_role('admin', auth.uid()))
  with check (public.has_role('admin', auth.uid()));

drop policy if exists "Users can read their cart" on public.cart_items;
create policy "Users can read their cart"
  on public.cart_items for select to authenticated using (user_id = auth.uid());

drop policy if exists "Users can add to their cart" on public.cart_items;
create policy "Users can add to their cart"
  on public.cart_items for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "Users can update their cart" on public.cart_items;
create policy "Users can update their cart"
  on public.cart_items for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "Users can remove from their cart" on public.cart_items;
create policy "Users can remove from their cart"
  on public.cart_items for delete to authenticated using (user_id = auth.uid());

drop policy if exists "Users can read their role" on public.user_roles;
create policy "Users can read their role"
  on public.user_roles for select to authenticated using (user_id = auth.uid());

drop policy if exists "Anyone can read site settings" on public.site_settings;
create policy "Anyone can read site settings"
  on public.site_settings for select to anon, authenticated using (true);

drop policy if exists "Admins can manage site settings" on public.site_settings;
create policy "Admins can manage site settings"
  on public.site_settings for all to authenticated
  using (public.has_role('admin', auth.uid()))
  with check (public.has_role('admin', auth.uid()));

grant select on public.products, public.site_settings to anon, authenticated;
grant insert, update, delete on public.products, public.site_settings to authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;
grant select on public.user_roles to authenticated;
grant select on public.orders to authenticated;
grant update (status) on public.orders to authenticated;
revoke all on function public.has_role(public.app_role, uuid) from public, anon;
grant execute on function public.has_role(public.app_role, uuid) to authenticated;
