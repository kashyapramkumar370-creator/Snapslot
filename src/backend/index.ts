/**
 * SNAPSLOT MODULAR MONOLITH BACKEND
 * 
 * Scalable architecture organizing backend logic into 14 independent,
 * cohesive modules with distinct service boundaries:
 * 
 * 1.  authModule           - Authentication, JWT, RBAC
 * 2.  customerModule       - Profile, Wallet Coins, KYC
 * 3.  partnerModule        - Host Onboarding, Staff, Payouts
 * 4.  venueModule          - Hotel & Space Listings, Rooms, Rates
 * 5.  searchModule         - Search, Locality Filters, Geolocation
 * 6.  inventoryModule      - Time-slot Overlap Math, Concurrency Holds
 * 7.  bookingModule        - Booking State Machine & Codes
 * 8.  pricingModule        - Tiered Rates, GST, Coupons, Coins
 * 9.  paymentModule        - Razorpay Gateway, Idempotency, Webhooks
 * 10. hotelSecurePassModule- Hotel Single-Use QR, Check-in Dismissal
 * 11. notificationModule   - WhatsApp/SMS Vouchers, Invoices
 * 12. cancellationModule   - Tiered Refunds, Coin Goodwill
 * 13. supportModule        - Tickets, Automated Triage, Escalation
 * 14. auditModule          - Immutable Audit Trail, APM Telemetry
 * 
 * CORE ARCHITECTURAL RULE:
 * The PostgreSQL primary database is the FINAL AND SOLE AUTHORITY for:
 * - Room availability & Inventory
 * - Temporary holds
 * - Confirmed bookings
 * - Payment status
 * - QR validity & dismissal
 * - Check-in and check-out timestamps
 * 
 * Neither frontend state, local storage, browser cache, nor Redis cache
 * may independently confirm a booking.
 */

export * from './db';
export * from './cache/redis';
export * from './queue/jobQueue';
export * from './storage/objectStorage';
export * from './monitoring/telemetry';

export * from './modules/auth';
export * from './modules/customer';
export * from './modules/partner';
export * from './modules/venue';
export * from './modules/search';
export * from './modules/inventory';
export * from './modules/booking';
export * from './modules/pricing';
export * from './modules/payment';
export * from './modules/securepass';
export * from './modules/notification';
export * from './modules/cancellation';
export * from './modules/support';
export * from './modules/audit';
export * from './modules/payment/paymentAdapter';
export * from './modules/search/geolocationSearch';
export * from './engine/concurrencyReservationEngine';
