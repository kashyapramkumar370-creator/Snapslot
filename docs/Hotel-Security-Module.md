# SNAPSlot Hotel Security Module

The `/security` workspace uses the same Supabase Auth session as the customer and partner app. Its data is stored in the separate `hotel_security` PostgreSQL schema and protected by hotel-scoped RLS. Passkey credentials are managed by Supabase Auth; this project never receives or stores fingerprint/Face ID data.

## Supabase passkey setup

1. In the Supabase Dashboard, open **Authentication → Passkeys**, enable passkey authentication, and set a stable relying-party display name, relying-party ID, and allowed origins. Use the deployed app's HTTPS origin and `localhost` during development. Do not change the RP ID after users enroll because existing credentials are bound to it.
2. In **Authentication → URL Configuration**, set the app Site URL and allow `/auth/callback` for local and deployed origins. Keep the email confirmation template configured to deliver the Supabase verification link.
3. The frontend uses the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` values. The service-role key must never be exposed to the browser.
4. Apply `supabase/migrations/007_hotel_security_supabase_auth.sql` to the intended non-production database and expose `hotel_security` in **Project Settings → API → Exposed schemas**. The module uses the shared Supabase Auth client and `auth.uid()` in its RLS policies.

## Account and passkey enrollment

Supabase Auth requires a confirmed, non-anonymous user session before registering a passkey. Therefore, first-time signup sends a one-time email verification link, then the callback page presents a user-initiated **Register fingerprint / passkey** button. Returning users use **Sign in with fingerprint**; Supabase's discoverable passkey prompt chooses the account, so it does not need the email field. The API does not support passing WebAuthn options to `signUp()` itself.

Passkey support is experimental in the current Supabase JavaScript client and requires version 2.105.0 or later plus client opt-in. The app opts in when creating its existing client. Use the supported version pinned in the package manifest and keep the RP origin configuration in sync with the actual deployment host.

## Hotel and manager provisioning

New Supabase users create only an unassigned `security_guard` profile. A trusted database administrator bootstraps the first manager for an existing SnapSlot hotel in the Supabase SQL editor, replacing the UUIDs with verified values:

```sql
UPDATE hotel_security.profiles
SET role = 'manager', hotel_id = 'EXISTING_HOTEL_UUID', updated_at = now()
WHERE id = 'SUPABASE_AUTH_USER_UUID' AND role = 'security_guard' AND hotel_id IS NULL;
```

The manager dashboard can then assign an unassigned guard by Supabase Auth user UUID. The database function checks the active manager and limits assignment to that manager's hotel. Manager roles are never self-assigned by browser clients.

## Access behavior

- Guards can create visitor and incident records only for their assigned hotel. Their screen contains only those forms; they cannot list security history or visitor rows.
- Managers can view logs and visitors only for their own hotel, assign guards, and record visitor checkout.
- Security events are append-only. Visitor identity/check-in fields are immutable, checkout can be recorded once, and check-in/check-out audit entries are created in the same database transaction.
- Hotel manager provisioning and role changes require a trusted database administrator workflow.

## Verification

After setup, use separate Supabase Auth accounts to verify that an unassigned guard cannot write, Guard A cannot read or write Hotel B records, and Manager A can only view and manage its hotel. Verify registration and sign-in on every supported target browser at the configured origin. This code has not been tested against the hosted Supabase project or with real test inboxes unless those checks are run separately.
