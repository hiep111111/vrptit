import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { Construction } from 'lucide-react';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { RoomDesignerPage } from './pages/RoomDesignerPage';
import { CartPage } from './pages/CartPage';
import { SellerStorePage } from './pages/SellerStorePage';
import { SellerDashboardPage } from './pages/SellerDashboardPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { SharedDesignPage } from './pages/SharedDesignPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrdersPage } from './pages/OrdersPage';
import { PaymentReturnPage } from './pages/PaymentReturnPage';
import { ShowroomPage } from './pages/ShowroomPage';
import { ShowroomViewPage } from './pages/ShowroomViewPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProtectedRoute from './components/common/ProtectedRoute';
import { ProfilePage } from './pages/ProfilePage';

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/"              element={<HomePage />} />
            <Route path="/shop"          element={<ShopPage />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/cart"          element={<CartPage />} />
            <Route path="/login"         element={<LoginPage />} />
            <Route path="/register"      element={<RegisterPage />} />
            <Route path="/designer"      element={
              <ProtectedRoute>
                <RoomDesignerPage />
              </ProtectedRoute>
            } />
            <Route path="/seller/:slug"  element={<SellerStorePage />} />
            <Route path="/seller-dashboard" element={
              <ProtectedRoute>
                <SellerDashboardPage />
              </ProtectedRoute>
            } />
            <Route path="/admin"         element={
              <ProtectedRoute requiredRole="admin">
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/design/shared/:token" element={<SharedDesignPage />} />
            <Route path="/showroom"             element={<ShowroomPage />} />
            <Route path="/showroom/:id"          element={<ShowroomViewPage />} />
            <Route path="/community"     element={<PlaceholderPage title="Cộng đồng" />} />
            <Route path="/profile"       element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            } />
            <Route path="/checkout"       element={
              <ProtectedRoute>
                <CheckoutPage />
              </ProtectedRoute>
            } />
            <Route path="/orders"         element={
              <ProtectedRoute>
                <OrdersPage />
              </ProtectedRoute>
            } />
            <Route path="/orders/:id"     element={
              <ProtectedRoute>
                <OrdersPage />
              </ProtectedRoute>
            } />
            <Route path="/payment/return" element={<PaymentReturnPage />} />
            <Route path="*"              element={<NotFoundPage />} />
          </Routes>
        </main>
        <footer className="bg-gray-900 text-gray-400 text-center py-6 text-sm">
          © 2025 FurniSpace — Nội thất thực tế trong không gian 3D
        </footer>
      </div>
    </BrowserRouter>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <Construction size={48} className="mx-auto text-gray-400 mb-4" />
      <h1 className="text-2xl font-bold text-gray-700">{title}</h1>
      <p className="text-gray-400 mt-2">Tính năng đang được phát triển</p>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <p className="text-8xl mb-4 font-bold text-gray-200">404</p>
      <h1 className="text-2xl font-bold text-gray-700">Không tìm thấy trang</h1>
    </div>
  );
}

export default App;
