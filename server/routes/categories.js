const express = require('express');
const router = express.Router();
const { db } = require('../database');

// GET all categories
router.get('/', (req, res) => {
  const categories = db.prepare(
    'SELECT * FROM categories WHERE active = 1 ORDER BY sort_order'
  ).all();
  res.json(categories);
});

// GET all categories (admin - include inactive)
router.get('/admin', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order').all();
  res.json(categories);
});

// POST create category
router.post('/', (req, res) => {
  const { name, description, icon } = req.body;
  if (!name) return res.status(400).json({ error: 'Nome é obrigatório' });

  const maxOrder = db.prepare('SELECT MAX(sort_order) as max FROM categories').get();
  const result = db.prepare(
    'INSERT INTO categories (name, description, icon, sort_order) VALUES (?, ?, ?, ?)'
  ).run(name, description || '', icon || '🍦', (maxOrder.max || 0) + 1);

  const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(category);
});

// PUT update category
router.put('/:id', (req, res) => {
  const { name, description, icon, active, sort_order } = req.body;
  const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
  if (!cat) return res.status(404).json({ error: 'Categoria não encontrada' });

  db.prepare(
    'UPDATE categories SET name = ?, description = ?, icon = ?, active = ?, sort_order = ? WHERE id = ?'
  ).run(
    name ?? cat.name,
    description ?? cat.description,
    icon ?? cat.icon,
    active ?? cat.active,
    sort_order ?? cat.sort_order,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// DELETE category
router.delete('/:id', (req, res) => {
  const products = db.prepare('SELECT COUNT(*) as count FROM products WHERE category_id = ?').get(req.params.id);
  if (products.count > 0) {
    return res.status(400).json({ error: 'Categoria possui produtos. Remova os produtos primeiro.' });
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
