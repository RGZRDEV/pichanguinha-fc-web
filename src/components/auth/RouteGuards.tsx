import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROUTES, resolveReturnPath } from '../../routes/paths';

function AuthBootstrappingScreen() {
  return (
    <div className="route-loading-shell" role="status" aria-live="polite">
      <div className="route-loading-card">
        <span className="brand-dot" />
        <span>Restaurando sesión...</span>
      </div>
    </div>
  );
}

export function RequireAuth() {
  const { isBootstrapping, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isBootstrapping) {
    return <AuthBootstrappingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export function RequireAdmin() {
  const { isBootstrapping, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (isBootstrapping) {
    return <AuthBootstrappingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;
  }

  if (!isAdmin) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return <Outlet />;
}

export function GuestOnly() {
  const { isBootstrapping, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isBootstrapping) {
    return <AuthBootstrappingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={resolveReturnPath(location.state)} replace />;
  }

  return <Outlet />;
}
