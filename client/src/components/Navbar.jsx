import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useCart } from '../CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        Shop<span>Wave</span>
      </Link>
      <div className="nav-links">
        <Link to="/products">Shop</Link>
        <Link to="/cart">Cart ({itemCount})</Link>
        {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
        {user?.role === 'customer' && <Link to="/orders">My Orders</Link>}
        {user ? (
          <button onClick={handleLogout}>Log Out</button>
        ) : (
          <>
            <Link to="/login">Log In</Link>
            <Link to="/register" className="cta">
              Sign Up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
