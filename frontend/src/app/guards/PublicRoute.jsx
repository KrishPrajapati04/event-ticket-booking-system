import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../../features/auth/context/useAuth.js';

export default function PublicRoute() {
  const { isAuthenticated, user } = useAuth();
  return isAuthenticated ? <Navigate to={user?.role === 'ADMIN' ? '/admin' : '/'} replace /> : <Outlet />;
}
