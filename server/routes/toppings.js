const express = require('express');
const router = express.Router();
const { db } = require('../database');

// GET all active toppings
router.get('/', (req, res) => {
  const toppings = db.prepare('SELECT * FROM toppings WHERE active = 1 ORDER BY name').all();
  res.json(toppings);
});

// GET all toppings (admin)
router.get('/admin', (req, res) => {
  const toppings = db.prepare('SELECT * FROM toppings ORDER BY name').all();
  res.json(toppings);
});

// POST create topping
router.post('/', (req, res) => {
  const { name, price } = req.body;
  if (!name || price == null) return res.status(400).json({ error: 'Nome e preço são obrigatórios' });

  const result = db.prepare('INSERT INTO toppings (name, price) VALUES (?, ?)').run(name, price);
  const topping = db.prepare('SELECT * FROM toppings WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(topping);
});

// PUT update topping
router.put('/:id', (req, res) => {
  const topping = db.prepare('SELECT * FROM toppings WHERE id = ?').get(req.params.id);
  if (!topping) return res.status(404).json({ error: 'Complemento não encontrado' });

  const { name, price, active } = req.body;
  db.prepare('UPDATE toppings SET name = ?, price = ?, active = ? WHERE id = ?').run(
    name ?? topping.name,
    price ?? topping.price,
    active ?? topping.active,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM toppings WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// DELETE topping
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM toppings WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
