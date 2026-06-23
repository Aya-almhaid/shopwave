import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../CartContext';
import { useAuth } from '../AuthContext';
import api from '../api';

export default function Cart() {
  const { cart, updateQuantity, removeFromCart, clearCart, total } = useCart();
  const { user } = useAuth();
  const [address, setAddress] = useState('');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const handleCheckout = async () => {
    if (!user) return navigate('/login');
    if (user.role !== 'customer') {
      setMessage('Only customer accounts can place orders.');
      return;
    }
    if (!address.trim()) {
      setMessage('Please enter a shipping address.');
      return;
    }
    try {
      await api.post('/orders', {
        items: cart.map((c) => ({ product_id: c.id, quantity: c.quantity })),
        shipping_address: address,
      });
      clearCart();
      navigate('/orders');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to place order');
    }
  };

  if (cart.length === 0) {
    return (
      <div className="page-section">
        <h1>Your Cart</h1>
        <p>
          Your cart is empty. <Link to="/products">Browse products</Link>.
        </p>
      </div>
    );
  }

  return (
    <div className="page-section">
      <h1>Your Cart</h1>
      <div className="cart-list">
        {cart.map((item) => (
          <div className="cart-row" key={item.id}>
            <div>
              <strong>{item.name}</strong>
              <span className="price">${item.price.toFixed(2)}</span>
            </div>
            <div className="qty-control">
              <button onClick={() => updateQuantity(item.id, item.quantity - 1)}>-</button>
              <span>{item.quantity}</span>
              <button onClick={() => updateQuantity(item.id, item.quantity + 1)}>+</button>
            </div>
            <span className="line-total">${(item.price * item.quantity).toFixed(2)}</span>
            <button className="remove-btn" onClick={() => removeFromCart(item.id)}>
              Remove
            </button>
          </div>
        ))}
      </div>
      <div className="cart-total">
        <span>Total</span>
        <span>${total.toFixed(2)}</span>
      </div>
      <input
        className="address-input"
        placeholder="Shipping address"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
      />
      {message && <p className="message error">{message}</p>}
      <button className="checkout-btn" onClick={handleCheckout}>
        Place Order
      </button>
    </div>
  );
}
