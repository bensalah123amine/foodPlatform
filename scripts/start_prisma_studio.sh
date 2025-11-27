#!/bin/bash

# Prisma Studio Launcher for Food Platform Database
echo "🍽️  Food Platform Database - Prisma Studio"
echo "=========================================="
echo ""

# Check if PostgreSQL is running
if ! pg_isready -h localhost -p 5432 > /dev/null 2>&1; then
    echo "❌ PostgreSQL is not running!"
    echo "   Please start PostgreSQL service:"
    echo "   brew services start postgresql@14"
    exit 1
fi

echo "✅ PostgreSQL is running"
echo ""

# Check if database exists
if ! psql -h localhost -p 5432 -U food_platform_user -d food_delivery -c "SELECT 1;" > /dev/null 2>&1; then
    echo "❌ Database connection failed!"
    echo "   Please check database credentials"
    exit 1
fi

echo "✅ Database connection successful"
echo ""

# Start Prisma Studio
echo "🚀 Starting Prisma Studio..."
echo "   Open your browser and go to: http://localhost:5555"
echo "   Press Ctrl+C to stop"
echo ""

cd /Users/aminebensalah/myProjects/FoodPlatform/prisma-studio
npx prisma studio

