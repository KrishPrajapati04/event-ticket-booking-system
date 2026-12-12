import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../features/auth/context/useAuth.js';

export default function AuthenticatedRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  return isAuthenticated
    ? <Outlet />
    : <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
}
