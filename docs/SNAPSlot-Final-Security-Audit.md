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
- Supabase server: `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (server-only; never expose in frontend assets). The API accesses PostgreSQL through Supabase REST/RPC; no separate direct-pool connection string is configured.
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

## Authentication and demo access follow-up

Date: 2026-11-06. This follow-up is in the working tree and is not yet committed.

- The active provider remains **Supabase Auth**. A read-only public Auth settings request previously returned signup enabled, email auth enabled, and `mailer_autoconfirm: false`; the project requires email confirmation. The SMTP sender, redirect allowlist, templates, and delivery logs are still not visible through that public endpoint.
- The current source in this checkout uses Supabase email OTP (`signInWithOtp` / `verifyOtp`); it does not use a magic-link callback for login. Email confirmation remains enabled. Hosted template and redirect configuration still require Supabase Dashboard access.
- Privileged roles are resolved by the authenticated `/api/v1/auth/me` endpoint; client-selected customer/host intent and email text are not authorization. Host registration does not grant host privileges until an authorized server-side process approves the account.
- Login offers `Use as a demo user` with a customer demo and a hotel-partner demo. Both are visibly marked as demo; these identities are local-only, do not use real credentials, and do not sync their state to Supabase. The partner demo is linked to the seeded sample property. Demo actions change only local demo state; real partner operations remain blocked in production until durable backend operations are available.
- **PASS — TypeScript:** `npx tsc --noEmit`.
- **PASS — Auth/demo regression:** `npx esbuild scripts/test-auth-access.ts --bundle --platform=node --format=cjs --alias:@=./src --outfile=/private/tmp/test-auth-access.cjs && node /private/tmp/test-auth-access.cjs`. Confirms separate demo roles and that user-controlled metadata cannot grant privileged roles.
- **PASS — API harness:** `npm run test:api`, 52/52. This is the existing local in-memory API suite, not hosted Auth/database evidence.
- **PASS — QA harness:** `npm test`, 23/23. Simulation only; database and gateway readiness remain unverified.
- **PASS — Production build:** `npm run build`; it completed with the existing CJS `import.meta` and >600 KB JavaScript chunk warnings. Generated server bundles that were already dirty were restored after the run.
- **PASS — Removed old UI path:** source search found no magic-link sign-in UI or preset fake passwords.
- **BLOCKED — Hosted password sign-in and confirmation:** The test inbox address was provided, but the direct Auth request with a localhost callback did not return within the available network window and was interrupted. Provider acceptance and email delivery are therefore **indeterminate**; check the inbox before retrying to avoid duplicate messages. The local callback is not a deployed production build. No password was requested or stored.
- For Supabase's built-in sender, the recipient must be an organization team address and default sending has low limits. See [Supabase Auth testing](https://supabase.com/docs/guides/auth/testing-auth-flows) and [Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits). Local callback URLs must be in the project's redirect allowlist; see [redirect URL configuration](https://supabase.com/docs/guides/auth/redirect-urls).
- **NOT TESTED —** Actual password login, password registration/confirmation, recovery email, session refresh, local callback completion, and two separate real accounts. SMTP credentials/configuration and Supabase dashboard access remain unavailable.
- **NOT TESTED — Local visual browser flow:** the computer-use browser is disabled in Work settings, so the login/demo pages were not visually exercised. The local Vite preview is available at `http://127.0.0.1:5173/` for the user to inspect.

### OTP and account-resume follow-up

Date: 2026-11-22. Changes are in the working tree; no commit was created.

- The current source uses Supabase email OTP (`signInWithOtp` and `verifyOtp` with `type: 'email'`). Login, registration, and the booking auth modal accept 6–10 numeric characters, so an 8-digit token is no longer truncated in the frontend. This verifies the client-side length path only.
- The public Supabase Auth settings endpoint returned HTTP 200, `external.email: true`, and `mailer_autoconfirm: false`; it did not expose the configured OTP length, SMTP delivery result, or verification rejection reason. No email was requested during this check.
- Supabase auth listener side effects are now deferred outside `onAuthStateChange`, and privileged roles are loaded from `/api/v1/auth/me` instead of `user_metadata` or email text.
- User app state is saved under a per-user local cache and the existing owner-only `user_app_state` row; logout waits for queued cloud writes, clears private arrays from the shared local snapshot, and stores a role-checked resume route. Search date/time/duration persist and checkout can fill guest details from the restored profile.
- Profile edits now use a dedicated allowlisted store action. This avoids the prior `setCurrentUser` cache merge reapplying stale fields over the newly entered name; the verified sign-in email is read-only until a verified email-change flow exists.
- **PASS — TypeScript and frontend production build:** `npx tsc --noEmit && npx vite build`. Vite completed with the existing >600 KB main chunk warning.
- **PASS — Local API harness:** `npm run test:api`, 54/54. Its OTP checks validate six/eight-digit input format; they do not call Supabase Auth.
- **PASS — Local QA harness:** `npm test`, 23/23. Booking/QR checks are local simulations, not hosted database or payment evidence.
- **BLOCKED — Actual email OTP verification:** the 8-digit token could not be verified in this environment because the private Supabase Auth logs and test inbox are unavailable. The app's present UI/API code accepts the full length, but hosted delivery and token acceptance remain unverified. Do not treat this as an end-to-end OTP pass.

### Demo, photo, and approval controls

- To enter the sample flows, open `/login` and choose **Use as a demo user**, then choose Customer demo or Hotel partner demo.
- A partner can preview a property submission at `/partner-register`; the uploaded image/document files are browser previews only and are not stored. The host dashboard's add-property route is `/host/properties/add`.
- Hotel approval controls are under **Admin → Hotel Approvals** (`/admin/hotel-approvals`). They require a real Supabase user with a server-managed admin role; no admin demo account is provided. In this checkout the admin UI actions use local state, and production admin operations are paused pending the durable database workflow.
- **BLOCKED — Persistent photo uploads:** no verified storage bucket/upload API and its storage RLS policy were available, so do not treat the current file picker as a real upload.

## Hosted database, payment, booking, SecurePass, E2E, and load phase status

- **BLOCKED — Hosted Supabase/RLS:** The public Auth settings endpoint was reachable, but no staging SQL connection or management credentials were available to inspect migrations 001–006, run customer/partner/staff/admin identities, inspect direct SQL grants, or test hosted API/RLS separately. Prior local disposable PostgreSQL migration and SQL-policy test results above remain local evidence only.
- **BLOCKED — Production booking transactions and multi-connection concurrency:** No real hosted database connection or transaction handler was available to execute two simultaneous PostgreSQL booking transactions. The 100-request local in-memory QA scenario is only a simulation; the local PostgreSQL exclusion-constraint test was not a simultaneous-connection test.
- **BLOCKED — Payment sandbox:** No Razorpay sandbox key ID, secret, or webhook signing secret was configured. No order, signed webhook, duplicate event, reconciliation, or refund was sent to a gateway.
- **BLOCKED — Database-backed SecurePass:** No hosted DB was available to verify atomic check-in/out, QR replay protection, venue-specific access, and audit persistence. The API and QA suite results above are local harness evidence only.
- **NOT TESTED — Hosted full E2E/deployment, browser device layouts, accessibility, and load/performance:** No staging deployment or controlled load target/telemetry was available; no P50/P95/P99, throughput, error-rate, CPU, memory, or connection-pool measurements are claimed.
- **Exact access needed:** staging Supabase project access with permission to read settings/logs and use isolated customer, partner, staff, and admin test identities; a staging-only database connection or SQL editor; two authorized test inboxes; Razorpay sandbox credentials and webhook configuration; and a staging deployment/load-test target. No production migrations were applied and no live payment credentials were used.

## Follow-up Git status

The password/demo integration touches application files already dirty before this follow-up (`src/App.tsx`, `src/pages/Login.tsx`, `src/pages/Register.tsx`, `src/services/authService.ts`, and the session sync component). They were not committed as whole files because doing so would include unrelated pre-existing work. The auth-profile helper, demo identities, regression test, callback/recovery page, and report remain uncommitted with that integration. No commit hash is claimed for this follow-up; no remote is configured and nothing was pushed.

## Required username and profile persistence follow-up

Date: 2026-11-22. Changes are in the working tree; no commit was created.

- Registration and booking quick-register now require a username. Profile editing also requires it and shows the saved `@username` in the profile view.
- Shared validation accepts 3–20 lowercase ASCII letters/numbers/underscores, must start with a letter, disallows consecutive/trailing underscores and reserved handles, and limits the username to four digits.
- Migration 007 backfills existing profile rows, sets `profiles.username` NOT NULL, adds a case-insensitive unique index and format check, permits authenticated users to update only their username column in addition to the existing safe profile fields, and enforces signup metadata in the auth sync trigger. Auth user updates without legacy username metadata retain the existing profile handle.
- Profile changes are persisted through the signed-in user's own RLS-protected Supabase profile row before the local account state is updated. A missing migration or duplicate username returns an error rather than reporting a successful save.
- **PASS — Username validator:** `npm run test:username`, 15 assertions covering length, allowed characters, reserved names, digit cap, normalization, and invalid forms.
- **PASS — SQL migration/trigger constraints and legacy backfill:** migration 007 plus `supabase/tests/008_username_constraints.sql` passed in a disposable local PostgreSQL database using a minimal Auth/profile compatibility schema. The test verified generated legacy handles, required signup metadata, auth user updates, duplicate rejection, and format limits. The temporary database and test role were removed after execution. This was not a run against hosted Supabase or the project's existing `snapslot_a1` database.
- **PASS — TypeScript:** `npx tsc --noEmit`.
- **PASS — Local QA harness:** `npm test`, 23/23. It remains local simulation evidence.
- **PASS — Local API harness:** `npm run test:api`, 54/54. It does not test hosted Auth or the username migration.
- **PASS — Frontend production bundle:** `npx vite build --outDir /tmp/snapslot-username-build`; build completed with the existing large JavaScript chunk warning.
- **PASS — Backend bundle compilation:** esbuild compiled `src/backend/api/router.ts` and `src/backend/server.ts` to temporary files under `/tmp`; generated tracked bundle files were not overwritten.
- **PASS — Diff check:** `git diff --check`.
- **BLOCKED — Hosted activation:** migration 007 has not been applied to staging or production. Until it is deployed, global username uniqueness and profile-row persistence are not active in the hosted database. Do not deploy the username-required frontend before applying and validating migration 007 on staging.
- The local test does not verify the complete migration chain, actual Supabase Auth error mapping, hosted RLS grants, or two independent hosted user accounts. No production data was touched.

## Profile persistence and required fields follow-up

Date: 2026-11-22. Changes are in the working tree; no commit was created.

- The account form now validates nonblank full name, unique username, phone, verified email, and city. Phone and city are validated in the store/service layer too, not only with browser `required` attributes.
- Residential address, emergency contact, and ID type are optional. Raw government ID numbers are no longer collected or shown in the profile; hotels verify physical ID at check-in.
- Migration 008 adds an owner-RLS-protected required phone check, city, address, and emergency contact fields to `profiles`, fills legacy phone/city values where available, and adds database length constraints. Profile updates now write the saved profile fields to the relational row, then keep the owner-scoped local/cloud activity snapshot current.
- Profile form drafts are not reset by background auth/cloud hydration while the user is editing. Database profile hydration now bypasses stale local profile merges. Cloud read errors no longer look like an empty account and trigger overwriting the cloud record.
- **PASS — Profile/username validation:** `npm run test:username`, 22 assertions, including required name/phone/city and phone normalization.
- **PASS — TypeScript and diff check:** `npx tsc --noEmit`, `git diff --check`.
- **PASS — Disposable PostgreSQL migration tests:** migrations 007–008, `supabase/tests/008_username_constraints.sql`, and `supabase/tests/009_profile_fields.sql` passed with legacy username/phone backfill in a temporary local database. This used a minimal Auth/profile compatibility schema, not a hosted Supabase project or the existing `snapslot_a1` database.
- **PASS — QA/API harnesses:** `npm test` 23/23 and `npm run test:api` 54/54. These remain local harness/simulation evidence, not hosted profile/RLS tests.
- **PASS — Production compilation:** `npx tsc --noEmit`, Vite production bundle to `/tmp/snapslot-profile-build`, and backend router/server esbuild bundles passed. Vite reports the existing large JavaScript chunk warning.
- **BLOCKED — Hosted rollout:** apply migrations 007 and 008 to staging in order and verify a real user's profile can save and reload before deploying the updated UI. No production changes were made.

## Profile camera and photo upload follow-up

Date: 2026-11-23. Changes are in the working tree; no commit was created.

- The Profile editor now offers **Take photo** (front-camera capture where the browser/device supports it) and **Choose photo / file** (gallery or device file picker), while retaining the preset avatars.
- Selected photos are restricted to JPEG/PNG/WEBP/AVIF and 5 MB, center-cropped to 512×512, re-encoded as JPEG to remove original metadata, previewed before save, and uploaded only when the user saves.
- Real accounts upload to the `profile-avatars` Supabase Storage bucket using a random per-upload object name under the authenticated user's own UUID folder. The database profile row is updated with the public display URL only after upload; an uploaded object is removed if the profile database update fails. Replaced owned avatar objects are cleaned up after successful save.
- The avatar bucket is public for display images only; upload and deletion policies restrict writes to the caller's own folder. Government ID scans and other sensitive documents must not be stored in this bucket. Demo accounts store the compressed preview in their existing local demo state.
- **PASS — TypeScript:** `npx tsc --noEmit`.
- **PASS — Avatar input validation:** `npm run test:profile-avatar`, 5 assertions for supported/rejected formats and the 5 MB boundary.
- **PASS — Storage migration/policy harness:** `supabase/migrations/009_profile_avatars.sql` and `supabase/tests/010_profile_avatar_storage.sql` passed in a disposable local PostgreSQL compatibility schema. It checked bucket limits, owner-scoped read/upload/delete policy definitions, allowed an owner's upload/delete, and rejected an upload into another user's folder. This is not a hosted Supabase runtime test.
- **PASS — Username/profile validation:** `npm run test:username`, 22 assertions.
- **PASS — Production frontend build:** `npx vite build --outDir /tmp/snapslot-avatar-final-build`; the build completed with the pre-existing >600 KB main chunk warning.
- **PASS — Diff check:** `git diff --check`.
- **BLOCKED — Hosted storage upload:** migration 009 has not been applied to a hosted Supabase project and no authorized browser/account upload was performed. Apply `supabase/migrations/009_profile_avatars.sql` after migrations 007–008, then verify upload, reload, and owner-only delete with a staging account before production use. Until then, real-account uploads will show a clear storage-not-enabled/session error; no hosted bucket was changed.

## Booking OTP and backend safety follow-up

Date: 2026-11-23. This local change is uncommitted; the pre-existing working tree was preserved.

- Booking holds now require an authenticated session, bind the hold to the server-verified user ID, validate duration/date/time, and reject past check-in times. A client-provided `userId` no longer controls ownership.
- Booking confirmation requires the same authenticated account that owns the hold. A different account receives 403.
- The current local/demo handler supports only pay-at-hotel reservations. A client-provided payment ID, including a forged “success” ID, is ignored; payment stays `pending`. Online payment requires a real server-verified gateway flow and remains unavailable.
- Newly confirmed local/demo bookings no longer create QR/check-in credentials. SecurePass verify/check-out routes return 503 until durable venue-authorized transactions and audit records exist. Email OTP is account authentication, not payment proof or hotel check-in proof.
- Checkout no longer displays a personal UPI payment QR or accepts a typed UTR as proof; online payment is disabled until a real gateway/webhook validates it. The local prototype permits only an authenticated account's unpaid pay-at-property reservation. The confirmation page no longer renders a fabricated booking QR or check-in PIN.
- Frontend store scanner/check-in/check-out actions now return a deferred-feature error and do not mutate booking records; the demo UI cannot bypass the disabled API routes.
- The in-memory reservation engine now issues its simulated SecurePass only when the trusted caller explicitly marks payment as verified. Local synthetic payment QA passes that flag explicitly; the user-facing booking route does not.
- Production frontend booking, booking status updates, and cash collection changes fail closed in the local store until the durable service is connected; no browser-side mutation can be treated as a production booking or payment record.
- **PASS — API regression suite:** `npm run test:api`, 57/57 after changes. This is a local router harness using explicitly marked demo identities; it does not prove hosted persistence or PostgreSQL concurrency.
- **PASS — Live local readiness check:** `GET http://localhost:5173/api/health` returned 200 with `database=degraded` and the in-memory fallback reported; `GET /api/ready` returned 503 with booking transactions, payment gateway, and webhook inbox not configured.
- **BLOCKED — Durable booking / actual payment:** Production booking routes remain fail-closed. No staging Supabase database or Razorpay sandbox credentials were available; no hosted transaction, simultaneous PostgreSQL connection, payment, or webhook was tested.
- **NOT READY — Production:** the UI still uses local/demo booking state, and no database transaction handler has been connected to the frontend booking path. Do not launch booking or payment traffic until this gap is closed and staging verification passes.
