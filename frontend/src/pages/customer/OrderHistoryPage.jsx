import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Star, Eye } from 'lucide-react';
import { getOrders } from '../../services/firestoreService';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDateTime } from '../../utils/format';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';

const PAST_STATUSES = ['Completed', 'Cancelled', 'Rejected'];

export default function OrderHistoryPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user?.id) return;
      try {
        const all = await getOrders({ userId: user.id });
        if (!active) return;
        setOrders(all.filter((o) => PAST_STATUSES.includes(o.status)));
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#064B7A]">Order History</h1>
          <p className="mt-1 text-sm text-slate-600">
            Completed, cancelled, and past mineral water orders.
          </p>
        </div>
        <Link to="/orders" className="btn-outline">
          View Active Orders
        </Link>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading order history..." />
      ) : orders.length === 0 ? (
        <div className="card mt-8 p-12 text-center">
          <History className="mx-auto h-12 w-12 text-[#0875B9]/40" />
          <h2 className="mt-3 text-lg font-bold text-slate-800">No past orders yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Your completed orders will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-extrabold text-[#064B7A]">{order.order_number}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDateTime(order.created_at)} •{' '}
                    <span className="capitalize">{order.fulfillment_type}</span>
                  </p>
                </div>
                <p className="text-lg font-extrabold text-slate-900">
                  {formatCurrency(order.total_amount)}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="text-sm text-slate-600">
                  {(order.items || []).map((it) => (
                    <span key={it.id} className="mr-4 inline-block">
                      <strong>{it.quantity}x</strong> {it.product_name}
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Link
                    to={`/track/${order.order_number}`}
                    className="btn-outline !px-3.5 !py-2 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Details
                  </Link>
                  {order.status === 'Completed' && !order.has_feedback && (
                    <Link to="/feedback" className="btn-primary !px-3.5 !py-2 text-xs">
                      <Star className="h-3.5 w-3.5" />
                      Rate Order
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
