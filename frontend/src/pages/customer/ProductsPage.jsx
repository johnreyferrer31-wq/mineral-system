import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingCart, Droplets } from 'lucide-react';
import { getProducts, seedInitialDataIfEmpty } from '../../services/firestoreService';
import { isFirebaseConfigured } from '../../config/firebase';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/format';
import WaterIllustration from '../../components/WaterIllustration';
import LoadingSpinner from '../../components/LoadingSpinner';

const CATEGORIES = ['All', 'Refill', 'New Container', 'Bottled Water', 'Accessories'];

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addedId, setAddedId] = useState(null);
  const { addToCart } = useCart();

  useEffect(() => {
    let active = true;
    async function fetchProducts() {
      if (!isFirebaseConfigured) {
        if (active) setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        await seedInitialDataIfEmpty();
        const list = await getProducts({ category, search });
        if (active) setProducts(list);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProducts();
    return () => {
      active = false;
    };
  }, [category, search]);

  const handleAdd = (product) => {
    addToCart(product, 1);
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-[#064B7A]">Mineral Water Catalog</h1>
          <p className="mt-1 text-sm text-slate-600">
            Select your water refills, new containers, or bottled water cases.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search water products..."
            className="input-field pl-10"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="mt-6 flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
              category === cat
                ? 'bg-[#0875B9] text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-[#EAF6FF] hover:text-[#064B7A]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading catalog..." />
      ) : products.length === 0 ? (
        <div className="card mt-8 p-12 text-center">
          <Droplets className="mx-auto h-12 w-12 text-[#0875B9]/40" />
          <h3 className="mt-3 text-lg font-bold text-slate-800">No products found</h3>
          <p className="mt-1 text-sm text-slate-500">
            Try switching categories or clearing your search filter.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const outOfStock = Number(product.stock_quantity) <= 0;
            return (
              <div key={product.id} className="card flex flex-col justify-between p-6 transition-shadow hover:shadow-md">
                <div>
                  <Link to={`/products/${product.id}`} className="block rounded-2xl bg-[#F5F9FC] p-5">
                    <WaterIllustration type={product.image_url} className="mx-auto h-36 w-36" />
                  </Link>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="rounded-full bg-[#EAF6FF] px-3 py-0.5 text-xs font-semibold text-[#0875B9]">
                      {product.category}
                    </span>
                    <span className="text-xs font-medium text-slate-500">{product.volume_label}</span>
                  </div>
                  <Link to={`/products/${product.id}`}>
                    <h2 className="mt-2.5 text-lg font-bold text-slate-900 hover:text-[#0875B9]">
                      {product.name}
                    </h2>
                  </Link>
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{product.description}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-xl font-extrabold text-[#064B7A]">
                      {formatCurrency(product.price)}
                    </p>
                    <p className={`text-xs font-medium ${outOfStock ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {outOfStock ? 'Out of stock' : `${product.stock_quantity} in stock`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link to={`/products/${product.id}`} className="btn-outline !px-3 !py-2 text-xs">
                      Details
                    </Link>
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => handleAdd(product)}
                      className="btn-primary !px-4 !py-2 text-xs"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      {addedId === product.id ? 'Added!' : 'Add'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
