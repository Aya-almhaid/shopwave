import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="hero">
      <h1>Everything You Need, Delivered</h1>
      <p>Electronics, apparel, home goods, and fitness gear — quality products at honest prices.</p>
      <Link to="/products" className="btn-primary">
        Shop Now
      </Link>
    </div>
  );
}
