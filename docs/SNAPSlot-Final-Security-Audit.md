# SnapSlot security implementation and verification report

Date: 2026-11-06
Repository: `REALSNAPSLOT` (`main`, HEAD at review start `4acc4de`)
Remote / pull request: none configured.
Scope: incremental security work on the existing project. Existing dirty work was preserved.

## Assessment

**Production readiness: BLOCKED. Do not launch booking or payment traffic.**

The ownership/staff database policies and database constraints have been exercised in a disposable local PostgreSQL 16 database. The API and QA suites also pass, but they use the in-memory development engine. Production booking confirmation, payment reconciliation, durable webhook processing, and database-backed SecurePass check-in are not connected. Production routes intentionally fail closed with HTTP 503 while those paths are unavailable.

## Implemented

- Migration 003 now preserves the first-generation hotel booking/payment tables under `legacy_*` names before creating the newer schema. This prevents `CREATE TABLE IF NOT EXISTS` from silently retaining incompatible columns and keeps existing rows. It also adds missing normalized profile columns.
- Migration 006 adds explicit `partner_memberships`, a single-owner constraint, `is_partner_owner()` based on membership through `partner_venues.partner_id`, and `is_assigned_staff()` based on an active assignment to the exact venue.
- Partner/venue/resource/booking/SecurePass RLS policies scope data to customers, the explicit owner, assigned staff, and admins. Legacy hotel profile, room, booking, hold, guest identity, staff, check-in/out, payment, refund, wallet, notification, payout, and commission access is tightened. Partner updates cannot change venue approval status, and legacy hosts cannot submit an already-approved hotel.
- Authenticated clients and `service_role` cannot execute legacy booking-confirmation or SecurePass mutation RPCs. Those functions are not safe to use until payment verification, caller binding, and venue staff checks are implemented inside database transactions.
- API handlers use database-backed venue authorization in production, require an exact venue on SecurePass scans, validate booking/payment/check-in state, and deny cross-venue staff actions. These booking and SecurePass handlers remain disabled in production pending durable transaction handlers.
- The readiness endpoint reports not-ready until database, booking transaction, payment gateway, and webhook inbox checks pass. Payment order creation and webhook acknowledgement remain disabled until the durable integration exists.
- The in-memory QA suite now labels its result as local simulation evidence and no longer claims production readiness.

## Files changed for this work

- `supabase/migrations/003_real_concurrency_engine_and_full_schema.sql`
- `supabase/migrations/006_partner_ownership_and_privileged_rpc_lockdown.sql`
- `supabase/tests/006_partner_isolation.sql`
- `supabase/tests/007_booking_payment_constraints.sql`
- `src/backend/db/index.ts`
- `src/backend/api/router.ts`
- `src/backend/engine/test-backend-api.ts`
- `src/backend/engine/test-comprehensive-qa.ts`
- `src/services/repo/sharedRepo.ts`
- `docs/SNAPSlot-Final-Security-Audit.md`

The repository had many already-modified and untracked files at review start. They were not reset, cleaned, or bulk-staged.

## Database migrations

- `003_real_concurrency_engine_and_full_schema.sql`: preserves legacy schema and adds profile compatibility columns.
- `006_partner_ownership_and_privileged_rpc_lockdown.sql`: explicit ownership, venue staff assignment, RLS, field grants, and privileged-function lockdown.
- `005_user_app_state_realtime.sql` was already present in the dirty project at review start; it was included in the migration chain run.

## Test results

- **PASS — TypeScript:** `npx tsc --noEmit`.
- **PASS — API suite:** `npm run test:api`, 52/52. This runs the local in-memory API harness; it is not evidence of production persistence or concurrency.
- **PASS — QA suite:** `npm test`, 23/23. This runs local in-memory simulations, including 100 requests competing for one room; it is not a database concurrency test.
- **PASS — Production build:** `npm run build`. Vite built successfully. Warnings remain for CJS `import.meta` and the 731.5 KB main JavaScript chunk. The build's generated `.server/server.cjs` was restored to its pre-build content because it was already dirty before this run.
- **PASS — Database migrations:** migrations 001–006 applied from a clean state to a disposable local PostgreSQL 16 database with a minimal Supabase Auth compatibility schema and `supabase_realtime` publication. This did not use the existing `snapslot_a1` database or a hosted Supabase project.
- **PASS — SQL RLS regression:** `supabase/tests/006_partner_isolation.sql` verified owner isolation, venue-assigned staff isolation, no privilege from a global host role alone, and no execution access to unsafe legacy booking/SecurePass RPCs.
- **PASS — SQL constraints:** `supabase/tests/007_booking_payment_constraints.sql` verified overlapping active intervals are rejected by the PostgreSQL exclusion constraint, webhook event IDs and payment idempotency keys are unique, and failed-payment/processed-refund states can be persisted.
- **PASS — Diff whitespace:** `git diff --check`.
- **NOT TESTED — Hosted Supabase integration, actual Auth JWT/RLS behavior, two simultaneous database connections, gateway sandbox, signed gateway webhook delivery, QR redemption transaction, deployment E2E, load/performance, accessibility, and responsive device testing.**
- **NOT RUN — Lint:** no lint script is defined in `package.json`.

The SQL tests verify unique event storage and allowed payment/refund states, not a complete payment event processor. The booking overlap SQL test verifies the real database exclusion constraint; it is not a simultaneous multi-connection load test.

## Remaining blockers

1. Build a trusted database-backed booking transaction that validates caller identity, venue/resource status, availability windows, pricing, payment state, and booking expiry. Current `confirm_booking_transaction()` must remain unavailable until replaced; it currently confirms without verifying payment and assumes a fixed duration.
2. Add a real payment order flow using server-calculated booking totals, durable payment state transitions, signed webhook processing, a durable inbox, and idempotent capture/failure/refund reconciliation. Current webhook code returns 503 even for a valid signature because it has no durable inbox handler.
3. Implement check-in/check-out as database transactions that lock the booking/token, validate payment, status, booking window, venue, and authenticated assigned staff, and persist audit events. Current production route is disabled; the legacy SQL function remains revoked.
4. Map existing partners to verified owners. Migration 006 deliberately does not infer ownership from the global `partner_host` role; no real owner memberships are inserted automatically.
5. Validate migration 006 against a hosted Supabase staging project and its existing grants, extensions, publication, Auth trigger, and data before production rollout.
6. Add actual integration and concurrency tests against staging PostgreSQL, gateway sandbox webhook tests, deployment E2E, and performance/accessibility checks.

## Environment variables and gateway configuration

Names below come from `.env.example`; no real `.env` values were read.

- Supabase client: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (public client key).
- Supabase server: `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (server-only; never expose in frontend assets). `DATABASE_URL` is documented for direct PostgreSQL access but no production direct-pool transaction path was verified.
- Razorpay sandbox: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` on the server; `VITE_RAZORPAY_KEY_ID` may contain only the publishable test key.
- Configure the Razorpay dashboard webhook URL and signing secret to match the server secret, enable the events handled by the processor, and use sandbox payments only during integration verification. Production credentials must be provisioned separately through deployment secret storage after the sandbox flow passes. Do not put `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, or the service-role key in any `VITE_*` variable.

## Production deployment checklist

- [ ] Apply migrations to a backed-up staging database and verify legacy data counts and ownership mappings.
- [ ] Add explicit partner owner memberships and venue staff assignments through an audited admin process.
- [ ] Complete and test the database booking transaction, expiration worker, payment processor, durable webhook inbox, idempotency, refund reconciliation, and SecurePass audit transaction.
- [ ] Run cross-tenant, unauthorized staff, simultaneous booking, duplicate webhook, payment failure/refund, QR replay, and wrong-venue tests against the hosted staging database and payment sandbox.
- [ ] Set server-only Supabase and sandbox payment secrets in the deployment platform; confirm frontend bundles contain no server secrets.
- [ ] Verify `/api/ready` stays 503 until all durable dependencies are healthy; only enable booking/payment traffic after it reports ready with real integration checks.
- [ ] Run production build, deployment E2E, load, accessibility, and responsive UI checks; review the large JavaScript chunk warning.
- [ ] Back up production database, deploy migrations in a controlled release, monitor errors and webhook retries, and maintain a rollback plan.

## Git status

The checkout had extensive pre-existing modified and untracked work on `main`, with no Git remote or pull-request context. The verified schema migration, database tests, QA wording correction, and this report were committed locally as an isolated subset. Mixed application files remain unstaged to preserve the pre-existing user work. No remote push occurred.
