# SnapSlot – Hotel-Only SecurePass QR Architecture

## 1. Core Architectural Scope

> [!IMPORTANT]
> **HOTEL BOOKINGS EXCLUSIVE**:
> Hotel SecurePass QR tokens and express check-in workflows are generated **STRICTLY AND EXCLUSIVELY FOR CONFIRMED HOTEL STAYS**.
> 
> Study Zone and Gaming Zone reservations never generate QR codes; they operate on standard booking reference vouchers (`REF-STD-XXXX` / `REF-GAM-XXXX`) and normal host dashboard verification.

---

## 2. Cryptographic Token Lifecycle

```
[Booking Confirmed] ──► (256-bit Cryptographic Entropy) ──► Raw Opaque Token: 64 Hex Chars
                                                                    │
                 ┌──────────────────────────────────────────────────┴───────────────────┐
                 ▼                                                                      ▼
    [Customer QR Canvas]                                                    [PostgreSQL Database]
    https://snapslot.com/express-pass/verify?token=[TOKEN]                  SHA-256 Hash Stored in DB
    (ZERO Personally Identifiable Information in Payload)                   (Raw Token NEVER Stored)
```

1. **Unpredictable Entropy**: Generated using Node.js `randomBytes(32)` yielding 256 bits of cryptographically secure random entropy (64 hex characters).
2. **Zero PII Payload**: The QR code encodes only the opaque verification URL. **NO** customer name, phone number, room number, or Aadhaar is ever placed in the QR payload.
3. **Database Security**: Only the SHA-256 hash of the token is stored in the database (`hotel_securepass_tokens.token_hash`).
4. **Fresh Unique Token**: Every new hotel booking receives a fresh, distinct token. A token from a previous stay is never reused.

---

## 3. Hotel Front-Desk Reception Terminal (`PartnerScanner.tsx`)

Staff access the authenticated terminal at `/partner/scanner`:

### A. Display Duration & 30-Second Privacy Auto-Clear
Upon successful scan, the terminal displays minimal operational details:
- Guest Full Name
- Booking Reference Code
- Assigned Room Unit
- Slot Window & Duration
- Masked Token Hash (`SS-HTL-••••••••`)

**30-Second Auto-Clear Timer**: Personal information is automatically wiped from the active screen after 30 seconds. Staff on shared reception devices never retain cached guest PII.

### B. Mandatory Physical Verification Notice
The terminal prominently displays the statutory notice:
> *"Match the guest with their valid identity document according to the property's check-in policy. This QR is a single-use booking verification token, not a government identity document."*

### C. Screenshot & Anti-Replay Protection
1. **Single-Use Check-In**: The token is marked `consumed` immediately upon check-in.
2. **Duplicate Scan Rejection**: A second scan of the same QR or a screenshot returns:
   `"Already checked in. This pass cannot be reused."`
3. **Venue Isolation**: A token generated for Hotel A cannot be verified or consumed at Hotel B.
4. **Optional Mobile OTP Challenge**: Duty staff can trigger a 4-digit SMS OTP challenge to the guest's registered phone for high-risk or midnight arrivals.

### D. Check-in vs. Separate Checkout Distinction
- **Check-in**: Consumes the entry token and authorizes room key release. The entry QR is dismissed and cannot be reused.
- **Checkout**: A distinct authenticated staff action that marks the booking as `completed` and notifies housekeeping.
