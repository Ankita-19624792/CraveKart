import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
export function getRoleHomePath(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'cafe') return '/cafe/dashboard';
  if (role === 'volunteer') return '/volunteer/dashboard';
  return '/student/home';
}
export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/auth" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }
  return children;
}