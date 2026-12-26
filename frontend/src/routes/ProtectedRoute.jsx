import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import LoadingSpinner from '../components/common/LoadingSpinner';
import AccessDenied from '../pages/auth/AccessDenied';
import { getDashboardPathByRole } from '../utils/formatters';

/**
 * Protects authenticated routes and enforces role-based access control.
 * Shows an Access Denied screen if an authenticated user visits a route
 * forbidden for their role.
 */
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner fullScreen label="Verifying your session..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <AccessDenied requiredRoles={allowedRoles} />;
  }

  return children;
};

/**
 * Prevents already-authenticated users from seeing guest-only auth pages
 * (/login, /register, /forgot-password), sending them to their role dashboard.
 */
export const PublicOnlyRoute = ({ children }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return <LoadingSpinner fullScreen label="Checking your session..." />;
  }

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  return children;
};

/**
 * Root "/" entry route:
 * - Unauthenticated visitors -> /login
 * - Authenticated users -> respective role dashboard
 */
export const RootRedirect = () => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return <LoadingSpinner fullScreen label="Initializing OpportunityHub..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getDashboardPathByRole(user.role)} replace />;
};

export default ProtectedRoute;
