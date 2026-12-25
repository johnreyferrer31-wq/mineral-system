import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DollarSign,
  ClipboardList,
  Users,
  Boxes,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { getDashboardReport } from '../../services/firestoreService';
import { formatCurrency, formatDateTime } from '../../utils/format';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const report = await getDashboardReport();
        if (active) setData(report);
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
  }, []);

  if (loading) return <LoadingSpinner label="Loading station dashboard..." />;
  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const trend = (data?.revenue_trend || []).map((d) => ({
    ...d,
    revenue: Number(d.revenue),
    orders: Number(d.orders),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#064B7A]">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">Overview of AquaPure sales, orders, and inventory.</p>
        </div>
        <Link to="/admin/orders" className="btn-primary text-xs">
          Manage Orders ({kpis.pending_orders || 0} Pending)
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Sales (Completed)
            </span>
            <div className="rounded-xl bg-[#EAF6FF] p-2 text-[#0875B9]">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-[#064B7A]">
            {formatCurrency(kpis.total_sales)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{kpis.completed_orders} completed orders</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Orders
            </span>
            <div className="rounded-xl bg-[#EAF6FF] p-2 text-[#0875B9]">
              <ClipboardList className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-[#064B7A]">{kpis.total_orders}</p>
          <p className="mt-1 text-xs text-amber-600 font-semibold">
            {kpis.pending_orders} awaiting confirmation
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Customers
            </span>
            <div className="rounded-xl bg-[#EAF6FF] p-2 text-[#0875B9]">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-[#064B7A]">{kpis.total_customers}</p>
          <p className="mt-1 text-xs text-slate-500">Registered customer accounts</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Available Inventory
            </span>
            <div className="rounded-xl bg-[#EAF6FF] p-2 text-[#0875B9]">
              <Boxes className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-[#064B7A]">{kpis.available_inventory}</p>
          <p className={`mt-1 text-xs font-semibold ${kpis.low_stock_count > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {kpis.low_stock_count > 0
              ? `${kpis.low_stock_count} low-stock alert(s)`
              : 'All stock levels healthy'}
          </p>
        </div>
      </div>

      {/* Chart + Low Stock */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">7-Day Order Revenue Trend</h2>
          <div className="mt-4 h-72 w-full">
            {trend.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No order data in the last 7 days.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend}>
                  <defs>
                    <linearGradient id="aquaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0875B9" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0875B9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date_label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#0875B9"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#aquaGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Low-Stock Alerts</h2>
            <Link to="/admin/inventory" className="text-xs font-semibold text-[#0875B9] hover:underline">
              Restock →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {(data?.low_stock_products || []).length === 0 ? (
              <p className="rounded-xl bg-emerald-50 p-4 text-xs font-medium text-emerald-700">
                No products are currently below their low-stock threshold.
              </p>
            ) : (
              data.low_stock_products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                    <span className="text-xs font-bold text-slate-800">{p.name}</span>
                  </div>
                  <span className="text-xs font-extrabold text-rose-600">
                    {p.stock_quantity} left
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
          <Link to="/admin/orders" className="text-xs font-semibold text-[#0875B9] hover:underline">
            View All Orders →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Order #</th>
                <th className="px-6 py-3">Customer</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Total</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.recent_orders || []).map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3.5 font-bold text-[#064B7A]">{o.order_number}</td>
                  <td className="px-6 py-3.5">{o.contact_name}</td>
                  <td className="px-6 py-3.5 capitalize">{o.fulfillment_type}</td>
                  <td className="px-6 py-3.5 font-semibold">{formatCurrency(o.total_amount)}</td>
                  <td className="px-6 py-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={o.status} />
                      {o.received_confirmed && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Customer Confirmed Receipt
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-500">{formatDateTime(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
