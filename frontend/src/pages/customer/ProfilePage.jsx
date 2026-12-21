import React, { useEffect, useState } from 'react';
import { User, MapPin, Plus, Trash2, Lock } from 'lucide-react';
import { getUserAddresses, addUserAddress, deleteUserAddress } from '../../services/firestoreService';
import { useAuth } from '../../context/AuthContext';

export default function ProfilePage() {
  const { user, updateProfile, changePassword } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [passwords, setPasswords] = useState({ current_password: '', new_password: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  const [addresses, setAddresses] = useState([]);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    street_address: '',
    barangay: '',
    city: '',
    landmark: '',
    is_default: true,
  });

  const loadAddresses = async () => {
    if (!user?.id) return;
    try {
      const list = await getUserAddresses(user.id);
      setAddresses(list);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAddresses();
  }, [user?.id]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    try {
      await updateProfile({ full_name: fullName, phone });
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileErr(err.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    try {
      await changePassword(passwords.current_password, passwords.new_password);
      setPwMsg('Password changed successfully.');
      setPasswords({ current_password: '', new_password: '' });
    } catch (err) {
      setPwErr(err.message);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      await addUserAddress(user.id, newAddr);
      setNewAddr({
        label: 'Home',
        street_address: '',
        barangay: '',
        city: '',
        landmark: '',
        is_default: false,
      });
      loadAddresses();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteAddress = async (id) => {
    await deleteUserAddress(id);
    loadAddresses();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-[#064B7A]">My Profile</h1>
      <p className="mt-1 text-sm text-slate-600">Manage your account info, password, and delivery addresses.</p>

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        {/* Profile Info */}
        <div className="card p-6">
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <User className="h-5 w-5 text-[#0875B9]" />
            Account Information
          </div>
          {profileMsg && <p className="mt-3 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-700">{profileMsg}</p>}
          {profileErr && <p className="mt-3 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{profileErr}</p>}

          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
              <input type="email" disabled value={user?.email || ''} className="input-field bg-slate-50 text-slate-500" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Mobile Number</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-field"
              />
            </div>
            <button type="submit" className="btn-primary">
              Save Changes
            </button>
          </form>
        </div>

        {/* Password */}
        <div className="card p-6">
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Lock className="h-5 w-5 text-[#0875B9]" />
            Change Password
          </div>
          {pwMsg && <p className="mt-3 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-700">{pwMsg}</p>}
          {pwErr && <p className="mt-3 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{pwErr}</p>}

          <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Current Password</label>
              <input
                type="password"
                required
                value={passwords.current_password}
                onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={passwords.new_password}
                onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
                className="input-field"
              />
            </div>
            <button type="submit" className="btn-secondary">
              Update Password
            </button>
          </form>
        </div>
      </div>

      {/* Saved Addresses */}
      <div className="card mt-8 p-6">
        <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <MapPin className="h-5 w-5 text-[#0875B9]" />
          Saved Delivery Addresses
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div key={addr.id} className="flex items-start justify-between rounded-xl border border-slate-200 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-800">{addr.label}</span>
                  {Number(addr.is_default) === 1 && (
                    <span className="rounded-full bg-[#EAF6FF] px-2 py-0.5 text-[10px] font-bold text-[#0875B9]">
                      Default
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {addr.street_address}, {addr.barangay}, {addr.city}
                </p>
                {addr.landmark && <p className="text-[11px] text-slate-400">Landmark: {addr.landmark}</p>}
              </div>
              <button
                type="button"
                onClick={() => handleDeleteAddress(addr.id)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddAddress} className="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <input
            type="text"
            placeholder="Label (e.g. Home, Office)"
            value={newAddr.label}
            onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="Street / House No."
            value={newAddr.street_address}
            onChange={(e) => setNewAddr({ ...newAddr, street_address: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="Barangay"
            value={newAddr.barangay}
            onChange={(e) => setNewAddr({ ...newAddr, barangay: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="City"
            value={newAddr.city}
            onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
            className="input-field"
          />
          <input
            type="text"
            placeholder="Landmark (Optional)"
            value={newAddr.landmark}
            onChange={(e) => setNewAddr({ ...newAddr, landmark: e.target.value })}
            className="input-field sm:col-span-2"
          />
          <div className="sm:col-span-2">
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Delivery Address
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
