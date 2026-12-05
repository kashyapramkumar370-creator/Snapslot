import assert from 'node:assert/strict';
import { getProfileAvatarFileError, PROFILE_AVATAR_MAX_BYTES } from './profileAvatar';

assert.equal(getProfileAvatarFileError({ type: 'image/jpeg', size: 1024 } as File), null);
assert.equal(getProfileAvatarFileError({ type: 'image/png', size: 1024 } as File), null);
assert.equal(getProfileAvatarFileError({ type: 'image/svg+xml', size: 1024 } as File), 'Choose a JPEG, PNG, WEBP, or AVIF image.');
assert.equal(getProfileAvatarFileError({ type: 'image/jpeg', size: PROFILE_AVATAR_MAX_BYTES + 1 } as File), 'Choose an image smaller than 5 MB.');
assert.equal(getProfileAvatarFileError({ type: 'image/jpeg', size: 0 } as File), 'Choose an image smaller than 5 MB.');

console.log('Profile avatar file validation passed (5 assertions).');
