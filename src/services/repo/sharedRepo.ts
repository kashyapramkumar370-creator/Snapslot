/**
 * SHARED REPOSITORY STATE
 * 
 * Shared in-memory data store for both client and backend routes without node built-in dependencies.
 */

import { INITIAL_HOTELS, INITIAL_ROOMS, INITIAL_PROFILES } from '@/lib/supabase';
import { Booking, BookingHold, Hotel, Room, Profile } from '@/types';

export class SharedRepository {
  public hotels: Hotel[] = [...INITIAL_HOTELS];
  public rooms: Room[] = [...INITIAL_ROOMS];
  public profiles: Profile[] = [...INITIAL_PROFILES];
  public bookings: Booking[] = [];
  public holds: BookingHold[] = [];
  public payments: Array<{ id: string; bookingId: string; amountPaise: number; status: string; gatewayRef: string; createdAt: string }> = [];
  public webhookInbox: Set<string> = new Set();
  /** Local-only fixtures; production authorization always comes from PostgreSQL memberships. */
  public staffAssignments: Array<{ userId: string; venueId: string; active: boolean }> = [];
}

export const sharedRepo = new SharedRepository();
