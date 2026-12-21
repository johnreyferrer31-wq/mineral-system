import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingCart, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { getProductById } from '../../services/firestoreService';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/format';
import WaterIllustration from '../../components/WaterIllustration';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      setLoading(true);
      try {
        const data = await getProductById(id);
        if (active) setProduct(data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProduct();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading product details..." />;

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-rose-600">{error || 'Product not found.'}</p>
        <Link to="/products" className="btn-primary mt-4">
          Back to Products
        </Link>
      </div>
    );
  }

  const maxStock = Number(product.stock_quantity || 0);
  const outOfStock = maxStock <= 0 || !Number(product.is_available);

  const handleAddToCart = () => {
    addToCart(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const handleBuyNow = () => {
    addToCart(product, quantity);
    navigate('/cart');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/products"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#0875B9] hover:text-[#064B7A]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>

      <div className="card mt-6 grid gap-8 p-6 sm:p-10 md:grid-cols-2">
        <div className="flex items-center justify-center rounded-2xl bg-[#F5F9FC] p-8">
          <WaterIllustration type={product.image_url} className="h-56 w-56" />
        </div>

        <div className="flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#EAF6FF] px-3 py-1 text-xs font-semibold text-[#0875B9]">
                {product.category}
              </span>
              <span className="text-xs font-medium text-slate-500">{product.volume_label}</span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {product.name}
            </h1>

            <p className="mt-4 text-3xl font-extrabold text-[#064B7A]">
              {formatCurrency(product.price)}
            </p>

            <p className="mt-4 text-sm leading-relaxed text-slate-600">{product.description}</p>

            <div className="mt-5 flex items-center gap-2 text-sm font-medium">
              <ShieldCheck className="h-4 w-4 text-[#0875B9]" />
              <span className={outOfStock ? 'text-rose-600' : 'text-emerald-600'}>
                {outOfStock ? 'Currently Out of Stock' : `${maxStock} units available in station`}
              </span>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold text-slate-700">Quantity:</span>
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white">
                <button
                  type="button"
                  disabled={quantity <= 1 || outOfStock}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-12 text-center text-sm font-bold text-slate-900">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={quantity >= maxStock || outOfStock}
                  onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                  className="p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAddToCart}
                className="btn-primary flex-1"
              >
                {added ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Added to Cart!
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4" />
                    Add to Cart
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleBuyNow}
                className="btn-secondary flex-1"
              >
                Buy Now
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
