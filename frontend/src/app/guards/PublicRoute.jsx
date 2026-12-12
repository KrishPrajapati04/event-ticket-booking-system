import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../../features/auth/context/useAuth.js';

export default function PublicRoute() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/" replace /> : <Outlet />;
}
