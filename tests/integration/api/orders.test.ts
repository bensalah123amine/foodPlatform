import request from 'supertest';
import { app } from '@/app';
import { DatabaseHelper } from '../../helpers/database.helper';
import { AuthHelper } from '../../helpers/auth.helper';
import { orderFixtures } from '../../fixtures/orders.fixture';
import { restaurantFixtures } from '../../fixtures/restaurants.fixture';
import { userFixtures } from '../../fixtures/users.fixture';

describe('Orders API Integration Tests', () => {
  let authToken: string;
  let adminToken: string;
  let ownerToken: string;
  let userId: number;
  let restaurantId: number;
  let menuItemId: number;
  let deliveryAddressId: number;
  let orderId: number;

  beforeAll(async () => {
    // Set up test data
    const customer = await DatabaseHelper.insert('users', userFixtures.customer);
    const admin = await DatabaseHelper.insert('users', userFixtures.admin);
    const owner = await DatabaseHelper.insert('users', userFixtures.restaurantOwner);

    userId = customer.id;
    authToken = AuthHelper.generateTestToken({ id: customer.id, email: customer.email, role: customer.role });
    adminToken = AuthHelper.generateTestToken({ id: admin.id, email: admin.email, role: admin.role });
    ownerToken = AuthHelper.generateTestToken({ id: owner.id, email: owner.email, role: owner.role });

    // Create category
    const category = await DatabaseHelper.insert('categories', restaurantFixtures.categories[0]);

    // Create restaurant
    const restaurant = await DatabaseHelper.insert('restaurants', {
      ...restaurantFixtures.basicRestaurant,
      owner_id: owner.id,
      category_id: category.id
    });
    restaurantId = restaurant.id;

    // Create menu item
    const menuItem = await DatabaseHelper.insert('menu_items', {
      ...restaurantFixtures.menuItems[0],
      restaurant_id: restaurantId,
      category_id: category.id
    });
    menuItemId = menuItem.id;

    // Create delivery address
    const deliveryAddress = await DatabaseHelper.insert('user_addresses', {
      ...orderFixtures.deliveryAddresses[0],
      user_id: userId
    });
    deliveryAddressId = deliveryAddress.id;

    // Create promo code
    await DatabaseHelper.insert('promo_codes', orderFixtures.promoCodes[0]);
  });

  afterAll(async () => {
    // Clean up test data
    await DatabaseHelper.truncateTables([
      'order_items',
      'order_status_history',
      'orders',
      'user_addresses',
      'menu_items',
      'restaurants',
      'categories',
      'promo_codes',
      'users'
    ]);
  });

  describe('POST /api/v1/orders', () => {
    it('should create order successfully', async () => {
      const orderData = {
        ...orderFixtures.createOrderData,
        restaurant_id: restaurantId,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 2,
            special_instructions: 'Extra cheese'
          }
        ],
        delivery_address_id: deliveryAddressId
      };

      const response = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('order_number');
      expect(response.body).toHaveProperty('status', 'pending');
      expect(response.body).toHaveProperty('total_amount');
      expect(response.body).toHaveProperty('items');
      expect(Array.isArray(response.body.items)).toBe(true);

      orderId = response.body.id;
    });

    it('should create order with promo code', async () => {
      const orderData = {
        ...orderFixtures.createOrderData,
        restaurant_id: restaurantId,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 1
          }
        ],
        delivery_address_id: deliveryAddressId,
        promo_code: 'SAVE10'
      };

      const response = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(201);

      expect(response.body).toHaveProperty('discount_amount');
      expect(response.body.discount_amount).toBeGreaterThan(0);
    });

    it('should return 401 without authorization', async () => {
      const response = await request(app)
        .post('/api/v1/orders')
        .send(orderFixtures.createOrderData)
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return 400 for invalid order data', async () => {
      const invalidData = {
        restaurant_id: 0, // invalid restaurant ID
        items: [], // empty items
        delivery_address_id: deliveryAddressId
      };

      const response = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('validation');
    });

    it('should return 400 for non-existing restaurant', async () => {
      const orderData = {
        ...orderFixtures.createOrderData,
        restaurant_id: 999,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 1
          }
        ],
        delivery_address_id: deliveryAddressId
      };

      const response = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Restaurant not found');
    });

    it('should return 400 for closed restaurant', async () => {
      // Create closed restaurant
      const closedRestaurant = await DatabaseHelper.insert('restaurants', {
        ...restaurantFixtures.closedRestaurant,
        owner_id: (await DatabaseHelper.findById('users', 3)).id
      });

      const orderData = {
        ...orderFixtures.createOrderData,
        restaurant_id: closedRestaurant.id,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 1
          }
        ],
        delivery_address_id: deliveryAddressId
      };

      const response = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not accepting orders');
    });
  });

  describe('GET /api/v1/orders', () => {
    it('should get user orders successfully', async () => {
      const response = await request(app)
        .get('/api/v1/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('orders');
      expect(response.body).toHaveProperty('meta');
      expect(Array.isArray(response.body.orders)).toBe(true);
      expect(response.body.orders.length).toBeGreaterThan(0);
    });

    it('should filter orders by status', async () => {
      const response = await request(app)
        .get('/api/v1/orders?status=pending')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      response.body.orders.forEach((order: any) => {
        expect(order.status).toBe('pending');
      });
    });

    it('should paginate orders', async () => {
      const response = await request(app)
        .get('/api/v1/orders?page=1&limit=5')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(5);
      expect(response.body.orders.length).toBeLessThanOrEqual(5);
    });

    it('should return 401 without authorization', async () => {
      const response = await request(app)
        .get('/api/v1/orders')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Unauthorized');
    });
  });

  describe('GET /api/v1/orders/:id', () => {
    it('should get order by ID successfully', async () => {
      const response = await request(app)
        .get(`/api/v1/orders/${orderId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', orderId);
      expect(response.body).toHaveProperty('order_number');
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('total_amount');
      expect(response.body).toHaveProperty('items');
    });

    it('should return 404 for non-existing order', async () => {
      const response = await request(app)
        .get('/api/v1/orders/999')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not found');
    });

    it('should return 403 for accessing other user order', async () => {
      // Create another user
      const otherUser = await DatabaseHelper.insert('users', {
        ...userFixtures.customer,
        email: 'other@example.com',
        phone: '+1234567899'
      });
      const otherToken = AuthHelper.generateTestToken({ 
        id: otherUser.id, 
        email: otherUser.email, 
        role: otherUser.role 
      });

      const response = await request(app)
        .get(`/api/v1/orders/${orderId}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Forbidden');
    });

    it('should include order items when requested', async () => {
      const response = await request(app)
        .get(`/api/v1/orders/${orderId}?include_items=true`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('items');
      expect(Array.isArray(response.body.items)).toBe(true);
    });

    it('should include status history when requested', async () => {
      const response = await request(app)
        .get(`/api/v1/orders/${orderId}?include_history=true`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('status_history');
      expect(Array.isArray(response.body.status_history)).toBe(true);
    });
  });

  describe('PUT /api/v1/orders/:id/status', () => {
    it('should update order status successfully (restaurant owner)', async () => {
      const response = await request(app)
        .put(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'confirmed',
          notes: 'Order confirmed by restaurant'
        })
        .expect(200);

      expect(response.body).toHaveProperty('status', 'confirmed');
      expect(response.body).toHaveProperty('updated_at');
    });

    it('should update order status successfully (admin)', async () => {
      const response = await request(app)
        .put(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'preparing',
          notes: 'Order is being prepared'
        })
        .expect(200);

      expect(response.body).toHaveProperty('status', 'preparing');
    });

    it('should return 403 for customer role', async () => {
      const response = await request(app)
        .put(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          status: 'confirmed',
          notes: 'Customer trying to update status'
        })
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Forbidden');
    });

    it('should return 400 for invalid status', async () => {
      const response = await request(app)
        .put(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'invalid_status',
          notes: 'Invalid status'
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('validation');
    });

    it('should return 404 for non-existing order', async () => {
      const response = await request(app)
        .put('/api/v1/orders/999/status')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'confirmed',
          notes: 'Order confirmed'
        })
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not found');
    });
  });

  describe('POST /api/v1/orders/:id/cancel', () => {
    it('should cancel order successfully (customer)', async () => {
      // Create a new order to cancel
      const orderData = {
        ...orderFixtures.createOrderData,
        restaurant_id: restaurantId,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 1
          }
        ],
        delivery_address_id: deliveryAddressId
      };

      const createResponse = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(201);

      const cancelResponse = await request(app)
        .post(`/api/v1/orders/${createResponse.body.id}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'Customer requested cancellation'
        })
        .expect(200);

      expect(cancelResponse.body).toHaveProperty('status', 'cancelled');
      expect(cancelResponse.body).toHaveProperty('cancellation_reason');
    });

    it('should cancel order successfully (admin)', async () => {
      // Create a new order to cancel
      const orderData = {
        ...orderFixtures.createOrderData,
        restaurant_id: restaurantId,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 1
          }
        ],
        delivery_address_id: deliveryAddressId
      };

      const createResponse = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(201);

      const cancelResponse = await request(app)
        .post(`/api/v1/orders/${createResponse.body.id}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          reason: 'Admin cancelled order'
        })
        .expect(200);

      expect(cancelResponse.body).toHaveProperty('status', 'cancelled');
    });

    it('should return 400 for already delivered order', async () => {
      // Create and deliver an order
      const orderData = {
        ...orderFixtures.createOrderData,
        restaurant_id: restaurantId,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 1
          }
        ],
        delivery_address_id: deliveryAddressId
      };

      const createResponse = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(201);

      // Update status to delivered
      await request(app)
        .put(`/api/v1/orders/${createResponse.body.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'delivered',
          notes: 'Order delivered'
        })
        .expect(200);

      // Try to cancel delivered order
      const cancelResponse = await request(app)
        .post(`/api/v1/orders/${createResponse.body.id}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'Customer trying to cancel delivered order'
        })
        .expect(400);

      expect(cancelResponse.body).toHaveProperty('error');
      expect(cancelResponse.body.error).toContain('cannot be cancelled');
    });

    it('should return 403 for non-owner', async () => {
      // Create another user
      const otherUser = await DatabaseHelper.insert('users', {
        ...userFixtures.customer,
        email: 'other2@example.com',
        phone: '+1234567898'
      });
      const otherToken = AuthHelper.generateTestToken({ 
        id: otherUser.id, 
        email: otherUser.email, 
        role: otherUser.role 
      });

      const response = await request(app)
        .post(`/api/v1/orders/${orderId}/cancel`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({
          reason: 'Other user trying to cancel'
        })
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Forbidden');
    });
  });

  describe('GET /api/v1/orders/:id/items', () => {
    it('should get order items successfully', async () => {
      const response = await request(app)
        .get(`/api/v1/orders/${orderId}/items`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('items');
      expect(Array.isArray(response.body.items)).toBe(true);
      expect(response.body.items.length).toBeGreaterThan(0);
    });

    it('should return 404 for non-existing order', async () => {
      const response = await request(app)
        .get('/api/v1/orders/999/items')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not found');
    });
  });

  describe('GET /api/v1/orders/:id/history', () => {
    it('should get order status history successfully', async () => {
      const response = await request(app)
        .get(`/api/v1/orders/${orderId}/history`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('history');
      expect(Array.isArray(response.body.history)).toBe(true);
    });

    it('should return 404 for non-existing order', async () => {
      const response = await request(app)
        .get('/api/v1/orders/999/history')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not found');
    });
  });

  describe('GET /api/v1/orders/statistics', () => {
    it('should get order statistics successfully (admin)', async () => {
      const response = await request(app)
        .get('/api/v1/orders/statistics')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('total_orders');
      expect(response.body).toHaveProperty('total_revenue');
      expect(response.body).toHaveProperty('average_order_value');
      expect(response.body).toHaveProperty('orders_by_status');
      expect(response.body).toHaveProperty('orders_by_payment_method');
    });

    it('should get user order statistics', async () => {
      const response = await request(app)
        .get('/api/v1/orders/statistics')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('total_orders');
      expect(response.body).toHaveProperty('total_spent');
      expect(response.body).toHaveProperty('average_order_value');
    });

    it('should return 401 without authorization', async () => {
      const response = await request(app)
        .get('/api/v1/orders/statistics')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Unauthorized');
    });
  });
});





