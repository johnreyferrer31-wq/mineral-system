import React, { useEffect, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, AlertTriangle } from 'lucide-react';
import { getInventoryData, adjustInventoryStock } from '../../services/firestoreService';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../utils/format';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function InventoryManagementPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [adjustForm, setAdjustForm] = useState({
    product_id: '',
    movement_type: 'stock_in',
    quantity: '10',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const { products: list, movements: movs } = await getInventoryData();
      setProducts(list);
      if (list.length > 0 && !adjustForm.product_id) {
        setAdjustForm((prev) => ({ ...prev, product_id: String(list[0].id) }));
      }
      setMovements(movs);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdjust = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await adjustInventoryStock({
        product_id: adjustForm.product_id,
        movement_type: adjustForm.movement_type,
        quantity: Number(adjustForm.quantity),
        reason: adjustForm.reason.trim(),
        actorId: user?.id,
      });
      setAdjustForm((prev) => ({ ...prev, quantity: '10', reason: '' }));
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading inventory..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#064B7A]">Inventory Management</h1>
        <p className="text-sm text-slate-500">
          Monitor stock quantities, low-stock alerts, and record stock-in / stock-out movements.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Adjust Stock Form */}
        <div className="card h-fit p-6">
          <h2 className="text-base font-bold text-slate-900">Record Stock Movement</h2>
          <form onSubmit={handleAdjust} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Product</label>
              <select
                value={adjustForm.product_id}
                onChange={(e) => setAdjustForm({ ...adjustForm, product_id: e.target.value })}
                className="input-field"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stock: {p.stock_quantity})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Movement Type</label>
              <select
                value={adjustForm.movement_type}
                onChange={(e) => setAdjustForm({ ...adjustForm, movement_type: e.target.value })}
                className="input-field"
              >
                <option value="stock_in">Stock In (+)</option>
                <option value="stock_out">Stock Out (-)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Quantity</label>
              <input
                type="number"
                min="1"
                required
                value={adjustForm.quantity}
                onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Reason</label>
              <input
                type="text"
                value={adjustForm.reason}
                onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                placeholder="e.g. Daily tank refill, damaged container"
                className="input-field"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Updating...' : 'Apply Stock Update'}
            </button>
          </form>
        </div>

        {/* Current Stock Table */}
        <div className="card overflow-hidden lg:col-span-2">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">Current Stock Levels</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Current Stock</th>
                  <th className="px-5 py-3">Threshold</th>
                  <th className="px-5 py-3">Health</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => {
                  const low = Number(p.is_low_stock) === 1;
                  return (
                    <tr key={p.id}>
                      <td className="px-5 py-3 font-semibold text-slate-800">{p.name}</td>
                      <td className="px-5 py-3 font-extrabold text-[#064B7A]">{p.stock_quantity}</td>
                      <td className="px-5 py-3 text-slate-500">{p.low_stock_threshold}</td>
                      <td className="px-5 py-3">
                        {low ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Low Stock
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            Healthy
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Movement History */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Inventory Movement History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Change</th>
                <th className="px-5 py-3">Stock (Prev → New)</th>
                <th className="px-5 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.map((m) => {
                const isPos = Number(m.quantity_change) > 0;
                return (
                  <tr key={m.id}>
                    <td className="px-5 py-3 text-xs text-slate-500">{formatDateTime(m.created_at)}</td>
                    <td className="px-5 py-3 font-medium text-slate-800">{m.product_name}</td>
                    <td className="px-5 py-3 text-xs capitalize text-slate-600">
                      {m.movement_type.replace('_', ' ')}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          isPos ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {isPos ? (
                          <ArrowUpCircle className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDownCircle className="h-3.5 w-3.5" />
                        )}
                        {isPos ? `+${m.quantity_change}` : m.quantity_change}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {m.previous_stock} → <strong>{m.new_stock}</strong>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">{m.reason}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
