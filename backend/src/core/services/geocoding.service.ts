import { logger } from '../../infrastructure/monitoring/logger';
import { NotFoundError, ValidationError } from '../../shared/errors';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Address {
  address_line1: string;
  address_line2?: string;
  city: string;
  state?: string;
  country: string;
  postal_code?: string;
}

export interface RouteInfo {
  distance: number; // in kilometers
  duration: number; // in minutes
  route: Coordinates[];
}

export interface GeocodingResult {
  coordinates: Coordinates;
  formatted_address: string;
  address_components: any;
}

export class GeocodingService {
  private readonly GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
  private readonly GOOGLE_MAPS_BASE_URL = 'https://maps.googleapis.com/maps/api';

  /**
   * Get coordinates from address
   */
  async getCoordinates(address: string): Promise<GeocodingResult> {
    try {
      if (!this.GOOGLE_MAPS_API_KEY) {
        throw new Error('Google Maps API key not configured');
      }

      const encodedAddress = encodeURIComponent(address);
      const url = `${this.GOOGLE_MAPS_BASE_URL}/geocode/json?address=${encodedAddress}&key=${this.GOOGLE_MAPS_API_KEY}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== 'OK' || !data.results || data.results.length === 0) {
        throw new NotFoundError('Address not found');
      }

      const result = data.results[0];
      const location = result.geometry.location;

      return {
        coordinates: {
          latitude: location.lat,
          longitude: location.lng
        },
        formatted_address: result.formatted_address,
        address_components: result.address_components
      };
    } catch (error) {
      logger.error('Geocoding failed:', error);
      throw new Error(`Failed to get coordinates: ${error.message}`);
    }
  }

  /**
   * Reverse geocode coordinates to address
   */
  async reverseGeocode(coordinates: Coordinates): Promise<GeocodingResult> {
    try {
      if (!this.GOOGLE_MAPS_API_KEY) {
        throw new Error('Google Maps API key not configured');
      }

      const { latitude, longitude } = coordinates;
      const url = `${this.GOOGLE_MAPS_BASE_URL}/geocode/json?latlng=${latitude},${longitude}&key=${this.GOOGLE_MAPS_API_KEY}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== 'OK' || !data.results || data.results.length === 0) {
        throw new NotFoundError('Address not found for coordinates');
      }

      const result = data.results[0];

      return {
        coordinates,
        formatted_address: result.formatted_address,
        address_components: result.address_components
      };
    } catch (error) {
      logger.error('Reverse geocoding failed:', error);
      throw new Error(`Failed to reverse geocode: ${error.message}`);
    }
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   */
  calculateDistance(point1: Coordinates, point2: Coordinates): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(point2.latitude - point1.latitude);
    const dLon = this.toRadians(point2.longitude - point1.longitude);

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(point1.latitude)) * Math.cos(this.toRadians(point2.latitude)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return Math.round(distance * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Get route between two coordinates
   */
  async getRoute(origin: Coordinates, destination: Coordinates, mode: 'driving' | 'walking' | 'bicycling' = 'driving'): Promise<RouteInfo> {
    try {
      if (!this.GOOGLE_MAPS_API_KEY) {
        throw new Error('Google Maps API key not configured');
      }

      const originStr = `${origin.latitude},${origin.longitude}`;
      const destinationStr = `${destination.latitude},${destination.longitude}`;
      const url = `${this.GOOGLE_MAPS_BASE_URL}/directions/json?origin=${originStr}&destination=${destinationStr}&mode=${mode}&key=${this.GOOGLE_MAPS_API_KEY}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== 'OK' || !data.routes || data.routes.length === 0) {
        throw new NotFoundError('Route not found');
      }

      const route = data.routes[0];
      const leg = route.legs[0];

      // Extract route points
      const routePoints: Coordinates[] = [];
      if (route.overview_polyline && route.overview_polyline.points) {
        routePoints.push(...this.decodePolyline(route.overview_polyline.points));
      }

      return {
        distance: leg.distance.value / 1000, // Convert meters to kilometers
        duration: leg.duration.value / 60, // Convert seconds to minutes
        route: routePoints
      };
    } catch (error) {
      logger.error('Route calculation failed:', error);
      throw new Error(`Failed to get route: ${error.message}`);
    }
  }

  /**
   * Find nearby restaurants within radius
   */
  async findNearbyRestaurants(userLocation: Coordinates, radius: number = 5): Promise<any[]> {
    try {
      // This would typically query the database for restaurants within the radius
      // For now, we'll simulate the functionality
      
      const query = `
        SELECT r.*, 
          (6371 * acos(cos(radians($1)) * cos(radians(r.latitude)) * 
           cos(radians(r.longitude) - radians($2)) + 
           sin(radians($1)) * sin(radians(r.latitude)))) AS distance
        FROM restaurants r
        WHERE r.latitude IS NOT NULL 
          AND r.longitude IS NOT NULL
          AND r.status = 'active'
          AND r.is_accepting_orders = true
          AND (6371 * acos(cos(radians($1)) * cos(radians(r.latitude)) * 
               cos(radians(r.longitude) - radians($2)) + 
               sin(radians($1)) * sin(radians(r.latitude)))) <= $3
        ORDER BY distance ASC
      `;

      // This would use the database connection
      // const result = await db.query(query, [userLocation.latitude, userLocation.longitude, radius]);
      
      // For now, return empty array
      return [];
    } catch (error) {
      logger.error('Failed to find nearby restaurants:', error);
      throw new Error(`Failed to find nearby restaurants: ${error.message}`);
    }
  }

  /**
   * Validate coordinates
   */
  validateCoordinates(coordinates: Coordinates): boolean {
    const { latitude, longitude } = coordinates;
    
    return (
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    );
  }

  /**
   * Calculate delivery time based on distance
   */
  calculateDeliveryTime(distance: number, baseTime: number = 30): number {
    // Base delivery time + additional time based on distance
    // Assuming average speed of 20 km/h for delivery
    const additionalTime = (distance / 20) * 60; // Convert to minutes
    return Math.round(baseTime + additionalTime);
  }

  /**
   * Calculate delivery fee based on distance
   */
  calculateDeliveryFee(distance: number, baseFee: number = 5): number {
    // Base delivery fee + additional fee based on distance
    const additionalFee = Math.max(0, (distance - 2) * 2); // $2 per km after 2km
    return Math.round((baseFee + additionalFee) * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Private helper methods
   */
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private decodePolyline(encoded: string): Coordinates[] {
    const points: Coordinates[] = [];
    let index = 0;
    const len = encoded.length;
    let lat = 0;
    let lng = 0;

    while (index < len) {
      let b: number;
      let shift = 0;
      let result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlat = ((result & 1) !== 0 ? ~(result >> 1) : (result >> 1));
      lat += dlat;

      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlng = ((result & 1) !== 0 ? ~(result >> 1) : (result >> 1));
      lng += dlng;

      points.push({
        latitude: lat / 1e5,
        longitude: lng / 1e5
      });
    }

    return points;
  }

  /**
   * Batch geocoding for multiple addresses
   */
  async batchGeocode(addresses: string[]): Promise<GeocodingResult[]> {
    const results: GeocodingResult[] = [];
    
    // Process addresses in batches to avoid rate limits
    const batchSize = 10;
    for (let i = 0; i < addresses.length; i += batchSize) {
      const batch = addresses.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(async (address) => {
          try {
            return await this.getCoordinates(address);
          } catch (error) {
            logger.error(`Geocoding failed for address: ${address}`, error);
            return null;
          }
        })
      );
      
      results.push(...batchResults.filter(result => result !== null));
      
      // Add delay between batches to respect rate limits
      if (i + batchSize < addresses.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    return results;
  }

  /**
   * Get timezone for coordinates
   */
  async getTimezone(coordinates: Coordinates): Promise<string> {
    try {
      if (!this.GOOGLE_MAPS_API_KEY) {
        throw new Error('Google Maps API key not configured');
      }

      const { latitude, longitude } = coordinates;
      const timestamp = Math.floor(Date.now() / 1000);
      const url = `${this.GOOGLE_MAPS_BASE_URL}/timezone/json?location=${latitude},${longitude}&timestamp=${timestamp}&key=${this.GOOGLE_MAPS_API_KEY}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== 'OK') {
        throw new Error('Failed to get timezone');
      }

      return data.timeZoneId;
    } catch (error) {
      logger.error('Timezone lookup failed:', error);
      throw new Error(`Failed to get timezone: ${error.message}`);
    }
  }
}

export const geocodingService = new GeocodingService();
