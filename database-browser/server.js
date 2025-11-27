const express = require('express');
const { Pool } = require('pg');
const path = require('path');

const app = express();
const port = 3001;

// Database connection
const pool = new Pool({
  user: 'food_platform_user',
  host: 'localhost',
  database: 'food_delivery',
  password: 'food_platform_password',
  port: 5432,
});

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Routes
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>🍽️ Food Platform Database Browser</title>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }
            
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                min-height: 100vh;
                padding: 20px;
            }
            
            .container {
                max-width: 1200px;
                margin: 0 auto;
                background: white;
                border-radius: 15px;
                box-shadow: 0 20px 40px rgba(0,0,0,0.1);
                overflow: hidden;
            }
            
            .header {
                background: linear-gradient(135deg, #ff6b6b, #ee5a24);
                color: white;
                padding: 40px;
                text-align: center;
            }
            
            .header h1 {
                font-size: 3em;
                margin-bottom: 10px;
                font-weight: 300;
            }
            
            .header p {
                font-size: 1.2em;
                opacity: 0.9;
            }
            
            .content {
                padding: 40px;
            }
            
            .menu {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
                gap: 25px;
                margin-bottom: 40px;
            }
            
            .menu-item {
                background: #f8f9fa;
                border: 2px solid #e9ecef;
                border-radius: 12px;
                padding: 25px;
                text-align: center;
                cursor: pointer;
                transition: all 0.3s ease;
                text-decoration: none;
                color: #333;
                position: relative;
                overflow: hidden;
            }
            
            .menu-item::before {
                content: '';
                position: absolute;
                top: 0;
                left: -100%;
                width: 100%;
                height: 100%;
                background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
                transition: left 0.5s;
            }
            
            .menu-item:hover::before {
                left: 100%;
            }
            
            .menu-item:hover {
                background: #e9ecef;
                border-color: #007bff;
                transform: translateY(-5px);
                box-shadow: 0 10px 25px rgba(0,123,255,0.2);
            }
            
            .menu-item h3 {
                margin: 0 0 15px 0;
                color: #007bff;
                font-size: 1.3em;
            }
            
            .menu-item p {
                margin: 0;
                color: #666;
                font-size: 0.95em;
                line-height: 1.4;
            }
            
            .data-container {
                background: white;
                border-radius: 12px;
                padding: 30px;
                box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            }
            
            .data-table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 20px;
                background: white;
                border-radius: 8px;
                overflow: hidden;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            
            .data-table th {
                background: linear-gradient(135deg, #007bff, #0056b3);
                color: white;
                padding: 18px;
                text-align: left;
                font-weight: 600;
                font-size: 0.95em;
            }
            
            .data-table td {
                padding: 15px 18px;
                border-bottom: 1px solid #e9ecef;
                font-size: 0.9em;
            }
            
            .data-table tr:hover {
                background: #f8f9fa;
            }
            
            .data-table tr:last-child td {
                border-bottom: none;
            }
            
            .loading {
                text-align: center;
                padding: 60px;
                color: #666;
                font-size: 1.1em;
            }
            
            .loading::after {
                content: '';
                display: inline-block;
                width: 20px;
                height: 20px;
                border: 3px solid #f3f3f3;
                border-top: 3px solid #007bff;
                border-radius: 50%;
                animation: spin 1s linear infinite;
                margin-left: 10px;
            }
            
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
            
            .error {
                background: #f8d7da;
                color: #721c24;
                padding: 20px;
                border-radius: 8px;
                margin: 20px 0;
                border-left: 4px solid #dc3545;
            }
            
            .success {
                background: #d4edda;
                color: #155724;
                padding: 20px;
                border-radius: 8px;
                margin: 20px 0;
                border-left: 4px solid #28a745;
            }
            
            .stats {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 20px;
                margin: 20px 0;
            }
            
            .stat-card {
                background: #f8f9fa;
                padding: 20px;
                border-radius: 8px;
                text-align: center;
                border-left: 4px solid #007bff;
            }
            
            .stat-number {
                font-size: 2em;
                font-weight: bold;
                color: #007bff;
            }
            
            .stat-label {
                color: #666;
                margin-top: 5px;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🍽️ Food Platform Database Browser</h1>
                <p>Browse and manage your database with ease</p>
            </div>
            <div class="content">
                <div class="menu">
                    <a href="/api/users" class="menu-item">
                        <h3>👥 Users</h3>
                        <p>View and manage users (customers, restaurants, drivers)</p>
                    </a>
                    <a href="/api/restaurants" class="menu-item">
                        <h3>🏪 Restaurants</h3>
                        <p>View and manage restaurants</p>
                    </a>
                    <a href="/api/orders" class="menu-item">
                        <h3>📦 Orders</h3>
                        <p>View and manage orders</p>
                    </a>
                    <a href="/api/menu-items" class="menu-item">
                        <h3>🍕 Menu Items</h3>
                        <p>View and manage menu items</p>
                    </a>
                    <a href="/api/payments" class="menu-item">
                        <h3>💳 Payments</h3>
                        <p>View and manage payments</p>
                    </a>
                    <a href="/api/reviews" class="menu-item">
                        <h3>⭐ Reviews</h3>
                        <p>View and manage reviews</p>
                    </a>
                    <a href="/api/notifications" class="menu-item">
                        <h3>🔔 Notifications</h3>
                        <p>View and manage notifications</p>
                    </a>
                    <a href="/api/drivers" class="menu-item">
                        <h3>🚗 Drivers</h3>
                        <p>View and manage driver profiles</p>
                    </a>
                </div>
                <div id="data-container" class="data-container">
                    <div class="loading">Select a table from the menu above to view data</div>
                </div>
            </div>
        </div>

        <script>
            // Add click handlers for menu items
            document.querySelectorAll('.menu-item').forEach(item => {
                item.addEventListener('click', async (e) => {
                    e.preventDefault();
                    const url = item.getAttribute('href');
                    await loadData(url);
                });
            });

            async function loadData(url) {
                const container = document.getElementById('data-container');
                container.innerHTML = '<div class="loading">Loading data</div>';
                
                try {
                    const response = await fetch(url);
                    const data = await response.json();
                    
                    if (data.error) {
                        container.innerHTML = \`<div class="error">Error: \${data.error}</div>\`;
                        return;
                    }
                    
                    if (data.length === 0) {
                        container.innerHTML = '<div class="success">No data found</div>';
                        return;
                    }
                    
                    // Create table
                    const table = document.createElement('table');
                    table.className = 'data-table';
                    
                    // Create header
                    const thead = document.createElement('thead');
                    const headerRow = document.createElement('tr');
                    Object.keys(data[0]).forEach(key => {
                        const th = document.createElement('th');
                        th.textContent = key.replace(/_/g, ' ').toUpperCase();
                        headerRow.appendChild(th);
                    });
                    thead.appendChild(headerRow);
                    table.appendChild(thead);
                    
                    // Create body
                    const tbody = document.createElement('tbody');
                    data.forEach(row => {
                        const tr = document.createElement('tr');
                        Object.values(row).forEach(value => {
                            const td = document.createElement('td');
                            td.textContent = value || '';
                            tr.appendChild(td);
                        });
                        tbody.appendChild(tr);
                    });
                    table.appendChild(tbody);
                    
                    container.innerHTML = '';
                    container.appendChild(table);
                    
                } catch (error) {
                    container.innerHTML = \`<div class="error">Error loading data: \${error.message}</div>\`;
                }
            }
        </script>
    </body>
    </html>
  `);
});

// API Routes
app.get('/api/users', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id,
        email,
        full_name,
        role,
        country_code,
        is_verified,
        is_active,
        created_at
      FROM food_delivery.users 
      ORDER BY created_at DESC 
      LIMIT 50
    `);
    res.json(result.rows);
  } catch (error) {
    res.json({ error: error.message });
  }
});

app.get('/api/restaurants', async (req, res) => {
  try {
    const result = await pool.query(`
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
      FROM food_delivery.restaurants 
      ORDER BY created_at DESC 
      LIMIT 50
    `);
    res.json(result.rows);
  } catch (error) {
    res.json({ error: error.message });
  }
});

app.get('/api/orders', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id,
        order_number,
        customer_id,
        restaurant_id,
        status,
        total_amount,
        payment_status,
        created_at
      FROM food_delivery.orders 
      ORDER BY created_at DESC 
      LIMIT 50
    `);
    res.json(result.rows);
  } catch (error) {
    res.json({ error: error.message });
  }
});

app.get('/api/menu-items', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id,
        name,
        price,
        restaurant_id,
        status,
        is_popular,
        created_at
      FROM food_delivery.menu_items 
      ORDER BY created_at DESC 
      LIMIT 50
    `);
    res.json(result.rows);
  } catch (error) {
    res.json({ error: error.message });
  }
});

app.get('/api/payments', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id,
        order_id,
        amount,
        status,
        method,
        created_at
      FROM food_delivery.payments 
      ORDER BY created_at DESC 
      LIMIT 50
    `);
    res.json(result.rows);
  } catch (error) {
    res.json({ error: error.message });
  }
});

app.get('/api/reviews', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        'Restaurant' as type,
        id,
        customer_id,
        restaurant_id as target_id,
        rating,
        created_at
      FROM food_delivery.restaurant_reviews 
      UNION ALL
      SELECT 
        'Driver' as type,
        id,
        customer_id,
        driver_id as target_id,
        rating,
        created_at
      FROM food_delivery.driver_reviews
      ORDER BY created_at DESC 
      LIMIT 50
    `);
    res.json(result.rows);
  } catch (error) {
    res.json({ error: error.message });
  }
});

app.get('/api/notifications', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id,
        user_id,
        title,
        type,
        is_read,
        created_at
      FROM food_delivery.notifications 
      ORDER BY created_at DESC 
      LIMIT 50
    `);
    res.json(result.rows);
  } catch (error) {
    res.json({ error: error.message });
  }
});

app.get('/api/drivers', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id,
        user_id,
        license_number,
        vehicle_type,
        is_available,
        rating,
        total_deliveries,
        created_at
      FROM food_delivery.driver_profiles 
      ORDER BY created_at DESC 
      LIMIT 50
    `);
    res.json(result.rows);
  } catch (error) {
    res.json({ error: error.message });
  }
});

// Start server
app.listen(port, () => {
  console.log(\`🍽️  Food Platform Database Browser running at http://localhost:\${port}\`);
  console.log('📊 Browse your database with a beautiful web interface!');
  console.log('🔗 Open your browser and go to: http://localhost:3001');
});