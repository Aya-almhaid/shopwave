import { useEffect, useState } from 'react';
import api from '../api';

const CATEGORIES = ['Electronics', 'Clothing', 'Home', 'Fitness'];
const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const EMPTY_FORM = { name: '', description: '', price: '', category: CATEGORIES[0], stock: '' };

export default function AdminDashboard() {
  const [tab, setTab] = useState('orders');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);

  const loadProducts = () => api.get('/products').then(({ data }) => setProducts(data));
  const loadOrders = () => api.get('/admin/orders').then(({ data }) => setOrders(data));

  useEffect(() => {
    loadProducts();
    loadOrders();
  }, []);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...form, price: parseFloat(form.price) || 0, stock: parseInt(form.stock, 10) || 0 };
    if (editingId) {
      await api.patch(`/admin/products/${editingId}`, payload);
    } else {
      await api.post('/admin/products', payload);
    }
    resetForm();
    loadProducts();
  };

  const handleEdit = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      stock: product.stock,
    });
  };

  const handleDelete = async (id) => {
    await api.delete(`/admin/products/${id}`);
    loadProducts();
  };

  const handleStatusChange = async (id, status) => {
    await api.patch(`/admin/orders/${id}/status`, { status });
    loadOrders();
  };

  return (
    <div className="page-section">
      <h1>Admin Dashboard</h1>
      <div className="admin-tabs">
        <button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>
          Orders
        </button>
        <button className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>
          Products
        </button>
      </div>

      {tab === 'orders' && (
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>#{order.id}</td>
                <td>
                  {order.customer_name}
                  <br />
                  <small>{order.customer_email}</small>
                </td>
                <td>{order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}</td>
                <td>${order.total.toFixed(2)}</td>
                <td>
                  <select value={order.status} onChange={(e) => handleStatusChange(order.id, e.target.value)}>
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === 'products' && (
        <div className="admin-products">
          <form className="product-form" onSubmit={handleSubmit}>
            <input
              placeholder="Product name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <input
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <input
              type="number"
              step="0.01"
              placeholder="Price"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
            <input
              type="number"
              placeholder="Stock"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
            />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button type="submit">{editingId ? 'Update Product' : 'Add Product'}</button>
            {editingId && (
              <button type="button" onClick={resetForm}>
                Cancel
              </button>
            )}
          </form>

          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.category}</td>
                  <td>${p.price.toFixed(2)}</td>
                  <td>{p.stock}</td>
                  <td>
                    <button onClick={() => handleEdit(p)}>Edit</button>
                    <button onClick={() => handleDelete(p.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
