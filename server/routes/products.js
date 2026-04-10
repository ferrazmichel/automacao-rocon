const express = require('express');
const router = express.Router();
const { db } = require('../database');

// GET all active products (grouped by category)
router.get('/', (req, res) => {
  const products = db.prepare(`
    SELECT p.*, c.name as category_name, c.icon as category_icon
    FROM products p
    JOIN categories c ON p.category_id = c.id
    WHERE p.active = 1 AND c.active = 1
    ORDER BY c.sort_order, p.sort_order
  `).all();
  res.json(products);
});

// GET featured products
router.get('/featured', (req, res) => {
  const products = db.prepare(`
    SELECT p.*, c.name as category_name, c.icon as category_icon
    FROM products p
    JOIN categories c ON p.category_id = c.id
    WHERE p.active = 1 AND p.featured = 1 AND c.active = 1
    ORDER BY c.sort_order, p.sort_order
  `).all();
  res.json(products);
});

// GET all products (admin - include inactive)
router.get('/admin', (req, res) => {
  const products = db.prepare(`
    SELECT p.*, c.name as category_name
    FROM products p
    JOIN categories c ON p.category_id = c.id
    ORDER BY c.sort_order, p.sort_order
  `).all();
  res.json(products);
});

// GET single product
router.get('/:id', (req, res) => {
  const product = db.prepare(`
    SELECT p.*, c.name as category_name
    FROM products p
    JOIN categories c ON p.category_id = c.id
    WHERE p.id = ?
  `).get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Produto não encontrado' });
  res.json(product);
});

// POST create product
router.post('/', (req, res) => {
  const { category_id, name, description, price, image_url, featured } = req.body;
  if (!name || !price || !category_id) {
    return res.status(400).json({ error: 'Nome, preço e categoria são obrigatórios' });
  }

  const maxOrder = db.prepare(
    'SELECT MAX(sort_order) as max FROM products WHERE category_id = ?'
  ).get(category_id);

  const result = db.prepare(
    'INSERT INTO products (category_id, name, description, price, image_url, featured, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(category_id, name, description || '', price, image_url || '', featured ? 1 : 0, (maxOrder.max || 0) + 1);

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(product);
});

// PUT update product
router.put('/:id', (req, res) => {
  const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!prod) return res.status(404).json({ error: 'Produto não encontrado' });

  const { category_id, name, description, price, image_url, active, featured, sort_order } = req.body;

  db.prepare(`
    UPDATE products SET
      category_id = ?, name = ?, description = ?, price = ?,
      image_url = ?, active = ?, featured = ?, sort_order = ?
    WHERE id = ?
  `).run(
    category_id ?? prod.category_id,
    name ?? prod.name,
    description ?? prod.description,
    price ?? prod.price,
    image_url ?? prod.image_url,
    active ?? prod.active,
    featured ?? prod.featured,
    sort_order ?? prod.sort_order,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// DELETE product
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
