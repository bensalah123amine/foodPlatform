const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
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
  }
];

const mockCategories = [
  { id: 1, name: "Italian", icon: "🍝" },
  { id: 2, name: "American", icon: "🍔" },
  { id: 3, name: "Japanese", icon: "🍣" },
  { id: 4, name: "Chinese", icon: "🥢" }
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
  
  res.json({
    success: true,
    message: 'Restaurants retrieved successfully',
    data: mockRestaurants,
    meta: {
      page: 1,
      limit: 10,
      total: mockRestaurants.length,
      totalPages: 1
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
});

module.exports = app;










