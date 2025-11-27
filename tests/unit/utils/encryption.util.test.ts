import { 
  hashPassword, 
  comparePassword, 
  generateToken, 
  generateRefreshToken, 
  verifyToken, 
  verifyRefreshToken,
  generateOTP,
  generateOrderNumber,
  generateRandomString,
  generateUUID,
  calculatePercentage,
  round,
  formatDate,
  parseDate,
  isValidEmail,
  isValidPhone,
  isValidPassword,
  sanitizeInput,
  omit,
  removeDuplicates,
  groupBy
} from '@/shared/utils';

describe('Encryption Utilities', () => {
  describe('hashPassword', () => {
    it('should hash password correctly', async () => {
      const password = 'TestPassword123!';
      const hashedPassword = await hashPassword(password);

      expect(hashedPassword).not.toBe(password);
      expect(hashedPassword).toMatch(/^\$2[aby]\$\d+\$/); // bcrypt hash format
      expect(hashedPassword.length).toBeGreaterThan(50);
    });

    it('should generate different hashes for same password', async () => {
      const password = 'TestPassword123!';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);

      expect(hash1).not.toBe(hash2);
    });

    it('should handle empty password', async () => {
      const password = '';
      const hashedPassword = await hashPassword(password);

      expect(hashedPassword).toBeDefined();
      expect(hashedPassword).toMatch(/^\$2[aby]\$\d+\$/);
    });
  });

  describe('comparePassword', () => {
    it('should return true for correct password', async () => {
      const password = 'TestPassword123!';
      const hashedPassword = await hashPassword(password);

      const result = await comparePassword(password, hashedPassword);
      expect(result).toBe(true);
    });

    it('should return false for incorrect password', async () => {
      const password = 'TestPassword123!';
      const wrongPassword = 'WrongPassword123!';
      const hashedPassword = await hashPassword(password);

      const result = await comparePassword(wrongPassword, hashedPassword);
      expect(result).toBe(false);
    });

    it('should handle empty password', async () => {
      const password = '';
      const hashedPassword = await hashPassword(password);

      const result = await comparePassword(password, hashedPassword);
      expect(result).toBe(true);
    });
  });

  describe('generateToken', () => {
    it('should generate valid JWT token', async () => {
      const payload = { id: 1, email: 'test@example.com', role: 'customer' };
      const token = await generateToken(payload);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should generate different tokens for different payloads', async () => {
      const payload1 = { id: 1, email: 'test1@example.com' };
      const payload2 = { id: 2, email: 'test2@example.com' };

      const token1 = await generateToken(payload1);
      const token2 = await generateToken(payload2);

      expect(token1).not.toBe(token2);
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate valid refresh token', async () => {
      const payload = { id: 1, email: 'test@example.com', role: 'customer' };
      const token = await generateRefreshToken(payload);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });
  });

  describe('verifyToken', () => {
    it('should verify valid token', async () => {
      const payload = { id: 1, email: 'test@example.com', role: 'customer' };
      const token = await generateToken(payload);

      const decoded = await verifyToken(token);
      expect(decoded).toMatchObject(payload);
    });

    it('should throw error for invalid token', async () => {
      const invalidToken = 'invalid.token.here';

      await expect(verifyToken(invalidToken)).rejects.toThrow();
    });

    it('should throw error for expired token', async () => {
      const payload = { id: 1, email: 'test@example.com', role: 'customer' };
      const expiredToken = await generateToken(payload, '1ms'); // Very short expiry

      // Wait for token to expire
      await new Promise(resolve => setTimeout(resolve, 10));

      await expect(verifyToken(expiredToken)).rejects.toThrow();
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify valid refresh token', async () => {
      const payload = { id: 1, email: 'test@example.com', role: 'customer' };
      const token = await generateRefreshToken(payload);

      const decoded = await verifyRefreshToken(token);
      expect(decoded).toMatchObject(payload);
    });

    it('should throw error for invalid refresh token', async () => {
      const invalidToken = 'invalid.token.here';

      await expect(verifyRefreshToken(invalidToken)).rejects.toThrow();
    });
  });
});

describe('String Utilities', () => {
  describe('generateOTP', () => {
    it('should generate OTP with default length', () => {
      const otp = generateOTP();
      expect(otp).toHaveLength(6);
      expect(otp).toMatch(/^\d{6}$/);
    });

    it('should generate OTP with custom length', () => {
      const otp = generateOTP(8);
      expect(otp).toHaveLength(8);
      expect(otp).toMatch(/^\d{8}$/);
    });

    it('should generate different OTPs', () => {
      const otp1 = generateOTP();
      const otp2 = generateOTP();
      expect(otp1).not.toBe(otp2);
    });
  });

  describe('generateOrderNumber', () => {
    it('should generate order number with correct format', () => {
      const orderNumber = generateOrderNumber();
      expect(orderNumber).toMatch(/^ORD-\d{4}-\d{6}$/);
    });

    it('should generate different order numbers', () => {
      const orderNumber1 = generateOrderNumber();
      const orderNumber2 = generateOrderNumber();
      expect(orderNumber1).not.toBe(orderNumber2);
    });
  });

  describe('generateRandomString', () => {
    it('should generate random string with default length', () => {
      const randomString = generateRandomString();
      expect(randomString).toHaveLength(10);
      expect(randomString).toMatch(/^[A-Za-z0-9]+$/);
    });

    it('should generate random string with custom length', () => {
      const randomString = generateRandomString(20);
      expect(randomString).toHaveLength(20);
      expect(randomString).toMatch(/^[A-Za-z0-9]+$/);
    });

    it('should generate different random strings', () => {
      const string1 = generateRandomString();
      const string2 = generateRandomString();
      expect(string1).not.toBe(string2);
    });
  });

  describe('generateUUID', () => {
    it('should generate valid UUID', () => {
      const uuid = generateUUID();
      expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });

    it('should generate different UUIDs', () => {
      const uuid1 = generateUUID();
      const uuid2 = generateUUID();
      expect(uuid1).not.toBe(uuid2);
    });
  });
});

describe('Math Utilities', () => {
  describe('calculatePercentage', () => {
    it('should calculate percentage correctly', () => {
      expect(calculatePercentage(25, 100)).toBe(25);
      expect(calculatePercentage(50, 200)).toBe(25);
      expect(calculatePercentage(1, 3)).toBe(33.33);
    });

    it('should handle zero values', () => {
      expect(calculatePercentage(0, 100)).toBe(0);
      expect(calculatePercentage(25, 0)).toBe(0);
    });

    it('should handle negative values', () => {
      expect(calculatePercentage(-25, 100)).toBe(-25);
      expect(calculatePercentage(25, -100)).toBe(-25);
    });
  });

  describe('round', () => {
    it('should round to default 2 decimal places', () => {
      expect(round(3.14159)).toBe(3.14);
      expect(round(2.71828)).toBe(2.72);
    });

    it('should round to custom decimal places', () => {
      expect(round(3.14159, 3)).toBe(3.142);
      expect(round(2.71828, 4)).toBe(2.7183);
    });

    it('should handle zero decimal places', () => {
      expect(round(3.7)).toBe(4);
      expect(round(3.4)).toBe(3);
    });
  });
});

describe('Date Utilities', () => {
  describe('formatDate', () => {
    it('should format date with default format', () => {
      const date = new Date('2023-01-15T10:30:00Z');
      const formatted = formatDate(date);
      expect(formatted).toBe('2023-01-15');
    });

    it('should format date with custom format', () => {
      const date = new Date('2023-01-15T10:30:00Z');
      const formatted = formatDate(date, 'DD/MM/YYYY');
      expect(formatted).toBe('15/01/2023');
    });

    it('should handle different date formats', () => {
      const date = new Date('2023-01-15T10:30:00Z');
      expect(formatDate(date, 'MM-DD-YYYY')).toBe('01-15-2023');
      expect(formatDate(date, 'YYYY-MM-DD HH:mm')).toBe('2023-01-15 10:30');
    });
  });

  describe('parseDate', () => {
    it('should parse date string correctly', () => {
      const dateString = '2023-01-15';
      const parsed = parseDate(dateString);
      expect(parsed).toBeInstanceOf(Date);
      expect(parsed.getFullYear()).toBe(2023);
      expect(parsed.getMonth()).toBe(0); // January is 0
      expect(parsed.getDate()).toBe(15);
    });

    it('should handle different date formats', () => {
      const dateString1 = '15/01/2023';
      const dateString2 = '01-15-2023';
      
      const parsed1 = parseDate(dateString1);
      const parsed2 = parseDate(dateString2);
      
      expect(parsed1).toBeInstanceOf(Date);
      expect(parsed2).toBeInstanceOf(Date);
    });

    it('should return null for invalid date', () => {
      const invalidDate = 'invalid-date';
      const parsed = parseDate(invalidDate);
      expect(parsed).toBeNull();
    });
  });
});

describe('Validation Utilities', () => {
  describe('isValidEmail', () => {
    it('should validate correct email addresses', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name@domain.co.uk')).toBe(true);
      expect(isValidEmail('test+tag@example.org')).toBe(true);
    });

    it('should reject invalid email addresses', () => {
      expect(isValidEmail('invalid-email')).toBe(false);
      expect(isValidEmail('@example.com')).toBe(false);
      expect(isValidEmail('test@')).toBe(false);
      expect(isValidEmail('test.example.com')).toBe(false);
    });

    it('should handle edge cases', () => {
      expect(isValidEmail('')).toBe(false);
      expect(isValidEmail(null as any)).toBe(false);
      expect(isValidEmail(undefined as any)).toBe(false);
    });
  });

  describe('isValidPhone', () => {
    it('should validate correct phone numbers', () => {
      expect(isValidPhone('+1234567890')).toBe(true);
      expect(isValidPhone('+1-234-567-8900')).toBe(true);
      expect(isValidPhone('1234567890')).toBe(true);
    });

    it('should reject invalid phone numbers', () => {
      expect(isValidPhone('123')).toBe(false);
      expect(isValidPhone('abc123')).toBe(false);
      expect(isValidPhone('+12345678901234567890')).toBe(false);
    });

    it('should handle edge cases', () => {
      expect(isValidPhone('')).toBe(false);
      expect(isValidPhone(null as any)).toBe(false);
      expect(isValidPhone(undefined as any)).toBe(false);
    });
  });

  describe('isValidPassword', () => {
    it('should validate strong passwords', () => {
      expect(isValidPassword('Password123!')).toBe(true);
      expect(isValidPassword('MyStr0ng#Pass')).toBe(true);
      expect(isValidPassword('Test123$')).toBe(true);
    });

    it('should reject weak passwords', () => {
      expect(isValidPassword('password')).toBe(false); // no uppercase, numbers, special chars
      expect(isValidPassword('PASSWORD')).toBe(false); // no lowercase, numbers, special chars
      expect(isValidPassword('Password')).toBe(false); // no numbers, special chars
      expect(isValidPassword('Password123')).toBe(false); // no special chars
      expect(isValidPassword('Pass1!')).toBe(false); // too short
    });

    it('should handle edge cases', () => {
      expect(isValidPassword('')).toBe(false);
      expect(isValidPassword(null as any)).toBe(false);
      expect(isValidPassword(undefined as any)).toBe(false);
    });
  });

  describe('sanitizeInput', () => {
    it('should sanitize HTML input', () => {
      const input = '<script>alert("xss")</script>Hello World';
      const sanitized = sanitizeInput(input);
      expect(sanitized).toBe('Hello World');
    });

    it('should handle normal text', () => {
      const input = 'Hello World';
      const sanitized = sanitizeInput(input);
      expect(sanitized).toBe('Hello World');
    });

    it('should handle empty input', () => {
      expect(sanitizeInput('')).toBe('');
      expect(sanitizeInput(null as any)).toBe('');
      expect(sanitizeInput(undefined as any)).toBe('');
    });
  });
});

describe('Object Utilities', () => {
  describe('omit', () => {
    it('should omit specified keys from object', () => {
      const obj = { a: 1, b: 2, c: 3, d: 4 };
      const result = omit(obj, ['b', 'd']);
      expect(result).toEqual({ a: 1, c: 3 });
    });

    it('should handle empty keys array', () => {
      const obj = { a: 1, b: 2 };
      const result = omit(obj, []);
      expect(result).toEqual(obj);
    });

    it('should handle non-existent keys', () => {
      const obj = { a: 1, b: 2 };
      const result = omit(obj, ['c', 'd']);
      expect(result).toEqual(obj);
    });
  });

  describe('removeDuplicates', () => {
    it('should remove duplicates from array', () => {
      const array = [1, 2, 2, 3, 3, 3, 4];
      const result = removeDuplicates(array);
      expect(result).toEqual([1, 2, 3, 4]);
    });

    it('should remove duplicates by key', () => {
      const array = [
        { id: 1, name: 'John' },
        { id: 2, name: 'Jane' },
        { id: 1, name: 'John' },
        { id: 3, name: 'Bob' }
      ];
      const result = removeDuplicates(array, 'id');
      expect(result).toHaveLength(3);
      expect(result[0].id).toBe(1);
      expect(result[1].id).toBe(2);
      expect(result[2].id).toBe(3);
    });

    it('should handle empty array', () => {
      const result = removeDuplicates([]);
      expect(result).toEqual([]);
    });
  });

  describe('groupBy', () => {
    it('should group array by key', () => {
      const array = [
        { category: 'A', value: 1 },
        { category: 'B', value: 2 },
        { category: 'A', value: 3 },
        { category: 'B', value: 4 }
      ];
      const result = groupBy(array, 'category');
      expect(result).toEqual({
        A: [{ category: 'A', value: 1 }, { category: 'A', value: 3 }],
        B: [{ category: 'B', value: 2 }, { category: 'B', value: 4 }]
      });
    });

    it('should handle empty array', () => {
      const result = groupBy([], 'key');
      expect(result).toEqual({});
    });
  });
});





