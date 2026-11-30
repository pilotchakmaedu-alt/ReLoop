-- =============================================================================
-- ReLoop — Supabase schema
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- Safe to re-run: it drops and recreates the ReLoop tables (this DELETES their data).
-- =============================================================================

drop table if exists public.reviews   cascade;
drop table if exists public.bookings  cascade;
drop table if exists public.products  cascade;
drop table if exists public.waitlist  cascade;
drop table if exists public.contacts  cascade;
drop table if exists public.profiles  cascade;

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------

-- One row per signed-up user. Created automatically by a trigger on auth.users.
create table public.profiles (
  id        uuid primary key references auth.users(id) on delete cascade,
  name      text    not null check (char_length(name) between 1 and 80),
  email     text    not null,
  role      text    not null default 'both' check (role in ('renter','owner','both')),
  college   text    not null default '' check (char_length(college) <= 120),
  plan      text    not null default 'Free' check (plan in ('Free','Premium Seller')),
  earnings  integer not null default 0,
  joined_at date    not null default current_date
);

create table public.products (
  id            text primary key default ('prd-' || replace(gen_random_uuid()::text, '-', '')),
  passport_id   text not null unique,
  name          text not null check (char_length(name) between 1 and 120),
  category      text not null check (category in ('Cameras','Laptops','Bicycles','Accessories')),
  emoji         text not null default '📦',
  rent_price    integer not null default 0 check (rent_price >= 0),
  rent_unit     text not null default 'day' check (rent_unit in ('day','week','month')),
  resale_price  integer not null default 0 check (resale_price >= 0),
  deposit       integer not null default 0 check (deposit >= 0),
  owner_id      uuid references public.profiles(id) on delete cascade,  -- NULL = ReLoop demo listing
  owner_name    text not null,
  rating        numeric(3,1) not null default 5.0,
  reviews_count integer not null default 0,
  rentals_count integer not null default 0,
  condition     text not null default 'Excellent' check (condition in ('Like New','Excellent','Good')),
  listed_since  text not null default '',
  last_service  text not null default '',
  verified      boolean not null default false,
  featured      boolean not null default false,
  mode          text not null default 'both' check (mode in ('both','rent','resale')),
  description   text not null default '' check (char_length(description) <= 1000),
  created_at    timestamptz not null default now()
);
create index products_owner_idx on public.products(owner_id);

create table public.bookings (
  id           text primary key default ('bk-' || replace(gen_random_uuid()::text, '-', '')),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  product_id   text references public.products(id) on delete set null,
  product_name text not null,
  type         text not null check (type in ('rent','resale')),
  duration     integer not null default 1,
  unit         text,
  total_paid   integer not null,
  deposit      integer not null default 0,
  status       text not null,
  reviewed     boolean not null default false,
  created_at   timestamptz not null default now()
);
create index bookings_user_idx on public.bookings(user_id);

create table public.reviews (
  id         bigint generated always as identity primary key,
  product_id text not null references public.products(id) on delete cascade,
  user_id    uuid references public.profiles(id) on delete set null,
  user_name  text not null,
  rating     integer not null check (rating between 1 and 5),
  text       text not null check (char_length(text) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index reviews_product_idx on public.reviews(product_id);

create table public.waitlist (
  id         bigint generated always as identity primary key,
  name       text not null check (char_length(name) between 1 and 100),
  email      text not null check (char_length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  campus     text not null default '' check (char_length(campus) <= 120),
  created_at timestamptz not null default now()
);
create unique index waitlist_email_key on public.waitlist (lower(email));

create table public.contacts (
  id         bigint generated always as identity primary key,
  name       text not null check (char_length(name) between 1 and 100),
  email      text not null check (char_length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  topic      text not null default '' check (char_length(topic) <= 100),
  message    text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- New auth user -> profile row (name/college/role come from the signup form)
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, role, college)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1)), 80),
    new.email,
    case when new.raw_user_meta_data->>'role' in ('renter','owner','both')
         then new.raw_user_meta_data->>'role' else 'both' end,
    left(coalesce(new.raw_user_meta_data->>'college', ''), 120)
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Products: when a logged-in browser inserts a listing, the server decides who owns
-- it and whether it starts verified/featured. The client can't forge these.
-- (SQL-editor / service-role inserts, e.g. seed.sql, have no auth.uid() and pass through.)
-- -----------------------------------------------------------------------------
create or replace function public.products_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan text;
  v_name text;
begin
  if auth.uid() is not null then
    select plan, name into v_plan, v_name from public.profiles where id = auth.uid();
    if not found then
      raise exception 'Profile not found';
    end if;
    new.owner_id      := auth.uid();
    new.owner_name    := v_name;
    new.rating        := 5.0;
    new.reviews_count := 0;
    new.rentals_count := 0;
    new.verified      := (v_plan = 'Premium Seller');
    new.featured      := (v_plan = 'Premium Seller');
  end if;
  return new;
end;
$$;

create trigger products_before_insert
  before insert on public.products
  for each row execute function public.products_before_insert();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.bookings enable row level security;
alter table public.reviews  enable row level security;
alter table public.waitlist enable row level security;
alter table public.contacts enable row level security;

-- profiles: you can read only your own row. Nobody can write it from the browser
-- (plan and earnings change only inside the functions below).
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = auth.uid());

-- products: public catalogue; owners can add and delete their own listings.
create policy "products_select_all" on public.products
  for select to anon, authenticated using (true);
create policy "products_insert_own" on public.products
  for insert to authenticated with check (owner_id = auth.uid());
create policy "products_delete_own" on public.products
  for delete to authenticated using (owner_id = auth.uid());

-- bookings: you can read your own; creating/changing them happens only in the functions below.
create policy "bookings_select_own" on public.bookings
  for select to authenticated using (user_id = auth.uid());

-- reviews: public to read; written only by submit_review().
create policy "reviews_select_all" on public.reviews
  for select to anon, authenticated using (true);

-- waitlist / contacts: anyone can submit; nobody can read them from the browser
-- (you read them in the Streamlit admin page, which uses the service-role key).
create policy "waitlist_insert_any" on public.waitlist
  for insert to anon, authenticated with check (true);
create policy "contacts_insert_any" on public.contacts
  for insert to anon, authenticated with check (true);

-- Belt and braces: remove table privileges the browser should never have.
revoke insert, update, delete, truncate on public.profiles from anon, authenticated;
revoke insert, update, delete, truncate on public.bookings from anon, authenticated;
revoke insert, update, delete, truncate on public.reviews  from anon, authenticated;
revoke update, truncate                  on public.products from anon, authenticated;
revoke insert, update, delete, truncate on public.products from anon;
revoke select, update, delete, truncate on public.waitlist from anon, authenticated;
revoke select, update, delete, truncate on public.contacts from anon, authenticated;
revoke all on public.profiles from anon;
revoke all on public.bookings from anon;

-- -----------------------------------------------------------------------------
-- Server-side actions (the only way to change bookings, earnings, ratings, plan...)
-- -----------------------------------------------------------------------------

-- Book a rental or buy a resale item. Price is computed HERE, not trusted from the browser.
create or replace function public.create_booking(
  p_product_id text,
  p_type       text,
  p_duration   integer default 1,
  p_protection boolean default false
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  p         public.products%rowtype;
  v_dur     integer;
  v_base    integer;
  v_prot    integer;
  v_comm    integer;
  v_owner   integer;
  v_deposit integer;
  v_row     public.bookings;
begin
  if v_uid is null then raise exception 'Please log in first.'; end if;
  if p_type not in ('rent','resale') then raise exception 'Invalid booking type.'; end if;

  select * into p from public.products where id = p_product_id;
  if not found then raise exception 'This listing no longer exists.'; end if;
  if p.owner_id = v_uid then raise exception 'You cannot book your own listing.'; end if;
  if p_type = 'rent'   and p.mode = 'resale' then raise exception 'This item is not available for rent.'; end if;
  if p_type = 'resale' and (p.mode = 'rent' or p.resale_price <= 0) then raise exception 'This item is not for sale.'; end if;

  if p_type = 'rent' then
    v_dur := coalesce(p_duration, 1);
    if v_dur < 1 or v_dur > 14 then raise exception 'Rental duration must be between 1 and 14.'; end if;
    v_base    := p.rent_price * v_dur;
    v_deposit := p.deposit;
  else
    v_dur     := 1;
    v_base    := p.resale_price;
    v_deposit := 0;
  end if;

  v_prot  := case when coalesce(p_protection, false) then round(v_base * 0.05)::integer else 0 end;
  v_comm  := round(v_base * 0.10)::integer;
  v_owner := v_base - v_comm;

  insert into public.bookings (user_id, product_id, product_name, type, duration, unit, total_paid, deposit, status)
  values (v_uid, p.id, p.name, p_type, v_dur, p.rent_unit, v_base + v_prot + v_deposit, v_deposit,
          case when p_type = 'rent' then 'Active Rental' else 'Purchased' end)
  returning * into v_row;

  if p.owner_id is not null then
    update public.profiles set earnings = earnings + v_owner where id = p.owner_id;
  end if;
  if p_type = 'rent' then
    update public.products set rentals_count = rentals_count + 1 where id = p.id;
  end if;

  return v_row;
end;
$$;

create or replace function public.return_booking(p_booking_id text)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.bookings;
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  update public.bookings
     set status = 'Returned'
   where id = p_booking_id and user_id = auth.uid() and status = 'Active Rental'
  returning * into v_row;
  if not found then raise exception 'This booking cannot be returned.'; end if;
  return v_row;
end;
$$;

create or replace function public.submit_review(p_booking_id text, p_rating integer, p_text text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid  uuid := auth.uid();
  b      public.bookings%rowtype;
  v_name text;
  v_text text := trim(coalesce(p_text, ''));
begin
  if v_uid is null then raise exception 'Please log in first.'; end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then raise exception 'Rating must be 1 to 5.'; end if;
  if char_length(v_text) < 1 or char_length(v_text) > 1000 then raise exception 'Review must be 1 to 1000 characters.'; end if;

  select * into b from public.bookings where id = p_booking_id and user_id = v_uid;
  if not found then raise exception 'Booking not found.'; end if;
  if b.reviewed then raise exception 'You already reviewed this booking.'; end if;
  if b.product_id is null then raise exception 'This listing was removed.'; end if;

  select name into v_name from public.profiles where id = v_uid;

  insert into public.reviews (product_id, user_id, user_name, rating, text)
  values (b.product_id, v_uid, v_name, p_rating, v_text);

  update public.products
     set rating = round(((rating * reviews_count) + p_rating)::numeric / (reviews_count + 1), 1),
         reviews_count = reviews_count + 1
   where id = b.product_id;

  update public.bookings set reviewed = true where id = b.id;
end;
$$;

-- NOTE: payments are simulated in this version (as in the original site). These three
-- functions currently grant the upgrade for free. Before a real launch, call them only
-- from a payment webhook (Razorpay/Stripe) running with the service-role key, and
-- revoke execute from "authenticated".
create or replace function public.upgrade_plan()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  update public.profiles set plan = 'Premium Seller' where id = auth.uid();
  update public.products set featured = true where owner_id = auth.uid();
end;
$$;

create or replace function public.boost_product(p_product_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  update public.products set featured = true where id = p_product_id and owner_id = auth.uid();
  if not found then raise exception 'You can only boost your own listings.'; end if;
end;
$$;

create or replace function public.verify_product(p_product_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  update public.products set verified = true where id = p_product_id and owner_id = auth.uid();
  if not found then raise exception 'You can only verify your own listings.'; end if;
end;
$$;

-- Public counter for the waitlist modal (the table itself is not readable).
create or replace function public.waitlist_count()
returns integer
language sql
security definer
set search_path = public
as $$
  select count(*)::integer from public.waitlist;
$$;

-- Who may call what
revoke execute on function public.create_booking(text, text, integer, boolean) from public, anon;
revoke execute on function public.return_booking(text)                         from public, anon;
revoke execute on function public.submit_review(text, integer, text)           from public, anon;
revoke execute on function public.upgrade_plan()                               from public, anon;
revoke execute on function public.boost_product(text)                          from public, anon;
revoke execute on function public.verify_product(text)                         from public, anon;
grant  execute on function public.create_booking(text, text, integer, boolean) to authenticated;
grant  execute on function public.return_booking(text)                         to authenticated;
grant  execute on function public.submit_review(text, integer, text)           to authenticated;
grant  execute on function public.upgrade_plan()                               to authenticated;
grant  execute on function public.boost_product(text)                          to authenticated;
grant  execute on function public.verify_product(text)                         to authenticated;
grant  execute on function public.waitlist_count()                             to anon, authenticated;
