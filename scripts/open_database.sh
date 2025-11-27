#!/bin/bash

# Database Connection Script for Food Platform
# This script helps you connect to the PostgreSQL database

echo "🍽️  Food Platform Database Connection"
echo "====================================="
echo ""

# Database connection details
DB_HOST="localhost"
DB_PORT="5432"
DB_NAME="food_delivery"
DB_USER="food_platform_user"
DB_SCHEMA="food_delivery"

echo "📊 Database Information:"
echo "   Host: $DB_HOST"
echo "   Port: $DB_PORT"
echo "   Database: $DB_NAME"
echo "   User: $DB_USER"
echo "   Schema: $DB_SCHEMA"
echo ""

# Check if PostgreSQL is running
if ! pg_isready -h $DB_HOST -p $DB_PORT > /dev/null 2>&1; then
    echo "❌ PostgreSQL is not running!"
    echo "   Please start PostgreSQL service:"
    echo "   brew services start postgresql@14"
    exit 1
fi

echo "✅ PostgreSQL is running"
echo ""

# Function to show database stats
show_stats() {
    echo "📈 Database Statistics:"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
    SELECT 
        schemaname,
        tablename,
        n_tup_ins as inserts,
        n_tup_upd as updates,
        n_tup_del as deletes
    FROM pg_stat_user_tables 
    WHERE schemaname = '$DB_SCHEMA'
    ORDER BY tablename;
    " 2>/dev/null || echo "   Unable to fetch statistics"
    echo ""
}

# Function to show table list
show_tables() {
    echo "📋 Available Tables:"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = '$DB_SCHEMA' 
    ORDER BY table_name;
    " 2>/dev/null || echo "   Unable to fetch tables"
    echo ""
}

# Function to connect to database
connect_db() {
    echo "🔗 Connecting to database..."
    echo "   Use '\\q' to quit"
    echo "   Use '\\dt $DB_SCHEMA.*' to list tables"
    echo "   Use '\\d $DB_SCHEMA.table_name' to describe a table"
    echo ""
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME
}

# Main menu
while true; do
    echo "Choose an option:"
    echo "1) Connect to database"
    echo "2) Show table list"
    echo "3) Show database statistics"
    echo "4) Quick query (SELECT * FROM users LIMIT 5)"
    echo "5) Exit"
    echo ""
    read -p "Enter your choice (1-5): " choice
    
    case $choice in
        1)
            connect_db
            ;;
        2)
            show_tables
            ;;
        3)
            show_stats
            ;;
        4)
            echo "👥 Sample Users:"
            psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT id, email, full_name, role, is_verified FROM $DB_SCHEMA.users LIMIT 5;" 2>/dev/null || echo "   Unable to fetch users"
            echo ""
            ;;
        5)
            echo "👋 Goodbye!"
            exit 0
            ;;
        *)
            echo "❌ Invalid choice. Please enter 1-5."
            ;;
    esac
done

