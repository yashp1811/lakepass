# Lake Pass MVP — Technical Documentation

## 1. Setup instructions

### Local development (zero external services)

```bash
npm install
npm run db:push    # creates the schema
npm run db:seed    # demo data: 4 marinas, 15 boats, ~380 bookings, reviews
npm run dev        # http://localhost:3000
```

With `DATABASE_URL` unset, the data layer runs on **PGlite** — a full Postgres
compiled to WASM, persisted in `./.pglite`. Nothing to install, and because it
speaks real Postgres SQL the Drizzle schema, queries and migrations are
byte-identical to production.

> Stop the dev server before running `db:seed`/`db:push` — PGlite is a
> single-process database.

### Production

```bash
DATABASE_URL=postgresql://…  AUTH_SECRET=<random>  npm run build && npm start
```

Point `DATABASE_URL` at any managed Postgres (Neon recommended; free tier is
plenty). Run `npm run db:push && npm run db:seed` once against the same URL.
Deploys cleanly to Vercel with those two env vars.

### Demo accounts

All seeded dashboard users share password `lakepass123`:
`owner@eaglecove.demo` (owner), `manager@eaglecove.demo` (manager),
`dock@eaglecove.demo` (staff), plus owner accounts for the other three
marinas (`owner@kimberling.demo`, `owner@lakemurray.demo`,
`owner@tippspoint.demo`).

## 2. Architecture overview

```
┌────────────────────────────── Next.js 16 (App Router) ─────────────────────────────┐
│                                                                                     │
│  Consumer site (/)          Widget (/widget/[slug])      Dashboard (/dashboard)     │
│  server components          client app in an iframe,     server components +        │
│  + BookingFlow client       injected by public/embed.js  server actions (mutations) │
│  component                  themable via ?primary=        role-gated via JWT cookie  │
│            │                         │                          │                    │
│            └──────── shared ─────────┘                          │                    │
│              BookingFlow + AvailabilityCalendar                 │                    │
│                          │                                      │                    │
│  REST API (route handlers)                                      │                    │
│   GET /api/boats/[id]/availability                              │                    │
│   POST /api/bookings        ← single createBooking() core ──────┘ (manual bookings)  │
│   GET /api/bookings/lookup                                                           │
│                          │                                                           │
│  Domain layer: src/lib/{booking,availability,auth}.ts                                │
│                          │                                                           │
│  Drizzle ORM ── PGlite (dev) / node-postgres → Neon (prod)                           │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

Key decisions:

- **One Next.js app for all three surfaces.** The PRD's marina dashboard,
  consumer app and widget share one schema, one availability engine and one
  booking pipeline. Splitting services at MVP stage would triple deploys and
  invite drift; route groups keep the surfaces cleanly separated
  (`(site)`, `widget`, `dashboard`).
- **One booking core.** `src/lib/booking.ts → createBooking()` is the only
  code path that writes bookings — consumer checkout, widget checkout and
  dashboard manual bookings all call it. Pricing is always recomputed
  server-side from the database; client totals are never trusted. The
  conflict check and insert run in a single transaction, so two users racing
  for the last slot can't double-book.
- **Slot model over arbitrary time ranges.** A boat-day is FULL, AM or PM
  (the dominant pattern at rental marinas). FULL conflicts with everything;
  AM/PM conflict with FULL and themselves. This makes availability a pure
  function over a day's bookings and keeps the calendar UI honest
  (full / partially booked / unavailable).
- **Widget = iframe + loader script.** `public/embed.js` finds
  `<div data-lakepass-widget data-marina="…">`, injects an iframe and listens
  for `postMessage` height events so the embed grows with the booking flow.
  An iframe (vs. injecting DOM into the host page) guarantees CSS isolation
  on arbitrary marina websites and keeps payment inputs inside our origin.
  `?primary=#hex` themes it to the marina's brand.
- **Server actions for dashboard mutations**, REST route handlers for the
  public booking/availability API (the widget and a future React Native app
  need plain HTTP).
- **Two independent auth realms.** Marina staff (`lp_session`) and consumers
  (`lp_consumer`) are separate JWT-cookie sessions with separate user tables,
  so the same browser can be a logged-in boater and a marina operator at once.
  Both use scrypt password hashing (Node stdlib — no native deps). Staff roles:
  owner / manager / staff (staff can't edit fleet/add-ons/settings).
- **Encrypted consumer PII.** Driver's-license and insurance-policy numbers are
  stored AES-256-GCM encrypted (`src/lib/crypto.ts`, key derived from
  `AUTH_SECRET`) and only ever shown masked (last 4). This satisfies the PRD's
  "encrypted documents/licenses" requirement without a KMS at MVP stage.

### Real-time sync

Bookings made on the widget or consumer site are visible in the dashboard on
the next render — every dashboard page is dynamically rendered and reads
straight from Postgres, and mutations call `revalidatePath`. True push
(WebSockets/Supabase Realtime per the PRD) is a Phase-2 item; for dock
operations a refresh-on-navigation model is operationally fine at MVP scale.

## 3. Database design

PostgreSQL via Drizzle ORM (`src/db/schema.ts`). Money is integer **cents**;
calendar days are `YYYY-MM-DD` strings (a marina's local calendar day — no TZ
arithmetic bugs).

| Table | Purpose / notable columns |
| --- | --- |
| `marinas` | slug (widget key), lake, brand color, platform fee %, lat/lng |
| `staff_users` | marina-scoped logins, role enum (owner/manager/staff), scrypt hash |
| `boats` | type enum, capacity, photos jsonb[], amenities jsonb[], half/full-day prices, status (active/maintenance/inactive) |
| `add_ons` | marina-scoped extras (captain, fuel, gear), active flag |
| `bookings` | unique human code `LP-XXXXXX` (QR payload), date + slot enum, status lifecycle, payment status/ref, source (consumer/widget/manual), `add_ons_snapshot` jsonb, pricing breakdown (subtotal/add-on/fee/total), waiver/check-in/out timestamps |
| `blackouts` | per-boat maintenance date ranges, block all channels |
| `reviews` | per-boat ratings feeding search ranking and boat pages; optional `booking_id` (unique) ties a review to a completed trip so each trip is reviewable once |
| `consumers` | boater accounts: scrypt password, phone, **encrypted** license + insurance, emergency contact, saved card brand/last4 |
| `wishlist` | saved boats per consumer (unique consumer+boat) |
| `saved_searches` | a consumer's saved search queries |

`bookings.consumer_id` links a trip to a consumer account when they're signed
in (guest checkout still allowed; trips are also matched by email).

Booking lifecycle:
`pending → confirmed → checked_in → completed`, with `cancelled` (auto-refund
if paid) and `no_show` exits. Only pending/confirmed/checked_in/completed
occupy a slot. Add-ons are **snapshotted** onto the booking (name + price) so
historical bookings survive catalog edits — the same reason totals are stored,
not derived.

## 4. Assumptions made

1. **Half-day/full-day slots** (9–1 / 1–5 / 9–5) rather than hourly rentals —
   matches how the launch marinas actually rent.
2. **Payments simulated.** The checkout collects a test card and stores a fake
   `pi_…` reference behind the same interface a Stripe PaymentIntent would
   use. Stripe Connect (destination charges + application fee = the marina's
   `platform_fee_pct`) slots into `createBooking()` without schema changes.
   I prioritized a fully demoable flow over wiring live keys.
3. **Accounts + guest checkout.** Consumers can create a full account (profile
   with encrypted license/insurance, emergency contact, saved card, wishlist,
   saved searches, auto-loaded trips, post-trip reviews) **or** check out as a
   guest (trip lookup by email). **Social SSO** (Google/Apple) is the one auth
   method left as roadmap — it needs OAuth provider keys; email/password is
   fully implemented rather than shipping a non-functional button.
4. **Waiver = checkbox e-consent** with timestamp; manual bookings collect it
   at the dock (check-in records it).
5. **Single currency (USD), two lakes, four marinas** per the PRD launch scope.
6. **QR codes encode the booking code**; the check-in station accepts typed
   codes, so a camera scanner is an input-device upgrade, not a feature.
7. Consumer surface is a **mobile-first responsive web app** standing in for
   the React Native app — same API surface the native app would consume.

## 5. Tradeoffs considered

| Decision | Tradeoff accepted |
| --- | --- |
| PGlite locally / Neon in prod | One extra driver branch in `src/db/index.ts`; in exchange, reviewers run real Postgres with zero setup and prod uses a boring managed DB |
| Slot model vs. hourly ranges | Can't sell 2-hour rentals yet; in exchange, conflict logic is trivially correct and the UI communicates availability at a glance |
| Polling/refresh vs. WebSockets | Dashboard reflects new bookings on navigation, not push; saves a realtime infra dependency at MVP scale |
| JWT cookie sessions vs. Auth0/Clerk | No MFA/SSO yet (PRD lists MFA — noted in roadmap); in exchange, zero vendor setup for reviewers and no auth outage risk in a demo |
| Server actions for dashboard | Couples mutations to Next.js; in exchange, no API boilerplate and CSRF handled by the framework. Public booking API stayed REST for portability |
| Simulated payments | No real money movement in the demo; in exchange, every reviewer completes checkout without Stripe test keys |
| `<img>` with remote Unsplash URLs vs. `next/image` + S3 | No image optimization pipeline; acceptable for seeded demo photos (every seed image was visually verified) |

## 6. Future improvements

**Productionizing (first sprint):**
- Stripe Connect: PaymentIntents + application fees, webhooks updating
  `payment_status`, security-deposit holds, refunds via API.
- Transactional email/SMS (Postmark/Twilio): confirmations, reminders,
  weather alerts. The ticket page already models the content.
- Real-time dashboard updates (Supabase Realtime or polling SWR), plus
  optimistic UI on booking actions.
- MFA + password reset; audit log on booking mutations.
- Rate limiting + idempotency keys on `POST /api/bookings`.

**Product (per PRD phases):**
- React Native consumer app consuming the same REST API; push notifications.
- Social SSO (Google/Apple) on top of the existing account system.
- Marina onboarding wizard with CSV fleet import.
- Document **image** uploads (license/insurance photos) to S3 — the encrypted
  fields exist; this adds file storage on top.
- Hourly + multi-day rentals; turnaround buffers between slots.
- Reviews gated to completed bookings, with marina responses.
- Analytics: utilization heatmaps, peak-time pricing suggestions, CSV/PDF
  export.
- PostGIS-backed "marinas near me" map; weather API on tickets.

## 7. Repository map

```
src/
  db/schema.ts         # 10 tables (Drizzle)
  db/index.ts          # PGlite ⇄ Postgres driver switch
  db/seed.ts           # deterministic demo data (marinas, fleet, consumers…)
  lib/booking.ts       # THE booking pipeline (pricing, conflicts, txn)
  lib/availability.ts  # slot math + range queries
  lib/auth.ts          # staff sessions/roles · consumer-auth.ts: boater sessions
  lib/password.ts      # scrypt · lib/crypto.ts: AES-256-GCM field encryption
  components/booking/  # BookingFlow + AvailabilityCalendar + ReviewForm (shared)
  components/          # WishlistButton, Stars, StatusBadge
  app/(site)/          # consumer: home, search, boat, ticket, trips, marinas(map),
                       #   account (auth + profile), wishlist (+ actions.ts)
  app/widget/[slug]/   # embeddable widget app
  app/embed-demo/      # fake marina website hosting the widget
  app/dashboard/       # overview, bookings, calendar, check-in, customers,
                       #   fleet, add-ons, settings (+ actions.ts server actions)
  app/api/             # availability, bookings, lookup
public/embed.js        # widget loader (iframe inject + auto-resize)
```
