import { Pool } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'food_delivery',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

async function seedMenuData() {
  const client = await pool.connect();
  
  try {
    console.log('🌱 Starting to seed menu data...');
    
    // Get the first restaurant from the database
    const restaurantResult = await client.query(`
      SELECT id, name FROM food_delivery.restaurants LIMIT 1
    `);
    
    if (restaurantResult.rows.length === 0) {
      console.log('❌ No restaurants found in the database. Please add restaurants first.');
      return;
    }
    
    const restaurant = restaurantResult.rows[0];
    console.log(`✅ Found restaurant: ${restaurant.name} (ID: ${restaurant.id})`);
    
    // Create menu categories for the restaurant
    const categoriesData = [
      {
        name: 'Appetizers',
        name_ar: 'المقبلات',
        description: 'Start your meal with our delicious appetizers',
        description_ar: 'ابدأ وجبتك مع المقبلات اللذيذة',
        sort_order: 1
      },
      {
        name: 'Main Courses',
        name_ar: 'الأطباق الرئيسية',
        description: 'Our signature main dishes',
        description_ar: 'أطباقنا الرئيسية المميزة',
        sort_order: 2
      },
      {
        name: 'Desserts',
        name_ar: 'الحلويات',
        description: 'Sweet endings to your meal',
        description_ar: 'نهايات حلوة لوجبتك',
        sort_order: 3
      },
      {
        name: 'Beverages',
        name_ar: 'المشروبات',
        description: 'Refresh with our drinks',
        description_ar: 'انتعش مع مشروباتنا',
        sort_order: 4
      }
    ];
    
    const categoryIds = [];
    
    for (const categoryData of categoriesData) {
      const categoryResult = await client.query(`
        INSERT INTO food_delivery.menu_categories 
        (restaurant_id, name, name_ar, is_active, sort_order)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT DO NOTHING
        RETURNING id
      `, [
        restaurant.id,
        categoryData.name,
        categoryData.name_ar,
        true,
        categoryData.sort_order
      ]);
      
      if (categoryResult.rows.length > 0) {
        categoryIds.push(categoryResult.rows[0].id);
        console.log(`✅ Created category: ${categoryData.name}`);
      }
    }
    
    // Create menu items
    const menuItemsData = [
      // Appetizers
      {
        category_idx: 0,
        name: 'Caesar Salad',
        name_ar: 'سلطة قيصر',
        description: 'Fresh romaine lettuce with caesar dressing, parmesan cheese and croutons',
        description_ar: 'خس طازج مع صلصة قيصر وجبنة البارميزان وخبز محمص',
        price: 12.99,
        discount_price: null,
        image: 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=500',
        is_vegetarian: true,
        is_spicy: false,
        is_gluten_free: false,
        is_halal: true,
        calories: 250,
        preparation_time: 10,
        rating: 4.5
      },
      {
        category_idx: 0,
        name: 'Mozzarella Sticks',
        name_ar: 'أصابع الموزاريلا',
        description: 'Crispy mozzarella sticks served with marinara sauce',
        description_ar: 'أصابع موزاريلا مقرمشة مع صلصة مارينارا',
        price: 9.99,
        discount_price: 7.99,
        image: 'https://images.unsplash.com/photo-1562967914-608f82629710?w=500',
        is_vegetarian: true,
        is_spicy: false,
        is_gluten_free: false,
        is_halal: true,
        calories: 380,
        preparation_time: 15,
        rating: 4.3
      },
      {
        category_idx: 0,
        name: 'Chicken Wings',
        name_ar: 'أجنحة الدجاج',
        description: 'Spicy buffalo wings served with blue cheese dip',
        description_ar: 'أجنحة دجاج بافلو حارة مع صلصة الجبن الأزرق',
        price: 14.99,
        discount_price: null,
        image: 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=500',
        is_vegetarian: false,
        is_spicy: true,
        is_gluten_free: false,
        is_halal: true,
        calories: 320,
        preparation_time: 20,
        rating: 4.7
      },
      // Main Courses
      {
        category_idx: 1,
        name: 'Grilled Chicken Breast',
        name_ar: 'صدر دجاج مشوي',
        description: 'Tender grilled chicken breast with roasted vegetables',
        description_ar: 'صدر دجاج طري مشوي مع خضروات محمصة',
        price: 18.99,
        discount_price: null,
        image: 'https://images.unsplash.com/photo-1604186838347-9faaf0b83c8f?w=500',
        is_vegetarian: false,
        is_spicy: false,
        is_gluten_free: true,
        is_halal: true,
        calories: 450,
        preparation_time: 25,
        rating: 4.8
      },
      {
        category_idx: 1,
        name: 'Beef Burger',
        name_ar: 'برجر لحم بقري',
        description: 'Juicy beef patty with lettuce, tomato, onion and special sauce',
        description_ar: 'قطعة لحم بقري عصيرية مع الخس والطماطم والبصل والصلصة الخاصة',
        price: 15.99,
        discount_price: 12.99,
        image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500',
        is_vegetarian: false,
        is_spicy: false,
        is_gluten_free: false,
        is_halal: true,
        calories: 680,
        preparation_time: 20,
        rating: 4.6
      },
      {
        category_idx: 1,
        name: 'Margherita Pizza',
        name_ar: 'بيتزا مارغريتا',
        description: 'Classic pizza with tomato sauce, mozzarella and fresh basil',
        description_ar: 'بيتزا كلاسيكية مع صلصة الطماطم والموزاريلا والريحان الطازج',
        price: 16.99,
        discount_price: null,
        image: 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=500',
        is_vegetarian: true,
        is_spicy: false,
        is_gluten_free: false,
        is_halal: true,
        calories: 780,
        preparation_time: 15,
        rating: 4.9
      },
      {
        category_idx: 1,
        name: 'Fish and Chips',
        name_ar: 'السمك والبطاطس',
        description: 'Golden fried fish with crispy chips and tartar sauce',
        description_ar: 'سمك مقلي باللون الذهبي مع بطاطس مقرمشة وصلصة التارتار',
        price: 17.99,
        discount_price: null,
        image: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=500',
        is_vegetarian: false,
        is_spicy: false,
        is_gluten_free: false,
        is_halal: true,
        calories: 720,
        preparation_time: 20,
        rating: 4.4
      },
      // Desserts
      {
        category_idx: 2,
        name: 'Chocolate Brownie',
        name_ar: 'براوني الشوكولاتة',
        description: 'Warm chocolate brownie served with vanilla ice cream',
        description_ar: 'براوني شوكولاتة دافئ مع آيس كريم الفانيليا',
        price: 8.99,
        discount_price: null,
        image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500',
        is_vegetarian: true,
        is_spicy: false,
        is_gluten_free: false,
        is_halal: true,
        calories: 450,
        preparation_time: 10,
        rating: 4.8
      },
      {
        category_idx: 2,
        name: 'Cheesecake',
        name_ar: 'تشيز كيك',
        description: 'Creamy New York style cheesecake with berry compote',
        description_ar: 'تشيز كيك كريمي على طريقة نيويورك مع كومبوت التوت',
        price: 9.99,
        discount_price: 7.99,
        image: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=500',
        is_vegetarian: true,
        is_spicy: false,
        is_gluten_free: false,
        is_halal: true,
        calories: 380,
        preparation_time: 5,
        rating: 4.7
      },
      // Beverages
      {
        category_idx: 3,
        name: 'Fresh Orange Juice',
        name_ar: 'عصير برتقال طازج',
        description: 'Freshly squeezed orange juice',
        description_ar: 'عصير برتقال طازج معصور',
        price: 4.99,
        discount_price: null,
        image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=500',
        is_vegetarian: true,
        is_spicy: false,
        is_gluten_free: true,
        is_halal: true,
        calories: 120,
        preparation_time: 5,
        rating: 4.6
      },
      {
        category_idx: 3,
        name: 'Iced Coffee',
        name_ar: 'قهوة باردة',
        description: 'Chilled espresso with milk and ice',
        description_ar: 'إسبريسو بارد مع الحليب والثلج',
        price: 5.99,
        discount_price: null,
        image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500',
        is_vegetarian: true,
        is_spicy: false,
        is_gluten_free: true,
        is_halal: true,
        calories: 50,
        preparation_time: 5,
        rating: 4.4
      }
    ];
    
    for (const itemData of menuItemsData) {
      const categoryId = categoryIds[itemData.category_idx];
      
      await client.query(`
        INSERT INTO food_delivery.menu_items 
        (restaurant_id, category_id, name, name_ar, description, description_ar, 
         price, discount_price, image, is_vegetarian, is_spicy, 
         calories, preparation_time, rating, status, total_orders, sort_order)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
        ON CONFLICT DO NOTHING
      `, [
        restaurant.id,
        categoryId,
        itemData.name,
        itemData.name_ar,
        itemData.description,
        itemData.description_ar,
        itemData.price,
        itemData.discount_price,
        itemData.image,
        itemData.is_vegetarian,
        itemData.is_spicy,
        itemData.calories,
        itemData.preparation_time,
        itemData.rating,
        'available',
        0,
        0
      ]);
      
      console.log(`✅ Created menu item: ${itemData.name}`);
    }
    
    console.log('🎉 Menu data seeded successfully!');
    
  } catch (error) {
    console.error('❌ Error seeding menu data:', error);
    throw error;
  } finally {
    client.release();
  }
}

seedMenuData()
  .then(() => {
    console.log('✅ Seeding completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  });

