const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Use RAILWAY_VOLUME_MOUNT_PATH if available, otherwise local 'data' folder
const dataDir = process.env.RAILWAY_VOLUME_MOUNT_PATH
  || path.join(__dirname, '..', 'data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'rocon.db'));

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      icon TEXT,
      active INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      image_url TEXT,
      active INTEGER DEFAULT 1,
      featured INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS toppings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_address TEXT NOT NULL,
      customer_complement TEXT,
      customer_reference TEXT,
      subtotal REAL NOT NULL,
      delivery_fee REAL DEFAULT 0,
      total REAL NOT NULL,
      payment_method TEXT NOT NULL,
      change_for REAL,
      status TEXT DEFAULT 'pending',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      toppings TEXT,
      notes TEXT,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Insert default settings if not exist
  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
  );
  insertSetting.run('store_name', 'Sorveteria Rocon');
  insertSetting.run('store_phone', '(00) 00000-0000');
  insertSetting.run('store_address', 'Rua Exemplo, 123 - Centro');
  insertSetting.run('delivery_fee', '5.00');
  insertSetting.run('min_order', '15.00');
  insertSetting.run('store_open', '1');
  insertSetting.run('opening_hours', '10:00 - 22:00');
  insertSetting.run('whatsapp_number', '5500000000000');
  insertSetting.run('site_url', 'http://localhost:3000');
}

function seedData() {
  const categoryCount = db.prepare('SELECT COUNT(*) as count FROM categories').get();
  if (categoryCount.count > 0) return;

  console.log('🍦 Inserindo dados iniciais...');

  // Categories
  const insertCategory = db.prepare(
    'INSERT INTO categories (name, description, icon, sort_order) VALUES (?, ?, ?, ?)'
  );
  insertCategory.run('Sorvetes', 'Sorvetes artesanais em diversos sabores', '🍦', 1);
  insertCategory.run('Açaí', 'Açaí na tigela e no copo com complementos', '🫐', 2);
  insertCategory.run('Picolés', 'Picolés de frutas e cremosos', '🧊', 3);
  insertCategory.run('Milkshakes', 'Milkshakes cremosos', '🥤', 4);
  insertCategory.run('Sobremesas', 'Sobremesas especiais', '🍨', 5);

  // Products - Sorvetes (category 1)
  const insertProduct = db.prepare(
    'INSERT INTO products (category_id, name, description, price, image_url, featured, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  // Sorvetes
  insertProduct.run(1, 'Sorvete 1 Bola', 'Escolha seu sabor favorito - 1 bola no copinho ou casquinha', 8.00, '', 0, 1);
  insertProduct.run(1, 'Sorvete 2 Bolas', 'Combine 2 sabores no copinho ou casquinha', 12.00, '', 1, 2);
  insertProduct.run(1, 'Sorvete 3 Bolas', 'Combine 3 sabores no copinho ou casquinha', 16.00, '', 0, 3);
  insertProduct.run(1, 'Sundae Especial', 'Sorvete com calda quente de chocolate, chantilly e granulado', 18.00, '', 1, 4);
  insertProduct.run(1, 'Banana Split', '3 bolas de sorvete com banana, caldas, chantilly e cereja', 22.00, '', 0, 5);
  insertProduct.run(1, 'Taça Rocon', 'Taça especial com 4 bolas, frutas, caldas e coberturas', 28.00, '', 1, 6);

  // Açaí (category 2)
  insertProduct.run(2, 'Açaí 300ml', 'Açaí puro batido na tigela ou copo', 14.00, '', 0, 1);
  insertProduct.run(2, 'Açaí 500ml', 'Açaí puro batido na tigela ou copo', 18.00, '', 1, 2);
  insertProduct.run(2, 'Açaí 700ml', 'Açaí puro batido na tigela ou copo', 24.00, '', 0, 3);
  insertProduct.run(2, 'Açaí 1 Litro', 'Açaí puro batido - ideal para compartilhar', 30.00, '', 1, 4);
  insertProduct.run(2, 'Açaí Premium 500ml', 'Açaí com banana, morango, leite condensado e granola', 24.00, '', 1, 5);
  insertProduct.run(2, 'Açaí Premium 700ml', 'Açaí com banana, morango, leite condensado e granola', 30.00, '', 0, 6);

  // Picolés (category 3)
  insertProduct.run(3, 'Picolé de Frutas', 'Sabores: morango, manga, maracujá, limão, uva', 5.00, '', 0, 1);
  insertProduct.run(3, 'Picolé Cremoso', 'Sabores: chocolate, coco, flocos, napolitano', 6.00, '', 0, 2);
  insertProduct.run(3, 'Picolé Premium', 'Sabores: pistache, cookies, doce de leite, brigadeiro', 8.00, '', 1, 3);
  insertProduct.run(3, 'Picolé de Açaí', 'Picolé cremoso de açaí com cobertura de chocolate', 7.00, '', 0, 4);

  // Milkshakes (category 4)
  insertProduct.run(4, 'Milkshake 400ml', 'Milkshake cremoso no sabor de sua escolha', 16.00, '', 0, 1);
  insertProduct.run(4, 'Milkshake 600ml', 'Milkshake cremoso no sabor de sua escolha', 22.00, '', 1, 2);
  insertProduct.run(4, 'Milkshake Especial', 'Milkshake com cobertura, chantilly e toppings', 26.00, '', 0, 3);

  // Sobremesas (category 5)
  insertProduct.run(5, 'Petit Gateau', 'Bolinho quente de chocolate com sorvete de creme', 20.00, '', 1, 1);
  insertProduct.run(5, 'Brownie com Sorvete', 'Brownie de chocolate com 1 bola de sorvete e calda', 18.00, '', 0, 2);
  insertProduct.run(5, 'Crepe de Sorvete', 'Crepe doce recheado com sorvete e coberturas', 22.00, '', 0, 3);
  insertProduct.run(5, 'Fondue de Chocolate', 'Fondue de chocolate com frutas e sorvete para 2 pessoas', 45.00, '', 1, 4);

  // Toppings
  const insertTopping = db.prepare(
    'INSERT INTO toppings (name, price) VALUES (?, ?)'
  );
  insertTopping.run('Granola', 2.00);
  insertTopping.run('Leite condensado', 2.00);
  insertTopping.run('Leite em pó', 2.00);
  insertTopping.run('Granulado', 2.00);
  insertTopping.run('Paçoca', 2.00);
  insertTopping.run('Amendoim', 2.00);
  insertTopping.run('Banana', 3.00);
  insertTopping.run('Morango', 3.00);
  insertTopping.run('Kiwi', 3.00);
  insertTopping.run('Calda de chocolate', 2.00);
  insertTopping.run('Calda de morango', 2.00);
  insertTopping.run('Calda de caramelo', 2.00);
  insertTopping.run('Chantilly', 3.00);
  insertTopping.run('Confete', 2.00);
  insertTopping.run('Biscoito Oreo', 3.00);
  insertTopping.run('Nutella', 5.00);

  console.log('✅ Dados iniciais inseridos com sucesso!');
}

module.exports = { db, initDatabase, seedData };
