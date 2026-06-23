import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from './db.js';
import { requireAuth, requireRole } from './auth.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

function signToken(user) {
  return jwt.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// --- Auth ---
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'All fields are required' });

  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const { lastInsertRowid } = db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(name, email, passwordHash, 'customer');

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(lastInsertRowid);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

// --- Products (public read) ---
app.get('/api/products', (req, res) => {
  const { category } = req.query;
  let products = db.prepare('SELECT * FROM products ORDER BY category, name').all();
  if (category) products = products.filter((p) => p.category === category);
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json(product);
});

// --- Products (admin write) ---
app.post('/api/admin/products', requireAuth, requireRole('admin'), (req, res) => {
  const { name, description, price, category, stock } = req.body;
  if (!name || !category || price == null) {
    return res.status(400).json({ message: 'name, category, and price are required' });
  }

  const { lastInsertRowid } = db
    .prepare('INSERT INTO products (name, description, price, category, stock) VALUES (?, ?, ?, ?, ?)')
    .run(name, description || '', price, category, stock || 0);

  res.status(201).json(db.prepare('SELECT * FROM products WHERE id = ?').get(lastInsertRowid));
});

app.patch('/api/admin/products/:id', requireAuth, requireRole('admin'), (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ message: 'Product not found' });

  const { name, description, price, category, stock } = req.body;
  db.prepare('UPDATE products SET name = ?, description = ?, price = ?, category = ?, stock = ? WHERE id = ?').run(
    name ?? existing.name,
    description ?? existing.description,
    price ?? existing.price,
    category ?? existing.category,
    stock ?? existing.stock,
    req.params.id
  );

  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id));
});

app.delete('/api/admin/products/:id', requireAuth, requireRole('admin'), (req, res) => {
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ message: 'Product not found' });
  res.status(204).end();
});

// --- Orders (customer) ---
app.post('/api/orders', requireAuth, requireRole('customer'), (req, res) => {
  const { items, shipping_address } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'At least one item is required' });
  }

  const lineItems = items.map(({ product_id, quantity }) => {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id);
    if (!product) throw new Error(`Product ${product_id} not found`);
    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    if (product.stock < qty) throw new Error(`Not enough stock for ${product.name}`);
    return { product, quantity: qty };
  });

  const total = lineItems.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);

  const { lastInsertRowid: orderId } = db
    .prepare('INSERT INTO orders (customer_id, total, shipping_address) VALUES (?, ?, ?)')
    .run(req.userId, total, shipping_address || '');

  const insertOrderItem = db.prepare(
    'INSERT INTO order_items (order_id, product_id, name, price, quantity) VALUES (?, ?, ?, ?, ?)'
  );
  const decrementStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
  for (const { product, quantity } of lineItems) {
    insertOrderItem.run(orderId, product.id, product.name, product.price, quantity);
    decrementStock.run(quantity, product.id);
  }

  res.status(201).json(db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId));
});

app.get('/api/orders/me', requireAuth, requireRole('customer'), (req, res) => {
  const orders = db.prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC').all(req.userId);
  const withItems = orders.map((order) => ({
    ...order,
    items: db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id),
  }));
  res.json(withItems);
});

// --- Orders (admin) ---
app.get('/api/admin/orders', requireAuth, requireRole('admin'), (req, res) => {
  const orders = db
    .prepare(
      `SELECT orders.*, users.name as customer_name, users.email as customer_email
       FROM orders JOIN users ON orders.customer_id = users.id
       ORDER BY orders.created_at DESC`
    )
    .all();
  const withItems = orders.map((order) => ({
    ...order,
    items: db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id),
  }));
  res.json(withItems);
});

app.patch('/api/admin/orders/:id/status', requireAuth, requireRole('admin'), (req, res) => {
  const { status } = req.body;
  if (!['pending', 'processing', 'shipped', 'delivered', 'cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const result = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  if (result.changes === 0) return res.status(404).json({ message: 'Order not found' });
  res.json(db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id));
});

app.use((err, req, res, next) => {
  res.status(400).json({ message: err.message || 'Something went wrong' });
});

const PORT = process.env.PORT || 5007;
app.listen(PORT, () => console.log(`ShopWave server running on port ${PORT}`));
