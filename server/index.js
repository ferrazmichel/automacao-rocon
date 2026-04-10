const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase, seedData } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

// Trust proxy (Railway runs behind a reverse proxy)
app.set('trust proxy', 1);

// Middleware
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

// Initialize database
initDatabase();
seedData();

// API Routes
app.use('/api/categories', require('./routes/categories'));
app.use('/api/products', require('./routes/products'));
app.use('/api/toppings', require('./routes/toppings'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/settings', require('./routes/settings'));

// Serve admin panel
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'admin', 'index.html'));
});
app.get('/admin/*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'admin', 'index.html'));
});

// Serve client storefront
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`\n🍦 Sorveteria Rocon - Sistema Online`);
  console.log(`   Servidor rodando em http://${HOST}:${PORT}`);
  console.log(`   📱 Loja: http://localhost:${PORT}`);
  console.log(`   📋 Admin: http://localhost:${PORT}/admin\n`);
});
