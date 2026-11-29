-- Run this whole file in Supabase > SQL Editor
create table states(name text primary key);
create table categories(name text primary key);
insert into states values('Kano'),('Kaduna'),('Zaria'),('Abuja'),('Katsina'),('Jigawa'),('Lagos');
insert into categories values('Fashion'),('Food'),('Henna'),('Beauty'),('Home & Kitchen'),('Accessories');

create table vendors(
  id uuid primary key references auth.users on delete cascade,
  vch_id int unique not null check (vch_id between 1 and 9999),
  business_name text not null check (char_length(business_name) between 2 and 60),
  slug text unique not null,
  owner_name text not null check (char_length(owner_name) between 2 and 60),
  state text not null references states(name),
  category text not null references categories(name),
  whatsapp text not null check (whatsapp ~ '^[0-9+]{10,15}$'),
  bio text check (char_length(bio)<=300),
  photo_url text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  created_at timestamptz default now());

create table products(
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references vendors(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  price numeric not null check (price>=0),
  description text check (char_length(description)<=1000),
  category text references categories(name),
  image_url text,
  created_at timestamptz default now());

create table complaints(
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  vendor_name text not null check (char_length(vendor_name) between 2 and 80),
  issue text not null check (char_length(issue) between 3 and 120),
  message text not null check (char_length(message) between 5 and 2000),
  status text not null default 'New' check (status in ('New','In Progress','Resolved')),
  created_at timestamptz default now());

create table admins(user_id uuid primary key references auth.users on delete cascade);
create function is_admin() returns boolean language sql security definer stable as
$$ select exists(select 1 from admins where user_id=auth.uid()) $$;

-- Max 20 products per vendor
create function limit_products() returns trigger language plpgsql as $$
begin if (select count(*) from products where vendor_id=new.vendor_id)>=20
 then raise exception 'Limit reached: max 20 products'; end if; return new; end $$;
create trigger trg_limit before insert on products for each row execute function limit_products();

-- Vendors cannot change their own status or VCH ID
create function protect_vendor() returns trigger language plpgsql as $$
begin if not is_admin() then new.status:=old.status; new.vch_id:=old.vch_id; new.slug:=old.slug; end if; return new; end $$;
create trigger trg_protect before update on vendors for each row execute function protect_vendor();

alter table vendors enable row level security;
alter table products enable row level security;
alter table complaints enable row level security;
alter table states enable row level security;
alter table categories enable row level security;
alter table admins enable row level security;

create policy "public sees approved shops" on vendors for select using (status='approved' or id=auth.uid() or is_admin());
create policy "vendor signs up as pending" on vendors for insert with check (id=auth.uid() and status='pending');
create policy "vendor edits own shop" on vendors for update using (id=auth.uid()) with check (id=auth.uid());
create policy "admin manages vendors" on vendors for all using (is_admin());

create policy "public sees products of approved shops" on products for select
  using (exists(select 1 from vendors v where v.id=vendor_id and v.status='approved') or vendor_id=auth.uid() or is_admin());
create policy "vendor adds own product" on products for insert
  with check (vendor_id=auth.uid() and exists(select 1 from vendors v where v.id=auth.uid() and v.status='approved'));
create policy "vendor edits own product" on products for update using (vendor_id=auth.uid()) with check (vendor_id=auth.uid());
create policy "vendor deletes own product" on products for delete using (vendor_id=auth.uid());
create policy "admin manages products" on products for all using (is_admin());

create policy "anyone can complain" on complaints for insert with check (status='New');
create policy "admin reads complaints" on complaints for select using (is_admin());
create policy "admin updates complaints" on complaints for update using (is_admin());
create policy "admin deletes complaints" on complaints for delete using (is_admin());

create policy "read states" on states for select using (true);
create policy "read categories" on categories for select using (true);
create policy "admin edits states" on states for all using (is_admin());
create policy "admin edits categories" on categories for all using (is_admin());

-- Storage bucket for photos
insert into storage.buckets(id,name,public) values('vch','vch',true) on conflict do nothing;
create policy "public read photos" on storage.objects for select using (bucket_id='vch');
create policy "vendor uploads to own folder" on storage.objects for insert to authenticated
  with check (bucket_id='vch' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "vendor deletes own photos" on storage.objects for delete to authenticated
  using (bucket_id='vch' and (storage.foldername(name))[1]=auth.uid()::text);

-- AFTER you sign up yourself, make yourself admin:
-- insert into admins select id from auth.users where email='YOUR_EMAIL_HERE';
