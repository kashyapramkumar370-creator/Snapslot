# SNAPSlot actual architecture audit

**Audit date:** 2026-11-21  
**Repository:** `/Users/atharvkumar/Downloads/REALSNAPSLOT`  
**Branch / commit:** `main` / `3a896a9` (`fix(auth): connect live Supabase credentials and clear error messages`, 2026-11-12)  
**Working tree:** clean at start. No Git remote is configured.  
**Scope:** read-only code/schema review plus local checks. No source code or SQL migrations were changed; this report is the only new file. No hosted DB, real payment, or production system was contacted or modified.

## Executive finding

**Status: NOT production ready.** The repo has a substantial intended PostgreSQL design, ownership RLS, database exclusion constraints, provider adapters, and simulated regression suites. The actual customer checkout and much of the API still use browser/local or process memory; payment success can be asserted by the browser; payment creation and production mutations intentionally return 503. The current SQL booking functions are disabled by migration 006 and are not wired to the app. Thus a green local test/build is not evidence of real booking, payment, or check-in processing.

**Readiness score: 34/100 (static assessment, not an external certification).**

| Category | Score | Evidence |
|---|---:|---|
| Frontend/build and feature breadth | 65 | Vite build passes; many routes/pages exist. A large JS chunk warning and unverified real browser journeys remain. |
| Authentication and authorization | 42 | Supabase Auth exists, but UI still has local password/OTP/demo flows; API uses verified Supabase identity in production, while role guards in UI are not a security boundary. |
| Database/schema and RLS design | 58 | Migrations 001–006 define broad schema and isolation policies; no migration has been run here against Supabase, and schema generations coexist. |
| Booking/inventory correctness | 24 | PostgreSQL range exclusions are defined, but app checkout/API calls in-memory state; no nightly inventory calendar exists. |
| Payments/refunds | 15 | Razorpay adapter and signature logic exist; order endpoint is disabled, webhook persistence is explicitly unconfigured, and frontend UPI is self-attested. |
| SecurePass/access audit | 26 | SQL tables/functions and local tests exist; production mutation path is disabled; legacy SQL PIN path has a correctness defect. |
| Operations/partner tooling | 30 | Host, staff and admin screens exist; some figures/actions are local-state illustrations rather than durable operations. |
| Observability/performance/security operations | 20 | Logger/rate limiting modules and a local benchmark exist; no staging telemetry/load evidence; benchmark prints invented pool figures. |

## P0 findings — block real customer bookings/payments

### P0.1 Checkout self-attests UPI and confirms the booking in client state

[`src/pages/Checkout.tsx`](../src/pages/Checkout.tsx#L139) only checks a user-entered UTR and a confirmation checkbox, displays simulated “Connecting to Banking Gateway” / “Payment Verified” messages, waits, then calls the Zustand `confirmBooking` action with a made-up `upi_utr_*` identifier ([lines 139–181](../src/pages/Checkout.tsx#L139)). It does not call a payment gateway or verify the UTR. The app can therefore show a paid confirmation without a verified transfer. The API order route returns `503 PAYMENT_ORDER_UNAVAILABLE` ([`src/backend/api/router.ts`](../src/backend/api/router.ts#L802)).

**Action:** remove any success language based on user input; create a server-side order from the locked booking price, verify capture through a signed webhook and durable transaction, and only then transition pending booking to confirmed. Keep pay-at-property explicitly pending/unpaid until venue collection is recorded by authorized staff.

### P0.2 Booking confirmation in the app is not database-backed

The visible UI calls the synchronous store action instead of a database API. The store owns hotels, bookings and holds in process/shared arrays and browser storage ([`src/services/store.ts`](../src/services/store.ts#L195), [`src/services/repo/sharedRepo.ts`](../src/services/repo/sharedRepo.ts#L1)); the backend `ConcurrencyReservationEngine` also stores units, holds, and reservations in JS arrays/maps ([`src/backend/engine/concurrencyReservationEngine.ts`](../src/backend/engine/concurrencyReservationEngine.ts#L120)). The API hold and confirm handlers call that engine and mutate `repo` ([`src/backend/api/router.ts`](../src/backend/api/router.ts#L440), [`src/backend/api/router.ts`](../src/backend/api/router.ts#L505)).

Production API intentionally blocks booking, SecurePass, payment, partner and admin mutations with `503 DURABLE_BACKEND_NOT_READY` ([`src/backend/api/router.ts`](../src/backend/api/router.ts#L246)). However, the SPA checkout still completes through local state. A customer can see a successful-looking booking that is neither globally reserved nor durable.

**Action:** make the production UI call only durable APIs and render their errors honestly. Wire hold acquisition and confirmation to one verified PostgreSQL transaction path before enabling the CTA in production. Do not remove the deliberate API fail-closed guard until that integration is deployed and tested.

### P0.3 Sensitive booking/authorization material is persisted in browser/cloud app snapshots

`saveState` writes the full booking, hold, current-user, and scan-log snapshot to `localStorage` and syncs it to `user_app_state` ([`src/services/store.ts`](../src/services/store.ts#L195), [`src/services/cloudState.ts`](../src/services/cloudState.ts#L20)). Booking objects include guest phone, PIN and QR fields in the local model. The admin “DB inspector” explicitly presents `localStorage` as persistent booking storage and offers copying its JSON ([`src/pages/admin/AdminDashboard.tsx`](../src/pages/admin/AdminDashboard.tsx#L1545), [lines 1596–1623](../src/pages/admin/AdminDashboard.tsx#L1596)). Client storage is readable by any same-origin script and is not an authoritative database.

**Action:** keep PII and access credentials out of generic browser/cloud snapshots. Store only minimal display-safe booking data client-side; retain opaque token hashes server-side, reveal a short-lived pass only to its booking owner, and never copy guest/pass payloads to the admin UI. Review existing persisted snapshots and define deletion/retention before using real users.

### P0.4 Real production booking/payment currently has no enabled path

Production runtime detection covers Node production and Vercel (`NODE_ENV`, `CONTEXT`, `VERCEL`) ([`src/backend/api/router.ts`](../src/backend/api/router.ts#L62)). In production, durable mutation routes are rejected. The payment order endpoint always returns 503; webhook handling rejects when durable storage is absent ([`src/backend/api/router.ts`](../src/backend/api/router.ts#L802); [`src/backend/modules/payment/paymentAdapter.ts`](../src/backend/modules/payment/paymentAdapter.ts#L221)). This is correctly fail-closed, but means production booking and payment are unavailable.

**Action:** keep launch blocked until staged database functions, payment order creation, webhook inbox processing, refunds and UI calls are connected and verified end to end.

## P1 findings — resolve before accepting partner inventory

### P1.1 Nightly hotel inventory/rates are not modeled

Migration 003 models hourly `resources`, physical `room_units`, `resource_availability`, and timestamp `tstzrange` bookings, with paise duration prices ([`003_real_concurrency_engine_and_full_schema.sql`](../supabase/migrations/003_real_concurrency_engine_and_full_schema.sql#L157), [lines 193–220](../supabase/migrations/003_real_concurrency_engine_and_full_schema.sql#L193), [lines 248–303](../supabase/migrations/003_real_concurrency_engine_and_full_schema.sql#L248)). It does not define a room-type/rate-plan/per-stay-date inventory calendar, nightly price override, minimum stay, closed-to-arrival/departure, or daily sold/held/blocked quantity. The current model is suitable as a starting point for SnapSlot hourly slots, not a verified OYO-style overnight inventory system.

**Action:** add a separate additive nightly-stay model (proposal below) if overnight hotel bookings are in scope; do not force nightly semantics into hourly resource rates. Maintain the current hourly model for existing stays, study and gaming products.

### P1.2 The declared SQL booking functions do not yet establish payment consistency

The 003 `confirm_booking_transaction` writes a booking as `confirmed`, hardcodes a four-hour rate and fixed tax/platform fee, and accepts a payment ID string without checking a captured payment row ([`003_real_concurrency_engine_and_full_schema.sql`](../supabase/migrations/003_real_concurrency_engine_and_full_schema.sql#L573), especially lines 620–681). The function is later revoked from `service_role` as well as client roles ([`006_partner_ownership_and_privileged_rpc_lockdown.sql`](../supabase/migrations/006_partner_ownership_and_privileged_rpc_lockdown.sql#L705)). This is disabled today, but it is unsafe to re-enable unchanged.

**Action:** replace/upgrade it with a function that consumes a user-owned, unexpired hold plus a payment row already verified as captured for exact booking/currency/amount; use server-computed rate and immutable price snapshot; make retries idempotent; write history and outbox in the same transaction.

### P1.3 Legacy SQL SecurePass PIN redemption can skip token locking/consumption

In `verify_and_redeem_securepass`, the raw-token branch locks the token into `v_token`, but the PIN fallback loads token ID/dismissal into `v_booking` instead ([`003_real_concurrency_engine_and_full_schema.sql`](../supabase/migrations/003_real_concurrency_engine_and_full_schema.sql#L715)). Later logic checks/updates `v_token` ([lines 740–779](../supabase/migrations/003_real_concurrency_engine_and_full_schema.sql#L740)); on the PIN branch those record fields are unset, so the token update can affect zero rows. It also trusts the supplied staff UUID inside this definer function and does not enforce caller/venue staff assignment there. Migration 006 revokes this function from all roles, which currently contains the risk; do not grant it back.

**Action:** replace with an authenticated API/RPC that derives staff identity from `auth.uid()` (or a verified server identity that cannot be caller-selected), verifies venue assignment, locks the token and booking rows for both QR and PIN, checks payment/status/window, conditionally updates from `issued` to `consumed`, updates booking and writes audit event atomically. Store only a cryptographic hash of a high-entropy token; rate-limit PIN attempts.

### P1.4 Webhook delivery is not durably processed; adapter explicitly throws

`PaymentReliabilityService.handleWebhook` verifies the signature, then always throws because durable inbox storage is not configured ([`src/backend/modules/payment/paymentAdapter.ts`](../src/backend/modules/payment/paymentAdapter.ts#L217)). `enqueueOutbox` and stats also throw. SQL has a unique webhook event ID and inbox table, but that does not mean the endpoint writes it. The API correctly returns unavailable when not configured.

**Action:** persist raw/minimized event metadata with unique provider event ID before acknowledging; process under transaction/row lock; validate order-booking mapping, amount and currency; implement retry-safe payment/refund state transitions and reconciliation. Keep raw event retention limited and access server-only.

### P1.5 Sensitive partner banking/tax data has no evident encryption layer

`partners` contains `gstin`, `pan_number`, and `bank_account_number` columns in clear `TEXT` ([`003_real_concurrency_engine_and_full_schema.sql`](../supabase/migrations/003_real_concurrency_engine_and_full_schema.sql#L86)). RLS limits access but is not encryption at rest controlled by the application. No encryption/tokenization lifecycle was found in the inspected code.

**Action:** do not collect bank details until needed; use a payment-provider connected-account/token model or envelope encryption in a server-only KMS-backed layer, mask values in UI/logs, and define access/retention/audit policy. Confirm provider/Indian compliance requirements with counsel/payment provider.

### P1.6 Login has local/demo authentication paths and account enumeration

Login offers OTP and password modes; password mode calls local `loginUser`, which accepts any password of at least four characters once the email/role exists in `registeredUsers` ([`src/pages/Login.tsx`](../src/pages/Login.tsx#L96), [`src/services/store.ts`](../src/services/store.ts#L296)). In fallback OTP mode, client code accepts fixed demo values and any six-digit value ([`src/services/authService.ts`](../src/services/authService.ts#L161)). The login UI also checks whether an email exists before sending OTP (`checkAccountExists`), enabling enumeration ([`src/services/authService.ts`](../src/services/authService.ts#L18), [`src/pages/Login.tsx`](../src/pages/Login.tsx#L55)).

**Action:** disable local password and fallback OTP outside an explicitly isolated demo build. Use Supabase Auth verification as the only live login proof. Return generic responses to avoid enumeration. UI role is not authority: API must continue loading privileged roles from trusted database roles, never query params or editable `user_metadata`.

### P1.7 Role and legacy/new identity models require migration-level verification

Migration 001 creates `profiles.id REFERENCES auth.users`; migration 003 introduces `users`, then `profiles.id REFERENCES users`, with `CREATE TABLE IF NOT EXISTS` preserving the old table shape and only adding selected columns. Migration 006 adds an auth sync trigger. This layered transition may be valid after the complete ordered migrations, but it creates two identity tables and multiple role representations. RLS and trigger behavior were not run on a database in this audit.

**Action:** test a clean database reset and an upgrade from the actual deployed schema, with customer/partner/staff/admin Auth users. Document the canonical identity table and role source. Never apply to production without approved backup and explicit approval.

## Existing strengths and important limits

- Migration 006 corrects partner ownership through `partner_memberships` and joins venue → partner → owner (`is_partner_owner`, lines 259–274), and adds venue-level staff checks/functions. Cross-partner and staff SQL tests exist in `supabase/tests/006_partner_isolation.sql`.
- Migration 003 has GiST exclusion constraints for overlapping active holds and physical-unit reservations (`booking_holds` lines 235–243, `booking_resources` lines 295–303). This is the right DB-level primitive for exclusive hourly units. It is not currently exercised against this project’s database by the local JS suites.
- Migration 006 makes booking inserts/updates admin-only direct SQL and revokes the booking/securepass/expiry RPCs from every role, including service role (lines 634–709). That reduces current DB attack surface but also leaves the real workflow unavailable until a replacement privileged path is deployed.
- Server API authenticates Supabase bearer tokens through `/auth/v1/user` and resolves roles using `get_user_roles_for_api` (`src/backend/api/router.ts`, lines 66–105). This is stronger than trusting client roles, assuming server credentials and the RPC grants are correctly deployed.
- Supabase anon/publishable key in frontend is expected to be public; security depends on RLS. The key is embedded as a fallback in `src/lib/supabase.ts` lines 19–20. Never place `SUPABASE_SECRET_KEY`, service-role, Razorpay secret, or webhook secret in any `VITE_*` variable.

## Actual data model coverage and gaps

| Domain | Current implementation | Gap / disposition |
|---|---|---|
| Users/profiles/roles | `users`, `profiles`, `user_roles`; legacy `profiles` linked to Auth; auth-sync trigger | Duplicate identity authorities; migration reset/upgrade behavior unverified; role should be normalized in DB only. |
| Partner ownership | `partners`, `partner_memberships`, `partner_venues`; owner helper in migration 006 | Broad model is present. Need actual RLS tests against hosted DB and lifecycle tests for membership revocation. |
| Venue branches/staff | `venue_branches`, `partner_staff`, `assign_venue_staff` / `revoke_venue_staff` | Schema present; only static SQL tests, no deployed identity test. Define staff scopes by role for check-in vs housekeeping. |
| Rooms/inventory | `resources`, `room_units`, `inventory_blocks`, weekly `resource_availability`, hourly rate columns | No date-specific nightly inventory or dynamic rate plans; no daily totals/held/sold calendar. |
| Holds/bookings | `booking_holds`, `bookings`, `booking_resources`, half-open ranges, exclusion constraints | Core DB engine not used by SPA/API; SQL confirmation hardcodes amount and skips real payment verification. |
| Price snapshot | `booking_price_snapshots` exists | SQL function still hardcodes price; snapshot must be created in same authoritative transaction. |
| Payments/webhooks/refunds | payment, webhook inbox, refund tables and Razorpay adapter | API create-order returns 503; durable webhook and outbox absent; refund SQL tests are fixture writes, not gateway behavior. |
| SecurePass/audit | hash/display-token records, scan event records; local JS engine uses 256-bit token | SQL function PIN path defect; SQL function revoked; client app stores QR/PIN; no deployed check-in audit evidence. |
| Operations | check-in/out records, staff, tickets, incidents, notifications | No complete durable housekeeping/maintenance/folio/room-assignment workflows verified. |
| Search/analytics | seeded catalog/search code and local UI metrics | No evidence of production geo index, cache, durable analytics, partner occupancy/ADR/RevPAR data pipeline. |

## Additive nightly inventory schema proposal (draft only; not applied)

The following is a target pattern if SnapSlot adds hotel-night stays. Keep `partner_venues`/existing partner isolation as the parent tenancy. For grouped inventory, atomically lock one `(room_type_id, stay_date)` row per night and decrement available inventory. If assigning a physical room at booking, also use a `daterange` exclusion constraint on room ID.

```sql
CREATE TABLE public.hotel_room_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id uuid NOT NULL REFERENCES public.partner_venues(id) ON DELETE RESTRICT,
  name text NOT NULL,
  max_guests smallint NOT NULL CHECK (max_guests > 0),
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (venue_id, name)
);

CREATE TABLE public.hotel_physical_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type_id uuid NOT NULL REFERENCES public.hotel_room_types(id) ON DELETE RESTRICT,
  room_number text NOT NULL,
  is_operational boolean NOT NULL DEFAULT true,
  UNIQUE (room_type_id, room_number)
);

CREATE TABLE public.hotel_rate_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type_id uuid NOT NULL REFERENCES public.hotel_room_types(id) ON DELETE RESTRICT,
  code text NOT NULL,
  currency char(3) NOT NULL DEFAULT 'INR',
  refundable boolean NOT NULL DEFAULT true,
  cancellation_policy jsonb NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (room_type_id, code)
);

CREATE TABLE public.hotel_daily_inventory (
  room_type_id uuid NOT NULL REFERENCES public.hotel_room_types(id) ON DELETE RESTRICT,
  stay_date date NOT NULL,
  total integer NOT NULL CHECK (total >= 0),
  held integer NOT NULL DEFAULT 0 CHECK (held >= 0),
  sold integer NOT NULL DEFAULT 0 CHECK (sold >= 0),
  blocked integer NOT NULL DEFAULT 0 CHECK (blocked >= 0),
  version bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (room_type_id, stay_date),
  CHECK (held + sold + blocked <= total)
);

CREATE TABLE public.hotel_daily_rates (
  rate_plan_id uuid NOT NULL REFERENCES public.hotel_rate_plans(id) ON DELETE RESTRICT,
  stay_date date NOT NULL,
  amount_paise integer NOT NULL CHECK (amount_paise >= 0),
  PRIMARY KEY (rate_plan_id, stay_date)
);

CREATE TABLE public.hotel_booking_nights (
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE RESTRICT,
  room_type_id uuid NOT NULL REFERENCES public.hotel_room_types(id) ON DELETE RESTRICT,
  stay_date date NOT NULL,
  status text NOT NULL CHECK (status IN ('held','confirmed','cancelled','expired')),
  PRIMARY KEY (booking_id, stay_date)
);
CREATE INDEX hotel_booking_nights_date_idx ON public.hotel_booking_nights(room_type_id, stay_date, status);
```

This is a design sketch, not production DDL: add partner-scoped RLS, payment state relations, hold expiry/idempotency, status history, booking price/tax/cancellation snapshots, and migration/backfill strategy before applying. The mutation function should lock all requested inventory dates in sorted order, verify every night is available, update held counts, and insert hold/night rows in one transaction. A payment-capture transaction converts held→sold only if the hold is still active; a failure/timeout releases held counts idempotently. Do not call an external gateway while holding DB locks; create payment order after committing the temporary hold.

## Recommended API surface and sample contracts

Existing API routes are centralized in `src/backend/api/router.ts`: public city/category/search/property reads; OTP/me; holds, booking create/get/cancel; SecurePass verify/check-out; Razorpay order/webhook; partner earnings/property submit; admin approvals/overview. In production, the durable write families are currently guarded with 503. Several API tests use in-memory fixtures.

Target API contract (exact endpoint names can remain compatible):

1. `GET /api/v1/properties?city=&checkIn=&checkOut=&guests=` → public listings and available room types with price estimate; never trust this estimate to finalize.
2. `GET /api/v1/properties/:id/availability?from=&to=&roomTypeId=` → per-date availability and rate breakdown.
3. `POST /api/v1/bookings/holds` with `Idempotency-Key` and `{roomTypeId, checkIn, checkOut, guests, ratePlanId}` → `{holdId, expiresAt, amountPaise, currency, priceQuoteId}`. Server derives user from verified session; no caller-supplied user ID.
4. `POST /api/v1/payments/create-order` with `{holdId}` → provider order ID, amount/currency, and publishable checkout key only. Server fetches price from DB; never accept amount from body.
5. `POST /api/v1/payments/webhooks/razorpay` → verify exact raw-body signature; durably insert unique event before ACK; return duplicate success only after prior event record exists.
6. `POST /api/v1/bookings/:id/cancel` → server evaluates frozen policy and returns refund status/amount; customer must own booking.
7. `POST /api/v1/staff/securepass/check-in` and `/check-out` → session-derived staff ID, assigned venue, token/PIN, atomic transition, audit ID. Keep guest PII out of error responses.
8. Partner resource, pricing, blackout, bookings and staff endpoints → require partner membership to the venue and field-level validation; prevent cross-partner IDs.

## Booking, payment, inventory and cancellation design

```mermaid
sequenceDiagram
  participant G as Guest browser
  participant API as SNAPSlot API
  participant DB as PostgreSQL
  participant PG as Razorpay sandbox
  participant WH as Webhook worker
  G->>API: Request hold + idempotency key
  API->>DB: Lock inventory dates, reserve hold, snapshot quote
  DB-->>API: hold ID + expiry + server quote
  API-->>G: Hold/quote
  G->>API: Create payment order for hold ID
  API->>DB: Validate owned active hold and create pending payment
  API->>PG: Create order with server amount
  PG-->>API: Provider order ID
  API-->>G: Public checkout parameters
  G->>PG: User completes sandbox payment
  PG->>WH: Signed event
  WH->>DB: Verify mapping/amount; unique inbox insert; atomically capture-state + held-to-sold + booking confirm
  DB-->>WH: committed or duplicate
  WH-->>PG: ACK after durable event
  G->>API: Refresh booking/pass
  API->>DB: Read only for booking owner
  API-->>G: confirmed booking + owner-only SecurePass
```

Use half-open intervals `[start,end)` in the hourly resource path. For both nightly and hourly paths: unique client idempotency key, request fingerprint, transactional DB lock/constraint, hold TTL, explicit state transitions, and reconciliation for late payment. On cancellation, snapshot policy version and amount at booking time; calculate refundable amount in integer paise; create one unique refund request; persist provider refund ID/status; never mark refunded until provider confirms. Retries must reuse an idempotency key and must not issue a second refund.

## API/configuration inventory (no secret values shown)

The ignored local `.env` exists. I inspected only key names, never values. A key name in that file is **present but not verified**; provider reachability, validity, scopes and billing mode were not tested. `.env.example` is a template, not evidence of configuration.

| Service | Current evidence/status | Variable names / required action |
|---|---|---|
| Supabase Auth + PostgreSQL | Code configured with a public URL/key fallback. Local `.env` has `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` names. No credentials loaded into this process, no hosted DB queried; **BLOCKED/UNVERIFIED**. | `SUPABASE_URL`, `SUPABASE_SECRET_KEY` server only; `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` public. Verify staging project, auth users, RLS, migrations. |
| Razorpay | Adapter code exists, but order API is disabled; sandbox credentials not tested; **BLOCKED**. `.env` key names include none of the Razorpay values. | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`; optional browser key `VITE_RAZORPAY_KEY_ID` only after server order flow is implemented. Use sandbox-only credentials. |
| Resend | Client module exists. `.env` has `RESEND_API_KEY`; `RESEND_FROM_EMAIL` is in template but absent from local key-name list. Delivery not tested; **UNVERIFIED**. | `RESEND_API_KEY`, `RESEND_FROM_EMAIL`; verify sender/domain and inbox delivery before claiming email success. |
| Gemini / Groq | Backend modules exist. `.env` has `GEMINI_API_KEY`, `GROQ_API_KEY`; **not tested**. Keep server-only; avoid sending booking PII. | `GEMINI_API_KEY`, `GROQ_API_KEY`. Remove any VITE-prefixed AI key support; enforce budget/rate limits. |
| Maps/geocoding | Search/geolocation code and OpenStreetMap component exist; no paid map secret is evidenced in template. **Untested**. | OSM public tile usage has no private API key, but honor tile usage policy; use a geocoder only with its configured provider and rate limits. |
| Images/storage | UI uses local `public/` assets and remote Unsplash URLs. No upload bucket/provider integration verified. | Supabase Storage is optional; configure server/RLS upload policies before accepting partner photos. Validate file type/size and ownership. |
| Umami/analytics | No confirmed integration in inspected project. **Not present/optional**. | No key needed for self-hosted; use site ID/URL configuration if adopted. Do not collect PII or access tokens. |
| Claude Code / coding agent | Developer-time tool, not a runtime website API. | No app env variable. Never put coding agent credentials in browser code. |
| Dodo/Paddle | Not integrated. Payment acceptance for accommodation/marketplace must be approved by provider before selection. | No API key until written eligibility/approval; do not switch existing gateway based only on free-tier pricing. |
| Hosting | Vercel configuration (`vercel.json`) and generated API handler exist; no deployment was performed. | Vercel envs must be set separately for preview/staging/production; production durable routes remain disabled until DB implementation is verified. |

`VITE_*` variables are browser-visible by design. `.env.example` also contains a manual UPI receiver and payee under `VITE_UPI_VPA` / `VITE_UPI_PAYEE_NAME`; the UI currently hardcodes a UPI destination in Checkout lines 102/117. A public VPA is not a secret, but this is not a payment integration and it routes money directly to a personal receiver. Confirm business ownership and replace with a provider-managed collection flow before commercial use.

## Test/build evidence from this audit

| Check | Result | Details |
|---|---|---|
| `npm test` | **PASS (local simulation only)** | 23/23 simulated QA assertions passed. Output itself says DB/gateway readiness unverified. |
| `npm run test:api` | **PASS (mock/in-memory integration only)** | 50/50 API assertions passed. Includes expected 503 for readiness/payment webhooks; not a hosted API deployment. |
| concurrency stress script | **PASS (in-memory only)** | Compiled and executed `test-concurrency-stress.ts`: 10/50/100 requests resulted in one in-memory winner each; no PostgreSQL connections. |
| capacity benchmark script | **NOT VALID AS STAGING EVIDENCE** | Executed local process benchmark: reported 500 searches, 200 holds, 100 scans, tiny latencies; no HTTP/database calls. Lines 193–194 print a fixed “3 Active, 17 Idle, 20 Max” DB pool and 0% PostgreSQL conflict risk without measuring either. Do not cite its throughput/latencies as capacity claims. |
| `npm run build` | **PASS with warning** | `esbuild`, TypeScript `tsc`, and Vite production build succeeded. Vite warns the main JS chunk is ~732 KB minified (>600 KB threshold). |
| TypeScript | **PASS** | Included in `npm run build` via `tsc`; no standalone script. |
| Lint | **NOT CONFIGURED** | `package.json` has no lint script. |
| `npm audit --omit=dev` | **FAIL / ACTION REQUIRED** | Two moderate advisories in `react-router`/`react-router-dom`; installed `react-router-dom@6.30.6`, `react-router@6.30.6`. Suggested automatic fix jumps to v7, a major version; upgrade only with route regression tests. |
| Supabase migration tests | **BLOCKED** | `supabase` CLI not installed; project Supabase variables absent from process environment; no `DATABASE_URL`/staging access supplied to this run. Local PostgreSQL responded on `/tmp:5432`, but it is not verified as this project DB and was not touched. |
| Separate DB/API identities; concurrency via multiple PG connections | **BLOCKED** | No staging credentials/test identities; local stress tests use JS engine only. |
| Real Razorpay sandbox / webhook / refund | **BLOCKED** | No Razorpay variables present in `.env` key-name inventory and endpoints are intentionally disabled. |
| Browser E2E / responsive / accessibility / deployed site | **NOT RUN** | No Playwright/Cypress script/config in package; no browser session for this Downloads repo or staging credentials in this task. |
| Images | **PARTIAL REVIEW** | Local assets are present, but remote Unsplash image availability, licensing/venue accuracy, mobile loading, and fallbacks were not exhaustively browser-tested. |

## Prioritized gap report

### P0 — must fix before real customers or payments

1. Make booking/hold and checkout fully API-backed; keep production routes disabled until then.
2. Remove simulated/manual UPI “verified” state and implement sandbox order + server webhook confirmation.
3. Stop putting booking PIN/QR/PII in generic localStorage and cloud app-state payloads.
4. Disable local password/fallback OTP auth in production; eliminate weak demo tokens from production paths.
5. Replace unsafe SQL confirmation/SecurePass functions before granting any execute permission.
6. Run all migrations and isolation/constraint tests on a disposable staging database, then test against separate customer, partner, staff and admin identities.

### P1 — first release scope

1. Decide whether SnapSlot is hourly-only or also sells overnight hotel nights; if both, add nightly inventory/rate plans as a separate model.
2. Add partner-scoped inventory/rates/photos/booking mutation APIs and audit permission scopes.
3. Complete payment inbox, refund idempotency, retry/reconciliation, notification outbox and booking status history.
4. Add server-side rate limiting, OTP abuse protection, staff PIN attempt throttling, audit-log retention and PII deletion/masking.
5. Upgrade React Router to a patched supported release after route/back-navigation tests; add lint and automated browser/accessibility checks.
6. Split frontend chunks and measure image transfer, bundle weight and Core Web Vitals in staging.

### P2 — scale/operations

1. Add geospatial search index, cache strategy, async queues/DLQ, metrics/traces/alerts, backup restore drills and RPO/RTO.
2. Add housekeeping, maintenance, room assignment, folios, corporate/group bookings, channel sync and settlement reconciliation only when product scope requires them.
3. Use real staging traffic-shaped data and load tools against HTTP + PostgreSQL, collecting P50/P95/P99, throughput, error rate, CPU, memory, pool saturation and database lock waits.

## 30/60/90-day plan

- **Days 0–30:** freeze scope to hourly inventory vs nightly stays; deploy staging DB; clean/reset + upgrade migration test; address P0 checkout/auth/PII; implement one database-backed hold/confirm path; add staff/partner RLS tests.
- **Days 31–60:** sandbox payment order, webhook inbox, idempotent payment/refunds, booking state history, durable SecurePass/scan; browser E2E for customer and partner flows; accessibility and responsive pass.
- **Days 61–90:** realistic staging load, reconciliation/backup restore, abuse/security testing, monitoring/alerts, runbook, verified deployment rollback and limited partner pilot. Production readiness only after measured evidence and operational ownership exist.

## Missing input / blockers to confirm

1. Which Supabase project is **staging** (project URL/ref only; do not paste secret keys into chat), and who can grant a scoped test role? Need distinct customer, partner A/B, staff-at-venue and admin test identities.
2. Is overnight (per-night) inventory truly in product scope, or is the desired product strictly hourly plus other slots?
3. Which legal business entity and gateway account should receive customer funds? The current UI points at a personal UPI receiver; no commercial collection/refund workflow is verified.
4. Who approves partner KYC, staff invitations, refund exceptions, data retention and incident response?
5. What are the exact production/preview domains and Vercel project? There is no Git remote configured in this checkout, so branch/PR/deployment provenance cannot be verified.

## Final status

- **Development:** substantial prototype and schema draft present.
- **Local build/tests:** build and two local suites pass; simulated concurrency suite also passes.
- **Real database:** **BLOCKED / NOT TESTED**.
- **Real payments/refunds:** **BLOCKED / NOT TESTED**.
- **Production E2E/load/security verification:** **NOT TESTED**.
- **Deployment ready:** **NO** — production API writes fail closed; the local/demo checkout is now blocked in production, but no durable booking/payment integration is available.
- **Production ready:** **NO**.

## Follow-up implementation and phased launch plan (2026-11-22)

### Implemented immediately

- `src/pages/Checkout.tsx`: production builds now stop before the local/demo confirmation path. An entered UTR or the Pay-at-Hotel option cannot be presented as a confirmed production booking. The UI reports that payment/reservation could not be verified. Local development retains the existing prototype flow. This is a containment fix, not a booking integration; real booking remains unavailable until the API/database path exists.

### MVP — production safety and core hotel booking

| Work item | Current evidence and risk | Recommended change / dependency | Acceptance criteria |
|---|---|---|---|
| Identity and registration | `Register.tsx` calls the local store; `authService.ts` uses OTP, while account lookup can reveal account existence. | Route signup/sign-in through Supabase Auth; server/database owns roles; generic account messages; approved host onboarding must not grant privilege from a URL or client role. Requires staging auth settings and callback URLs. | Two separate test users register/login/refresh/logout; verified UUID maps to exactly one profile; forged host/admin metadata is denied server-side. |
| Normalized booking source of truth | `Checkout.tsx`, `store.ts`, `sharedRepo.ts` and API router currently write local/in-memory state. Production API writes fail closed. | Keep production closed; implement server API over atomic DB RPCs and map existing UI data to the canonical schema. Requires a confirmed staging project and migration reset/upgrade tests. | Browser storage edits cannot create/alter bookings; app reads booking from DB; two independent DB sessions racing for one unit yield one hold only. |
| Holds, expiry, idempotency | In-memory engine simulates these; SQL constraints/functions exist but are not wired and old functions are revoked. | New forward-only RPC with auth-derived user, server validation, sorted lock order, unique idempotency records, TTL, and expiration worker. Do not re-grant the legacy RPC. | Expired hold releases inventory; same idempotency key returns same result; same key/different payload fails; DB concurrency tests prove one overlapping winner. |
| Price and availability | Client/store calculates price; SQL confirmation hardcodes pricing. | Quote from server-side rate tables; snapshot tax/fees/coupon/policy and currency; validate capacity and time zone within transaction. | Tampered client price is ignored; stored quote equals payment amount; date boundary and timezone tests pass. |
| Payments | UTR/self-attested UI; order route 503; webhook inbox processor not configured. | Sandbox provider order only from a valid hold; hosted checkout/tokenized details; signed raw-body webhook; durable unique event inbox; transactionally validate amount/currency/booking; retry/reconcile and refund outbox. | Forged callback, wrong amount/order, duplicate/replayed event, failed/pending/refunded events leave correct booking states; no card data stored; sandbox integration evidence captured. |
| SecurePass | Local token/scan behavior; SQL PIN branch bug documented above; production writes blocked. | Random high-entropy opaque token; store only hash; venue-bound limited validity; derive staff identity from verified session; lock/consume conditionally; record check-in/out audit. PIN throttling and no raw token logs. | Wrong venue, unassigned staff, cancelled/unpaid/out-of-window, replay and simultaneous scan all fail safely; exactly one atomic check-in succeeds. |
| Partner/staff isolation | Partner membership schema and RLS policies exist; only static SQL tests are present. | Audit grants/policies after migrations; add separate owner A/B, staff, customer, admin negative tests. Remove cross-tenant access through legacy tables and API IDs. | Every table/view/function read/write tested as all five roles; cross-property access denied via direct REST and API. |
| PII and browser cache | `store.ts` snapshot includes booking, holds, profile and logs; booking type includes phone/PIN/QR values. | Stop caching access secrets and unnecessary PII; maintain only a minimal display cache; retention, deletion, masking and incident logging policy. Requires migration/backfill/cleanup design. | Inspect browser storage and `user_app_state` fixture; no raw pass/PIN or unneeded identity proof remains; user deletion/retention works. |
| Release gate | Current tests are local/in-memory; no staging DB or gateway verification. | Keep route guard enabled until DB/auth/payment/QR E2E and rollback runbook pass. | Release checklist signed with actual staging test artifacts; no status marked PASS based only on code compilation. |

### Next phase — partner operations and guest lifecycle

- Partner onboarding/KYC approval and multi-venue membership; property/resource types, capacity, occupancy limits, amenity/photo lifecycle, blackout/maintenance and dated rate calendars.
- Guest booking list/details, receipt, cancellation/modification, support tickets and reliable notifications. Status transitions must be server-side, audited, idempotent, and based on frozen cancellation rules.
- Hotel reservations board, physical room assignment, check-in/check-out, housekeeping, maintenance tickets, no-show and exception resolution. Define staff permissions separately (front desk vs housekeeping vs support).
- Verified-stay-only review submission, rate limiting, moderation, and abuse/dispute reporting.
- Partner commissions, payout ledger and reconciliation only after a lawful marketplace funds-flow model and provider approval. Do not show projected dashboard values as completed settlements.

### Later phase — scale and expanded hotel operations

- If overnight stays are in scope, add a distinct per-night room-type inventory/rate-plan calendar. Existing hourly `tstzrange` inventory does not provide daily totals, daily rates, minimum-stay or closed-to-arrival/departure semantics.
- Search geo-index/caching, channel manager integration, corporate/group booking, folios/extra charges, operational analytics (occupancy/ADR/RevPAR), asynchronous queues/DLQ, metrics/traces/alerts, restore drills and measured load capacity.
- Before claiming any scale target, run traffic-shaped tests against deployed HTTP + PostgreSQL, with real P50/P95/P99, throughput, error rate, CPU/memory, DB pool, lock waits and webhook backlog metrics.

### Authorization matrix to implement and verify

| Role | Allowed | Must be denied |
|---|---|---|
| Guest | Public approved listing/search; create/read/cancel own booking; own payment/refund and pass. | Other guest bookings, partner/admin mutations, staff scan/check-in, raw system state. |
| Hotel owner | Own partner venues/resources/rates, assigned venue bookings, own operational reports and staff assignments. | Other partner venues/bookings, platform-wide user/payment data, arbitrary admin approval. |
| Hotel staff | Assigned venue bookings and minimum guest/check-in data required for assigned role. | Unassigned venue IDs, owner payouts, unrelated customer profile data, admin functions. |
| Support agent | Ticket/booking fields explicitly necessary for support; logged access. | Payment secrets, pass secrets, unrelated partner financial data, role changes. |
| Platform admin | Approved platform operations with MFA/strong session and audit trail. | Unlogged or unrestricted service credential use; direct auth to customer browser. |

Enforce each rule both at API object/function authorization and database RLS/grants. Test deny cases, not only happy paths.

### Security and compliance acceptance checklist

- Review OWASP API Security Top 10: object-level authorization (API1), broken authentication (API2), property-level authorization (API3), resource consumption (API4), function-level authorization (API5), sensitive business-flow abuse (API6), SSRF only where applicable (API7), misconfiguration (API8), inventory/version management (API9), unsafe third-party API consumption (API10).
- Rate-limit OTP/resend, login, search, booking holds, cancellation/refunds, PIN scans and support form; use provider/database-backed limits rather than process-local counters for production.
- Keep only the Supabase anon/publishable key in client. Keep `SUPABASE_SECRET_KEY`, service-role, gateway secret and webhook secret server-only; verify built JS and deployment env scopes.
- Encrypt/tokenize sensitive bank/ID material server-side, mask logs, define retention/deletion, audit access, keep backups encrypted, and test restore/incident response.
- Confirm card collection stays hosted/tokenized by provider. Obtain acquiring/provider confirmation of PCI DSS scope; this app must not accept or store PAN/CVV.
- India DPDP: do not claim compliance without counsel. MeitY's 13-Nov-2025 commencement notification phases provisions: some began on Gazette publication, specified clauses at 1 year, and core provisions at 18 months. The Digital Personal Data Protection Rules, 2025 similarly phase commencement: Rule 4 at 1 year and Rules 3, 5–16, 22–23 at 18 months. As of this audit date (22-Nov-2026), the one-year milestones have passed and the 18-month milestones are scheduled for 13-May-2027, subject to checking any later Gazette corrigenda/amendments. Obtain counsel's applicability, notice/consent, processor, rights, retention/deletion, breach and children's-data review before launch. Sources: [MeitY commencement Gazette, G.S.R. 843(E)](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf), [MeitY DPDP Rules 2025 Gazette, G.S.R. 846(E)](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf).

### Implementation verification for this follow-up

- The Checkout production guard is intentionally a fail-closed containment measure. It does not create a real reservation, accept payment, or unblock production mutations.
- `npm run build`, `npm test`, and `npm run test:api` were rerun and exited successfully. The build retains the ~731 KB main bundle warning. Existing suites exercise local simulations; they do not test this React production guard or a hosted database/payment flow. No focused UI regression test exists yet.
- Database and payment integration remain **BLOCKED** without a designated staging DB, separate test identities, and sandbox gateway configuration.

## Follow-up: login and bot-abuse hardening (2026-11-22)

The follow-up implementation is limited to auth and origin-abuse controls; it does not make booking, database or payment operations production-ready.

- `src/components/auth/TurnstileCaptcha.tsx` renders Cloudflare Turnstile using a public `VITE_TURNSTILE_SITE_KEY` and passes the one-time token into Supabase Auth. Production login/signup fails closed when the site key or token is absent.
- `src/services/authService.ts` sends login OTP with `shouldCreateUser: false`, sends registration OTP with `shouldCreateUser: true`, uses Supabase `captchaToken`, returns generic account-safe messaging, sanitizes provider errors, and removes the browser-generated OTP / universal six-digit verification fallback.
- `src/pages/Login.tsx` and `src/components/auth/AuthRequiredModal.tsx` remove account-existence preflight, add a 60-second resend UI cooldown, and use server-resolved role or customer access fallback. Local password auth is unavailable in production.
- `src/pages/Register.tsx` verifies production accounts with Supabase email OTP. Host-signup requests do not grant host privileges; role elevation requires trusted server-side approval.
- `src/backend/api/router.ts` disables the legacy caller-supplied OTP email endpoint with HTTP 410, so it cannot be used for email bombing or false delivery claims.
- `api/[...path].ts` and `src/backend/server.ts` now allow only explicit origins; arbitrary `*.vercel.app` preview origins are no longer trusted. `snapslotxyz.vercel.app` and `snapslotai.vercel.app` are explicitly listed. Production `CORS_ALLOWED_ORIGINS` should contain only the actual deployed sites.

### Required hosted configuration (not performed here)

1. Create a Cloudflare Turnstile widget restricted to the actual SnapSlot hostnames. Put only its **site key** in Vercel's `VITE_TURNSTILE_SITE_KEY` production environment setting.
2. In Supabase Dashboard → **Authentication → Bot and Abuse Protection**, enable CAPTCHA, choose Turnstile, and enter the corresponding **secret key** there. Never put the secret in Vite variables, `.env.example`, or browser code.
3. Review Supabase Auth rate limits and set alerting/limits appropriate for the project. Its server-side limits remain the enforcement boundary against direct API callers; the 60-second browser cooldown is only UX.
4. Deploy and verify on staging with real separate inboxes and inspect Supabase Auth logs for captcha and 429 outcomes. No hosted CAPTCHA, inbox, rate-limit or authentication request was exercised in this workspace.

### Verification evidence

- `npx tsc --noEmit`: PASS.
- `npm run build`: PASS; Vite still reports the existing ~731 KB main JS chunk warning.
- `npm run test:api`: PASS, 54 local API harness checks after the OTP length regression cases were added. It verifies input format handling, the legacy OTP route closure, and rejection of arbitrary Vercel preview origins; it does not prove Supabase Auth or Turnstile configuration.
- `npm test`: PASS, 23 local simulation checks; not production database/gateway evidence.
- `git diff --check`: PASS.
- Hosted Turnstile enforcement, Supabase dashboard rate limits, email delivery, direct Supabase API abuse tests, and production browser flows: **BLOCKED / NOT TESTED** because no authorized staging/dashboard credentials or test inboxes are available.

**Launch status remains NOT production-ready.** Code-side CAPTCHA wiring is fail-closed in production, but external Supabase CAPTCHA configuration is required before email auth works, and other booking/payment/database blockers listed above remain.

### OTP length compatibility fix (2026-11-22)

The login screen had `maxLength=6`, which silently truncated an 8-digit code from the configured Supabase project before `verifyOtp` was called. Login, signup, and booking-modal inputs now accept 6–10 numeric digits, and the auth service validates the full code. A small regression check covers six/eight-digit acceptance plus short, overlong, and nonnumeric rejection. Supabase documents email OTP length as configurable from 6–10 digits; the hosted value still needs confirmation in the Dashboard. Production verification with the user's actual email remains **NOT TESTED** here.
