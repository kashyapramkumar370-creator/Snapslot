# SnapSlot – System Architecture Document

## 1. Architectural Philosophy: The Modular Monolith

SnapSlot is intentionally designed as a **Modular Monolith** rather than a prematurely distributed microservice web. This guarantees:
- **ACID Transactional Guarantees**: Temporary booking holds and inventory deductions execute within atomic database transactions without the distributed transaction complexity (Saga/2PC) of microservices.
- **Strict Service Boundaries**: 14 cohesive, decoupled backend modules sharing a single authoritative data model.
- **Horizontal Scalability**: Stateless application nodes auto-scaled behind a Layer 7 load balancer.

```
                      [ High-Throughput HTTP Requests ]
                                     │
                                     ▼
                   [ Cloudflare / CloudFront CDN ]
                    ├── Static Design Assets
                    └── Optimized Photos (WebP/JPG, Max 5MB)
                                     │
                                     ▼
            [ Stateless Node.js / TypeScript App Cluster ]
             ├── Layer 7 WAF & Multi-Dimensional Rate Limiting
             ├── Circuit Breakers (Payment, SMS, Google Maps)
             ├── Exact Haversine Geolocation Engine (Km)
             └── Transactional Event Outbox Queue
                                     │
                    ┌────────────────┴────────────────┐
                    ▼                                 ▼
         [ Redis Secondary Cache ]         [ PostgreSQL Primary DB ]
         ├── Public Hotel Catalogs         ├── Final Authority on All State
         ├── Static Amenities & Cities     ├── GiST [start, end) Overlap Engine
         └── Rate-Limiting Slotted Windows ├── Btree_gist Exclusion Constraints
                                           └── Row Level Security (RLS) on 29 Tables
```

---

## 2. The 14 Independent Backend Modules

All core backend logic is partitioned into dedicated domain modules in `src/backend/modules/`:

1. **Authentication Module (`src/backend/modules/auth/`)**:
   - Manages JWT session tokens, refresh cycles, and Role-Based Access Control (RBAC: Customer, Partner Host, Partner Staff, Admin).
   - Sanitizes authentication error messages to prevent user account enumeration.
2. **Customer Module (`src/backend/modules/customer/`)**:
   - Manages customer profile lifecycle, SnapCash wallet coin loyalty ledger, and Aadhaar/Govt ID pre-clearance metadata.
3. **Partner Module (`src/backend/modules/partner/`)**:
   - Partner host onboarding, legal business verification (GSTIN/PAN), staff account assignment, and automated payout statements.
4. **Venue and Listing Module (`src/backend/modules/venue/`)**:
   - Hotel properties, silent study libraries, and gaming studios; room unit inventories, amenities, and hourly pricing tiers.
5. **Search Module (`src/backend/modules/search/`)**:
   - High-speed city, locality, and amenity filtering; geo-spatial proximity calculation; couple-friendly and budget filtering.
6. **Inventory Module (`src/backend/modules/inventory/`)**:
   - Concurrency-safe interval overlap calculations (`[start, end)`), 7-minute temporary hold acquisition, buffer management.
7. **Booking Module (`src/backend/modules/booking/`)**:
   - Enforces the strict booking state machine:
     `available` $\rightarrow$ `temporarily_held` $\rightarrow$ `payment_pending` $\rightarrow$ `confirmed` $\rightarrow$ `checked_in` $\rightarrow$ `completed` | `cancelled` | `expired` | `failed`.
8. **Pricing Module (`src/backend/modules/pricing/`)**:
   - Transparent pricing engine: duration-based hourly base rates, 12% GST calculation, ₹49 platform fee, coupons, and wallet coins.
9. **Payment Module (`src/backend/modules/payment/`)**:
   - Pluggable gateway adapter (Razorpay, UPI, Mock Gateway), raw HMAC-SHA256 webhook signature verification, and deduplication inbox.
10. **Hotel SecurePass Module (`src/backend/modules/securepass/`)**:
    - Generates 256-bit cryptographically secure opaque tokens exclusively for hotel bookings; validates venue matching; handles atomic check-in dismissal.
11. **Notification Module (`src/backend/modules/notification/`)**:
    - WhatsApp and SMS booking vouchers, front-desk arrival alerts, and transactional email receipts via background queues.
12. **Cancellation and Refund Module (`src/backend/modules/cancellation/`)**:
    - Tiered refund policy calculator ($>24\text{h}$ full cash, $6\text{h}-24\text{h}$ 50% cash + 50% coins, $<3\text{h}$ coins only); automated inventory release.
13. **Support Module (`src/backend/modules/support/`)**:
    - Customer & partner support ticketing, automated triage, priority SLA escalation for emergency check-in assistance ($<5\text{ mins}$).
14. **Audit and Monitoring Module (`src/backend/modules/audit/`)**:
    - Immutable structured audit log trail, telemetry latency tracking, slow-query detection ($>100\text{ms}$), and sensitive PII redaction.

---

## 3. Core Architectural Rules

### Final Authority Rule
The PostgreSQL database is the **SOLE AND ABSOLUTE FINAL AUTHORITY** for:
- Room availability & inventory counts
- 7-minute temporary concurrency holds
- Confirmed booking records
- Payment status transitions
- SecurePass QR token validity & check-in consumption
- Check-in and checkout timestamps

**Strict Enforcement**: Neither frontend state, local storage, browser cache, nor Redis cache may independently confirm a booking or authorize guest check-in.

### Stateless Application Layer
Application nodes hold zero critical session or booking state in server memory. All state resides in PostgreSQL and Redis, allowing nodes to be destroyed or scaled horizontally without customer interruption.

### Cache-Aside (Secondary Redis)
Redis serves strictly as a performance accelerator for public read-heavy queries (hotel catalogs, search filters, static amenities) and rate-limiting counters. Caches are invalidated immediately upon partner listing modifications. Stale cache data can never confirm a reservation.
