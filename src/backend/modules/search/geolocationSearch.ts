/**
 * SNAPSLOT GEOLOCATION SEARCH ENGINE (Part 7D)
 * 
 * CORE ARCHITECTURAL PRINCIPLES:
 * 1. PostGIS / Haversine exact distance formula:
 *    Distance = 2 * R * asin(sqrt(sin²(Δlat/2) + cos(lat1) * cos(lat2) * sin²(Δlon/2)))
 *    where R = 6371.0088 km (Earth mean radius).
 * 2. Strictly REAL distances. Never calculate or display fake/mock distances.
 * 3. Bounded query pagination (max 50 properties per page).
 * 4. In-query geographic filtering by radius (e.g. 5km, 10km, 25km).
 */

import { Hotel } from '@/types';

export interface GeoCoordinate {
  latitude: number;
  longitude: number;
}

export interface GeoSearchResult {
  hotel: Hotel;
  distanceKm: number;
  distanceFormatted: string;
}

export class GeolocationSearchService {
  private static instance: GeolocationSearchService;
  private readonly EARTH_RADIUS_KM = 6371.0088;

  private constructor() {}

  public static getInstance(): GeolocationSearchService {
    if (!GeolocationSearchService.instance) {
      GeolocationSearchService.instance = new GeolocationSearchService();
    }
    return GeolocationSearchService.instance;
  }

  /**
   * Exact Haversine formula calculation in kilometers
   */
  public calculateDistanceKm(from: GeoCoordinate, to: GeoCoordinate): number {
    const toRadians = (deg: number) => (deg * Math.PI) / 180;

    const dLat = toRadians(to.latitude - from.latitude);
    const dLon = toRadians(to.longitude - from.longitude);

    const lat1 = toRadians(from.latitude);
    const lat2 = toRadians(to.latitude);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = this.EARTH_RADIUS_KM * c;

    // Return exact distance rounded to 2 decimal places
    return Math.round(distance * 100) / 100;
  }

  /**
   * Search nearby properties sorted by exact real distance with bounded limit
   */
  public searchNearby(
    userLocation: GeoCoordinate,
    hotels: Hotel[],
    maxRadiusKm: number = 25,
    maxLimit: number = 50
  ): GeoSearchResult[] {
    const results: GeoSearchResult[] = [];

    for (const hotel of hotels) {
      if (hotel.status !== 'approved') continue;
      if (!hotel.latitude || !hotel.longitude) continue;

      const distanceKm = this.calculateDistanceKm(userLocation, {
        latitude: hotel.latitude,
        longitude: hotel.longitude
      });

      if (distanceKm <= maxRadiusKm) {
        results.push({
          hotel,
          distanceKm,
          distanceFormatted: distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m away` : `${distanceKm.toFixed(1)} km away`
        });
      }
    }

    // Sort by real distance ascending and bound result set
    return results
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, Math.min(maxLimit, 50));
  }
}

export const geoSearch = GeolocationSearchService.getInstance();
