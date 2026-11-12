import { DEMO_CUSTOMER, DEMO_HOTEL_PARTNER } from '../src/services/demoAccounts';
import { toProfile } from '../src/services/authProfiles';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

assert(DEMO_CUSTOMER.is_demo && DEMO_CUSTOMER.role === 'customer', 'customer demo must be explicitly marked and have customer role');
assert(DEMO_HOTEL_PARTNER.is_demo && DEMO_HOTEL_PARTNER.role === 'host', 'partner demo must be explicitly marked and have host role');
assert(DEMO_CUSTOMER.id !== DEMO_HOTEL_PARTNER.id, 'customer and partner demos must have separate identities');

const untrustedHostRequest = toProfile({
  id: 'auth-user-1',
  email: 'person@example.test',
  user_metadata: { requested_role: 'admin', role: 'admin' },
  app_metadata: {}
});
assert(untrustedHostRequest.role === 'customer', 'user-controlled metadata must not grant privileged roles');

const trustedPartner = toProfile({
  id: 'auth-user-2',
  email: 'partner@example.test',
  user_metadata: { requested_role: 'customer' },
  app_metadata: { snapslot_role: 'partner_host' }
});
assert(trustedPartner.role === 'host', 'server-managed partner role must be honored');

console.log('PASS demo identities are distinct and visibly marked; client metadata cannot assign privileged roles');
