import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';

export const db = new Database(process.env.DB_PATH || 'shopwave.db');

const PRODUCTS = [
  { name: 'Wireless Headphones', description: 'Over-ear, active noise cancelling, 30-hour battery life', price: 89.99, category: 'Electronics', stock: 25 },
  { name: 'Smart Watch', description: 'Fitness tracking, heart rate monitor, 7-day battery', price: 129.99, category: 'Electronics', stock: 18 },
  { name: 'Portable Speaker', description: 'Waterproof, 12-hour playtime, deep bass', price: 49.99, category: 'Electronics', stock: 40 },
  { name: 'Classic Cotton T-Shirt', description: '100% organic cotton, available in multiple colors', price: 19.99, category: 'Clothing', stock: 60 },
  { name: 'Denim Jacket', description: 'Vintage wash, relaxed fit', price: 64.99, category: 'Clothing', stock: 22 },
  { name: 'Running Shoes', description: 'Lightweight mesh upper, cushioned sole', price: 74.99, category: 'Clothing', stock: 30 },
  { name: 'Ceramic Coffee Mug Set', description: 'Set of 4, dishwasher and microwave safe', price: 24.99, category: 'Home', stock: 35 },
  { name: 'Scented Soy Candle', description: 'Hand-poured, 40-hour burn time, lavender vanilla', price: 16.99, category: 'Home', stock: 50 },
  { name: 'Throw Blanket', description: 'Soft fleece, 50x60 inches', price: 29.99, category: 'Home', stock: 28 },
  { name: 'Yoga Mat', description: 'Non-slip, 6mm thick, includes carry strap', price: 34.99, category: 'Fitness', stock: 45 },
  { name: 'Adjustable Dumbbell Set', description: '5-25 lbs per dumbbell, space-saving design', price: 149.99, category: 'Fitness', stock: 12 },
];

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price REAL NOT NULL,
    category TEXT NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL REFERENCES users(id),
    status TEXT NOT NULL DEFAULT 'pending',
    total REAL NOT NULL DEFAULT 0,
    shipping_address TEXT NOT NULL DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id),
    product_id INTEGER NOT NULL REFERENCES products(id),
    name TEXT NOT NULL,
    price REAL NOT NULL,
    quantity INTEGER NOT NULL
  );
`);

const findUserByEmail = db.prepare('SELECT id FROM users WHERE email = ?');
if (!findUserByEmail.get('admin@shopwave.com')) {
  db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
    'Admin',
    'admin@shopwave.com',
    bcrypt.hashSync('admin123', 10),
    'admin'
  );
  console.log('Seeded admin account.');
}

const productCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
if (productCount === 0) {
  const insert = db.prepare('INSERT INTO products (name, description, price, category, stock) VALUES (?, ?, ?, ?, ?)');
  for (const p of PRODUCTS) {
    insert.run(p.name, p.description, p.price, p.category, p.stock);
  }
  console.log(`Seeded ${PRODUCTS.length} products.`);
}
