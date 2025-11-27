import { Order } from '../entities/Order';

export interface IOrderRepository {
  findById(id: number): Promise<Order | null>;
  findByUserId(userId: number, options: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<{ orders: Order[]; meta: any }>;
  findByRestaurantId(restaurantId: number, options: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<{ orders: Order[]; meta: any }>;
  findByStatus(status: string, options: {
    page?: number;
    limit?: number;
  }): Promise<{ orders: Order[]; meta: any }>;
  save(order: Order): Promise<Order>;
  update(order: Order): Promise<Order>;
  delete(id: number): Promise<void>;
  exists(id: number): Promise<boolean>;
}
