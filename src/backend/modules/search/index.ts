/**
 * MODULE 5: SEARCH MODULE
 * 
 * Responsibilities:
 * - High-speed location, city, and locality indexing
 * - Hourly slot availability querying
 * - Popular filter application: couple-friendly, local-ID accepted, budget, premium
 * - Geo-distance proximity sorting
 */

import { Hotel, Room } from '@/types';
import { redis } from '@/backend/cache/redis';

export interface SearchQuery {
  city?: string;
  area?: string;
  propertyType?: 'hotel' | 'study' | 'gaming';
  checkInDate?: string;
  checkInTime?: string;
  durationHours?: number;
  coupleFriendlyOnly?: boolean;
  localIdAcceptedOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
}

export class SearchModule {
  public filterHotels(hotels: Hotel[], query: SearchQuery): Hotel[] {
    return hotels.filter(h => {
      if (h.status !== 'approved') return false;
      if (query.city && !h.city.toLowerCase().includes(query.city.toLowerCase())) return false;
      if (query.area && !h.area.toLowerCase().includes(query.area.toLowerCase())) return false;
      return true;
    });
  }
}

export const searchModule = new SearchModule();
