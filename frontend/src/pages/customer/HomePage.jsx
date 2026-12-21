import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Droplets,
  Truck,
  Store,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Star,
  ShoppingCart,
  Tag,
} from 'lucide-react';
import {
  seedInitialDataIfEmpty,
  getProducts,
  getPromotions,
  getFeedbackList,
} from '../../services/firestoreService';
import { isFirebaseConfigured } from '../../config/firebase';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/format';
import WaterIllustration from '../../components/WaterIllustration';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [promos, setPromos] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addedId, setAddedId] = useState(null);
  const { addToCart } = useCart();

  useEffect(() => {
    let active = true;
    async function load() {
      if (!isFirebaseConfigured) {
        if (active) setLoading(false);
        return;
      }
      try {
        await seedInitialDataIfEmpty();
        const [prodList, promoList, fbData] = await Promise.all([
          getProducts(),
          getPromotions(true),
          getFeedbackList(),
        ]);
        if (!active) return;
        setProducts(prodList.slice(0, 4));
        setPromos(promoList);
        setReviews((fbData.items || []).slice(0, 3));
      } catch {
        // Handled gracefully
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleQuickAdd = (product) => {
    addToCart(product, 1);
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#064B7A] via-[#0875B9] to-[#1391DC] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#EAF6FF] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              21-Stage Purified &amp; Alkaline Mineral Water
            </div>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Clean Water, Delivered to Your Door!
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-sky-100 sm:text-lg">
              Order fresh, laboratory-tested mineral water refills and sanitized 5-gallon
              containers online. Choose fast doorstep delivery or convenient store pickup with
              cash payment.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#064B7A] shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-[#EAF6FF]"
              >
                Order Water Now
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                Track Your Order
              </Link>
            </div>
          </div>

          <div className="flex justify-center">
            <div className="relative rounded-3xl border border-white/20 bg-white/10 p-8 backdrop-blur-md">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white p-4 text-center text-slate-800 shadow-md">
                  <WaterIllustration type="gallon-round" className="mx-auto h-24 w-24" />
                  <p className="mt-2 text-xs font-bold text-[#064B7A]">Purified 5-Gal</p>
                  <p className="text-xs font-semibold text-[#0875B9]">₱35.00</p>
                </div>
                <div className="rounded-2xl bg-white p-4 text-center text-slate-800 shadow-md">
                  <WaterIllustration type="gallon-alkaline" className="mx-auto h-24 w-24" />
                  <p className="mt-2 text-xs font-bold text-[#064B7A]">Alkaline pH 8.5+</p>
                  <p className="text-xs font-semibold text-teal-600">₱50.00</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-[#064B7A]/60 px-4 py-2.5 text-xs text-sky-100">
                <span className="flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-sky-300" /> Same-Day Delivery
                </span>
                <span className="font-semibold text-white">Cash Only</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Promos Strip */}
      {promos.length > 0 && (
        <section className="border-b border-[#0875B9]/10 bg-[#EAF6FF]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#064B7A]">
              <Tag className="h-4 w-4 text-[#0875B9]" />
              Active Promos:
            </span>
            {promos.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-2 rounded-full border border-[#0875B9]/25 bg-white px-3.5 py-1 text-xs font-medium text-slate-700"
              >
                <strong className="font-bold text-[#0875B9]">{p.code}</strong>
                <span>{p.description}</span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Why Choose AquaPure */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="card p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF6FF] text-[#0875B9]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">21-Stage Filtration</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Every gallon goes through reverse osmosis, UV sterilization, and ozone sanitation
              for crisp, safe hydration.
            </p>
          </div>
          <div className="card p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF6FF] text-[#0875B9]">
              <Truck className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Fast Doorstep Delivery</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Schedule delivery straight to your home or office, with real-time status tracking
              and SMS alerts.
            </p>
          </div>
          <div className="card p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF6FF] text-[#0875B9]">
              <Store className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Quick Store Pickup</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Order ahead online and pick up your refilled gallons at the AquaPure counter with
              zero delivery fee.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-[#064B7A] sm:text-3xl">
              Popular Water Products
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Freshly refilled 5-gallon containers, alkaline water, and bottled cases.
            </p>
          </div>
          <Link to="/products" className="text-sm font-semibold text-[#0875B9] hover:text-[#064B7A]">
            View all →
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading water products..." />
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => {
              const outOfStock = Number(product.stock_quantity) <= 0;
              return (
                <div key={product.id} className="card flex flex-col justify-between p-5 transition-shadow hover:shadow-md">
                  <div>
                    <Link to={`/products/${product.id}`} className="block rounded-xl bg-[#F5F9FC] p-4">
                      <WaterIllustration type={product.image_url} className="mx-auto h-32 w-32" />
                    </Link>
                    <span className="mt-3 inline-block rounded-full bg-[#EAF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0875B9]">
                      {product.category}
                    </span>
                    <Link to={`/products/${product.id}`}>
                      <h3 className="mt-2 line-clamp-2 text-base font-bold text-slate-900 hover:text-[#0875B9]">
                        {product.name}
                      </h3>
                    </Link>
                    <p className="mt-1 text-xs text-slate-500">{product.volume_label}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <p className="text-lg font-extrabold text-[#064B7A]">
                        {formatCurrency(product.price)}
                      </p>
                      <p className={`text-[11px] font-medium ${outOfStock ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {outOfStock ? 'Out of stock' : `${product.stock_quantity} available`}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => handleQuickAdd(product)}
                      className="btn-primary !px-3.5 !py-2 text-xs"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      {addedId === product.id ? 'Added!' : 'Add'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Customer Reviews Highlight */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-extrabold text-[#064B7A]">What Our Customers Say</h2>
              <p className="mt-1 text-sm text-slate-600">Verified feedback from AquaPure households.</p>
            </div>
            <Link to="/feedback" className="text-sm font-semibold text-[#0875B9] hover:text-[#064B7A]">
              See all reviews →
            </Link>
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {reviews.map((rev) => (
              <div key={rev.id} className="card p-6">
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">“{rev.comment}”</p>
                <p className="mt-4 text-xs font-bold text-[#064B7A]">{rev.customer_name}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
