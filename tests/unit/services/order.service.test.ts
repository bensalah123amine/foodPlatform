import { OrderService } from '@/core/services/order.service';
import { DatabaseHelper } from '../../helpers/database.helper';
import { orderFixtures } from '../../fixtures/orders.fixture';
import { restaurantFixtures } from '../../fixtures/restaurants.fixture';
import { NotFoundError, ValidationError } from '@/shared/errors';

// Mock dependencies
jest.mock('@/infrastructure/database/connection');
jest.mock('@/core/services/payment.service');

describe('OrderService', () => {
  let orderService: OrderService;
  let mockDb: any;
  let mockClient: any;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Mock database
    mockDb = {
      query: jest.fn(),
      getClient: jest.fn()
    };
    
    // Mock database client for transactions
    mockClient = {
      query: jest.fn(),
      release: jest.fn()
    };
    
    mockDb.getClient.mockResolvedValue(mockClient);
    
    // Mock the database connection
    require('@/infrastructure/database/connection').db = mockDb;
    
    orderService = new OrderService();
  });

  describe('create', () => {
    it('should create a new order successfully', async () => {
      const orderData = orderFixtures.createOrderData;
      const restaurant = restaurantFixtures.basicRestaurant;
      const menuItems = restaurantFixtures.menuItems;
      const deliveryAddress = orderFixtures.deliveryAddresses[0];
      const totals = {
        subtotal: 31.98,
        tax_amount: 2.99,
        delivery_fee: 3.00,
        discount_amount: 2.00,
        total_amount: 35.97
      };

      // Mock validation calls
      mockDb.query.mockResolvedValueOnce({ rows: [restaurant] }); // validateRestaurant
      mockDb.query.mockResolvedValueOnce({ rows: menuItems }); // validateMenuItems
      mockDb.query.mockResolvedValueOnce({ rows: [deliveryAddress] }); // getDeliveryAddress
      
      // Mock transaction calls
      mockClient.query.mockResolvedValueOnce({}); // BEGIN
      mockClient.query.mockResolvedValueOnce({ rows: [{ id: 1 }] }); // INSERT order
      mockClient.query.mockResolvedValueOnce({ rows: [{ id: 1 }] }); // INSERT order_items
      mockClient.query.mockResolvedValueOnce({}); // COMMIT

      const result = await orderService.create(orderData);

      expect(mockDb.getClient).toHaveBeenCalled();
      expect(mockClient.query).toHaveBeenCalledWith('BEGIN');
      expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('order_number');
    });

    it('should throw ValidationError for non-existing restaurant', async () => {
      const orderData = orderFixtures.createOrderData;

      mockDb.query.mockResolvedValueOnce({ rows: [] }); // validateRestaurant

      await expect(orderService.create(orderData)).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for restaurant not accepting orders', async () => {
      const orderData = orderFixtures.createOrderData;
      const closedRestaurant = restaurantFixtures.closedRestaurant;

      mockDb.query.mockResolvedValueOnce({ rows: [closedRestaurant] }); // validateRestaurant

      await expect(orderService.create(orderData)).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for invalid menu items', async () => {
      const orderData = orderFixtures.createOrderData;
      const restaurant = restaurantFixtures.basicRestaurant;

      mockDb.query.mockResolvedValueOnce({ rows: [restaurant] }); // validateRestaurant
      mockDb.query.mockResolvedValueOnce({ rows: [] }); // validateMenuItems - no items found

      await expect(orderService.create(orderData)).rejects.toThrow(ValidationError);
    });

    it('should rollback transaction on error', async () => {
      const orderData = orderFixtures.createOrderData;
      const restaurant = restaurantFixtures.basicRestaurant;
      const menuItems = restaurantFixtures.menuItems;
      const deliveryAddress = orderFixtures.deliveryAddresses[0];

      // Mock validation calls
      mockDb.query.mockResolvedValueOnce({ rows: [restaurant] });
      mockDb.query.mockResolvedValueOnce({ rows: menuItems });
      mockDb.query.mockResolvedValueOnce({ rows: [deliveryAddress] });
      
      // Mock transaction calls
      mockClient.query.mockResolvedValueOnce({}); // BEGIN
      mockClient.query.mockRejectedValueOnce(new Error('Database error')); // INSERT order fails

      await expect(orderService.create(orderData)).rejects.toThrow('Database error');
      expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
    });
  });

  describe('findById', () => {
    it('should find order by ID successfully', async () => {
      const orderId = 1;
      const expectedOrder = orderFixtures.basicOrder;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedOrder]
      });

      const result = await orderService.findById(orderId);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [orderId]
      );
      expect(result).toEqual(expectedOrder);
    });

    it('should return null if order not found', async () => {
      const orderId = 999;

      mockDb.query.mockResolvedValueOnce({
        rows: []
      });

      const result = await orderService.findById(orderId);

      expect(result).toBeNull();
    });
  });

  describe('findByUserId', () => {
    it('should find orders by user ID successfully', async () => {
      const userId = 1;
      const orders = [orderFixtures.basicOrder, orderFixtures.deliveredOrder];
      const options = { page: 1, limit: 10 };

      mockDb.query.mockResolvedValueOnce({
        rows: orders
      });

      mockDb.query.mockResolvedValueOnce({
        rows: [{ count: orders.length }]
      });

      const result = await orderService.findByUserId(userId, options);

      expect(result.orders).toEqual(orders);
      expect(result.meta.total).toBe(orders.length);
    });

    it('should filter orders by status', async () => {
      const userId = 1;
      const deliveredOrders = [orderFixtures.deliveredOrder];
      const options = { page: 1, limit: 10, status: 'delivered' };

      mockDb.query.mockResolvedValueOnce({
        rows: deliveredOrders
      });

      mockDb.query.mockResolvedValueOnce({
        rows: [{ count: deliveredOrders.length }]
      });

      const result = await orderService.findByUserId(userId, options);

      expect(result.orders).toEqual(deliveredOrders);
    });
  });

  describe('updateStatus', () => {
    it('should update order status successfully', async () => {
      const orderId = 1;
      const newStatus = 'confirmed';
      const notes = 'Order confirmed by restaurant';
      const updatedOrder = { ...orderFixtures.basicOrder, status: newStatus };

      mockDb.query.mockResolvedValueOnce({
        rows: [updatedOrder]
      });

      const result = await orderService.updateStatus(orderId, newStatus, notes);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE orders'),
        expect.arrayContaining([orderId, newStatus])
      );
      expect(result.status).toBe(newStatus);
    });

    it('should throw NotFoundError if order not found', async () => {
      const orderId = 999;
      const newStatus = 'confirmed';

      mockDb.query.mockResolvedValueOnce({
        rows: []
      });

      await expect(orderService.updateStatus(orderId, newStatus)).rejects.toThrow(NotFoundError);
    });

    it('should add status history entry', async () => {
      const orderId = 1;
      const newStatus = 'confirmed';
      const notes = 'Order confirmed';

      mockDb.query.mockResolvedValueOnce({
        rows: [{ ...orderFixtures.basicOrder, status: newStatus }]
      });

      mockDb.query.mockResolvedValueOnce({
        rows: [{ id: 1 }]
      });

      await orderService.updateStatus(orderId, newStatus, notes);

      expect(mockDb.query).toHaveBeenCalledTimes(2);
      expect(mockDb.query).toHaveBeenLastCalledWith(
        expect.stringContaining('INSERT INTO order_status_history'),
        expect.arrayContaining([orderId, newStatus, notes])
      );
    });
  });

  describe('cancel', () => {
    it('should cancel order successfully', async () => {
      const orderId = 1;
      const reason = 'Customer requested cancellation';
      const cancelledOrder = { ...orderFixtures.basicOrder, status: 'cancelled' };

      mockDb.query.mockResolvedValueOnce({
        rows: [cancelledOrder]
      });

      const result = await orderService.cancel(orderId, reason);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE orders'),
        expect.arrayContaining([orderId, 'cancelled', reason])
      );
      expect(result.status).toBe('cancelled');
    });

    it('should throw ValidationError for already delivered order', async () => {
      const orderId = 1;
      const reason = 'Customer requested cancellation';
      const deliveredOrder = orderFixtures.deliveredOrder;

      mockDb.query.mockResolvedValueOnce({
        rows: [deliveredOrder]
      });

      await expect(orderService.cancel(orderId, reason)).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for already cancelled order', async () => {
      const orderId = 1;
      const reason = 'Customer requested cancellation';
      const cancelledOrder = orderFixtures.cancelledOrder;

      mockDb.query.mockResolvedValueOnce({
        rows: [cancelledOrder]
      });

      await expect(orderService.cancel(orderId, reason)).rejects.toThrow(ValidationError);
    });
  });

  describe('getOrderItems', () => {
    it('should get order items successfully', async () => {
      const orderId = 1;
      const orderItems = orderFixtures.orderWithItems.items;

      mockDb.query.mockResolvedValueOnce({
        rows: orderItems
      });

      const result = await orderService.getOrderItems(orderId);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [orderId]
      );
      expect(result).toEqual(orderItems);
    });

    it('should return empty array if no items found', async () => {
      const orderId = 999;

      mockDb.query.mockResolvedValueOnce({
        rows: []
      });

      const result = await orderService.getOrderItems(orderId);

      expect(result).toEqual([]);
    });
  });

  describe('getOrderStatusHistory', () => {
    it('should get order status history successfully', async () => {
      const orderId = 1;
      const statusHistory = orderFixtures.statusHistory;

      mockDb.query.mockResolvedValueOnce({
        rows: statusHistory
      });

      const result = await orderService.getOrderStatusHistory(orderId);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [orderId]
      );
      expect(result).toEqual(statusHistory);
    });
  });

  describe('calculateTotal', () => {
    it('should calculate order total correctly', async () => {
      const restaurantId = 1;
      const items = [
        { menu_item_id: 1, quantity: 2 },
        { menu_item_id: 2, quantity: 1 }
      ];
      const promoCode = 'SAVE10';
      const menuItems = restaurantFixtures.menuItems;
      const promoCodeData = orderFixtures.promoCodes[0];

      mockDb.query.mockResolvedValueOnce({
        rows: menuItems
      });

      mockDb.query.mockResolvedValueOnce({
        rows: [promoCodeData]
      });

      const result = await orderService.calculateTotal(restaurantId, items, promoCode);

      expect(result).toHaveProperty('subtotal');
      expect(result).toHaveProperty('tax_amount');
      expect(result).toHaveProperty('delivery_fee');
      expect(result).toHaveProperty('discount_amount');
      expect(result).toHaveProperty('total_amount');
    });

    it('should calculate total without promo code', async () => {
      const restaurantId = 1;
      const items = [
        { menu_item_id: 1, quantity: 1 }
      ];
      const menuItems = restaurantFixtures.menuItems;

      mockDb.query.mockResolvedValueOnce({
        rows: menuItems
      });

      const result = await orderService.calculateTotal(restaurantId, items);

      expect(result.discount_amount).toBe(0);
      expect(result.total_amount).toBeGreaterThan(0);
    });
  });

  describe('getOrderStatistics', () => {
    it('should return order statistics', async () => {
      const userId = 1;
      const stats = orderFixtures.orderStats;

      mockDb.query.mockResolvedValueOnce({
        rows: [stats]
      });

      const result = await orderService.getOrderStatistics(userId);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [userId]
      );
      expect(result).toEqual(stats);
    });
  });
});





