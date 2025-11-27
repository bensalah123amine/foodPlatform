const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:8081', 'http://192.168.1.75:8081'],
  credentials: true
}));
app.use(express.json());

// Mock data
const mockRestaurants = [
  {
    id: 1,
    name: "Pizza Palace",
    description: "Best pizza in town",
    rating: 4.5,
    delivery_time: "25-35 min",
    delivery_fee: 2.99,
    minimum_order: 15.00,
    is_featured: true,
    logo: "https://via.placeholder.com/100x100/FF6B6B/FFFFFF?text=PP",
    cover_image: "https://via.placeholder.com/400x200/FF6B6B/FFFFFF?text=Pizza+Palace",
    address: "123 Main St, City",
    phone: "+1-555-0123",
    categories: ["Italian", "Pizza"],
    status: "active"
  },
  {
    id: 2,
    name: "Burger King",
    description: "Flame-grilled burgers",
    rating: 4.2,
    delivery_time: "20-30 min",
    delivery_fee: 1.99,
    minimum_order: 10.00,
    is_featured: false,
    logo: "https://via.placeholder.com/100x100/4ECDC4/FFFFFF?text=BK",
    cover_image: "https://via.placeholder.com/400x200/4ECDC4/FFFFFF?text=Burger+King",
    address: "456 Oak Ave, City",
    phone: "+1-555-0456",
    categories: ["American", "Burgers"],
    status: "active"
  },
  {
    id: 3,
    name: "Sushi Master",
    description: "Fresh sushi and Japanese cuisine",
    rating: 4.8,
    delivery_time: "30-40 min",
    delivery_fee: 3.99,
    minimum_order: 25.00,
    is_featured: true,
    logo: "https://via.placeholder.com/100x100/45B7D1/FFFFFF?text=SM",
    cover_image: "https://via.placeholder.com/400x200/45B7D1/FFFFFF?text=Sushi+Master",
    address: "789 Pine St, City",
    phone: "+1-555-0789",
    categories: ["Japanese", "Sushi"],
    status: "active"
  }
];

const mockCategories = [
  { id: 1, name: "Italian", icon: "🍝" },
  { id: 2, name: "American", icon: "🍔" },
  { id: 3, name: "Japanese", icon: "🍣" },
  { id: 4, name: "Chinese", icon: "🥢" },
  { id: 5, name: "Mexican", icon: "🌮" },
  { id: 6, name: "Indian", icon: "🍛" },
  { id: 7, name: "Thai", icon: "🍜" },
  { id: 8, name: "Mediterranean", icon: "🥗" }
];

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: 'development',
    version: '1.0.0'
  });
});

// API v1 routes
app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: 'v1'
  });
});

// Restaurants endpoints
app.get('/api/v1/restaurants', (req, res) => {
  console.log('GET /api/v1/restaurants - Headers:', req.headers);
  
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const category_id = req.query.category_id;
  
  let filteredRestaurants = [...mockRestaurants];
  
  if (category_id) {
    filteredRestaurants = filteredRestaurants.filter(restaurant => 
      restaurant.categories.some(cat => cat.toLowerCase().includes(category_id.toLowerCase()))
    );
  }
  
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  const paginatedRestaurants = filteredRestaurants.slice(startIndex, endIndex);
  
  res.json({
    success: true,
    message: 'Restaurants retrieved successfully',
    data: paginatedRestaurants,
    meta: {
      page,
      limit,
      total: filteredRestaurants.length,
      totalPages: Math.ceil(filteredRestaurants.length / limit)
    }
  });
});

app.get('/api/v1/restaurants/categories', (req, res) => {
  console.log('GET /api/v1/restaurants/categories - Headers:', req.headers);
  
  res.json({
    success: true,
    message: 'Categories retrieved successfully',
    data: mockCategories
  });
});

app.get('/api/v1/restaurants/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const restaurant = mockRestaurants.find(r => r.id === id);
  
  if (!restaurant) {
    return res.status(404).json({
      success: false,
      message: 'Restaurant not found'
    });
  }
  
  res.json({
    success: true,
    message: 'Restaurant retrieved successfully',
    data: restaurant
  });
});

// Search restaurants
app.get('/api/v1/restaurants/search', (req, res) => {
  const query = req.query.q || '';
  const filteredRestaurants = mockRestaurants.filter(restaurant =>
    restaurant.name.toLowerCase().includes(query.toLowerCase()) ||
    restaurant.description.toLowerCase().includes(query.toLowerCase()) ||
    restaurant.categories.some(cat => cat.toLowerCase().includes(query.toLowerCase()))
  );
  
  res.json({
    success: true,
    message: 'Search completed successfully',
    data: filteredRestaurants,
    meta: {
      query,
      total: filteredRestaurants.length
    }
  });
});

// Featured restaurants
app.get('/api/v1/restaurants/featured', (req, res) => {
  const featuredRestaurants = mockRestaurants.filter(r => r.is_featured);
  
  res.json({
    success: true,
    message: 'Featured restaurants retrieved successfully',
    data: featuredRestaurants
  });
});

// Nearby restaurants
app.get('/api/v1/restaurants/nearby', (req, res) => {
  const { latitude, longitude, radius = 5000 } = req.query;
  
  // Mock nearby restaurants (in real app, this would calculate distance)
  res.json({
    success: true,
    message: 'Nearby restaurants retrieved successfully',
    data: mockRestaurants.slice(0, 3), // Return first 3 as "nearby"
    meta: {
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      radius: parseInt(radius)
    }
  });
});

// Menu endpoints
app.get('/api/v1/restaurants/:id/menu', (req, res) => {
  const id = parseInt(req.params.id);
  const restaurant = mockRestaurants.find(r => r.id === id);
  
  if (!restaurant) {
    return res.status(404).json({
      success: false,
      message: 'Restaurant not found'
    });
  }
  
  // Mock menu data
  const mockMenu = {
    categories: [
      {
        id: 1,
        name: "Appetizers",
        items: [
          {
            id: 1,
            name: "Garlic Bread",
            description: "Fresh baked bread with garlic butter",
            price: 4.99,
            image: "https://via.placeholder.com/200x150/FF6B6B/FFFFFF?text=Garlic+Bread",
            is_available: true
          }
        ]
      },
      {
        id: 2,
        name: "Main Course",
        items: [
          {
            id: 2,
            name: "Margherita Pizza",
            description: "Classic pizza with tomato, mozzarella, and basil",
            price: 12.99,
            image: "https://via.placeholder.com/200x150/4ECDC4/FFFFFF?text=Margherita",
            is_available: true
          }
        ]
      }
    ]
  };
  
  res.json({
    success: true,
    message: 'Menu retrieved successfully',
    data: mockMenu
  });
});

// Reviews endpoints
app.get('/api/v1/restaurants/:id/reviews', (req, res) => {
  const id = parseInt(req.params.id);
  const restaurant = mockRestaurants.find(r => r.id === id);
  
  if (!restaurant) {
    return res.status(404).json({
      success: false,
      message: 'Restaurant not found'
    });
  }
  
  // Mock reviews
  const mockReviews = [
    {
      id: 1,
      user_name: "John Doe",
      rating: 5,
      comment: "Excellent food and fast delivery!",
      date: "2025-10-20T10:30:00Z"
    },
    {
      id: 2,
      user_name: "Jane Smith",
      rating: 4,
      comment: "Good food, reasonable prices.",
      date: "2025-10-19T15:45:00Z"
    }
  ];
  
  res.json({
    success: true,
    message: 'Reviews retrieved successfully',
    data: mockReviews
  });
});

// Auth endpoints (mock)
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  // Mock authentication
  if (email === 'test@example.com' && password === 'password') {
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: 1,
          email: 'test@example.com',
          name: 'Test User'
        },
        token: 'mock-jwt-token-12345'
      }
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid credentials'
    });
  }
});

app.post('/api/v1/auth/register', (req, res) => {
  const { email, password, name } = req.body;
  
  res.json({
    success: true,
    message: 'Registration successful',
    data: {
      user: {
        id: 2,
        email,
        name
      },
      token: 'mock-jwt-token-67890'
    }
  });
});

// Orders endpoints (mock)
app.get('/api/v1/orders', (req, res) => {
  res.json({
    success: true,
    message: 'Orders retrieved successfully',
    data: []
  });
});

app.post('/api/v1/orders', (req, res) => {
  res.json({
    success: true,
    message: 'Order created successfully',
    data: {
      id: 1,
      order_number: 'ORD-001',
      status: 'pending',
      total: 25.99
    }
  });
});

// Users endpoints (mock)
app.get('/api/v1/users/profile', (req, res) => {
  res.json({
    success: true,
    message: 'Profile retrieved successfully',
    data: {
      id: 1,
      email: 'test@example.com',
      name: 'Test User',
      phone: '+1-555-0123'
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: err.message
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    path: req.originalUrl
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Mock API Server running on port ${PORT}`);
  console.log(`📱 Environment: development`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
  console.log(`📚 API Base: http://localhost:${PORT}/api/v1`);
  console.log(`❤️  Health Check: http://localhost:${PORT}/health`);
  console.log('\n📋 Available endpoints:');
  console.log('  GET  /health');
  console.log('  GET  /api/v1/health');
  console.log('  GET  /api/v1/restaurants');
  console.log('  GET  /api/v1/restaurants/categories');
  console.log('  GET  /api/v1/restaurants/:id');
  console.log('  GET  /api/v1/restaurants/search');
  console.log('  GET  /api/v1/restaurants/featured');
  console.log('  GET  /api/v1/restaurants/nearby');
  console.log('  GET  /api/v1/restaurants/:id/menu');
  console.log('  GET  /api/v1/restaurants/:id/reviews');
  console.log('  POST /api/v1/auth/login');
  console.log('  POST /api/v1/auth/register');
  console.log('  GET  /api/v1/orders');
  console.log('  POST /api/v1/orders');
  console.log('  GET  /api/v1/users/profile');
});

module.exports = app;










