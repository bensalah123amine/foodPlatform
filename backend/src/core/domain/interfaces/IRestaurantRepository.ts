import { Restaurant } from '../entities/Restaurant';

export interface IRestaurantRepository {
  findById(id: number): Promise<Restaurant | null>;
  findAll(options: {
    page?: number;
    limit?: number;
    category_id?: number;
    city_id?: number;
    min_rating?: number;
    max_delivery_time?: number;
    is_featured?: boolean;
    status?: string;
  }): Promise<{ restaurants: Restaurant[]; meta: any }>;
  search(query: string, options: {
    page?: number;
    limit?: number;
    category_id?: number;
    city_id?: number;
    min_rating?: number;
    max_delivery_time?: number;
  }): Promise<{ restaurants: Restaurant[]; meta: any }>;
  findByOwner(ownerId: number): Promise<Restaurant[]>;
  findNearby(latitude: number, longitude: number, radius: number): Promise<Restaurant[]>;
  save(restaurant: Restaurant): Promise<Restaurant>;
  update(restaurant: Restaurant): Promise<Restaurant>;
  delete(id: number): Promise<void>;
  exists(id: number): Promise<boolean>;
}
