# PassKaro

> Peer-to-peer hyperlocal rental + delivery network for urban India — built with Expo, React Native, NativeWind, and Supabase.

PassKaro lets people **rent nearby idle items** (DSLRs, calculators, blazers, projectors, mechanical tools, etc.), have them **delivered by local commuters already on the same route**, and earn passively in the process. This repo is a working full-stack MVP with auth, role-based dashboards (Owner / Renter / Commuter / Admin), OTP-secured handovers, simulated payments, KYC, disputes, and a damage-waiver reserve.

---

## Stack

| Layer | Tech |
| --- | --- |
| Mobile app | Expo SDK 51, React Native, TypeScript, Expo Router |
| Styling | Tailwind via [NativeWind v4](https://www.nativewind.dev/) |
| Backend | [Supabase](https://supabase.com/) (Postgres + Auth + Storage + RLS + Triggers) |
| State | Zustand |
| Payments | Simulated — wired so [Razorpay](https://razorpay.com) / [Cashfree](https://cashfree.com) can be dropped in |
| Maps | Lat/lng fields + address; placeholder for Google Maps / Mapbox |
| Notifications | Stored in `notifications` table — email / WhatsApp / push wired via Edge Functions later |

---

## Setup

### 1. Create the Supabase project

1. Go to [supabase.com](https://supabase.com), create a new project.
2. Open the SQL editor and run `supabase/migrations/0001_init.sql` (or run it via the CLI: `supabase db push`).
3. Optionally run `supabase/seed.sql` to load default categories.
4. In **Authentication → URL Configuration**, add `passkaro://` as an additional redirect URL.
5. In **Storage**, create a public bucket called `items` (used for item photos).
6. Promote at least one user to admin: `update public.users set is_admin = true where email = 'you@example.com';`

### 2. Configure the app

Copy `.env.example` to `.env`:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR-ANON-KEY
```

### 3. Install + run

```bash
npm install
npm run start    # opens Expo dev tools
npm run android  # or ios
```

Add your own `assets/icon.png`, `assets/splash.png`, `assets/adaptive-icon.png` (referenced in `app.json`) before building a release.

---

## App structure

```
app/                       Expo Router file-based routes
├── _layout.tsx            Root stack + auth gate
├── index.tsx              Auth-aware redirect
├── (auth)/                welcome, signup, login
├── onboarding/profile.tsx Name + role multi-select
├── (tabs)/                Role-aware bottom tabs:
│   ├── index.tsx          Discover (browse, search, filters)
│   ├── rentals.tsx        Renter — bookings (active/upcoming/past)
│   ├── owner.tsx          Owner — listings, requests, earnings
│   ├── commuter.tsx       Commuter — jobs, tier, payout
│   ├── admin.tsx          Admin dashboard
│   └── profile.tsx        Profile, trust score, switch roles, sign out
├── item/[id].tsx          Item detail + booking entry
├── item/add.tsx           Owner — create listing (multi-image upload)
├── booking/new.tsx        Confirm + price breakdown
├── booking/[id].tsx       Full lifecycle — status pill, OTP share/enter, dispute
├── payment.tsx            Simulated checkout (UPI/Card/Netbanking/Wallet)
├── notifications.tsx
├── wallet.tsx
├── kyc.tsx
├── dispute/new.tsx        File a dispute
├── dispute/[id].tsx
├── commuter/routes.tsx    Set commuter routes (start/end/days/transport)
├── commuter/jobs.tsx      Job history
└── admin/                 Users / items / bookings / kyc / disputes / categories

src/
├── components/            Screen, Button, Card, Input, Badge, StatusPill,
│                          EmptyState, OTPDisplay, Header, Tile, ItemCard, Avatar
├── lib/
│   ├── supabase.ts        Configured client + session persistence
│   ├── booking.ts         Status flow + OTP verify + completion side-effects
│   ├── pricing.ts         Single source of truth for fees / payouts
│   ├── format.ts          Currency, time, distance helpers
│   └── theme.ts
├── store/auth.ts          Zustand store: session, profile, roles, active role
└── types/db.ts            Hand-rolled DB types so the client is fully typed
```

---

## Booking lifecycle (the OTP handshake)

```
pending_owner_approval
  → owner_accepted
  → searching_commuter
  → commuter_assigned           ◄── pickup OTP + delivery OTP issued by trigger
  → pickup_pending              ◄── owner shares pickup OTP to commuter
  → picked_up                   ◄── commuter enters pickup OTP
  → delivery_pending            ◄── renter shares delivery OTP to commuter
  → delivered                   ◄── commuter enters delivery OTP
  → rental_active
  → return_requested            ◄── return pickup + return delivery OTPs issued
  → return_pickup_pending       ◄── renter shares return-pickup OTP
  → returning                   ◄── owner shares return-delivery OTP
  → returned
  → completed                   ◄── earnings credited, deposit released
```

Each handover is OTP-verified server-side and logged in `otp_logs` with the entering user, the timestamp, and a verified/failed status. OTPs expire after 24 hours.

---

## Revenue model (configurable in `platform_settings`)

| Source | Default |
| --- | --- |
| Owner commission | **15%** of rental price |
| Renter service fee | **7%** of rental price |
| Delivery base | ₹30 + ₹8/km (round-trip) |
| Logistics margin | **20%** of delivery fee |
| Damage waiver fee | **3%** of rental price (non-refundable) |
| High-value threshold | ₹10,000 (KYC required above this) |

All numbers live in a single `platform_settings` row — admins can adjust them without code changes.

---

## Commuter tier ladder

| Tier | Unlock | Cap |
| --- | --- | --- |
| Tier 1 — Starter | Default after sign-up | Items ≤ ₹5,000 |
| Tier 2 — Trusted | 10 successful deliveries | Items ≤ ₹25,000 |
| Tier 3 — Pro | 25 deliveries **+ KYC approved** | Any value |

Upgrades are automatic via a Postgres trigger on `bookings` status change.

---

## Wiring real Razorpay / Cashfree

`app/payment.tsx` currently inserts a row into `payments` with `provider = 'simulated'`. To go live:

1. Replace the `onPay` body with the Razorpay/Cashfree SDK call.
2. On success, insert into `payments` with the real transaction ID + provider.
3. Move the status flips into a Supabase Edge Function so payment confirmation is verified server-side.

The DB columns (`provider`, `transaction_id`, `status`, `payment_type`) already match both providers' webhook payloads.

---

## Location & live tracking

PassKaro ships with cross-platform location features that work without any API keys:

- **Position detection** (`expo-location` on native, browser geolocation on web)
- **Distance-based filtering** on Discover — items within 2/4/10/25 km, sorted nearest first
- **"Use my current location"** on Add Item
- **Realtime commuter tracking** via Supabase Realtime — the commuter toggles "Share live location" during an active delivery, and owner/renter see their pin update on the booking page map
- **Stylized SVG map** (`src/components/MiniMap.tsx`) — pickup pin (green), drop pin (red), commuter pin (live blue dot), curved route line. Works on web + iOS + Android without any API key.

**Tables**: `commuter_locations` (one row per commuter, upserted with latest coords + realtime publication enabled). See `supabase/migrations/0002_realtime_tracking.sql` — run it after `0001_init.sql`.

### Upgrading to real Google Maps

The MiniMap renders a stylized map. To swap in real Google Maps tiles, routing, and turn-by-turn:

1. Get a Google Cloud account with billing + a Maps API key.
2. `npx expo install react-native-maps`
3. Add the key to your `.env`:
   ```
   EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=AIza...
   ```
4. In `src/components/MiniMap.tsx`, wrap the SVG render in a `Platform.OS` guard and use `<MapView>` from `react-native-maps` natively + the Google Maps JS API on web. The interface (pickup / drop / commuter) is already designed for that swap.

## What's NOT in this MVP

- Phone OTP verification (placeholder; wire Twilio/MSG91 to `auth.signInWithOtp`)
- Real Google Maps tiles & turn-by-turn routing (see "Upgrading to real Google Maps" above)
- Push notifications (`notifications` table is the queue; add Expo push tokens + Edge Function fanout)
- WhatsApp templates (DB has the messages; integrate Meta WABA when ready)
- Geo-spatial route matching (current matching is filter-based; install PostGIS for real overlap scoring)

Each of these is **scaffolded but not enabled** — see the `notes` you'll find in the relevant file.

---

## Pilot deployment guide

PassKaro is sized for a one-campus / one-society pilot. Recommended steps:

1. Seed 5–10 trusted owners with high-utility items (calculator, projector, sherwani, DSLR, drill).
2. Onboard 3–4 commuters from the same campus/route.
3. Promote one user to admin and use `/admin` to manually approve early KYCs.
4. Start with simulated payments + ₹100–₹500 rentals to validate the OTP handshake end-to-end.
5. Once the funnel is stable, flip the payment provider and turn off simulated mode.

Good luck — and ship it.
