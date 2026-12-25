import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Droplets, LogIn, ShieldCheck, User, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage({ defaultRole = 'customer' }) {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [loginTab, setLoginTab] = useState(defaultRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      if (loginTab === 'admin') {
        if (user.role !== 'admin') {
          await logout();
          setError(
            'This account does not have Administrator privileges. Add your UID to the Firestore "admins" collection or use Customer Login.'
          );
          setLoading(false);
          return;
        }
        navigate('/admin', { replace: true });
      } else {
        if (user.role === 'admin' && from === '/') {
          navigate('/admin', { replace: true });
        } else {
          navigate(from, { replace: true });
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isAdminTab = loginTab === 'admin';

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="card w-full p-8">
        {/* Role Switcher */}
        <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl bg-[#F5F9FC] p-1.5">
          <button
            type="button"
            onClick={() => {
              setLoginTab('customer');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
              !isAdminTab
                ? 'bg-[#0875B9] text-white shadow-sm'
                : 'text-slate-600 hover:text-[#064B7A]'
            }`}
          >
            <User className="h-4 w-4" />
            Customer Login
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginTab('admin');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
              isAdminTab
                ? 'bg-[#064B7A] text-white shadow-sm'
                : 'text-slate-600 hover:text-[#064B7A]'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            Admin Login
          </button>
        </div>

        <div className="text-center">
          <div
            className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-white ${
              isAdminTab ? 'bg-[#064B7A]' : 'bg-[#0875B9]'
            }`}
          >
            {isAdminTab ? <ShieldCheck className="h-7 w-7" /> : <Droplets className="h-7 w-7" />}
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#064B7A]">
            {isAdminTab ? 'Admin Portal Sign In' : 'Customer Sign In'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdminTab
              ? 'Access the AquaPure station management dashboard'
              : 'Sign in to order mineral water and track deliveries'}
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isAdminTab ? 'admin@aquapure.local' : 'you@example.com'}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-[#0875B9]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`btn-primary w-full ${isAdminTab ? '!bg-[#064B7A] hover:!bg-[#043659]' : ''}`}
          >
            <LogIn className="h-4 w-4" />
            {loading
              ? 'Signing in...'
              : isAdminTab
              ? 'Sign In to Admin Dashboard'
              : 'Sign In as Customer'}
          </button>
        </form>

        {!isAdminTab ? (
          <p className="mt-6 text-center text-sm text-slate-600">
            New to AquaPure?{' '}
            <Link to="/register" className="font-bold text-[#0875B9] hover:underline">
              Create a customer account
            </Link>
          </p>
        ) : (
          <div className="mt-6 rounded-xl bg-[#EAF6FF] p-3.5 text-xs text-[#064B7A]">
            <p className="font-bold">Admin Access Note</p>
            <p className="mt-1">
              Admin accounts are stored separately in the Firestore <code>admins</code> collection
              (Document ID = Firebase Auth User UID).
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
