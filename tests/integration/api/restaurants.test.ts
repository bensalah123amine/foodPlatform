import request from 'supertest';
import { app } from '@/app';
import { DatabaseHelper } from '../../helpers/database.helper';
import { AuthHelper } from '../../helpers/auth.helper';
import { restaurantFixtures } from '../../fixtures/restaurants.fixture';
import { userFixtures } from '../../fixtures/users.fixture';

describe('Restaurants API Integration Tests', () => {
  let authToken: string;
  let adminToken: string;
  let ownerToken: string;
  let restaurantId: number;
  let categoryId: number;

  beforeAll(async () => {
    // Set up test data
    const customer = await DatabaseHelper.insert('users', userFixtures.customer);
    const admin = await DatabaseHelper.insert('users', userFixtures.admin);
    const owner = await DatabaseHelper.insert('users', userFixtures.restaurantOwner);

    authToken = AuthHelper.generateTestToken({ id: customer.id, email: customer.email, role: customer.role });
    adminToken = AuthHelper.generateTestToken({ id: admin.id, email: admin.email, role: admin.role });
    ownerToken = AuthHelper.generateTestToken({ id: owner.id, email: owner.email, role: owner.role });

    // Create category
    const category = await DatabaseHelper.insert('categories', restaurantFixtures.categories[0]);
    categoryId = category.id;

    // Create restaurant
    const restaurant = await DatabaseHelper.insert('restaurants', {
      ...restaurantFixtures.basicRestaurant,
      owner_id: owner.id,
      category_id: categoryId
    });
    restaurantId = restaurant.id;
  });

  afterAll(async () => {
    // Clean up test data
    await DatabaseHelper.truncateTables([
      'menu_items',
      'reviews',
      'restaurants',
      'categories',
      'users'
    ]);
  });

  describe('GET /api/v1/restaurants', () => {
    it('should get restaurants list successfully', async () => {
      const response = await request(app)
        .get('/api/v1/restaurants')
        .expect(200);

      expect(response.body).toHaveProperty('restaurants');
      expect(response.body).toHaveProperty('meta');
      expect(Array.isArray(response.body.restaurants)).toBe(true);
      expect(response.body.restaurants.length).toBeGreaterThan(0);
    });

    it('should filter restaurants by category', async () => {
      const response = await request(app)
        .get(`/api/v1/restaurants?category_id=${categoryId}`)
        .expect(200);

      expect(response.body.restaurants).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ category_id: categoryId })
        ])
      );
    });

    it('should filter restaurants by city', async () => {
      const response = await request(app)
        .get('/api/v1/restaurants?city_id=1')
        .expect(200);

      expect(response.body.restaurants).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ city_id: 1 })
        ])
      );
    });

    it('should filter restaurants by minimum rating', async () => {
      const response = await request(app)
        .get('/api/v1/restaurants?min_rating=4.0')
        .expect(200);

      response.body.restaurants.forEach((restaurant: any) => {
        expect(restaurant.rating).toBeGreaterThanOrEqual(4.0);
      });
    });

    it('should search restaurants by name', async () => {
      const response = await request(app)
        .get('/api/v1/restaurants?search=Test')
        .expect(200);

      expect(response.body.restaurants).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            name: expect.stringMatching(/Test/i)
          })
        ])
      );
    });

    it('should paginate restaurants', async () => {
      const response = await request(app)
        .get('/api/v1/restaurants?page=1&limit=5')
        .expect(200);

      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(5);
      expect(response.body.restaurants.length).toBeLessThanOrEqual(5);
    });
  });

  describe('GET /api/v1/restaurants/:id', () => {
    it('should get restaurant by ID successfully', async () => {
      const response = await request(app)
        .get(`/api/v1/restaurants/${restaurantId}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', restaurantId);
      expect(response.body).toHaveProperty('name');
      expect(response.body).toHaveProperty('description');
      expect(response.body).toHaveProperty('rating');
    });

    it('should return 404 for non-existing restaurant', async () => {
      const response = await request(app)
        .get('/api/v1/restaurants/999')
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not found');
    });

    it('should include menu items when requested', async () => {
      // Create menu items
      await DatabaseHelper.insert('menu_items', {
        ...restaurantFixtures.menuItems[0],
        restaurant_id: restaurantId
      });

      const response = await request(app)
        .get(`/api/v1/restaurants/${restaurantId}?include_menu=true`)
        .expect(200);

      expect(response.body).toHaveProperty('menu_items');
      expect(Array.isArray(response.body.menu_items)).toBe(true);
    });

    it('should include reviews when requested', async () => {
      // Create review
      await DatabaseHelper.insert('reviews', {
        ...restaurantFixtures.reviews[0],
        restaurant_id: restaurantId
      });

      const response = await request(app)
        .get(`/api/v1/restaurants/${restaurantId}?include_reviews=true`)
        .expect(200);

      expect(response.body).toHaveProperty('reviews');
      expect(Array.isArray(response.body.reviews)).toBe(true);
    });
  });

  describe('POST /api/v1/restaurants', () => {
    it('should create restaurant successfully (admin)', async () => {
      const restaurantData = {
        ...restaurantFixtures.createRestaurantData,
        category_id: categoryId
      };

      const response = await request(app)
        .post('/api/v1/restaurants')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(restaurantData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('name', restaurantData.name);
      expect(response.body).toHaveProperty('slug', restaurantData.slug);
    });

    it('should create restaurant successfully (restaurant owner)', async () => {
      const restaurantData = {
        ...restaurantFixtures.createRestaurantData,
        name: 'Owner Restaurant',
        slug: 'owner-restaurant',
        category_id: categoryId
      };

      const response = await request(app)
        .post('/api/v1/restaurants')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(restaurantData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('name', restaurantData.name);
    });

    it('should return 401 without authorization', async () => {
      const response = await request(app)
        .post('/api/v1/restaurants')
        .send(restaurantFixtures.createRestaurantData)
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return 403 for customer role', async () => {
      const response = await request(app)
        .post('/api/v1/restaurants')
        .set('Authorization', `Bearer ${authToken}`)
        .send(restaurantFixtures.createRestaurantData)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Forbidden');
    });

    it('should return 400 for invalid data', async () => {
      const invalidData = {
        name: '', // empty name
        slug: 'test-restaurant',
        phone: '123', // invalid phone
        email: 'invalid-email'
      };

      const response = await request(app)
        .post('/api/v1/restaurants')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('validation');
    });
  });

  describe('PUT /api/v1/restaurants/:id', () => {
    it('should update restaurant successfully (owner)', async () => {
      const updateData = restaurantFixtures.updateRestaurantData;

      const response = await request(app)
        .put(`/api/v1/restaurants/${restaurantId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('name', updateData.name);
      expect(response.body).toHaveProperty('phone', updateData.phone);
    });

    it('should update restaurant successfully (admin)', async () => {
      const updateData = {
        name: 'Admin Updated Restaurant',
        description: 'Updated by admin'
      };

      const response = await request(app)
        .put(`/api/v1/restaurants/${restaurantId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('name', updateData.name);
    });

    it('should return 403 for non-owner', async () => {
      const response = await request(app)
        .put(`/api/v1/restaurants/${restaurantId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(restaurantFixtures.updateRestaurantData)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Forbidden');
    });

    it('should return 404 for non-existing restaurant', async () => {
      const response = await request(app)
        .put('/api/v1/restaurants/999')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(restaurantFixtures.updateRestaurantData)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not found');
    });
  });

  describe('DELETE /api/v1/restaurants/:id', () => {
    it('should delete restaurant successfully (admin)', async () => {
      // Create a restaurant to delete
      const restaurantToDelete = await DatabaseHelper.insert('restaurants', {
        ...restaurantFixtures.basicRestaurant,
        name: 'To Delete Restaurant',
        slug: 'to-delete-restaurant',
        category_id: categoryId
      });

      const response = await request(app)
        .delete(`/api/v1/restaurants/${restaurantToDelete.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('deleted');
    });

    it('should return 403 for non-admin', async () => {
      const response = await request(app)
        .delete(`/api/v1/restaurants/${restaurantId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Forbidden');
    });

    it('should return 404 for non-existing restaurant', async () => {
      const response = await request(app)
        .delete('/api/v1/restaurants/999')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not found');
    });
  });

  describe('GET /api/v1/restaurants/:id/menu', () => {
    it('should get restaurant menu successfully', async () => {
      // Create menu items
      await DatabaseHelper.insert('menu_items', {
        ...restaurantFixtures.menuItems[0],
        restaurant_id: restaurantId
      });

      const response = await request(app)
        .get(`/api/v1/restaurants/${restaurantId}/menu`)
        .expect(200);

      expect(response.body).toHaveProperty('menu_items');
      expect(Array.isArray(response.body.menu_items)).toBe(true);
    });

    it('should filter menu items by category', async () => {
      const response = await request(app)
        .get(`/api/v1/restaurants/${restaurantId}/menu?category_id=1`)
        .expect(200);

      response.body.menu_items.forEach((item: any) => {
        expect(item.category_id).toBe(1);
      });
    });

    it('should return 404 for non-existing restaurant', async () => {
      const response = await request(app)
        .get('/api/v1/restaurants/999/menu')
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not found');
    });
  });

  describe('GET /api/v1/restaurants/:id/reviews', () => {
    it('should get restaurant reviews successfully', async () => {
      // Create reviews
      await DatabaseHelper.insert('reviews', {
        ...restaurantFixtures.reviews[0],
        restaurant_id: restaurantId
      });

      const response = await request(app)
        .get(`/api/v1/restaurants/${restaurantId}/reviews`)
        .expect(200);

      expect(response.body).toHaveProperty('reviews');
      expect(response.body).toHaveProperty('meta');
      expect(Array.isArray(response.body.reviews)).toBe(true);
    });

    it('should paginate reviews', async () => {
      const response = await request(app)
        .get(`/api/v1/restaurants/${restaurantId}/reviews?page=1&limit=5`)
        .expect(200);

      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(5);
    });

    it('should filter reviews by rating', async () => {
      const response = await request(app)
        .get(`/api/v1/restaurants/${restaurantId}/reviews?min_rating=4`)
        .expect(200);

      response.body.reviews.forEach((review: any) => {
        expect(review.rating).toBeGreaterThanOrEqual(4);
      });
    });
  });

  describe('GET /api/v1/restaurants/categories', () => {
    it('should get restaurant categories successfully', async () => {
      const response = await request(app)
        .get('/api/v1/restaurants/categories')
        .expect(200);

      expect(response.body).toHaveProperty('categories');
      expect(Array.isArray(response.body.categories)).toBe(true);
      expect(response.body.categories.length).toBeGreaterThan(0);
    });

    it('should filter active categories only', async () => {
      const response = await request(app)
        .get('/api/v1/restaurants/categories?is_active=true')
        .expect(200);

      response.body.categories.forEach((category: any) => {
        expect(category.is_active).toBe(true);
      });
    });
  });

  describe('POST /api/v1/restaurants/:id/favorite', () => {
    it('should add restaurant to favorites', async () => {
      const response = await request(app)
        .post(`/api/v1/restaurants/${restaurantId}/favorite`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('added to favorites');
    });

    it('should return 401 without authorization', async () => {
      const response = await request(app)
        .post(`/api/v1/restaurants/${restaurantId}/favorite`)
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return 404 for non-existing restaurant', async () => {
      const response = await request(app)
        .post('/api/v1/restaurants/999/favorite')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not found');
    });
  });

  describe('DELETE /api/v1/restaurants/:id/favorite', () => {
    it('should remove restaurant from favorites', async () => {
      const response = await request(app)
        .delete(`/api/v1/restaurants/${restaurantId}/favorite`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('removed from favorites');
    });

    it('should return 401 without authorization', async () => {
      const response = await request(app)
        .delete(`/api/v1/restaurants/${restaurantId}/favorite`)
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Unauthorized');
    });
  });
});





