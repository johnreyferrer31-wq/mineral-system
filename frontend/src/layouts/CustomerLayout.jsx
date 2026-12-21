import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Droplets,
  ShoppingCart,
  Menu,
  X,
  User,
  LogOut,
  ShieldCheck,
  MapPin,
  Phone,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { isFirebaseConfigured } from '../config/firebase';

export default function CustomerLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#EAF6FF] text-[#0875B9] font-semibold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F9FC]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0875B9] to-[#064B7A] text-white shadow-sm">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-lg font-extrabold tracking-tight text-[#064B7A]">
                AquaPure
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Clean Water, Delivered to Your Door!
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/products" className={navLinkClass}>
              Products
            </NavLink>
            <NavLink to="/track" className={navLinkClass}>
              Track Order
            </NavLink>
            <NavLink to="/feedback" className={navLinkClass}>
              Feedback
            </NavLink>
            {isAuthenticated && (
              <>
                <NavLink to="/orders" className={navLinkClass}>
                  My Orders
                </NavLink>
                <NavLink to="/order-history" className={navLinkClass}>
                  History
                </NavLink>
              </>
            )}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/cart"
              className="relative flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-[#0875B9] hover:text-[#0875B9]"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              {itemCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#0875B9] px-1.5 text-[11px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <div className="hidden items-center gap-2 lg:flex">
                {isAdmin && (
                  <Link to="/admin" className="btn-secondary !px-3 !py-2">
                    <ShieldCheck className="h-4 w-4" />
                    Admin
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#EAF6FF]/60 px-3 py-2 text-sm font-semibold text-[#064B7A] hover:bg-[#EAF6FF]"
                >
                  <User className="h-4 w-4" />
                  <span className="max-w-[110px] truncate">{user?.full_name}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Logout"
                  className="rounded-xl p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 lg:flex">
                <Link to="/login" className="btn-outline !py-2">
                  Login
                </Link>
                <Link to="/register" className="btn-primary !py-2">
                  Register
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-1">
              <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Home
              </NavLink>
              <NavLink to="/products" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Products
              </NavLink>
              <NavLink to="/track" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Track Order
              </NavLink>
              <NavLink to="/feedback" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Feedback
              </NavLink>
              {isAuthenticated ? (
                <>
                  <NavLink to="/orders" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                    My Orders
                  </NavLink>
                  <NavLink to="/order-history" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                    Order History
                  </NavLink>
                  <NavLink to="/profile" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                    Profile ({user?.full_name})
                  </NavLink>
                  {isAdmin && (
                    <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                      Admin Dashboard
                    </NavLink>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-left text-sm font-semibold text-rose-600"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </>
              ) : (
                <div className="mt-3 flex gap-2">
                  <Link
                    to="/login"
                    className="btn-outline flex-1"
                    onClick={() => setMobileOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="btn-primary flex-1"
                    onClick={() => setMobileOpen(false)}
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Firebase Setup Notice */}
      {!isFirebaseConfigured && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs font-medium text-amber-800">
          Firebase is not configured yet. Copy <code>frontend/.env.example</code> to{' '}
          <code>frontend/.env</code> and add your Firebase Web App credentials, then restart Vite.
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-slate-200 bg-[#064B7A] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                <Droplets className="h-5 w-5 text-[#EAF6FF]" />
              </div>
              <span className="text-xl font-bold">AquaPure</span>
            </div>
            <p className="mt-3 text-sm text-sky-100/90">
              Clean Water, Delivered to Your Door! 21-stage purified and alkaline mineral water
              refilling station for homes and businesses.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-sky-200">Quick Links</h4>
            <ul className="mt-3 space-y-2 text-sm text-sky-100/90">
              <li><Link to="/products" className="hover:text-white">Browse Water Products</Link></li>
              <li><Link to="/track" className="hover:text-white">Track Your Order</Link></li>
              <li><Link to="/feedback" className="hover:text-white">Customer Reviews</Link></li>
              <li><Link to="/cart" className="hover:text-white">Shopping Cart</Link></li>
              <li><Link to="/admin/login" className="hover:text-white">Admin Portal Login</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-sky-200">Station Info</h4>
            <ul className="mt-3 space-y-2 text-sm text-sky-100/90">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-sky-300" />
                123 Crystal Spring Ave., Makati City
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-sky-300" />
                +63 917 123 4567
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-sky-300" />
                Mon - Sun: 7:00 AM - 8:00 PM
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-sky-200/80">
          © {new Date().getFullYear()} AquaPure Mineral Water Refilling Station. Cash-on-Delivery &amp; Store Pickup.
        </div>
      </footer>
    </div>
  );
}
