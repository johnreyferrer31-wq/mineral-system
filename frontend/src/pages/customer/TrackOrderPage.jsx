import React, { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import { Search, CheckCircle2, Truck, Store, Clock } from 'lucide-react';
import { trackOrderByNumber } from '../../services/firestoreService';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDateTime } from '../../utils/format';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';

const DELIVERY_STEPS = ['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Completed'];
const PICKUP_STEPS = ['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Completed'];

export default function TrackOrderPage() {
  const { orderNumber: paramOrder } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [query, setQuery] = useState(paramOrder || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(!!paramOrder);
  const [error, setError] = useState('');

  const fetchOrder = async (num) => {
    if (!num) return;
    setLoading(true);
    setError('');
    try {
      const data = await trackOrderByNumber(num, { userId: user?.id, isAdmin });
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramOrder) {
      setQuery(paramOrder);
      fetchOrder(paramOrder);
    }
  }, [paramOrder, user?.id, isAdmin]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/track/${query.trim().toUpperCase()}`);
  };

  const steps = order?.fulfillment_type === 'pickup' ? PICKUP_STEPS : DELIVERY_STEPS;
  const activeIndex = order ? steps.indexOf(order.status) : -1;
  const isTerminalNegative = order && (order.status === 'Cancelled' || order.status === 'Rejected');

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-[#064B7A]">Track Your Order</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your AquaPure order number (e.g., AQP-20261215-003) to view live progress.
        </p>

        <form onSubmit={handleSearch} className="mx-auto mt-6 flex max-w-md gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="AQP-YYYYMMDD-..."
              className="input-field pl-10 uppercase"
            />
          </div>
          <button type="submit" className="btn-primary">
            Track
          </button>
        </form>
      </div>

      {location.state?.justPlaced && order && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>
            Order <strong>{order.order_number}</strong> placed successfully! We will notify you via
            SMS as your order progresses.
          </span>
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Fetching order status..." />
      ) : (
        order && (
          <div className="mt-8 space-y-6">
            {/* Progress Card */}
            <div className="card p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Order Number
                  </p>
                  <h2 className="text-xl font-extrabold text-[#064B7A]">{order.order_number}</h2>
                </div>
                <StatusBadge status={order.status} />
              </div>

              {isTerminalNegative ? (
                <div className="mt-6 rounded-xl bg-rose-50 p-4 text-sm font-medium text-rose-700">
                  This order was <strong>{order.status}</strong>.
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-5">
                  {steps.map((step, idx) => {
                    const completed = activeIndex >= idx;
                    return (
                      <div key={step} className="flex flex-col items-center text-center">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-xs font-bold transition-all ${
                            completed
                              ? 'border-[#0875B9] bg-[#0875B9] text-white'
                              : 'border-slate-200 bg-white text-slate-400'
                          }`}
                        >
                          {completed ? <CheckCircle2 className="h-5 w-5" /> : idx + 1}
                        </div>
                        <p
                          className={`mt-2 text-xs font-semibold ${
                            completed ? 'text-[#064B7A]' : 'text-slate-400'
                          }`}
                        >
                          {step}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-8 grid gap-4 rounded-2xl bg-[#F5F9FC] p-4 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  {order.fulfillment_type === 'delivery' ? (
                    <Truck className="mt-0.5 h-4 w-4 text-[#0875B9]" />
                  ) : (
                    <Store className="mt-0.5 h-4 w-4 text-[#0875B9]" />
                  )}
                  <div>
                    <p className="font-bold text-slate-800 capitalize">
                      {order.fulfillment_type}
                    </p>
                    <p className="text-xs text-slate-600">
                      {order.fulfillment_type === 'delivery'
                        ? order.delivery_address
                        : 'AquaPure Station Counter'}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="font-bold text-slate-800">Total (Cash)</p>
                  <p className="text-base font-extrabold text-[#064B7A]">
                    {formatCurrency(order.total_amount)}
                  </p>
                </div>
              </div>
            </div>

            {/* Items & History */}
            <div className="grid gap-6 md:grid-cols-2">
              <div className="card p-6">
                <h3 className="text-base font-bold text-slate-900">Order Items</h3>
                <div className="mt-4 space-y-3">
                  {(order.items || []).map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-slate-700">
                        <strong>{item.quantity}x</strong> {item.product_name}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(item.line_total)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card p-6">
                <h3 className="text-base font-bold text-slate-900">Status Timeline</h3>
                <div className="mt-4 space-y-4">
                  {(order.status_history || []).map((h) => (
                    <div key={h.id} className="flex items-start gap-3 text-sm">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0875B9]" />
                      <div>
                        <p className="font-bold text-slate-800">{h.status}</p>
                        <p className="text-xs text-slate-600">{h.remarks}</p>
                        <p className="text-[11px] text-slate-400">{formatDateTime(h.created_at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {order.status === 'Completed' && !order.feedback && (
              <div className="flex items-center justify-between rounded-2xl bg-[#EAF6FF] p-5">
                <div>
                  <p className="font-bold text-[#064B7A]">How was your AquaPure experience?</p>
                  <p className="text-xs text-slate-600">Share a rating for this completed order.</p>
                </div>
                <Link to="/feedback" className="btn-primary !py-2 text-xs">
                  Leave Feedback
                </Link>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
