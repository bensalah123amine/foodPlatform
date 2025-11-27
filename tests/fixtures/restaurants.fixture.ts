export const restaurantFixtures = {
  /**
   * Basic restaurant
   */
  basicRestaurant: {
    id: 1,
    owner_id: 3,
    category_id: 1,
    name: 'Test Restaurant',
    name_ar: 'مطعم تجريبي',
    slug: 'test-restaurant',
    description: 'A test restaurant for testing purposes',
    description_ar: 'مطعم تجريبي لأغراض الاختبار',
    logo: 'https://example.com/logo.jpg',
    cover_image: 'https://example.com/cover.jpg',
    phone: '+1234567890',
    email: 'info@testrestaurant.com',
    address: '123 Test Street, Test City',
    city_id: 1,
    latitude: 40.7128,
    longitude: -74.0060,
    status: 'active',
    rating: 4.5,
    total_reviews: 100,
    delivery_time_min: 30,
    delivery_time_max: 45,
    minimum_order: 15.00,
    delivery_fee: 3.99,
    commission_rate: 0.15,
    is_featured: true,
    is_accepting_orders: true,
    opens_at: '09:00',
    closes_at: '22:00',
    created_at: new Date('2023-01-01'),
    updated_at: new Date('2023-01-01'),
    deleted_at: null
  },

  /**
   * Inactive restaurant
   */
  inactiveRestaurant: {
    id: 2,
    owner_id: 3,
    category_id: 2,
    name: 'Inactive Restaurant',
    name_ar: 'مطعم غير نشط',
    slug: 'inactive-restaurant',
    description: 'An inactive restaurant',
    description_ar: 'مطعم غير نشط',
    logo: 'https://example.com/inactive-logo.jpg',
    cover_image: 'https://example.com/inactive-cover.jpg',
    phone: '+1234567891',
    email: 'info@inactiverestaurant.com',
    address: '456 Inactive Street, Test City',
    city_id: 1,
    latitude: 40.7589,
    longitude: -73.9851,
    status: 'inactive',
    rating: 3.2,
    total_reviews: 25,
    delivery_time_min: 35,
    delivery_time_max: 50,
    minimum_order: 20.00,
    delivery_fee: 4.99,
    commission_rate: 0.12,
    is_featured: false,
    is_accepting_orders: false,
    opens_at: '10:00',
    closes_at: '21:00',
    created_at: new Date('2023-01-01'),
    updated_at: new Date('2023-01-01'),
    deleted_at: null
  },

  /**
   * Restaurant not accepting orders
   */
  closedRestaurant: {
    id: 3,
    owner_id: 3,
    category_id: 1,
    name: 'Closed Restaurant',
    name_ar: 'مطعم مغلق',
    slug: 'closed-restaurant',
    description: 'A restaurant that is closed',
    description_ar: 'مطعم مغلق',
    logo: 'https://example.com/closed-logo.jpg',
    cover_image: 'https://example.com/closed-cover.jpg',
    phone: '+1234567892',
    email: 'info@closedrestaurant.com',
    address: '789 Closed Street, Test City',
    city_id: 1,
    latitude: 40.7505,
    longitude: -73.9934,
    status: 'active',
    rating: 4.0,
    total_reviews: 50,
    delivery_time_min: 25,
    delivery_time_max: 40,
    minimum_order: 12.00,
    delivery_fee: 2.99,
    commission_rate: 0.18,
    is_featured: false,
    is_accepting_orders: false,
    opens_at: '08:00',
    closes_at: '20:00',
    created_at: new Date('2023-01-01'),
    updated_at: new Date('2023-01-01'),
    deleted_at: null
  },

  /**
   * Restaurant creation data
   */
  createRestaurantData: {
    owner_id: 3,
    category_id: 1,
    name: 'New Restaurant',
    name_ar: 'مطعم جديد',
    slug: 'new-restaurant',
    description: 'A newly created restaurant',
    description_ar: 'مطعم جديد تم إنشاؤه',
    phone: '+1234567893',
    email: 'info@newrestaurant.com',
    address: '321 New Street, Test City',
    city_id: 1,
    latitude: 40.7831,
    longitude: -73.9712,
    delivery_time_min: 30,
    delivery_time_max: 45,
    minimum_order: 15.00,
    delivery_fee: 3.99,
    commission_rate: 0.15,
    opens_at: '09:00',
    closes_at: '22:00'
  },

  /**
   * Restaurant update data
   */
  updateRestaurantData: {
    name: 'Updated Restaurant Name',
    name_ar: 'اسم مطعم محدث',
    description: 'Updated restaurant description',
    description_ar: 'وصف مطعم محدث',
    phone: '+1234567894',
    email: 'updated@restaurant.com',
    address: 'Updated Address, Test City',
    delivery_time_min: 25,
    delivery_time_max: 40,
    minimum_order: 18.00,
    delivery_fee: 4.50,
    opens_at: '08:30',
    closes_at: '23:00'
  },

  /**
   * Restaurant search filters
   */
  searchFilters: {
    city_id: 1,
    category_id: 1,
    min_rating: 4.0,
    max_delivery_time: 45,
    max_delivery_fee: 5.00,
    min_order_amount: 10.00,
    is_featured: true,
    is_accepting_orders: true
  },

  /**
   * Restaurant categories
   */
  categories: [
    {
      id: 1,
      name: 'Fast Food',
      name_ar: 'وجبات سريعة',
      description: 'Quick and convenient meals',
      description_ar: 'وجبات سريعة ومريحة',
      icon: 'fast-food-icon',
      is_active: true,
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01')
    },
    {
      id: 2,
      name: 'Italian',
      name_ar: 'إيطالي',
      description: 'Authentic Italian cuisine',
      description_ar: 'مطبخ إيطالي أصيل',
      icon: 'italian-icon',
      is_active: true,
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01')
    },
    {
      id: 3,
      name: 'Asian',
      name_ar: 'آسيوي',
      description: 'Asian cuisine and flavors',
      description_ar: 'مطبخ ونكهات آسيوية',
      icon: 'asian-icon',
      is_active: true,
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01')
    }
  ],

  /**
   * Restaurant menu items
   */
  menuItems: [
    {
      id: 1,
      restaurant_id: 1,
      category_id: 1,
      name: 'Test Burger',
      name_ar: 'برجر تجريبي',
      description: 'A delicious test burger',
      description_ar: 'برجر لذيذ للاختبار',
      price: 12.99,
      image: 'https://example.com/burger.jpg',
      is_available: true,
      preparation_time: 15,
      calories: 650,
      allergens: ['gluten', 'dairy'],
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01')
    },
    {
      id: 2,
      restaurant_id: 1,
      category_id: 1,
      name: 'Test Pizza',
      name_ar: 'بيتزا تجريبية',
      description: 'A tasty test pizza',
      description_ar: 'بيتزا لذيذة للاختبار',
      price: 18.99,
      image: 'https://example.com/pizza.jpg',
      is_available: true,
      preparation_time: 20,
      calories: 800,
      allergens: ['gluten', 'dairy'],
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01')
    }
  ],

  /**
   * Restaurant reviews
   */
  reviews: [
    {
      id: 1,
      user_id: 1,
      restaurant_id: 1,
      order_id: 1,
      rating: 5,
      comment: 'Excellent food and service!',
      comment_ar: 'طعام وخدمة ممتازة!',
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01'),
      deleted_at: null
    },
    {
      id: 2,
      user_id: 2,
      restaurant_id: 1,
      order_id: 2,
      rating: 4,
      comment: 'Good food, fast delivery',
      comment_ar: 'طعام جيد، توصيل سريع',
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01'),
      deleted_at: null
    }
  ]
};





