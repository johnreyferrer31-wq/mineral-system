import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { getSalesReport } from '../../services/firestoreService';
import { formatCurrency } from '../../utils/format';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function SalesReportsPage() {
  const [period, setPeriod] = useState('daily');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await getSalesReport(period);
        if (active) setReport(data);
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
  }, [period]);

  const series = (report?.series || []).map((row) => ({
    ...row,
    completed_sales: Number(row.completed_sales),
    gross_orders_value: Number(row.gross_orders_value),
    total_orders: Number(row.total_orders),
  }));

  const exportCsv = () => {
    if (!series.length) return;
    const headers = ['Period', 'Total Orders', 'Completed Orders', 'Completed Sales', 'Gross Orders Value', 'Discounts'];
    const lines = [
      headers.join(','),
      ...series.map((r) =>
        [
          r.period_label,
          r.total_orders,
          r.completed_orders,
          r.completed_sales,
          r.gross_orders_value,
          r.total_discounts,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aquapure-sales-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#064B7A]">Sales Reports</h1>
          <p className="text-sm text-slate-500">Daily, weekly, and monthly revenue and product performance.</p>
        </div>

        <div className="flex items-center gap-2">
          {['daily', 'weekly', 'monthly'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`rounded-xl px-4 py-2 text-xs font-bold capitalize transition-all ${
                period === p
                  ? 'bg-[#0875B9] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-[#EAF6FF]'
              }`}
            >
              {p}
            </button>
          ))}
          <button type="button" onClick={exportCsv} className="btn-outline !py-2 text-xs">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Generating sales report..." />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-6 lg:col-span-2">
              <h2 className="text-base font-bold text-slate-900 capitalize">{period} Sales Revenue</h2>
              <div className="mt-4 h-72 w-full">
                {series.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    No sales records for this period.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={series}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="period_label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                      <Bar dataKey="completed_sales" name="Completed Sales" fill="#0875B9" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="gross_orders_value" name="Gross Orders" fill="#7CC4F8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="card p-6">
              <h2 className="text-base font-bold text-slate-900">Top Selling Products</h2>
              <div className="mt-4 space-y-3">
                {(report?.top_products || []).map((tp, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-xl bg-[#F5F9FC] p-3">
                    <div>
                      <p className="text-xs font-bold text-slate-800">{tp.product_name}</p>
                      <p className="text-[11px] text-slate-500">{tp.units_sold} units sold</p>
                    </div>
                    <span className="text-xs font-extrabold text-[#064B7A]">
                      {formatCurrency(tp.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Period</th>
                    <th className="px-5 py-3">Orders</th>
                    <th className="px-5 py-3">Completed</th>
                    <th className="px-5 py-3">Completed Sales</th>
                    <th className="px-5 py-3">Gross Order Value</th>
                    <th className="px-5 py-3">Discounts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {series.map((r) => (
                    <tr key={r.period_label}>
                      <td className="px-5 py-3 font-bold text-[#064B7A]">{r.period_label}</td>
                      <td className="px-5 py-3">{r.total_orders}</td>
                      <td className="px-5 py-3">{r.completed_orders}</td>
                      <td className="px-5 py-3 font-bold text-emerald-700">
                        {formatCurrency(r.completed_sales)}
                      </td>
                      <td className="px-5 py-3">{formatCurrency(r.gross_orders_value)}</td>
                      <td className="px-5 py-3 text-slate-500">{formatCurrency(r.total_discounts)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
