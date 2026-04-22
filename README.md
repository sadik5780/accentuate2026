# Accentuate — Premium Private Dining

Full-stack Next.js 14 application: marketing site, booking + payment, WhatsApp
confirmations, admin dashboard.

## Stack

- **Next.js 14** (App Router, JavaScript)
- **Supabase** (Postgres, Auth, Storage-ready)
- **Razorpay** (payments, INR)
- **Interakt** (WhatsApp Business templates)
- **Tailwind** (premium minimal design system)

## Folder Structure

```
accentuate/
├─ app/
│  ├─ (public pages)
│  │  ├─ page.js                  — landing (left text + right slider)
│  │  ├─ menu/                    — curated menus
│  │  ├─ reservation/             — booking flow
│  │  ├─ philosophy/ terms/ refund/ adhd-creamery/   — CMS-driven
│  │  ├─ academy/ recipe/ careers/
│  │  ├─ gift-voucher/ shop/ outdoor/
│  ├─ admin/
│  │  ├─ layout.js + page.js      — sidebar + overview
│  │  ├─ login/
│  │  ├─ bookings/
│  │  ├─ availability/
│  │  ├─ menus/
│  │  ├─ pages/  pages/[slug]/  pages/new/   — CMS editor
│  │  ├─ retail/
│  │  └─ leads/                   — outdoor + career submissions
│  └─ api/
│     ├─ availability/            — GET slots by date
│     ├─ menus/                   — GET active menus
│     ├─ bookings/
│     │  ├─ create-order/         — Razorpay order + seat hold
│     │  └─ verify-payment/       — HMAC + confirm + WhatsApp
│     ├─ gift-vouchers/           — create-order + verify-payment
│     ├─ retail/                  — create-order + verify-payment
│     ├─ leads/                   — outdoor, career POST
│     └─ admin/                   — guarded PATCH/DELETE for CRUD
├─ components/
│  ├─ Nav.js Footer.js HomeSlider.js CmsPage.js
│  ├─ BookingForm.js  ShopList.js  GiftVoucherForm.js
│  ├─ OutdoorRequestForm.js  CareerApplyForm.js
│  ├─ RazorpayScript.js
│  └─ admin/
│     ├─ SignOutButton.js  BookingActions.js
│     ├─ AvailabilityManager.js  MenusManager.js
│     ├─ PageEditor.js           RetailManager.js
├─ lib/
│  ├─ supabase/ browser.js server.js
│  ├─ razorpay.js interakt.js format.js validators.js admin-guard.js
├─ middleware.js                  — admin gate
├─ supabase/schema.sql            — complete DB schema
└─ package.json next.config.js tailwind.config.js
```

## Setup

### 1. Prerequisites

- Node 18+
- A Supabase project (https://supabase.com)
- A Razorpay account (test-mode keys are fine to start)
- An Interakt WhatsApp Business account

### 2. Install

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase → Settings → API
- `SUPABASE_SERVICE_ROLE_KEY` — same page (NEVER commit; server only)
- `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` — Razorpay → Settings → API Keys
- `INTERAKT_API_KEY` — Interakt → Developer Setting (this is a Base64 string; use it verbatim)
- `INTERAKT_BOOKING_TEMPLATE` — name of the approved template

### 3. Database

In Supabase SQL Editor, paste and run the entire contents of
`supabase/schema.sql`. It creates 13 tables, RLS policies, atomic
seat-reservation functions, and seeds two menus + placeholder pages.

Safe to re-run.

### 4. Create your first admin

1. **Auth → Users → Invite user** (or sign up from `/admin/login` once).
2. Run in SQL Editor:
   ```sql
   insert into public.admin_users (id, email, role)
   select id, email, 'superadmin'
   from auth.users
   where email = 'you@example.com'
   on conflict (id) do nothing;
   ```
3. Log in at `/admin/login`.

### 5. Configure Interakt template

Create a message template in Interakt with **8 body variables** in this order:

```
Hi {{1}}, your Accentuate reservation is confirmed.

Ref: {{2}}
Date: {{3}} · {{4}}
Menu: {{5}}
Guests: {{6}} — {{7}}
Total paid: {{8}}

We'll see you soon.
```

Use its approved name as `INTERAKT_BOOKING_TEMPLATE`.

### 6. Run

```bash
npm run dev
```
- Public site: <http://localhost:3000>
- Admin panel: <http://localhost:3000/admin>

## How the booking flow works

1. **User selects** date → GET `/api/availability?date=…` returns open slots.
2. **User picks menu, enters guest names, contact.**
3. **Checkout:**
   - `POST /api/bookings/create-order`
     - Validates with Zod.
     - Looks up menu price (server is source of truth — client price is ignored).
     - Calls `reserve_seats(date, slot, n)` — Postgres function takes a row lock, raises `NOT_ENOUGH_SEATS` / `SLOT_BLOCKED` on conflict.
     - Creates Razorpay order for `price × guests` paise.
     - Inserts `bookings` row with `status='pending', payment_status='pending'`.
4. **Razorpay checkout opens in browser.**
5. **On success,** the browser posts `(order_id, payment_id, signature, bookingId)` to:
   - `POST /api/bookings/verify-payment`
     - Recomputes HMAC-SHA256 of `order_id|payment_id` with the secret and compares.
     - On match → flips booking to `confirmed/paid` and fires WhatsApp.
     - On mismatch → flips to `cancelled/failed` and releases seats.
6. **User sees reference code** (`ACC-XXXXXXXX`). WhatsApp confirmation lands.

## Pricing

`total = menu.price_per_person × guests_count`

No fees, no dynamic pricing. All money is stored as **integer paise** — `₹2,500.00` → `250000`. Converted for display by `formatINR()`.

## Admin features

- **Bookings:** filter by status/date, expand for details, confirm / cancel (releases seats) / complete.
- **Availability:** add slots, set max seats, block/unblock, delete empty slots.
- **Menus:** CRUD with slug, price, courses, sort order, active flag.
- **Pages (CMS):** any page backed by `slug`; edit JSON content (hero + blocks), hero image, publishing, SEO meta.
- **Retail Shop:** product CRUD + recent orders. Per-user purchase cap enforced server-side on order creation.
- **Leads:** outdoor event requests + career applications.

## Security

- RLS enabled on every table.
- Only rows from `admin_users` (mirror of `auth.users`) can perform writes via RLS.
- Middleware (`middleware.js`) gates `/admin/*`.
- API routes that need elevated access use `SUPABASE_SERVICE_ROLE_KEY` on the server only; admin endpoints also verify `requireAdmin()`.
- Razorpay signatures are always verified with `crypto.timingSafeEqual`.

## Deploy

Vercel works out of the box:
1. Push to GitHub.
2. Import into Vercel.
3. Copy `.env.local` values into Project Settings → Environment Variables.
4. Re-deploy.

Switch Razorpay keys to live mode once tested.
