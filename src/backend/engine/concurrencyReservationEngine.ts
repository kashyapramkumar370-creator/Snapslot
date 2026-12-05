/**
 * SNAPSLOT CONCURRENCY-SAFE RESERVATION & SECUREPASS ENGINE
 * 
 * CORE RESPONSIBILITIES:
 * 1. Business Rule: ONE RESOURCE + OVERLAPPING ACTIVE TIME SLOT = ONLY ONE RESERVATION.
 * 2. Half-Open Interval Math: [start_time, end_time)
 * 3. 7-Minute Configurable Atomic Holds with explicit lifecycle states.
 * 4. Dual Hold Expiry: Background worker + Verification on booking transaction itself.
 * 5. Late Payment Arrival Reconciliation (if hold expired & slot rebooked).
 * 6. Capacity-Based Inventory Allocation (e.g. storage / multi-unit pools).
 * 7. Server-Side Idempotency with payload fingerprinting and collision rejection.
 * 8. Partner Manual Availability Blocking (prohibiting silent overwrite of customer stays).
 * 9. Hotel-Only SecurePass QR:
 *    - 256-bit cryptographically secure opaque token
 *    - Zero PII in QR payload (stored as SHA-256 hash in DB)
 *    - Check-in window enforcement
 *    - Atomic one-time check-in (prevents dual-staff scan collision)
 *    - Separate checkout workflow transitioning to Completed
 */

import { createHash, randomBytes } from 'crypto';

export type ResourceLifecycleState = 
  | 'available'
  | 'temporarily_held'
  | 'payment_pending'
  | 'confirmed'
  | 'checked_in'
  | 'completed'
  | 'cancelled'
  | 'expired'
  | 'failed'
  | 'blocked'
  | 'maintenance';

export interface TimeInterval {
  start: Date;
  end: Date;
}

export interface UnitReservationRequest {
  resourceId: string;
  userId: string;
  startTime: Date;
  endTime: Date;
  holdDurationMinutes?: number; // Configurable, defaults to 7 minutes
  idempotencyKey?: string;
  payloadFingerprint?: string;
}

export interface ReservationHoldResult {
  success: boolean;
  holdId?: string;
  assignedUnitId?: string;
  unitNumber?: string;
  expiresAt?: Date;
  state: ResourceLifecycleState;
  error?: string;
  conflictAverted?: boolean;
}

export interface BookingConfirmationRequest {
  holdId: string;
  bookingCode: string;
  paymentId: string;
  paymentAmountPaise?: number;
  /** Set only by a trusted server-side gateway verification path. */
  paymentVerified?: boolean;
  guestName: string;
  guestPhone: string;
  checkinPin: string;
  idempotencyKey?: string;
}

export interface BookingConfirmationResult {
  success: boolean;
  bookingId?: string;
  bookingCode?: string;
  qrOpaqueToken?: string;
  qrToken?: string;
  qrDisplayUrl?: string;
  state: ResourceLifecycleState;
  reconciliationRequired?: boolean;
  error?: string;
}

export interface CapacityPool {
  resourceId: string;
  totalCapacity: number;
  allocatedIntervals: Array<{ id: string; units: number; interval: TimeInterval; status: ResourceLifecycleState }>;
}

export interface IdempotencyRecord {
  key: string;
  payloadHash: string;
  status: 'in_progress' | 'completed' | 'failed';
  responsePayload?: any;
  createdAt: Date;
  expiresAt: Date;
}

export interface SecurePassRecord {
  id: string;
  bookingId: string;
  bookingCode: string;
  venueId: string;
  roomUnitId: string;
  tokenHash: string;
  validFrom: Date;
  validUntil: Date;
  status: 'issued' | 'consumed' | 'revoked' | 'expired';
  consumedAt?: Date;
  consumedByStaffId?: string;
  guestName: string;
  roomTypeName: string;
  paymentStatus: string;
  checkInTime: Date;
  checkOutTime: Date;
  durationHours: number;
}

export class ConcurrencyReservationEngine {
  private static instance: ConcurrencyReservationEngine;

  public static readonly DEFAULT_HOLD_DURATION_MINUTES = 7;

  // Physical units in inventory
  private roomUnits: Array<{
    id: string;
    resourceId: string;
    unitNumber: string;
    isOperational: boolean;
    venueId: string;
  }> = [];

  // Capacity pools (for luggage / group stations)
  private capacityPools: Map<string, CapacityPool> = new Map();

  // Active temporary holds
  private activeHolds: Map<string, {
    id: string;
    unitId: string;
    userId: string;
    resourceId: string;
    interval: TimeInterval;
    expiresAt: Date;
    status: ResourceLifecycleState;
  }> = new Map();

  // Confirmed bookings & reservations
  private confirmedReservations: Array<{
    id: string;
    bookingId: string;
    bookingCode: string;
    unitId: string;
    venueId: string;
    resourceId: string;
    interval: TimeInterval;
    status: ResourceLifecycleState;
    guestName: string;
    guestPhone: string;
    checkinPin: string;
    checkInTimestamp?: Date;
    checkOutTimestamp?: Date;
  }> = [];

  // Partner maintenance and manual blocks
  private manualBlocks: Array<{
    id: string;
    unitId: string;
    interval: TimeInterval;
    reason: 'maintenance' | 'offline_booking' | 'partner_block';
    partnerId: string;
    createdAt: Date;
  }> = [];

  // Idempotency records
  private idempotencyStore: Map<string, IdempotencyRecord> = new Map();

  // Hotel SecurePass cryptographically hashed records
  private securePassStore: Map<string, SecurePassRecord> = new Map(); // Key = tokenHash

  private constructor() {
    this.seedDefaultInventory();
  }

  public static getInstance(): ConcurrencyReservationEngine {
    if (!ConcurrencyReservationEngine.instance) {
      ConcurrencyReservationEngine.instance = new ConcurrencyReservationEngine();
    }
    return ConcurrencyReservationEngine.instance;
  }

  private seedDefaultInventory() {
    // Hotel room inventory pools with concrete physical room_units
    const defaultVenues = [
      { id: 'vnu-lucknow-grand', name: 'Grand Heritage Hotel' },
      { id: 'vnu-charbagh-transit', name: 'Charbagh Comfort Inn' }
    ];

    defaultVenues.forEach(v => {
      // 3 Deluxe Rooms per venue
      for (let i = 1; i <= 3; i++) {
        this.roomUnits.push({
          id: `unit_${v.id}_deluxe_${i}`,
          resourceId: `${v.id}_deluxe`,
          unitNumber: `Room 10${i}`,
          isOperational: true,
          venueId: v.id
        });
      }
    });

    // 1 Dedicated Single Room for strict 1-unit concurrency collision testing
    this.roomUnits.push({
      id: 'unit_single_president_suite',
      resourceId: 'res_president_suite_single',
      unitNumber: 'Presidential Suite 501',
      isOperational: true,
      venueId: 'vnu-lucknow-grand'
    });

    // Initialize a Luggage / Group Capacity Pool: 10 Standard Suitcase slots
    this.capacityPools.set('cap_charbagh_luggage', {
      resourceId: 'cap_charbagh_luggage',
      totalCapacity: 10,
      allocatedIntervals: []
    });
  }

  /**
   * Half-open interval overlap math: [startA, endA) && [startB, endB)
   * Collides IF AND ONLY IF: (startA < endB) AND (endA > startB)
   */
  public intervalsOverlap(a: TimeInterval, b: TimeInterval): boolean {
    return a.start.getTime() < b.end.getTime() && a.end.getTime() > b.start.getTime();
  }

  /**
   * C. CAPACITY-BASED INVENTORY (Luggage storage / group spaces)
   * Atomic check-and-allocate ensuring capacity is never exceeded.
   */
  public reserveCapacity(
    poolId: string,
    unitsRequested: number,
    interval: TimeInterval
  ): { success: boolean; allocatedUnits?: number; remainingCapacity?: number; error?: string } {
    const pool = this.capacityPools.get(poolId);
    if (!pool) return { success: false, error: 'Capacity pool not found' };

    // Clean expired/cancelled
    pool.allocatedIntervals = pool.allocatedIntervals.filter(a => a.status === 'confirmed' || a.status === 'temporarily_held');

    // Calculate currently active overlapping units
    const overlappingUnits = pool.allocatedIntervals
      .filter(a => this.intervalsOverlap(a.interval, interval))
      .reduce((sum, a) => sum + a.units, 0);

    const available = pool.totalCapacity - overlappingUnits;

    if (unitsRequested > available) {
      return {
        success: false,
        remainingCapacity: Math.max(0, available),
        error: `Insufficient capacity: requested ${unitsRequested} units, but only ${available} available.`
      };
    }

    const allocationId = 'alloc_' + Math.random().toString(36).substring(2, 9);
    pool.allocatedIntervals.push({
      id: allocationId,
      units: unitsRequested,
      interval,
      status: 'confirmed'
    });

    return {
      success: true,
      allocatedUnits: unitsRequested,
      remainingCapacity: available - unitsRequested
    };
  }

  /**
   * F. SERVER-SIDE IDEMPOTENCY ENGINE
   */
  public verifyOrRegisterIdempotency(key: string, payload: any): { isDuplicate: boolean; cachedResponse?: any } {
    if (!key) return { isDuplicate: false };

    const payloadHash = createHash('sha256').update(JSON.stringify(payload)).digest('hex');
    const existing = this.idempotencyStore.get(key);

    if (existing) {
      // Reusing same key with DIFFERENT payload must be rejected
      if (existing.payloadHash !== payloadHash) {
        throw new Error(`IdempotencyPayloadMismatchError: Reusing key "${key}" with a different request payload is prohibited.`);
      }
      if (existing.status === 'completed') {
        return { isDuplicate: true, cachedResponse: existing.responsePayload };
      }
      if (existing.status === 'in_progress') {
        throw new Error(`ConcurrentDuplicateRequest: An operation with idempotency key "${key}" is currently in-flight.`);
      }
    }

    // Register new key in-progress
    this.idempotencyStore.set(key, {
      key,
      payloadHash,
      status: 'in_progress',
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });

    return { isDuplicate: false };
  }

  public completeIdempotency(key: string, response: any) {
    const record = this.idempotencyStore.get(key);
    if (record) {
      record.status = 'completed';
      record.responsePayload = response;
    }
  }

  /**
   * D. ATOMIC 7-MINUTE TEMPORARY BOOKING HOLD
   * 
   * Prevents double booking during customer payment checkout.
   * Dual verification: verifies active holds and cleans stale holds on execution.
   */
  public async acquireHold(req: UnitReservationRequest): Promise<ReservationHoldResult> {
    // 1. Idempotency Check
    if (req.idempotencyKey) {
      const idemp = this.verifyOrRegisterIdempotency(req.idempotencyKey, req);
      if (idemp.isDuplicate) {
        return idemp.cachedResponse;
      }
    }

    const requestedInterval: TimeInterval = { start: req.startTime, end: req.endTime };
    const holdDurationMinutes = req.holdDurationMinutes || ConcurrencyReservationEngine.DEFAULT_HOLD_DURATION_MINUTES;

    // 2. Dual Hold Expiry: Cleanup expired holds directly on the transaction
    const now = new Date();
    for (const [id, hold] of this.activeHolds.entries()) {
      if (hold.status === 'temporarily_held' && hold.expiresAt < now) {
        hold.status = 'expired';
      }
    }

    // 3. Find candidate units for the requested resource
    const candidateUnits = this.roomUnits.filter(
      u => (u.resourceId === req.resourceId || u.id === req.resourceId) && u.isOperational
    );

    const pool = candidateUnits.length > 0 ? candidateUnits : [
      { id: `unit_${req.resourceId}_auto1`, resourceId: req.resourceId, unitNumber: 'Room 101', isOperational: true, venueId: 'vnu-lucknow-grand' }
    ];

    let selectedUnit: (typeof pool)[0] | null = null;

    for (const unit of pool) {
      // Check active holds
      const hasCollidingHold = Array.from(this.activeHolds.values()).some(
        h => h.unitId === unit.id && h.status === 'temporarily_held' && this.intervalsOverlap(h.interval, requestedInterval)
      );
      if (hasCollidingHold) continue;

      // Check active confirmed reservations
      const hasCollidingBooking = this.confirmedReservations.some(
        b => b.unitId === unit.id && (b.status === 'confirmed' || b.status === 'checked_in') && this.intervalsOverlap(b.interval, requestedInterval)
      );
      if (hasCollidingBooking) continue;

      // Check partner manual maintenance or blocks
      const hasManualBlock = this.manualBlocks.some(
        m => m.unitId === unit.id && this.intervalsOverlap(m.interval, requestedInterval)
      );
      if (hasManualBlock) continue;

      // Unit is free!
      selectedUnit = unit;
      break;
    }

    if (!selectedUnit) {
      const result: ReservationHoldResult = {
        success: false,
        state: 'blocked',
        conflictAverted: true,
        error: 'Double-booking averted: All units for this resource are reserved or currently held by another guest.'
      };
      if (req.idempotencyKey) this.completeIdempotency(req.idempotencyKey, result);
      return result;
    }

    const holdId = 'hld_' + randomBytes(8).toString('hex');
    const expiresAt = new Date(Date.now() + holdDurationMinutes * 60 * 1000);

    this.activeHolds.set(holdId, {
      id: holdId,
      unitId: selectedUnit.id,
      userId: req.userId,
      resourceId: req.resourceId,
      interval: requestedInterval,
      expiresAt,
      status: 'temporarily_held'
    });

    const result: ReservationHoldResult = {
      success: true,
      holdId,
      assignedUnitId: selectedUnit.id,
      unitNumber: selectedUnit.unitNumber,
      expiresAt,
      state: 'temporarily_held'
    };

    if (req.idempotencyKey) this.completeIdempotency(req.idempotencyKey, result);
    return result;
  }

  public async confirmBooking(req: BookingConfirmationRequest): Promise<BookingConfirmationResult> {
    return this.confirmBookingWithReconciliation(req);
  }

  /**
   * E. PAYMENT COMPLETION & LATE ARRIVAL RECONCILIATION
   * 
   * Handles payment arriving after hold has expired:
   * 1. If room unit is STILL available -> atomically confirm booking.
   * 2. If room unit was already re-booked by someone else:
   *    -> NEVER create an overlapping confirmed booking!
   *    -> Route transaction to Payment Reconciliation / Refund Pending state.
   */
  public async confirmBookingWithReconciliation(req: BookingConfirmationRequest): Promise<BookingConfirmationResult> {
    if (req.idempotencyKey) {
      const idemp = this.verifyOrRegisterIdempotency(req.idempotencyKey, req);
      if (idemp.isDuplicate) {
        return idemp.cachedResponse;
      }
    }

    const hold = this.activeHolds.get(req.holdId);

    if (!hold) {
      return {
        success: false,
        state: 'failed',
        error: 'Booking hold record not found. Please initiate checkout again.'
      };
    }

    const now = new Date();
    const isHoldExpired = hold.expiresAt < now || hold.status === 'expired';

    // Verify if unit is still available for the hold interval
    const hasConflict = this.confirmedReservations.some(
      b => b.unitId === hold.unitId && (b.status === 'confirmed' || b.status === 'checked_in') && this.intervalsOverlap(b.interval, hold.interval)
    );

    if (isHoldExpired) {
      hold.status = 'expired';

      if (hasConflict && req.paymentVerified) {
        // CASE E: Hold expired and slot was taken by another customer!
        // DO NOT double-book. Trigger automatic refund/reconciliation.
        const result: BookingConfirmationResult = {
          success: false,
          state: 'failed',
          reconciliationRequired: true,
          error: 'Payment received after 7-minute hold expired, and room was booked by another guest. Overlapping booking prohibited. Full refund initiated.'
        };
        if (req.idempotencyKey) this.completeIdempotency(req.idempotencyKey, result);
        return result;
      }
      if (hasConflict) {
        return {
          success: false,
          state: 'failed',
          error: 'Booking hold expired and the requested slot is no longer available.'
        };
      }
      // A verified late payment can recover a still-free slot; an unpaid
      // pay-at-property reservation does not trigger payment reconciliation.
    }

    if (hasConflict) {
      return {
        success: false,
        state: 'failed',
        error: 'Database exclusion violation: Conflicting booking exists on this unit.'
      };
    }

    // Convert hold to confirmed
    hold.status = 'confirmed';

    const bookingId = 'bk_' + randomBytes(8).toString('hex');
    const unit = this.roomUnits.find(u => u.id === hold.unitId);
    const venueId = unit?.venueId || 'vnu-lucknow-grand';

    let rawOpaqueToken: string | undefined;
    let qrDisplayUrl: string | undefined;
    if (req.paymentVerified === true) {
      // SecurePass issuance is gated on trusted server-side payment evidence.
      rawOpaqueToken = randomBytes(32).toString('hex');
      const tokenHash = createHash('sha256').update(rawOpaqueToken).digest('hex');
      qrDisplayUrl = `https://snapslot.com/express-pass/verify?token=${rawOpaqueToken}`;
      this.securePassStore.set(tokenHash, {
        id: 'sp_' + randomBytes(8).toString('hex'),
        bookingId,
        bookingCode: req.bookingCode,
        venueId,
        roomUnitId: hold.unitId,
        tokenHash,
        validFrom: new Date(hold.interval.start.getTime() - 60 * 60 * 1000),
        validUntil: hold.interval.end,
        status: 'issued',
        guestName: req.guestName,
        roomTypeName: unit?.unitNumber || 'Deluxe Room',
        paymentStatus: 'captured',
        checkInTime: hold.interval.start,
        checkOutTime: hold.interval.end,
        durationHours: Math.round((hold.interval.end.getTime() - hold.interval.start.getTime()) / 3600000)
      });
    }

    // Record confirmed booking
    this.confirmedReservations.push({
      id: 'res_' + randomBytes(8).toString('hex'),
      bookingId,
      bookingCode: req.bookingCode,
      unitId: hold.unitId,
      venueId,
      resourceId: hold.resourceId,
      interval: hold.interval,
      status: 'confirmed',
      guestName: req.guestName,
      guestPhone: req.guestPhone,
      checkinPin: req.checkinPin
    });

    const result: BookingConfirmationResult = {
      success: true,
      bookingId,
      bookingCode: req.bookingCode,
      qrOpaqueToken: rawOpaqueToken,
      qrToken: rawOpaqueToken,
      qrDisplayUrl,
      state: 'confirmed'
    };

    if (req.idempotencyKey) this.completeIdempotency(req.idempotencyKey, result);
    return result;
  }

  /**
   * G. PARTNER MANUAL AVAILABILITY MANAGEMENT
   * Prohibits partners from silently overwriting existing customer reservations.
   */
  public partnerBlockUnit(
    unitId: string,
    interval: TimeInterval,
    reason: 'maintenance' | 'offline_booking' | 'partner_block',
    partnerId: string
  ): { success: boolean; error?: string } {
    // Check if customer reservations collide
    const collidingBooking = this.confirmedReservations.find(
      b => b.unitId === unitId && (b.status === 'confirmed' || b.status === 'checked_in') && this.intervalsOverlap(b.interval, interval)
    );
    if (collidingBooking) {
      return {
        success: false,
        error: `Cannot block: Confirmed customer booking (${collidingBooking.bookingCode}) exists on this time slot.`
      };
    }

    const collidingHold = Array.from(this.activeHolds.values()).find(
      h => h.unitId === unitId && h.status === 'temporarily_held' && this.intervalsOverlap(h.interval, interval)
    );
    if (collidingHold) {
      return {
        success: false,
        error: 'Cannot block: An active customer checkout hold is currently pending on this slot.'
      };
    }

    this.manualBlocks.push({
      id: 'blk_' + randomBytes(8).toString('hex'),
      unitId,
      interval,
      reason,
      partnerId,
      createdAt: new Date()
    });

    return { success: true };
  }

  /**
   * PART 6: HOTEL STAFF EXPRESS SCANNER VERIFICATION & ONE-TIME CHECK-IN
   * 
   * Atomically verifies the 256-bit opaque token hash and marks token consumed.
   * Second scan returns: "Already checked in. This pass cannot be reused."
   */
  public verifyAndCheckInStaff(
    rawTokenOrPin: string,
    scanningVenueId: string,
    staffId: string
  ): {
    authorized: boolean;
    bookingCode?: string;
    guestName?: string;
    roomType?: string;
    checkInTime?: string;
    checkOutTime?: string;
    instruction?: string;
    error?: string;
  } {
    const cleanInput = rawTokenOrPin.trim();

    // Look up token by SHA-256 hash or 6-digit PIN
    let pass: SecurePassRecord | undefined;

    if (cleanInput.length >= 32) {
      // 256-bit token hex
      const tokenHash = createHash('sha256').update(cleanInput).digest('hex');
      pass = this.securePassStore.get(tokenHash);
    } else {
      // Front-desk 6-digit PIN fallback
      const reservation = this.confirmedReservations.find(r => r.checkinPin === cleanInput);
      if (reservation) {
        pass = Array.from(this.securePassStore.values()).find(p => p.bookingId === reservation.bookingId);
      }
    }

    if (!pass) {
      return { authorized: false, error: 'Invalid SecurePass QR or PIN. No matching hotel reservation found.' };
    }

    // 1. One-time check-in enforcement (Anti-replay)
    if (pass.status === 'consumed') {
      return { authorized: false, error: 'Already checked in. This pass cannot be reused.' };
    }

    // 2. Venue validation (Token for Hotel A cannot scan at Hotel B)
    if (scanningVenueId && pass.venueId !== scanningVenueId) {
      return { authorized: false, error: 'Wrong Venue! This pass belongs to another hotel property.' };
    }

    // 3. Time window check
    const now = new Date();
    if (now < pass.validFrom || now > pass.validUntil) {
      return { authorized: false, error: 'Pass is outside permitted check-in window for this reservation.' };
    }

    // 4. Atomic state update
    pass.status = 'consumed';
    pass.consumedAt = now;
    pass.consumedByStaffId = staffId;

    const reservation = this.confirmedReservations.find(r => r.bookingId === pass!.bookingId);
    if (reservation) {
      reservation.status = 'checked_in';
      reservation.checkInTimestamp = now;
    }

    return {
      authorized: true,
      bookingCode: pass.bookingCode,
      guestName: pass.guestName,
      roomType: pass.roomTypeName,
      checkInTime: pass.checkInTime.toISOString(),
      checkOutTime: pass.checkOutTime.toISOString(),
      instruction: "Match the guest with their valid identity document according to the property's check-in policy."
    };
  }

  /**
   * PART 6: SEPARATE CHECKOUT ACTION
   * Transitions booking to 'completed'. The entry QR cannot be reused for checkout.
   */
  public checkOutStaff(bookingCode: string, staffId: string): { success: boolean; error?: string } {
    const reservation = this.confirmedReservations.find(r => r.bookingCode === bookingCode);
    if (!reservation) {
      return { success: false, error: 'Booking reservation not found.' };
    }
    if (reservation.status !== 'checked_in') {
      return { success: false, error: `Cannot checkout: current status is "${reservation.status}". Guest must be checked in first.` };
    }

    reservation.status = 'completed';
    reservation.checkOutTimestamp = new Date();

    return { success: true };
  }
}

export const reservationEngine = ConcurrencyReservationEngine.getInstance();
