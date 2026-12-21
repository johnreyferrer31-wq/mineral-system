import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  getStationSettings,
  updateStationSettings,
  seedInitialDataIfEmpty,
} from '../../services/firestoreService';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState({
    station_name: '',
    station_phone: '',
    station_address: '',
    operating_hours: '',
    delivery_fee: '20.00',
    free_delivery_threshold: '300.00',
    sms_enabled: '1',
    sms_gateway_configured: false,
    sms_provider: 'generic',
    sms_sender_id: 'AquaPure',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await getStationSettings();
        setSettings((prev) => ({ ...prev, ...data }));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await updateStationSettings(settings);
      setSavedMsg('Station settings saved to Firestore successfully.');
    } finally {
      setSaving(false);
    }
  };

  const handleReseed = async () => {
    await seedInitialDataIfEmpty();
    setSavedMsg('Sample products, promotions, and settings verified in Firestore.');
  };

  if (loading) return <LoadingSpinner label="Loading settings..." />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#064B7A]">Admin Settings</h1>
        <p className="text-sm text-slate-500">Configure AquaPure station details, delivery fees, and SMS preferences.</p>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="card space-y-4 p-6">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Station Name</label>
          <input
            type="text"
            value={settings.station_name}
            onChange={(e) => setSettings({ ...settings, station_name: e.target.value })}
            className="input-field"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Station Phone</label>
            <input
              type="text"
              value={settings.station_phone}
              onChange={(e) => setSettings({ ...settings, station_phone: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Operating Hours</label>
            <input
              type="text"
              value={settings.operating_hours}
              onChange={(e) => setSettings({ ...settings, operating_hours: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Station Address</label>
          <input
            type="text"
            value={settings.station_address}
            onChange={(e) => setSettings({ ...settings, station_address: e.target.value })}
            className="input-field"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Delivery Fee (₱)</label>
            <input
              type="number"
              step="0.01"
              value={settings.delivery_fee}
              onChange={(e) => setSettings({ ...settings, delivery_fee: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Free Delivery Threshold (₱)</label>
            <input
              type="number"
              step="0.01"
              value={settings.free_delivery_threshold}
              onChange={(e) => setSettings({ ...settings, free_delivery_threshold: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={settings.sms_enabled === '1'}
              onChange={(e) => setSettings({ ...settings, sms_enabled: e.target.checked ? '1' : '0' })}
            />
            Enable Automatic SMS Notifications on Order Updates
          </label>

          <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-[#EAF6FF] p-3.5 text-xs text-[#064B7A]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#0875B9]" />
            <div>
              <p className="font-bold">
                SMS Gateway Status:{' '}
                {settings.sms_gateway_configured ? 'Configured (Live)' : 'Simulation Mode'}
              </p>
              <p className="mt-0.5 text-slate-600">
                Provider: <strong>{settings.sms_provider}</strong> • Sender ID:{' '}
                <strong>{settings.sms_sender_id}</strong>. API credentials are stored securely in{' '}
                <code>backend/.env</code> and never exposed to React.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
          <button type="button" onClick={handleReseed} className="btn-secondary">
            Verify / Seed Sample Data
          </button>
        </div>
      </form>
    </div>
  );
}
