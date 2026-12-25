import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Eye, XCircle, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  getOrders,
  cancelCustomerOrder,
  confirmOrderReceived,
  reportOrderConcern,
} from '../../services/firestoreService';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDateTime } from '../../utils/format';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import ConfirmModal from '../../components/ConfirmModal';
import OrderConcernModal from '../../components/OrderConcernModal';

const ACTIVE_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Ready for Pickup',
];

export default function MyOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [receiveTarget, setReceiveTarget] = useState(null);
  const [confirmingReceive, setConfirmingReceive] = useState(false);
  const [concernTarget, setConcernTarget] = useState(null);
  const [submittingConcern, setSubmittingConcern] = useState(false);

  const loadOrders = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const all = await getOrders({ userId: user.id });
      setOrders(all.filter((o) => ACTIVE_STATUSES.includes(o.status)));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [user?.id]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await cancelCustomerOrder(cancelTarget.id, user.id);
      setCancelTarget(null);
      await loadOrders();
    } catch (err) {
      setError(err.message);
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const handleConfirmReceive = async () => {
    if (!receiveTarget) return;
    setConfirmingReceive(true);
    setError('');
    setSuccess('');
    try {
      await confirmOrderReceived(receiveTarget.id, user.id);
      setSuccess(`Order ${receiveTarget.order_number} marked as received. Thank you!`);
      setReceiveTarget(null);
      await loadOrders();
    } catch (err) {
      setError(err.message);
      setReceiveTarget(null);
    } finally {
      setConfirmingReceive(false);
    }
  };

  const handleSubmitConcern = async (concernMessage) => {
    if (!concernTarget) return;
    setSubmittingConcern(true);
    setError('');
    setSuccess('');
    try {
      await reportOrderConcern(concernTarget.id, user.id, concernMessage);
      setSuccess(`Your concern for order ${concernTarget.order_number} has been sent to the owner.`);
      setConcernTarget(null);
      await loadOrders();
    } catch (err) {
      setError(err.message);
      setConcernTarget(null);
    } finally {
      setSubmittingConcern(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#064B7A]">My Active Orders</h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor your ongoing water refills, deliveries, and pickups.
          </p>
        </div>
        <Link to="/order-history" className="btn-outline">
          View Order History
        </Link>
      </div>

      {success && (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          {success}
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading your active orders..." />
      ) : orders.length === 0 ? (
        <div className="card mt-8 p-12 text-center">
          <ClipboardList className="mx-auto h-12 w-12 text-[#0875B9]/40" />
          <h2 className="mt-3 text-lg font-bold text-slate-800">No active orders</h2>
          <p className="mt-1 text-sm text-slate-500">
            Ready for fresh mineral water? Place a new order in seconds.
          </p>
          <Link to="/products" className="btn-primary mt-5">
            Order Water Now
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="card p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-base font-extrabold text-[#064B7A]">
                      {order.order_number}
                    </span>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Placed on {formatDateTime(order.created_at)} •{' '}
                    <span className="capitalize font-medium text-slate-700">
                      {order.fulfillment_type}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-extrabold text-slate-900">
                    {formatCurrency(order.total_amount)}
                  </p>
                  <p className="text-xs text-slate-500">Cash Payment</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="text-sm text-slate-600">
                  {(order.items || []).map((it) => (
                    <span key={it.id} className="mr-4 inline-block">
                      <strong>{it.quantity}x</strong> {it.product_name}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/track/${order.order_number}`}
                    className="btn-secondary !px-3.5 !py-2 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Track Progress
                  </Link>
                  {(order.status === 'Delivered' || order.status === 'Ready for Pickup') &&
                    !order.received_confirmed && (
                      <>
                        <button
                          type="button"
                          onClick={() => setReceiveTarget(order)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirm Order Received
                        </button>
                        <button
                          type="button"
                          onClick={() => setConcernTarget(order)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100"
                        >
                          <AlertCircle className="h-3.5 w-3.5" />
                          Not Received / Contact Owner
                        </button>
                      </>
                    )}
                  {order.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(order)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
              {order.has_concern && (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
                  <strong>Concern ({order.concern_status || 'Open'}):</strong> {order.concern_message}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={!!cancelTarget}
        title="Cancel Order"
        message={`Are you sure you want to cancel order ${cancelTarget?.order_number}?`}
        confirmLabel="Yes, Cancel Order"
        variant="danger"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />

      <ConfirmModal
        open={!!receiveTarget}
        title="Confirm Order Received"
        message={`Have you received order ${receiveTarget?.order_number}? This will notify the admin and mark your order as Completed.`}
        confirmLabel="Yes, Order Received"
        loading={confirmingReceive}
        onConfirm={handleConfirmReceive}
        onCancel={() => setReceiveTarget(null)}
      />

      <OrderConcernModal
        open={!!concernTarget}
        order={concernTarget}
        loading={submittingConcern}
        onSubmit={handleSubmitConcern}
        onClose={() => setConcernTarget(null)}
      />
    </div>
  );
}
