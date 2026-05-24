-- =====================================================================
-- Real-time commuter location tracking
-- One row per commuter — always overwritten with the latest position.
-- Owners/renters subscribe to postgres_changes on this table scoped to
-- their booking's commuter_id.
-- =====================================================================

create table if not exists public.commuter_locations (
  commuter_id uuid primary key references public.users(id) on delete cascade,
  lat double precision not null,
  lng double precision not null,
  heading numeric,                              -- 0–360 if device supplies it
  speed numeric,                                -- m/s
  active_booking_id uuid references public.bookings(id) on delete set null,
  is_sharing boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists commuter_locations_booking_idx
  on public.commuter_locations(active_booking_id);

alter table public.commuter_locations enable row level security;

-- Commuter can read & upsert own row
drop policy if exists "commuter_locations self write" on public.commuter_locations;
create policy "commuter_locations self write"
  on public.commuter_locations
  for all
  using (commuter_id = auth.uid() or public.is_admin())
  with check (commuter_id = auth.uid() or public.is_admin());

-- Parties of the active booking can read the commuter's latest location
drop policy if exists "commuter_locations parties read" on public.commuter_locations;
create policy "commuter_locations parties read"
  on public.commuter_locations
  for select
  using (
    public.is_admin()
    or commuter_id = auth.uid()
    or exists (
      select 1 from public.bookings b
      where b.commuter_id = commuter_locations.commuter_id
        and auth.uid() in (b.renter_id, b.owner_id)
        and b.status in (
          'commuter_assigned','pickup_pending','picked_up',
          'delivery_pending','delivered','rental_active',
          'return_pickup_pending','returning'
        )
    )
  );

-- Make this table broadcast realtime changes
alter publication supabase_realtime add table public.commuter_locations;
