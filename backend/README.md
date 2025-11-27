# Food Platform Backend API

A comprehensive Node.js backend API for a food delivery platform built with Express, TypeScript, PostgreSQL, and Redis.

## 🚀 Features

- **Authentication & Authorization**: JWT-based auth with role-based access control
- **User Management**: Customer, restaurant owner, driver, admin, and support roles
- **Restaurant Management**: Restaurant profiles, menus, categories, and reviews
- **Order Management**: Complete order lifecycle with real-time tracking
- **Payment Integration**: Stripe and CMI payment gateway support
- **Notification System**: Email, SMS, and push notifications
- **File Upload**: Image and document upload with cloud storage
- **Caching**: Redis-based caching for improved performance
- **Queue System**: Background job processing with Bull
- **API Documentation**: Swagger/OpenAPI documentation
- **Testing**: Comprehensive test suite with Jest
- **Monitoring**: Logging and error tracking
- **Security**: Rate limiting, CORS, helmet, input validation

## 🏗️ Architecture

The backend follows a layered architecture pattern:

```
src/
├── api/                    # API Layer (Presentation)
│   ├── v1/
│   │   ├── routes/         # Route definitions
│   │   ├── controllers/    # Request handlers
│   │   ├── validators/     # Request validation
│   │   └── middleware/     # API middleware
├── core/                   # Business Logic Layer
│   ├── services/           # Business services
│   ├── usecases/           # Use cases (Clean Architecture)
│   └── domain/             # Domain layer (DDD)
├── infrastructure/         # Infrastructure Layer
│   ├── database/           # Database connection & models
│   ├── cache/              # Redis caching
│   ├── queue/              # Job queue system
│   ├── external/           # External service integrations
│   └── monitoring/         # Logging & monitoring
├── shared/                 # Shared Code
│   ├── constants/          # App constants
│   ├── enums/              # TypeScript enums
│   ├── types/              # TypeScript types
│   ├── utils/              # Utility functions
│   ├── errors/             # Custom error classes
│   └── dto/                 # Data transfer objects
└── config/                 # Configuration
```

## 📋 Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v13 or higher)
- Redis (v6 or higher)
- npm or yarn

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd FoodPlatform/backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env.development
   cp env.example .env.production
   ```
   Fill in the appropriate values in the environment files.

4. **Set up the database**
   ```bash
   # Create database
   createdb food_delivery
   
   # Run migrations (when implemented)
   npm run migrate
   
   # Seed database (when implemented)
   npm run seed
   ```

5. **Start Redis server**
   ```bash
   redis-server
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

## 🔧 Configuration

### Environment Variables

Create `.env.development` and `.env.production` files with the following variables:

```env
# App Configuration
APP_NAME=Food Platform API
NODE_ENV=development
PORT=3000

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=food_delivery
DB_USERNAME=postgres
DB_PASSWORD=password

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=24h

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_USERNAME=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

# SMS Configuration (Twilio)
TWILIO_ACCOUNT_SID=your-twilio-account-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token

# Payment Configuration
STRIPE_SECRET_KEY=sk_test_your-stripe-secret-key
CMI_MERCHANT_ID=your-cmi-merchant-id
```

## 📚 API Documentation

### Authentication Endpoints

- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh-token` - Refresh access token
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password
- `POST /api/v1/auth/verify-email` - Verify email address
- `POST /api/v1/auth/verify-phone` - Verify phone number

### User Endpoints

- `GET /api/v1/users/profile` - Get user profile
- `PUT /api/v1/users/profile` - Update user profile
- `POST /api/v1/users/upload-avatar` - Upload profile image
- `GET /api/v1/users/addresses` - Get user addresses
- `POST /api/v1/users/addresses` - Add new address

### Restaurant Endpoints

- `GET /api/v1/restaurants` - Get restaurants list
- `GET /api/v1/restaurants/:id` - Get restaurant details
- `GET /api/v1/restaurants/search` - Search restaurants
- `POST /api/v1/restaurants` - Create restaurant (owner only)
- `PUT /api/v1/restaurants/:id` - Update restaurant (owner only)

### Menu Endpoints

- `GET /api/v1/menu/restaurant/:id` - Get restaurant menu
- `GET /api/v1/menu/item/:id` - Get menu item details
- `POST /api/v1/menu/items` - Create menu item (owner only)
- `PUT /api/v1/menu/items/:id` - Update menu item (owner only)

### Order Endpoints

- `POST /api/v1/orders` - Create new order
- `GET /api/v1/orders` - Get user orders
- `GET /api/v1/orders/:id` - Get order details
- `PUT /api/v1/orders/:id/status` - Update order status
- `POST /api/v1/orders/:id/cancel` - Cancel order
- `GET /api/v1/orders/:id/track` - Track order

### Payment Endpoints

- `POST /api/v1/payments/create-intent` - Create payment intent
- `POST /api/v1/payments/process` - Process payment
- `POST /api/v1/payments/webhook` - Payment webhook
- `POST /api/v1/payments/refund` - Process refund

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run integration tests
npm run test:integration

# Run e2e tests
npm run test:e2e
```

## 📦 Building

```bash
# Build for production
npm run build

# Start production server
npm start
```

## 🚀 Deployment

### Docker Deployment

```bash
# Build Docker image
docker build -t food-platform-api .

# Run with Docker Compose
docker-compose up -d
```

### Manual Deployment

1. Build the application
2. Set up production environment variables
3. Set up PostgreSQL and Redis
4. Run database migrations
5. Start the application with PM2 or similar

## 🔒 Security Features

- **Authentication**: JWT-based authentication
- **Authorization**: Role-based access control (RBAC)
- **Rate Limiting**: API rate limiting to prevent abuse
- **Input Validation**: Request validation with Joi
- **SQL Injection Protection**: Parameterized queries
- **XSS Protection**: Input sanitization
- **CORS**: Cross-origin resource sharing configuration
- **Helmet**: Security headers
- **Password Hashing**: bcrypt password hashing

## 📊 Monitoring & Logging

- **Winston Logger**: Structured logging with different levels
- **Request Logging**: HTTP request/response logging
- **Error Tracking**: Centralized error handling
- **Performance Monitoring**: Request timing and metrics

## 🔄 Background Jobs

The application uses Bull queue for background job processing:

- Email sending
- SMS sending
- Push notifications
- Image processing
- Analytics processing
- Payment processing

## 📱 External Integrations

- **Payment Gateways**: Stripe, CMI
- **Email Service**: SMTP (Gmail, SendGrid)
- **SMS Service**: Twilio
- **Push Notifications**: Firebase, OneSignal
- **File Storage**: AWS S3, Cloudinary
- **Maps**: Google Maps, Mapbox

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:

- Create an issue in the repository
- Check the API documentation
- Contact the development team

## 🔄 Version History

- **v1.0.0**: Initial release with core features
- **v1.1.0**: Added payment integration and notifications
- **v1.2.0**: Enhanced security and performance optimizations

## 📚 Additional Resources

- [Express.js Documentation](https://expressjs.com/)
- [TypeScript Documentation](https://www.typescriptlang.org/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Redis Documentation](https://redis.io/documentation)
- [JWT Documentation](https://jwt.io/)
- [Swagger Documentation](https://swagger.io/)


