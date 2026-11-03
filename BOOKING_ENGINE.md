# SnapSlot – Booking & Concurrency Reservation Engine

## 1. Core Business Rule

$$\text{ONE RESOURCE} + \text{OVERLAPPING ACTIVE TIME SLOT} = \text{ONLY ONE VALID RESERVATION}$$

The reservation engine guarantees that under any volume of concurrent traffic, no two guests can ever hold or confirm overlapping reservations for the same physical unit or capacity slot.

---

## 2. The 7-Minute Atomic Hold Lifecycle

When a customer proceeds to checkout, the engine executes `acquire_booking_hold` against PostgreSQL:

```
[Available] ──► (acquire_booking_hold) ──► [Temporarily Held (7m)] ──► (confirmBooking) ──► [Confirmed]
                                                     │                                            │
                                                     ▼ (TTL Expiry / Timeout)                     ▼ (Front Desk Scan)
                                                 [Expired]                                  [Checked In]
                                                     │                                            │
                                                     ▼ (Late Payment Arrival)                     ▼ (Staff Checkout)
                                          [Reconciliation / Refund]                          [Completed]
```

### The 11 Explicit States
1. `available`: Open for customer booking.
2. `temporarily_held`: Locked by a customer for checkout (7-minute TTL).
3. `payment_pending`: Gateway payment intent created, awaiting gateway webhook/callback.
4. `confirmed`: Payment captured, room assigned, single-use Hotel SecurePass issued.
5. `checked_in`: Single-use QR token verified and dismissed at reception, key released.
6. `completed`: Guest checked out by hotel staff; room flagged for housekeeping turnover.
7. `cancelled`: Guest or partner cancelled prior to stay; refund processed according to policy.
8. `expired`: Hold exceeded 7 minutes without payment; room returned to available pool.
9. `failed`: Payment capture failed or rejected by issuing bank.
10. `blocked`: Reserved for partner maintenance, deep cleaning, or offline booking.
11. `maintenance`: Physical hardware, AC, or electrical repair outage.

---

## 3. Dual Expiry Verification

To prevent race conditions, hold expiration does not depend solely on a background cron cleaner:
1. **Background Worker**: Sweeps stale holds periodically.
2. **Transaction-Level Verification**: Every `acquire_booking_hold` and `confirmBooking` transaction atomically verifies the `expires_at` timestamp. If expired, the hold is marked `expired` within the same transaction, freeing the unit immediately for new requests.

---

## 4. Late Payment Arrival Reconciliation (Scenario E)

If a customer's payment takes longer than 7 minutes:
1. The temporary hold expires, and another customer reserves the room.
2. The original payment gateway later reports a successful capture.
3. **The Engine's Guarantee**: An overlapping confirmed booking is **NEVER** created.
4. **Automated Recovery**:
   - The engine checks if the room unit is still vacant.
   - If vacant $\rightarrow$ atomically confirms the booking.
   - If occupied $\rightarrow$ routes the transaction to `reconciliation_required`, logs an incident report, notifies the customer, and triggers an automated 100% gateway refund.

---

## 5. Capacity-Based Inventory Allocation (Pools)

For multi-unit categories (e.g. 5 Deluxe Rooms) or luggage storage (10 suitcase slots):
- Each room is represented as a concrete `room_unit` ("Room 101", "Room 102").
- Allocation executes using `SELECT ... FOR UPDATE SKIP LOCKED` on the physical units table.
- Storage capacity tracks allocated intervals atomically; if 8 units are active, an incoming request for 4 units is immediately rejected with:
  `"Insufficient capacity: requested 4 units, but only 2 available."`

---

## 6. Server-Side Idempotency

All booking creation and payment capture endpoints enforce idempotency:
- **Idempotency Key**: Provided via request header `Idempotency-Key: idemp_[uuid]`.
- **Payload Fingerprint**: SHA-256 hash of the request body.
- **Rules**:
  1. Identical key + identical payload $\rightarrow$ returns cached successful response.
  2. Identical key + in-progress operation $\rightarrow$ returns concurrent request warning.
  3. Identical key + conflicting payload $\rightarrow$ throws `IdempotencyPayloadMismatchError` to prevent fraudulent payload hijacking.
