#!/bin/bash

# Database Browser for Food Platform
# Alternative to Prisma Studio using psql with better interface

echo "🍽️  Food Platform Database Browser"
echo "=================================="
echo ""

# Database connection details
DB_HOST="localhost"
DB_PORT="5432"
DB_NAME="food_delivery"
DB_USER="food_platform_user"
DB_SCHEMA="food_delivery"

# Check if PostgreSQL is running
if ! pg_isready -h $DB_HOST -p $DB_PORT > /dev/null 2>&1; then
    echo "❌ PostgreSQL is not running!"
    echo "   Please start PostgreSQL service:"
    echo "   brew services start postgresql@14"
    exit 1
fi

echo "✅ PostgreSQL is running"
echo ""

# Function to show main menu
show_menu() {
    echo "📋 Database Browser Menu:"
    echo "1) View Users"
    echo "2) View Restaurants"
    echo "3) View Orders"
    echo "4) View Menu Items"
    echo "5) View Payments"
    echo "6) View Reviews"
    echo "7) View Notifications"
    echo "8) View Driver Profiles"
    echo "9) View Coupons"
    echo "10) View Support Tickets"
    echo "11) Custom Query"
    echo "12) Database Statistics"
    echo "13) Exit"
    echo ""
}

# Function to view users
view_users() {
    echo "👥 Users:"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
    SELECT 
        id,
        email,
        full_name,
        role,
        country_code,
        is_verified,
        is_active,
        created_at
    FROM $DB_SCHEMA.users 
    ORDER BY created_at DESC 
    LIMIT 10;
    " 2>/dev/null || echo "   Unable to fetch users"
    echo ""
}

# Function to view restaurants
view_restaurants() {
    echo "🏪 Restaurants:"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
    SELECT 
        id,
        name,
        address,
        phone,
        is_active,
        is_verified,
        average_rating,
        total_reviews,
        created_at
    FROM $DB_SCHEMA.restaurants 
    ORDER BY created_at DESC 
    LIMIT 10;
    " 2>/dev/null || echo "   Unable to fetch restaurants"
    echo ""
}

# Function to view orders
view_orders() {
    echo "📦 Orders:"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
    SELECT 
        id,
        order_number,
        customer_id,
        restaurant_id,
        status,
        total_amount,
        payment_status,
        created_at
    FROM $DB_SCHEMA.orders 
    ORDER BY created_at DESC 
    LIMIT 10;
    " 2>/dev/null || echo "   Unable to fetch orders"
    echo ""
}

# Function to view menu items
view_menu_items() {
    echo "🍕 Menu Items:"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
    SELECT 
        id,
        name,
        price,
        restaurant_id,
        status,
        is_popular,
        created_at
    FROM $DB_SCHEMA.menu_items 
    ORDER BY created_at DESC 
    LIMIT 10;
    " 2>/dev/null || echo "   Unable to fetch menu items"
    echo ""
}

# Function to view payments
view_payments() {
    echo "💳 Payments:"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
    SELECT 
        id,
        order_id,
        amount,
        status,
        method,
        created_at
    FROM $DB_SCHEMA.payments 
    ORDER BY created_at DESC 
    LIMIT 10;
    " 2>/dev/null || echo "   Unable to fetch payments"
    echo ""
}

# Function to view reviews
view_reviews() {
    echo "⭐ Reviews:"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
    SELECT 
        'Restaurant' as type,
        id,
        customer_id,
        restaurant_id as target_id,
        rating,
        created_at
    FROM $DB_SCHEMA.restaurant_reviews 
    UNION ALL
    SELECT 
        'Driver' as type,
        id,
        customer_id,
        driver_id as target_id,
        rating,
        created_at
    FROM $DB_SCHEMA.driver_reviews
    ORDER BY created_at DESC 
    LIMIT 10;
    " 2>/dev/null || echo "   Unable to fetch reviews"
    echo ""
}

# Function to view notifications
view_notifications() {
    echo "🔔 Notifications:"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
    SELECT 
        id,
        user_id,
        title,
        type,
        is_read,
        created_at
    FROM $DB_SCHEMA.notifications 
    ORDER BY created_at DESC 
    LIMIT 10;
    " 2>/dev/null || echo "   Unable to fetch notifications"
    echo ""
}

# Function to view driver profiles
view_driver_profiles() {
    echo "🚗 Driver Profiles:"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
    SELECT 
        id,
        user_id,
        license_number,
        vehicle_type,
        is_available,
        rating,
        total_deliveries,
        created_at
    FROM $DB_SCHEMA.driver_profiles 
    ORDER BY created_at DESC 
    LIMIT 10;
    " 2>/dev/null || echo "   Unable to fetch driver profiles"
    echo ""
}

# Function to view coupons
view_coupons() {
    echo "🎫 Coupons:"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
    SELECT 
        id,
        code,
        name,
        type,
        value,
        usage_limit,
        used_count,
        is_active,
        valid_from,
        valid_until
    FROM $DB_SCHEMA.coupons 
    ORDER BY created_at DESC 
    LIMIT 10;
    " 2>/dev/null || echo "   Unable to fetch coupons"
    echo ""
}

# Function to view support tickets
view_support_tickets() {
    echo "🎫 Support Tickets:"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
    SELECT 
        id,
        user_id,
        subject,
        status,
        priority,
        created_at
    FROM $DB_SCHEMA.support_tickets 
    ORDER BY created_at DESC 
    LIMIT 10;
    " 2>/dev/null || echo "   Unable to fetch support tickets"
    echo ""
}

# Function to run custom query
custom_query() {
    echo "🔍 Custom Query:"
    echo "Enter your SQL query (or 'back' to return to menu):"
    read -p "SQL> " query
    
    if [ "$query" = "back" ]; then
        return
    fi
    
    echo "Executing query..."
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "$query" 2>/dev/null || echo "   Query failed"
    echo ""
}

# Function to show database statistics
show_stats() {
    echo "📊 Database Statistics:"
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

# Main loop
while true; do
    show_menu
    read -p "Enter your choice (1-13): " choice
    
    case $choice in
        1) view_users ;;
        2) view_restaurants ;;
        3) view_orders ;;
        4) view_menu_items ;;
        5) view_payments ;;
        6) view_reviews ;;
        7) view_notifications ;;
        8) view_driver_profiles ;;
        9) view_coupons ;;
        10) view_support_tickets ;;
        11) custom_query ;;
        12) show_stats ;;
        13) 
            echo "👋 Goodbye!"
            exit 0
            ;;
        *)
            echo "❌ Invalid choice. Please enter 1-13."
            ;;
    esac
    
    echo "Press Enter to continue..."
    read
done

