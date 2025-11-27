# API Middleware Documentation

This directory contains all the middleware functions for the Food Platform API. Each middleware file is designed to handle specific aspects of request processing, security, and validation.

## Middleware Files

### 🔐 Authentication & Authorization

#### `auth.middleware.ts`
JWT-based authentication middleware with three main functions:
- `authenticate()` - Verifies JWT token and adds user data to request
- `optionalAuth()` - Verifies JWT token if present, but doesn't require it
- `requireAuth()` - Ensures user is authenticated, throws error if not

#### `rbac.middleware.ts`
Role-Based Access Control middleware:
- `requireRole(role)` - Requires specific role or higher
- `requirePermission(permission)` - Requires specific permission
- `requireAnyPermission(permissions[])` - Requires any of the specified permissions
- `requireAllPermissions(permissions[])` - Requires all specified permissions
- `requireOwnership(resourceIdParam)` - Ensures user can only access their own resources
- `requireRestaurantOwnership(restaurantIdParam)` - Restaurant-specific ownership control

### 🚦 Rate Limiting

#### `rate-limit.middleware.ts`
Rate limiting middleware to prevent abuse:
- `generalLimiter` - General API rate limiting (100 requests/15min)
- `authLimiter` - Authentication endpoints (5 requests/15min)
- `apiLimiter` - General API usage (200 requests/15min)
- `strictLimiter` - Sensitive operations (3 requests/hour)
- `uploadLimiter` - File uploads (20 requests/hour)
- `searchLimiter` - Search endpoints (30 requests/minute)
- `createCustomLimiter(options)` - Custom rate limiter

### ✅ Validation

#### `validate.middleware.ts`
Comprehensive validation middleware using Joi:
- `validateRequest(schema)` - Validates request body
- `validateQuery(schema)` - Validates query parameters
- `validateParams(schema)` - Validates URL parameters
- `validateHeaders(schema)` - Validates request headers
- `validateAll(schemas)` - Validates multiple parts at once
- `customValidation(validator)` - Custom validation logic

### 📁 File Upload

#### `upload.middleware.ts`
File upload handling with Multer:
- `uploadSingle(fieldName)` - Single file upload
- `uploadMultiple(fieldName, maxCount)` - Multiple files upload
- `uploadFields(fields)` - Mixed field uploads
- `uploadProfileImage` - Profile image specific
- `uploadRestaurantImage` - Restaurant image specific
- `uploadMenuImage` - Menu image specific
- `uploadFoodImage` - Food item image specific
- `uploadFoodImages` - Multiple food images
- `createCustomUpload(options)` - Custom upload configuration

### 🧹 Input Sanitization

#### `sanitize.middleware.ts`
Input sanitization and cleaning:
- `sanitizeInput` - General input sanitization
- `sanitizeEmail` - Email field sanitization
- `sanitizePhone` - Phone number sanitization
- `sanitizeUrl` - URL field sanitization
- `sanitizePassword` - Password field sanitization
- `sanitizeText` - Text field sanitization
- `sanitizeNumeric` - Numeric field sanitization
- `sanitizeAll` - Applies all sanitization rules
- `sanitizeCustomFields(config)` - Custom field sanitization

### 🌐 CORS Handling

#### `cors.middleware.ts`
Cross-Origin Resource Sharing configuration:
- `corsHandler` - Main CORS handler
- `corsDev` - Development CORS (permissive)
- `corsProd` - Production CORS (strict)
- `corsApi` - API-specific CORS
- `corsAdmin` - Admin panel CORS
- `corsMobile` - Mobile app CORS
- `createCustomCors(options)` - Custom CORS configuration
- `corsErrorHandler` - CORS error handling
- `corsPreflight` - Preflight request handling

### 📦 Response Compression

#### `compression.middleware.ts`
Response compression using gzip/deflate:
- `compressionHandler` - Main compression handler
- `highCompression` - Maximum compression
- `fastCompression` - Fast compression
- `apiCompression` - API-optimized compression
- `staticCompression` - Static file compression
- `devCompression` - Development compression
- `prodCompression` - Production compression
- `createCustomCompression(options)` - Custom compression
- `compressionInfo` - Compression statistics
- `compressionHeaders` - Compression headers

### 🛠️ Utility Middleware

#### `error.middleware.ts`
Error handling middleware:
- `asyncHandler(fn)` - Wraps async functions to catch errors
- `errorHandler(err, req, res, next)` - Global error handler

#### `logger.middleware.ts`
Request logging middleware:
- `requestLogger` - Logs HTTP requests with timing and status

#### `security.middleware.ts`
Security headers middleware:
- `securityHeaders` - Sets security-related HTTP headers

## Usage Examples

### Basic Authentication
```typescript
import { authenticate, requireRole } from './middleware';

// Protect route with authentication
router.get('/profile', authenticate, getProfile);

// Require specific role
router.post('/admin/users', authenticate, requireRole('admin'), createUser);
```

### Validation
```typescript
import { validateRequest } from './middleware';
import Joi from 'joi';

const userSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  age: Joi.number().min(18).max(100)
});

router.post('/users', validateRequest(userSchema), createUser);
```

### File Upload
```typescript
import { uploadProfileImage } from './middleware';

router.post('/profile/image', uploadProfileImage, uploadProfileImageHandler);
```

### Rate Limiting
```typescript
import { authLimiter, apiLimiter } from './middleware';

// Apply rate limiting
router.post('/login', authLimiter, login);
router.get('/restaurants', apiLimiter, getRestaurants);
```

### CORS
```typescript
import { corsHandler, corsApi } from './middleware';

// Apply CORS
app.use(corsHandler);
app.use('/api', corsApi);
```

## Environment Configuration

Make sure to set the following environment variables:

```env
JWT_SECRET=your-jwt-secret-key
NODE_ENV=development|production
```

## Security Considerations

1. **Authentication**: Always use `authenticate` middleware for protected routes
2. **Authorization**: Use RBAC middleware to control access based on roles and permissions
3. **Rate Limiting**: Apply appropriate rate limits to prevent abuse
4. **Input Validation**: Always validate and sanitize user input
5. **File Uploads**: Use upload middleware with proper file type and size restrictions
6. **CORS**: Configure CORS properly for your environment
7. **Compression**: Use compression to reduce bandwidth usage
8. **Security Headers**: Apply security headers to protect against common attacks

## Error Handling

All middleware functions use the standard Express error handling pattern. Errors are passed to the `errorHandler` middleware which:
- Logs errors appropriately
- Returns consistent error responses
- Handles different error types (validation, authentication, etc.)
- Provides stack traces in development mode

## Performance Considerations

- Rate limiting helps prevent abuse and ensures fair usage
- Compression reduces bandwidth usage and improves response times
- Input sanitization prevents malicious input from reaching your application
- Proper CORS configuration prevents unnecessary preflight requests
- File upload middleware handles large files efficiently

## Testing

Each middleware can be tested independently:

```typescript
import request from 'supertest';
import { app } from '../app';

describe('Authentication Middleware', () => {
  it('should require authentication', async () => {
    const response = await request(app)
      .get('/protected-route')
      .expect(401);
    
    expect(response.body.error).toBe('Access token is required');
  });
});
```
