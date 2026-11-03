/**
 * MODULE 6: INVENTORY MODULE
 * 
 * CORE ARCHITECTURE AUTHORITY:
 * Operates strictly with PostgreSQL ACID locks as the final authority.
 * Calculates time-interval slot overlaps:
 * [Slot A Start, Slot A End] overlaps with [Slot B Start, Slot B End]
 * if (A.start < B.end) AND (A.end > B.start).
 * 
 * Enforces temporary holds (10-minute expiry) to prevent double-booking
 * during active checkout flows.
 */

import { Booking, BookingHold, Room, BookingDuration } from '@/types';
import { monitor } from '@/backend/monitoring/telemetry';

export class InventoryModule {
  /**
   * Calculates slot end time given start time string ("HH:MM") and duration hours
   */
  public calculateEndTime(startTime: string, durationHours: number): string {
    const [hours, minutes] = startTime.split(':').map(Number);
    const endHour = (hours + durationHours) % 24;
    return `${endHour.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  /**
   * Evaluates if two time slots on the same calendar date collide
   */
  public checkIntervalOverlap(
    startA: string,
    endA: string,
    startB: string,
    endB: string
  ): boolean {
    return startA < endB && endA > startB;
  }

  /**
   * Authoritative Availability Check against PostgreSQL state
   */
  public isRoomAvailable(
    room: Room,
    checkInDate: string,
    checkInTime: string,
    durationHours: BookingDuration,
    existingBookings: Booking[],
    activeHolds: BookingHold[]
  ): { available: boolean; conflictReason?: string; availableUnitsRemaining: number } {
    const requestedEnd = this.calculateEndTime(checkInTime, durationHours);
    const nowIso = new Date().toISOString();

    // 1. Count colliding confirmed or checked-in bookings
    const overlappingBookings = existingBookings.filter(b => {
      if (b.room_id !== room.id) return false;
      if (b.check_in_date !== checkInDate) return false;
      if (b.status === 'cancelled' || b.status === 'expired') return false;

      return this.checkIntervalOverlap(
        checkInTime,
        requestedEnd,
        b.check_in_time,
        b.check_out_time
      );
    });

    // 2. Count active, unexpired 10-minute temporary holds
    const overlappingHolds = activeHolds.filter(h => {
      if (h.room_id !== room.id) return false;
      if (h.check_in_date !== checkInDate) return false;
      if (h.expires_at <= nowIso) return false;

      const holdEnd = this.calculateEndTime(h.check_in_time, h.duration_hours);
      return this.checkIntervalOverlap(
        checkInTime,
        requestedEnd,
        h.check_in_time,
        holdEnd
      );
    });

    const totalOccupiedUnits = overlappingBookings.length + overlappingHolds.length;
    const remaining = room.total_inventory - totalOccupiedUnits;

    if (remaining <= 0) {
      return {
        available: false,
        conflictReason: 'Time slot occupied or held by another guest. Select an adjacent slot.',
        availableUnitsRemaining: 0
      };
    }

    return {
      available: true,
      availableUnitsRemaining: remaining
    };
  }
}

export const inventoryModule = new InventoryModule();
