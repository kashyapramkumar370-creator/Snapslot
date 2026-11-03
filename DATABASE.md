# SnapSlot – Database Architecture & Data Model

## 1. Database Philosophy & Technology Stack

- **RDBMS Engine**: PostgreSQL 14+ (or Supabase managed PostgreSQL).
- **Core Extensions**:
  - `uuid-ossp`: Generation of non-enumerable UUIDv4 primary keys.
  - `btree_gist`: Enables multi-column GiST exclusion constraints pairing UUIDs with `TSTZRANGE` time intervals.
- **Monetary Precision**: All currencies are represented in exact integer **PAISE** ($1\text{ INR} = 100\text{ Paise}$) to eliminate floating-point arithmetic rounding errors.
- **Timezone Awareness**: All timestamps are stored as `TIMESTAMPTZ` with the venue's timezone preserved (default `Asia/Kolkata`).
- **Half-Open Intervals**: All time ranges are stored and queried using half-open intervals:
  $$\text{Interval} = [\text{start\_time}, \text{end\_time})$$
  A reservation ending at 14:00 and another beginning at 14:00 do not overlap mathematically.

---

## 2. Relational Schema Summary (29 Tables)

The complete schema is maintained across version-controlled migrations in `supabase/migrations/`:

### Core Domain Tables

```
                    ┌────────────────────────┐
                    │        partners        │
                    └───────────┬────────────┘
                                │ 1:N
                    ┌───────────▼────────────┐
                    │     partner_venues     │
                    └───────────┬────────────┘
                                │ 1:N
         ┌──────────────────────┼──────────────────────┐
         │ 1:N                  │ 1:N                  │ 1:N
┌────────▼────────┐    ┌────────▼────────┐    ┌────────▼────────┐
│  partner_staff  │    │ venue_branches  │    │    resources    │
└─────────────────┘    └─────────────────┘    └────────┬────────┘
                                                       │ 1:N
                                              ┌────────▼────────┐
                                              │   room_units    │
                                              └────────┬────────┘
                                                       │ 1:N
 ┌─────────────────────────────────────────────────────┼──────────────────────┐
 │ 1:N                                                 │ 1:N                  │ 1:N
┌▼────────────────┐                           ┌────────▼────────┐    ┌────────▼────────┐
│  booking_holds  │                           │booking_resources│    │inventory_blocks │
└─────────────────┘                           └────────▲────────┘    └─────────────────┘
                                                       │ N:1
                                              ┌────────┴────────┐
                                              │    bookings     │
                                              └────────┬────────┘
                                                       │ 1:1
                                              ┌────────▼────────┐
                                              │hotel_securepass_│
                                              │     tokens      │
                                              └─────────────────┘
```

1. **`users`**: Master user identity records, password hashes, soft-delete timestamp (`deleted_at`).
2. **`profiles`**: User metadata, full name, phone number, wallet coin balance, Aadhaar verification hash.
3. **`user_roles`**: Role mappings (`customer`, `partner_host`, `partner_staff`, `admin`) and JSONB permissions.
4. **`partners`**: Partner business legal entities, trade names, GSTIN, PAN, bank IFSC, and KYC verification status.
5. **`partner_venues`**: Physical properties (Hotels, Study Libraries, Gaming Studios), coordinates, turnover cleanup buffer.
6. **`venue_branches`**: Multi-location branch mappings under a primary partner venue.
7. **`partner_staff`**: Front-desk duty staff and managers mapped to specific partner venues.
8. **`resources`**: Bookable categories (e.g. "Deluxe Double Room", "Focus Pod A", "RTX 4080 Rig") with hourly rates in paise.
9. **`resource_types`**: Resource categorization (`hotel_room`, `study_desk`, `gaming_rig`).
10. **`resource_amenities`**: Mappings for Wi-Fi, air conditioning, dual monitors, PS5, etc.
11. **`room_units`**: Concrete physical units ("Room 101", "Pod 4", "Rig #12") enabling pool allocation and physical locking.
12. **`resource_availability`**: Regular operating schedules and day-of-week open/close hours.
13. **`inventory_blocks`**: Operational shutdowns, renovations, and partner maintenance blocks.
14. **`booking_holds`**: Temporary 7-minute concurrency holds with half-open `hold_interval TSTZRANGE`.
15. **`bookings`**: Authoritative master bookings table with non-enumerable `booking_code`, status, prices in paise.
16. **`booking_resources`**: Concrete unit reservation intervals with kernel-level GiST exclusion constraints.
17. **`booking_price_snapshots`**: Immutable historical pricing snapshots (Base rate, GST paise, Platform fee paise, Discounts).
18. **`booking_status_history`**: Audit trail of status transitions with actor IDs and change reasons.
19. **`payments`**: Gateway transactions (Razorpay order ID, payment ID, amount in paise, status).
20. **`payment_webhook_inbox`**: Deduplicated gateway webhook events preventing replay attacks.
21. **`refunds`**: Detailed refund records, policy tiers, gateway refund IDs, and wallet coin compensations.
22. **`hotel_securepass_tokens`**: 256-bit opaque tokens, SHA-256 hash, single-use check-in dismissal state.
23. **`hotel_scan_events`**: Immutable ledger of all reception scan attempts with timestamps and staff IDs.
24. **`notification_outbox`**: Transactional outbox for SMS, WhatsApp, and email dispatches.
25. **`notification_logs`**: Confirmed notification delivery records with gateway message IDs.
26. **`support_tickets`**: Customer and host support issues with SLA priority routing.
27. **`incident_reports`**: Concurrency collision averted records, gate check alerts, dispute logs.
28. **`audit_logs`**: System-wide administrative audit trail.
29. **`idempotency_records`**: Idempotency keys, request fingerprints, and cached response payloads.

---

## 3. Kernel-Level Double-Booking Exclusion Constraint

To eliminate double-booking at the database engine level, the following constraint is enforced in Migration `003`:

```sql
-- PostgreSQL Kernel Level Double-Booking Prohibitor
ALTER TABLE booking_resources ADD CONSTRAINT exclude_overlapping_active_reservations
  EXCLUDE USING gist (
    room_unit_id WITH =,
    reservation_interval WITH &&
  )
  WHERE (status IN ('held', 'confirmed', 'checked_in'));
```

### Constraint Behavior
1. If Transaction 1 holds or confirms a reservation for `Room 101` from `[10:00, 14:00)`.
2. A simultaneous Transaction 2 attempting to hold or confirm `Room 101` from `[12:00, 16:00)` is immediately aborted by PostgreSQL with error code `23P01 (Exclusion Violation)`.
3. Application code catches `23P01` and returns a clean, user-friendly conflict response without data corruption.
