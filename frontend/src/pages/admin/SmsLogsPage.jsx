import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { getNotificationLogs, sendTestSms } from '../../services/firestoreService';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../utils/format';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function SmsLogsPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [testPhone, setTestPhone] = useState('');
  const [testMsg, setTestMsg] = useState('AquaPure Test SMS: System notification check.');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    try {
      const list = await getNotificationLogs(statusFilter);
      setLogs(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [statusFilter]);

  const handleSendTest = async (e) => {
    e.preventDefault();
    setSending(true);
    setFeedback('');
    try {
      const res = await sendTestSms({
        phone: testPhone.trim(),
        message: testMsg.trim(),
        adminId: user?.id,
      });
      setFeedback(`Test SMS status: ${res.status}`);
      await loadLogs();
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#064B7A]">SMS Notification Logs</h1>
          <p className="text-sm text-slate-500">
            Audit order SMS alerts and test your backend SMS gateway configuration.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-auto"
        >
          <option value="All">All Statuses</option>
          <option value="sent">Sent</option>
          <option value="simulated">Simulated</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {/* Test SMS */}
      <form onSubmit={handleSendTest} className="card flex flex-wrap items-end gap-3 p-5">
        <div className="min-w-[180px] flex-1">
          <label className="mb-1 block text-xs font-semibold text-slate-700">Test Recipient Phone</label>
          <input
            type="text"
            required
            value={testPhone}
            onChange={(e) => setTestPhone(e.target.value)}
            placeholder="+639171234567"
            className="input-field"
          />
        </div>
        <div className="min-w-[260px] flex-[2]">
          <label className="mb-1 block text-xs font-semibold text-slate-700">Message</label>
          <input
            type="text"
            required
            value={testMsg}
            onChange={(e) => setTestMsg(e.target.value)}
            className="input-field"
          />
        </div>
        <button type="submit" disabled={sending} className="btn-primary">
          <Send className="h-4 w-4" />
          {sending ? 'Sending...' : 'Send Test SMS'}
        </button>
        {feedback && <p className="w-full text-xs font-semibold text-[#0875B9]">{feedback}</p>}
      </form>

      {loading ? (
        <LoadingSpinner label="Loading SMS logs..." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Recipient</th>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-5 py-3">Message</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-5 py-3 text-xs text-slate-500">{formatDateTime(log.created_at)}</td>
                    <td className="px-5 py-3 font-medium">{log.recipient_phone}</td>
                    <td className="px-5 py-3 text-xs font-semibold text-[#064B7A]">
                      {log.event_type}
                      {log.order_number ? ` (${log.order_number})` : ''}
                    </td>
                    <td className="max-w-md px-5 py-3 text-xs text-slate-600">{log.message}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          log.status === 'sent'
                            ? 'bg-emerald-50 text-emerald-700'
                            : log.status === 'failed'
                            ? 'bg-rose-50 text-rose-600'
                            : 'bg-sky-50 text-[#0875B9]'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
