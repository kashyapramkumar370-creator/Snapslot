# SNAPSlot Production Readiness Status

**Prepared:** 2026-11-23  
**Repository:** `REALSNAPSLOT`  
**Current branch / latest commit:** `main` / `3a896a9`  
**Current decision:** **NOT READY for real customer bookings or payments**

## Executive summary

SNAPSlot has a broad customer, hotel-partner, and admin product interface, an hourly/custom-duration product model, Supabase Auth integration, and a substantial PostgreSQL security and booking schema. Recent local work added required profile fields and username validation, profile persistence fixes, camera/file avatar selection, an avatar Storage migration, and regression tests.

The principal production gap is that the customer and partner interfaces are not connected to an enabled, durable booking and payment path. The PostgreSQL schema contains useful ownership and overlap protections, but the production API deliberately fails closed for durable booking/payment mutations. The visible local checkout and test suites are not evidence that a real inventory reservation or payment happened.

**Status by area:** 0 of 16 areas are verified end-to-end in a hosted production-like environment; 9 have useful code/schema foundations but need integration or hosted verification; 7 remain blocked or untested for production use. These are readiness categories, not a claim that 0% of the product has been built.

## What is already in place

- Customer, partner, and admin pages exist for discovery, booking, profile, partner inventory, and administration. The product is centered on short stays and hourly/custom-hour use.
- Supabase Auth and email OTP code paths exist. The frontend includes account registration, session restoration, and role-aware views.
- The database migrations describe users/profiles, partners and memberships, venue staff assignments, resources, booking holds, booking interval constraints, payments, webhook inbox, refunds, and SecurePass/audit records.
- Partner ownership and venue-scoped staff authorization policies/functions have been added in migrations. The client does not serve as the only intended authorization boundary.
- The API has readiness checks and deliberately returns unavailable responses when durable production dependencies are not ready. This prevents incomplete mutations from being represented as completed production transactions.
- Profile editing now validates full name, unique username, phone, and city; persists supported fields through the profile row; and preserves edits during background hydration. The profile photo flow supports camera/file selection and compressed image previews.
- Local verification completed for TypeScript, production frontend build, local API/QA suites, profile validation, and disposable PostgreSQL compatibility-schema checks for migrations 007–009. Details are in the test section below.

## Readiness matrix

| Area | Status | Current evidence / gap |
|---|---|---|
| Frontend and product surfaces | **PARTIAL** | Main customer/partner/admin pages exist. A real browser journey across devices has not been verified. |
| Authentication and sessions | **PARTIAL** | Supabase Auth code exists; real inbox delivery, OTP acceptance, rate-limit behavior, and independent account journeys still need hosted tests. Demo/local paths must remain isolated from production authorization. |
| Profile and username | **PARTIAL** | Required-field validation and local SQL tests exist. Migrations 007–008 have not been applied to hosted staging. |
| Partner ownership / RLS | **PARTIAL** | Ownership model and SQL policies/tests are in the repo. Hosted tests with separate customer, partner, staff, and admin identities have not run. |
| Staff assignment | **PARTIAL** | Venue assignment schema/functions exist. Real API and direct-database isolation checks remain unverified. |
| Availability and overlap rules | **PARTIAL** | PostgreSQL GiST/range constraints are drafted for hourly inventory. The production booking path does not call them; buffer/timezone edges need transaction tests. |
| Booking holds and confirmation | **BLOCKED** | Production booking mutations return unavailable; the API/store still contains in-memory paths. A DB transaction must own hold, price snapshot, expiry, confirmation, cancellation, and idempotency. |
| Concurrent booking safety | **BLOCKED** | The local QA suite simulates concurrency. Two simultaneous PostgreSQL connections have not been used against the actual transaction path. |
| Payment order and capture | **BLOCKED** | Payment-order creation is disabled. Never accept a typed UTR or browser redirect as proof of payment. |
| Webhooks, retries, refunds | **BLOCKED** | Signature verification code exists, but durable inbox processing, duplicate-event handling, reconciliation, and gateway refund processing are not enabled. |
| SecurePass and hotel access | **PARTIAL** | UI/schema and local QR tests exist. Production atomic redemption, staff/venue authorization, replay protection, and audit persistence are not verified; the unsafe legacy RPC remains revoked. |
| Partner/admin operations | **PARTIAL** | Management screens exist; durable approval, inventory, payout, dispute, and staff workflows need enabled server/database operations. |
| Photo/file storage | **PARTIAL** | Profile avatar upload code and migration 009 exist. The local storage-policy harness passed; hosted bucket rollout is pending. Property/room upload paths also need durable Storage integration. |
| Notifications and scheduled jobs | **BLOCKED** | No verified durable queue/worker for hold expiration, reminders, checkout/no-show transitions, or hotel alerts. |
| Automated QA and build | **PARTIAL** | Local checks pass, but browser E2E and real provider/database integrations remain untested. |
| Performance, operations, release | **BLOCKED** | No staging load measurements, production monitoring/alerts, backup/restore drill, or tested rollback/canary release. |

## Work required before production

### P0 — Make booking authoritative and durable

1. Decide and document the inventory scope: hourly/custom-duration only, or hourly plus overnight stays. The current schema is primarily hourly; if overnight stays are required, add a separate nightly inventory/rate-plan model instead of mixing nightly semantics into hourly resources.
2. Connect search availability and checkout to the database-backed API. The server must load inventory and rates, calculate the final price, and ignore client-supplied totals/discounts.
3. Implement one atomic booking transaction: validate active resource and operating hours, apply buffer/timezone rules, reserve a short-lived hold, snapshot the price, bind an idempotency key, and write status history/outbox records.
4. Prevent overlaps with the database exclusion/locking strategy, and prove it with two or more simultaneous PostgreSQL connections. Cover expired holds, retries, transaction rollbacks, cancellation, and late payment.
5. Generate public booking references with cryptographic randomness and a database unique constraint/retry. Keep internal UUIDs separate and never use sequential public IDs.
6. Add and verify a scheduler/worker that releases expired holds and handles payment timeout/recovery. Do not rely on a customer browser countdown to release inventory.

### P0 — Complete payment integrity

1. Configure a **sandbox** gateway account and server-only credentials; no live credentials or real-money payment during testing.
2. Create gateway orders only from the server's locked price snapshot and booking ID.
3. Persist provider events durably before acknowledging a webhook. Verify signatures over the raw request body, provider event ID, order/booking association, amount, and currency.
4. Process webhook events idempotently under database transactions; cover success, failure, pending, duplicate delivery, refund, late payment after hold expiry, and reconciliation.
5. Change customer UI status only from verified API/database state. Pay-at-hotel stays unpaid until an authorized staff collection event exists.

### P0 — Verify access control against staging

1. Back up staging and apply migrations in order. The current working tree includes migrations 007–009, but they are not deployed to a hosted project. Use a staging project only; production migration requires a separate approved backup/release process.
2. Test direct Supabase SQL/API access separately with isolated customer, two partner, venue staff, and admin users. Check profiles, venues, resources, bookings, payments, webhook records, and legacy tables.
3. Implement database-backed SecurePass redemption: owner booking, confirmed/payment state, venue and assigned staff scope, time window, cryptographic token, atomic one-use consumption, check-in/out state machine, and audit log. Keep the unsafe legacy PIN RPC revoked.
4. Remove sensitive QR/PIN/guest data from generic local/cloud snapshots and admin inspection/copy surfaces. Define retention and access logging for personal and financial data.

### P1 — Finish real product operations

- Persist hotel/room photos in owner-scoped Storage buckets with file-size/type checks and explicit public/private rules. Apply migration 009 for avatars and test it on staging; it does not enable property-photo uploads by itself.
- Make hotel approval, staff assignments, prices, blocked inventory, bookings, cancellations, commissions, disputes, and payouts durable server operations.
- Add a durable notification outbox/worker for confirmations, reminders, hotel alerts, checkout, and no-show handling. Use a verified email provider configuration; SMS/WhatsApp may carry usage cost and should not be enabled without selecting a provider and budget.
- Define cancellation/refund, GST/fee, pay-at-hotel, payout, no-show, and dispute policies in the product and server state machine. Do not collect partner bank/tax data until access, masking, encryption/tokenization, and retention are defined.
- Verify whether any overnight OYO-style inventory is in scope. If yes, add daily inventory/rate plans, minimum stay, closed-to-arrival/departure, and per-date holds as a distinct model.

### P1 — Prove user experience and operations

- Run customer and partner E2E journeys in staging, including failure/retry paths and two separate email accounts.
- Verify desktop/tablet/mobile UI, keyboard/accessibility, image loading, navigation, browser console, and API outage recovery.
- Load-test realistic synthetic staging data for search, availability, booking, and webhook processing. Record P50/P95/P99 latency, throughput, error rate, CPU/memory, and database connections. The current local benchmark is not a substitute for these measurements.
- Configure server-only secrets, CORS/redirect allowlists, rate limits/bot controls, structured monitoring and alerts. Keep `/api/ready` unavailable until database transactions and payment/webhook dependencies are actually healthy.
- Test backup restore and rollback; deploy with a small canary and monitor before opening traffic.

## Local checks completed (not hosted production evidence)

| Check | Result | Scope and limits |
|---|---|---|
| `npx tsc --noEmit` | **PASS** | TypeScript check on current working tree. |
| `npm run test:username` | **PASS** | 22 username/profile validation assertions. |
| `npm run test:profile-avatar` | **PASS** | 5 file-type/size validation assertions. |
| `npm test` | **PASS, 23/23** | Local QA harness; booking concurrency and QR cases are simulations. |
| `npm run test:api` | **PASS, 54/54** | Local API harness; production dependencies correctly report unavailable. Not hosted API proof. |
| `npx vite build --outDir /tmp/snapslot-avatar-final-build-3` | **PASS with warning** | Production frontend bundle built; main JavaScript chunk is about 755 KB and exceeds the configured 600 KB warning threshold. |
| Migrations 007–008 plus SQL tests 008–009 | **PASS locally** | Disposable PostgreSQL compatibility schema; not full Supabase reset or hosted staging. |
| Migration 009 plus SQL test 010 | **PASS locally** | Disposable Storage compatibility schema; owner-folder policy checks passed, not a hosted Supabase upload. |
| Hosted Supabase/auth/payment/E2E/load | **NOT TESTED / BLOCKED** | No staging database identity test, sandbox gateway, deployed E2E target, or load telemetry was available. |

## Exact blockers and required access

- Staging Supabase project/SQL-editor access and permission to use isolated test users. Apply and test migrations 001–009 on staging; verify backup/restore first.
- Razorpay (or chosen gateway) sandbox key ID, sandbox secret, webhook signing secret, and configured staging webhook URL. Store these as server-only deployment environment variables, never `VITE_*` variables.
- Email provider/dashboard access and two authorized test inboxes to verify delivery, OTP acceptance, redirects, resend limits, and independent sessions.
- A staging deployment with safe synthetic data plus logs/metrics/load-test access.
- A product decision on hourly-only versus hourly + overnight hotel inventory, and approved cancellation/payment/payout rules.

## Current repository handling

The working tree contains many modified and untracked files from earlier work, including the recent auth, profile, avatar, backend, and migration changes. The latest commit is `3a896a9`; no remote is configured in this checkout. **No changes from this status-report task were committed or pushed.** Preserve this working tree; do not reset or clean it. No hosted database or live payment was modified.

## Production decision

**Do not announce production readiness and do not accept real bookings/payments yet.** First complete the P0 booking, payment, and hosted authorization work, then prove the customer and partner journeys against staging. The current evidence supports “feature-rich local prototype with substantial security/schema foundations,” not “verified production booking platform.”
