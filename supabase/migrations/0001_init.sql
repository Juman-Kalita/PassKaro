-- =====================================================================
-- PassKaro — initial schema
-- Run this in the Supabase SQL editor or via `supabase db push`.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- enums ----------
do $$ begin
  create type app_role as enum ('owner', 'renter', 'commuter', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type kyc_status as enum ('not_submitted', 'pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type account_status as enum ('active', 'restricted', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type commuter_tier as enum ('tier1', 'tier2', 'tier3');
exception when duplicate_object then null; end $$;

do $$ begin
  create type item_status as enum ('available', 'booked', 'in_transit', 'rented', 'returning', 'unavailable', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type item_condition as enum ('new', 'like_new', 'good', 'fair');
exception when duplicate_object then null; end $$;

do $$ begin
  create type booking_status as enum (
    'pending_owner_approval','owner_accepted','searching_commuter','commuter_assigned',
    'pickup_pending','picked_up','delivery_pending','delivered','rental_active',
    'return_requested','return_pickup_pending','returning','returned','completed',
    'cancelled','disputed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('pending','paid','refunded','failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_type as enum ('rent','deposit','platform_fee','service_fee','delivery_fee','damage_waiver','refund','commuter_payout','owner_payout');
exception when duplicate_object then null; end $$;

do $$ begin
  create type wallet_txn_type as enum ('credit','debit','hold','release','payout');
exception when duplicate_object then null; end $$;

do $$ begin
  create type otp_type as enum ('pickup','delivery','return_pickup','return_delivery');
exception when duplicate_object then null; end $$;

do $$ begin
  create type otp_status as enum ('issued','verified','expired','failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type dispute_status as enum ('open','investigating','resolved','rejected');
exception when duplicate_object then null; end $$;

-- ---------- helper: updated_at trigger ----------
create or replace function public.tg_set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- categories ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon text,
  description text,
  created_at timestamptz not null default now()
);

-- ---------- users (extends auth.users) ----------
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  profile_image text,
  primary_role app_role default 'renter',
  is_admin boolean not null default false,
  kyc_status kyc_status not null default 'not_submitted',
  trust_score numeric(4,2) not null default 5.00,
  commuter_tier commuter_tier not null default 'tier1',
  account_status account_status not null default 'active',
  total_rentals int not null default 0,
  total_listings int not null default 0,
  total_deliveries int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger users_updated_at before update on public.users
  for each row execute function public.tg_set_updated_at();

-- one user can hold multiple roles
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  role app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

-- ---------- items ----------
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  images text[] not null default '{}',
  hourly_price numeric(10,2) not null default 0,
  daily_price numeric(10,2) not null default 0,
  deposit_amount numeric(10,2) not null default 0,
  item_value numeric(10,2) not null default 0,
  condition item_condition not null default 'good',
  availability_from timestamptz,
  availability_to timestamptz,
  location_lat double precision,
  location_lng double precision,
  address text,
  status item_status not null default 'available',
  rating numeric(3,2) not null default 0,
  total_bookings int not null default 0,
  is_paused boolean not null default false,
  high_value boolean generated always as (item_value >= 10000) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists items_owner_idx on public.items(owner_id);
create index if not exists items_status_idx on public.items(status);
create index if not exists items_category_idx on public.items(category_id);
create trigger items_updated_at before update on public.items
  for each row execute function public.tg_set_updated_at();

-- ---------- bookings ----------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete restrict,
  owner_id uuid not null references public.users(id) on delete restrict,
  renter_id uuid not null references public.users(id) on delete restrict,
  commuter_id uuid references public.users(id) on delete set null,

  start_time timestamptz not null,
  end_time timestamptz not null,

  rental_price numeric(10,2) not null default 0,
  platform_fee numeric(10,2) not null default 0,       -- 15% from owner
  service_fee numeric(10,2) not null default 0,        -- 7% from renter
  delivery_fee numeric(10,2) not null default 0,
  commuter_fee numeric(10,2) not null default 0,
  logistics_margin numeric(10,2) not null default 0,
  deposit_amount numeric(10,2) not null default 0,
  damage_waiver_fee numeric(10,2) not null default 0,
  total_amount numeric(10,2) not null default 0,

  status booking_status not null default 'pending_owner_approval',
  payment_status payment_status not null default 'pending',

  pickup_otp text,
  delivery_otp text,
  return_pickup_otp text,
  return_delivery_otp text,

  pickup_otp_expires_at timestamptz,
  delivery_otp_expires_at timestamptz,
  return_pickup_otp_expires_at timestamptz,
  return_delivery_otp_expires_at timestamptz,

  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bookings_renter_idx on public.bookings(renter_id);
create index if not exists bookings_owner_idx on public.bookings(owner_id);
create index if not exists bookings_commuter_idx on public.bookings(commuter_id);
create index if not exists bookings_status_idx on public.bookings(status);
create trigger bookings_updated_at before update on public.bookings
  for each row execute function public.tg_set_updated_at();

-- ---------- deliveries ----------
create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  commuter_id uuid references public.users(id) on delete set null,
  pickup_address text,
  delivery_address text,
  pickup_lat double precision,
  pickup_lng double precision,
  delivery_lat double precision,
  delivery_lng double precision,
  pickup_time timestamptz,
  delivery_time timestamptz,
  status text not null default 'pending',
  fee numeric(10,2) not null default 0,
  route_match_score numeric(5,2),
  is_return boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists deliveries_booking_idx on public.deliveries(booking_id);

-- ---------- commuter routes ----------
create table if not exists public.commuter_routes (
  id uuid primary key default gen_random_uuid(),
  commuter_id uuid not null references public.users(id) on delete cascade,
  start_lat double precision,
  start_lng double precision,
  end_lat double precision,
  end_lng double precision,
  start_address text,
  end_address text,
  usual_start_time time,
  usual_end_time time,
  available_days text[] not null default '{}',  -- ['mon','tue',...]
  max_detour_km numeric(5,2) not null default 2,
  transport_type text not null default 'walking',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists commuter_routes_commuter_idx on public.commuter_routes(commuter_id);

-- ---------- payments ----------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
  user_id uuid not null references public.users(id) on delete cascade,
  amount numeric(10,2) not null,
  payment_type payment_type not null,
  status payment_status not null default 'pending',
  provider text default 'simulated',  -- razorpay | cashfree later
  transaction_id text,
  created_at timestamptz not null default now()
);
create index if not exists payments_booking_idx on public.payments(booking_id);
create index if not exists payments_user_idx on public.payments(user_id);

-- ---------- wallet transactions ----------
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  type wallet_txn_type not null,
  amount numeric(10,2) not null,
  status text not null default 'completed',
  description text,
  created_at timestamptz not null default now()
);
create index if not exists wallet_txn_user_idx on public.wallet_transactions(user_id);

-- ---------- reviews ----------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
  reviewer_id uuid not null references public.users(id) on delete cascade,
  reviewed_user_id uuid references public.users(id) on delete cascade,
  reviewed_item_id uuid references public.items(id) on delete cascade,
  rating numeric(2,1) not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

-- ---------- KYC ----------
create table if not exists public.kyc (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  document_type text not null,
  document_number text,
  document_image text,
  bank_or_upi text,
  status kyc_status not null default 'pending',
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists kyc_user_idx on public.kyc(user_id);
create trigger kyc_updated_at before update on public.kyc
  for each row execute function public.tg_set_updated_at();

-- ---------- disputes ----------
create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
  raised_by uuid not null references public.users(id) on delete cascade,
  against_user_id uuid references public.users(id) on delete set null,
  reason text not null,
  description text,
  images text[] not null default '{}',
  status dispute_status not null default 'open',
  admin_notes text,
  resolution text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists disputes_booking_idx on public.disputes(booking_id);
create trigger disputes_updated_at before update on public.disputes
  for each row execute function public.tg_set_updated_at();

-- ---------- otp logs ----------
create table if not exists public.otp_logs (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  otp_type otp_type not null,
  entered_by uuid references public.users(id) on delete set null,
  entered_value text,
  status otp_status not null,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists otp_logs_booking_idx on public.otp_logs(booking_id);

-- ---------- notifications ----------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  message text,
  type text,
  data jsonb,
  read_status boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notif_user_idx on public.notifications(user_id, read_status);

-- ---------- admin logs ----------
create table if not exists public.admin_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.users(id) on delete cascade,
  action text not null,
  target_type text,
  target_id uuid,
  notes text,
  created_at timestamptz not null default now()
);

-- ---------- platform settings (single-row config) ----------
create table if not exists public.platform_settings (
  id int primary key default 1,
  owner_commission_pct numeric(5,2) not null default 15,
  renter_service_pct numeric(5,2) not null default 7,
  delivery_base_fee numeric(10,2) not null default 30,
  delivery_per_km numeric(10,2) not null default 8,
  logistics_margin_pct numeric(5,2) not null default 20,
  damage_waiver_pct numeric(5,2) not null default 3,
  high_value_threshold numeric(10,2) not null default 10000,
  constraint single_row check (id = 1)
);
insert into public.platform_settings (id) values (1) on conflict do nothing;

-- =====================================================================
-- Row level security
-- =====================================================================
alter table public.users enable row level security;
alter table public.user_roles enable row level security;
alter table public.items enable row level security;
alter table public.bookings enable row level security;
alter table public.deliveries enable row level security;
alter table public.commuter_routes enable row level security;
alter table public.payments enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.reviews enable row level security;
alter table public.kyc enable row level security;
alter table public.disputes enable row level security;
alter table public.otp_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.admin_logs enable row level security;
alter table public.categories enable row level security;
alter table public.platform_settings enable row level security;

-- admin check helper
create or replace function public.is_admin()
returns boolean language sql stable security definer as $$
  select coalesce((select is_admin from public.users where id = auth.uid()), false);
$$;

-- categories: world-readable, admin-write
drop policy if exists "categories read" on public.categories;
create policy "categories read" on public.categories for select using (true);
drop policy if exists "categories admin write" on public.categories;
create policy "categories admin write" on public.categories for all using (public.is_admin()) with check (public.is_admin());

-- platform_settings: world-readable, admin-write
drop policy if exists "settings read" on public.platform_settings;
create policy "settings read" on public.platform_settings for select using (true);
drop policy if exists "settings admin write" on public.platform_settings;
create policy "settings admin write" on public.platform_settings for all using (public.is_admin()) with check (public.is_admin());

-- users: anyone authenticated can read public profile; user can update own row; admin all
drop policy if exists "users self read" on public.users;
create policy "users self read" on public.users for select using (true);
drop policy if exists "users self update" on public.users;
create policy "users self update" on public.users for update using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "users self insert" on public.users;
create policy "users self insert" on public.users for insert with check (auth.uid() = id);
drop policy if exists "users admin all" on public.users;
create policy "users admin all" on public.users for all using (public.is_admin()) with check (public.is_admin());

-- user_roles
drop policy if exists "user_roles self" on public.user_roles;
create policy "user_roles self" on public.user_roles for all using (auth.uid() = user_id or public.is_admin()) with check (auth.uid() = user_id or public.is_admin());

-- items: public read; owner-write; admin all
drop policy if exists "items public read" on public.items;
create policy "items public read" on public.items for select using (true);
drop policy if exists "items owner write" on public.items;
create policy "items owner write" on public.items for all using (auth.uid() = owner_id or public.is_admin()) with check (auth.uid() = owner_id or public.is_admin());

-- bookings: visible to involved parties + admin
drop policy if exists "bookings parties read" on public.bookings;
create policy "bookings parties read" on public.bookings for select using (
  auth.uid() in (renter_id, owner_id, commuter_id) or public.is_admin()
);
drop policy if exists "bookings renter create" on public.bookings;
create policy "bookings renter create" on public.bookings for insert with check (auth.uid() = renter_id);
drop policy if exists "bookings parties update" on public.bookings;
create policy "bookings parties update" on public.bookings for update using (
  auth.uid() in (renter_id, owner_id, commuter_id) or public.is_admin()
) with check (
  auth.uid() in (renter_id, owner_id, commuter_id) or public.is_admin()
);
drop policy if exists "bookings admin delete" on public.bookings;
create policy "bookings admin delete" on public.bookings for delete using (public.is_admin());

-- deliveries
drop policy if exists "deliveries parties" on public.deliveries;
create policy "deliveries parties" on public.deliveries for all using (
  public.is_admin() or commuter_id = auth.uid() or exists (
    select 1 from public.bookings b where b.id = booking_id and auth.uid() in (b.renter_id, b.owner_id, b.commuter_id)
  )
) with check (
  public.is_admin() or commuter_id = auth.uid() or exists (
    select 1 from public.bookings b where b.id = booking_id and auth.uid() in (b.renter_id, b.owner_id, b.commuter_id)
  )
);

-- commuter_routes
drop policy if exists "routes self" on public.commuter_routes;
create policy "routes self" on public.commuter_routes for all using (commuter_id = auth.uid() or public.is_admin()) with check (commuter_id = auth.uid() or public.is_admin());
drop policy if exists "routes public read" on public.commuter_routes;
create policy "routes public read" on public.commuter_routes for select using (true);

-- payments, wallet_transactions: owner of row + admin
drop policy if exists "payments self" on public.payments;
create policy "payments self" on public.payments for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
drop policy if exists "wallet self" on public.wallet_transactions;
create policy "wallet self" on public.wallet_transactions for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

-- reviews: public read, reviewer write
drop policy if exists "reviews read" on public.reviews;
create policy "reviews read" on public.reviews for select using (true);
drop policy if exists "reviews write" on public.reviews;
create policy "reviews write" on public.reviews for insert with check (reviewer_id = auth.uid());

-- kyc: self + admin
drop policy if exists "kyc self" on public.kyc;
create policy "kyc self" on public.kyc for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

-- disputes: involved + admin
drop policy if exists "disputes parties" on public.disputes;
create policy "disputes parties" on public.disputes for all using (
  raised_by = auth.uid() or against_user_id = auth.uid() or public.is_admin()
) with check (
  raised_by = auth.uid() or public.is_admin()
);

-- otp_logs: parties of booking + admin
drop policy if exists "otp parties" on public.otp_logs;
create policy "otp parties" on public.otp_logs for all using (
  public.is_admin() or exists (
    select 1 from public.bookings b where b.id = booking_id and auth.uid() in (b.renter_id, b.owner_id, b.commuter_id)
  )
) with check (
  public.is_admin() or exists (
    select 1 from public.bookings b where b.id = booking_id and auth.uid() in (b.renter_id, b.owner_id, b.commuter_id)
  )
);

-- notifications: self + admin
drop policy if exists "notif self" on public.notifications;
create policy "notif self" on public.notifications for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

-- admin_logs: admin only
drop policy if exists "admin_logs admin" on public.admin_logs;
create policy "admin_logs admin" on public.admin_logs for all using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
-- Auth trigger: auto-create public.users row on signup
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', '')
  )
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'renter') on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- =====================================================================
-- Notification helper
-- =====================================================================
create or replace function public.notify_user(
  p_user_id uuid, p_title text, p_message text, p_type text default 'info', p_data jsonb default '{}'::jsonb
) returns void language sql security definer as $$
  insert into public.notifications (user_id, title, message, type, data)
  values (p_user_id, p_title, p_message, p_type, p_data);
$$;

-- =====================================================================
-- OTP helpers
-- =====================================================================
create or replace function public.gen_otp() returns text language sql as $$
  select lpad((floor(random()*900000)+100000)::int::text, 6, '0');
$$;

create or replace function public.issue_booking_otps(p_booking_id uuid)
returns void language plpgsql security definer as $$
declare
  v_pickup text := public.gen_otp();
  v_delivery text := public.gen_otp();
begin
  update public.bookings
     set pickup_otp = v_pickup,
         pickup_otp_expires_at = now() + interval '24 hours',
         delivery_otp = v_delivery,
         delivery_otp_expires_at = now() + interval '24 hours'
   where id = p_booking_id;
end $$;

create or replace function public.issue_return_otps(p_booking_id uuid)
returns void language plpgsql security definer as $$
declare
  v_rp text := public.gen_otp();
  v_rd text := public.gen_otp();
begin
  update public.bookings
     set return_pickup_otp = v_rp,
         return_pickup_otp_expires_at = now() + interval '24 hours',
         return_delivery_otp = v_rd,
         return_delivery_otp_expires_at = now() + interval '24 hours'
   where id = p_booking_id;
end $$;

-- =====================================================================
-- Booking → notifications & status side-effects
-- =====================================================================
create or replace function public.tg_booking_after_change()
returns trigger language plpgsql security definer as $$
begin
  if (tg_op = 'INSERT') then
    perform public.notify_user(new.owner_id, 'New booking request',
      'You have a new booking request — please review.', 'booking', jsonb_build_object('booking_id', new.id));
  elsif (tg_op = 'UPDATE' and old.status is distinct from new.status) then
    if new.status = 'owner_accepted' then
      perform public.notify_user(new.renter_id, 'Booking accepted',
        'Your booking was accepted. We are now finding a commuter.', 'booking', jsonb_build_object('booking_id', new.id));
    elsif new.status = 'commuter_assigned' then
      perform public.issue_booking_otps(new.id);
      perform public.notify_user(new.owner_id, 'Commuter assigned',
        'A commuter has been assigned. Share the pickup OTP at handover.', 'booking', jsonb_build_object('booking_id', new.id));
      perform public.notify_user(new.renter_id, 'Commuter on the way',
        'A commuter has accepted your delivery.', 'booking', jsonb_build_object('booking_id', new.id));
    elsif new.status = 'rental_active' then
      perform public.notify_user(new.renter_id, 'Rental active',
        'Your rental is now active. Enjoy!', 'booking', jsonb_build_object('booking_id', new.id));
    elsif new.status = 'return_requested' then
      perform public.issue_return_otps(new.id);
      perform public.notify_user(new.owner_id, 'Return requested',
        'The renter has requested a return pickup.', 'booking', jsonb_build_object('booking_id', new.id));
    elsif new.status = 'completed' then
      perform public.notify_user(new.owner_id, 'Booking completed',
        'Earnings have been credited to your wallet.', 'payment', jsonb_build_object('booking_id', new.id));
      perform public.notify_user(new.renter_id, 'Booking completed',
        'Your deposit has been released.', 'payment', jsonb_build_object('booking_id', new.id));
    end if;
  end if;
  return new;
end $$;

drop trigger if exists bookings_after_change on public.bookings;
create trigger bookings_after_change
after insert or update on public.bookings
for each row execute function public.tg_booking_after_change();

-- =====================================================================
-- Auto commuter tier upgrade on completed delivery count
-- =====================================================================
create or replace function public.tg_check_commuter_tier()
returns trigger language plpgsql security definer as $$
begin
  if new.status = 'completed' and old.status is distinct from 'completed' and new.commuter_id is not null then
    update public.users
       set total_deliveries = total_deliveries + 1,
           commuter_tier = case
             when total_deliveries + 1 >= 25 and kyc_status = 'approved' then 'tier3'::commuter_tier
             when total_deliveries + 1 >= 10 then 'tier2'::commuter_tier
             else commuter_tier
           end
     where id = new.commuter_id;
  end if;
  return new;
end $$;

drop trigger if exists bookings_commuter_tier on public.bookings;
create trigger bookings_commuter_tier
after update on public.bookings
for each row execute function public.tg_check_commuter_tier();
