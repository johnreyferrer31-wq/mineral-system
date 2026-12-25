import React, { useEffect, useState } from 'react';
import { X, Phone, AlertCircle, Send } from 'lucide-react';
import { getStationSettings } from '../services/firestoreService';

export default function OrderConcernModal({
  open,
  order,
  loading = false,
  onSubmit,
  onClose,
}) {
  const [message, setMessage] = useState('');
  const [stationPhone, setStationPhone] = useState('');
  const [stationName, setStationName] = useState('AquaPure Owner');

  useEffect(() => {
    if (!open) return;
    setMessage('');
    let active = true;
    getStationSettings()
      .then((s) => {
        if (!active) return;
        setStationPhone(s.station_phone || '');
        setStationName(s.station_name || 'AquaPure Owner');
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open]);

  if (!open || !order) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    onSubmit(message.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Contact Owner / Report Concern</h3>
              <p className="text-xs text-slate-500">Order {order.order_number}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {stationPhone && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-[#0875B9]/20 bg-[#EAF6FF] p-3.5 text-sm">
            <div>
              <p className="text-xs font-semibold text-[#064B7A]">Call {stationName}</p>
              <p className="font-bold text-[#0875B9]">{stationPhone}</p>
            </div>
            <a
              href={`tel:${stationPhone}`}
              className="btn-primary !px-3.5 !py-2 text-xs"
            >
              <Phone className="h-3.5 w-3.5" />
              Call
            </a>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Send a concern to the owner *
            </label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g., Order was marked Delivered, but I have not received it yet..."
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} disabled={loading} className="btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={loading || !message.trim()} className="btn-primary">
              <Send className="h-4 w-4" />
              {loading ? 'Sending...' : 'Send Concern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
