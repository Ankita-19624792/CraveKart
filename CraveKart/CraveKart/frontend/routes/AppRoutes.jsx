import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import BottomNav from '../components/common/BottomNav';
import Footer from '../components/common/Footer';
import LocationHeader from '../components/common/LocationHeader';
import CartBar from '../components/food/CartBar';
import { useAuth } from '../context/AuthContext';
import AdminCafesPage from '../pages/admin/AdminCafesPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminOrdersPage from '../pages/admin/AdminOrdersPage';
import AdminVolunteersPage from '../pages/admin/AdminVolunteersPage';
import AdminLoginPage from '../pages/auth/AdminLoginPage';
import AuthPage from '../pages/auth/AuthPage';
import CafeLoginPage from '../pages/auth/CafeLoginPage';
import SplashOnboardingPage from '../pages/auth/SplashOnboardingPage';
import StudentLoginPage from '../pages/auth/StudentLoginPage';
import VolunteerLoginPage from '../pages/auth/VolunteerLoginPage';
import CafeAnalyticsPage from '../pages/cafe/CafeAnalyticsPage';
import CafeDashboardPage from '../pages/cafe/CafeDashboardPage';
import CafeKitchenPage from '../pages/cafe/CafeKitchenPage';
import CafeMenuPage from '../pages/cafe/CafeMenuPage';
import CafeOrdersPage from '../pages/cafe/CafeOrdersPage';
import CafeProfilePage from '../pages/cafe/CafeProfilePage';
import CafeRestaurantsPage from '../pages/cafe/CafeRestaurantsPage';
import HelpSupportPage from '../pages/shared/HelpSupportPage';
import NotificationsPage from '../pages/shared/NotificationsPage';
import CancelledOrdersPage from '../pages/student/CancelledOrdersPage';
import CartPage from '../pages/student/CartPage';
import CommunityPage from '../pages/student/CommunityPage';
import HybeRewardsPage from '../pages/student/HybeRewardsPage';
import MoodPage from '../pages/student/MoodPage';
import OffersPage from '../pages/student/OffersPage';
import OrderConfirmationPage from '../pages/student/OrderConfirmationPage';
import OrdersHistoryPage from '../pages/student/OrdersHistoryPage';
import OrderTrackingPage from '../pages/student/OrderTrackingPage';
import PaymentPage from '../pages/student/PaymentPage';
import ProfilePage from '../pages/student/ProfilePage';
import RestaurantDetailPage from '../pages/student/RestaurantDetailPage';
import SearchPage from '../pages/student/SearchPage';
import StudentHomePage from '../pages/student/StudentHomePage';
import SurpriseMePage from '../pages/student/SurpriseMePage';
import UnboxingVerificationPage from '../pages/student/UnboxingVerificationPage';
import VolunteerDashboardPage from '../pages/volunteer/VolunteerDashboardPage';
import VolunteerEarningsPage from '../pages/volunteer/VolunteerEarningsPage';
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
      <Route path="/login" element={<Navigate to="/auth" replace />} />
      <Route path="/login/student" element={<StudentLoginPage />} />
      <Route path="/login/admin" element={<AdminLoginPage />} />
      <Route path="/login/volunteer" element={<VolunteerLoginPage />} />
      <Route path="/login/cafe" element={<CafeLoginPage />} />
      {/* Student P0 + P1 Routes */}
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
        {/* P1 Student Routes */}
        <Route path="mood" element={<MoodPage />} />
        <Route path="surprise" element={<SurpriseMePage />} />
        <Route path="resale" element={<CancelledOrdersPage />} />
        <Route path="verify/:orderId" element={<UnboxingVerificationPage />} />
        <Route path="community" element={<CommunityPage />} />
        <Route path="offers" element={<OffersPage />} />
      </Route>
      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <PartnerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="volunteers" element={<AdminVolunteersPage />} />
        <Route path="cafes" element={<AdminCafesPage />} />
      </Route>
      {/* Cafe Owner P0 + P1 Routes */}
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
        <Route path="restaurants" element={<CafeRestaurantsPage />} />
        <Route path="orders" element={<CafeOrdersPage />} />
        <Route path="kitchen" element={<CafeKitchenPage />} />
        <Route path="analytics" element={<CafeAnalyticsPage />} />
        <Route path="profile" element={<CafeProfilePage />} />
      </Route>
      {/* Student Volunteer P0 + P1 Routes */}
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
        <Route path="earnings" element={<VolunteerEarningsPage />} />
        <Route path="profile" element={<VolunteerProfilePage />} />
      </Route>
      {/* Shared Help & Support */}
      <Route
        path="/help"
        element={
          <ProtectedRoute allowedRoles={['student', 'cafe', 'volunteer', 'admin']}>
            <PartnerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<HelpSupportPage />} />
      </Route>
      <Route
        path="/notifications"
        element={
          <ProtectedRoute allowedRoles={['student', 'cafe', 'volunteer', 'admin']}>
            <PartnerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<NotificationsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}