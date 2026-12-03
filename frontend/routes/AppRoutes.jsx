import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import BottomNav from '../components/common/BottomNav';
import Footer from '../components/common/Footer';
import LocationHeader from '../components/common/LocationHeader';
import CartBar from '../components/food/CartBar';
import { useAuth } from '../context/AuthContext';
import AuthPage from '../pages/auth/AuthPage';
import SplashOnboardingPage from '../pages/auth/SplashOnboardingPage';
import CafeDashboardPage from '../pages/cafe/CafeDashboardPage';
import CafeMenuPage from '../pages/cafe/CafeMenuPage';
import CafeOrdersPage from '../pages/cafe/CafeOrdersPage';
import CafeProfilePage from '../pages/cafe/CafeProfilePage';
import HelpSupportPage from '../pages/shared/HelpSupportPage';
import CartPage from '../pages/student/CartPage';
import HybeRewardsPage from '../pages/student/HybeRewardsPage';
import OrderConfirmationPage from '../pages/student/OrderConfirmationPage';
import OrdersHistoryPage from '../pages/student/OrdersHistoryPage';
import OrderTrackingPage from '../pages/student/OrderTrackingPage';
import PaymentPage from '../pages/student/PaymentPage';
import ProfilePage from '../pages/student/ProfilePage';
import RestaurantDetailPage from '../pages/student/RestaurantDetailPage';
import SearchPage from '../pages/student/SearchPage';
import StudentHomePage from '../pages/student/StudentHomePage';
import VolunteerDashboardPage from '../pages/volunteer/VolunteerDashboardPage';
import VolunteerOrdersPage from '../pages/volunteer/VolunteerOrdersPage';
import VolunteerProfilePage from '../pages/volunteer/VolunteerProfilePage';
import ProtectedRoute, { getRoleHomePath } from './ProtectedRoute';
function StudentLayout() {
  return (
    <div className="app-shell">
      <LocationHeader />
      <div style={{ flex: 1 }}>
        <Outlet />
      </div>
      <CartBar />
      <BottomNav />
      <Footer />
    </div>
  );
}
function PartnerLayout() {
  return (
    <div className="app-shell">
      <LocationHeader />
      <div style={{ flex: 1 }}>
        <Outlet />
      </div>
    </div>
  );
}
function RootRedirect() {
  const { isAuthenticated, user, hasSeenOnboarding } = useAuth();
  if (isAuthenticated && user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }
  if (hasSeenOnboarding) {
    return <Navigate to="/auth" replace />;
  }
  return <SplashOnboardingPage />;
}
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/onboarding" element={<SplashOnboardingPage />} />
      <Route path="/auth" element={<AuthPage />} />
      {/* Student P0 Routes */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/student/home" replace />} />
        <Route path="home" element={<StudentHomePage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="restaurant/:id" element={<RestaurantDetailPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="payment" element={<PaymentPage />} />
        <Route path="order-confirmed/:orderId" element={<OrderConfirmationPage />} />
        <Route path="track/:orderId" element={<OrderTrackingPage />} />
        <Route path="orders" element={<OrdersHistoryPage />} />
        <Route path="rewards" element={<HybeRewardsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
      {/* Cafe Owner P0 Routes */}
      <Route
        path="/cafe"
        element={
          <ProtectedRoute allowedRoles={['cafe']}>
            <PartnerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/cafe/dashboard" replace />} />
        <Route path="dashboard" element={<CafeDashboardPage />} />
        <Route path="menu" element={<CafeMenuPage />} />
        <Route path="orders" element={<CafeOrdersPage />} />
        <Route path="profile" element={<CafeProfilePage />} />
      </Route>
      {/* Student Volunteer P0 Routes */}
      <Route
        path="/volunteer"
        element={
          <ProtectedRoute allowedRoles={['volunteer']}>
            <PartnerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/volunteer/dashboard" replace />} />
        <Route path="dashboard" element={<VolunteerDashboardPage />} />
        <Route path="orders" element={<VolunteerOrdersPage />} />
        <Route path="profile" element={<VolunteerProfilePage />} />
      </Route>
      {/* Shared Help & Support */}
      <Route
        path="/help"
        element={
          <ProtectedRoute allowedRoles={['student', 'cafe', 'volunteer']}>
            <PartnerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<HelpSupportPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}