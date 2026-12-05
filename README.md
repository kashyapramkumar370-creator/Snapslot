# SnapSlot — Universal Hourly Stays & Micro-Space Booking Platform

> **"Stay smarter. Pay only for the time and space you need."**

SnapSlot is a production-engineered, modular monolith platform that connects customers with flexible hourly hotel accommodation, quiet study library pods, and high-performance gaming battle stations across India.

---

## 🚀 Quick Start & Development Setup

### Prerequisites
- **Node.js**: v18.0.0 or later (v20+ recommended)
- **npm**: v9.0.0 or later
- **Supabase**: project URL and public anon key; server-only secret for API functions

### 1. Installation
```bash
# Clone the repository and install dependencies
cd REALSNAPSLOT
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env` and configure your credentials:
```bash
cp .env.example .env
```

Key environment variables:
```ini
# App Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SECRET_KEY=your-server-only-secret-key

# Razorpay Payment Gateway (Indian Payments)
VITE_RAZORPAY_KEY_ID=rzp_test_your_key_here
RAZORPAY_KEY_SECRET=your_razorpay_secret_here
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret_here

# Email and chat providers (server-only)
RESEND_API_KEY=re_your_resend_api_key
GEMINI_API_KEY=your-chat-provider-api-key
```

### 3. Database Migrations
Apply PostgreSQL database schema migrations in sequential order:
```bash
# In your PostgreSQL / Supabase SQL Editor:
1. supabase/migrations/001_initial_schema.sql
2. supabase/migrations/002_rls_and_functions.sql
3. supabase/migrations/003_real_concurrency_engine_and_full_schema.sql
4. supabase/migrations/004_security_rls_and_owasp_hardening.sql
5. supabase/migrations/005_user_app_state_realtime.sql
6. supabase/migrations/006_partner_ownership_and_privileged_rpc_lockdown.sql
7. supabase/migrations/007_unique_usernames.sql
8. supabase/migrations/008_profile_contact_fields.sql
9. supabase/migrations/009_profile_avatars.sql
```

Migration 007 backfills usernames for existing profiles and enforces a
case-insensitive unique username for new accounts: 3–20 lowercase characters,
beginning with a letter, using letters/numbers/underscores, with at most four
digits. Apply it before deploying the username-required registration and
profile forms. Run `supabase/tests/008_username_constraints.sql` against a
disposable local Supabase database after `supabase db reset`. Migration 008
persists profile city/address/emergency-contact fields under the same owner-only
profile RLS policy. Residential address and emergency contact remain optional.
Phone is required by the account/profile flow and checked on new or updated
profile rows. The corresponding field constraint test is
`supabase/tests/009_profile_fields.sql`.
Migration 009 creates a public-display-only avatar bucket with a 5 MB JPEG
limit. Authenticated users can upload or remove objects only in their own
user-ID folder. Profile photo files are cropped to 512×512 and compressed in
the browser before upload. Do not store government ID scans or other sensitive
documents in this public bucket.
Verify bucket settings and owner-scoped storage policies with
`supabase/tests/010_profile_avatar_storage.sql` after applying the migration in
a disposable local Supabase database.

### 4. Run Development Server
```bash
npm run dev
# Server boots at http://localhost:5173
```

### 5. Run Concurrency & QA Test Suite
```bash
# Execute the full 23-test mandatory QA suite (12 QR + 8 Concurrency + 3 Unit)
npx esbuild src/backend/engine/test-comprehensive-qa.ts --bundle --platform=node --outfile=dist/test-comprehensive-qa.cjs && node dist/test-comprehensive-qa.cjs

# Execute realistic capacity and load benchmark
npx esbuild src/backend/engine/test-capacity-load.ts --bundle --platform=node --outfile=dist/test-capacity-load.cjs && node dist/test-capacity-load.cjs
```

---

## 🏛️ Master Documentation Index

| Documentation File | Contents |
| :--- | :--- |
| **[`ARCHITECTURE.md`](./ARCHITECTURE.md)** | Vercel API, Supabase database/auth, booking flow, Resend email, and chat provider architecture. |
| **[`DATABASE.md`](./DATABASE.md)** | Full relational data model (29 tables), foreign keys, GiST half-open `[start, end)` intervals, exclusion constraints. |
| **[`BOOKING_ENGINE.md`](./BOOKING_ENGINE.md)** | Concurrency reservation engine, 7-minute atomic holds, 11 explicit states, late payment reconciliation. |
| **[`SECUREPASS.md`](./SECUREPASS.md)** | Hotel-only QR check-in architecture, 256-bit cryptographically secure opaque token, zero PII payload, 30s screen wipe. |
| **[`PAYMENTS.md`](./PAYMENTS.md)** | Pluggable payment gateway adapter, HMAC-SHA256 webhooks, inbox deduplication, transactional outbox. |
| **[`SECURITY.md`](./SECURITY.md)** | OWASP ASVS v4.0.3 compliance, Row Level Security (RLS) on all 29 tables, BOLA/IDOR prevention, rate limiting. |
| **[`OPERATIONS.md`](./OPERATIONS.md)** | 14 human operations workflows, cleaning turnover delays, overstay surcharges, no-shows, bag custody chains. |
| **[`TESTING.md`](./TESTING.md)** | QA strategy, capacity benchmark (1.3M RPS search, 207K RPS holds), and live execution of 23 mandatory tests. |
| **[`DEPLOYMENT.md`](./DEPLOYMENT.md)** | Staging & production deployment guide, WAL-G Point-in-Time Recovery (PITR), implementation status checklist. |

---

## 🛡️ Non-Negotiable Core Rules
1. **Hotel QR Check-in Only**: Study Zone and Gaming Zone bookings never generate QR codes; they use standard reference vouchers (`REF-STD-XXXX` / `REF-GAM-XXXX`).
2. **Zero PII in QR**: The QR code encodes only an opaque 256-bit cryptographic token or secure verification link. No name, phone, or Aadhaar is ever placed in the QR payload.
3. **Database as Final Authority**: Frontend state and browser storage never independently confirm bookings or room availability.
4. **Physical Verification Mandatory**: The QR scan verifies the booking reservation; hotel reception staff must separately verify the guest's physical government ID according to hotel policy.
