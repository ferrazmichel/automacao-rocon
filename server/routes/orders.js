const express = require('express');
const router = express.Router();
const { db } = require('../database');

// GET all orders (admin) with filters
router.get('/', (req, res) => {
  const { status, date } = req.query;
  let query = 'SELECT * FROM orders';
  const conditions = [];
  const params = [];

  if (status && status !== 'all') {
    conditions.push('status = ?');
    params.push(status);
  }
  if (date) {
    conditions.push('DATE(created_at) = ?');
    params.push(date);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  query += ' ORDER BY created_at DESC';

  const orders = db.prepare(query).all(...params);
  res.json(orders);
});

// GET single order with items
router.get('/:id', (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(req.params.id);
  res.json({ ...order, items });
});

// GET order by phone (for customer tracking)
router.get('/track/:phone', (req, res) => {
  const phone = req.params.phone.replace(/\D/g, '');
  const orders = db.prepare(`
    SELECT * FROM orders
    WHERE REPLACE(REPLACE(REPLACE(REPLACE(customer_phone, '(', ''), ')', ''), '-', ''), ' ', '') LIKE ?
    AND status NOT IN ('delivered', 'cancelled')
    ORDER BY created_at DESC
  `).all(`%${phone}%`);

  for (const order of orders) {
    order.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  }
  res.json(orders);
});

// POST create order
router.post('/', (req, res) => {
  const {
    customer_name, customer_phone, customer_address,
    customer_complement, customer_reference,
    items, payment_method, change_for, notes, delivery_fee
  } = req.body;

  if (!customer_name || !customer_phone || !customer_address || !items?.length || !payment_method) {
    return res.status(400).json({ error: 'Dados incompletos. Preencha todos os campos obrigatórios.' });
  }

  let subtotal = 0;
  for (const item of items) {
    let itemTotal = item.unit_price * item.quantity;
    if (item.toppings) {
      const toppingsList = JSON.parse(item.toppings);
      for (const t of toppingsList) {
        itemTotal += t.price * item.quantity;
      }
    }
    subtotal += itemTotal;
  }

  const fee = delivery_fee || 0;
  const total = subtotal + fee;

  const result = db.prepare(`
    INSERT INTO orders (customer_name, customer_phone, customer_address,
      customer_complement, customer_reference, subtotal, delivery_fee,
      total, payment_method, change_for, notes, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(
    customer_name, customer_phone, customer_address,
    customer_complement || '', customer_reference || '',
    subtotal, fee, total, payment_method, change_for || null, notes || ''
  );

  const orderId = result.lastInsertRowid;
  const insertItem = db.prepare(
    'INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, toppings, notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  for (const item of items) {
    insertItem.run(orderId, item.product_id, item.product_name, item.quantity, item.unit_price, item.toppings || null, item.notes || '');
  }

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  order.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
  res.status(201).json(order);
});

// PUT update order status
router.put('/:id/status', (req, res) => {
  const { status } = req.body;
  const validStatuses = ['pending', 'confirmed', 'preparing', 'delivering', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Status inválido' });
  }

  db.prepare('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(status, req.params.id);

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });
  res.json(order);
});

// GET order stats (admin dashboard)
router.get('/stats/today', (req, res) => {
  const today = new Date().toISOString().split('T')[0];

  const todayOrders = db.prepare(
    "SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as revenue FROM orders WHERE DATE(created_at) = ?"
  ).get(today);

  const pending = db.prepare(
    "SELECT COUNT(*) as count FROM orders WHERE status = 'pending'"
  ).get();

  const preparing = db.prepare(
    "SELECT COUNT(*) as count FROM orders WHERE status IN ('confirmed', 'preparing')"
  ).get();

  const delivering = db.prepare(
    "SELECT COUNT(*) as count FROM orders WHERE status = 'delivering'"
  ).get();

  res.json({
    today_orders: todayOrders.count,
    today_revenue: todayOrders.revenue,
    pending: pending.count,
    preparing: preparing.count,
    delivering: delivering.count
  });
});

module.exports = router;
