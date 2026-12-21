import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, ShoppingCart, ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/format';
import WaterIllustration from '../../components/WaterIllustration';

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="card p-12">
          <ShoppingCart className="mx-auto h-14 w-14 text-[#0875B9]/40" />
          <h1 className="mt-4 text-2xl font-extrabold text-[#064B7A]">Your Cart is Empty</h1>
          <p className="mt-2 text-sm text-slate-600">
            Browse our purified and alkaline mineral water products to get started.
          </p>
          <Link to="/products" className="btn-primary mt-6">
            Browse Water Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold text-[#064B7A]">Shopping Cart</h1>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-rose-600 hover:underline"
        >
          Clear Cart
        </button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {items.map((item) => (
            <div key={item.product_id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="rounded-xl bg-[#F5F9FC] p-2.5">
                  <WaterIllustration type={item.image_url} className="h-16 w-16" />
                </div>
                <div>
                  <Link
                    to={`/products/${item.product_id}`}
                    className="text-base font-bold text-slate-900 hover:text-[#0875B9]"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-slate-500">{item.volume_label}</p>
                  <p className="mt-1 text-sm font-bold text-[#0875B9]">
                    {formatCurrency(item.price)} each
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="inline-flex items-center rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                    className="p-2 text-slate-600 hover:bg-slate-50"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold">{item.quantity}</span>
                  <button
                    type="button"
                    disabled={item.quantity >= item.stock_quantity}
                    onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                    className="p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="w-24 text-right text-base font-extrabold text-slate-900">
                  {formatCurrency(item.price * item.quantity)}
                </p>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.product_id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="card h-fit p-6">
          <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>
          <div className="mt-4 space-y-2.5 border-b border-slate-100 pb-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold text-slate-900">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Payment Method</span>
              <span className="font-semibold text-emerald-700">Cash Only</span>
            </div>
            <p className="text-xs text-slate-500">
              Delivery fee and promotional discounts are calculated at checkout.
            </p>
          </div>
          <div className="mt-4 flex justify-between text-base font-extrabold text-[#064B7A]">
            <span>Estimated Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="btn-primary mt-6 w-full"
          >
            Proceed to Checkout
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
