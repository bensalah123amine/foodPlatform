import request from 'supertest';
import { app } from '@/app';
import { DatabaseHelper } from '../../helpers/database.helper';
import { AuthHelper } from '../../helpers/auth.helper';
import { userFixtures } from '../../fixtures/users.fixture';
import { restaurantFixtures } from '../../fixtures/restaurants.fixture';
import { orderFixtures } from '../../fixtures/orders.fixture';

describe('Complete Order Flow E2E Tests', () => {
  let customerToken: string;
  let ownerToken: string;
  let adminToken: string;
  let customerId: number;
  let restaurantId: number;
  let menuItemId: number;
  let deliveryAddressId: number;
  let orderId: number;

  beforeAll(async () => {
    // Set up complete test environment
    const customer = await DatabaseHelper.insert('users', userFixtures.customer);
    const owner = await DatabaseHelper.insert('users', userFixtures.restaurantOwner);
    const admin = await DatabaseHelper.insert('users', userFixtures.admin);

    customerId = customer.id;
    customerToken = AuthHelper.generateTestToken({ 
      id: customer.id, 
      email: customer.email, 
      role: customer.role 
    });
    ownerToken = AuthHelper.generateTestToken({ 
      id: owner.id, 
      email: owner.email, 
      role: owner.role 
    });
    adminToken = AuthHelper.generateTestToken({ 
      id: admin.id, 
      email: admin.email, 
      role: admin.role 
    });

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
      user_id: customerId
    });
    deliveryAddressId = deliveryAddress.id;

    // Create promo code
    await DatabaseHelper.insert('promo_codes', orderFixtures.promoCodes[0]);
  });

  afterAll(async () => {
    // Clean up all test data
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

  describe('Complete Order Flow', () => {
    it('should complete full order flow from creation to delivery', async () => {
      // Step 1: Customer browses restaurants
      const restaurantsResponse = await request(app)
        .get('/api/v1/restaurants')
        .expect(200);

      expect(restaurantsResponse.body.restaurants).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: restaurantId,
            name: restaurantFixtures.basicRestaurant.name,
            is_accepting_orders: true
          })
        ])
      );

      // Step 2: Customer views restaurant details and menu
      const restaurantResponse = await request(app)
        .get(`/api/v1/restaurants/${restaurantId}?include_menu=true`)
        .expect(200);

      expect(restaurantResponse.body.menu_items).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: menuItemId,
            name: restaurantFixtures.menuItems[0].name,
            price: restaurantFixtures.menuItems[0].price,
            is_available: true
          })
        ])
      );

      // Step 3: Customer creates order
      const orderData = {
        restaurant_id: restaurantId,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 2,
            special_instructions: 'Extra cheese, no onions'
          }
        ],
        delivery_address_id: deliveryAddressId,
        payment_method: 'credit_card',
        promo_code: 'SAVE10',
        special_instructions: 'Please ring the doorbell twice'
      };

      const createOrderResponse = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(orderData)
        .expect(201);

      orderId = createOrderResponse.body.id;
      expect(createOrderResponse.body).toMatchObject({
        id: orderId,
        status: 'pending',
        total_amount: expect.any(Number),
        discount_amount: expect.any(Number),
        items: expect.arrayContaining([
          expect.objectContaining({
            menu_item_id: menuItemId,
            quantity: 2,
            special_instructions: 'Extra cheese, no onions'
          })
        ])
      });

      // Step 4: Customer views their order
      const orderResponse = await request(app)
        .get(`/api/v1/orders/${orderId}?include_items=true&include_history=true`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(orderResponse.body).toMatchObject({
        id: orderId,
        status: 'pending',
        special_instructions: 'Please ring the doorbell twice',
        items: expect.arrayContaining([
          expect.objectContaining({
            menu_item_id: menuItemId,
            quantity: 2
          })
        ]),
        status_history: expect.arrayContaining([
          expect.objectContaining({
            status: 'pending',
            notes: 'Order placed'
          })
        ])
      });

      // Step 5: Restaurant owner confirms order
      const confirmResponse = await request(app)
        .put(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'confirmed',
          notes: 'Order confirmed. Preparing your delicious meal!'
        })
        .expect(200);

      expect(confirmResponse.body).toMatchObject({
        id: orderId,
        status: 'confirmed',
        updated_at: expect.any(String)
      });

      // Step 6: Restaurant starts preparing order
      const preparingResponse = await request(app)
        .put(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'preparing',
          notes: 'Your order is being prepared with care'
        })
        .expect(200);

      expect(preparingResponse.body.status).toBe('preparing');

      // Step 7: Order is ready for delivery
      const readyResponse = await request(app)
        .put(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'ready_for_delivery',
          notes: 'Order is ready for pickup'
        })
        .expect(200);

      expect(readyResponse.body.status).toBe('ready_for_delivery');

      // Step 8: Order is out for delivery
      const outForDeliveryResponse = await request(app)
        .put(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'out_for_delivery',
          notes: 'Your order is on its way!'
        })
        .expect(200);

      expect(outForDeliveryResponse.body.status).toBe('out_for_delivery');

      // Step 9: Order is delivered
      const deliveredResponse = await request(app)
        .put(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'delivered',
          notes: 'Order delivered successfully. Enjoy your meal!'
        })
        .expect(200);

      expect(deliveredResponse.body.status).toBe('delivered');

      // Step 10: Customer views final order status
      const finalOrderResponse = await request(app)
        .get(`/api/v1/orders/${orderId}?include_history=true`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(finalOrderResponse.body.status).toBe('delivered');
      expect(finalOrderResponse.body.status_history).toHaveLength(6); // All status updates
      
      // Verify status history progression
      const statusHistory = finalOrderResponse.body.status_history;
      const statuses = statusHistory.map((entry: any) => entry.status);
      expect(statuses).toEqual([
        'pending',
        'confirmed',
        'preparing',
        'ready_for_delivery',
        'out_for_delivery',
        'delivered'
      ]);

      // Step 11: Customer can view order in their order history
      const orderHistoryResponse = await request(app)
        .get('/api/v1/orders?status=delivered')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(orderHistoryResponse.body.orders).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: orderId,
            status: 'delivered'
          })
        ])
      );
    });

    it('should handle order cancellation flow', async () => {
      // Create a new order for cancellation test
      const orderData = {
        restaurant_id: restaurantId,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 1,
            special_instructions: 'No pickles'
          }
        ],
        delivery_address_id: deliveryAddressId,
        payment_method: 'credit_card',
        special_instructions: 'Cancel this order'
      };

      const createOrderResponse = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(orderData)
        .expect(201);

      const cancelOrderId = createOrderResponse.body.id;

      // Restaurant confirms the order first
      await request(app)
        .put(`/api/v1/orders/${cancelOrderId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'confirmed',
          notes: 'Order confirmed'
        })
        .expect(200);

      // Customer cancels the order
      const cancelResponse = await request(app)
        .post(`/api/v1/orders/${cancelOrderId}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          reason: 'Changed my mind about the order'
        })
        .expect(200);

      expect(cancelResponse.body).toMatchObject({
        id: cancelOrderId,
        status: 'cancelled',
        cancellation_reason: 'Changed my mind about the order'
      });

      // Verify order appears in cancelled orders
      const cancelledOrdersResponse = await request(app)
        .get('/api/v1/orders?status=cancelled')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(cancelledOrdersResponse.body.orders).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: cancelOrderId,
            status: 'cancelled'
          })
        ])
      );
    });

    it('should handle payment processing flow', async () => {
      // Create order with payment
      const orderData = {
        restaurant_id: restaurantId,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 1
          }
        ],
        delivery_address_id: deliveryAddressId,
        payment_method: 'credit_card',
        payment_gateway: 'stripe'
      };

      const createOrderResponse = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(orderData)
        .expect(201);

      const paymentOrderId = createOrderResponse.body.id;

      // Process payment
      const paymentData = {
        order_id: paymentOrderId,
        amount: createOrderResponse.body.total_amount,
        payment_method: 'credit_card',
        payment_gateway: 'stripe',
        customer_info: {
          name: userFixtures.customer.full_name,
          email: userFixtures.customer.email
        }
      };

      const paymentResponse = await request(app)
        .post('/api/v1/payments/process')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(paymentData)
        .expect(200);

      expect(paymentResponse.body).toMatchObject({
        success: true,
        transaction_id: expect.any(String),
        amount: paymentData.amount
      });

      // Verify order payment status is updated
      const orderResponse = await request(app)
        .get(`/api/v1/orders/${paymentOrderId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(orderResponse.body.payment_status).toBe('paid');
    });

    it('should handle restaurant review flow', async () => {
      // First complete an order
      const orderData = {
        restaurant_id: restaurantId,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 1
          }
        ],
        delivery_address_id: deliveryAddressId,
        payment_method: 'cash'
      };

      const createOrderResponse = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(orderData)
        .expect(201);

      const reviewOrderId = createOrderResponse.body.id;

      // Complete the order flow
      await request(app)
        .put(`/api/v1/orders/${reviewOrderId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ status: 'confirmed', notes: 'Confirmed' })
        .expect(200);

      await request(app)
        .put(`/api/v1/orders/${reviewOrderId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ status: 'preparing', notes: 'Preparing' })
        .expect(200);

      await request(app)
        .put(`/api/v1/orders/${reviewOrderId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ status: 'ready_for_delivery', notes: 'Ready' })
        .expect(200);

      await request(app)
        .put(`/api/v1/orders/${reviewOrderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'out_for_delivery', notes: 'Out for delivery' })
        .expect(200);

      await request(app)
        .put(`/api/v1/orders/${reviewOrderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'delivered', notes: 'Delivered' })
        .expect(200);

      // Customer submits review
      const reviewData = {
        order_id: reviewOrderId,
        rating: 5,
        comment: 'Excellent food and fast delivery! Highly recommended.',
        comment_ar: 'طعام ممتاز وتوصيل سريع! أنصح به بشدة.'
      };

      const reviewResponse = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(reviewData)
        .expect(201);

      expect(reviewResponse.body).toMatchObject({
        id: expect.any(Number),
        order_id: reviewOrderId,
        rating: 5,
        comment: reviewData.comment,
        comment_ar: reviewData.comment_ar
      });

      // Verify review appears in restaurant reviews
      const restaurantReviewsResponse = await request(app)
        .get(`/api/v1/restaurants/${restaurantId}/reviews`)
        .expect(200);

      expect(restaurantReviewsResponse.body.reviews).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            rating: 5,
            comment: reviewData.comment
          })
        ])
      );

      // Verify restaurant rating is updated
      const restaurantResponse = await request(app)
        .get(`/api/v1/restaurants/${restaurantId}`)
        .expect(200);

      expect(restaurantResponse.body.rating).toBeGreaterThan(0);
      expect(restaurantResponse.body.total_reviews).toBeGreaterThan(0);
    });

    it('should handle favorite restaurant flow', async () => {
      // Customer adds restaurant to favorites
      const addFavoriteResponse = await request(app)
        .post(`/api/v1/restaurants/${restaurantId}/favorite`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(addFavoriteResponse.body.message).toContain('added to favorites');

      // Customer views their favorite restaurants
      const favoritesResponse = await request(app)
        .get('/api/v1/users/favorites')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(favoritesResponse.body.restaurants).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: restaurantId,
            name: restaurantFixtures.basicRestaurant.name
          })
        ])
      );

      // Customer removes restaurant from favorites
      const removeFavoriteResponse = await request(app)
        .delete(`/api/v1/restaurants/${restaurantId}/favorite`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(removeFavoriteResponse.body.message).toContain('removed from favorites');

      // Verify restaurant is no longer in favorites
      const updatedFavoritesResponse = await request(app)
        .get('/api/v1/users/favorites')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(updatedFavoritesResponse.body.restaurants).not.toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: restaurantId })
        ])
      );
    });
  });

  describe('Error Handling in Order Flow', () => {
    it('should handle restaurant closure during order', async () => {
      // Create order
      const orderData = {
        restaurant_id: restaurantId,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 1
          }
        ],
        delivery_address_id: deliveryAddressId,
        payment_method: 'cash'
      };

      const createOrderResponse = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(orderData)
        .expect(201);

      const errorOrderId = createOrderResponse.body.id;

      // Restaurant closes (admin updates restaurant status)
      await request(app)
        .put(`/api/v1/restaurants/${restaurantId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          is_accepting_orders: false,
          status: 'closed'
        })
        .expect(200);

      // Try to create another order - should fail
      await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(orderData)
        .expect(400);

      // Reopen restaurant
      await request(app)
        .put(`/api/v1/restaurants/${restaurantId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          is_accepting_orders: true,
          status: 'active'
        })
        .expect(200);
    });

    it('should handle menu item unavailability', async () => {
      // Make menu item unavailable
      await request(app)
        .put(`/api/v1/menu-items/${menuItemId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          is_available: false
        })
        .expect(200);

      // Try to create order with unavailable item
      const orderData = {
        restaurant_id: restaurantId,
        items: [
          {
            menu_item_id: menuItemId,
            quantity: 1
          }
        ],
        delivery_address_id: deliveryAddressId,
        payment_method: 'cash'
      };

      await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(orderData)
        .expect(400);

      // Make menu item available again
      await request(app)
        .put(`/api/v1/menu-items/${menuItemId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          is_available: true
        })
        .expect(200);
    });
  });
});





