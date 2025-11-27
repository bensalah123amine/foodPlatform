-- ============================================
-- FOOD DELIVERY PLATFORM - DATABASE SCHEMA
-- ============================================

-- Create Schema
CREATE SCHEMA IF NOT EXISTS "food_delivery";

-- ============================================
-- ENUMS
-- ============================================

CREATE TYPE "food_delivery"."user_role" AS ENUM (
  'customer',
  'restaurant_owner',
  'driver',
  'admin',
  'support'
);

CREATE TYPE "food_delivery"."order_status" AS ENUM (
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'picked_up',
  'on_the_way',
  'delivered',
  'cancelled',
  'rejected'
);

CREATE TYPE "food_delivery"."payment_status" AS ENUM (
  'pending',
  'processing',
  'completed',
  'failed',
  'refunded'
);

CREATE TYPE "food_delivery"."payment_method" AS ENUM (
  'cash',
  'credit_card',
  'debit_card',
  'wallet',
  'online'
);

CREATE TYPE "food_delivery"."menu_item_status" AS ENUM (
  'available',
  'unavailable',
  'out_of_stock'
);

CREATE TYPE "food_delivery"."restaurant_status" AS ENUM (
  'active',
  'inactive',
  'suspended',
  'pending_approval'
);

CREATE TYPE "food_delivery"."driver_status" AS ENUM (
  'available',
  'busy',
  'offline'
);

-- ============================================
-- CORE TABLES
-- ============================================

-- Countries Table
CREATE TABLE "food_delivery"."countries" (
  "code" VARCHAR(3) PRIMARY KEY,
  "name" VARCHAR(100) NOT NULL,
  "phone_code" VARCHAR(10),
  "currency_code" VARCHAR(3),
  "currency_symbol" VARCHAR(5),
  "continent" VARCHAR(50),
  "is_active" BOOLEAN DEFAULT true,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW()
);

-- Cities Table
CREATE TABLE "food_delivery"."cities" (
  "id" BIGSERIAL PRIMARY KEY,
  "country_code" VARCHAR(3) NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "state" VARCHAR(100),
  "latitude" DECIMAL(10, 8),
  "longitude" DECIMAL(11, 8),
  "is_active" BOOLEAN DEFAULT true,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("country_code") REFERENCES "food_delivery"."countries" ("code") ON DELETE CASCADE
);

-- Users Table
CREATE TABLE "food_delivery"."users" (
  "id" BIGSERIAL PRIMARY KEY,
  "email" VARCHAR(255) UNIQUE,
  "phone" VARCHAR(20) UNIQUE NOT NULL,
  "password_hash" VARCHAR(255) NOT NULL,
  "full_name" VARCHAR(255) NOT NULL,
  "role" food_delivery.user_role NOT NULL DEFAULT 'customer',
  "profile_image" TEXT,
  "country_code" VARCHAR(3) NOT NULL,
  "city_id" BIGINT,
  "date_of_birth" DATE,
  "is_active" BOOLEAN DEFAULT true,
  "is_verified" BOOLEAN DEFAULT false,
  "email_verified_at" TIMESTAMP,
  "phone_verified_at" TIMESTAMP,
  "last_login_at" TIMESTAMP,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  "deleted_at" TIMESTAMP,
  FOREIGN KEY ("country_code") REFERENCES "food_delivery"."countries" ("code"),
  FOREIGN KEY ("city_id") REFERENCES "food_delivery"."cities" ("id")
);

-- User Addresses Table
CREATE TABLE "food_delivery"."user_addresses" (
  "id" BIGSERIAL PRIMARY KEY,
  "user_id" BIGINT NOT NULL,
  "label" VARCHAR(50), -- home, work, other
  "address_line1" TEXT NOT NULL,
  "address_line2" TEXT,
  "city_id" BIGINT NOT NULL,
  "postal_code" VARCHAR(20),
  "latitude" DECIMAL(10, 8),
  "longitude" DECIMAL(11, 8),
  "is_default" BOOLEAN DEFAULT false,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("user_id") REFERENCES "food_delivery"."users" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("city_id") REFERENCES "food_delivery"."cities" ("id")
);

-- ============================================
-- RESTAURANT TABLES
-- ============================================

-- Restaurant Categories
CREATE TABLE "food_delivery"."restaurant_categories" (
  "id" BIGSERIAL PRIMARY KEY,
  "name" VARCHAR(100) NOT NULL,
  "name_ar" VARCHAR(100),
  "slug" VARCHAR(100) UNIQUE NOT NULL,
  "icon" TEXT,
  "is_active" BOOLEAN DEFAULT true,
  "sort_order" INT DEFAULT 0,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW()
);

-- Restaurants Table
CREATE TABLE "food_delivery"."restaurants" (
  "id" BIGSERIAL PRIMARY KEY,
  "owner_id" BIGINT NOT NULL,
  "category_id" BIGINT,
  "name" VARCHAR(255) NOT NULL,
  "name_ar" VARCHAR(255),
  "slug" VARCHAR(255) UNIQUE NOT NULL,
  "description" TEXT,
  "logo" TEXT,
  "cover_image" TEXT,
  "phone" VARCHAR(20) NOT NULL,
  "email" VARCHAR(255),
  "address" TEXT NOT NULL,
  "city_id" BIGINT NOT NULL,
  "latitude" DECIMAL(10, 8),
  "longitude" DECIMAL(11, 8),
  "status" food_delivery.restaurant_status DEFAULT 'pending_approval',
  "rating" DECIMAL(3, 2) DEFAULT 0.00,
  "total_reviews" INT DEFAULT 0,
  "delivery_time_min" INT DEFAULT 30, -- minutes
  "delivery_time_max" INT DEFAULT 45,
  "minimum_order" DECIMAL(10, 2) DEFAULT 0.00,
  "delivery_fee" DECIMAL(10, 2) DEFAULT 0.00,
  "commission_rate" DECIMAL(5, 2) DEFAULT 15.00, -- percentage
  "is_featured" BOOLEAN DEFAULT false,
  "is_accepting_orders" BOOLEAN DEFAULT true,
  "opens_at" TIME,
  "closes_at" TIME,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  "deleted_at" TIMESTAMP,
  FOREIGN KEY ("owner_id") REFERENCES "food_delivery"."users" ("id"),
  FOREIGN KEY ("category_id") REFERENCES "food_delivery"."restaurant_categories" ("id"),
  FOREIGN KEY ("city_id") REFERENCES "food_delivery"."cities" ("id")
);

-- Menu Categories (within restaurant)
CREATE TABLE "food_delivery"."menu_categories" (
  "id" BIGSERIAL PRIMARY KEY,
  "restaurant_id" BIGINT NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "name_ar" VARCHAR(100),
  "sort_order" INT DEFAULT 0,
  "is_active" BOOLEAN DEFAULT true,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("restaurant_id") REFERENCES "food_delivery"."restaurants" ("id") ON DELETE CASCADE
);

-- Menu Items Table
CREATE TABLE "food_delivery"."menu_items" (
  "id" BIGSERIAL PRIMARY KEY,
  "restaurant_id" BIGINT NOT NULL,
  "category_id" BIGINT,
  "name" VARCHAR(255) NOT NULL,
  "name_ar" VARCHAR(255),
  "description" TEXT,
  "description_ar" TEXT,
  "image" TEXT,
  "price" DECIMAL(10, 2) NOT NULL,
  "discount_price" DECIMAL(10, 2),
  "status" food_delivery.menu_item_status DEFAULT 'available',
  "preparation_time" INT DEFAULT 15, -- minutes
  "calories" INT,
  "is_vegetarian" BOOLEAN DEFAULT false,
  "is_spicy" BOOLEAN DEFAULT false,
  "rating" DECIMAL(3, 2) DEFAULT 0.00,
  "total_orders" INT DEFAULT 0,
  "sort_order" INT DEFAULT 0,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  "deleted_at" TIMESTAMP,
  FOREIGN KEY ("restaurant_id") REFERENCES "food_delivery"."restaurants" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("category_id") REFERENCES "food_delivery"."menu_categories" ("id") ON DELETE SET NULL
);

-- Menu Item Options (extras, sizes, etc.)
CREATE TABLE "food_delivery"."menu_item_options" (
  "id" BIGSERIAL PRIMARY KEY,
  "menu_item_id" BIGINT NOT NULL,
  "name" VARCHAR(100) NOT NULL, -- Size, Extras, etc.
  "name_ar" VARCHAR(100),
  "is_required" BOOLEAN DEFAULT false,
  "min_selection" INT DEFAULT 0,
  "max_selection" INT DEFAULT 1,
  "sort_order" INT DEFAULT 0,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("menu_item_id") REFERENCES "food_delivery"."menu_items" ("id") ON DELETE CASCADE
);

-- Menu Item Option Values
CREATE TABLE "food_delivery"."menu_item_option_values" (
  "id" BIGSERIAL PRIMARY KEY,
  "option_id" BIGINT NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "name_ar" VARCHAR(100),
  "price" DECIMAL(10, 2) DEFAULT 0.00,
  "is_default" BOOLEAN DEFAULT false,
  "sort_order" INT DEFAULT 0,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("option_id") REFERENCES "food_delivery"."menu_item_options" ("id") ON DELETE CASCADE
);

-- ============================================
-- ORDERS TABLES
-- ============================================

-- Orders Table
CREATE TABLE "food_delivery"."orders" (
  "id" BIGSERIAL PRIMARY KEY,
  "order_number" VARCHAR(50) UNIQUE NOT NULL,
  "customer_id" BIGINT NOT NULL,
  "restaurant_id" BIGINT NOT NULL,
  "driver_id" BIGINT,
  "status" food_delivery.order_status DEFAULT 'pending',
  "payment_method" food_delivery.payment_method NOT NULL,
  "payment_status" food_delivery.payment_status DEFAULT 'pending',
  
  -- Address
  "delivery_address_id" BIGINT,
  "delivery_address" TEXT NOT NULL,
  "delivery_latitude" DECIMAL(10, 8),
  "delivery_longitude" DECIMAL(11, 8),
  
  -- Pricing
  "subtotal" DECIMAL(10, 2) NOT NULL,
  "delivery_fee" DECIMAL(10, 2) DEFAULT 0.00,
  "tax" DECIMAL(10, 2) DEFAULT 0.00,
  "discount" DECIMAL(10, 2) DEFAULT 0.00,
  "total" DECIMAL(10, 2) NOT NULL,
  "commission_amount" DECIMAL(10, 2) DEFAULT 0.00,
  
  -- Additional Info
  "special_instructions" TEXT,
  "estimated_delivery_time" TIMESTAMP,
  "actual_delivery_time" TIMESTAMP,
  "rejection_reason" TEXT,
  "cancellation_reason" TEXT,
  
  -- Timestamps
  "confirmed_at" TIMESTAMP,
  "preparing_at" TIMESTAMP,
  "ready_at" TIMESTAMP,
  "picked_up_at" TIMESTAMP,
  "delivered_at" TIMESTAMP,
  "cancelled_at" TIMESTAMP,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  
  FOREIGN KEY ("customer_id") REFERENCES "food_delivery"."users" ("id"),
  FOREIGN KEY ("restaurant_id") REFERENCES "food_delivery"."restaurants" ("id"),
  FOREIGN KEY ("driver_id") REFERENCES "food_delivery"."users" ("id"),
  FOREIGN KEY ("delivery_address_id") REFERENCES "food_delivery"."user_addresses" ("id")
);

-- Order Items Table
CREATE TABLE "food_delivery"."order_items" (
  "id" BIGSERIAL PRIMARY KEY,
  "order_id" BIGINT NOT NULL,
  "menu_item_id" BIGINT NOT NULL,
  "quantity" INT NOT NULL DEFAULT 1,
  "unit_price" DECIMAL(10, 2) NOT NULL,
  "total_price" DECIMAL(10, 2) NOT NULL,
  "special_instructions" TEXT,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("order_id") REFERENCES "food_delivery"."orders" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("menu_item_id") REFERENCES "food_delivery"."menu_items" ("id")
);

-- Order Item Options (selected extras, size, etc.)
CREATE TABLE "food_delivery"."order_item_options" (
  "id" BIGSERIAL PRIMARY KEY,
  "order_item_id" BIGINT NOT NULL,
  "option_value_id" BIGINT NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "value" VARCHAR(100) NOT NULL,
  "price" DECIMAL(10, 2) DEFAULT 0.00,
  "created_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("order_item_id") REFERENCES "food_delivery"."order_items" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("option_value_id") REFERENCES "food_delivery"."menu_item_option_values" ("id")
);

-- Order Tracking (status history)
CREATE TABLE "food_delivery"."order_tracking" (
  "id" BIGSERIAL PRIMARY KEY,
  "order_id" BIGINT NOT NULL,
  "status" food_delivery.order_status NOT NULL,
  "notes" TEXT,
  "latitude" DECIMAL(10, 8),
  "longitude" DECIMAL(11, 8),
  "created_by" BIGINT,
  "created_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("order_id") REFERENCES "food_delivery"."orders" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("created_by") REFERENCES "food_delivery"."users" ("id")
);

-- ============================================
-- PAYMENT & WALLET TABLES
-- ============================================

-- Payments Table
CREATE TABLE "food_delivery"."payments" (
  "id" BIGSERIAL PRIMARY KEY,
  "order_id" BIGINT NOT NULL,
  "transaction_id" VARCHAR(255) UNIQUE,
  "payment_method" food_delivery.payment_method NOT NULL,
  "amount" DECIMAL(10, 2) NOT NULL,
  "status" food_delivery.payment_status DEFAULT 'pending',
  "gateway_response" JSONB,
  "paid_at" TIMESTAMP,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("order_id") REFERENCES "food_delivery"."orders" ("id")
);

-- User Wallets
CREATE TABLE "food_delivery"."user_wallets" (
  "id" BIGSERIAL PRIMARY KEY,
  "user_id" BIGINT UNIQUE NOT NULL,
  "balance" DECIMAL(10, 2) DEFAULT 0.00,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("user_id") REFERENCES "food_delivery"."users" ("id") ON DELETE CASCADE
);

-- Wallet Transactions
CREATE TABLE "food_delivery"."wallet_transactions" (
  "id" BIGSERIAL PRIMARY KEY,
  "wallet_id" BIGINT NOT NULL,
  "type" VARCHAR(50) NOT NULL, -- credit, debit, refund
  "amount" DECIMAL(10, 2) NOT NULL,
  "balance_after" DECIMAL(10, 2) NOT NULL,
  "description" TEXT,
  "reference_type" VARCHAR(50), -- order, refund, bonus
  "reference_id" BIGINT,
  "created_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("wallet_id") REFERENCES "food_delivery"."user_wallets" ("id")
);

-- ============================================
-- DRIVER TABLES
-- ============================================

-- Driver Profiles
CREATE TABLE "food_delivery"."driver_profiles" (
  "id" BIGSERIAL PRIMARY KEY,
  "user_id" BIGINT UNIQUE NOT NULL,
  "vehicle_type" VARCHAR(50), -- bike, motorcycle, car
  "vehicle_number" VARCHAR(50),
  "license_number" VARCHAR(100),
  "license_expiry" DATE,
  "status" food_delivery.driver_status DEFAULT 'offline',
  "current_latitude" DECIMAL(10, 8),
  "current_longitude" DECIMAL(11, 8),
  "rating" DECIMAL(3, 2) DEFAULT 0.00,
  "total_deliveries" INT DEFAULT 0,
  "is_verified" BOOLEAN DEFAULT false,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("user_id") REFERENCES "food_delivery"."users" ("id") ON DELETE CASCADE
);

-- Driver Earnings
CREATE TABLE "food_delivery"."driver_earnings" (
  "id" BIGSERIAL PRIMARY KEY,
  "driver_id" BIGINT NOT NULL,
  "order_id" BIGINT NOT NULL,
  "base_fee" DECIMAL(10, 2) NOT NULL,
  "bonus" DECIMAL(10, 2) DEFAULT 0.00,
  "tip" DECIMAL(10, 2) DEFAULT 0.00,
  "total" DECIMAL(10, 2) NOT NULL,
  "paid_at" TIMESTAMP,
  "created_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("driver_id") REFERENCES "food_delivery"."users" ("id"),
  FOREIGN KEY ("order_id") REFERENCES "food_delivery"."orders" ("id")
);

-- ============================================
-- REVIEW & RATING TABLES
-- ============================================

-- Restaurant Reviews
CREATE TABLE "food_delivery"."restaurant_reviews" (
  "id" BIGSERIAL PRIMARY KEY,
  "order_id" BIGINT UNIQUE NOT NULL,
  "restaurant_id" BIGINT NOT NULL,
  "customer_id" BIGINT NOT NULL,
  "rating" INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  "review" TEXT,
  "is_approved" BOOLEAN DEFAULT true,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("order_id") REFERENCES "food_delivery"."orders" ("id"),
  FOREIGN KEY ("restaurant_id") REFERENCES "food_delivery"."restaurants" ("id"),
  FOREIGN KEY ("customer_id") REFERENCES "food_delivery"."users" ("id")
);

-- Driver Reviews
CREATE TABLE "food_delivery"."driver_reviews" (
  "id" BIGSERIAL PRIMARY KEY,
  "order_id" BIGINT UNIQUE NOT NULL,
  "driver_id" BIGINT NOT NULL,
  "customer_id" BIGINT NOT NULL,
  "rating" INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  "review" TEXT,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("order_id") REFERENCES "food_delivery"."orders" ("id"),
  FOREIGN KEY ("driver_id") REFERENCES "food_delivery"."users" ("id"),
  FOREIGN KEY ("customer_id") REFERENCES "food_delivery"."users" ("id")
);

-- ============================================
-- PROMO & COUPON TABLES
-- ============================================

-- Coupons
CREATE TABLE "food_delivery"."coupons" (
  "id" BIGSERIAL PRIMARY KEY,
  "code" VARCHAR(50) UNIQUE NOT NULL,
  "description" TEXT,
  "discount_type" VARCHAR(20) NOT NULL, -- percentage, fixed
  "discount_value" DECIMAL(10, 2) NOT NULL,
  "min_order_amount" DECIMAL(10, 2) DEFAULT 0.00,
  "max_discount" DECIMAL(10, 2),
  "usage_limit" INT,
  "usage_count" INT DEFAULT 0,
  "user_usage_limit" INT DEFAULT 1,
  "valid_from" TIMESTAMP NOT NULL,
  "valid_until" TIMESTAMP NOT NULL,
  "is_active" BOOLEAN DEFAULT true,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW()
);

-- Coupon Usage
CREATE TABLE "food_delivery"."coupon_usage" (
  "id" BIGSERIAL PRIMARY KEY,
  "coupon_id" BIGINT NOT NULL,
  "user_id" BIGINT NOT NULL,
  "order_id" BIGINT NOT NULL,
  "discount_amount" DECIMAL(10, 2) NOT NULL,
  "created_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("coupon_id") REFERENCES "food_delivery"."coupons" ("id"),
  FOREIGN KEY ("user_id") REFERENCES "food_delivery"."users" ("id"),
  FOREIGN KEY ("order_id") REFERENCES "food_delivery"."orders" ("id")
);

-- ============================================
-- NOTIFICATION TABLES
-- ============================================

-- Notifications
CREATE TABLE "food_delivery"."notifications" (
  "id" BIGSERIAL PRIMARY KEY,
  "user_id" BIGINT NOT NULL,
  "title" VARCHAR(255) NOT NULL,
  "message" TEXT NOT NULL,
  "type" VARCHAR(50) NOT NULL, -- order, promotion, system
  "reference_type" VARCHAR(50),
  "reference_id" BIGINT,
  "is_read" BOOLEAN DEFAULT false,
  "read_at" TIMESTAMP,
  "created_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("user_id") REFERENCES "food_delivery"."users" ("id") ON DELETE CASCADE
);

-- Push Notification Tokens
CREATE TABLE "food_delivery"."push_tokens" (
  "id" BIGSERIAL PRIMARY KEY,
  "user_id" BIGINT NOT NULL,
  "token" TEXT NOT NULL,
  "device_type" VARCHAR(20), -- ios, android, web
  "is_active" BOOLEAN DEFAULT true,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("user_id") REFERENCES "food_delivery"."users" ("id") ON DELETE CASCADE
);

-- ============================================
-- SUPPORT TABLES
-- ============================================

-- Support Tickets
CREATE TABLE "food_delivery"."support_tickets" (
  "id" BIGSERIAL PRIMARY KEY,
  "user_id" BIGINT NOT NULL,
  "order_id" BIGINT,
  "subject" VARCHAR(255) NOT NULL,
  "description" TEXT NOT NULL,
  "status" VARCHAR(50) DEFAULT 'open', -- open, in_progress, closed
  "priority" VARCHAR(20) DEFAULT 'medium', -- low, medium, high
  "assigned_to" BIGINT,
  "closed_at" TIMESTAMP,
  "created_at" TIMESTAMP DEFAULT NOW(),
  "updated_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("user_id") REFERENCES "food_delivery"."users" ("id"),
  FOREIGN KEY ("order_id") REFERENCES "food_delivery"."orders" ("id"),
  FOREIGN KEY ("assigned_to") REFERENCES "food_delivery"."users" ("id")
);

-- Support Ticket Messages
CREATE TABLE "food_delivery"."support_messages" (
  "id" BIGSERIAL PRIMARY KEY,
  "ticket_id" BIGINT NOT NULL,
  "user_id" BIGINT NOT NULL,
  "message" TEXT NOT NULL,
  "attachments" JSONB,
  "created_at" TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY ("ticket_id") REFERENCES "food_delivery"."support_tickets" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "food_delivery"."users" ("id")
);

-- ============================================
-- FAVORITES
-- ============================================

-- Favorite Restaurants
CREATE TABLE "food_delivery"."favorite_restaurants" (
  "user_id" BIGINT NOT NULL,
  "restaurant_id" BIGINT NOT NULL,
  "created_at" TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY ("user_id", "restaurant_id"),
  FOREIGN KEY ("user_id") REFERENCES "food_delivery"."users" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("restaurant_id") REFERENCES "food_delivery"."restaurants" ("id") ON DELETE CASCADE
);

-- Favorite Menu Items
CREATE TABLE "food_delivery"."favorite_menu_items" (
  "user_id" BIGINT NOT NULL,
  "menu_item_id" BIGINT NOT NULL,
  "created_at" TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY ("user_id", "menu_item_id"),
  FOREIGN KEY ("user_id") REFERENCES "food_delivery"."users" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("menu_item_id") REFERENCES "food_delivery"."menu_items" ("id") ON DELETE CASCADE
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

-- Users Indexes
CREATE INDEX idx_users_email ON "food_delivery"."users" ("email");
CREATE INDEX idx_users_phone ON "food_delivery"."users" ("phone");
CREATE INDEX idx_users_role ON "food_delivery"."users" ("role");
CREATE INDEX idx_users_country_city ON "food_delivery"."users" ("country_code", "city_id");

-- Restaurants Indexes
CREATE INDEX idx_restaurants_owner ON "food_delivery"."restaurants" ("owner_id");
CREATE INDEX idx_restaurants_city ON "food_delivery"."restaurants" ("city_id");
CREATE INDEX idx_restaurants_status ON "food_delivery"."restaurants" ("status");
CREATE INDEX idx_restaurants_rating ON "food_delivery"."restaurants" ("rating" DESC);
CREATE INDEX idx_restaurants_location ON "food_delivery"."restaurants" ("latitude", "longitude");
CREATE INDEX idx_restaurants_slug ON "food_delivery"."restaurants" ("slug");

-- Menu Items Indexes
CREATE INDEX idx_menu_items_restaurant ON "food_delivery"."menu_items" ("restaurant_id");
CREATE INDEX idx_menu_items_category ON "food_delivery"."menu_items" ("category_id");
CREATE INDEX idx_menu_items_status ON "food_delivery"."menu_items" ("status");
CREATE INDEX idx_menu_items_price ON "food_delivery"."menu_items" ("price");

-- Orders Indexes
CREATE INDEX idx_orders_customer ON "food_delivery"."orders" ("customer_id");
CREATE INDEX idx_orders_restaurant ON "food_delivery"."orders" ("restaurant_id");
CREATE INDEX idx_orders_driver ON "food_delivery"."orders" ("driver_id");
CREATE INDEX idx_orders_status ON "food_delivery"."orders" ("status");
CREATE INDEX idx_orders_created_at ON "food_delivery"."orders" ("created_at" DESC);
CREATE INDEX idx_orders_order_number ON "food_delivery"."orders" ("order_number");

-- Order Items Indexes
CREATE INDEX idx_order_items_order ON "food_delivery"."order_items" ("order_id");
CREATE INDEX idx_order_items_menu_item ON "food_delivery"."order_items" ("menu_item_id");

-- Notifications Indexes
CREATE INDEX idx_notifications_user ON "food_delivery"."notifications" ("user_id", "is_read");
CREATE INDEX idx_notifications_created_at ON "food_delivery"."notifications" ("created_at" DESC);

-- Reviews Indexes
CREATE INDEX idx_restaurant_reviews_restaurant ON "food_delivery"."restaurant_reviews" ("restaurant_id");
CREATE INDEX idx_restaurant_reviews_customer ON "food_delivery"."restaurant_reviews" ("customer_id");
CREATE INDEX idx_driver_reviews_driver ON "food_delivery"."driver_reviews" ("driver_id");

-- Driver Profiles Indexes
CREATE INDEX idx_driver_profiles_status ON "food_delivery"."driver_profiles" ("status");
CREATE INDEX idx_driver_profiles_location ON "food_delivery"."driver_profiles" ("current_latitude", "current_longitude");

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Function: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON "food_delivery"."users"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_restaurants_updated_at BEFORE UPDATE ON "food_delivery"."restaurants"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_menu_items_updated_at BEFORE UPDATE ON "food_delivery"."menu_items"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON "food_delivery"."orders"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function: Update restaurant rating
CREATE OR REPLACE FUNCTION update_restaurant_rating()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE "food_delivery"."restaurants"
    SET 
        rating = (
            SELECT COALESCE(AVG(rating), 0)
            FROM "food_delivery"."restaurant_reviews"
            WHERE restaurant_id = NEW.restaurant_id
        ),
        total_reviews = (
            SELECT COUNT(*)
            FROM "food_delivery"."restaurant_reviews"
            WHERE restaurant_id = NEW.restaurant_id
        )
    WHERE id = NEW.restaurant_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_restaurant_rating_trigger
AFTER INSERT OR UPDATE ON "food_delivery"."restaurant_reviews"
FOR EACH ROW EXECUTE FUNCTION update_restaurant_rating();

-- Function: Calculate order total
CREATE OR REPLACE FUNCTION calculate_order_total(order_id_param BIGINT)
RETURNS DECIMAL AS $$
DECLARE
    subtotal DECIMAL(10,2);
    delivery_fee DECIMAL(10,2);
    tax DECIMAL(10,2);
    discount DECIMAL(10,2);
    total DECIMAL(10,2);
BEGIN
    SELECT 
        COALESCE(SUM(oi.total_price), 0),
        o.delivery_fee,
        o.tax,
        o.discount
    INTO subtotal, delivery_fee, tax, discount
    FROM "food_delivery"."orders" o
    LEFT JOIN "food_delivery"."order_items" oi ON o.id = oi.order_id
    WHERE o.id = order_id_param
    GROUP BY o.delivery_fee, o.tax, o.discount;
    
    total := subtotal + delivery_fee + tax - discount;
    
    UPDATE "food_delivery"."orders"
    SET 
        subtotal = subtotal,
        total = total
    WHERE id = order_id_param;
    
    RETURN total;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- COMMENTS
-- ============================================

COMMENT ON TABLE "food_delivery"."users" IS 'Users table for all user types (customers, drivers, restaurant owners, admins)';
COMMENT ON TABLE "food_delivery"."restaurants" IS 'Restaurant information and settings';
COMMENT ON TABLE "food_delivery"."orders" IS 'Order information and tracking';
COMMENT ON COLUMN "food_delivery"."orders"."order_number" IS 'Unique human-readable order number';
COMMENT ON COLUMN "food_delivery"."orders"."commission_amount" IS 'Platform commission for this order';

-- ============================================
-- END OF SCHEMA
-- ============================================