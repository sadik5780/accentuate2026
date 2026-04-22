-- =====================================================================
-- ACCENTUATE — Premium Private Dining
-- Supabase Postgres schema
-- =====================================================================
-- Run this entire file in the Supabase SQL editor (or psql) once.
-- It is idempotent: safe to re-run.
--
-- Conventions:
--   * All ids are uuid (gen_random_uuid()).
--   * Money is stored in INTEGER paise (Razorpay native unit) to avoid
--     floating-point errors. price_per_person = ₹2500  →  250000 paise.
--   * created_at / updated_at on every table; updated_at auto-touched.
--   * RLS is enabled on every table. Public-read tables expose only
--     active rows; mutations are admin-only via the `is_admin()` helper.
-- =====================================================================

create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 1. ADMIN USERS
-- Mirrors auth.users. A row here = an admin. Non-admin auth users
-- (future: customers) simply have no row.
-- ---------------------------------------------------------------------
create table if not exists public.admin_users (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        citext not null unique,
  full_name    text,
  role         text not null default 'admin' check (role in ('admin','superadmin')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where id = auth.uid());
$$;

drop trigger if exists trg_admin_users_touch on public.admin_users;
create trigger trg_admin_users_touch
  before update on public.admin_users
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 2. MENUS
-- Curated tasting menus the chef offers. Booking selects exactly one.
-- ---------------------------------------------------------------------
create table if not exists public.menus (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  slug              text not null unique,
  description       text,
  price_per_person  integer not null check (price_per_person > 0), -- paise
  course_count      integer check (course_count > 0),
  cover_image_url   text,
  is_active         boolean not null default true,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists idx_menus_active on public.menus(is_active, sort_order);

drop trigger if exists trg_menus_touch on public.menus;
create trigger trg_menus_touch
  before update on public.menus
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 3. AVAILABILITY
-- One row per (date, slot). Admin defines max_seats; booked_seats is
-- maintained by the booking flow inside a transaction.
-- A date can be "blocked" by setting is_blocked=true OR max_seats=0.
-- ---------------------------------------------------------------------
create table if not exists public.availability (
  id            uuid primary key default gen_random_uuid(),
  date          date not null,
  slot          text not null,                               -- e.g. '19:00', '20:30'
  max_seats     integer not null default 0 check (max_seats >= 0),
  booked_seats  integer not null default 0 check (booked_seats >= 0),
  is_blocked    boolean not null default false,
  note          text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (date, slot),
  check (booked_seats <= max_seats)
);

create index if not exists idx_availability_date on public.availability(date);

drop trigger if exists trg_availability_touch on public.availability;
create trigger trg_availability_touch
  before update on public.availability
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 4. BOOKINGS
-- Created in `pending` state when Razorpay order is created, flipped to
-- `confirmed` only after server-side signature verification succeeds.
-- ---------------------------------------------------------------------
do $$ begin
  create type public.payment_status as enum ('pending','paid','failed','refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.booking_status as enum ('pending','confirmed','cancelled','completed');
exception when duplicate_object then null; end $$;

create table if not exists public.bookings (
  id                  uuid primary key default gen_random_uuid(),
  reference_code      text not null unique default ('ACC-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))),

  -- customer (no auth required to book)
  customer_name       text not null,
  customer_email      citext not null,
  customer_phone      text not null,

  -- reservation
  date                date not null,
  slot                text not null,
  guests_count        integer not null check (guests_count between 1 and 50),
  guest_names         jsonb not null default '[]'::jsonb,    -- ["Asha","Rohit",...]

  menu_id             uuid not null references public.menus(id) on delete restrict,

  -- money (paise)
  price_per_person    integer not null check (price_per_person > 0),
  total_amount        integer not null check (total_amount > 0),

  -- payment
  razorpay_order_id    text,
  razorpay_payment_id  text,
  razorpay_signature   text,
  payment_status       public.payment_status not null default 'pending',

  status               public.booking_status not null default 'pending',
  special_requests     text,

  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),

  -- guest_names array length must equal guests_count
  constraint guest_names_count_matches
    check (jsonb_typeof(guest_names) = 'array' and jsonb_array_length(guest_names) = guests_count)
);

create index if not exists idx_bookings_date_slot on public.bookings(date, slot);
create index if not exists idx_bookings_status    on public.bookings(status);
create index if not exists idx_bookings_email     on public.bookings(customer_email);

drop trigger if exists trg_bookings_touch on public.bookings;
create trigger trg_bookings_touch
  before update on public.bookings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 5. PAGES (CMS)
-- ---------------------------------------------------------------------
create table if not exists public.pages (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  title         text not null,
  content       jsonb not null default '{}'::jsonb,    -- structured blocks
  hero_image_url text,
  meta_title    text,
  meta_description text,
  is_published  boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

drop trigger if exists trg_pages_touch on public.pages;
create trigger trg_pages_touch
  before update on public.pages
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 6. RETAIL PRODUCTS  (pickup only, per-user purchase cap)
-- ---------------------------------------------------------------------
create table if not exists public.retail_products (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  slug           text not null unique,
  description    text,
  price          integer not null check (price > 0),       -- paise
  image_url      text,
  stock          integer not null default 0 check (stock >= 0),
  max_per_user   integer not null default 1 check (max_per_user > 0),
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

drop trigger if exists trg_retail_products_touch on public.retail_products;
create trigger trg_retail_products_touch
  before update on public.retail_products
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 6a. RETAIL ORDERS (pickup) — needed to enforce max_per_user
-- ---------------------------------------------------------------------
create table if not exists public.retail_orders (
  id                   uuid primary key default gen_random_uuid(),
  customer_email       citext not null,
  customer_name        text not null,
  customer_phone       text not null,
  product_id           uuid not null references public.retail_products(id) on delete restrict,
  quantity             integer not null check (quantity > 0),
  unit_price           integer not null check (unit_price > 0),
  total_amount         integer not null check (total_amount > 0),
  pickup_date          date,
  razorpay_order_id    text,
  razorpay_payment_id  text,
  payment_status       public.payment_status not null default 'pending',
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists idx_retail_orders_email_product
  on public.retail_orders(customer_email, product_id);

drop trigger if exists trg_retail_orders_touch on public.retail_orders;
create trigger trg_retail_orders_touch
  before update on public.retail_orders
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 7. SUPPORTING CONTENT TABLES (Academy / Outdoor / Recipe / Careers / Vouchers)
-- ---------------------------------------------------------------------
create table if not exists public.academy_courses (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  slug          text not null unique,
  description   text,
  duration      text,
  price         integer check (price > 0),
  image_url     text,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.outdoor_event_requests (
  id              uuid primary key default gen_random_uuid(),
  full_name       text not null,
  email           citext not null,
  phone           text not null,
  event_date      date,
  guests_count    integer check (guests_count > 0),
  location        text,
  message         text,
  status          text not null default 'new' check (status in ('new','contacted','closed')),
  created_at      timestamptz not null default now()
);

create table if not exists public.recipe_of_month (
  id            uuid primary key default gen_random_uuid(),
  month         date not null unique,                  -- first day of month
  title         text not null,
  ingredients   jsonb not null default '[]'::jsonb,
  steps         jsonb not null default '[]'::jsonb,
  image_url     text,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.career_openings (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  location      text,
  employment_type text,
  description   text,
  is_open       boolean not null default true,
  created_at    timestamptz not null default now()
);

create table if not exists public.career_applications (
  id            uuid primary key default gen_random_uuid(),
  opening_id    uuid references public.career_openings(id) on delete set null,
  full_name     text not null,
  email         citext not null,
  phone         text not null,
  resume_url    text,
  cover_letter  text,
  created_at    timestamptz not null default now()
);

create table if not exists public.gift_vouchers (
  id              uuid primary key default gen_random_uuid(),
  code            text not null unique
                    default ('GV-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  amount          integer not null check (amount > 0),    -- paise
  purchaser_name  text not null,
  purchaser_email citext not null,
  recipient_name  text,
  recipient_email citext,
  message         text,
  razorpay_order_id   text,
  razorpay_payment_id text,
  payment_status  public.payment_status not null default 'pending',
  redeemed_at     timestamptz,
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 8. ATOMIC BOOKING HELPERS
-- Reserve seats up-front (when creating Razorpay order), release on
-- failure, finalize on payment success. All under a row lock so two
-- concurrent bookings cannot oversell.
-- ---------------------------------------------------------------------

create or replace function public.reserve_seats(p_date date, p_slot text, p_seats int)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_row public.availability%rowtype;
begin
  select * into v_row
    from public.availability
    where date = p_date and slot = p_slot
    for update;

  if not found then
    raise exception 'SLOT_NOT_AVAILABLE';
  end if;

  if v_row.is_blocked then
    raise exception 'SLOT_BLOCKED';
  end if;

  if v_row.booked_seats + p_seats > v_row.max_seats then
    raise exception 'NOT_ENOUGH_SEATS';
  end if;

  update public.availability
     set booked_seats = booked_seats + p_seats
   where id = v_row.id;
end $$;

create or replace function public.release_seats(p_date date, p_slot text, p_seats int)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.availability
     set booked_seats = greatest(0, booked_seats - p_seats)
   where date = p_date and slot = p_slot;
end $$;

-- ---------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.admin_users           enable row level security;
alter table public.menus                 enable row level security;
alter table public.availability          enable row level security;
alter table public.bookings              enable row level security;
alter table public.pages                 enable row level security;
alter table public.retail_products       enable row level security;
alter table public.retail_orders         enable row level security;
alter table public.academy_courses       enable row level security;
alter table public.outdoor_event_requests enable row level security;
alter table public.recipe_of_month       enable row level security;
alter table public.career_openings       enable row level security;
alter table public.career_applications   enable row level security;
alter table public.gift_vouchers         enable row level security;

-- Public READ policies (active/published rows only)
drop policy if exists p_menus_read           on public.menus;
create policy p_menus_read on public.menus
  for select using (is_active = true);

drop policy if exists p_availability_read    on public.availability;
create policy p_availability_read on public.availability
  for select using (true);

drop policy if exists p_pages_read           on public.pages;
create policy p_pages_read on public.pages
  for select using (is_published = true);

drop policy if exists p_retail_products_read on public.retail_products;
create policy p_retail_products_read on public.retail_products
  for select using (is_active = true);

drop policy if exists p_academy_read         on public.academy_courses;
create policy p_academy_read on public.academy_courses
  for select using (is_active = true);

drop policy if exists p_recipe_read          on public.recipe_of_month;
create policy p_recipe_read on public.recipe_of_month
  for select using (true);

drop policy if exists p_careers_read         on public.career_openings;
create policy p_careers_read on public.career_openings
  for select using (is_open = true);

-- Admin full access on every table
do $$
declare t text;
begin
  foreach t in array array[
    'admin_users','menus','availability','bookings','pages',
    'retail_products','retail_orders','academy_courses',
    'outdoor_event_requests','recipe_of_month','career_openings',
    'career_applications','gift_vouchers'
  ]
  loop
    execute format('drop policy if exists p_%1$s_admin_all on public.%1$s', t);
    execute format(
      'create policy p_%1$s_admin_all on public.%1$s
         for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Anonymous form submissions (booking, voucher, event req, application)
-- The Next.js server uses the Supabase service-role key, which bypasses
-- RLS, so no public INSERT policies are required. If you ever want
-- direct-from-browser inserts, add scoped INSERT policies here.

-- ---------------------------------------------------------------------
-- 10. SEED — minimal starter content (safe to keep / delete)
-- ---------------------------------------------------------------------
insert into public.pages (slug, title, content) values
  ('home',         'Home',                    '{"hero":{"heading":"An intimate table.","sub":"By invitation. By design."}}'),
  ('philosophy',   'Philosophy',              '{}'),
  ('academy',      'Academy',                 '{}'),
  ('terms',        'Terms & Conditions',      '{}'),
  ('refund',       'Refund & Cancellation',   '{}'),
  ('adhd-creamery','ADHD Creamery',           '{}')
on conflict (slug) do nothing;

insert into public.menus (name, slug, description, price_per_person, course_count, sort_order)
values
  ('The Signature Tasting', 'signature-tasting', 'Seven courses, chef''s seasonal narrative.', 750000, 7, 1),
  ('The Coastal Journey',   'coastal-journey',   'Five courses inspired by the Konkan coast.', 500000, 5, 2)
on conflict (slug) do nothing;
