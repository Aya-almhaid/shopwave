import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useCart } from '../CartContext';

const CATEGORIES = ['All', 'Electronics', 'Clothing', 'Home', 'Fitness'];

export default function Products() {
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState('All');
  const [added, setAdded] = useState(null);
  const { addToCart } = useCart();

  useEffect(() => {
    api.get('/products', { params: category !== 'All' ? { category } : {} }).then(({ data }) => setProducts(data));
  }, [category]);

  const handleAdd = (product) => {
    addToCart(product);
    setAdded(product.id);
    setTimeout(() => setAdded(null), 1000);
  };

  return (
    <div className="page-section">
      <h1>Shop</h1>
      <div className="category-filter">
        {CATEGORIES.map((c) => (
          <button key={c} className={category === c ? 'active' : ''} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>

      <div className="product-grid">
        {products.map((product) => (
          <div className="product-card" key={product.id}>
            <Link to={`/products/${product.id}`} className="product-card-link">
              <span className="category-tag">{product.category}</span>
              <h3>{product.name}</h3>
              <p>{product.description}</p>
            </Link>
            <div className="product-card-footer">
              <span className="price">${product.price.toFixed(2)}</span>
              <button onClick={() => handleAdd(product)} disabled={product.stock === 0}>
                {product.stock === 0 ? 'Out of Stock' : added === product.id ? 'Added!' : 'Add to Cart'}
              </button>
            </div>
          </div>
        ))}
        {products.length === 0 && <p>No products in this category.</p>}
      </div>
    </div>
  );
}
