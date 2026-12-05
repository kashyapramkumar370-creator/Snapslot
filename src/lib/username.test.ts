import assert from 'node:assert/strict';
import { getUsernameError, normalizeUsername } from './username';
import { validateProfileBasics } from './profileValidation';

const accepted = ['rahul', 'rahul_sharma', 'user1234', 'abcdefghijklmnop1234'];
for (const username of accepted) {
  assert.equal(getUsernameError(username), null, `${username} should be accepted`);
}

const rejected = [
  '', 'ab', 'abcdefghijklmnopqrstu', '1rahul', 'rahul-sharma', 'rahul__sharma',
  'rahul_', 'user12345', 'admin',
];
for (const username of rejected) {
  assert.notEqual(getUsernameError(username), null, `${username} should be rejected`);
}

assert.equal(normalizeUsername('  Rahul_123  '), 'rahul_123');
assert.equal(getUsernameError(normalizeUsername('  Rahul_123  ')), null);

const validProfile = validateProfileBasics({
  fullName: '  Rahul   Sharma ',
  username: 'rahul_sharma',
  phone: '+91 (98765) 43210',
  city: ' Lucknow ',
});
assert.equal(validProfile.success, true);
if (validProfile.success) {
  assert.equal(validProfile.values.full_name, 'Rahul Sharma');
  assert.equal(validProfile.values.phone, '+919876543210');
  assert.equal(validProfile.values.city, 'Lucknow');
}
assert.equal(validateProfileBasics({ fullName: ' ', username: 'rahul', phone: '9876543210', city: 'Delhi' }).success, false);
assert.equal(validateProfileBasics({ fullName: 'Rahul', username: 'rahul', phone: '123', city: 'Delhi' }).success, false);
assert.equal(validateProfileBasics({ fullName: 'Rahul', username: 'rahul', phone: '9876543210', city: ' ' }).success, false);

console.log(`Username/profile validation passed (${accepted.length + rejected.length + 9} assertions).`);
