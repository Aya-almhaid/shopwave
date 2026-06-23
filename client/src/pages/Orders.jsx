import { useEffect, useState } from 'react';
import api from '../api';

const STATUS_LABELS = {
  pending: 'Pending',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export default function Orders() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    api.get('/orders/me').then(({ data }) => setOrders(data));
  }, []);

  return (
    <div className="page-section">
      <h1>My Orders</h1>
      {orders.length === 0 && <p>You haven't placed any orders yet.</p>}
      <div className="orders-list">
        {orders.map((order) => (
          <div className="order-card" key={order.id}>
            <div className="order-card-head">
              <strong>Order #{order.id}</strong>
              <span className={`status-pill status-${order.status}`}>{STATUS_LABELS[order.status]}</span>
            </div>
            <p className="shipping-line">Shipping to: {order.shipping_address}</p>
            <ul>
              {order.items.map((item) => (
                <li key={item.id}>
                  {item.quantity} × {item.name} — ${(item.price * item.quantity).toFixed(2)}
                </li>
              ))}
            </ul>
            <div className="order-card-footer">
              <span>{order.created_at?.slice(0, 16)}</span>
              <strong>${order.total.toFixed(2)}</strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
