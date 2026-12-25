import React, { useEffect, useState } from 'react';
import { Search, CheckCircle2, AlertCircle } from 'lucide-react';
import { getOrders, updateOrderStatus, resolveOrderConcern } from '../../services/firestoreService';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDateTime } from '../../utils/format';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import ConfirmModal from '../../components/ConfirmModal';

const ORDER_STATUSES = [
  'All',
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Ready for Pickup',
  'Completed',
  'Cancelled',
  'Rejected',
];

const NEXT_STATUS_OPTIONS = ORDER_STATUSES.filter((s) => s !== 'All');

export default function ManageOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [fulfillmentFilter, setFulfillmentFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [pendingUpdate, setPendingUpdate] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await getOrders({
        status: statusFilter,
        fulfillmentType: fulfillmentFilter,
        search,
      });
      setOrders(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter, fulfillmentFilter, search]);

  const handleConfirmUpdate = async () => {
    if (!pendingUpdate) return;
    setUpdating(true);
    setError('');
    setToast('');
    try {
      const updated = await updateOrderStatus(
        pendingUpdate.order.id,
        pendingUpdate.newStatus,
        remarks.trim(),
        user?.id
      );
      const smsInfo = updated?.sms_notification
        ? ` (SMS: ${updated.sms_notification.status})`
        : '';
      setToast(`Order ${pendingUpdate.order.order_number} updated to ${pendingUpdate.newStatus}${smsInfo}.`);
      setPendingUpdate(null);
      setRemarks('');
      await loadOrders();
    } catch (err) {
      setError(err.message);
      setPendingUpdate(null);
    } finally {
      setUpdating(false);
    }
  };

  const handleResolveConcern = async (order) => {
    setError('');
    setToast('');
    try {
      await resolveOrderConcern(order.id, user?.id);
      setToast(`Concern for order ${order.order_number} marked as Resolved.`);
      await loadOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#064B7A]">Manage Orders</h1>
        <p className="text-sm text-slate-500">
          Confirm, prepare, dispatch deliveries, or mark pickup orders ready.
        </p>
      </div>

      {/* Filters */}
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, phone..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-auto"
        >
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>
        <select
          value={fulfillmentFilter}
          onChange={(e) => setFulfillmentFilter(e.target.value)}
          className="input-field w-auto"
        >
          <option value="All">All Types</option>
          <option value="delivery">Delivery</option>
          <option value="pickup">Store Pickup</option>
        </select>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading orders..." />
      ) : orders.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          No orders match the selected filters.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-base font-extrabold text-[#064B7A]">
                      {order.order_number}
                    </span>
                    <StatusBadge status={order.status} />
                    {order.received_confirmed && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Customer Confirmed Receipt
                      </span>
                    )}
                    {order.has_concern && order.concern_status !== 'Resolved' && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Concern Reported
                      </span>
                    )}
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                      {order.fulfillment_type}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {order.contact_name} ({order.contact_phone}) • {formatDateTime(order.created_at)}
                  </p>
                  {order.delivery_address && (
                    <p className="mt-1 text-xs text-slate-600">
                      <strong>Address:</strong> {order.delivery_address}
                    </p>
                  )}
                  {order.notes && (
                    <p className="mt-1 text-xs italic text-slate-500">Note: {order.notes}</p>
                  )}
                  {order.received_confirmed && order.received_at && (
                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      Customer confirmed received on {formatDateTime(order.received_at)}
                    </p>
                  )}
                  {order.has_concern && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      <span>
                        <strong>Customer Concern ({order.concern_status || 'Open'}):</strong>{' '}
                        {order.concern_message}
                      </span>
                      {order.concern_status !== 'Resolved' && (
                        <button
                          type="button"
                          onClick={() => handleResolveConcern(order)}
                          className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <p className="text-lg font-extrabold text-[#064B7A]">
                    {formatCurrency(order.total_amount)}
                  </p>
                  {order.promo_code && (
                    <p className="text-[11px] font-semibold text-emerald-600">
                      Promo: {order.promo_code} (-{formatCurrency(order.discount_amount)})
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-slate-700">
                  {(order.items || []).map((it) => (
                    <span key={it.id} className="mr-3 inline-block rounded-lg bg-[#F5F9FC] px-2.5 py-1">
                      <strong>{it.quantity}x</strong> {it.product_name}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-500">Update Status:</label>
                  <select
                    value={order.status}
                    onChange={(e) => {
                      if (e.target.value !== order.status) {
                        setPendingUpdate({ order, newStatus: e.target.value });
                      }
                    }}
                    className="input-field w-auto !py-1.5 text-xs font-semibold"
                  >
                    {NEXT_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={!!pendingUpdate}
        title="Confirm Order Status Update"
        message={`Change order ${pendingUpdate?.order?.order_number} from "${pendingUpdate?.order?.status}" to "${pendingUpdate?.newStatus}"? Inventory and SMS notifications will be triggered automatically where applicable.`}
        confirmLabel={`Set to ${pendingUpdate?.newStatus}`}
        loading={updating}
        onConfirm={handleConfirmUpdate}
        onCancel={() => setPendingUpdate(null)}
      />
    </div>
  );
}
