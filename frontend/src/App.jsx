import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { RequireAuth, RequireAdmin } from './components/ProtectedRoute';

import CustomerLayout from './layouts/CustomerLayout';
import AdminLayout from './layouts/AdminLayout';

// Customer Pages
import HomePage from './pages/customer/HomePage';
import ProductsPage from './pages/customer/ProductsPage';
import ProductDetailsPage from './pages/customer/ProductDetailsPage';
import CartPage from './pages/customer/CartPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import MyOrdersPage from './pages/customer/MyOrdersPage';
import TrackOrderPage from './pages/customer/TrackOrderPage';
import OrderHistoryPage from './pages/customer/OrderHistoryPage';
import FeedbackPage from './pages/customer/FeedbackPage';
import LoginPage from './pages/customer/LoginPage';
import RegisterPage from './pages/customer/RegisterPage';
import ProfilePage from './pages/customer/ProfilePage';

// Admin Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import ManageOrdersPage from './pages/admin/ManageOrdersPage';
import ManageProductsPage from './pages/admin/ManageProductsPage';
import InventoryManagementPage from './pages/admin/InventoryManagementPage';
import ManageCustomersPage from './pages/admin/ManageCustomersPage';
import PromotionsPage from './pages/admin/PromotionsPage';
import SalesReportsPage from './pages/admin/SalesReportsPage';
import AdminFeedbackPage from './pages/admin/AdminFeedbackPage';
import SmsLogsPage from './pages/admin/SmsLogsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <HashRouter>
          <Routes>
            {/* Customer Routes */}
            <Route element={<CustomerLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/:id" element={<ProductDetailsPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route
                path="/track"
                element={
                  <RequireAuth>
                    <TrackOrderPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/track/:orderNumber"
                element={
                  <RequireAuth>
                    <TrackOrderPage />
                  </RequireAuth>
                }
              />
              <Route path="/feedback" element={<FeedbackPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/admin/login" element={<LoginPage defaultRole="admin" />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route
                path="/checkout"
                element={
                  <RequireAuth>
                    <CheckoutPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/orders"
                element={
                  <RequireAuth>
                    <MyOrdersPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/order-history"
                element={
                  <RequireAuth>
                    <OrderHistoryPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/profile"
                element={
                  <RequireAuth>
                    <ProfilePage />
                  </RequireAuth>
                }
              />
            </Route>

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminLayout />
                </RequireAdmin>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="orders" element={<ManageOrdersPage />} />
              <Route path="products" element={<ManageProductsPage />} />
              <Route path="inventory" element={<InventoryManagementPage />} />
              <Route path="customers" element={<ManageCustomersPage />} />
              <Route path="promotions" element={<PromotionsPage />} />
              <Route path="reports" element={<SalesReportsPage />} />
              <Route path="feedback" element={<AdminFeedbackPage />} />
              <Route path="sms-logs" element={<SmsLogsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HashRouter>
      </CartProvider>
    </AuthProvider>
  );
}
