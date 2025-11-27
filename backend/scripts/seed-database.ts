#!/usr/bin/env ts-node

import { config } from 'dotenv';
import { Pool } from 'pg';
import { hashPassword } from '../src/shared/utils';
import { logger } from '../src/infrastructure/monitoring/logger';

// Load environment variables
config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'food_platform',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
};

const db = new Pool(dbConfig);

interface SeedData {
  countries: any[];
  cities: any[];
  categories: any[];
  users: any[];
  restaurants: any[];
  menuItems: any[];
  promoCodes: any[];
}

const seedData: SeedData = {
  countries: [
    { code: 'US', name: 'United States', name_ar: 'الولايات المتحدة' },
    { code: 'CA', name: 'Canada', name_ar: 'كندا' },
    { code: 'UK', name: 'United Kingdom', name_ar: 'المملكة المتحدة' },
    { code: 'AE', name: 'United Arab Emirates', name_ar: 'الإمارات العربية المتحدة' },
    { code: 'SA', name: 'Saudi Arabia', name_ar: 'المملكة العربية السعودية' }
  ],

  cities: [
    { country_code: 'US', name: 'New York', name_ar: 'نيويورك', latitude: 40.7128, longitude: -74.0060 },
    { country_code: 'US', name: 'Los Angeles', name_ar: 'لوس أنجلوس', latitude: 34.0522, longitude: -118.2437 },
    { country_code: 'US', name: 'Chicago', name_ar: 'شيكاغو', latitude: 41.8781, longitude: -87.6298 },
    { country_code: 'CA', name: 'Toronto', name_ar: 'تورونتو', latitude: 43.6532, longitude: -79.3832 },
    { country_code: 'UK', name: 'London', name_ar: 'لندن', latitude: 51.5074, longitude: -0.1278 },
    { country_code: 'AE', name: 'Dubai', name_ar: 'دبي', latitude: 25.2048, longitude: 55.2708 },
    { country_code: 'SA', name: 'Riyadh', name_ar: 'الرياض', latitude: 24.7136, longitude: 46.6753 }
  ],

  categories: [
    { name: 'Fast Food', name_ar: 'وجبات سريعة', description: 'Quick and convenient meals', icon: 'fast-food-icon' },
    { name: 'Italian', name_ar: 'إيطالي', description: 'Authentic Italian cuisine', icon: 'italian-icon' },
    { name: 'Asian', name_ar: 'آسيوي', description: 'Asian cuisine and flavors', icon: 'asian-icon' },
    { name: 'Mexican', name_ar: 'مكسيكي', description: 'Mexican and Tex-Mex dishes', icon: 'mexican-icon' },
    { name: 'Mediterranean', name_ar: 'متوسطي', description: 'Mediterranean cuisine', icon: 'mediterranean-icon' },
    { name: 'Desserts', name_ar: 'حلويات', description: 'Sweet treats and desserts', icon: 'dessert-icon' },
    { name: 'Beverages', name_ar: 'مشروبات', description: 'Drinks and beverages', icon: 'beverage-icon' },
    { name: 'Healthy', name_ar: 'صحي', description: 'Healthy and nutritious options', icon: 'healthy-icon' }
  ],

  users: [
    {
      email: 'admin@foodplatform.com',
      phone: '+1234567890',
      password: 'AdminPassword123!',
      full_name: 'System Administrator',
      role: 'admin',
      country_code: 'US',
      city_id: 1,
      date_of_birth: '1985-01-01',
      is_active: true,
      is_verified: true
    },
    {
      email: 'owner@restaurant.com',
      phone: '+1234567891',
      password: 'OwnerPassword123!',
      full_name: 'Restaurant Owner',
      role: 'restaurant_owner',
      country_code: 'US',
      city_id: 1,
      date_of_birth: '1988-05-15',
      is_active: true,
      is_verified: true
    },
    {
      email: 'customer@example.com',
      phone: '+1234567892',
      password: 'CustomerPassword123!',
      full_name: 'John Customer',
      role: 'customer',
      country_code: 'US',
      city_id: 1,
      date_of_birth: '1990-12-25',
      is_active: true,
      is_verified: true
    },
    {
      email: 'driver@delivery.com',
      phone: '+1234567893',
      password: 'DriverPassword123!',
      full_name: 'Delivery Driver',
      role: 'delivery_driver',
      country_code: 'US',
      city_id: 1,
      date_of_birth: '1992-08-10',
      is_active: true,
      is_verified: true
    }
  ],

  restaurants: [
    {
      owner_id: 2, // Will be updated after user creation
      category_id: 1, // Fast Food
      name: 'Burger Palace',
      name_ar: 'قصر البرجر',
      slug: 'burger-palace',
      description: 'The best burgers in town with fresh ingredients',
      description_ar: 'أفضل البرجر في المدينة بمكونات طازجة',
      phone: '+1234567890',
      email: 'info@burgerpalace.com',
      address: '123 Main Street, New York, NY 10001',
      city_id: 1,
      latitude: 40.7128,
      longitude: -74.0060,
      status: 'active',
      rating: 4.5,
      total_reviews: 150,
      delivery_time_min: 25,
      delivery_time_max: 40,
      minimum_order: 15.00,
      delivery_fee: 3.99,
      commission_rate: 0.15,
      is_featured: true,
      is_accepting_orders: true,
      opens_at: '09:00',
      closes_at: '23:00'
    },
    {
      owner_id: 2,
      category_id: 2, // Italian
      name: 'Mama Mia Pizzeria',
      name_ar: 'بيتزا ماما ميا',
      slug: 'mama-mia-pizzeria',
      description: 'Authentic Italian pizza and pasta',
      description_ar: 'بيتزا ومعكرونة إيطالية أصيلة',
      phone: '+1234567891',
      email: 'info@mamamia.com',
      address: '456 Italian Way, New York, NY 10002',
      city_id: 1,
      latitude: 40.7589,
      longitude: -73.9851,
      status: 'active',
      rating: 4.8,
      total_reviews: 200,
      delivery_time_min: 30,
      delivery_time_max: 45,
      minimum_order: 20.00,
      delivery_fee: 4.99,
      commission_rate: 0.12,
      is_featured: true,
      is_accepting_orders: true,
      opens_at: '10:00',
      closes_at: '22:00'
    },
    {
      owner_id: 2,
      category_id: 3, // Asian
      name: 'Golden Dragon',
      name_ar: 'التنين الذهبي',
      slug: 'golden-dragon',
      description: 'Traditional Chinese cuisine',
      description_ar: 'مطبخ صيني تقليدي',
      phone: '+1234567892',
      email: 'info@goldendragon.com',
      address: '789 Chinatown St, New York, NY 10003',
      city_id: 1,
      latitude: 40.7505,
      longitude: -73.9934,
      status: 'active',
      rating: 4.3,
      total_reviews: 120,
      delivery_time_min: 35,
      delivery_time_max: 50,
      minimum_order: 18.00,
      delivery_fee: 3.50,
      commission_rate: 0.18,
      is_featured: false,
      is_accepting_orders: true,
      opens_at: '11:00',
      closes_at: '23:30'
    }
  ],

  menuItems: [
    // Burger Palace items
    {
      restaurant_id: 1, // Will be updated after restaurant creation
      category_id: 1,
      name: 'Classic Burger',
      name_ar: 'برجر كلاسيكي',
      description: 'Beef patty with lettuce, tomato, onion, and special sauce',
      description_ar: 'لحم بقري مع خس وطماطم وبصل وصلصة خاصة',
      price: 12.99,
      image: 'https://example.com/classic-burger.jpg',
      is_available: true,
      preparation_time: 15,
      calories: 650,
      allergens: ['gluten', 'dairy']
    },
    {
      restaurant_id: 1,
      category_id: 1,
      name: 'Cheese Burger',
      name_ar: 'برجر بالجبن',
      description: 'Classic burger with melted cheese',
      description_ar: 'برجر كلاسيكي مع جبن مذاب',
      price: 14.99,
      image: 'https://example.com/cheese-burger.jpg',
      is_available: true,
      preparation_time: 18,
      calories: 750,
      allergens: ['gluten', 'dairy']
    },
    {
      restaurant_id: 1,
      category_id: 7, // Beverages
      name: 'Fresh Lemonade',
      name_ar: 'ليمونادة طازجة',
      description: 'Freshly squeezed lemonade',
      description_ar: 'ليمونادة معصورة طازجة',
      price: 3.99,
      image: 'https://example.com/lemonade.jpg',
      is_available: true,
      preparation_time: 5,
      calories: 120,
      allergens: []
    },
    // Mama Mia Pizzeria items
    {
      restaurant_id: 2,
      category_id: 2,
      name: 'Margherita Pizza',
      name_ar: 'بيتزا مارجريتا',
      description: 'Classic pizza with tomato, mozzarella, and basil',
      description_ar: 'بيتزا كلاسيكية مع طماطم وموزاريلا وريحان',
      price: 18.99,
      image: 'https://example.com/margherita.jpg',
      is_available: true,
      preparation_time: 20,
      calories: 800,
      allergens: ['gluten', 'dairy']
    },
    {
      restaurant_id: 2,
      category_id: 2,
      name: 'Pepperoni Pizza',
      name_ar: 'بيتزا بيبروني',
      description: 'Pizza topped with pepperoni and mozzarella',
      description_ar: 'بيتزا مغطاة بالبيبروني والموزاريلا',
      price: 21.99,
      image: 'https://example.com/pepperoni.jpg',
      is_available: true,
      preparation_time: 22,
      calories: 900,
      allergens: ['gluten', 'dairy']
    },
    {
      restaurant_id: 2,
      category_id: 2,
      name: 'Spaghetti Carbonara',
      name_ar: 'سباغيتي كاربونارا',
      description: 'Creamy pasta with bacon and parmesan',
      description_ar: 'معكرونة كريمية مع لحم مقدد وجبن بارميزان',
      price: 16.99,
      image: 'https://example.com/carbonara.jpg',
      is_available: true,
      preparation_time: 25,
      calories: 700,
      allergens: ['gluten', 'dairy', 'eggs']
    }
  ],

  promoCodes: [
    {
      code: 'WELCOME10',
      description: 'Welcome discount for new users',
      discount_type: 'percentage',
      discount_value: 10,
      minimum_order_amount: 20.00,
      maximum_discount: 5.00,
      usage_limit: 1000,
      used_count: 0,
      is_active: true,
      valid_from: new Date(),
      valid_until: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year from now
    },
    {
      code: 'FREEDELIVERY',
      description: 'Free delivery on orders over $30',
      discount_type: 'fixed',
      discount_value: 3.99,
      minimum_order_amount: 30.00,
      maximum_discount: 3.99,
      usage_limit: 500,
      used_count: 0,
      is_active: true,
      valid_from: new Date(),
      valid_until: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000) // 6 months from now
    },
    {
      code: 'SAVE20',
      description: '20% off your first order',
      discount_type: 'percentage',
      discount_value: 20,
      minimum_order_amount: 25.00,
      maximum_discount: 10.00,
      usage_limit: 200,
      used_count: 0,
      is_active: true,
      valid_from: new Date(),
      valid_until: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) // 3 months from now
    }
  ]
};

async function seedDatabase() {
  const client = await db.connect();
  
  try {
    await client.query('BEGIN');

    logger.info('Starting database seeding...');

    // Seed countries
    logger.info('Seeding countries...');
    for (const country of seedData.countries) {
      await client.query(`
        INSERT INTO countries (code, name, name_ar, created_at, updated_at)
        VALUES ($1, $2, $3, NOW(), NOW())
        ON CONFLICT (code) DO NOTHING
      `, [country.code, country.name, country.name_ar]);
    }

    // Seed cities
    logger.info('Seeding cities...');
    for (const city of seedData.cities) {
      await client.query(`
        INSERT INTO cities (country_code, name, name_ar, latitude, longitude, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
        ON CONFLICT (country_code, name) DO NOTHING
      `, [city.country_code, city.name, city.name_ar, city.latitude, city.longitude]);
    }

    // Seed categories
    logger.info('Seeding categories...');
    for (const category of seedData.categories) {
      await client.query(`
        INSERT INTO categories (name, name_ar, description, description_ar, icon, is_active, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW())
        ON CONFLICT (name) DO NOTHING
      `, [category.name, category.name_ar, category.description, category.description_ar, category.icon]);
    }

    // Seed users
    logger.info('Seeding users...');
    const userIds: number[] = [];
    for (const user of seedData.users) {
      const hashedPassword = await hashPassword(user.password);
      const result = await client.query(`
        INSERT INTO users (email, phone, password_hash, full_name, role, country_code, city_id, date_of_birth, is_active, is_verified, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
        ON CONFLICT (email) DO NOTHING
        RETURNING id
      `, [
        user.email, user.phone, hashedPassword, user.full_name, user.role,
        user.country_code, user.city_id, user.date_of_birth, user.is_active, user.is_verified
      ]);
      
      if (result.rows.length > 0) {
        userIds.push(result.rows[0].id);
      }
    }

    // Update restaurant owner IDs
    const restaurantOwnerId = userIds.find((_, index) => seedData.users[index].role === 'restaurant_owner');
    if (restaurantOwnerId) {
      seedData.restaurants.forEach(restaurant => {
        restaurant.owner_id = restaurantOwnerId;
      });
    }

    // Seed restaurants
    logger.info('Seeding restaurants...');
    const restaurantIds: number[] = [];
    for (const restaurant of seedData.restaurants) {
      const result = await client.query(`
        INSERT INTO restaurants (owner_id, category_id, name, name_ar, slug, description, description_ar, phone, email, address, city_id, latitude, longitude, status, rating, total_reviews, delivery_time_min, delivery_time_max, minimum_order, delivery_fee, commission_rate, is_featured, is_accepting_orders, opens_at, closes_at, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, NOW(), NOW())
        ON CONFLICT (slug) DO NOTHING
        RETURNING id
      `, [
        restaurant.owner_id, restaurant.category_id, restaurant.name, restaurant.name_ar,
        restaurant.slug, restaurant.description, restaurant.description_ar, restaurant.phone,
        restaurant.email, restaurant.address, restaurant.city_id, restaurant.latitude,
        restaurant.longitude, restaurant.status, restaurant.rating, restaurant.total_reviews,
        restaurant.delivery_time_min, restaurant.delivery_time_max, restaurant.minimum_order,
        restaurant.delivery_fee, restaurant.commission_rate, restaurant.is_featured,
        restaurant.is_accepting_orders, restaurant.opens_at, restaurant.closes_at
      ]);
      
      if (result.rows.length > 0) {
        restaurantIds.push(result.rows[0].id);
      }
    }

    // Update menu item restaurant IDs
    seedData.menuItems.forEach((item, index) => {
      if (index < 3) {
        item.restaurant_id = restaurantIds[0] || 1; // Burger Palace
      } else if (index < 6) {
        item.restaurant_id = restaurantIds[1] || 2; // Mama Mia
      } else {
        item.restaurant_id = restaurantIds[2] || 3; // Golden Dragon
      }
    });

    // Seed menu items
    logger.info('Seeding menu items...');
    for (const item of seedData.menuItems) {
      await client.query(`
        INSERT INTO menu_items (restaurant_id, category_id, name, name_ar, description, description_ar, price, image, is_available, preparation_time, calories, allergens, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
        ON CONFLICT (restaurant_id, name) DO NOTHING
      `, [
        item.restaurant_id, item.category_id, item.name, item.name_ar,
        item.description, item.description_ar, item.price, item.image,
        item.is_available, item.preparation_time, item.calories, JSON.stringify(item.allergens)
      ]);
    }

    // Seed promo codes
    logger.info('Seeding promo codes...');
    for (const promo of seedData.promoCodes) {
      await client.query(`
        INSERT INTO promo_codes (code, description, discount_type, discount_value, minimum_order_amount, maximum_discount, usage_limit, used_count, is_active, valid_from, valid_until, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW())
        ON CONFLICT (code) DO NOTHING
      `, [
        promo.code, promo.description, promo.discount_type, promo.discount_value,
        promo.minimum_order_amount, promo.maximum_discount, promo.usage_limit,
        promo.used_count, promo.is_active, promo.valid_from, promo.valid_until
      ]);
    }

    await client.query('COMMIT');
    logger.info('Database seeding completed successfully!');

    // Print summary
    const counts = await Promise.all([
      client.query('SELECT COUNT(*) FROM countries'),
      client.query('SELECT COUNT(*) FROM cities'),
      client.query('SELECT COUNT(*) FROM categories'),
      client.query('SELECT COUNT(*) FROM users'),
      client.query('SELECT COUNT(*) FROM restaurants'),
      client.query('SELECT COUNT(*) FROM menu_items'),
      client.query('SELECT COUNT(*) FROM promo_codes')
    ]);

    logger.info('Seeding Summary:');
    logger.info(`- Countries: ${counts[0].rows[0].count}`);
    logger.info(`- Cities: ${counts[1].rows[0].count}`);
    logger.info(`- Categories: ${counts[2].rows[0].count}`);
    logger.info(`- Users: ${counts[3].rows[0].count}`);
    logger.info(`- Restaurants: ${counts[4].rows[0].count}`);
    logger.info(`- Menu Items: ${counts[5].rows[0].count}`);
    logger.info(`- Promo Codes: ${counts[6].rows[0].count}`);

  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Database seeding failed:', error);
    throw error;
  } finally {
    client.release();
    await db.end();
  }
}

// Run the seeding if this script is executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => {
      logger.info('Seeding process completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Seeding process failed:', error);
      process.exit(1);
    });
}

export { seedDatabase };