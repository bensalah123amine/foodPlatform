# Food Platform Backend Scripts

This directory contains utility scripts for managing the Food Platform backend application, including database operations, testing, documentation generation, and maintenance tasks.

## 📁 Scripts Overview

### 🗄️ Database Management Scripts

#### `seed-database.ts`
Populates the database with initial data for development and testing.

**Usage:**
```bash
npm run seed
```

**Features:**
- Seeds countries, cities, and categories
- Creates sample users (admin, restaurant owner, customer, delivery driver)
- Adds sample restaurants with menu items
- Creates promotional codes
- Handles conflicts gracefully with `ON CONFLICT DO NOTHING`

#### `migrate-database.ts`
Manages database schema migrations.

**Usage:**
```bash
# Run pending migrations
npm run migrate:up

# Rollback last migration
npm run migrate:down

# Rollback multiple migrations
npm run migrate:down 3

# Check migration status
npm run migrate:status
```

**Features:**
- Tracks executed migrations in `migrations` table
- Supports rollback operations
- Shows migration status and execution times
- Handles transaction safety

#### `backup-db.ts`
Creates database backups in various formats.

**Usage:**
```bash
# Create full backup
npm run backup:full

# Create schema-only backup
npm run backup:schema

# Create data-only backup
npm run backup:data

# Backup specific table
npm run backup table users

# List available backups
npm run backup:list

# Clean up old backups
npm run backup:cleanup 30
```

**Features:**
- Multiple backup formats (SQL, custom, tar, directory)
- Compression support
- Table-specific backups
- Automatic cleanup of old backups
- Backup validation

#### `restore-db.ts`
Restores database from backup files.

**Usage:**
```bash
# Restore full database
npm run restore:full backup_file.sql

# Restore schema only
npm run restore:schema backup_file.sql

# Restore data only
npm run restore:data backup_file.sql

# Restore specific table
npm run restore:table backup_file.sql users

# Validate backup file
npm run restore:validate backup_file.sql

# Show backup information
npm run restore:info backup_file.sql
```

**Features:**
- Supports multiple backup formats
- Schema and data-only restores
- Table-specific restores
- Backup validation
- Database creation and dropping options

### 👤 Admin Management Scripts

#### `create-admin.ts`
Manages admin user accounts.

**Usage:**
```bash
# Create admin with specific details
npm run create-admin create admin@example.com +1234567890 Password123! "Admin Name" US 1 1985-01-01

# Create admin with random password
npm run create-admin:random admin@example.com +1234567890 "Admin Name" US 1 1985-01-01

# List all admins
npm run admin:list

# Get admin details
npm run admin:get 1

# Update admin password
npm run create-admin update-password 1 NewPassword123!

# Update admin email
npm run create-admin update-email 1 newadmin@example.com

# Activate admin
npm run admin:activate 1

# Deactivate admin
npm run admin:deactivate 1

# Delete admin
npm run create-admin delete 1
```

**Features:**
- Password validation and hashing
- Email and phone validation
- Random password generation
- Admin activation/deactivation
- Prevents deletion of last active admin

### 🧹 Maintenance Scripts

#### `clean-uploads.ts`
Cleans up old and unnecessary uploaded files.

**Usage:**
```bash
# Clean files older than 30 days and larger than 100MB
npm run clean-uploads clean 30 100

# Dry run (preview what would be deleted)
npm run clean-uploads clean 30 100 --dry-run

# Show upload statistics
npm run clean-uploads:stats

# Clean orphaned files
npm run clean-uploads:orphaned
```

**Features:**
- Age-based cleanup (configurable days)
- Size-based cleanup (configurable MB)
- File type filtering
- Exclude pattern support
- Dry run mode
- Orphaned file detection
- Detailed statistics

#### `generate-docs.ts`
Generates comprehensive database documentation.

**Usage:**
```bash
npm run generate-docs
```

**Features:**
- Auto-generates markdown documentation
- Table schemas and relationships
- Index information
- Constraint details
- Column descriptions
- Row counts and statistics

## 🧪 Testing Scripts

### Test Execution
```bash
# Run all tests
npm test

# Run unit tests only
npm run test:unit

# Run integration tests only
npm run test:integration

# Run E2E tests only
npm run test:e2e

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

### Test Structure
```
tests/
├── unit/                    # Unit tests
│   ├── services/           # Service layer tests
│   ├── repositories/       # Repository tests
│   └── utils/              # Utility function tests
├── integration/            # Integration tests
│   ├── api/               # API endpoint tests
│   └── database/          # Database integration tests
├── e2e/                   # End-to-end tests
│   └── scenarios/         # Complete user flows
├── fixtures/              # Test data
└── helpers/               # Test utilities
```

## 🔧 Development Scripts

### Code Quality
```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format

# Check formatting
npm run format:check
```

### Build and Run
```bash
# Development mode
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## 📋 Environment Setup

### Required Environment Variables
```bash
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=food_platform
DB_USER=postgres
DB_PASSWORD=password

# Test Database (for testing)
TEST_DB_HOST=localhost
TEST_DB_PORT=5432
TEST_DB_NAME=food_platform_test
TEST_DB_USER=postgres
TEST_DB_PASSWORD=password

# JWT Configuration
JWT_SECRET=your-jwt-secret
JWT_REFRESH_SECRET=your-refresh-secret

# File Uploads
UPLOAD_PATH=./uploads
```

### Prerequisites
- Node.js >= 18.0.0
- PostgreSQL >= 12
- npm >= 8.0.0

## 🚀 Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Run migrations:**
   ```bash
   npm run migrate:up
   ```

4. **Seed database:**
   ```bash
   npm run seed
   ```

5. **Create admin user:**
   ```bash
   npm run create-admin:random
   ```

6. **Start development server:**
   ```bash
   npm run dev
   ```

## 📊 Monitoring and Maintenance

### Regular Maintenance Tasks

1. **Database Backups:**
   ```bash
   # Daily full backup
   npm run backup:full
   
   # Weekly cleanup
   npm run backup:cleanup 30
   ```

2. **File Cleanup:**
   ```bash
   # Monthly cleanup
   npm run clean-uploads clean 30 100
   
   # Check upload statistics
   npm run clean-uploads:stats
   ```

3. **Documentation Updates:**
   ```bash
   # After schema changes
   npm run generate-docs
   ```

### Health Checks

1. **Test Database Connection:**
   ```bash
   npm run restore test
   ```

2. **Run Test Suite:**
   ```bash
   npm run test:coverage
   ```

3. **Check Migration Status:**
   ```bash
   npm run migrate:status
   ```

## 🔒 Security Considerations

- All scripts use environment variables for sensitive data
- Passwords are properly hashed using bcrypt
- Database connections use connection pooling
- Backup files should be stored securely
- Admin creation requires strong password validation

## 📝 Logging

All scripts use the application's logging system (`winston`) and output structured logs with appropriate levels:
- `info`: Normal operations
- `warn`: Non-critical issues
- `error`: Critical failures

## 🤝 Contributing

When adding new scripts:

1. Follow the existing patterns and structure
2. Include comprehensive error handling
3. Add proper logging
4. Update this README with usage examples
5. Add appropriate npm scripts to `package.json`
6. Include validation and safety checks

## 📞 Support

For issues with scripts:
1. Check the logs for detailed error messages
2. Verify environment variables are set correctly
3. Ensure database connectivity
4. Check file permissions for uploads and backups





