export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 20;
export const USERNAME_MAX_DIGITS = 4;

const reservedUsernames = new Set([
  'admin', 'administrator', 'help', 'official', 'root', 'security', 'snapslot', 'support', 'system',
]);

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function getUsernameError(value: string): string | null {
  const username = normalizeUsername(value);
  if (username.length < USERNAME_MIN_LENGTH || username.length > USERNAME_MAX_LENGTH) {
    return `Username must be ${USERNAME_MIN_LENGTH}–${USERNAME_MAX_LENGTH} characters.`;
  }
  if (!/^[a-z][a-z0-9_]*$/.test(username)) {
    return 'Start with a letter; use only lowercase letters, numbers, and underscores.';
  }
  if (username.endsWith('_') || username.includes('__')) {
    return 'Do not end with an underscore or use consecutive underscores.';
  }
  if ((username.match(/[0-9]/g) || []).length > USERNAME_MAX_DIGITS) {
    return `Use no more than ${USERNAME_MAX_DIGITS} digits in a username.`;
  }
  if (reservedUsernames.has(username)) {
    return 'That username is reserved. Choose another one.';
  }
  return null;
}
