/**
 * MODULE 4: VENUE AND LISTING MODULE
 * 
 * Responsibilities:
 * - Hotel, Study Library, and Gaming Studio property listings
 * - Room / Seat / Pod categorization and metadata
 * - Tiered hourly rate definitions (1h, 2h, 4h, 6h, 12h, 24h)
 * - Property verification statuses (pending, approved, rejected, suspended)
 */

import { Hotel, Room } from '@/types';

export class VenueModule {
  public validateVenueListing(hotel: Partial<Hotel>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (!hotel.name || hotel.name.trim().length < 3) errors.push('Hotel name must be at least 3 characters');
    if (!hotel.address || hotel.address.trim().length < 5) errors.push('Valid address is required');
    if (!hotel.city) errors.push('City is required');
    if (!hotel.area) errors.push('Locality / Area is required');
    return { valid: errors.length === 0, errors };
  }

  public validateRoomRates(room: Partial<Room>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (!room.hourly_rates?.hours_2) errors.push('2-hour rate must be specified');
    if (!room.hourly_rates?.hours_4) errors.push('4-hour rate must be specified');
    if (!room.total_inventory || room.total_inventory < 1) errors.push('Inventory must be at least 1 room');
    return { valid: errors.length === 0, errors };
  }
}

export const venueModule = new VenueModule();
