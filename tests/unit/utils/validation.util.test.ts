import { 
  validateEmail,
  validatePhone,
  validatePassword,
  validateRequired,
  validateMinLength,
  validateMaxLength,
  validateRange,
  validatePattern,
  validateDate,
  validateUrl,
  validateUuid,
  sanitizeString,
  normalizeEmail,
  formatPhoneNumber,
  validateOrderData,
  validateUserData,
  validateRestaurantData,
  validatePaymentData
} from '@/shared/utils';

describe('Validation Utilities', () => {
  describe('validateEmail', () => {
    it('should validate correct email addresses', () => {
      expect(validateEmail('test@example.com')).toBe(true);
      expect(validateEmail('user.name@domain.co.uk')).toBe(true);
      expect(validateEmail('test+tag@example.org')).toBe(true);
    });

    it('should reject invalid email addresses', () => {
      expect(validateEmail('invalid-email')).toBe(false);
      expect(validateEmail('@example.com')).toBe(false);
      expect(validateEmail('test@')).toBe(false);
      expect(validateEmail('test.example.com')).toBe(false);
    });

    it('should handle edge cases', () => {
      expect(validateEmail('')).toBe(false);
      expect(validateEmail(null as any)).toBe(false);
      expect(validateEmail(undefined as any)).toBe(false);
    });
  });

  describe('validatePhone', () => {
    it('should validate correct phone numbers', () => {
      expect(validatePhone('+1234567890')).toBe(true);
      expect(validatePhone('+1-234-567-8900')).toBe(true);
      expect(validatePhone('1234567890')).toBe(true);
      expect(validatePhone('+44 20 7946 0958')).toBe(true);
    });

    it('should reject invalid phone numbers', () => {
      expect(validatePhone('123')).toBe(false);
      expect(validatePhone('abc123')).toBe(false);
      expect(validatePhone('+12345678901234567890')).toBe(false);
      expect(validatePhone('')).toBe(false);
    });
  });

  describe('validatePassword', () => {
    it('should validate strong passwords', () => {
      expect(validatePassword('Password123!')).toBe(true);
      expect(validatePassword('MyStr0ng#Pass')).toBe(true);
      expect(validatePassword('Test123$')).toBe(true);
    });

    it('should reject weak passwords', () => {
      expect(validatePassword('password')).toBe(false);
      expect(validatePassword('PASSWORD')).toBe(false);
      expect(validatePassword('Password')).toBe(false);
      expect(validatePassword('Password123')).toBe(false);
      expect(validatePassword('Pass1!')).toBe(false);
    });
  });

  describe('validateRequired', () => {
    it('should validate required fields', () => {
      expect(validateRequired('value')).toBe(true);
      expect(validateRequired(0)).toBe(true);
      expect(validateRequired(false)).toBe(true);
    });

    it('should reject empty values', () => {
      expect(validateRequired('')).toBe(false);
      expect(validateRequired(null)).toBe(false);
      expect(validateRequired(undefined)).toBe(false);
    });
  });

  describe('validateMinLength', () => {
    it('should validate minimum length', () => {
      expect(validateMinLength('hello', 3)).toBe(true);
      expect(validateMinLength('hello', 5)).toBe(true);
    });

    it('should reject strings shorter than minimum', () => {
      expect(validateMinLength('hi', 3)).toBe(false);
      expect(validateMinLength('', 1)).toBe(false);
    });
  });

  describe('validateMaxLength', () => {
    it('should validate maximum length', () => {
      expect(validateMaxLength('hello', 10)).toBe(true);
      expect(validateMaxLength('hello', 5)).toBe(true);
    });

    it('should reject strings longer than maximum', () => {
      expect(validateMaxLength('hello world', 5)).toBe(false);
    });
  });

  describe('validateRange', () => {
    it('should validate numbers within range', () => {
      expect(validateRange(5, 1, 10)).toBe(true);
      expect(validateRange(1, 1, 10)).toBe(true);
      expect(validateRange(10, 1, 10)).toBe(true);
    });

    it('should reject numbers outside range', () => {
      expect(validateRange(0, 1, 10)).toBe(false);
      expect(validateRange(11, 1, 10)).toBe(false);
    });
  });

  describe('validatePattern', () => {
    it('should validate strings matching pattern', () => {
      expect(validatePattern('ABC123', /^[A-Z0-9]+$/)).toBe(true);
      expect(validatePattern('test@example.com', /^[^\s@]+@[^\s@]+\.[^\s@]+$/)).toBe(true);
    });

    it('should reject strings not matching pattern', () => {
      expect(validatePattern('abc123', /^[A-Z0-9]+$/)).toBe(false);
      expect(validatePattern('invalid-email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/)).toBe(false);
    });
  });

  describe('validateDate', () => {
    it('should validate correct dates', () => {
      expect(validateDate('2023-01-15')).toBe(true);
      expect(validateDate('2023-12-31')).toBe(true);
      expect(validateDate(new Date())).toBe(true);
    });

    it('should reject invalid dates', () => {
      expect(validateDate('2023-13-01')).toBe(false);
      expect(validateDate('2023-01-32')).toBe(false);
      expect(validateDate('invalid-date')).toBe(false);
    });
  });

  describe('validateUrl', () => {
    it('should validate correct URLs', () => {
      expect(validateUrl('https://example.com')).toBe(true);
      expect(validateUrl('http://localhost:3000')).toBe(true);
      expect(validateUrl('https://subdomain.example.com/path')).toBe(true);
    });

    it('should reject invalid URLs', () => {
      expect(validateUrl('not-a-url')).toBe(false);
      expect(validateUrl('ftp://example.com')).toBe(false);
      expect(validateUrl('')).toBe(false);
    });
  });

  describe('validateUuid', () => {
    it('should validate correct UUIDs', () => {
      expect(validateUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
      expect(validateUuid('6ba7b810-9dad-11d1-80b4-00c04fd430c8')).toBe(true);
    });

    it('should reject invalid UUIDs', () => {
      expect(validateUuid('not-a-uuid')).toBe(false);
      expect(validateUuid('550e8400-e29b-41d4-a716')).toBe(false);
      expect(validateUuid('')).toBe(false);
    });
  });

  describe('sanitizeString', () => {
    it('should sanitize HTML content', () => {
      expect(sanitizeString('<script>alert("xss")</script>Hello')).toBe('Hello');
      expect(sanitizeString('<b>Bold</b> text')).toBe('Bold text');
    });

    it('should handle normal text', () => {
      expect(sanitizeString('Hello World')).toBe('Hello World');
      expect(sanitizeString('123456')).toBe('123456');
    });

    it('should handle empty input', () => {
      expect(sanitizeString('')).toBe('');
      expect(sanitizeString(null as any)).toBe('');
    });
  });

  describe('normalizeEmail', () => {
    it('should normalize email addresses', () => {
      expect(normalizeEmail('Test@Example.COM')).toBe('test@example.com');
      expect(normalizeEmail('  user@domain.com  ')).toBe('user@domain.com');
    });

    it('should handle invalid emails', () => {
      expect(normalizeEmail('invalid-email')).toBe('');
      expect(normalizeEmail('')).toBe('');
    });
  });

  describe('formatPhoneNumber', () => {
    it('should format phone numbers', () => {
      expect(formatPhoneNumber('1234567890')).toBe('+1234567890');
      expect(formatPhoneNumber('+1234567890')).toBe('+1234567890');
    });

    it('should handle international numbers', () => {
      expect(formatPhoneNumber('+441234567890')).toBe('+441234567890');
    });

    it('should handle invalid numbers', () => {
      expect(formatPhoneNumber('123')).toBe('');
      expect(formatPhoneNumber('')).toBe('');
    });
  });

  describe('validateOrderData', () => {
    it('should validate correct order data', () => {
      const orderData = {
        user_id: 1,
        restaurant_id: 1,
        items: [
          { menu_item_id: 1, quantity: 2 },
          { menu_item_id: 2, quantity: 1 }
        ],
        delivery_address_id: 1,
        payment_method: 'credit_card'
      };

      expect(validateOrderData(orderData)).toBe(true);
    });

    it('should reject invalid order data', () => {
      const invalidOrderData = {
        user_id: 0, // invalid user ID
        restaurant_id: 1,
        items: [], // empty items
        delivery_address_id: 1,
        payment_method: 'credit_card'
      };

      expect(validateOrderData(invalidOrderData)).toBe(false);
    });

    it('should reject order data with invalid items', () => {
      const orderData = {
        user_id: 1,
        restaurant_id: 1,
        items: [
          { menu_item_id: 0, quantity: 2 }, // invalid menu item ID
          { menu_item_id: 2, quantity: 0 }  // invalid quantity
        ],
        delivery_address_id: 1,
        payment_method: 'credit_card'
      };

      expect(validateOrderData(orderData)).toBe(false);
    });
  });

  describe('validateUserData', () => {
    it('should validate correct user data', () => {
      const userData = {
        email: 'test@example.com',
        phone: '+1234567890',
        password: 'Password123!',
        full_name: 'John Doe',
        country_code: 'US',
        city_id: 1,
        date_of_birth: '1990-01-01'
      };

      expect(validateUserData(userData)).toBe(true);
    });

    it('should reject invalid user data', () => {
      const invalidUserData = {
        email: 'invalid-email',
        phone: '123', // too short
        password: 'weak', // weak password
        full_name: '', // empty name
        country_code: 'US',
        city_id: 1,
        date_of_birth: '1990-01-01'
      };

      expect(validateUserData(invalidUserData)).toBe(false);
    });

    it('should validate user update data', () => {
      const updateData = {
        full_name: 'Jane Doe',
        phone: '+1234567891',
        date_of_birth: '1992-05-15'
      };

      expect(validateUserData(updateData, true)).toBe(true);
    });
  });

  describe('validateRestaurantData', () => {
    it('should validate correct restaurant data', () => {
      const restaurantData = {
        owner_id: 1,
        name: 'Test Restaurant',
        slug: 'test-restaurant',
        description: 'A test restaurant',
        phone: '+1234567890',
        email: 'info@testrestaurant.com',
        address: '123 Test Street',
        city_id: 1,
        delivery_time_min: 30,
        delivery_time_max: 45,
        minimum_order: 15.00,
        delivery_fee: 3.99,
        commission_rate: 0.15
      };

      expect(validateRestaurantData(restaurantData)).toBe(true);
    });

    it('should reject invalid restaurant data', () => {
      const invalidRestaurantData = {
        owner_id: 0, // invalid owner ID
        name: '', // empty name
        slug: 'test-restaurant',
        description: 'A test restaurant',
        phone: '123', // invalid phone
        email: 'invalid-email',
        address: '123 Test Street',
        city_id: 1,
        delivery_time_min: -10, // negative time
        delivery_time_max: 45,
        minimum_order: -5.00, // negative amount
        delivery_fee: 3.99,
        commission_rate: 1.5 // invalid rate (> 1)
      };

      expect(validateRestaurantData(invalidRestaurantData)).toBe(false);
    });
  });

  describe('validatePaymentData', () => {
    it('should validate correct payment data', () => {
      const paymentData = {
        order_id: 1,
        amount: 25.99,
        payment_method: 'credit_card',
        payment_gateway: 'stripe',
        customer_info: {
          name: 'John Doe',
          email: 'john@example.com'
        }
      };

      expect(validatePaymentData(paymentData)).toBe(true);
    });

    it('should reject invalid payment data', () => {
      const invalidPaymentData = {
        order_id: 0, // invalid order ID
        amount: -10.00, // negative amount
        payment_method: 'invalid_method',
        payment_gateway: 'stripe',
        customer_info: {
          name: '', // empty name
          email: 'invalid-email'
        }
      };

      expect(validatePaymentData(invalidPaymentData)).toBe(false);
    });

    it('should validate cash payment data', () => {
      const cashPaymentData = {
        order_id: 1,
        amount: 25.99,
        payment_method: 'cash',
        payment_gateway: 'cash'
      };

      expect(validatePaymentData(cashPaymentData)).toBe(true);
    });
  });

  describe('Complex Validation Scenarios', () => {
    it('should validate complete user registration', () => {
      const registrationData = {
        email: 'newuser@example.com',
        phone: '+1234567890',
        password: 'SecurePass123!',
        confirm_password: 'SecurePass123!',
        full_name: 'New User',
        country_code: 'US',
        city_id: 1,
        date_of_birth: '1995-06-15',
        terms_accepted: true
      };

      // Validate individual fields
      expect(validateEmail(registrationData.email)).toBe(true);
      expect(validatePhone(registrationData.phone)).toBe(true);
      expect(validatePassword(registrationData.password)).toBe(true);
      expect(registrationData.password).toBe(registrationData.confirm_password);
      expect(validateRequired(registrationData.full_name)).toBe(true);
      expect(validateRequired(registrationData.country_code)).toBe(true);
      expect(validateRequired(registrationData.city_id)).toBe(true);
      expect(validateDate(registrationData.date_of_birth)).toBe(true);
      expect(registrationData.terms_accepted).toBe(true);
    });

    it('should validate order with promo code', () => {
      const orderWithPromo = {
        user_id: 1,
        restaurant_id: 1,
        items: [
          { menu_item_id: 1, quantity: 2, special_instructions: 'Extra cheese' },
          { menu_item_id: 2, quantity: 1, special_instructions: 'No onions' }
        ],
        delivery_address_id: 1,
        payment_method: 'credit_card',
        promo_code: 'SAVE10',
        special_instructions: 'Please ring the doorbell'
      };

      expect(validateOrderData(orderWithPromo)).toBe(true);
      expect(validateRequired(orderWithPromo.promo_code)).toBe(true);
      expect(validateMaxLength(orderWithPromo.special_instructions, 500)).toBe(true);
    });
  });
});





