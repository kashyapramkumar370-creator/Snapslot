# SnapSlot – Security Architecture & OWASP ASVS v4.0.3 Compliance

## 1. Security Review Baseline

SnapSlot is designed in strict compliance with:
- **OWASP Application Security Verification Standard (ASVS v4.0.3)**
- **OWASP API Security Top 10 (2023)**
- **Digital Personal Data Protection Act (DPDP Act 2023, India)**

---

## 2. Row Level Security (RLS) on All 29 Tables

Migration `004_security_rls_and_owasp_hardening.sql` enforces mandatory RLS across all tables.

### Tenant Isolation Matrix (BOLA / IDOR Defense)

| Role | Accessible Tables | Policy Enforcement Scope |
| :--- | :--- | :--- |
| **Customer** | `profiles`, `bookings`, `payments`, `refunds`, `support_tickets` | Strictly bounded to own user ID (`auth.uid() = user_id`). Cannot view competitor or other customer records. |
| **Partner Host** | `partner_venues`, `resources`, `room_units`, `bookings`, `hotel_scan_events` | Strictly bounded to owned venues (`is_partner_owner(venue_id)`). Cross-hotel inspection is impossible. |
| **Partner Staff** | `hotel_securepass_tokens`, `hotel_scan_events`, `room_units` | Strictly bounded to assigned branch facility (`is_assigned_staff(venue_id)`). |
| **Admin** | Master tables, `audit_logs`, `incident_reports` | Privileged operations restricted to verified admin session with MFA (`is_snapslot_admin()`). |
| **Anonymous (`anon`)** | `partner_venues`, `resources` (Public catalogs only) | Direct mutation privileges revoked on all booking, payment, and token tables. |

---

## 3. Multi-Dimensional Rate Limiting & Bot Defense

Rate limiting is enforced at multiple dimensions (User ID, Client IP, and Venue ID) in `src/backend/security/trafficProtection.ts`:

- **OTP Requests**: 3 attempts / 15 minutes per phone & IP.
- **Login Attempts**: 5 attempts / 15 minutes per email & IP (Emits generic message *"Invalid email or password"* to prevent user enumeration).
- **Search Requests**: 60 requests / minute per IP.
- **Booking Hold Creation**: 10 attempts / 10 minutes per User & IP (Prevents bot hoarding of hotel inventory).
- **QR Scan Attempts**: 30 scans / minute per staff device (Prevents token guessing).
- **Refund Requests**: 3 requests / hour per customer.
- **Partner API**: 120 requests / minute per partner key.

---

## 4. Circuit Breakers for Downstream Dependencies

To prevent cascading failures, third-party integrations are wrapped in circuit breakers:
1. **Razorpay Gateway Breaker**: Tripped after 3 consecutive failures. If payment verification is unavailable, payment remains `pending` instead of falsely confirming.
2. **Notification Breaker**: Tripped after 4 failures. Booking is preserved; SMS/WhatsApp messages queue durably in the outbox.
3. **Google Maps Breaker**: Tripped after 5 failures. System falls back to stored address and manual directions without blocking search.

---

## 5. Data Privacy & PII Sanitization

- **Zero PII in QR Tokens**: QR payloads contain no customer names, phone numbers, or Aadhaar numbers.
- **Sensitive Data Redaction Filter**: Recursive logger (`StructuredLogger.sanitize`) automatically strips passwords, OTPs, full ID document numbers, raw tokens, and card details before emitting log lines.
- **30-Second Privacy Auto-Wipe**: Reception terminals automatically clear customer identity cards after 30 seconds to protect privacy on shared devices.
