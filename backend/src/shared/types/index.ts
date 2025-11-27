import { Request } from 'express';

export interface ApiResponse {
  success: boolean;
  message: string;
  data?: any;
  meta?: any;
  error?: any;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface BaseEntity {
  id: number;
  created_at: Date;
  updated_at: Date;
}

export interface SoftDeleteEntity extends BaseEntity {
  deleted_at?: Date;
}

export interface AuthenticatedRequest extends Request {
  user?: any;
  userId?: number;
  userRole?: string;
}

export type UserRole = 'customer' | 'restaurant_owner' | 'driver' | 'admin' | 'super_admin';

export interface JwtPayload {
  userId: number;
  email: string;
  phone?: string;
  role: UserRole;
  iat: number;
  exp: number;
}

// Restaurant Types
export interface Restaurant extends SoftDeleteEntity {
  owner_id: number;
  category_id?: number;
  name: string;
  name_ar?: string;
  slug: string;
  description?: string;
  description_ar?: string;
  logo?: string;
  cover_image?: string;
  phone: string;
  email?: string;
  address: string;
  city_id: number;
  latitude?: number;
  longitude?: number;
  status: string;
  rating: number;
  total_reviews: number;
  delivery_time_min: number;
  delivery_time_max: number;
  minimum_order: number;
  delivery_fee: number;
  commission_rate: number;
  is_featured: boolean;
  is_accepting_orders: boolean;
  opens_at?: string;
  closes_at?: string;
}

export interface MenuCategory extends BaseEntity {
  restaurant_id: number;
  name: string;
  name_ar?: string;
  sort_order: number;
  is_active: boolean;
}

export interface MenuItem extends SoftDeleteEntity {
  restaurant_id: number;
  category_id?: number;
  name: string;
  name_ar?: string;
  description?: string;
  description_ar?: string;
  image?: string;
  price: number;
  discount_price?: number;
  status: string;
  preparation_time: number;
  calories?: number;
  is_vegetarian: boolean;
  is_spicy: boolean;
  rating: number;
  total_orders: number;
}

// User Types
export interface User extends BaseEntity {
  email: string;
  phone: string;
  full_name: string;
  role: string;
  is_active: boolean;
  is_verified: boolean;
  avatar?: string;
  date_of_birth?: Date;
  gender?: string;
  preferred_language: string;
  timezone: string;
}

export interface UserAddress extends BaseEntity {
  user_id: number;
  label: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  latitude?: number;
  longitude?: number;
  is_default: boolean;
}

// Order Types
export interface Order extends BaseEntity {
  order_number: string;
  user_id: number;
  restaurant_id: number;
  status: string;
  total_amount: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount: number;
  payment_status: string;
  payment_method: string;
  delivery_address: string;
  delivery_instructions?: string;
  estimated_delivery_time?: Date;
  actual_delivery_time?: Date;
  driver_id?: number;
  rating?: number;
  review?: string;
}

export interface OrderItem extends BaseEntity {
  order_id: number;
  menu_item_id: number;
  quantity: number;
  unit_price: number;
  total_price: number;
  special_instructions?: string;
}

// Review Types
export interface Review extends SoftDeleteEntity {
  user_id: number;
  restaurant_id: number;
  order_id?: number;
  rating: number;
  comment?: string;
  images?: string[];
  is_verified: boolean;
}

// Notification Types
export interface Notification extends BaseEntity {
  user_id: number;
  title: string;
  message: string;
  type: string;
  data?: any;
  is_read: boolean;
  read_at?: Date;
}

// Promo Code Types
export interface PromoCode extends BaseEntity {
  code: string;
  description: string;
  discount_type: string;
  discount_value: number;
  minimum_order_amount: number;
  maximum_discount_amount?: number;
  usage_limit: number;
  used_count: number;
  valid_from: Date;
  valid_until: Date;
  is_active: boolean;
  applicable_restaurants?: number[];
  applicable_categories?: number[];
}

// Analytics Types
export interface Analytics extends BaseEntity {
  entity_type: string;
  entity_id: number;
  event_type: string;
  event_data: any;
  user_id?: number;
  session_id?: string;
  ip_address?: string;
  user_agent?: string;
}