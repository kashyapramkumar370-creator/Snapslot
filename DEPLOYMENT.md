# SnapSlot – Staging & Production Deployment Playbook

## 1. Deployment Architecture

SnapSlot operates on a modern staging-to-production pipeline:
- **Frontend**: Single-Page Application (React 18 + Vite + Tailwind CSS) deployed to Global CDN edge (Netlify / Vercel / Cloudflare Pages).
- **Backend**: Stateless Node.js / TypeScript modular monolith deployed to auto-scaling container instances (AWS ECS Fargate / Railway / Render).
- **Database**: PostgreSQL 14+ with `btree_gist` and `uuid-ossp` on managed RDS or Supabase Pro with connection pooler (`pg_bouncer`).
- **Cache**: Redis Cluster (ElastiCache / Upstash Redis) for public catalog caching and rate limiting.
- **Object Storage**: S3 / Cloudflare R2 bucket with custom CDN domain (`cdn.snapslot.com`).

---

## 2. Environment Variables Configuration

Copy `.env.example` to your deployment environment manager (do not commit `.env` with actual secrets):

```ini
# Application URLs
VITE_APP_URL=https://snapslot.com
VITE_API_BASE_URL=https://api.snapslot.com

# PostgreSQL / Supabase Connection
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... # SERVER-ONLY, NEVER EXPOSE IN CLIENT

# Redis Cache & Rate Limiting
REDIS_URL=rediss://default:token@your-redis-cluster.upstash.io:6379

# Razorpay Indian Payment Gateway
VITE_RAZORPAY_KEY_ID=rzp_live_your_actual_key_here
RAZORPAY_KEY_SECRET=your_live_key_secret_here
RAZORPAY_WEBHOOK_SECRET=your_whsec_secret_here

# Object Storage (S3 / Cloudflare R2)
AWS_ACCESS_KEY_ID=your_s3_key_id
AWS_SECRET_ACCESS_KEY=your_s3_secret_key
AWS_REGION=ap-south-1
S3_BUCKET_NAME=snapslot-production-assets
CDN_BASE_URL=https://cdn.snapslot.com
```

---

## 3. Database Migration Deployment Workflow

All database migrations must be applied sequentially via staging before promoting to production:

```bash
# 1. Staging Migration Verification
psql $STAGING_DATABASE_URL -f supabase/migrations/001_initial_schema.sql
psql $STAGING_DATABASE_URL -f supabase/migrations/002_rls_and_functions.sql
psql $STAGING_DATABASE_URL -f supabase/migrations/003_real_concurrency_engine_and_full_schema.sql
psql $STAGING_DATABASE_URL -f supabase/migrations/004_security_rls_and_owasp_hardening.sql

# 2. Run Comprehensive Automated QA on Staging
npm run test:qa

# 3. Production Migration Promotion (Zero-Downtime)
psql $PRODUCTION_DATABASE_URL -f supabase/migrations/003_real_concurrency_engine_and_full_schema.sql
psql $PRODUCTION_DATABASE_URL -f supabase/migrations/004_security_rls_and_owasp_hardening.sql
```

---

## 4. Disaster Recovery & Backup Restoration (PITR)

- **Continuous WAL Archiving**: Managed via WAL-G to multi-region S3 storage.
- **Point-in-Time Recovery Drill**:
  1. Spin up an isolated staging database instance.
  2. Restore base snapshot from S3.
  3. Replay WAL logs to target recovery timestamp:
     `recovery_target_time = '2026-11-03 09:15:00+05:30'`
  4. Execute automated schema and data integrity verification script.
  5. Confirm checksum parity before closing restoration ticket.

---

## 5. Master Implementation Status Checklist

| Feature / Component | Status | Category / Action Required |
| :--- | :---: | :--- |
| **Modular Monolith Core (14 Modules)** | ✅ Complete | **Fully Implemented** |
| **Kernel Concurrency Engine (GiST Exclusion)**| ✅ Complete | **Fully Implemented** (Verified via 100-request load test) |
| **7-Minute Atomic Holds & 11 Explicit States** | ✅ Complete | **Fully Implemented** |
| **Late Payment Arrival Reconciliation** | ✅ Complete | **Fully Implemented** (Averts double booking, triggers refund) |
| **Capacity-Based Pool Inventory (Luggage/Groups)**| ✅ Complete | **Fully Implemented** (Strict bounds enforced) |
| **Server-Side Idempotency Engine** | ✅ Complete | **Fully Implemented** (Key & payload fingerprinting) |
| **Hotel-Only SecurePass 256-bit Opaque QR** | ✅ Complete | **Fully Implemented** (Zero PII payload, 30s screen wipe) |
| **Study & Gaming Zero-QR Policy** | ✅ Complete | **Fully Implemented** (Standard vouchers only) |
| **Front-Desk Check-in vs Separate Checkout** | ✅ Complete | **Fully Implemented** (One-time check-in, separate checkout) |
| **Row Level Security (RLS) on 29 Tables** | ✅ Complete | **Fully Implemented** (Migration `004`) |
| **Multi-Dimensional Rate Limiting** | ✅ Complete | **Fully Implemented** (OTP, Login, Search, Holds, Scans) |
| **Circuit Breakers & Graceful Degradation** | ✅ Complete | **Fully Implemented** (Payment, Notification, Maps) |
| **Haversine Geolocation Search Engine** | ✅ Complete | **Fully Implemented** (Real distances, zero fake math) |
| **Razorpay Production Payment Gateway** | 🟡 Boundary Ready | **Awaiting Live Credentials** (Uses labeled demo adapter until credentials connected) |
| **SMS / WhatsApp Gateway (Twilio/Gupshup)** | 🟡 Boundary Ready | **Awaiting Live Credentials** (Transactional outbox active) |
| **Third-Party Security Penetration Testing** | 🔍 Scheduled | **Requires External Audit** (OWASP ASVS baseline completed) |
| **Physical Hotel Onboarding & Quality Checks** | 👥 Human Ops | **Requires Human Operational Setup** (See `OPERATIONS.md`) |
| **Hotel Partner Legal Agreements** | 👥 Human Ops | **Requires Human Operational Setup** (See `OPERATIONS.md`) |
