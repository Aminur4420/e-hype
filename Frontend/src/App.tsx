import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { Toaster } from 'sonner';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ErrorBoundary from './components/ErrorBoundary';
import ChatAssistant from './components/ChatAssistant';
import ScrollToTop from './components/ScrollToTop';

import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import Checkout from './pages/Checkout';
import BuyNow from './pages/BuyNow';
import Login from './pages/Login';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import AdminOrders from './pages/AdminOrders';
import AdminSettings from './pages/AdminSettings';
import AdminChats from './pages/AdminChats';
import AdminUsers from './pages/AdminUsers';
import AdminDiscounts from './pages/AdminDiscounts';
import AdminPayments from './pages/AdminPayments';
import AdminContent from './pages/AdminContent';
import AdminLogs from './pages/AdminLogs';
import AdminInvoiceSettings from './pages/AdminInvoiceSettings';
import AdminPolicies from './pages/AdminPolicies';
import About from './pages/About';

const AdminProducts = React.lazy(() => import('./pages/AdminProducts'));
const AdminCategories = React.lazy(() => import('./pages/AdminCategories'));
const AdminShipping = React.lazy(() => import('./pages/AdminShipping'));

const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({ children, adminOnly }) => {
  const { user, isAdmin, loading } = useAuth();

  if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;
  if (!user) return <Navigate to="/login" />;
  if (adminOnly && !isAdmin) return <Navigate to="/" />;

  return <>{children}</>;
};

const App: React.FC = () => {
  const legacyAdminFallback = <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <ErrorBoundary>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <Router>
            <ScrollToTop />
            <div className="flex flex-col min-h-screen bg-zinc-50 text-black">
              <Navbar />
              <main className="flex-grow">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/shop" element={<Shop />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/product/:id" element={<ProductDetails />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/wishlist" element={<Wishlist />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/profile" element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/checkout" element={
                    <ProtectedRoute>
                      <Checkout />
                    </ProtectedRoute>
                  } />

                  <Route path="/buy-now/:id" element={
                    <ProtectedRoute>
                      <BuyNow />
                    </ProtectedRoute>
                  } />

                  {/* Admin Routes */}
                  <Route path="/admin" element={
                    <ProtectedRoute adminOnly>
                      <AdminDashboard />
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/products" element={
                    <ProtectedRoute adminOnly>
                      <Suspense fallback={legacyAdminFallback}>
                        <AdminProducts />
                      </Suspense>
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/orders" element={
                    <ProtectedRoute adminOnly>
                      <AdminOrders />
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/settings" element={
                    <ProtectedRoute adminOnly>
                      <AdminSettings />
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/chats" element={
                    <ProtectedRoute adminOnly>
                      <AdminChats />
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/users" element={
                    <ProtectedRoute adminOnly>
                      <AdminUsers />
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/categories" element={
                    <ProtectedRoute adminOnly>
                      <Suspense fallback={legacyAdminFallback}>
                        <AdminCategories />
                      </Suspense>
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/discounts" element={
                    <ProtectedRoute adminOnly>
                      <AdminDiscounts />
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/payments" element={
                    <ProtectedRoute adminOnly>
                      <AdminPayments />
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/content" element={
                    <ProtectedRoute adminOnly>
                      <AdminContent />
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/logs" element={
                    <ProtectedRoute adminOnly>
                      <AdminLogs />
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/shipping" element={
                    <ProtectedRoute adminOnly>
                      <Suspense fallback={legacyAdminFallback}>
                        <AdminShipping />
                      </Suspense>
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/invoice" element={
                    <ProtectedRoute adminOnly>
                      <AdminInvoiceSettings />
                    </ProtectedRoute>
                  } />
                  <Route path="/admin/policies" element={
                    <ProtectedRoute adminOnly>
                      <AdminPolicies />
                    </ProtectedRoute>
                  } />
                </Routes>
              </main>
              <Footer />
              <ChatAssistant />
              <Toaster position="top-right" theme="light" richColors />
            </div>
          </Router>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
