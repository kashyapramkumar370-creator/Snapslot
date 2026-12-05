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
import { isValidEmailOtp } from '@/lib/emailOtp';
import vercelApiHandler from '../../../api/[...path]';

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

  // 1.1 GET /api/health — liveness always 200; status may be healthy or degraded without DB creds
  const healthRes = await router.handle(makeReq({ method: 'GET', pathname: '/api/health' }));
  record('Health', '1.1 GET /api/health returns 200', healthRes.status === 200, `Status: ${healthRes.status}`);
  record('Health', '1.2 Health response has correct structure', 
    healthRes.body.success === true && ['healthy', 'degraded'].includes(healthRes.body.data?.status),
    `success=${healthRes.body.success}, status=${healthRes.body.data?.status}`);

  // 1.2 GET /api/ready — honest readiness: 503 until durable booking + payments are wired
  const readyRes = await router.handle(makeReq({ method: 'GET', pathname: '/api/ready' }));
  record('Health', '1.3 GET /api/ready reports readiness honestly', [200, 503].includes(readyRes.status), `Status: ${readyRes.status}`);
  record('Health', '1.4 Ready payload includes dependency checks',
    Boolean(readyRes.body.data?.checks?.databasePool || readyRes.body.data?.checks?.database),
    `databasePool=${readyRes.body.data?.checks?.databasePool}, database=${readyRes.body.data?.checks?.database}`);

  // 1.3 GET /api/docs (OpenAPI spec)
  const docsRes = await router.handle(makeReq({ method: 'GET', pathname: '/api/docs' }));
  record('Health', '1.5 GET /api/docs returns OpenAPI spec', 
    docsRes.status === 200 && docsRes.body.data?.openapi === '3.0.0',
    `OpenAPI version: ${docsRes.body.data?.openapi}`);

  let preflightStatus = 0;
  await vercelApiHandler(
    { method: 'OPTIONS', headers: {}, query: {} },
    {
      setHeader() {},
      status(code: number) {
        preflightStatus = code;
        return this;
      },
      end() {
        return this;
      },
    }
  );
  record('Health', '1.6 Vercel handler loads and accepts CORS preflight', preflightStatus === 204, `Status: ${preflightStatus}`);

  let vercelHealthStatus = 0;
  let vercelHealthBody: any;
  let vercelCorsOrigin = '';
  await vercelApiHandler(
    {
      method: 'GET',
      url: '/api/health',
      headers: { origin: 'https://snapslotcom.vercel.app' },
      query: {},
    },
    {
      setHeader(name: string, value: string) {
        if (name === 'Access-Control-Allow-Origin') vercelCorsOrigin = value;
      },
      status(code: number) {
        vercelHealthStatus = code;
        return this;
      },
      json(body: any) {
        vercelHealthBody = body;
        return this;
      },
    }
  );
  record(
    'Health',
    '1.7 Vercel handler serves health and allows the production domain',
    vercelHealthStatus === 200 &&
      vercelHealthBody?.success === true &&
      vercelCorsOrigin === 'https://snapslotcom.vercel.app',
    `Status: ${vercelHealthStatus}, health: ${vercelHealthBody?.data?.status}, CORS: ${vercelCorsOrigin}`
  );

  const originalNodeEnv = process.env.NODE_ENV;
  let blockedOriginStatus = 0;
  let blockedOriginAllowHeader = '';
  process.env.NODE_ENV = 'production';
  try {
    await vercelApiHandler(
      { method: 'GET', url: '/api/health', headers: { origin: 'https://attacker-preview.vercel.app' }, query: {} },
      {
        setHeader(name: string, value: string) {
          if (name === 'Access-Control-Allow-Origin') blockedOriginAllowHeader = value;
        },
        status(code: number) {
          blockedOriginStatus = code;
          return this;
        },
        json() { return this; },
      }
    );
  } finally {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
  record('Security', '1.8 Unlisted Vercel preview origin is denied in production',
    blockedOriginStatus === 403 && !blockedOriginAllowHeader,
    `Status: ${blockedOriginStatus}, allow-origin header: ${blockedOriginAllowHeader || 'absent'}`);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 2: AUTHENTICATION ENDPOINTS
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('🔑 SECTION 2: AUTHENTICATION ENDPOINTS');
  console.log('----------------------------------------------------------------------');

  record('Auth', '2.0a Email OTP accepts configured six- and eight-digit codes',
    isValidEmailOtp('123456') && isValidEmailOtp('12345678'),
    'Six- and eight-digit numeric codes are accepted');
  record('Auth', '2.0b Email OTP rejects truncated, overlong, and non-numeric codes',
    !isValidEmailOtp('12345') && !isValidEmailOtp('12345678901') && !isValidEmailOtp('1234a678'),
    'Short, overlong, and non-numeric codes are rejected');

  // Authentication creation and login belong to Supabase Auth, not the application API.
  const regRes = await router.handle(makeReq({
    method: 'POST',
    pathname: '/api/v1/auth/register',
    body: { email: 'test-api@snapslot.in', phone: '+91 99999 11111', full_name: 'API Test User', role: 'customer' }
  }));
  record('Auth', '2.1 API registration is disabled in favor of Supabase Auth', regRes.status === 410, `Status: ${regRes.status}, Code: ${regRes.body.error?.code}`);

  // Passwordless sign-in is completed by Supabase's verified email/passkey flow.
  const loginRes = await router.handle(makeReq({
    method: 'POST',
    pathname: '/api/v1/auth/login',
    body: { email: 'test-api@snapslot.in', role: 'customer' }
  }));
  record('Auth', '2.2 API login is disabled in favor of Supabase Auth', loginRes.status === 410, `Status: ${loginRes.status}, Code: ${loginRes.body.error?.code}`);

  const legacyOtpRes = await router.handle(makeReq({
    method: 'POST',
    pathname: '/api/v1/auth/send-otp',
    body: { email: 'victim@example.com', code: '123456', name: 'Untrusted' }
  }));
  record('Auth', '2.2a Legacy caller-supplied OTP email endpoint is disabled',
    legacyOtpRes.status === 410 && legacyOtpRes.body.error?.code === 'OTP_PROVIDER_REQUIRED',
    `Status: ${legacyOtpRes.status}, Code: ${legacyOtpRes.body.error?.code}`);

  // GET /api/v1/auth/me — no token
  const meNoAuth = await router.handle(makeReq({ method: 'GET', pathname: '/api/v1/auth/me' }));
  record('Auth', '2.3 /auth/me without token returns 401', meNoAuth.status === 401, `Code: ${meNoAuth.body.error?.code}`);

  // The local API harness uses an explicitly marked demo identity; this is not a hosted Supabase test.
  const authDemoProfile = {
    id: 'usr-test-auth-demo', email: 'auth-demo@snapslot.test', full_name: 'Auth Demo', phone: '',
    role: 'customer' as const, city: 'Lucknow', wallet_balance: 0,
    created_at: new Date().toISOString(), is_demo: true
  };
  repo.profiles.push(authDemoProfile);
  const testToken = `demo-token-${authDemoProfile.id}`;
  const meAuth = await router.handle(makeReq({
    method: 'GET',
    pathname: '/api/v1/auth/me',
    headers: { 'authorization': `Bearer ${testToken}` }
  }));
  record('Auth', '2.4 /auth/me resolves a marked local demo identity', meAuth.status === 200, `Email: ${meAuth.body.data?.user?.email}`);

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

  const hiddenHotel = { ...repo.hotels[0], id: 'htl-review-hidden', status: 'pending' as const };
  repo.hotels.unshift(hiddenHotel);
  const hiddenListRes = await router.handle(makeReq({ method: 'GET', pathname: '/api/v1/properties', query: { status: 'pending' } }));
  const hiddenDetailRes = await router.handle(makeReq({ method: 'GET', pathname: `/api/v1/properties/${hiddenHotel.id}` }));
  repo.hotels.shift();
  record('Search', '3.3a Public properties never expose unapproved listings',
    hiddenListRes.status === 200 && !(hiddenListRes.body.data || []).some((h: any) => h.id === hiddenHotel.id) && hiddenDetailRes.status === 404,
    `pending list excludes item=${!(hiddenListRes.body.data || []).some((h: any) => h.id === hiddenHotel.id)}, detail status=${hiddenDetailRes.status}`);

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

  // 3.6 GET /api/v1/search
  const searchRes = await router.handle(makeReq({
    method: 'GET',
    pathname: '/api/v1/search',
    query: { city: 'Lucknow', duration: '4' }
  }));
  record('Search', '3.6 GET /search returns Lucknow inventory',
    searchRes.status === 200 && Array.isArray(searchRes.body.data) && searchRes.body.data.length > 0,
    `Results: ${searchRes.body.data?.length}`);

  // Seed privileged demo identities used by later authz checks
  const hostProfile = repo.profiles.find(p => p.id === 'usr-host-001') || {
    id: 'usr-host-001', email: 'host@snapslot.in', full_name: 'Host Partner', phone: '+91 90000 00001',
    role: 'host' as const, city: 'Lucknow', wallet_balance: 0, created_at: new Date().toISOString(), is_demo: true
  };
  const adminProfile = repo.profiles.find(p => p.id === 'usr-admin-001') || {
    id: 'usr-admin-001', email: 'admin@snapslot.in', full_name: 'Admin', phone: '+91 90000 00002',
    role: 'admin' as const, city: 'Lucknow', wallet_balance: 0, created_at: new Date().toISOString(), is_demo: true
  };
  const staffProfile = {
    id: 'usr-staff-001', email: 'staff@snapslot.in', full_name: 'Front Desk', phone: '+91 90000 00003',
    role: 'staff' as const, city: 'Lucknow', wallet_balance: 0, created_at: new Date().toISOString(), is_demo: true
  };
  const customerOwner = {
    id: 'usr-test-api', email: 'owner@snapslot.in', full_name: 'API Owner', phone: '+91 90000 00004',
    role: 'customer' as const, city: 'Lucknow', wallet_balance: 0, created_at: new Date().toISOString(), is_demo: true
  };
  for (const profile of [hostProfile, adminProfile, staffProfile, customerOwner]) {
    if (!repo.profiles.some(p => p.id === profile.id)) repo.profiles.push(profile);
  }
  for (const profile of [hostProfile, adminProfile]) profile.is_demo = true;
  const hostToken = `demo-token-${hostProfile.id}`;
  const adminToken = `demo-token-${adminProfile.id}`;
  const staffToken = `demo-token-${staffProfile.id}`;
  const ownerToken = `demo-token-${customerOwner.id}`;

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 4: BOOKING LIFECYCLE (Hold → Confirm → Get → Cancel)
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('📋 SECTION 4: BOOKING LIFECYCLE');
  console.log('----------------------------------------------------------------------');

  const testRoom = repo.rooms[0];
  const checkInAt = new Date(Date.now() + 20 * 60 * 1000);
  const testDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(checkInAt);
  const timeParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(checkInAt);
  const testTime = `${timeParts.find(p => p.type === 'hour')?.value}:${timeParts.find(p => p.type === 'minute')?.value}`;
  repo.staffAssignments.push({ userId: staffProfile.id, venueId: testRoom.hotel_id, active: true });

  const unauthenticatedHold = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings/holds',
    body: { roomId: testRoom.id, checkInDate: testDate, checkInTime: testTime, durationHours: 4, userId: customerOwner.id }
  }));
  record('Security', '4.0 Hold requires an authenticated account', unauthenticatedHold.status === 401, `Status: ${unauthenticatedHold.status}`);

  // 4.1 POST /api/v1/bookings/holds — missing fields
  const holdBadRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings/holds',
    body: { roomId: '' },
    headers: { authorization: `Bearer ${ownerToken}` }
  }));
  record('Booking', '4.1 Hold with missing fields returns 400', holdBadRes.status === 400, `Code: ${holdBadRes.body.error?.code}`);

  // 4.2 POST /api/v1/bookings/holds — nonexistent room
  const holdNoRoom = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings/holds',
    body: { roomId: 'rm-nonexistent', checkInDate: testDate, checkInTime: testTime, durationHours: 4 },
    headers: { authorization: `Bearer ${ownerToken}` }
  }));
  record('Booking', '4.2 Hold on nonexistent room returns 404', holdNoRoom.status === 404, `Code: ${holdNoRoom.body.error?.code}`);

  // 4.3 POST /api/v1/bookings/holds — valid
  const holdRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings/holds',
    body: { roomId: testRoom.id, checkInDate: testDate, checkInTime: testTime, durationHours: 4, userId: 'spoofed-other-user' },
    headers: { authorization: `Bearer ${ownerToken}` }
  }));
  record('Booking', '4.3 Valid hold returns 201 with holdId', holdRes.status === 201 && !!holdRes.body.data?.holdId, 
    `holdId: ${holdRes.body.data?.holdId}, expires: ${holdRes.body.data?.expiresAt}`);
  const validHoldId = holdRes.body.data?.holdId;
  const createdHold = repo.holds.find(hold => hold.id === validHoldId);
  record('Security', '4.3a Hold owner comes from verified session, not request body', createdHold?.user_id === customerOwner.id, `Stored owner: ${createdHold?.user_id}`);

  const foreignHoldConfirm = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings',
    body: { holdId: validHoldId, guestName: 'Other User', guestPhone: '+91 00000 00000', paymentMethod: 'pay_at_hotel' },
    headers: { authorization: `Bearer ${testToken}` }
  }));
  record('Security', '4.3b Another account cannot confirm this hold', foreignHoldConfirm.status === 403, `Status: ${foreignHoldConfirm.status}`);

  // 4.4 POST /api/v1/bookings — missing required fields
  const bookBadRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings',
    body: { holdId: '' },
    headers: { authorization: `Bearer ${ownerToken}` }
  }));
  record('Booking', '4.4 Booking with missing fields returns 400', bookBadRes.status === 400, `Code: ${bookBadRes.body.error?.code}`);

  const unsupportedOnlinePayment = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings',
    body: { holdId: validHoldId, guestName: 'Arjun Verma', guestPhone: '+91 98765 33333', paymentMethod: 'upi', paymentId: 'fake-success' },
    headers: { authorization: `Bearer ${ownerToken}` }
  }));
  record('Payments', '4.4a Unverified online payment cannot confirm a booking', unsupportedOnlinePayment.status === 400, `Status: ${unsupportedOnlinePayment.status}, Code: ${unsupportedOnlinePayment.body.error?.code}`);

  // 4.5 POST /api/v1/bookings — expired hold
  const bookExpiredHold = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings',
    body: { holdId: 'hold-expired-fake-999', guestName: 'Ghost', guestPhone: '+91 00000 00000', paymentMethod: 'pay_at_hotel' },
    headers: { authorization: `Bearer ${ownerToken}` }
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
        paymentMethod: 'pay_at_hotel',
        paymentId: 'forged_payment_success',
        couponCode: 'SNAPFIRST'
      },
      headers: { authorization: `Bearer ${ownerToken}` }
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
    record('Booking', '4.8 SecurePass QR is deferred by current booking flow',
      !hasQr && !b?.qr_code_data && b?.checkin_pin === '',
      `Type: ${b?.booking_type}, QR: ${hasQr ? 'Present' : 'Absent'}`);
    record('Payments', '4.8a Client payment identifiers never mark a booking paid', b?.payment_status === 'pending', `Payment status: ${b?.payment_status}`);
  }

  // 4.9 GET /api/v1/bookings/:id
  if (confirmedBookingId) {
    const getBooking = await router.handle(makeReq({
      method: 'GET',
      pathname: `/api/v1/bookings/${confirmedBookingId}`,
      headers: { authorization: `Bearer ${ownerToken}` }
    }));
    record('Booking', '4.9 GET /bookings/:id returns booking', getBooking.status === 200, `Status: ${getBooking.body.data?.booking?.status}`);

    const otherCustomer = await router.handle(makeReq({
      method: 'GET', pathname: `/api/v1/bookings/${confirmedBookingId}`,
      headers: { authorization: `Bearer ${testToken}` }
    }));
    record('Security', '4.9a Customer cannot read another customer booking', otherCustomer.status === 403, `Status: ${otherCustomer.status}`);
  }

  // 4.10 GET /api/v1/bookings/:id — not found
  const getNotFound = await router.handle(makeReq({
    method: 'GET',
    pathname: '/api/v1/bookings/bk-nonexistent-999',
    headers: { authorization: `Bearer ${ownerToken}` }
  }));
  record('Booking', '4.10 Non-existent booking returns 404', getNotFound.status === 404, `Code: ${getNotFound.body.error?.code}`);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 5: SECUREPASS DEFERRED
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('🔒 SECTION 5: SECUREPASS QR CHECK-IN');
  console.log('----------------------------------------------------------------------');

  // 5.1 QR redemption remains explicitly unavailable until its durable workflow exists.
  const qrBad = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/securepass/verify',
    body: {},
    headers: { authorization: `Bearer ${staffToken}` }
  }));
  record('SecurePass', '5.1 QR redemption is explicitly deferred', qrBad.status === 503 && qrBad.body.error?.code === 'SECUREPASS_DEFERRED', `Status: ${qrBad.status}, Code: ${qrBad.body.error?.code}`);

  // 5.2 POST /api/v1/securepass/verify — invalid token
  const qrInvalid = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/securepass/verify',
    body: { codeOrPin: 'TOTALLY-FAKE-TOKEN-999', venueId: testRoom.hotel_id },
    headers: { authorization: `Bearer ${staffToken}` }
  }));
  record('SecurePass', '5.2 Invalid QR cannot be accepted while feature is deferred', qrInvalid.status === 503, `Status: ${qrInvalid.status}`);

  record('SecurePass', '5.3 No booking OTP is treated as a check-in token', !repo.bookings.find(b => b.id === confirmedBookingId)?.checkin_pin, 'No check-in PIN is issued by the deferred SecurePass flow.');

  // 5.4 Check-out is deferred with SecurePass.
  if (confirmedBookingId) {
    const checkoutRes = await router.handle(makeReq({
      method: 'POST', pathname: '/api/v1/securepass/check-out',
      body: { bookingId: confirmedBookingId },
      headers: { authorization: `Bearer ${staffToken}` }
    }));
    record('SecurePass', '5.4 Check-out is explicitly deferred', checkoutRes.status === 503, `Status: ${checkoutRes.status}`);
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
    body: { roomId: testRoom.id, checkInDate: '2026-12-31', checkInTime: '10:00', durationHours: 2 },
    headers: { authorization: `Bearer ${ownerToken}` }
  }));
  let cancelBookingId = '';
  if (cancelHold.body.data?.holdId) {
    const cancelConfirm = await router.handle(makeReq({
      method: 'POST', pathname: '/api/v1/bookings',
      body: { holdId: cancelHold.body.data.holdId, guestName: 'Cancel Tester', guestPhone: '+91 00000 00001', paymentMethod: 'pay_at_hotel' },
      headers: { authorization: `Bearer ${ownerToken}` }
    }));
    cancelBookingId = cancelConfirm.body.data?.booking?.id || '';
  }

  if (cancelBookingId) {
    // 6.1 Cancel valid booking
    const cancelRes = await router.handle(makeReq({
      method: 'POST', pathname: `/api/v1/bookings/${cancelBookingId}/cancel`,
      body: { reason: 'Changed travel plans' },
      headers: { authorization: `Bearer ${ownerToken}` }
    }));
    record('Cancel', '6.1 Cancel returns refund details (200)', 
      cancelRes.status === 200 && cancelRes.body.data?.status === 'cancelled',
      `Refund: ₹${cancelRes.body.data?.refund?.cashRefund}, Tier: ${cancelRes.body.data?.refund?.tier}`);
  }

  // 6.2 Cancel non-existent booking
  const cancelFake = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/bookings/bk-fake-999/cancel',
    body: { reason: 'test' },
    headers: { authorization: `Bearer ${ownerToken}` }
  }));
  record('Cancel', '6.2 Cancel nonexistent returns 404', cancelFake.status === 404, `Code: ${cancelFake.body.error?.code}`);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 7: PAYMENT WEBHOOKS
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('💳 SECTION 7: PAYMENT WEBHOOKS');
  console.log('----------------------------------------------------------------------');

  // 7.1 POST /api/v1/payments/create-order — intentionally gated until durable booking amounts exist
  const orderRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/payments/create-order',
    body: { bookingCode: 'BK123456', amountPaise: 149900, customerEmail: 'pay@test.com', customerPhone: '+91 99999 22222' }
  }));
  record('Payments', '7.1 Create payment order blocked until durable backend', orderRes.status === 503, `Code: ${orderRes.body.error?.code}`);

  // 7.2 POST /api/v1/payments/webhooks/razorpay — missing durable inbox / secret
  const webhookBody = JSON.stringify({ event: 'payment.captured', event_id: 'evt_test_001', payload: { payment: { id: 'pay_test_001' } } });
  const webhookRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/payments/webhooks/razorpay',
    body: webhookBody,
    rawBody: webhookBody,
    headers: { 'x-razorpay-signature': 'test-sig' }
  }));
  record('Payments', '7.2 Webhook rejects unconfigured inbox', [400, 503].includes(webhookRes.status), `Status: ${webhookRes.status}, Code: ${webhookRes.body.error?.code}`);

  // 7.3 Duplicate / incomplete webhook still must not invent success
  const webhookDupRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/payments/webhooks/razorpay',
    body: { event: 'payment.captured', event_id: 'evt_test_001' },
    rawBody: JSON.stringify({ event: 'payment.captured', event_id: 'evt_test_001' }),
    headers: { 'x-razorpay-signature': 'test-sig' }
  }));
  record('Payments', '7.3 Incomplete webhook never returns fake success', webhookDupRes.status !== 200, `Status: ${webhookDupRes.status}, Code: ${webhookDupRes.body.error?.code}`);

  // ═══════════════════════════════════════════════════════════════════
  // SECTION 8: PARTNER ENDPOINTS
  // ═══════════════════════════════════════════════════════════════════
  console.log('\n----------------------------------------------------------------------');
  console.log('🏨 SECTION 8: PARTNER ENDPOINTS');
  console.log('----------------------------------------------------------------------');

  // 8.1 GET /api/v1/partners/earnings
  const earningsRes = await router.handle(makeReq({
    method: 'GET', pathname: '/api/v1/partners/earnings',
    headers: { authorization: `Bearer ${hostToken}` }
  }));
  record('Partner', '8.1 GET /partners/earnings returns breakdown', 
    earningsRes.status === 200 && earningsRes.body.data?.platformCommission !== undefined,
    `Gross: ₹${earningsRes.body.data?.grossBookedValue}, Net: ₹${earningsRes.body.data?.netPayable}`);

  // 8.2 POST /api/v1/partners/properties — submit new property
  const partnerPropRes = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/partners/properties',
    body: { name: 'Test Partner Hotel', city: 'Lucknow', area: 'Gomti Nagar', address: '123 Test Street', phone: '+91 99999 33333' },
    headers: { authorization: `Bearer ${hostToken}` }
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
    headers: { authorization: `Bearer ${adminToken}` }
  }));
  record('Admin', '9.1 GET /admin/overview returns stats', 
    adminOverview.status === 200 && adminOverview.body.data?.totalProperties > 0,
    `Properties: ${adminOverview.body.data?.totalProperties}, Bookings: ${adminOverview.body.data?.totalBookings}`);

  // 9.2 POST /api/v1/admin/properties/:id/approve
  if (pendingPropId) {
    const approveRes = await router.handle(makeReq({
      method: 'POST', pathname: `/api/v1/admin/properties/${pendingPropId}/approve`,
      headers: { authorization: `Bearer ${adminToken}` }
    }));
    record('Admin', '9.2 Approve property returns 200', 
      approveRes.status === 200 && approveRes.body.data?.status === 'approved',
      `Status: ${approveRes.body.data?.status}`);
  }

  // 9.3 Approve non-existent property
  const approveNotFound = await router.handle(makeReq({
    method: 'POST', pathname: '/api/v1/admin/properties/htl-fake-999/approve',
    headers: { authorization: `Bearer ${adminToken}` }
  }));
  record('Admin', '9.3 Approve nonexistent returns 404', approveNotFound.status === 404, `Code: ${approveNotFound.body.error?.code}`);

  // 9.4 Reject property
  if (pendingPropId) {
    const rejectRes = await router.handle(makeReq({
      method: 'POST', pathname: `/api/v1/admin/properties/${pendingPropId}/reject`,
      headers: { authorization: `Bearer ${adminToken}` }
    }));
    record('Admin', '9.4 Reject property returns 200', rejectRes.status === 200 && rejectRes.body.data?.status === 'rejected', `Status: ${rejectRes.body.data?.status}`);
  }

  // 9.5 Suspend property
  if (pendingPropId) {
    const suspendRes = await router.handle(makeReq({
      method: 'POST', pathname: `/api/v1/admin/properties/${pendingPropId}/suspend`,
      headers: { authorization: `Bearer ${adminToken}` }
    }));
    record('Admin', '9.5 Suspend property returns 200', suspendRes.status === 200 && suspendRes.body.data?.status === 'suspended', `Status: ${suspendRes.body.data?.status}`);
  }

  // 9.6 GET /api/v1/system/state (Live Database Inspection)
  const systemStateRes = await router.handle(makeReq({
    method: 'GET', pathname: '/api/v1/system/state',
    headers: { authorization: `Bearer ${adminToken}` }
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
