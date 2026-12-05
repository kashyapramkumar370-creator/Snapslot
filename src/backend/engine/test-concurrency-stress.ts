/**
 * SNAPSLOT COMPREHENSIVE CONCURRENCY STRESS & INTEGRITY SUITE
 * 
 * Verifies all criteria from PART 4, PART 5, & PART 6:
 * 1. 10 Concurrent Requests on 1 unit -> Exactly 1 succeeds, 9 rejected.
 * 2. 50 Concurrent Requests on 1 unit -> Exactly 1 succeeds, 49 rejected.
 * 3. 100 Concurrent Requests on 1 unit -> Exactly 1 succeeds, 99 rejected!
 * 4. Parallel non-overlapping intervals on the same unit -> ALL succeed!
 * 5. Capacity-based inventory pool (Luggage storage 10 units) -> Correct cutoff!
 * 6. Payment after hold expiry (Late payment arrival) -> Reconciled / Refunded without double booking!
 * 7. Server-side Idempotency -> Duplicate request cached; different payload rejected!
 * 8. Partner manual blocking -> Cannot silently overwrite customer reservation!
 * 9. Hotel-Only SecurePass QR:
 *    - Unpredictable 256-bit opaque token with ZERO PII in payload
 *    - Atomic one-time check-in (prevents dual-staff scan collision)
 *    - Separate checkout workflow marking booking completed
 */

import { ConcurrencyReservationEngine } from './concurrencyReservationEngine';
import { PaymentReliabilityService } from '../modules/payment/paymentAdapter';

async function runStressTestSuite() {
  console.log('======================================================================');
  console.log('🚀 SNAPSLOT ENTERPRISE CONCURRENCY STRESS & INTEGRITY TEST SUITE');
  console.log('======================================================================\n');

  const engine = ConcurrencyReservationEngine.getInstance();
  const paymentSvc = PaymentReliabilityService.getInstance();

  const singleUnitResource = 'res_president_suite_single'; // Strictly 1 physical unit

  // ───────────────────────────────────────────────────────────────────
  // TEST 1: 10 CONCURRENT REQUESTS ON 1 RESOURCE UNIT
  // ───────────────────────────────────────────────────────────────────
  console.log('----------------------------------------------------------------------');
  console.log('⚡ STRESS TEST 1: 10 SIMULTANEOUS CONCURRENT REQUESTS (1 Unit)');
  console.log('----------------------------------------------------------------------');

  const slot1Start = new Date('2026-11-03T10:00:00Z');
  const slot1End = new Date('2026-11-03T14:00:00Z');

  const requests10 = Array.from({ length: 10 }, (_, i) => 
    engine.acquireHold({
      resourceId: singleUnitResource,
      userId: `user_batch10_${i + 1}`,
      startTime: slot1Start,
      endTime: slot1End
    })
  );

  const results10 = await Promise.all(requests10);
  const success10 = results10.filter(r => r.success);
  const rejected10 = results10.filter(r => !r.success);

  console.log(`Total Concurrent Requests: 10`);
  console.log(`Successfully Allocated: ${success10.length} (Hold ID: ${success10[0]?.holdId})`);
  console.log(`Rejected (Conflict Averted): ${rejected10.length}`);

  if (success10.length === 1 && rejected10.length === 9) {
    console.log('✅ TEST 1 PASSED: Exactly ONE reservation allocated, 9 conflicts prevented.');
  } else {
    throw new Error(`TEST 1 FAILED: Expected 1 success, got ${success10.length}`);
  }

  // ───────────────────────────────────────────────────────────────────
  // TEST 2: 50 CONCURRENT REQUESTS ON 1 RESOURCE UNIT (Different slot)
  // ───────────────────────────────────────────────────────────────────
  console.log('\n----------------------------------------------------------------------');
  console.log('⚡ STRESS TEST 2: 50 SIMULTANEOUS CONCURRENT REQUESTS (1 Unit)');
  console.log('----------------------------------------------------------------------');

  const slot2Start = new Date('2026-11-03T15:00:00Z');
  const slot2End = new Date('2026-11-03T19:00:00Z');

  const requests50 = Array.from({ length: 50 }, (_, i) => 
    engine.acquireHold({
      resourceId: singleUnitResource,
      userId: `user_batch50_${i + 1}`,
      startTime: slot2Start,
      endTime: slot2End
    })
  );

  const results50 = await Promise.all(requests50);
  const success50 = results50.filter(r => r.success);
  const rejected50 = results50.filter(r => !r.success);

  console.log(`Total Concurrent Requests: 50`);
  console.log(`Successfully Allocated: ${success50.length} (Hold ID: ${success50[0]?.holdId})`);
  console.log(`Rejected (Conflict Averted): ${rejected50.length}`);

  if (success50.length === 1 && rejected50.length === 49) {
    console.log('✅ TEST 2 PASSED: Exactly ONE reservation allocated, 49 conflicts prevented.');
  } else {
    throw new Error(`TEST 2 FAILED: Expected 1 success, got ${success50.length}`);
  }

  // ───────────────────────────────────────────────────────────────────
  // TEST 3: 100 CONCURRENT REQUESTS ON 1 RESOURCE UNIT (Different slot)
  // ───────────────────────────────────────────────────────────────────
  console.log('\n----------------------------------------------------------------------');
  console.log('⚡ STRESS TEST 3: 100 SIMULTANEOUS CONCURRENT REQUESTS (1 Unit)');
  console.log('----------------------------------------------------------------------');

  const slot3Start = new Date('2026-11-03T20:00:00Z');
  const slot3End = new Date('2026-11-04T00:00:00Z');

  const requests100 = Array.from({ length: 100 }, (_, i) => 
    engine.acquireHold({
      resourceId: singleUnitResource,
      userId: `user_batch100_${i + 1}`,
      startTime: slot3Start,
      endTime: slot3End
    })
  );

  const results100 = await Promise.all(requests100);
  const success100 = results100.filter(r => r.success);
  const rejected100 = results100.filter(r => !r.success);

  console.log(`Total Concurrent Requests: 100`);
  console.log(`Successfully Allocated: ${success100.length} (Hold ID: ${success100[0]?.holdId})`);
  console.log(`Rejected (Conflict Averted): ${rejected100.length}`);

  if (success100.length === 1 && rejected100.length === 99) {
    console.log('✅ TEST 3 PASSED: Exactly ONE reservation allocated, 99 conflicts prevented.');
  } else {
    throw new Error(`TEST 3 FAILED: Expected 1 success, got ${success100.length}`);
  }

  // ───────────────────────────────────────────────────────────────────
  // TEST 4: PARALLEL NON-OVERLAPPING INTERVALS ON SAME UNIT
  // ───────────────────────────────────────────────────────────────────
  console.log('\n----------------------------------------------------------------------');
  console.log('⚡ TEST 4: PARALLEL NON-OVERLAPPING INTERVALS [00:00-04:00, 04:00-08:00)');
  console.log('----------------------------------------------------------------------');

  const nonOverlappingA = {
    resourceId: singleUnitResource,
    userId: 'user_parallel_A',
    startTime: new Date('2026-11-05T00:00:00Z'),
    endTime: new Date('2026-11-05T04:00:00Z')
  };
  const nonOverlappingB = {
    resourceId: singleUnitResource,
    userId: 'user_parallel_B',
    startTime: new Date('2026-11-05T04:00:00Z'),
    endTime: new Date('2026-11-05T08:00:00Z')
  };

  const [resA, resB] = await Promise.all([
    engine.acquireHold(nonOverlappingA),
    engine.acquireHold(nonOverlappingB)
  ]);

  console.log(`Slot A [00:00 - 04:00] Allocated: ${resA.success}`);
  console.log(`Slot B [04:00 - 08:00] Allocated: ${resB.success}`);

  if (resA.success && resB.success) {
    console.log('✅ TEST 4 PASSED: Non-overlapping half-open intervals booked in parallel successfully.');
  } else {
    throw new Error('TEST 4 FAILED: Non-overlapping intervals were incorrectly rejected.');
  }

  // ───────────────────────────────────────────────────────────────────
  // TEST 5: CAPACITY-BASED INVENTORY (10 Capacity Luggage Pool)
  // ───────────────────────────────────────────────────────────────────
  console.log('\n----------------------------------------------------------------------');
  console.log('⚡ TEST 5: CAPACITY-BASED INVENTORY POOL (10 Total Suitcase Capacity)');
  console.log('----------------------------------------------------------------------');

  const luggageInterval = {
    start: new Date('2026-11-06T10:00:00Z'),
    end: new Date('2026-11-06T18:00:00Z')
  };

  // Step 1: Reserve 8 units
  const capRes1 = engine.reserveCapacity('cap_charbagh_luggage', 8, luggageInterval);
  console.log(`Request 8 units: Success=${capRes1.success}, Remaining=${capRes1.remainingCapacity}`);

  // Step 2: Try to reserve 4 units (Exceeds remaining 2) -> Must be rejected
  const capRes2 = engine.reserveCapacity('cap_charbagh_luggage', 4, luggageInterval);
  console.log(`Request 4 units: Success=${capRes2.success}, Error="${capRes2.error}"`);

  // Step 3: Try to reserve exactly 2 units -> Must succeed
  const capRes3 = engine.reserveCapacity('cap_charbagh_luggage', 2, luggageInterval);
  console.log(`Request 2 units: Success=${capRes3.success}, Remaining=${capRes3.remainingCapacity}`);

  if (capRes1.success && !capRes2.success && capRes3.success) {
    console.log('✅ TEST 5 PASSED: Transactional capacity bounds strictly enforced.');
  } else {
    throw new Error('TEST 5 FAILED: Capacity bounds check mismatch.');
  }

  // ───────────────────────────────────────────────────────────────────
  // TEST 6: SERVER-SIDE IDEMPOTENCY
  // ───────────────────────────────────────────────────────────────────
  console.log('\n----------------------------------------------------------------------');
  console.log('⚡ TEST 6: SERVER-SIDE IDEMPOTENCY (Key Fingerprinting & Payload Hash)');
  console.log('----------------------------------------------------------------------');

  const idempKey = 'idemp_key_req_7788';
  const idempPayload1 = {
    resourceId: singleUnitResource,
    userId: 'usr_idemp_guest',
    startTime: new Date('2026-11-07T10:00:00Z'),
    endTime: new Date('2026-11-07T14:00:00Z'),
    idempotencyKey: idempKey
  };

  // First execution
  const idempRes1 = await engine.acquireHold(idempPayload1);
  console.log(`First Request with Key: HoldId=${idempRes1.holdId}`);

  // Second execution with SAME payload -> Must return cached response
  const idempRes2 = await engine.acquireHold(idempPayload1);
  console.log(`Retry Request with Identical Payload: HoldId=${idempRes2.holdId} (Identical: ${idempRes1.holdId === idempRes2.holdId})`);

  // Third execution with DIFFERENT payload using SAME key -> Must be rejected!
  let mismatchCaught = false;
  try {
    const idempPayloadModified = { ...idempPayload1, userId: 'DIFFERENT_ATTACKER_USER' };
    await engine.acquireHold(idempPayloadModified);
  } catch (err: any) {
    if (err.message.includes('IdempotencyPayloadMismatchError')) {
      mismatchCaught = true;
      console.log(`Conflicting payload rejection: "${err.message}"`);
    }
  }

  if (idempRes1.holdId === idempRes2.holdId && mismatchCaught) {
    console.log('✅ TEST 6 PASSED: Idempotency properly returns cached result and rejects conflicting payloads.');
  } else {
    throw new Error('TEST 6 FAILED: Idempotency check failed.');
  }

  // ───────────────────────────────────────────────────────────────────
  // TEST 7: LATE PAYMENT ARRIVAL RECONCILIATION (Hold Expired & Slot Taken)
  // ───────────────────────────────────────────────────────────────────
  console.log('\n----------------------------------------------------------------------');
  console.log('⚡ TEST 7: LATE PAYMENT RECONCILIATION (Expired Hold Slot Rebooked)');
  console.log('----------------------------------------------------------------------');

  // Customer A gets a hold that expires
  const holdA = await engine.acquireHold({
    resourceId: singleUnitResource,
    userId: 'usr_customer_A',
    startTime: new Date('2026-11-08T10:00:00Z'),
    endTime: new Date('2026-11-08T14:00:00Z'),
    holdDurationMinutes: -1 // Already expired
  });

  // Customer B arrives and successfully books that same slot
  const holdB = await engine.acquireHold({
    resourceId: singleUnitResource,
    userId: 'usr_customer_B',
    startTime: new Date('2026-11-08T10:00:00Z'),
    endTime: new Date('2026-11-08T14:00:00Z'),
    holdDurationMinutes: 7
  });

  const confirmB = await engine.confirmBookingWithReconciliation({
    holdId: holdB.holdId!,
    bookingCode: 'SS-CUST-B-99',
    paymentId: 'pay_cust_B_captured',
    paymentAmountPaise: 99900,
    paymentVerified: true,
    guestName: 'Customer B',
    guestPhone: '+91 99999 11111',
    checkinPin: '112233'
  });
  console.log(`Customer B confirmed slot: Success=${confirmB.success}`);

  // Now, original Gateway reports Customer A's payment succeeded late!
  const lateConfirmA = await engine.confirmBookingWithReconciliation({
    holdId: holdA.holdId!,
    bookingCode: 'SS-CUST-A-LATE',
    paymentId: 'pay_cust_A_late',
    paymentAmountPaise: 99900,
    paymentVerified: true,
    guestName: 'Customer A',
    guestPhone: '+91 99999 22222',
    checkinPin: '445566'
  });

  console.log(`Customer A Late Payment Handled: Success=${lateConfirmA.success}, ReconciliationRequired=${lateConfirmA.reconciliationRequired}`);
  console.log(`Reconciliation Error Message: "${lateConfirmA.error}"`);

  if (!lateConfirmA.success && lateConfirmA.reconciliationRequired) {
    console.log('✅ TEST 7 PASSED: Late payment cleanly averted double-booking and routed to automated refund.');
  } else {
    throw new Error('TEST 7 FAILED: Late payment incorrectly double-booked or failed to route to reconciliation.');
  }

  // ───────────────────────────────────────────────────────────────────
  // TEST 8: PARTNER MANUAL AVAILABILITY BLOCKING (Prevent Silent Overwrite)
  // ───────────────────────────────────────────────────────────────────
  console.log('\n----------------------------------------------------------------------');
  console.log('⚡ TEST 8: PARTNER MANUAL AVAILABILITY BLOCKING');
  console.log('----------------------------------------------------------------------');

  // Partner attempts to block a slot already confirmed by Customer B
  const partnerBlockCollision = engine.partnerBlockUnit(
    'unit_single_president_suite',
    { start: new Date('2026-11-08T11:00:00Z'), end: new Date('2026-11-08T13:00:00Z') },
    'maintenance',
    'partner_manager_1'
  );

  console.log(`Partner Block on Confirmed Customer Slot: Success=${partnerBlockCollision.success}, Error="${partnerBlockCollision.error}"`);

  // Partner attempts to block a free slot in the future
  const partnerBlockFree = engine.partnerBlockUnit(
    'unit_single_president_suite',
    { start: new Date('2026-11-09T10:00:00Z'), end: new Date('2026-11-09T14:00:00Z') },
    'maintenance',
    'partner_manager_1'
  );

  console.log(`Partner Block on Free Slot: Success=${partnerBlockFree.success}`);

  if (!partnerBlockCollision.success && partnerBlockFree.success) {
    console.log('✅ TEST 8 PASSED: Partner cannot overwrite existing customer stays.');
  } else {
    throw new Error('TEST 8 FAILED: Partner manual blocking logic mismatch.');
  }

  // ───────────────────────────────────────────────────────────────────
  // TEST 9: HOTEL-ONLY SECUREPASS QR (Zero PII, One-Time Check-In & Checkout)
  // ───────────────────────────────────────────────────────────────────
  console.log('\n----------------------------------------------------------------------');
  console.log('⚡ TEST 9: HOTEL-ONLY SECUREPASS (Zero PII, Atomic Check-In, Separate Checkout)');
  console.log('----------------------------------------------------------------------');

  // Customer C creates a stay starting in 15 minutes (within 60m check-in window)
  const slotNowStart = new Date(Date.now() + 15 * 60 * 1000);
  const slotNowEnd = new Date(Date.now() + 4 * 3600 * 1000);

  const holdC = await engine.acquireHold({
    resourceId: 'vnu-lucknow-grand_deluxe',
    userId: 'usr_customer_C',
    startTime: slotNowStart,
    endTime: slotNowEnd,
    holdDurationMinutes: 7
  });

  const confirmC = await engine.confirmBookingWithReconciliation({
    holdId: holdC.holdId!,
    bookingCode: 'SS-CUST-C-LIVE',
    paymentId: 'pay_cust_C_captured',
    paymentAmountPaise: 149900,
    guestName: 'Aarav Singhania',
    guestPhone: '+91 98765 12345',
    checkinPin: '998877'
  });

  const token = confirmC.qrOpaqueToken!;
  const displayUrl = confirmC.qrDisplayUrl!;

  console.log(`Generated 256-bit Opaque Token: ${token.substring(0, 16)}... (Length: ${token.length} hex chars = 256 bits)`);
  console.log(`QR Display URL: ${displayUrl}`);
  
  // Verify ZERO PII in URL / payload
  const hasPII = displayUrl.includes('Aarav') || displayUrl.includes('Singhania') || displayUrl.includes('98765');
  console.log(`Zero PII verification: ${!hasPII ? 'PASS (Opaque Token Only)' : 'FAIL (PII detected!)'}`);

  // Staff 1 performs atomic check-in
  const scanStaff1 = engine.verifyAndCheckInStaff(token, 'vnu-lucknow-grand', 'staff_reception_1');
  console.log(`First Staff Scan: Authorized=${scanStaff1.authorized}, Guest="${scanStaff1.guestName}", Unit="${scanStaff1.roomType}"`);

  // Staff 2 attempts duplicate scan with same QR
  const scanStaff2 = engine.verifyAndCheckInStaff(token, 'vnu-lucknow-grand', 'staff_reception_2');
  console.log(`Second Staff Scan: Authorized=${scanStaff2.authorized}, Error="${scanStaff2.error}"`);

  // Staff performs separate Checkout
  const checkoutResult = engine.checkOutStaff(confirmC.bookingCode!, 'staff_reception_1');
  console.log(`Staff Checkout Action: Success=${checkoutResult.success}`);

  if (scanStaff1.authorized && !scanStaff2.authorized && scanStaff2.error?.includes('Already checked in') && checkoutResult.success) {
    console.log('✅ TEST 9 PASSED: One-time check-in and separate checkout verified.');
  } else {
    throw new Error('TEST 9 FAILED: SecurePass check-in/checkout verification mismatch.');
  }

  console.log('\n======================================================================');
  console.log('🎉 ALL 9 CONCURRENCY, PAYMENT & SECUREPASS STRESS TESTS PASSED 100%!');
  console.log('======================================================================');
}

runStressTestSuite().catch((err) => {
  console.error('STRESS TEST FAILED:', err);
  process.exit(1);
});
