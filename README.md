# Lake Pass — Marina Booking Platform (MVP)

A boat-rental marketplace connecting marinas and consumers, built for the Lake
Pass hiring challenge. One Next.js codebase delivers all three surfaces from
the PRD:

| Surface | URL | What it does |
| --- | --- | --- |
| **Consumer experience** | `/` | Airbnb-style discovery (search by lake/date/type/guests/price + sort), boat pages with live availability, checkout with add-ons + waiver, QR ticket. **Accounts** with driver's license / insurance / emergency contact (AES-256-GCM encrypted) + saved payment method, **wishlist**, **saved searches**, **post-trip reviews**, and a **partner-marina map** |
| **Embeddable booking widget** | `/embed-demo` | Two-line `<script>` embed any marina can paste into their own website — themable, auto-resizing iframe (`/widget/[slug]` + `public/embed.js`) |
| **Marina dashboard** | `/dashboard` | Fleet CRUD, bookings list + month calendar, manual bookings, QR/code check-in & check-out, maintenance blackouts, add-ons, **customer records** (lifetime value + history), revenue/utilization analytics, marina profile management, widget snippet generator |

## Quick start

```bash
npm install
npm run db:push   # create schema (embedded Postgres — no install needed)
npm run db:seed   # 4 marinas, 15 boats, ~380 bookings, reviews
npm run dev       # http://localhost:3000
```

> No Postgres? No problem — with `DATABASE_URL` unset, the app runs on
> [PGlite](https://pglite.dev) (embedded Postgres, stored in `./.pglite`).
> Same SQL dialect, same Drizzle schema as production.

### Demo dashboard logins (password `lakepass123`)

| Email | Role | Marina |
| --- | --- | --- |
| `owner@eaglecove.demo` | Owner | Eagle Cove Marina (Table Rock Lake, MO) |
| `manager@eaglecove.demo` | Manager | Eagle Cove Marina |
| `dock@eaglecove.demo` | Staff (limited nav) | Eagle Cove Marina |
| `owner@kimberling.demo` | Owner | Kimberling City Boat Co. |
| `owner@lakemurray.demo` | Owner | Lake Murray Adventures (OK) |
| `owner@tippspoint.demo` | Owner | Tipps Point Rentals |

### Demo consumer account (password `lakepass123`)

`demo@lakepass.app` — Alex Rivera, preloaded with trips, a wishlist, saved
searches, an encrypted license/insurance profile and a saved card. Or just
create a fresh account at `/account`.

### Suggested demo path

1. `/account` → sign in as `demo@lakepass.app` (see the encrypted profile,
   wishlist, saved searches)
2. `/` → search (try a price filter + sort) → boat page → checkout pre-fills
   from the profile and offers the saved card → QR ticket
3. `/trips` → open a completed trip → leave a review
4. `/embed-demo` → book the same fleet from a fake marina website
5. `/login` as `owner@eaglecove.demo` → watch the bookings appear, check one
   in at `/dashboard/checkin`, browse `/dashboard/customers`, analytics, calendar

## Production deploy (Vercel + Neon)

1. Create a free [Neon](https://neon.tech) Postgres database, copy the
   connection string.
2. `npx vercel` in this directory (or import the repo in the Vercel UI).
3. Set env vars: `DATABASE_URL`, `AUTH_SECRET` (any long random string).
4. Push schema + seed from your machine:
   ```powershell
   $env:DATABASE_URL = "postgresql://…"; npm run db:push; npm run db:seed
   ```
5. Redeploy / open the production URL.

Full architecture, database design, assumptions, tradeoffs and roadmap:
**[DOCUMENTATION.md](./DOCUMENTATION.md)**

## License

[MIT](./LICENSE)
