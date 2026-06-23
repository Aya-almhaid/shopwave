import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';
import { useCart } from '../CartContext';

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [added, setAdded] = useState(false);
  const { addToCart } = useCart();

  useEffect(() => {
    api.get(`/products/${id}`).then(({ data }) => setProduct(data));
  }, [id]);

  if (!product) return <div className="page-section">Loading...</div>;

  const handleAdd = () => {
    addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="page-section product-detail">
      <span className="category-tag">{product.category}</span>
      <h1>{product.name}</h1>
      <p className="description">{product.description}</p>
      <p className="stock-note">{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</p>
      <div className="enroll-box">
        <span className="price">${product.price.toFixed(2)}</span>
        <button onClick={handleAdd} disabled={product.stock === 0}>
          {added ? 'Added to Cart!' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}
