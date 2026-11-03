/**
 * SNAPSLOT BACKEND API INTEGRATION TEST SUITE
 * 
 * Tests the ApiRouter directly without needing a live HTTP server.
 * Verifies all major API endpoints, authentication, booking lifecycle,
 * SecurePass QR flow, payment webhooks, partner and admin operations.
 * 
 * Run: npm run test:api
 */

import { ApiRouter, ApiRequest, repo } from '../api/router';

interface TestResult {
  suite: string;
  name: string;
  passed: boolean;
  details: string;
}

function makeReq(overrides: Partial<ApiRequest>): ApiRequest {
  return {
    method: overrides.method || 'GET',
    url: overrides.url || overrides.pathname || '/',
    pathname: overrides.pathname || '/',
    query: overrides.query || {},
    body: overrides.body || null,
    headers: overrides.headers || {},
  };
}

async function runApiTestSuite() {
  console.log('======================================================================');
  console.log('🧪 SNAPSLOT BACKEND API INTEGRATION TEST SUITE');
  console.log('======================================================================\n');

  const router = new ApiRouter();
  const results: TestResult[] = [];

  const record = (suite: string, name: string, passed: boolean, details: string) => {
    results.push({ suite, name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: [${suite}] ${name} -> ${details}`);
  };

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 1: SYSTEM HEALTH ENDPOINTS
  // ═══════════════════════════════════════════════════════════════════
  console.log('----------------------------------------------------------------------');
  console.log('🏥 SECTION 1: SYSTEM HEALTH ENDPOINTS');
  console.log('----------------------------------------------------------------------');

  // 1.1 GET /api/health
  const healthRes = await router.handle(makeReq({ method: 'GET', pathname: '/api/health' }));
  record('Health', '1.1 GET /api/health returns 200', healthRes.status === 200, `Status: ${healthRes.status}`);
  record('Health', '1.2 Health response has correct structure', 
    healthRes.body.success === true && healthRes.body.data?.status === 'healthy',
    `success=${healthRes.body.success}, status=${healthRes.body.data?.status}`);

  // 1.2 GET /api/ready
  const readyRes = await router.handle(makeReq({ method: 'GET', pathname: '/api/ready' }));
  record('Health', '1.3 GET /api/ready returns 200', readyRes.status === 200, `Status: ${readyRes.status}`);
  record('Health', '1.4 Ready checks all pass', 
    readyRes.body.data?.checks?.databasePool === 'ok',
    `databasePool=${readyRes.body.data?.checks?.databasePool}`);

  // 1.3 GET /api/docs (OpenAPI spec)
  const docsRes = await router.handle(makeReq({ method: 'GET', pathname: '/api/docs' }));
  record('Health', '1.5 GET /api/docs returns OpenAPI spec', 
    docsRes.status === 200 && docsRes.body.data?.openapi === '3.0.0',
    `OpenAPI version: ${docsRes.body.data?.openapi}`);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 2: AUTHENTICATION ENDPOINTS
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('🔑 SECTION 2: AUTHENTICATION ENDPOINTS');
  console.log('----------------------------------------------------------------------');

  // 2.1 POST /api/v1/auth/register — success
  const regRes = await router.handle(makeReq({
    method: 'POST',
    pathname: '/api/v1/auth/register',
    body: { email: 'test-api@snapslot.in', phone: '+91 99999 11111', full_name: 'API Test User', role: 'customer' }
  }));
  record('Auth', '2.1 Register new user (201)', regRes.status === 201, `Status: ${regRes.status}, userId: ${regRes.body.data?.user?.id}`);
  const testToken = regRes.body.data?.token;

  // 2.2 POST /api/v1/auth/register — duplicate
  const regDupRes = await router.handle(makeReq({
    method: 'POST',
    pathname: '/api/v1/auth/register',
    body: { email: 'test-api@snapslot.in', phone: '+91 99999 11111' }
  }));
  record('Auth', '2.2 Duplicate registration rejected (409)', regDupRes.status === 409, `Code: ${regDupRes.body.error?.code}`);

  // 2.3 POST /api/v1/auth/register — missing fields
  const regBadRes = await router.handle(makeReq({
    method: 'POST',
    pathname: '/api/v1/auth/register',
    body: { email: '' }
  }));
  record('Auth', '2.3 Missing required fields rejected (400)', regBadRes.status === 400, `Code: ${regBadRes.body.error?.code}`);

  // 2.4 POST /api/v1/auth/login
  const loginRes = await router.handle(makeReq({
    method: 'POST',
    pathname: '/api/v1/auth/login',
    body: { email: 'test-api@snapslot.in', role: 'customer' }
  }));
  record('Auth', '2.4 Login returns token (200)', loginRes.status === 200 && !!loginRes.body.data?.token, `Token: ${loginRes.body.data?.token?.substring(0, 20)}...`);

  // 2.5 GET /api/v1/auth/me — no token
  const meNoAuth = await router.handle(makeReq({ method: 'GET', pathname: '/api/v1/auth/me' }));
  record('Auth', '2.5 /auth/me without token returns 401', meNoAuth.status === 401, `Code: ${meNoAuth.body.error?.code}`);

  // 2.6 GET /api/v1/auth/me — with token
  const meAuth = await router.handle(makeReq({
    method: 'GET',
    pathname: '/api/v1/auth/me',
    headers: { 'authorization': `Bearer ${testToken}` }
  }));
  record('Auth', '2.6 /auth/me with token returns user (200)', meAuth.status === 200, `Email: ${meAuth.body.data?.user?.email}`);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 3: SEARCH & PROPERTIES ENDPOINTS
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('🔍 SECTION 3: SEARCH & PROPERTIES');
  console.log('----------------------------------------------------------------------');

  // 3.1 GET /api/v1/cities
  const citiesRes = await router.handle(makeReq({ method: 'GET', pathname: '/api/v1/cities' }));
  record('Search', '3.1 GET /cities returns city list', citiesRes.status === 200 && Array.isArray(citiesRes.body.data), `Cities count: ${citiesRes.body.data?.length}`);

  // 3.2 GET /api/v1/categories
  const catsRes = await router.handle(makeReq({ method: 'GET', pathname: '/api/v1/categories' }));
  record('Search', '3.2 GET /categories returns 3 types', catsRes.status === 200 && catsRes.body.data?.length === 3, `Categories: ${catsRes.body.data?.map((c: any) => c.id).join(', ')}`);

  // 3.3 GET /api/v1/properties
  const propsRes = await router.handle(makeReq({ method: 'GET', pathname: '/api/v1/properties' }));
  record('Search', '3.3 GET /properties returns approved hotels', propsRes.status === 200 && Array.isArray(propsRes.body.data), `Count: ${propsRes.body.data?.length}`);

  // 3.4 GET /api/v1/properties/:id
  const firstHotel = repo.hotels.find(h => h.status === 'approved');
  if (firstHotel) {
    const propDetailRes = await router.handle(makeReq({ method: 'GET', pathname: `/api/v1/properties/${firstHotel.id}` }));
    record('Search', '3.4 GET /properties/:id returns property + rooms', 
      propDetailRes.status === 200 && propDetailRes.body.data?.property?.id === firstHotel.id,
      `Property: ${propDetailRes.body.data?.property?.name}, Rooms: ${propDetailRes.body.data?.rooms?.length}`);
  } else {
    record('Search', '3.4 GET /properties/:id', false, 'No approved hotel in repo to test');
  }

  // 3.5 GET /api/v1/properties/:id — not found
  const propNotFound = await router.handle(makeReq({ method: 'GET', pathname: '/api/v1/properties/nonexistent-999' }));
  record('Search', '3.5 Non-existent property returns 404', propNotFound.status === 404, `Code: ${propNotFound.body.error?.code}`);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 4: BOOKING LIFECYCLE (Hold → Confirm → Get → Cancel)
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('📋 SECTION 4: BOOKING LIFECYCLE');
  console.log('----------------------------------------------------------------------');

  const testRoom = repo.rooms[0];
  const testDate = '2026-12-25';
  const testTime = '14:00';

  // 4.1 POST /api/v1/bookings/holds — missing fields
  const holdBadRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings/holds',
    body: { roomId: '' }
  }));
  record('Booking', '4.1 Hold with missing fields returns 400', holdBadRes.status === 400, `Code: ${holdBadRes.body.error?.code}`);

  // 4.2 POST /api/v1/bookings/holds — nonexistent room
  const holdNoRoom = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings/holds',
    body: { roomId: 'rm-nonexistent', checkInDate: testDate, checkInTime: testTime, durationHours: 4 }
  }));
  record('Booking', '4.2 Hold on nonexistent room returns 404', holdNoRoom.status === 404, `Code: ${holdNoRoom.body.error?.code}`);

  // 4.3 POST /api/v1/bookings/holds — valid
  const holdRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings/holds',
    body: { roomId: testRoom.id, checkInDate: testDate, checkInTime: testTime, durationHours: 4, userId: 'usr-test-api' }
  }));
  record('Booking', '4.3 Valid hold returns 201 with holdId', holdRes.status === 201 && !!holdRes.body.data?.holdId, 
    `holdId: ${holdRes.body.data?.holdId}, expires: ${holdRes.body.data?.expiresAt}`);
  const validHoldId = holdRes.body.data?.holdId;

  // 4.4 POST /api/v1/bookings — missing required fields
  const bookBadRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings',
    body: { holdId: '' }
  }));
  record('Booking', '4.4 Booking with missing fields returns 400', bookBadRes.status === 400, `Code: ${bookBadRes.body.error?.code}`);

  // 4.5 POST /api/v1/bookings — expired hold
  const bookExpiredHold = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings',
    body: { holdId: 'hold-expired-fake-999', guestName: 'Ghost', guestPhone: '+91 00000 00000', paymentId: 'pay_x' }
  }));
  record('Booking', '4.5 Expired/invalid hold returns 410', bookExpiredHold.status === 410, `Code: ${bookExpiredHold.body.error?.code}`);

  // 4.6 POST /api/v1/bookings — valid confirm
  let confirmedBookingId = '';
  let confirmedBookingCode = '';
  if (validHoldId) {
    const confirmRes = await router.handle(makeReq({
      method: 'POST', pathname: '/api/v1/bookings',
      body: {
        holdId: validHoldId,
        guestName: 'Arjun Verma',
        guestPhone: '+91 98765 33333',
        guestEmail: 'arjun@test.com',
        adultsCount: 2,
        childrenCount: 0,
        paymentId: 'pay_rzp_test_001',
        couponCode: 'SNAPFIRST'
      }
    }));
    confirmedBookingId = confirmRes.body.data?.booking?.id || '';
    confirmedBookingCode = confirmRes.body.data?.booking?.booking_code || '';
    record('Booking', '4.6 Valid confirm returns 201 with booking', 
      confirmRes.status === 201 && !!confirmedBookingId,
      `bookingId: ${confirmedBookingId}, code: ${confirmedBookingCode}`);

    // Verify server-side pricing
    const b = confirmRes.body.data?.booking;
    record('Booking', '4.7 Server-side pricing applied', 
      b && b.room_price > 0 && b.taxes > 0 && b.platform_fee === 49,
      `Price: ₹${b?.room_price}, Tax: ₹${b?.taxes}, Fee: ₹${b?.platform_fee}, Disc: ₹${b?.discount}`);

    // Verify QR only for hotel bookings
    const expectQr = b?.booking_type === 'hotel';
    const hasQr = !!b?.qr_token;
    record('Booking', '4.8 QR generated only for hotel type', 
      (expectQr && hasQr) || (!expectQr && !hasQr),
      `Type: ${b?.booking_type}, QR: ${hasQr ? 'Present' : 'Absent'}`);
  }

  // 4.9 GET /api/v1/bookings/:id
  if (confirmedBookingId) {
    const getBooking = await router.handle(makeReq({ method: 'GET', pathname: `/api/v1/bookings/${confirmedBookingId}` }));
    record('Booking', '4.9 GET /bookings/:id returns booking', getBooking.status === 200, `Status: ${getBooking.body.data?.booking?.status}`);
  }

  // 4.10 GET /api/v1/bookings/:id — not found
  const getNotFound = await router.handle(makeReq({ method: 'GET', pathname: '/api/v1/bookings/bk-nonexistent-999' }));
  record('Booking', '4.10 Non-existent booking returns 404', getNotFound.status === 404, `Code: ${getNotFound.body.error?.code}`);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 5: SECUREPASS QR CHECK-IN
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('🔒 SECTION 5: SECUREPASS QR CHECK-IN');
  console.log('----------------------------------------------------------------------');

  // 5.1 POST /api/v1/securepass/verify — missing input
  const qrBad = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/securepass/verify',
    body: {}
  }));
  record('SecurePass', '5.1 Missing codeOrPin returns 400', qrBad.status === 400, `Code: ${qrBad.body.error?.code}`);

  // 5.2 POST /api/v1/securepass/verify — invalid token
  const qrInvalid = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/securepass/verify',
    body: { codeOrPin: 'TOTALLY-FAKE-TOKEN-999' }
  }));
  record('SecurePass', '5.2 Invalid token returns 404', qrInvalid.status === 404, `Code: ${qrInvalid.body.error?.code}`);

  // 5.3 Valid check-in using booking code
  if (confirmedBookingCode) {
    const qrValid = await router.handle(makeReq({
      method: 'POST', pathname: '/api/v1/securepass/verify',
      body: { codeOrPin: confirmedBookingCode }
    }));
    record('SecurePass', '5.3 Valid first check-in succeeds (200)', qrValid.status === 200, `Action: ${qrValid.body.data?.action}`);

    // 5.4 Duplicate scan (replay attack)
    const qrReplay = await router.handle(makeReq({
      method: 'POST', pathname: '/api/v1/securepass/verify',
      body: { codeOrPin: confirmedBookingCode }
    }));
    record('SecurePass', '5.4 Duplicate scan rejected (409)', qrReplay.status === 409, `Code: ${qrReplay.body.error?.code}`);
  }

  // 5.5 POST /api/v1/securepass/check-out
  if (confirmedBookingId) {
    const checkoutRes = await router.handle(makeReq({
      method: 'POST', pathname: '/api/v1/securepass/check-out',
      body: { bookingId: confirmedBookingId }
    }));
    record('SecurePass', '5.5 Check-out succeeds (200)', checkoutRes.status === 200, `Status: ${checkoutRes.body.data?.booking?.status}`);
  }

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 6: BOOKING CANCELLATION
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('🚫 SECTION 6: BOOKING CANCELLATION');
  console.log('----------------------------------------------------------------------');

  // Create a fresh booking for cancellation testing
  const cancelHold = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings/holds',
    body: { roomId: testRoom.id, checkInDate: '2026-12-31', checkInTime: '10:00', durationHours: 2, userId: 'usr-cancel-test' }
  }));
  let cancelBookingId = '';
  if (cancelHold.body.data?.holdId) {
    const cancelConfirm = await router.handle(makeReq({
      method: 'POST', pathname: '/api/v1/bookings',
      body: { holdId: cancelHold.body.data.holdId, guestName: 'Cancel Tester', guestPhone: '+91 00000 00001', paymentId: 'pay_cancel_test' }
    }));
    cancelBookingId = cancelConfirm.body.data?.booking?.id || '';
  }

  if (cancelBookingId) {
    // 6.1 Cancel valid booking
    const cancelRes = await router.handle(makeReq({
      method: 'POST', pathname: `/api/v1/bookings/${cancelBookingId}/cancel`,
      body: { reason: 'Changed travel plans' }
    }));
    record('Cancel', '6.1 Cancel returns refund details (200)', 
      cancelRes.status === 200 && cancelRes.body.data?.status === 'cancelled',
      `Refund: ₹${cancelRes.body.data?.refund?.cashRefund}, Tier: ${cancelRes.body.data?.refund?.tier}`);
  }

  // 6.2 Cancel non-existent booking
  const cancelFake = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings/bk-fake-999/cancel',
    body: { reason: 'test' }
  }));
  record('Cancel', '6.2 Cancel nonexistent returns 404', cancelFake.status === 404, `Code: ${cancelFake.body.error?.code}`);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 7: PAYMENT WEBHOOKS
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('💳 SECTION 7: PAYMENT WEBHOOKS');
  console.log('----------------------------------------------------------------------');

  // 7.1 POST /api/v1/payments/create-order
  const orderRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/payments/create-order',
    body: { bookingCode: 'BK123456', amountPaise: 149900, customerEmail: 'pay@test.com', customerPhone: '+91 99999 22222' }
  }));
  record('Payments', '7.1 Create payment order returns 201', orderRes.status === 201, `Order data: ${orderRes.body.success}`);

  // 7.2 POST /api/v1/payments/webhooks/razorpay — valid webhook
  const webhookBody = JSON.stringify({ event: 'payment.captured', event_id: 'evt_test_001', payload: { payment: { id: 'pay_test_001' } } });
  const webhookRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/payments/webhooks/razorpay',
    body: webhookBody,
    headers: { 'x-razorpay-signature': 'test-sig' }
  }));
  record('Payments', '7.2 Webhook processed successfully', webhookRes.status === 200, `Message: ${webhookRes.body.message}`);

  // 7.3 Duplicate webhook (idempotency)
  const webhookDupRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/payments/webhooks/razorpay',
    body: { event: 'payment.captured', event_id: 'evt_test_001' },
    headers: { 'x-razorpay-signature': 'test-sig' }
  }));
  record('Payments', '7.3 Duplicate webhook idempotent (200)', webhookDupRes.status === 200 && Boolean(webhookDupRes.body.message?.includes('already')), `Message: ${webhookDupRes.body.message}`);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 8: PARTNER ENDPOINTS
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('🏨 SECTION 8: PARTNER ENDPOINTS');
  console.log('----------------------------------------------------------------------');

  // 8.1 GET /api/v1/partners/earnings
  const earningsRes = await router.handle(makeReq({
    method: 'GET', pathname: '/api/v1/partners/earnings',
    headers: { 'authorization': `Bearer ${testToken}` }
  }));
  record('Partner', '8.1 GET /partners/earnings returns breakdown', 
    earningsRes.status === 200 && earningsRes.body.data?.platformCommission !== undefined,
    `Gross: ₹${earningsRes.body.data?.grossBookedValue}, Net: ₹${earningsRes.body.data?.netPayable}`);

  // 8.2 POST /api/v1/partners/properties — submit new property
  const partnerPropRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/partners/properties',
    body: { name: 'Test Partner Hotel', city: 'Lucknow', area: 'Gomti Nagar', address: '123 Test Street', phone: '+91 99999 33333' },
    headers: { 'authorization': `Bearer ${testToken}` }
  }));
  record('Partner', '8.2 Submit property returns 201 (pending)', 
    partnerPropRes.status === 201 && partnerPropRes.body.data?.status === 'pending',
    `PropertyId: ${partnerPropRes.body.data?.id}, Status: ${partnerPropRes.body.data?.status}`);
  const pendingPropId = partnerPropRes.body.data?.id;

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 9: ADMIN ENDPOINTS
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('👑 SECTION 9: ADMIN ENDPOINTS');
  console.log('----------------------------------------------------------------------');

  // 9.1 GET /api/v1/admin/overview
  const adminOverview = await router.handle(makeReq({
    method: 'GET', pathname: '/api/v1/admin/overview',
    headers: { 'authorization': `Bearer ${testToken}` }
  }));
  record('Admin', '9.1 GET /admin/overview returns stats', 
    adminOverview.status === 200 && adminOverview.body.data?.totalProperties > 0,
    `Properties: ${adminOverview.body.data?.totalProperties}, Bookings: ${adminOverview.body.data?.totalBookings}`);

  // 9.2 POST /api/v1/admin/properties/:id/approve
  if (pendingPropId) {
    const approveRes = await router.handle(makeReq({
      method: 'POST', pathname: `/api/v1/admin/properties/${pendingPropId}/approve`,
      headers: { 'authorization': `Bearer ${testToken}` }
    }));
    record('Admin', '9.2 Approve property returns 200', 
      approveRes.status === 200 && approveRes.body.data?.status === 'approved',
      `Status: ${approveRes.body.data?.status}`);
  }

  // 9.3 Approve non-existent property
  const approveNotFound = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/admin/properties/htl-fake-999/approve'
  }));
  record('Admin', '9.3 Approve nonexistent returns 404', approveNotFound.status === 404, `Code: ${approveNotFound.body.error?.code}`);

  // 9.4 Reject property
  if (pendingPropId) {
    const rejectRes = await router.handle(makeReq({
      method: 'POST', pathname: `/api/v1/admin/properties/${pendingPropId}/reject`
    }));
    record('Admin', '9.4 Reject property returns 200', rejectRes.status === 200 && rejectRes.body.data?.status === 'rejected', `Status: ${rejectRes.body.data?.status}`);
  }

  // 9.5 Suspend property
  if (pendingPropId) {
    const suspendRes = await router.handle(makeReq({
      method: 'POST', pathname: `/api/v1/admin/properties/${pendingPropId}/suspend`
    }));
    record('Admin', '9.5 Suspend property returns 200', suspendRes.status === 200 && suspendRes.body.data?.status === 'suspended', `Status: ${suspendRes.body.data?.status}`);
  }

  // 9.6 GET /api/v1/system/state (Live Database Inspection)
  const systemStateRes = await router.handle(makeReq({
    method: 'GET', pathname: '/api/v1/system/state',
    headers: { 'authorization': `Bearer token_usr-admin-001` }
  }));
  record('Admin', '9.6 GET /system/state returns database audit counts', 
    systemStateRes.status === 200 && systemStateRes.body.data?.counts?.totalProperties > 0,
    `Properties: ${systemStateRes.body.data?.counts?.totalProperties}, Bookings: ${systemStateRes.body.data?.counts?.totalBookings}`);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 10: 404 ROUTE HANDLING
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('🚧 SECTION 10: 404 ROUTE HANDLING');
  console.log('----------------------------------------------------------------------');

  const route404 = await router.handle(makeReq({ method: 'GET', pathname: '/api/v1/nonexistent/route' }));
  record('Routing', '10.1 Unknown route returns 404', route404.status === 404, `Code: ${route404.body.error?.code}`);

  const routePost404 = await router.handle(makeReq({ method: 'POST', pathname: '/api/v1/fake/endpoint' }));
  record('Routing', '10.2 Unknown POST route returns 404', routePost404.status === 404, `Message: ${routePost404.body.error?.message}`);

  // ═══════════════════════════════════════════════════════════════════
  // FINAL SCORECARD
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n======================================================================');
  console.log('🏆 API INTEGRATION TEST SCORECARD');
  console.log('======================================================================');

  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  const total = results.length;
  const allPassed = failed === 0;

  console.log(`Total Tests Executed: ${total}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Pass Rate: ${((passed / total) * 100).toFixed(1)}%`);
  console.log(`Verdict: ${allPassed ? '✅ 100% PASS — ALL API ENDPOINTS VERIFIED' : '❌ SOME TESTS FAILED'}`);
  console.log('======================================================================\n');

  if (failed > 0) {
    console.log('Failed tests:');
    results.filter(r => !r.passed).forEach(r => console.log(`  ❌ [${r.suite}] ${r.name}: ${r.details}`));
    console.log('');
  }

  if (!allPassed) process.exit(1);
}

runApiTestSuite().catch(err => {
  console.error('API TEST SUITE RUNTIME ERROR:', err);
  process.exit(1);
});
