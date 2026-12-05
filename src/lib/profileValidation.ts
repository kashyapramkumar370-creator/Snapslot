import { getUsernameError, normalizeUsername } from './username';

export interface ProfileBasicsInput {
  fullName: string;
  username: string;
  phone: string;
  city: string;
}

export type ProfileBasicsValidation =
  | { success: true; values: { full_name: string; username: string; phone: string; city: string } }
  | { success: false; error: string };

export function validateProfileBasics(input: ProfileBasicsInput): ProfileBasicsValidation {
  const full_name = input.fullName.trim().replace(/\s+/g, ' ');
  const username = normalizeUsername(input.username);
  const phone = input.phone.trim().replace(/[\s().-]/g, '');
  const city = input.city.trim().replace(/\s+/g, ' ');

  if (full_name.length < 2 || full_name.length > 100) {
    return { success: false, error: 'Enter a name between 2 and 100 characters.' };
  }

  const usernameError = getUsernameError(username);
  if (usernameError) return { success: false, error: usernameError };

  if (!/^\+?[1-9]\d{9,14}$/.test(phone)) {
    return { success: false, error: 'Enter a valid phone number with 10–15 digits, including country code when needed.' };
  }

  if (city.length < 2 || city.length > 80) {
    return { success: false, error: 'Enter a city between 2 and 80 characters.' };
  }

  return { success: true, values: { full_name, username, phone, city } };
}
