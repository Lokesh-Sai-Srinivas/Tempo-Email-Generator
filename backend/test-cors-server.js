const express = require('express');
const cors = require('cors');

const app = express();
const port = 5001; // Using a different port to avoid conflicts

// Enable CORS for all routes
app.use(cors({
  origin: ['http://localhost:3003', 'http://127.0.0.1:3003', 'http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Test route
app.get('/api/test', (req, res) => {
  res.json({ message: 'CORS test successful!', timestamp: new Date().toISOString() });
});

// Start the server
app.listen(port, '0.0.0.0', () => {
  console.log(`Test CORS server running on http://localhost:${port}`);
  console.log('Test endpoint: http://localhost:5001/api/test');
});
