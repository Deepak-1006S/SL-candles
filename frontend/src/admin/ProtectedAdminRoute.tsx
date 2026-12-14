import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import Spinner from '../components/Spinner';

export default function ProtectedAdminRoute() {
  const { admin, loading } = useAdminAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brown-900">
        <Spinner className="h-8 w-8 border-brown-700 border-t-gold-400" />
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  // Force a password change before any other admin work, as required by
  // the security spec (initial seeded password must be rotated).
  if (admin.mustChangePassword && location.pathname !== '/admin/settings') {
    return <Navigate to="/admin/settings?forcePasswordChange=1" replace />;
  }

  return <Outlet />;
}
